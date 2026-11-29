import { parse } from "csv-parse/sync";
import ExcelJS from "exceljs";
import { prisma } from "../../lib/prisma";
import { importRowSchema, normalizeSku, REQUIRED_IMPORT_HEADERS } from "@aroma/shared";
import type { ImportJobTotals, ImportJobDTO, ImportRowResultDTO } from "@aroma/shared";
import { Prisma } from "@prisma/client";

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item"
  );
}

export interface ParsedRawRow {
  rowNumber: number; // 1-indexed row in user file
  raw: Record<string, any>;
}

export interface ProcessedRowResult {
  rowNumber: number;
  sku: string | null;
  status: "CREATED" | "UPDATED" | "UNCHANGED" | "REJECTED";
  reason: string | null;
  productId?: string;
}

export class BulkImportService {
  /**
   * Parse CSV or Excel buffer into standardized raw rows.
   */
  static parseFile(buffer: Buffer, mimeType: string, originalName: string): ParsedRawRow[] {
    const isCsv = originalName.toLowerCase().endsWith(".csv") || mimeType.includes("csv");
    const isXlsx =
      originalName.toLowerCase().endsWith(".xlsx") ||
      mimeType.includes("spreadsheet") ||
      mimeType.includes("excel");

    if (!isCsv && !isXlsx) {
      throw new Error("UNSUPPORTED_FILE_TYPE: File must be a valid .csv or .xlsx document");
    }

    if (isCsv) {
      const records = parse(buffer, {
        columns: (header: string[]) =>
          header.map((col) => col.trim().toLowerCase().replace(/[\s_-]+/g, "")),
        skip_empty_lines: true,
        trim: true,
      });

      return records.map((record: Record<string, string>, index: number) => ({
        rowNumber: index + 2, // header is line 1, data starts at line 2
        raw: record,
      }));
    }

    // ExcelJS parse sync/async from buffer
    const workbook = new ExcelJS.Workbook();
    // ExcelJS load is async; handled in parseFileAsync
    throw new Error("Use parseFileAsync for general entry");
  }

