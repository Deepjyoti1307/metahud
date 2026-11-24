import type { ReactNode } from "react";

/** Centered, minimal auth layout on the dark canvas. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="font-display text-3xl text-foreground">Aroma</h1>
          <p className="mt-1 text-sm text-muted-foreground">Digital catalogue platform</p>
        </div>
        {children}
      </div>
    </div>
  );
}
