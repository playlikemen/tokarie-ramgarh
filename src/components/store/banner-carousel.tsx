"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StorefrontBanner } from "@/server/services/banners";
import type { BannerSettingsValue } from "@/server/validators/settings";

interface BannerCarouselProps {
  slides: StorefrontBanner[];
  settings: BannerSettingsValue;
  variant?: "hero" | "promo" | "mid" | "category";
  ariaLabel?: string;
  eyebrow?: string;
  secondaryCta?: { label: string; href: string } | null;
  className?: string;
}

function resolveSafeHref(raw: string | null | undefined, fallback = "/shop"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    return trimmed;
  }
  return fallback;
}

function getAspectClass(
  variant: "hero" | "promo" | "mid" | "category",
  mobileHeroAspect: BannerSettingsValue["mobileHeroAspect"],
): string {
  if (variant === "hero") {
    const mobileAspect =
      mobileHeroAspect === "4/3"
        ? "aspect-[4/3]"
        : mobileHeroAspect === "2/1"
          ? "aspect-[2/1]"
          : "aspect-[16/9]";
    return `${mobileAspect} sm:aspect-[16/7] lg:aspect-[16/6]`;
  }
  if (variant === "promo") {
    return "aspect-[2/1] sm:aspect-[21/6] lg:aspect-[24/5]";
  }
  if (variant === "category") {
    return "aspect-[2/1] sm:aspect-[24/6]";
  }
  return "aspect-[16/9] sm:aspect-[21/7]";
}

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function BannerCarousel({
  slides,
  settings,
  variant = "hero",
  ariaLabel = "Promotional slides",
  eyebrow,
  secondaryCta,
  className,
}: BannerCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
  const touchStartX = useRef<number | null>(null);

  const count = slides.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  const goTo = useCallback(
    (next: number) => {
      if (count <= 1) return;
      setActiveIndex(((next % count) + count) % count);
    },
    [count],
  );

  const goNext = useCallback(() => {
    goTo(safeIndex + 1);
  }, [goTo, safeIndex]);

  const goPrev = useCallback(() => {
    goTo(safeIndex - 1);
  }, [goTo, safeIndex]);

  useEffect(() => {
    if (
      !settings.autoPlay ||
      paused ||
      prefersReducedMotion ||
      count <= 1
    ) {
      return;
    }
    const ms = Math.max(2, Math.min(15, settings.intervalSeconds)) * 1000;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, ms);
    return () => window.clearInterval(timer);
  }, [
    settings.autoPlay,
    settings.intervalSeconds,
    paused,
    prefersReducedMotion,
    count,
  ]);

  if (count === 0) return null;

  const aspectClass = getAspectClass(variant, settings.mobileHeroAspect);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          goPrev();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          goNext();
        }
      }}
      onTouchStart={(e) => {
        setPaused(true);
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const startX = touchStartX.current;
        touchStartX.current = null;
        if (startX !== null && count > 1) {
          const endX = e.changedTouches[0]?.clientX ?? startX;
          const delta = endX - startX;
          if (Math.abs(delta) > 36) {
            if (delta > 0) goPrev();
            else goNext();
          }
        }
        setPaused(false);
      }}
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-beige-300 bg-forest-900 shadow-[var(--shadow-card)] sm:rounded-[20px]",
        className,
      )}
    >
      {/* Track */}
      <div
        className={cn(
          "flex w-full",
          !prefersReducedMotion && "transition-transform duration-300 ease-out",
        )}
        style={{ transform: `translateX(-${safeIndex * 100}%)` }}
      >
        {slides.map((slide, idx) => {
          const ctaHref = resolveSafeHref(slide.ctaHref);
          const hasMobileArt =
            Boolean(slide.mobileImageUrl) &&
            slide.mobileImageUrl !== slide.imageUrl;
          const HeadingTag = variant === "hero" && idx === 0 ? "h1" : "h2";

          return (
            <div
              key={slide.id}
              aria-hidden={idx !== safeIndex}
              className={cn(
                "relative w-full shrink-0 overflow-hidden",
                aspectClass,
                variant === "hero" && "min-h-[210px] sm:min-h-[300px] lg:min-h-[360px]",
                variant === "promo" && "min-h-[140px] sm:min-h-[156px]",
                variant === "mid" && "min-h-[180px] sm:min-h-[240px]",
                variant === "category" && "min-h-[130px] sm:min-h-[156px]",
              )}
            >
              {/* Desktop image */}
              <Image
                src={slide.imageUrl}
                alt={slide.title}
                fill
                priority={variant === "hero" && idx === 0}
                sizes="(max-width: 768px) 100vw, 1280px"
                className={cn(
                  "object-cover",
                  hasMobileArt && "hidden md:block",
                )}
              />

              {/* Mobile-specific flyer artwork when provided */}
              {hasMobileArt && slide.mobileImageUrl ? (
                <Image
                  src={slide.mobileImageUrl}
                  alt={slide.title}
                  fill
                  priority={variant === "hero" && idx === 0}
                  sizes="100vw"
                  className="object-cover md:hidden"
                />
              ) : null}

              {/* High-contrast photographic scrim for WCAG AA legibility */}
              <div
                aria-hidden="true"
                className={cn(
                  "absolute inset-0",
                  variant === "hero"
                    ? "bg-gradient-to-t from-forest-900/92 via-forest-900/55 to-forest-900/15 md:bg-gradient-to-r md:from-forest-900/90 md:via-forest-900/60 md:to-transparent"
                    : "bg-gradient-to-r from-forest-900/90 via-forest-900/65 to-forest-900/20",
                )}
              />

              {/* Slide Content */}
              <div
                className={cn(
                  "relative z-10 flex h-full flex-col justify-end p-4 text-cream-50 sm:p-7 md:justify-center lg:p-10",
                  variant === "promo" || variant === "category"
                    ? "max-w-2xl pb-7 sm:pb-7"
                    : "max-w-2xl pb-8 sm:pb-10 md:pb-8",
                )}
              >
                {variant === "hero" && eyebrow ? (
                  <span className="mb-1.5 inline-flex w-fit items-center rounded-full border border-cream-50/25 bg-forest-800/80 px-2.5 py-0.5 text-[10px] font-bold tracking-[0.08em] text-cream-50 uppercase sm:mb-2.5 sm:px-3 sm:py-1 sm:text-[11px]">
                    {eyebrow}
                  </span>
                ) : null}

                <HeadingTag
                  className={cn(
                    "font-display text-cream-50 drop-shadow-xs",
                    variant === "hero"
                      ? "text-xl leading-tight sm:text-3xl lg:text-[2.65rem] lg:leading-[1.08]"
                      : variant === "mid"
                        ? "text-lg leading-tight sm:text-2xl lg:text-3xl"
                        : "text-base leading-tight sm:text-xl lg:text-2xl",
                  )}
                >
                  {slide.title}
                </HeadingTag>

                {slide.subtitle ? (
                  <p
                    className={cn(
                      "mt-1 line-clamp-2 max-w-xl text-cream-100/90 sm:mt-2",
                      variant === "hero"
                        ? "text-xs sm:text-sm lg:text-base"
                        : "text-xs sm:text-sm",
                    )}
                  >
                    {slide.subtitle}
                  </p>
                ) : null}

                <div className="mt-2.5 flex flex-wrap items-center gap-2 sm:mt-4 sm:gap-3">
                  {slide.ctaLabel || slide.ctaHref ? (
                    <Link
                      href={ctaHref}
                      tabIndex={idx === safeIndex ? 0 : -1}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-cream-50 px-4 py-1.5 text-xs font-bold text-forest-900 shadow-xs transition-colors hover:bg-terracotta-100 sm:min-h-10 sm:px-5 sm:text-sm"
                    >
                      <span>{slide.ctaLabel || "Shop Now"}</span>
                      <ArrowRight className="size-3.5 sm:size-4" aria-hidden="true" />
                    </Link>
                  ) : null}

                  {variant === "hero" && idx === 0 && secondaryCta ? (
                    <Link
                      href={resolveSafeHref(secondaryCta.href, "/sellers")}
                      tabIndex={idx === safeIndex ? 0 : -1}
                      className="hidden min-h-10 items-center rounded-full border border-cream-50/50 bg-forest-900/80 px-5 py-1.5 text-sm font-semibold text-cream-50 backdrop-blur-xs transition-colors hover:bg-forest-800 sm:inline-flex"
                    >
                      {secondaryCta.label}
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile slide counter pill (Flipkart-style 1/N badge) */}
      {count > 1 ? (
        <span
          aria-hidden="true"
          className="absolute top-3 right-3 z-20 rounded-full bg-forest-900/90 px-2.5 py-0.5 text-[11px] font-bold text-cream-50 tabular-nums backdrop-blur-xs md:hidden"
        >
          {safeIndex + 1}/{count}
        </span>
      ) : null}

      {/* Desktop prev / next buttons */}
      {count > 1 && settings.showArrows ? (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="absolute top-1/2 left-3 z-20 hidden size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-cream-50/25 bg-forest-900/75 text-cream-50 opacity-0 shadow-sm backdrop-blur-xs transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:bg-forest-800 md:inline-flex"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="absolute top-1/2 right-3 z-20 hidden size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-cream-50/25 bg-forest-900/75 text-cream-50 opacity-0 shadow-sm backdrop-blur-xs transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:bg-forest-800 md:inline-flex"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </>
      ) : null}

      {/* Indicator pills */}
      {count > 1 && settings.showDots ? (
        <div
          className="absolute inset-x-0 bottom-2.5 z-20 flex items-center justify-center gap-1.5 sm:bottom-3"
          role="group"
          aria-label="Slide selector"
        >
          {slides.map((slide, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Go to slide ${idx + 1} of ${count}`}
                aria-pressed={active}
                className={cn(
                  "h-2 cursor-pointer rounded-full transition-all",
                  active
                    ? "w-6 bg-cream-50"
                    : "w-2 bg-cream-50/45 hover:bg-cream-50/75",
                )}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
