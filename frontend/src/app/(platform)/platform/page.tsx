import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { EmptyState } from "@/components/ui";

/**
 * Main Admin home. Real sub-routes (/platform/merchants, /sales, /audit) are
 * built in Day 3 (3D). This stub proves the shell renders for MAIN_ADMIN.
 */
export default function PlatformPage() {
  return (
    <RequireAuth>
      <Shell title="Platform">
        <EmptyState
          title="Platform admin"
          description="Merchant, sales-account, and audit controls land here on Day 3."
        />
      </Shell>
    </RequireAuth>
  );
}
