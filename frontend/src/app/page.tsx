import Link from "next/link";
import { Button } from "@/components/ui";

/**
 * Marketing / entry home. For the demo this is a minimal landing that routes
 * to auth; real marketing pages (features, pricing, about) are out of scope
 * for the assessment and stay lightweight.
 */
export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6 text-foreground">
      <h1 className="font-display text-4xl md:text-5xl">Aroma</h1>
      <p className="mt-3 max-w-md text-center text-muted-foreground">
        A multi-tenant digital catalogue platform connecting merchant
        acquisition, sales attribution, catalogue publishing, and subscription
        management.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/login">
          <Button>Sign in</Button>
        </Link>
        <Link href="/signup">
          <Button variant="secondary">Create a store</Button>
        </Link>
      </div>
    </main>
  );
}
