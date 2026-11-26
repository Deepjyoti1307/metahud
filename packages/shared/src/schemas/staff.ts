import { z } from "zod";
import { emailSchema, passwordSchema } from "./auth";

/**
 * Explicit subset of permissions that may be granted to merchant staff.
 * Crucially, BILLING_READ and BILLING_WRITE are completely omitted from this
 * list, enforcing the PRD invariant that staff can never access or modify billing.
 */
export const ALLOWED_STAFF_PERMISSIONS = [
  "CATALOG_READ",
  "CATALOG_WRITE",
  "CATEGORY_WRITE",
  "MEDIA_WRITE",
  "FEEDBACK_READ",
] as const;

export type AllowedStaffPermission = (typeof ALLOWED_STAFF_PERMISSIONS)[number];

export const createStaffInviteSchema = z.object({
  email: emailSchema,
  permissions: z
    .array(z.enum(ALLOWED_STAFF_PERMISSIONS))
    .min(1, "At least one permission is required"),
});
export type CreateStaffInviteInput = z.infer<typeof createStaffInviteSchema>;

export const updateStaffPermissionsSchema = z.object({
  permissions: z
    .array(z.enum(ALLOWED_STAFF_PERMISSIONS))
    .min(1, "At least one permission is required"),
});
export type UpdateStaffPermissionsInput = z.infer<typeof updateStaffPermissionsSchema>;

export const staffInviteAcceptSchema = z.object({
  token: z.string().min(1, "Invite token is required"),
  password: passwordSchema.optional(),
  name: z.string().trim().min(1).max(100).optional(),
});
export type StaffInviteAcceptInput = z.infer<typeof staffInviteAcceptSchema>;
