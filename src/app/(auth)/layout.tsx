import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { TokriPattern } from "@/components/shared/tokri-pattern";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-forest-800 p-10 text-cream-100 lg:flex">
        <div>
          <Link href="/">
            <Logo tone="light" showTagline />
            <span className="sr-only"> — Home</span>
          </Link>
        </div>

        <div className="max-w-md space-y-4">
          <p className="text-eyebrow text-terracotta-100">
            Ramgarh District Marketplace
          </p>
          <h1 className="text-h1 text-cream-50">
            Ramgarh ka apna local bazaar.
          </h1>
          <p className="text-base text-cream-100/80">
            Sign in to track your orders, manage saved delivery addresses, save
            favourite local products, and shop directly from Ramgarh makers and
            growers.
          </p>
        </div>

        <div className="space-y-4">
          <TokriPattern className="text-forest-500/40" />
          <p className="text-xs text-cream-100/70">
            Need help? Visit{" "}
            <Link href="/contact" className="underline underline-offset-4">
              Contact &amp; Support
            </Link>
            .
          </p>
        </div>
      </aside>

      <main
        id="main-content"
        className="flex flex-col justify-center bg-cream-100 px-4 py-10 sm:px-8 lg:px-12"
      >
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link href="/">
              <Logo showTagline />
              <span className="sr-only"> — Home</span>
            </Link>
          </div>
          <div className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] sm:p-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
