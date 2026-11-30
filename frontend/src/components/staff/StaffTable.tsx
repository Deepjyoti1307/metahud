"use client";

import * as React from "react";
import type { StaffMemberDTO, StaffInviteDTO } from "@aroma/shared";
import { Badge, Button, EmptyState } from "@/components/ui";

interface StaffTableProps {
  members: StaffMemberDTO[];
  invites: StaffInviteDTO[];
  onRemoveStaff: (id: string) => Promise<void>;
  onRevokeInvite: (id: string) => Promise<void>;
  canManage?: boolean;
}

export function StaffTable({
  members,
  invites,
  onRemoveStaff,
  onRevokeInvite,
  canManage = true,
}: StaffTableProps) {
  if (members.length === 0 && invites.length === 0) {
    return (
      <EmptyState
        title="No team members yet"
        description="Invite staff to collaborate on your store catalogue, media, and theme."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Active Team Members */}
      <div className="rounded-xl border border-border bg-panel overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="font-display text-base text-foreground">Active Team Members</h3>
          <p className="text-xs text-muted-foreground">
            Members with active access to your store workspace.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-panel-2/50 text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Granted Permissions</th>
                <th className="px-4 py-3 font-medium">Status</th>
                {canManage && <th className="px-4 py-3 font-medium text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-panel-2/40 transition">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {m.email}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      className={
                        m.role === "CLIENT_ADMIN"
                          ? "border-violet-700 bg-violet-950/40 text-violet-300"
                          : "border-zinc-700 bg-zinc-800 text-zinc-300"
                      }
                    >
                      {m.role === "CLIENT_ADMIN" ? "Owner (Admin)" : "Staff Member"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {m.role === "CLIENT_ADMIN" ? (
                        <span className="text-xs text-muted-foreground italic">
                          Full store owner access
                        </span>
                      ) : m.permissions.length > 0 ? (
                        m.permissions.map((p) => (
                          <span
                            key={p}
                            className="rounded bg-panel-2 px-1.5 py-0.5 text-[10px] text-muted-foreground border border-border"
                          >
                            {p.replace(/_/g, " ")}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground italic">
                          No extra permissions
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {m.status}
                    </span>
                  </td>
                  {canManage && (
                    <td className="px-4 py-3 text-right">
                      {m.role !== "CLIENT_ADMIN" && (
                        <Button
                          variant="destructive"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => {
                            if (confirm(`Remove staff member ${m.email}?`)) {
                              onRemoveStaff(m.id);
                            }
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending Invitations */}
      {invites.length > 0 && (
        <div className="rounded-xl border border-border bg-panel overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <h3 className="font-display text-base text-foreground">Pending Invitations</h3>
            <p className="text-xs text-muted-foreground">
              Invitations sent that are awaiting acceptance. Expire after 7 days.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-panel-2/50 text-xs text-muted-foreground uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-medium">Invited Email</th>
                  <th className="px-4 py-3 font-medium">Permissions</th>
                  <th className="px-4 py-3 font-medium">Expires</th>
                  {canManage && <th className="px-4 py-3 font-medium text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invites.map((inv) => (
                  <tr key={inv.id} className="hover:bg-panel-2/40 transition">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {inv.email}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {inv.permissions.map((p) => (
                          <span
                            key={p}
                            className="rounded bg-panel-2 px-1.5 py-0.5 text-[10px] text-muted-foreground border border-border"
                          >
                            {p.replace(/_/g, " ")}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {new Date(inv.expiresAt).toLocaleDateString()}
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          className="h-8 px-2.5 text-xs text-rose-400 hover:text-rose-300"
                          onClick={() => {
                            if (confirm(`Revoke invite for ${inv.email}?`)) {
                              onRevokeInvite(inv.id);
                            }
                          }}
                        >
                          Revoke
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
