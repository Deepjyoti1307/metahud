"use client";

import * as React from "react";
import Link from "next/link";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import {
  Card,
  Button,
  Input,
  Label,
  Select,
  Badge,
  Dialog,
} from "@/components/ui";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { ThemeDTO, ThemeConfigDTO } from "@aroma/shared";

const COLOR_PRESETS = [
  { name: "Aroma Violet", primary: "#4D2F87", accent: "#C084FC" },
  { name: "Emerald Luxe", primary: "#064E3B", accent: "#34D399" },
  { name: "Royal Indigo", primary: "#312E81", accent: "#818CF8" },
  { name: "Midnight Noir", primary: "#18181B", accent: "#A1A1AA" },
  { name: "Rosewood", primary: "#881337", accent: "#FB7185" },
];

export default function ThemeEditorPage() {
  const { memberships, activeMerchantId } = useAuth();
  const currentMembership =
    memberships.find((m) => m.merchantId === activeMerchantId) || memberships[0];
  const storeSlug = currentMembership?.merchant?.slug;
  const storeName = currentMembership?.merchant?.name;

  const [theme, setTheme] = React.useState<ThemeDTO | null>(null);
  const [draft, setDraft] = React.useState<ThemeConfigDTO>({
    primaryColor: "#4D2F87",
    accentColor: "#C084FC",
    fontFamily: "sans",
    bannerText: "",
    announcement: "",
    gridColumns: 4,
    density: "comfortable",
  });

  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [publishing, setPublishing] = React.useState(false);
  const [publishDialogOpen, setPublishDialogOpen] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);

  // Load current theme draft
  React.useEffect(() => {
    async function loadTheme() {
      try {
        const res = await api<{ ok: boolean; data: ThemeDTO }>("/api/theme/draft");
        if (res.data) {
          setTheme(res.data);
          setDraft(res.data.draft);
        }
      } catch (err) {
        console.error("Failed to load theme draft:", err);
      } finally {
        setLoading(false);
      }
    }
    loadTheme();
  }, []);

  function handleDraftChange<K extends keyof ThemeConfigDTO>(
    key: K,
    value: ThemeConfigDTO[K],
  ) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSaveDraft() {
    setSaving(true);
    setSavedNotice(null);
    try {
      const res = await api<{ ok: boolean; data: ThemeDTO }>("/api/theme/draft", {
        method: "PUT",
        body: JSON.stringify(draft),
      });
      setTheme(res.data);
      setSavedNotice("Draft saved successfully! (Not yet published to live store)");
      setTimeout(() => setSavedNotice(null), 4000);
    } catch (err) {
      console.error("Failed to save theme draft:", err);
      alert("Failed to save draft. Please verify colors and fields.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    setPublishing(true);
    try {
      // First save current draft to ensure it's up to date
      await api("/api/theme/draft", {
        method: "PUT",
        body: JSON.stringify(draft),
      });

      // Promote to published
      const res = await api<{ ok: boolean; data: ThemeDTO }>("/api/theme/publish", {
        method: "POST",
      });
      setTheme(res.data);
      setPublishDialogOpen(false);
      setSavedNotice(
        `Theme v${res.data.version} published! Live storefront updated.`,
      );
      setTimeout(() => setSavedNotice(null), 5000);
    } catch (err) {
      console.error("Failed to publish theme:", err);
      alert("Failed to publish theme. Please try again.");
    } finally {
      setPublishing(false);
    }
  }

  const fontClass =
    draft.fontFamily === "serif"
      ? "font-serif"
      : draft.fontFamily === "mono"
      ? "font-mono"
      : "font-sans";

  return (
    <RequireAuth>
      <Shell title="Theme & Brand Customization">
        <div className="space-y-6">
          {/* Top Bar: Action Buttons & Publishing Status */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-border bg-panel p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium text-foreground">Theme Version:</span>
              <Badge className="border-border bg-panel-2 text-foreground font-mono text-xs">
                v{theme?.version ?? 0}
              </Badge>
              {theme?.publishedAt ? (
                <span className="text-xs text-muted-foreground">
                  Published: {new Date(theme.publishedAt).toLocaleDateString()} at{" "}
                  {new Date(theme.publishedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              ) : (
                <span className="text-xs text-amber-400">Not published yet</span>
              )}

              {storeSlug && (
                <Link
                  href={`/s/${storeSlug}`}
                  target="_blank"
                  className="text-xs text-accent-violet-bright hover:underline inline-flex items-center gap-1 ml-2"
                >
                  View Live Store ↗
                </Link>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                onClick={handleSaveDraft}
                disabled={saving || loading}
                className="h-9 text-xs"
              >
                {saving ? "Saving Draft..." : "Save Draft"}
              </Button>
              <Button
                variant="primary"
                onClick={() => setPublishDialogOpen(true)}
                disabled={publishing || loading}
                className="h-9 text-xs bg-emerald-500 hover:bg-emerald-600 text-black font-semibold"
              >
                Publish Theme →
              </Button>
            </div>
          </div>

          {savedNotice && (
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-400 flex items-center justify-between">
              <span>{savedNotice}</span>
              <button onClick={() => setSavedNotice(null)} className="text-emerald-400">
                ✕
              </button>
            </div>
          )}

          {/* 2-Column Layout: Controls (Left) vs Live Preview (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Theme Controls */}
            <div className="lg:col-span-5 space-y-6">
              {/* Brand Colors */}
              <Card className="bg-panel border-border p-5 space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">
                  Brand Colors
                </h3>

                {/* Preset Pills */}
                <div className="space-y-1.5">
                  <Label>Color Presets</Label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_PRESETS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          handleDraftChange("primaryColor", p.primary);
                          handleDraftChange("accentColor", p.accent);
                        }}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border text-xs bg-panel-2 hover:border-foreground transition text-muted-foreground hover:text-foreground"
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/30"
                          style={{ backgroundColor: p.primary }}
                        />
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="primaryColor">Primary Brand Color</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        id="primaryColor"
                        value={draft.primaryColor}
                        onChange={(e) => handleDraftChange("primaryColor", e.target.value)}
                        className="h-9 w-9 rounded border border-border bg-transparent cursor-pointer"
                      />
                      <Input
                        value={draft.primaryColor}
                        onChange={(e) => handleDraftChange("primaryColor", e.target.value)}
                        className="font-mono text-xs uppercase"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="accentColor">Accent Color</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        id="accentColor"
                        value={draft.accentColor}
                        onChange={(e) => handleDraftChange("accentColor", e.target.value)}
                        className="h-9 w-9 rounded border border-border bg-transparent cursor-pointer"
                      />
                      <Input
                        value={draft.accentColor}
                        onChange={(e) => handleDraftChange("accentColor", e.target.value)}
                        className="font-mono text-xs uppercase"
                      />
                    </div>
                  </div>
                </div>
              </Card>

              {/* Typography & Layout */}
              <Card className="bg-panel border-border p-5 space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">
                  Typography & Layout
                </h3>

                <div className="space-y-1.5">
                  <Label>Font Family</Label>
                  <Select
                    value={draft.fontFamily}
                    onChange={(e) =>
                      handleDraftChange("fontFamily", e.target.value as any)
                    }
                  >
                    <option value="sans">Modern Sans (Inter)</option>
                    <option value="serif">Editorial Serif (Newsreader)</option>
                    <option value="mono">Technical Mono (JetBrains Mono)</option>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Grid Columns</Label>
                    <Select
                      value={draft.gridColumns}
                      onChange={(e) =>
                        handleDraftChange("gridColumns", Number(e.target.value) as any)
                      }
                    >
                      <option value={2}>2 Columns (Showcase)</option>
                      <option value={3}>3 Columns (Balanced)</option>
                      <option value={4}>4 Columns (Dense)</option>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Display Density</Label>
                    <Select
                      value={draft.density}
                      onChange={(e) =>
                        handleDraftChange("density", e.target.value as any)
                      }
                    >
                      <option value="comfortable">Comfortable Spacing</option>
                      <option value="compact">Compact Density</option>
                    </Select>
                  </div>
                </div>
              </Card>

              {/* Announcements & Banner */}
              <Card className="bg-panel border-border p-5 space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">
                  Storefront Messaging
                </h3>

                <div className="space-y-1.5">
                  <Label htmlFor="announcement">Announcement Header Bar</Label>
                  <Input
                    id="announcement"
                    placeholder="e.g. Complimentary nationwide delivery on orders over $500"
                    value={draft.announcement || ""}
                    onChange={(e) => handleDraftChange("announcement", e.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Optional banner pinned to the very top of your public storefront.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bannerText">Hero Headline</Label>
                  <Input
                    id="bannerText"
                    placeholder="e.g. Handcrafted Modern Furniture Collection"
                    value={draft.bannerText || ""}
                    onChange={(e) => handleDraftChange("bannerText", e.target.value)}
                  />
                </div>
              </Card>
            </div>

            {/* Right Column: Live Storefront Preview */}
            <div className="lg:col-span-7 space-y-2 sticky top-24">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                  Live Draft Preview (Unpublished changes shown below)
                </span>
                <span className="text-xs text-muted-foreground">
                  Changes render in real-time
                </span>
              </div>

              {/* Mock Storefront Canvas */}
              <div
                className={`rounded-xl border border-border bg-background overflow-hidden shadow-2xl transition-all ${fontClass}`}
                style={{
                  ["--store-primary" as any]: draft.primaryColor,
                  ["--store-accent" as any]: draft.accentColor,
                }}
              >
                {/* Announcement Bar */}
                {draft.announcement && (
                  <div
                    className="px-4 py-1.5 text-center text-xs font-medium text-white transition-colors"
                    style={{ backgroundColor: draft.primaryColor }}
                  >
                    {draft.announcement}
                  </div>
                )}

                {/* Mock Header */}
                <div className="border-b border-border bg-panel px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: draft.primaryColor }}
                    >
                      A
                    </div>
                    <span className="font-bold text-lg text-foreground">
                      {storeName ?? "Storefront Preview"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-3 py-1 rounded-full bg-foreground text-background font-medium">
                      All Items
                    </span>
                    <span className="px-3 py-1 rounded-full bg-panel-2 text-muted-foreground">
                      Living
                    </span>
                    <span className="px-3 py-1 rounded-full bg-panel-2 text-muted-foreground">
                      Dining
                    </span>
                  </div>
                </div>

                {/* Hero Banner (if defined) */}
                {draft.bannerText && (
                  <div
                    className="px-6 py-8 border-b border-border text-center space-y-2"
                    style={{
                      background: `linear-gradient(180deg, ${draft.primaryColor}15 0%, transparent 100%)`,
                    }}
                  >
                    <h2 className="text-2xl font-bold text-foreground">
                      {draft.bannerText}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Browse curated catalogue items with realtime stock availability.
                    </p>
                  </div>
                )}

                {/* Mock Product Grid */}
                <div
                  className={`p-6 ${
                    draft.density === "compact" ? "space-y-4" : "space-y-6"
                  }`}
                >
                  <div
                    className={`grid gap-4 ${
                      draft.gridColumns === 2
                        ? "grid-cols-2"
                        : draft.gridColumns === 3
                        ? "grid-cols-3"
                        : "grid-cols-4"
                    }`}
                  >
                    {[
                      { name: "Nordic Lounge Chair", price: "$499.00", stock: "In Stock" },
                      { name: "Minimalist Oak Table", price: "$850.00", stock: "In Stock" },
                      { name: "Ceramic Ambient Lamp", price: "$120.00", stock: "In Stock" },
                      { name: "Velvet Accent Ottoman", price: "$280.00", stock: "Low Stock" },
                    ].map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-border bg-panel p-3 space-y-2"
                      >
                        <div
                          className="aspect-square rounded-md flex items-center justify-center text-xs text-muted-foreground/60"
                          style={{ backgroundColor: `${draft.primaryColor}20` }}
                        >
                          <span
                            className="font-medium"
                            style={{ color: draft.accentColor }}
                          >
                            Image Placeholder
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-foreground truncate">
                            {item.name}
                          </p>
                          <div className="flex items-center justify-between mt-1">
                            <span
                              className="text-xs font-semibold"
                              style={{ color: draft.accentColor }}
                            >
                              {item.price}
                            </span>
                            <span className="text-[10px] text-emerald-400">
                              {item.stock}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mock Footer */}
                <div className="border-t border-border bg-panel py-3 text-center text-[10px] text-muted-foreground">
                  Powered by Aroma Digital Catalogue Platform
                </div>
              </div>
            </div>
          </div>

          {/* Publish Confirmation Dialog */}
          <Dialog
            open={publishDialogOpen}
            onClose={() => setPublishDialogOpen(false)}
            title="Publish Theme to Live Store?"
          >
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                Publishing will promote your current draft settings to your live public storefront at{" "}
                <strong className="text-foreground font-mono">
                  /s/{storeSlug}
                </strong>
                . The theme version will be incremented from{" "}
                <span className="font-mono text-foreground font-bold">
                  v{theme?.version ?? 0}
                </span>{" "}
                to{" "}
                <span className="font-mono text-emerald-400 font-bold">
                  v{(theme?.version ?? 0) + 1}
                </span>
                .
              </p>

              <div className="flex justify-end gap-3 pt-3">
                <Button
                  variant="ghost"
                  onClick={() => setPublishDialogOpen(false)}
                  disabled={publishing}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handlePublish}
                  disabled={publishing}
                  className="bg-emerald-500 hover:bg-emerald-600 text-black font-semibold"
                >
                  {publishing ? "Publishing..." : "Confirm & Publish"}
                </Button>
              </div>
            </div>
          </Dialog>
        </div>
      </Shell>
    </RequireAuth>
  );
}
