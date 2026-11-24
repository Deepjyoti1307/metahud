import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { EmptyState } from "@/components/ui";

/**
 * Client Admin / Staff home. Real pages (/app/catalog, /app/imports, /app/theme,
 * /app/media, /app/feedback, /app/staff, /app/billing) are built across Days
 * 2–4. This stub proves the shell + store switcher render for client roles.
 */
export default function MerchantPage() {
  return (
    <RequireAuth>
      <Shell title="Store">
        <EmptyState
          title="Your store"
          description="Catalogue, imports, theme, media, feedback, and billing land here on Days 2–4."
        />
      </Shell>
    </RequireAuth>
  );
}
