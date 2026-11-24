import { describe, expect, it } from "vitest";
import { resolveEntitlements } from "../entitlements";

describe("resolveEntitlements", () => {
  it("ACTIVE + Pro grants full premium set", () => {
    const e = resolveEntitlements("ACTIVE", true);
    for (const p of ["BANNER_UPLOAD", "PRODUCT_VIDEO", "AR_VIEWER", "ADVANCED_ANALYTICS"])
      expect(e).toContain(p);
  });
  it("ACTIVE + Starter keeps only basic (no AR/banner)", () => {
    const e = resolveEntitlements("ACTIVE", false);
    expect(e).toContain("CUSTOM_THEME");
    expect(e).not.toContain("AR_VIEWER");
    expect(e).not.toContain("BANNER_UPLOAD");
  });
  it("PAST_DUE / CANCELED restrict premium even on a Pro plan", () => {
    expect(resolveEntitlements("PAST_DUE", true)).not.toContain("AR_VIEWER");
    expect(resolveEntitlements("CANCELED", true)).not.toContain("BANNER_UPLOAD");
  });
  it("TRIAL never grants premium", () => {
    expect(resolveEntitlements("TRIAL", true)).not.toContain("PRODUCT_VIDEO");
  });
  it("CANCEL_SCHEDULED still counts as active (effective at period end)", () => {
    const e = resolveEntitlements("CANCEL_SCHEDULED", true);
    expect(e).toContain("AR_VIEWER");
  });
});