  static async parseFileAsync(buffer: Buffer, mimeType: string, originalName: string): Promise<ParsedRawRow[]> {
    const isCsv = originalName.toLowerCase().endsWith(".csv") || mimeType.includes("csv");
    const isXlsx =
      originalName.toLowerCase().endsWith(".xlsx") ||
      mimeType.includes("spreadsheet") ||
      mimeType.includes("excel");

    if (!isCsv && !isXlsx) {
      throw new Error("UNSUPPORTED_FILE_TYPE: File must be a valid .csv or .xlsx document");
    }

    if (isCsv) {
      const records = parse(buffer, {
        columns: (header: string[]) =>
          header.map((col) => col.trim().toLowerCase().replace(/[\s_-]+/g, "")),
        skip_empty_lines: true,
        trim: true,
      });

      return records.map((record: Record<string, string>, index: number) => ({
        rowNumber: index + 2,
        raw: record,
      }));
    }

    // Excel processing
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as any);
    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return [];
    }

    const rows: ParsedRawRow[] = [];
    let headerRow: string[] = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) {
        // Normalize header names
        headerRow = (row.values as (string | null | undefined)[])
          .filter((v): v is string => Boolean(v))
          .map((v) => String(v).trim().toLowerCase().replace(/[\s_-]+/g, ""));
        return;
      }

      const values = row.values as (string | number | null | undefined)[];
      const record: Record<string, any> = {};

      headerRow.forEach((colName, idx) => {
        const cellValue = values[idx + 1]; // ExcelJS row.values is 1-indexed
        record[colName] = cellValue !== undefined && cellValue !== null ? String(cellValue) : "";
      });

      rows.push({
        rowNumber,
        raw: record,
      });
    });

    return rows;
  }

  /**
   * Main 9-step Bulk Import Pipeline:
   * 1. Validate file extension & MIME
   * 2. Parse headers
   * 3. Normalize SKU and numbers
   * 4. In-file duplicate detection
   * 5. Resolve categories & subcategories per merchant
   * 6. Classify against existing DB records (CREATE / UPDATE / UNCHANGED)
   * 7. Batch upsert
   * 8. Persist ImportJob & ImportRowResults
   * 9. Return execution results & totals
   */
  static async processImport(
    merchantId: string,
    file: { buffer: Buffer; mimetype: string; originalname: string },
    userId?: string
  ): Promise<ImportJobDTO> {
    const rawRows = await this.parseFileAsync(file.buffer, file.mimetype, file.originalname);

    // Initialise ImportJob record in DB
    const initialTotals: ImportJobTotals = {
      total: rawRows.length,
      created: 0,
      updated: 0,
      unchanged: 0,
      rejected: 0,
    };

    // Find store for merchant
    const store = await prisma.store.findUnique({
      where: { merchantId },
    });
    if (!store) {
      throw new Error("Store not found for merchant");
    }
    const storeId = store.id;

    const importJob = await prisma.importJob.create({
      data: {
        merchantId,
        fileName: file.originalname,
        fileType: file.originalname.toLowerCase().endsWith(".csv") ? "CSV" : "XLSX",
        status: "PROCESSING",
        totalsJson: initialTotals as any,
        createdById: userId,
      },
    });

    try {
      const rowResults: ProcessedRowResult[] = [];
      const seenSkusInFile = new Set<string>();

      interface ValidCandidate {
        rowNumber: number;
        sku: string;
        skuNormalized: string;
        name: string;
        categoryName: string;
        subcategoryName: string;
        price?: number;
        stock?: number;
      }

      const validCandidates: ValidCandidate[] = [];

      // Step 3 & 4: Schema validation & in-file duplicate detection
      for (const item of rawRows) {
        // Check required fields format
        const parseRes = importRowSchema.safeParse({
          sku: item.raw.sku ?? item.raw.productsku ?? item.raw.code,
          name: item.raw.name ?? item.raw.productname ?? item.raw.title,
          category: item.raw.category ?? item.raw.cat,
          subcategory: item.raw.subcategory ?? item.raw.subcat,
          price: item.raw.price !== undefined ? String(item.raw.price) : undefined,
          stock: item.raw.stock !== undefined ? String(item.raw.stock) : undefined,
        });

        if (!parseRes.success) {
          const firstError = parseRes.error.errors[0]?.message || "Validation failed";
          rowResults.push({
            rowNumber: item.rowNumber,
            sku: item.raw.sku ? String(item.raw.sku).trim() : null,
            status: "REJECTED",
            reason: firstError,
          });
          continue;
        }

        const data = parseRes.data;
        const normalized = normalizeSku(data.sku);

        // Step 4: In-file duplicate check
        if (seenSkusInFile.has(normalized)) {
          rowResults.push({
            rowNumber: item.rowNumber,
            sku: data.sku,
            status: "REJECTED",
            reason: `Duplicate SKU "${data.sku}" in uploaded file (first occurrence processed)`,
          });
          continue;
        }

        seenSkusInFile.add(normalized);
        validCandidates.push({
          rowNumber: item.rowNumber,
          sku: data.sku,
          skuNormalized: normalized,
          name: data.name,
          categoryName: data.category,
          subcategoryName: data.subcategory,
          price: data.price,
          stock: data.stock,
        });
      }

      // Step 5: Resolve category & subcategory per tenant
      // Load all existing categories for this merchant
      const existingCategories = await prisma.category.findMany({
        where: { merchantId },
        include: { subcategories: true },
      });

      const categoryMap = new Map<string, { id: string; subcategories: Map<string, string> }>();
      for (const cat of existingCategories) {
        const subMap = new Map<string, string>();
        for (const sub of cat.subcategories) {
          subMap.set(sub.name.toLowerCase().trim(), sub.id);
        }
        categoryMap.set(cat.name.toLowerCase().trim(), { id: cat.id, subcategories: subMap });
      }

      // Collect categories/subcategories to create
      for (const candidate of validCandidates) {
        const catKey = candidate.categoryName.toLowerCase().trim();
        let catEntry = categoryMap.get(catKey);

        if (!catEntry) {
          // Auto-create category
          const newCat = await prisma.category.create({
            data: {
              merchantId,
              name: candidate.categoryName.trim(),
              slug: slugify(candidate.categoryName.trim()) + "-" + Math.random().toString(36).substring(2, 6),
            },
          });
          catEntry = { id: newCat.id, subcategories: new Map() };
          categoryMap.set(catKey, catEntry);
        }

        const subKey = candidate.subcategoryName.toLowerCase().trim();
        let subId = catEntry.subcategories.get(subKey);
        if (!subId) {
          // Auto-create subcategory
          const newSub = await prisma.subcategory.create({
            data: {
              merchantId,
              categoryId: catEntry.id,
              name: candidate.subcategoryName.trim(),
              slug: slugify(candidate.subcategoryName.trim()) + "-" + Math.random().toString(36).substring(2, 6),
            },
          });
          catEntry.subcategories.set(subKey, newSub.id);
        }
      }

      // Step 6: Query existing DB products by normalized SKUs to classify
      const candidateNormSkus = validCandidates.map((c) => c.skuNormalized);
      const existingProducts = await prisma.product.findMany({
        where: {
          merchantId,
          skuNormalized: { in: candidateNormSkus },
        },
      });

      const existingProductMap = new Map<string, typeof existingProducts[0]>();
      for (const prod of existingProducts) {
        existingProductMap.set(prod.skuNormalized, prod);
      }

      // Classification & upsert preparation
      const toCreate: Array<{
        candidate: ValidCandidate;
        categoryId: string;
        subcategoryId: string;
      }> = [];

      const toUpdate: Array<{
        candidate: ValidCandidate;
        existingId: string;
        categoryId: string;
        subcategoryId: string;
      }> = [];

      for (const candidate of validCandidates) {
        const catEntry = categoryMap.get(candidate.categoryName.toLowerCase().trim())!;
        const subcategoryId = catEntry.subcategories.get(candidate.subcategoryName.toLowerCase().trim())!;
        const categoryId = catEntry.id;

        const existing = existingProductMap.get(candidate.skuNormalized);

        if (!existing) {
          toCreate.push({ candidate, categoryId, subcategoryId });
        } else {
          // Compare fields: name, categoryId, subcategoryId, price, stock
          const existingPrice = existing.price ? Number(existing.price) : undefined;
          const candidatePrice = candidate.price !== undefined ? candidate.price : undefined;
          const existingStock = existing.stock !== null ? existing.stock : undefined;
          const candidateStock = candidate.stock !== undefined ? candidate.stock : undefined;

          const isIdentical =
            existing.name === candidate.name &&
            existing.categoryId === categoryId &&
            existing.subcategoryId === subcategoryId &&
            existingPrice === candidatePrice &&
            existingStock === candidateStock;

          if (isIdentical) {
            rowResults.push({
              rowNumber: candidate.rowNumber,
              sku: candidate.sku,
              status: "UNCHANGED",
              reason: null,
              productId: existing.id,
            });
          } else {
            toUpdate.push({
              candidate,
              existingId: existing.id,
              categoryId,
              subcategoryId,
            });
          }
        }
      }

      // Step 7: Batch execution
      // Use createManyAndReturn for high-performance single-roundtrip batch creation
      if (toCreate.length > 0) {
        const createdProducts = await prisma.product.createManyAndReturn({
          data: toCreate.map((item) => ({
            merchantId,
            storeId,
            name: item.candidate.name,
            sku: item.candidate.sku,
            skuNormalized: item.candidate.skuNormalized,
            slug: slugify(item.candidate.name) + "-" + Math.random().toString(36).substring(2, 7),
            categoryId: item.categoryId,
            subcategoryId: item.subcategoryId,
            price: item.candidate.price !== undefined ? new Prisma.Decimal(item.candidate.price) : null,
            stock: item.candidate.stock ?? 0,
            status: "PUBLISHED",
          })),
        });

        // Map back by skuNormalized
        const createdMap = new Map<string, string>();
        for (const p of createdProducts) {
          createdMap.set(p.skuNormalized, p.id);
        }

        for (const item of toCreate) {
          rowResults.push({
            rowNumber: item.candidate.rowNumber,
            sku: item.candidate.sku,
            status: "CREATED",
            reason: null,
            productId: createdMap.get(item.candidate.skuNormalized),
          });
        }
      }

      // Process updates in chunks
      const BATCH_SIZE = 100;
      for (let i = 0; i < toUpdate.length; i += BATCH_SIZE) {
        const batch = toUpdate.slice(i, i + BATCH_SIZE);
        await prisma.$transaction(
          batch.map((item) =>
            prisma.product.update({
              where: { id: item.existingId },
              data: {
                name: item.candidate.name,
                sku: item.candidate.sku,
                categoryId: item.categoryId,
                subcategoryId: item.subcategoryId,
                price: item.candidate.price !== undefined ? new Prisma.Decimal(item.candidate.price) : null,
                stock: item.candidate.stock ?? 0,
              },
            })
          )
        ).then((updatedProducts) => {
          updatedProducts.forEach((prod, idx) => {
            rowResults.push({
              rowNumber: batch[idx].candidate.rowNumber,
              sku: batch[idx].candidate.sku,
              status: "UPDATED",
              reason: null,
              productId: prod.id,
            });
          });
        });
      }

      // Step 8: Persist ImportRowResult records & update ImportJob status
      // Sort rowResults by rowNumber
      rowResults.sort((a, b) => a.rowNumber - b.rowNumber);

      // Batch insert row results
      for (let i = 0; i < rowResults.length; i += 300) {
        const batch = rowResults.slice(i, i + 300);
        await prisma.importRowResult.createMany({
          data: batch.map((r) => ({
            jobId: importJob.id,
            rowNumber: r.rowNumber,
            sku: r.sku,
            status: r.status,
            reason: r.reason,
            productId: r.productId,
          })),
        });
      }

      // Calculate final totals
      const totals: ImportJobTotals = {
        total: rawRows.length,
        created: rowResults.filter((r) => r.status === "CREATED").length,
        updated: rowResults.filter((r) => r.status === "UPDATED").length,
        unchanged: rowResults.filter((r) => r.status === "UNCHANGED").length,
        rejected: rowResults.filter((r) => r.status === "REJECTED").length,
      };

      const finalStatus =
        totals.rejected > 0
          ? totals.created === 0 && totals.updated === 0 && totals.unchanged === 0
            ? "FAILED"
            : "COMPLETED_WITH_ERRORS"
          : "COMPLETED";

      const updatedJob = await prisma.importJob.update({
        where: { id: importJob.id },
        data: {
          status: finalStatus,
          totalsJson: totals as any,
        },
      });

      return {
        id: updatedJob.id,
        merchantId: updatedJob.merchantId,
        fileName: updatedJob.fileName,
        fileType: updatedJob.fileType,
        status: updatedJob.status,
        totals,
        createdAt: updatedJob.createdAt.toISOString(),
        updatedAt: updatedJob.updatedAt.toISOString(),
      };
    } catch (err: any) {
      await prisma.importJob.update({
        where: { id: importJob.id },
        data: {
          status: "FAILED",
        },
      });
      throw err;
    }
  }

  /**
   * Get job by id and merchantId
   */
  static async getJob(merchantId: string, jobId: string): Promise<ImportJobDTO | null> {
    const job = await prisma.importJob.findFirst({
      where: { id: jobId, merchantId },
    });
    if (!job) return null;

    return {
      id: job.id,
      merchantId: job.merchantId,
      fileName: job.fileName,
      fileType: job.fileType,
      status: job.status,
      totals: (job.totalsJson as unknown as ImportJobTotals) || {
        total: 0,
        created: 0,
        updated: 0,
        unchanged: 0,
        rejected: 0,
      },
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
    };
  }

  /**
   * Get list of import jobs for merchant
   */
  static async listJobs(merchantId: string): Promise<ImportJobDTO[]> {
    const jobs = await prisma.importJob.findMany({
      where: { merchantId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return jobs.map((job) => ({
      id: job.id,
      merchantId: job.merchantId,
      fileName: job.fileName,
      fileType: job.fileType,
      status: job.status,
      totals: (job.totalsJson as unknown as ImportJobTotals) || {
        total: 0,
        created: 0,
        updated: 0,
        unchanged: 0,
        rejected: 0,
      },
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
    }));
  }

  /**
   * Get row results for an import job (with optional filtering)
   */
  static async getJobResults(
    merchantId: string,
    jobId: string,
    statusFilter?: "REJECTED" | "CREATED" | "UPDATED" | "UNCHANGED"
  ): Promise<ImportRowResultDTO[]> {
    const job = await prisma.importJob.findFirst({
      where: { id: jobId, merchantId },
    });
    if (!job) throw new Error("Job not found");

    const rows = await prisma.importRowResult.findMany({
      where: {
        jobId,
        ...(statusFilter ? { status: statusFilter } : {}),
      },
      orderBy: { rowNumber: "asc" },
      take: 500,
    });

    return rows.map((r) => ({
      id: r.id,
      rowNumber: r.rowNumber,
      sku: r.sku,
      status: r.status,
      reason: r.reason,
      productId: r.productId,
    }));
  }

  /**
   * Generate downloadable rejection CSV for an import job
   */
  static async generateRejectionCsv(merchantId: string, jobId: string): Promise<string> {
    const job = await prisma.importJob.findFirst({
      where: { id: jobId, merchantId },
    });
    if (!job) throw new Error("Job not found");

    const rejectedRows = await prisma.importRowResult.findMany({
      where: { jobId, status: "REJECTED" },
      orderBy: { rowNumber: "asc" },
    });

    const lines: string[] = ["row_number,sku,rejection_reason"];
    for (const row of rejectedRows) {
      const escapedReason = (row.reason || "Validation error").replace(/"/g, '""');
      const escapedSku = (row.sku || "").replace(/"/g, '""');
      lines.push(`${row.rowNumber},"${escapedSku}","${escapedReason}"`);
    }

    return lines.join("\n");
  }
}
