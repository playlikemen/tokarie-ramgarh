"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

interface OAuthButtonsProps {
  callbackURL: string;
  googleEnabled: boolean;
  microsoftEnabled: boolean;
  mode?: "signin" | "link";
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  );
}

function MicrosoftGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
      <rect x="2.5" y="2.5" width="9" height="9" fill="#F25022" />
      <rect x="12.5" y="2.5" width="9" height="9" fill="#7FBA00" />
      <rect x="2.5" y="12.5" width="9" height="9" fill="#00A4EF" />
      <rect x="12.5" y="12.5" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}

export function OAuthButtons({
  callbackURL,
  googleEnabled,
  microsoftEnabled,
  mode = "signin",
}: OAuthButtonsProps) {
  const [busyProvider, setBusyProvider] = useState<"google" | "microsoft" | null>(null);

  async function handleProvider(provider: "google" | "microsoft") {
    const enabled = provider === "google" ? googleEnabled : microsoftEnabled;
    if (!enabled) {
      toast.info(
        `${provider === "google" ? "Google" : "Microsoft"} OAuth client credentials are not yet configured on this server.`,
      );
      return;
    }

    setBusyProvider(provider);
    try {
      const res =
        mode === "link"
          ? await authClient.linkSocial({ provider, callbackURL })
          : await authClient.signIn.social({ provider, callbackURL });
      if (res.error) {
        toast.error(res.error.message ?? `Could not connect ${provider}.`);
        setBusyProvider(null);
      }
    } catch {
      toast.error(`Unable to reach ${provider} sign-in. Please retry.`);
      setBusyProvider(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline"
          loading={busyProvider === "google"}
          disabled={busyProvider !== null}
          onClick={() => void handleProvider("google")}
          className="w-full justify-center gap-2"
        >
          <GoogleGlyph />
          <span>{mode === "link" ? "Link Google" : "Continue with Google"}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          loading={busyProvider === "microsoft"}
          disabled={busyProvider !== null}
          onClick={() => void handleProvider("microsoft")}
          className="w-full justify-center gap-2"
        >
          <MicrosoftGlyph />
          <span>{mode === "link" ? "Link Microsoft" : "Continue with Microsoft"}</span>
        </Button>
      </div>
      {!googleEnabled || !microsoftEnabled ? (
        <p className="text-center text-[11px] text-ink-500">
          OAuth account linking is supported for Google and Microsoft; set provider keys in environment to activate live redirects.
        </p>
      ) : null}
    </div>
  );
}
