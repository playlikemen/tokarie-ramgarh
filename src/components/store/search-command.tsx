"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Clock,
  FolderTree,
  Package,
  Search,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/lib/money";

const RECENT_KEY = "tr_recent_searches";
const MAX_RECENT = 8;

interface SuggestResponse {
  products: Array<{ slug: string; name: string; pricePaise: number }>;
  categories: Array<{ slug: string; name: string }>;
  sellers: Array<{ slug: string; name: string }>;
}

function readRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string").slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(term: string): string[] {
  const clean = term.trim();
  if (!clean || typeof window === "undefined") return readRecentSearches();
  const prev = readRecentSearches().filter(
    (item) => item.toLowerCase() !== clean.toLowerCase(),
  );
  const next = [clean, ...prev].slice(0, MAX_RECENT);
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function SearchCommand({
  triggerClassName,
}: {
  triggerClassName?: string;
} = {}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [results, setResults] = useState<SuggestResponse>({
    products: [],
    categories: [],
    sellers: [],
  });

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setRecent(readRecentSearches());
    }
    setOpen(nextOpen);
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => {
          const next = !prev;
          if (next) {
            setRecent(readRecentSearches());
          }
          return next;
        });
      }
    };
    const onOpenSearch = () => {
      setRecent(readRecentSearches());
      setOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("tokrie:open-search", onOpenSearch);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("tokrie:open-search", onOpenSearch);
    };
  }, []);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search/suggest?q=${encodeURIComponent(clean)}`,
          { signal: controller.signal },
        );
        if (res.ok) {
          const data = (await res.json()) as SuggestResponse;
          setResults(data);
        }
      } catch {
        // Abort or transient error
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  function navigateToSearch(term: string) {
    const clean = term.trim();
    if (!clean) return;
    setRecent(saveRecentSearch(clean));
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(clean)}`);
  }

  function handleClearRecent() {
    setRecent([]);
    try {
      window.localStorage.removeItem(RECENT_KEY);
    } catch {
      // Ignore
    }
  }

  const hasResults =
    results.products.length > 0 ||
    results.categories.length > 0 ||
    results.sellers.length > 0;

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => handleOpenChange(true)}
        aria-label="Search products, categories, or sellers"
        title="Search (Ctrl+K)"
        className={
          triggerClassName ??
          "size-10 rounded-full text-ink-800 hover:bg-beige-200/80 hover:text-forest-700 xl:w-auto xl:gap-2 xl:px-3"
        }
      >
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <span className="hidden text-sm font-medium text-ink-600 xl:inline">
          Search
        </span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="top-[14%] translate-y-0 gap-0 p-0 sm:max-w-xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Search Ramgarh की Tokrie</DialogTitle>
            <DialogDescription>
              Search products, categories, and local sellers.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateToSearch(query);
            }}
            className="flex items-center gap-2 border-b border-beige-300 px-3 py-2.5"
          >
            <Search
              className="size-4 shrink-0 text-ink-500"
              aria-hidden="true"
            />
            <Input
              autoFocus
              value={query}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                if (next.trim().length < 2) {
                  setResults({ products: [], categories: [], sellers: [] });
                  setLoading(false);
                }
              }}
              placeholder="Search pickles, bamboo baskets, honey, sellers..."
              aria-label="Search products, categories, or sellers"
              className="min-h-9 border-0 bg-transparent px-1 shadow-none focus-visible:outline-none"
            />
            {query ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  setQuery("");
                  setResults({ products: [], categories: [], sellers: [] });
                  setLoading(false);
                }}
                aria-label="Clear search query"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            ) : null}
            <Button type="submit" size="sm" variant="primary">
              Search
            </Button>
          </form>

          <div className="max-h-96 overflow-y-auto p-3 text-sm">
            {query.trim().length < 2 ? (
              recent.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-2">
                    <p className="text-xs font-semibold text-ink-600 uppercase">
                      Recent searches
                    </p>
                    <button
                      type="button"
                      onClick={handleClearRecent}
                      className="inline-flex items-center gap-1 text-xs font-medium text-ink-600 hover:text-danger-600"
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 px-2">
                    {recent.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => navigateToSearch(term)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-beige-300 bg-cream-100 px-3 text-xs font-medium text-ink-900 hover:border-forest-700 hover:bg-beige-200"
                      >
                        <Clock className="size-3 text-ink-500" aria-hidden="true" />
                        <span>{term}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="px-2 py-6 text-center text-xs text-ink-600">
                  Type at least 2 characters to search across products,
                  categories, and sellers.
                </p>
              )
            ) : loading ? (
              <p className="px-2 py-6 text-center text-xs text-ink-600">
                Searching Ramgarh bazaar...
              </p>
            ) : !hasResults ? (
              <div className="px-2 py-6 text-center">
                <p className="text-sm font-medium text-ink-900">
                  No quick matches for &ldquo;{query.trim()}&rdquo;
                </p>
                <p className="mt-1 text-xs text-ink-600">
                  Press Enter to run a full catalog search with typo matching.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {results.products.length > 0 ? (
                  <div>
                    <p className="px-2 pb-1 text-xs font-semibold text-ink-600 uppercase">
                      Products
                    </p>
                    <ul className="space-y-1">
                      {results.products.map((p) => (
                        <li key={p.slug}>
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              router.push(
                                `/search?q=${encodeURIComponent(p.name)}`,
                              );
                            }}
                            className="flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-2.5 py-2 text-left hover:bg-beige-200"
                          >
                            <span className="inline-flex min-w-0 items-center gap-2">
                              <Package
                                className="size-4 shrink-0 text-forest-700"
                                aria-hidden="true"
                              />
                              <span className="truncate font-medium text-ink-900">
                                {p.name}
                              </span>
                            </span>
                            <span className="shrink-0 text-xs font-semibold text-ink-600 tabular-nums">
                              {formatINR(p.pricePaise)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {results.categories.length > 0 ? (
                  <div>
                    <p className="px-2 pb-1 text-xs font-semibold text-ink-600 uppercase">
                      Categories
                    </p>
                    <ul className="space-y-1">
                      {results.categories.map((c) => (
                        <li key={c.slug}>
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              router.push(`/categories/${c.slug}`);
                            }}
                            className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left hover:bg-beige-200"
                          >
                            <FolderTree
                              className="size-4 shrink-0 text-terracotta-600"
                              aria-hidden="true"
                            />
                            <span className="font-medium text-ink-900">
                              {c.name}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {results.sellers.length > 0 ? (
                  <div>
                    <p className="px-2 pb-1 text-xs font-semibold text-ink-600 uppercase">
                      Sellers
                    </p>
                    <ul className="space-y-1">
                      {results.sellers.map((s) => (
                        <li key={s.slug}>
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              router.push(
                                `/shop?seller=${encodeURIComponent(s.slug)}`,
                              );
                            }}
                            className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left hover:bg-beige-200"
                          >
                            <Store
                              className="size-4 shrink-0 text-forest-700"
                              aria-hidden="true"
                            />
                            <span className="font-medium text-ink-900">
                              {s.name}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
