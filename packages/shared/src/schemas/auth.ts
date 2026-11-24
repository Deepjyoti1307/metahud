import { z } from "zod";

/**
 * Auth request/response contracts. Shared by the Express API boundary and the
 * frontend api-client so both sides validate against the same source of truth.
 */

export const emailSchema = z.string().trim().toLowerCase().email();

// Demo password policy — non-production.
export const passwordSchema = z.string().min(8, "Password must be at least 8 characters");

/**
 * Merchant signup. `ref` is the non-guessable Sales Rep referral token captured
 * from `/signup?ref=<token>`. The backend validates the token server-side and
 * records the referral ONCE — a client-supplied Sales ID string is never
 * trusted as proof.
 */
export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  merchantName: z.string().trim().min(2).max(120),
  ref: z.string().trim().min(1).max(200).optional(),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const refreshSchema = z.object({
  // Refresh token travels in the HttpOnly cookie; body schema exists for
  // explicit refresh calls and is validated defensively.
  refreshToken: z.string().optional(),
});
export type RefreshInput = z.infer<typeof refreshSchema>;

export const inviteAcceptSchema = z.object({
  token: z.string().min(1),
  email: emailSchema.optional(),
  password: passwordSchema.optional(),
});
export type InviteAcceptInput = z.infer<typeof inviteAcceptSchema>;
