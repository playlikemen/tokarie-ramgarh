"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { isSafeHref } from "@/lib/safe-href";
import type { AnnouncementSettingsValue } from "@/server/validators/settings";

interface AnnouncementBarProps {
  settings: AnnouncementSettingsValue;
  initiallyDismissed: boolean;
}

export function AnnouncementBar({
  settings,
  initiallyDismissed,
}: AnnouncementBarProps) {
  const [dismissed, setDismissed] = useState(initiallyDismissed);
  const [index, setIndex] = useState(0);

  const messages = settings.messages;

  useEffect(() => {
    if (dismissed || messages.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % messages.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [dismissed, messages.length]);

  if (!settings.enabled || messages.length === 0 || dismissed) {
    return null;
  }

  const current = messages[index % messages.length]!;

  function handleDismiss() {
    document.cookie = "tr_ann_dismissed=1; path=/; SameSite=Lax";
    setDismissed(true);
  }

  return (
    <div className="bg-forest-800 text-cream-50">
      <div className="mx-auto flex min-h-10 max-w-[1280px] items-center justify-between gap-2 px-3 py-1.5 text-xs sm:px-6 sm:text-sm lg:px-8">
        <div className="flex items-center gap-1">
          {messages.length > 1 ? (
            <button
              type="button"
              onClick={() =>
                setIndex((prev) => (prev - 1 + messages.length) % messages.length)
              }
              aria-label="Previous announcement"
              className="inline-flex size-7 items-center justify-center rounded-sm text-cream-100/80 hover:bg-forest-700 hover:text-cream-50"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
          ) : (
            <span className="w-7" aria-hidden="true" />
          )}
        </div>

        <p className="min-w-0 flex-1 truncate text-center font-medium">
          {current.href &&
          current.href.startsWith("/") &&
          isSafeHref(current.href) ? (
            <Link
              href={current.href}
              className="underline-offset-4 hover:underline"
            >
              {current.text}
            </Link>
          ) : (
            <span>{current.text}</span>
          )}
        </p>

        <div className="flex items-center gap-1">
          {messages.length > 1 ? (
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % messages.length)}
              aria-label="Next announcement"
              className="inline-flex size-7 items-center justify-center rounded-sm text-cream-100/80 hover:bg-forest-700 hover:text-cream-50"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss announcement"
            className="inline-flex size-7 items-center justify-center rounded-sm text-cream-100/80 hover:bg-forest-700 hover:text-cream-50"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
