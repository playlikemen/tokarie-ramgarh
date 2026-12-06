"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { Price } from "@/components/shared/price";

export interface RecentlyViewedSnapshot {
  slug: string;
  name: string;
  imageUrl: string | null;
  pricePaise: number;
  mrpPaise: number;
  sellerName: string;
}

const STORAGE_KEY = "tr_recently_viewed";
const MAX_ITEMS = 8;
const EMPTY_LIST: RecentlyViewedSnapshot[] = [];

let cachedRaw: string | null = null;
let cachedParsed: RecentlyViewedSnapshot[] = EMPTY_LIST;
const listeners = new Set<() => void>();

function readFromStorage(): RecentlyViewedSnapshot[] {
  if (typeof window === "undefined") return EMPTY_LIST;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_LIST;
      return cachedParsed;
    }
    const parsed: unknown = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed)
      ? parsed.filter(
          (x): x is RecentlyViewedSnapshot =>
            Boolean(x) &&
            typeof (x as RecentlyViewedSnapshot).slug === "string" &&
            typeof (x as RecentlyViewedSnapshot).name === "string" &&
            typeof (x as RecentlyViewedSnapshot).pricePaise === "number",
        )
      : EMPTY_LIST;
    return cachedParsed;
  } catch {
    return EMPTY_LIST;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot(): RecentlyViewedSnapshot[] {
  return EMPTY_LIST;
}

interface RecentlyViewedProps {
  current: RecentlyViewedSnapshot;
}

export function RecentlyViewed({ current }: RecentlyViewedProps) {
  const storedItems = useSyncExternalStore(
    subscribe,
    readFromStorage,
    getServerSnapshot,
  );

  useEffect(() => {
    try {
      const existing = readFromStorage();
      const others = existing.filter((item) => item.slug !== current.slug);
      const nextList = [current, ...others].slice(0, MAX_ITEMS);
      const serialized = JSON.stringify(nextList);
      if (serialized !== cachedRaw) {
        window.localStorage.setItem(STORAGE_KEY, serialized);
        cachedRaw = serialized;
        cachedParsed = nextList;
        for (const listener of listeners) {
          listener();
        }
      }
    } catch {
      // Ignore storage quota or JSON issues
    }
  }, [current]);

  const items = storedItems
    .filter((item) => item.slug !== current.slug)
    .slice(0, 4);

  if (items.length === 0) return null;

  return (
    <section className="space-y-5 border-t border-beige-300 pt-10">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="text-eyebrow text-terracotta-600">Your History</p>
          <h2 className="text-h3 text-ink-900">Recently Viewed</h2>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.slug}
            href={`/products/${item.slug}`}
            className="group flex flex-col overflow-hidden rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)]"
          >
            <div className="relative aspect-[4/3] w-full bg-beige-200">
              <Image
                src={item.imageUrl ?? "/images/placeholders/basket-weave.svg"}
                alt={item.name}
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
            </div>
            <div className="space-y-1 p-3">
              <p className="truncate text-xs text-ink-600">{item.sellerName}</p>
              <p className="line-clamp-2 text-sm font-semibold text-ink-900 group-hover:text-forest-700">
                {item.name}
              </p>
              <Price
                pricePaise={item.pricePaise}
                mrpPaise={item.mrpPaise}
                size="sm"
              />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
