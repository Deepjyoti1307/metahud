import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { EmptyState } from "@/components/ui";

/**
 * Sales Admin / Rep home. Real dashboards (/sales/referrals, /leads, /team)
 * are built in Day 3 (3D). This stub proves the shell for sales roles.
 */
export default function SalesPage() {
  return (
    <RequireAuth>
      <Shell title="Sales">
        <EmptyState
          title="Sales workspace"
          description="Referral, lead, and team dashboards land here on Day 3."
        />
      </Shell>
    </RequireAuth>
  );
}
