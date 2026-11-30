"use client";

import * as React from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { StaffTable } from "@/components/staff/StaffTable";
import { InviteModal } from "@/components/staff/InviteModal";
import { Button, Skeleton } from "@/components/ui";
import { api, apiErrorMessage } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type {
  StaffListDTO,
  StaffMemberDTO,
  StaffInviteDTO,
  AllowedStaffPermission,
} from "@aroma/shared";

export default function StaffPage() {
  const { activeMerchantId, can } = useAuth();

  const [members, setMembers] = React.useState<StaffMemberDTO[]>([]);
  const [invites, setInvites] = React.useState<StaffInviteDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [inviteModalOpen, setInviteModalOpen] = React.useState(false);

  const canManage = can("STAFF_PERMISSION_MANAGE") || can("STAFF_INVITE");

  const fetchStaff = React.useCallback(async () => {
    if (!activeMerchantId) return;
    setLoading(true);
    try {
      const res = await api<{ ok: boolean; data: StaffListDTO }>("/api/store/staff");
      setMembers(res.data.members);
      setInvites(res.data.invites);
    } catch (err) {
      console.error("Failed to load staff list:", err);
    } finally {
      setLoading(false);
    }
  }, [activeMerchantId]);

  React.useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  async function handleSendInvite(
    email: string,
    permissions: AllowedStaffPermission[],
  ): Promise<StaffInviteDTO> {
    const res = await api<{ ok: boolean; data: StaffInviteDTO }>(
      "/api/store/invites",
      {
        method: "POST",
        body: { email, permissions },
      },
    );
    fetchStaff();
    return res.data;
  }

  async function handleRemoveStaff(membershipId: string) {
    try {
      await api(`/api/store/staff/${membershipId}`, { method: "DELETE" });
      fetchStaff();
    } catch (err) {
      alert(apiErrorMessage(err));
    }
  }

  async function handleRevokeInvite(inviteId: string) {
    try {
      await api(`/api/store/invites/${inviteId}`, { method: "DELETE" });
      fetchStaff();
    } catch (err) {
      alert(apiErrorMessage(err));
    }
  }

  return (
    <RequireAuth>
      <Shell title="Store Team">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-2xl text-foreground font-semibold">
                Team & Staff Access
              </h1>
              <p className="text-sm text-muted-foreground">
                Manage merchant staff members and send cryptographic single-use invitation tokens.
              </p>
            </div>

            {canManage && (
              <Button variant="primary" onClick={() => setInviteModalOpen(true)}>
                + Invite Staff
              </Button>
            )}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <StaffTable
              members={members}
              invites={invites}
              onRemoveStaff={handleRemoveStaff}
              onRevokeInvite={handleRevokeInvite}
              canManage={canManage}
            />
          )}

          <InviteModal
            open={inviteModalOpen}
            onClose={() => setInviteModalOpen(false)}
            onSendInvite={handleSendInvite}
          />
        </div>
      </Shell>
    </RequireAuth>
  );
}
