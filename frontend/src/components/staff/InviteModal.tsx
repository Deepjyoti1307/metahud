"use client";

import * as React from "react";
import { Button, Input, Dialog } from "@/components/ui";
import {
  ALLOWED_STAFF_PERMISSIONS,
  type AllowedStaffPermission,
  type StaffInviteDTO,
} from "@aroma/shared";

interface InviteModalProps {
  open: boolean;
  onClose: () => void;
  onSendInvite: (email: string, permissions: AllowedStaffPermission[]) => Promise<StaffInviteDTO>;
}

export function InviteModal({ open, onClose, onSendInvite }: InviteModalProps) {
  const [email, setEmail] = React.useState("");
  const [permissions, setPermissions] = React.useState<AllowedStaffPermission[]>([
    "CATALOG_READ",
    "CATALOG_WRITE",
  ]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [createdInvite, setCreatedInvite] = React.useState<StaffInviteDTO | null>(null);
  const [copied, setCopied] = React.useState(false);

  function togglePermission(p: AllowedStaffPermission) {
    if (permissions.includes(p)) {
      setPermissions(permissions.filter((x) => x !== p));
    } else {
      setPermissions([...permissions, p]);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError("Email is required");
      return;
    }
    if (permissions.length === 0) {
      setError("Please grant at least one permission");
      return;
    }

    setIsSubmitting(true);
    try {
      const invite = await onSendInvite(email.trim(), permissions);
      setCreatedInvite(invite);
    } catch (err: any) {
      setError(err?.message || "Failed to create invitation");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReset() {
    setEmail("");
    setPermissions(["CATALOG_READ", "CATALOG_WRITE"]);
    setCreatedInvite(null);
    setCopied(false);
    setError(null);
    onClose();
  }

  return (
    <Dialog open={open} onClose={handleReset} title="Invite Staff Member">
      {createdInvite ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-emerald-800/40 bg-emerald-950/30 p-4 text-emerald-300">
            <p className="font-medium">Invitation Created Successfully!</p>
            <p className="mt-1 text-xs opacity-90">
              Share the one-time invite token or link below with <strong>{createdInvite.email}</strong>.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              One-Time Invite Token
            </label>
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={createdInvite.inviteToken || ""}
                className="font-mono text-xs"
              />
              <Button
                variant="secondary"
                onClick={() => {
                  if (createdInvite.inviteToken) {
                    navigator.clipboard.writeText(createdInvite.inviteToken);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }
                }}
              >
                {copied ? "Copied!" : "Copy"}
              </Button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button variant="primary" onClick={handleReset}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-900/50 bg-rose-950/40 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Email Address *
            </label>
            <Input
              type="email"
              placeholder="colleague@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-2">
              Permissions to Grant
            </label>
            <div className="space-y-2 rounded-lg border border-border bg-panel-2/30 p-3">
              {ALLOWED_STAFF_PERMISSIONS.map((perm) => (
                <label
                  key={perm}
                  className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={permissions.includes(perm)}
                    onChange={() => togglePermission(perm)}
                    className="rounded border-zinc-700 bg-zinc-800 text-primary"
                  />
                  <span>{perm.replace(/_/g, " ")}</span>
                </label>
              ))}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Billing access is restricted and cannot be granted to staff accounts.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="ghost" onClick={handleReset}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? "Generating..." : "Generate Invite"}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
