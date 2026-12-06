"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RootError({
  retry,
  reset,
}: {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}) {
  const handleRetry = retry ?? reset;

  return (
    <main
      id="main-content"
      className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center"
    >
      <div className="max-w-md rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-8 shadow-[var(--shadow-card)]">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-danger-100 text-danger-600">
          <AlertTriangle className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-h2 text-ink-900">Something went wrong</h1>
        <p className="mt-2 text-sm text-ink-600">
          We ran into an unexpected problem loading this page. Your data is safe;
          please try again.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {handleRetry ? (
            <Button type="button" onClick={() => handleRetry()}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Try again
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <Link href="/">Return home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
