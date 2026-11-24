"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth, homeForRole } from "@/lib/auth-context";
import { Skeleton } from "@/components/ui";

/**
 * Guards a workspace: while hydrating, shows a skeleton; anonymous users are
 * redirected to /login; authenticated users are sent to their role's home
 * when they land on the bare root.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
    } else if (pathname === "/platform" || pathname === "/sales" || pathname === "/app") {
      // Already on a workspace home — no redirect needed.
    } else if (pathname === "/") {
      router.replace(homeForRole(user.role));
    }
  }, [user, loading, router, pathname]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-40 w-full" />
      </div>
    );
  }
  if (!user) return null;
  return <>{children}</>;
}
