"use client";

import * as React from "react";
import {
  setAccessToken,
  setActiveMerchantId as setApiClientMerchantId,
  api,
} from "./api-client";
import type { Permission, Role, UserDTO } from "@aroma/shared";
import { hasPermission } from "@aroma/shared";

export interface MerchantMembership {
  merchantId: string;
  permissions: Permission[];
  merchant?: { slug: string; name: string };
}

interface MeResponse {
  user: UserDTO;
  memberships: MerchantMembership[];
}

export interface AuthContextValue {
  user: UserDTO | null;
  memberships: MerchantMembership[];
  /** The merchant the client is currently acting on (client roles only). */
  activeMerchantId: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserDTO>;
  signup: (payload: {
    email: string;
    password: string;
    merchantName: string;
    ref?: string;
  }) => Promise<UserDTO>;
  logout: () => Promise<void>;
  selectMerchant: (merchantId: string) => void;
  /** Capability check for the active tenant (client roles) or role matrix. */
  can: (permission: Permission) => boolean;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

/** Where each role's home workspace lives. */
export function homeForRole(role: Role): string {
  switch (role) {
    case "MAIN_ADMIN":
      return "/platform";
    case "SALES_ADMIN":
    case "SALES_REP":
      return "/sales";
    default:
      return "/app";
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<UserDTO | null>(null);
  const [memberships, setMemberships] = React.useState<MerchantMembership[]>([]);
  const [activeMerchantId, setActiveMerchantId] = React.useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("aroma_active_merchant_id");
    }
    return null;
  });
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    setApiClientMerchantId(activeMerchantId);
  }, [activeMerchantId]);

  React.useEffect(() => {
    // Hydrate from an existing refresh cookie via /me. If unauthenticated we
    // simply stay logged out.
    api<MeResponse>("/api/auth/me")
      .then((me) => {
        setUser(me.user);
        setMemberships(me.memberships);
        const first = me.memberships[0];
        if (first?.merchantId) setActiveMerchantId(first.merchantId);
      })
      .catch(() => {
        setUser(null);
        setMemberships([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      memberships,
      activeMerchantId,
      loading,
      async login(email, password) {
        const data = await api<{ user: UserDTO; accessToken: string }>(
          "/api/auth/login",
          { method: "POST", body: { email, password } },
        );
        setAccessToken(data.accessToken);
        setUser(data.user);
        await refreshMe();
        return data.user;
      },
      async signup(payload) {
        const data = await api<{ user: UserDTO; accessToken: string }>(
          "/api/auth/signup",
          { method: "POST", body: payload },
        );
        setAccessToken(data.accessToken);
        setUser(data.user);
        await refreshMe();
        return data.user;
      },
      async logout() {
        await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
        setAccessToken(null);
        setUser(null);
        setMemberships([]);
        setActiveMerchantId(null);
        if (typeof window !== "undefined") {
          localStorage.removeItem("aroma_active_merchant_id");
        }
      },
      selectMerchant(merchantId) {
        setActiveMerchantId(merchantId);
      },
      can(permission) {
        if (!user) return false;
        if (user.role === "MAIN_ADMIN" || user.role === "SALES_ADMIN" || user.role === "SALES_REP") {
          return hasPermission(user.role, permission);
        }
        const active = memberships.find((m) => m.merchantId === activeMerchantId);
        return hasPermission(user.role, permission, active?.permissions ?? []);
      },
    }),
    [user, memberships, activeMerchantId, loading],
  );

  async function refreshMe() {
    const me = await api<MeResponse>("/api/auth/me").catch(() => null);
    if (me) {
      setMemberships(me.memberships);
      const first = me.memberships[0];
      if (first?.merchantId) setActiveMerchantId(first.merchantId);
    }
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
