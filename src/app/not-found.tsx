import Link from "next/link";
import { Compass } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center"
    >
      <Logo className="mb-8" />
      <div className="max-w-md rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-8 shadow-[var(--shadow-card)]">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-beige-200 text-forest-700">
          <Compass className="size-6" aria-hidden="true" />
        </div>
        <p className="text-eyebrow text-terracotta-600">404 · Page not found</p>
        <h1 className="text-h2 mt-2 text-ink-900">
          This aisle is empty
        </h1>
        <p className="mt-2 text-sm text-ink-600">
          The page you are looking for may have moved or no longer exists.
          Explore Ramgarh&apos;s local bazaar from the home page or catalog.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild>
            <Link href="/">Back to home</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/shop">Browse products</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
