"use client";

import { CheckCircle2, Link2 } from "lucide-react";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Badge } from "@/components/ui/badge";

interface LinkedAccountsCardProps {
  providers: string[];
  googleEnabled: boolean;
  microsoftEnabled: boolean;
}

const LABELS: Record<string, string> = {
  credential: "Email & Password",
  google: "Google",
  microsoft: "Microsoft",
};

export function LinkedAccountsCard({
  providers,
  googleEnabled,
  microsoftEnabled,
}: LinkedAccountsCardProps) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] sm:p-8">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link2 className="size-5 text-forest-700" aria-hidden="true" />
            <h2 className="text-h3 text-ink-900">Connected Sign-In Methods</h2>
          </div>
          <Badge variant="outline">Account Linking</Badge>
        </div>

        <p className="text-sm text-ink-600">
          Connect Google or Microsoft to sign in seamlessly while keeping your saved addresses and order history.
        </p>

        <div className="flex flex-wrap gap-2">
          {providers.map((p) => (
            <span
              key={p}
              className="inline-flex items-center gap-1.5 rounded-full border border-forest-600/30 bg-forest-100/60 px-3 py-1 text-xs font-medium text-forest-900"
            >
              <CheckCircle2 className="size-3.5 text-forest-700" aria-hidden="true" />
              <span>{LABELS[p] ?? p}</span>
            </span>
          ))}
        </div>

        <OAuthButtons
          callbackURL="/account/profile"
          googleEnabled={googleEnabled}
          microsoftEnabled={microsoftEnabled}
          mode="link"
        />
      </div>
    </section>
  );
}
