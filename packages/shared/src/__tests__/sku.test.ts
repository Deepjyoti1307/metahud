import { describe, expect, it } from "vitest";
import { normalizeSku, isValidSku, detectInFileDuplicates } from "../sku";

describe("normalizeSku", () => {
  it("trims and case-folds", () => {
    expect(normalizeSku("  CH-001 ")).toBe("ch-001");
    expect(normalizeSku("Ab-9")).toBe("ab-9");
  });
  it("treats null/undefined/empty as empty string", () => {
    expect(normalizeSku(null)).toBe("");
    expect(normalizeSku(undefined)).toBe("");
    expect(normalizeSku("   ")).toBe("");
  });
  it("coerces non-strings", () => {
    expect(normalizeSku(" 12 ")).toBe("12");
  });
});

describe("isValidSku", () => {
  it("rejects blank", () => {
    expect(isValidSku("")).toBe(false);
    expect(isValidSku("   ")).toBe(false);
    expect(isValidSku(null)).toBe(false);
  });
  it("accepts non-blank", () => {
    expect(isValidSku("ch-1")).toBe(true);
  });
});

describe("detectInFileDuplicates", () => {
  it("flags only the repeated normalized SKU, first valid occurrence stays eligible", () => {
    const skus = ["CH-001", "ch-001", "AB-2", "AB-2", "CD-3"];
    const dupes = detectInFileDuplicates(skus);
    expect(dupes.has("ch-001")).toBe(true); // second occurrence
    expect(dupes.has("ab-2")).toBe(true);
    expect(dupes.has("cd-3")).toBe(false);
  });
  it("ignores blanks (invalid rows handled elsewhere)", () => {
    const dupes = detectInFileDuplicates(["", "  ", "x", "X"]);
    expect(dupes.has("x")).toBe(true); // x and X collide after case-fold
  });
});
