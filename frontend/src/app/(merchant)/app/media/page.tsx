"use client";

import * as React from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { Card, Button, Badge, EmptyState, Select, Label, Input } from "@/components/ui";
import { api, getAccessToken, API_BASE } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { ProductDTO } from "@aroma/shared";

interface ProductWithMedia extends ProductDTO {
  media?: Array<{
    id: string;
    url: string;
    altText: string | null;
    sortOrder: number;
    size: number | null;
  }>;
}

export default function MediaManagerPage() {
  const { activeMerchantId } = useAuth();
  const [products, setProducts] = React.useState<ProductWithMedia[]>([]);
  const [selectedProductId, setSelectedProductId] = React.useState<string>("");
  const [loading, setLoading] = React.useState(true);
  const [uploading, setUploading] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  async function loadProducts() {
    try {
      const res = await api<{ items: ProductWithMedia[] }>("/catalog/products?pageSize=100");
      if (res.items) {
        setProducts(res.items);
        if (!selectedProductId && res.items.length > 0) {
          setSelectedProductId(res.items[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to load products for media:", err);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    loadProducts();
  }, []);

  const currentProduct = products.find((p) => p.id === selectedProductId);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedProductId) return;

    setUploading(true);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("altText", file.name.replace(/\.[^/.]+$/, ""));

      const token = getAccessToken();
      const res = await fetch(`${API_BASE}/api/catalog/products/${selectedProductId}/media`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-merchant-id": activeMerchantId || "",
        },
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Upload failed");
      }

      setNotice("Media uploaded successfully!");
      await loadProducts();
    } catch (err: any) {
      console.error("Upload error:", err);
      alert(err.message || "Failed to upload image");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDeleteMedia(mediaId: string) {
    if (!selectedProductId || !confirm("Remove this image?")) return;
    try {
      await api(`/catalog/products/${selectedProductId}/media/${mediaId}`, {
        method: "DELETE",
      });
      setNotice("Image removed.");
      await loadProducts();
    } catch (err) {
      console.error("Delete error:", err);
      alert("Failed to delete media");
    }
  }

  return (
    <RequireAuth>
      <Shell title="Product Media Gallery">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              Manage product media, photo galleries, and plan entitlements (Starter: 2 photos, Pro: 10 photos).
            </p>
          </div>

          {notice && (
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-400 flex items-center justify-between">
              <span>{notice}</span>
              <button onClick={() => setNotice(null)} className="text-emerald-400">
                ✕
              </button>
            </div>
          )}

          {/* Product Selector & Upload Controls */}
          <Card className="bg-panel border-border p-5 space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-4">
              <div className="flex-1 space-y-1.5">
                <Label>Select Product to Manage Media</Label>
                <Select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  disabled={loading || products.length === 0}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku}) — {p.media?.length ?? 0} photos
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                />
                <Button
                  variant="primary"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || !selectedProductId}
                  className="w-full sm:w-auto"
                >
                  {uploading ? "Uploading..." : "+ Upload Photo"}
                </Button>
              </div>
            </div>
          </Card>

          {/* Media Grid */}
          <div className="space-y-3">
            <h3 className="text-base font-display text-foreground">
              Gallery Images ({currentProduct?.media?.length ?? 0})
            </h3>

            {!currentProduct?.media || currentProduct.media.length === 0 ? (
              <EmptyState
                title="No images uploaded for this product"
                description="Upload JPEG, PNG, or WebP images to display in your public storefront gallery."
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {currentProduct.media.map((m, idx) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-border bg-panel overflow-hidden group relative flex flex-col"
                  >
                    <div className="aspect-square bg-panel-2 relative overflow-hidden">
                      <img
                        src={`http://localhost:4000${m.url}`}
                        alt={m.altText || "Product photo"}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <Badge className="absolute top-2 left-2 text-[10px] bg-black/60 text-white backdrop-blur-sm">
                        #{idx + 1}
                      </Badge>
                    </div>

                    <div className="p-2.5 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground truncate max-w-[90px]">
                        {m.altText || "Photo"}
                      </span>
                      <button
                        onClick={() => handleDeleteMedia(m.id)}
                        className="text-red-400 hover:text-red-300 font-semibold text-xs"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Shell>
    </RequireAuth>
  );
}
