/**
 * Public storefront — no login required. Day 1 provides a themed placeholder
 * proving the `/s/[storeSlug]` route and published-theme application path;
 * the real catalog browsing (search, grid/list, pagination, media) is Day 2.
 */
export default function PublicStorePage({
  params,
}: {
  params: { storeSlug: string };
}) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border px-6 py-4">
        <h1 className="font-display text-2xl">Store: {params.storeSlug}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Public storefront (full catalog browsing lands on Day 2).
        </p>
      </header>
      <main className="p-6">
        <p className="text-sm text-muted-foreground">
          Published products, categories, and theme will render here.
        </p>
      </main>
    </div>
  );
}
