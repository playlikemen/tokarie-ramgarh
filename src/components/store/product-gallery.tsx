"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PdpImage } from "@/server/services/pdp";

interface ProductGalleryProps {
  images: PdpImage[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const fallbackImages: PdpImage[] =
    images.length > 0
      ? images
      : [
          {
            id: "fallback",
            url: "/images/placeholders/basket-weave.svg",
            alt: productName,
            width: 800,
            height: 800,
            isPlaceholder: true,
          },
        ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const touchStartX = useRef<number | null>(null);

  const safeIndex = activeIndex < fallbackImages.length ? activeIndex : 0;
  const activeImage = fallbackImages[safeIndex]!;

  function goPrev() {
    setZoomed(false);
    setActiveIndex((prev) =>
      prev <= 0 ? fallbackImages.length - 1 : prev - 1,
    );
  }

  function goNext() {
    setZoomed(false);
    setActiveIndex((prev) =>
      prev >= fallbackImages.length - 1 ? 0 : prev + 1,
    );
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!zoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setOrigin({ x, y });
  }

  return (
    <div className="space-y-3">
      <div
        role="region"
        aria-label={`${productName} gallery`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") goPrev();
          if (e.key === "ArrowRight") goNext();
          if (e.key === "Escape") setZoomed(false);
        }}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const diff = endX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(diff) > 40 && fallbackImages.length > 1) {
            if (diff > 0) goPrev();
            else goNext();
          }
        }}
        onPointerMove={handlePointerMove}
        onMouseLeave={() => {
          if (zoomed) setZoomed(false);
        }}
        className="group relative mx-auto aspect-[4/5] w-full max-w-[520px] overflow-hidden rounded-[24px] border border-beige-300 bg-beige-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700"
      >
        <Image
          src={activeImage.url}
          alt={activeImage.alt || productName}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          style={
            zoomed
              ? {
                  transform: "scale(1.65)",
                  transformOrigin: `${origin.x}% ${origin.y}%`,
                }
              : undefined
          }
          className="object-contain transition-transform duration-200 ease-out"
        />

        <button
          type="button"
          onClick={() => setZoomed((z) => !z)}
          aria-label={zoomed ? "Zoom out image" : "Zoom in image"}
          className="absolute top-3 right-3 inline-flex size-10 items-center justify-center rounded-full border border-beige-300 bg-cream-50/95 text-ink-900 shadow-xs transition-colors hover:bg-beige-200"
        >
          {zoomed ? (
            <ZoomOut className="size-4" aria-hidden="true" />
          ) : (
            <ZoomIn className="size-4" aria-hidden="true" />
          )}
        </button>

        {fallbackImages.length > 1 ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous image"
              className="absolute top-1/2 left-3 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-beige-300 bg-cream-50/95 text-ink-900 shadow-xs transition-colors hover:bg-beige-200"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next image"
              className="absolute top-1/2 right-3 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-beige-300 bg-cream-50/95 text-ink-900 shadow-xs transition-colors hover:bg-beige-200"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>

      {fallbackImages.length > 1 ? (
        <div
          className="flex gap-2.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Product image thumbnails"
        >
          {fallbackImages.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              role="tab"
              aria-selected={idx === safeIndex}
              aria-label={`View image ${idx + 1}`}
              onClick={() => {
                setZoomed(false);
                setActiveIndex(idx);
              }}
              className={cn(
                "relative size-16 shrink-0 overflow-hidden rounded-[14px] border bg-beige-200 transition-all sm:size-20",
                idx === safeIndex
                  ? "border-2 border-terracotta-600 ring-2 ring-terracotta-600/15"
                  : "border-beige-300 opacity-75 hover:opacity-100",
              )}
            >
              <Image
                src={img.url}
                alt={img.alt || `${productName} thumbnail ${idx + 1}`}
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
