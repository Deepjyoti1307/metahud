import type { Role } from "@aroma/shared";

declare global {
  namespace Express {
    interface Request {
      /** Populated by authenticate() from the verified JWT. */
      user?: {
        id: string;
        email: string;
        role: Role;
        status: string;
      };
      /** Populated by authorize() when a tenant action is scoped to a merchant. */
      merchant?: {
        merchantId: string;
        storeId: string;
        permissions: string[];
      };
    }
  }
}

export {};
