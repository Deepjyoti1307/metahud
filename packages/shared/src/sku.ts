/**
 * SKU normalization — the single source of truth for the import upsert key
 * and for the `Product.skuNormalized` column.
 *
 * Policy (D-07): trim leading/trailing whitespace, then case-fold to
 * lowercase. The display `sku` field keeps the merchant's original casing;
 * `skuNormalized` is what the unique `@@unique([merchantId, skuNormalized])`
 * index enforces, so two merchants may both hold "CH-001" independently.
 */
export function normalizeSku(raw: string | null | undefined): string {
  if (raw == null) return "";
  return String(raw).trim().toLowerCase();
}

/**
 * A SKU is valid for import when, after trimming, it is non-empty.
 * Price and stock rules live in the import row schema, not here.
 */
export function isValidSku(raw: string | null | undefined): boolean {
  return normalizeSku(raw).length > 0;
}

/**
 * Given an array of raw SKUs (one per row, in file order), return the set of
 * normalized values that repeat within the file. The FIRST valid occurrence of
 * a normalized SKU is eligible; every later occurrence is a duplicate and must
 * be rejected with its row number.
 */
export function detectInFileDuplicates(rawSkus: Array<string | null | undefined>): Set<string> {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const raw of rawSkus) {
    const n = normalizeSku(raw);
    if (n.length === 0) continue; // invalid rows handled elsewhere
    if (seen.has(n)) dupes.add(n);
    else seen.add(n);
  }
  return dupes;
}
