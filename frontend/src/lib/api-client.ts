import type { ApiError } from "@aroma/shared";

/**
 * Typed fetch wrapper for the Aroma API.
 *  - Bearer access token attached from in-memory storage.
 *  - On a 401, transparently calls POST /api/auth/refresh (HttpOnly cookie)
 *    once and retries the original request. No second retry — a second 401
 *    means the session is truly gone.
 *  - `credentials: "include"` so the HttpOnly refresh cookie is sent cross-site.
 */

const API_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) ||
  "http://localhost:4000";

export type ApiToken = string | null;

const TOKEN_STORAGE_KEY = "aroma_access_token";
const MERCHANT_STORAGE_KEY = "aroma_active_merchant_id";

let accessToken: ApiToken =
  typeof window !== "undefined" ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;
let activeMerchantId: string | null =
  typeof window !== "undefined" ? localStorage.getItem(MERCHANT_STORAGE_KEY) : null;

/** Set by the login/signup response and by successful refreshes. */
export function setAccessToken(token: ApiToken): void {
  accessToken = token;
  if (typeof window !== "undefined") {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }
}

export function getAccessToken(): ApiToken {
  if (!accessToken && typeof window !== "undefined") {
    accessToken = localStorage.getItem(TOKEN_STORAGE_KEY);
  }
  return accessToken;
}

/** Set by the active store selection in AuthContext. */
export function setActiveMerchantId(merchantId: string | null): void {
  activeMerchantId = merchantId;
  if (typeof window !== "undefined") {
    if (merchantId) {
      localStorage.setItem(MERCHANT_STORAGE_KEY, merchantId);
    } else {
      localStorage.removeItem(MERCHANT_STORAGE_KEY);
    }
  }
}

/** Serialize an API error to a user-safe message. */
export function apiErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "error" in err) {
    const e = err as ApiError;
    return e.error?.message ?? "Request failed";
  }
  return "Request failed";
}

async function refreshSession(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (!res.ok) return null;
    const data = await res.json();
    setAccessToken(data.accessToken);
    return data.accessToken as string;
  } catch {
    return null;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  /** Explicit merchant ID context, overrides activeMerchantId. */
  merchantId?: string;
  /** Send the refresh cookie (login/refresh already do; safe to always include). */
  auth?: boolean;
}

export async function api<T = unknown>(
  path: string,
  opts: RequestOptions = {},
  retried = false,
): Promise<T> {
  const headers: Record<string, string> = { ...(opts.headers ?? {}) };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  const currentToken = getAccessToken();
  if (opts.auth !== false && currentToken) headers.Authorization = `Bearer ${currentToken}`;

  const targetMerchantId = opts.merchantId || activeMerchantId;
  if (targetMerchantId && !headers["x-merchant-id"]) {
    headers["x-merchant-id"] = targetMerchantId;
  }

  // Ensure path starts with /api unless it's already an /api route
  const normalizedPath =
    path.startsWith("/api/") || path === "/api"
      ? path
      : `/api${path.startsWith("/") ? "" : "/"}${path}`;

  const res = await fetch(`${API_BASE}${normalizedPath}`, {
    method: opts.method ?? "GET",
    headers,
    credentials: "include",
    body:
      opts.body !== undefined
        ? typeof opts.body === "string"
          ? opts.body
          : JSON.stringify(opts.body)
        : undefined,
  });

  // One transparent refresh-and-retry on 401.
  if (res.status === 401 && !retried) {
    const newToken = await refreshSession();
    if (newToken) {
      return api<T>(path, opts, true);
    }
    setAccessToken(null);
    // Terminal 401: the session is truly gone (missing/expired Bearer AND a
    // failed refresh). Don't surface a raw "Missing Bearer access token"
    // error to the caller — bounce to the login page so a hard refresh or a
    // dead cookie self-heals. (Refresh calls never carry a Bearer, so they
    // can't loop here.)
    if (typeof window !== "undefined" && !path.includes("/auth/")) {
      window.location.replace("/login");
    }
    // Fall through to return the 401 body so the caller can redirect to login.
  }

  const text = await res.text();
  const json = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw Object.assign(new Error(apiErrorMessage(json) || `HTTP ${res.status}`), {
      status: res.status,
      body: json,
    });
  }

  return json as T;
}

export { API_BASE };
