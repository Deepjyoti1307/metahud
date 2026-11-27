import { Router } from "express";
import multer from "multer";
import { authenticate } from "../../middleware/authenticate";
import { authorize, tenant } from "../../middleware/authorize";
import { BulkImportService } from "./importService";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (_req, file, cb) => {
    const isCsv = file.originalname.toLowerCase().endsWith(".csv") || file.mimetype.includes("csv");
    const isXlsx =
      file.originalname.toLowerCase().endsWith(".xlsx") ||
      file.mimetype.includes("spreadsheet") ||
      file.mimetype.includes("excel");

    if (isCsv || isXlsx) {
      cb(null, true);
    } else {
      cb(new Error("Only .csv and .xlsx files are supported"));
    }
  },
});

export const importsRouter = Router();

// Protect all import endpoints with authentication
importsRouter.use(authenticate);

/**
 * POST /api/imports
 * Upload CSV or XLSX file and run the 9-step bulk import pipeline
 */
importsRouter.post(
  "/",
  authorize({ action: "CATALOG_WRITE", merchantScoped: true }),
  upload.single("file"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: "No file was uploaded. Please attach a .csv or .xlsx file.",
          },
        });
      }

      const { merchantId } = tenant(req);
      const userId = req.user?.id;

      const result = await BulkImportService.processImport(
        merchantId,
        {
          buffer: req.file.buffer,
          mimetype: req.file.mimetype,
          originalname: req.file.originalname,
        },
        userId
      );

      res.status(201).json({
        ok: true,
        data: result,
      });
    } catch (err: any) {
      if (err.message && err.message.startsWith("UNSUPPORTED_FILE_TYPE")) {
        return res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: err.message,
          },
        });
      }
      next(err);
    }
  }
);

/**
 * GET /api/imports
 * List previous import jobs for this merchant
 */
importsRouter.get(
  "/",
  authorize({ action: "CATALOG_READ", merchantScoped: true }),
  async (req, res, next) => {
    try {
      const { merchantId } = tenant(req);
      const jobs = await BulkImportService.listJobs(merchantId);

      res.json({
        ok: true,
        data: jobs,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/imports/:id
 * Get single import job details and totals
 */
importsRouter.get(
  "/:id",
  authorize({ action: "CATALOG_READ", merchantScoped: true }),
  async (req, res, next) => {
    try {
      const { merchantId } = tenant(req);
      const job = await BulkImportService.getJob(merchantId, req.params.id);

      if (!job) {
        return res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "Import job not found",
          },
        });
      }

      res.json({
        ok: true,
        data: job,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/imports/:id/results
 * Get row-level results for a job
 */
importsRouter.get(
  "/:id/results",
  authorize({ action: "CATALOG_READ", merchantScoped: true }),
  async (req, res, next) => {
    try {
      const { merchantId } = tenant(req);
      const statusFilter = req.query.status as any;
      const rows = await BulkImportService.getJobResults(merchantId, req.params.id, statusFilter);

      res.json({
        ok: true,
        data: rows,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/imports/:id/rejection-csv
 * Download rejection report as a CSV file
 */
importsRouter.get(
  "/:id/rejection-csv",
  authorize({ action: "CATALOG_READ", merchantScoped: true }),
  async (req, res, next) => {
    try {
      const { merchantId } = tenant(req);
      const csv = await BulkImportService.generateRejectionCsv(merchantId, req.params.id);

      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="import-${req.params.id}-rejections.csv"`
      );
      res.send(csv);
    } catch (err) {
      next(err);
    }
  }
);
