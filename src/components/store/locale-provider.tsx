"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { Globe } from "lucide-react";
import {
  LOCALE_COOKIE,
  LOCALE_STORAGE_KEY,
  TR_DICT,
  parseLocale,
  type TokrieDictionary,
  type TokrieLocale,
} from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface LocaleContextValue {
  locale: TokrieLocale;
  setLocale: (next: TokrieLocale) => void;
  t: TokrieDictionary;
}

const LOCALE_CHANGE_EVENT = "tokrie:locale-change";

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  setLocale: () => {},
  t: TR_DICT.en,
});

function readClientLocale(): TokrieLocale {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]+)`),
  );
  if (match?.[1]) {
    return parseLocale(decodeURIComponent(match[1]));
  }
  try {
    return parseLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
  } catch {
    return "en";
  }
}

function subscribeLocale(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onStoreChange();
  window.addEventListener(LOCALE_CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(LOCALE_CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore<TokrieLocale>(
    subscribeLocale,
    readClientLocale,
    () => "en",
  );

  useEffect(() => {
    document.documentElement.lang = locale === "hi" ? "hi-IN" : "en-IN";
  }, [locale]);

  const setLocale = useCallback((next: TokrieLocale) => {
    if (typeof document !== "undefined") {
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    }
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors in private browsing.
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(LOCALE_CHANGE_EVENT));
    }
  }, []);

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t: TR_DICT[locale] }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useTokrieLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}

export function LanguageToggle({
  tone = "light",
  variant = "segmented",
  className,
}: {
  tone?: "light" | "dark";
  variant?: "segmented" | "compact";
  className?: string;
}) {
  const { locale, setLocale } = useTokrieLocale();
  const isDark = tone === "dark";

  if (variant === "compact") {
    const nextLocale = locale === "en" ? "hi" : "en";
    return (
      <button
        type="button"
        onClick={() => setLocale(nextLocale)}
        title={locale === "en" ? "हिन्दी में देखें" : "View in English"}
        className={cn(
          "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-beige-200/80 hover:text-ink-900",
          className,
        )}
      >
        <Globe className="size-4 text-forest-700" aria-hidden="true" />
        {locale === "en" ? <span lang="hi">हिं</span> : <span>EN</span>}
        <span className="sr-only">
          {locale === "en"
            ? " (Switch language to Hindi)"
            : " (Switch language to English)"}
        </span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={cn(
        "inline-flex items-center rounded-[var(--radius-md)] border p-0.5 text-xs font-semibold",
        isDark
          ? "border-forest-700 bg-forest-800/80 text-cream-100"
          : "border-beige-300 bg-cream-50 text-ink-800",
        className,
      )}
    >
      <Globe
        className={cn(
          "mx-1.5 size-3.5 shrink-0",
          isDark ? "text-cream-100/75" : "text-forest-700",
        )}
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        className={cn(
          "cursor-pointer rounded-[calc(var(--radius-md)-4px)] px-2 py-1 transition-colors",
          locale === "en"
            ? isDark
              ? "bg-cream-50 text-forest-900"
              : "bg-forest-700 text-cream-50"
            : isDark
              ? "text-cream-100/75 hover:text-cream-50"
              : "text-ink-600 hover:text-ink-900",
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLocale("hi")}
        aria-pressed={locale === "hi"}
        lang="hi"
        className={cn(
          "cursor-pointer rounded-[calc(var(--radius-md)-4px)] px-2 py-1 transition-colors",
          locale === "hi"
            ? isDark
              ? "bg-cream-50 text-forest-900"
              : "bg-forest-700 text-cream-50"
            : isDark
              ? "text-cream-100/75 hover:text-cream-50"
              : "text-ink-600 hover:text-ink-900",
        )}
      >
        हिं
      </button>
    </div>
  );
}
