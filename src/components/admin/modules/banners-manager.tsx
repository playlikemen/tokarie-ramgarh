"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ImageIcon,
  Pencil,
  Plus,
  SlidersHorizontal,
  Smartphone,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { FormSection } from "@/components/admin/form-section";
import {
  ImageUploader,
  type UploadedImageItem,
} from "@/components/admin/image-uploader";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  deleteBannerAction,
  reorderBannerAction,
  toggleBannerActiveAction,
  updateBannerSettingsAction,
  upsertBannerAction,
} from "@/server/actions/admin/banners";
import type { BannerSettingsValue } from "@/server/validators/settings";

export interface AdminBannerRow {
  id: string;
  placement: "hero" | "promo_strip" | "category_top" | "homepage_mid";
  title: string;
  subtitle: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  isActive: boolean;
  sortOrder: number;
}

interface BannersManagerProps {
  banners: AdminBannerRow[];
  initialSettings?: BannerSettingsValue;
}

const DEFAULT_BANNER_SETTINGS: BannerSettingsValue = {
  autoPlay: true,
  intervalSeconds: 5,
  showDots: true,
  showArrows: true,
  heroEnabled: true,
  promoStripEnabled: true,
  homepageMidEnabled: true,
  categoryTopEnabled: true,
  mobileHeroAspect: "16/9",
};

const PLACEMENT_META: Record<
  AdminBannerRow["placement"],
  { label: string; hint: string }
> = {
  hero: {
    label: "Hero Carousel",
    hint: "Top full-width hero flyer & slide deck on Home",
  },
  promo_strip: {
    label: "Promo Strip Flyers",
    hint: "Deal & offer slide strip below categories on Home",
  },
  homepage_mid: {
    label: "Homepage Mid Flyers",
    hint: "Mid-page campaign banner carousel on Home",
  },
  category_top: {
    label: "Category & Shop Top",
    hint: "Top promotional flyers on /shop and /categories pages",
  },
};

const CTA_PRESETS = [
  { label: "Shop All Products", href: "/shop" },
  { label: "Deals & Discounts", href: "/shop?discount=1" },
  { label: "Featured Picks", href: "/shop?sort=popular" },
  { label: "Newest Arrivals", href: "/shop?sort=newest" },
  { label: "Browse Categories", href: "/categories" },
  { label: "Local Sellers", href: "/sellers" },
  { label: "Sell With Us", href: "/sell-with-us" },
];

const SELECT_CLASS =
  "min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-base text-ink-900 transition-colors outline-none focus-visible:border-forest-700 focus-visible:outline-2 focus-visible:outline-forest-700 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm";

function toDatetimeLocalValue(d: Date | string | null): string {
  if (!d) return "";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

export function BannersManager({
  banners,
  initialSettings = DEFAULT_BANNER_SETTINGS,
}: BannersManagerProps) {
  const router = useRouter();
  const [placementFilter, setPlacementFilter] = useState<string>("all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<AdminBannerRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Slider behavior settings
  const [sliderSettings, setSliderSettings] =
    useState<BannerSettingsValue>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Form state
  const [placement, setPlacement] = useState<
    "hero" | "promo_strip" | "category_top" | "homepage_mid"
  >("hero");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [desktopImages, setDesktopImages] = useState<UploadedImageItem[]>([]);
  const [mobileImages, setMobileImages] = useState<UploadedImageItem[]>([]);
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaHref, setCtaHref] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  const placementCounts = useMemo(() => {
    const counts = {
      hero: 0,
      promo_strip: 0,
      homepage_mid: 0,
      category_top: 0,
    };
    for (const b of banners) {
      counts[b.placement] += 1;
    }
    return counts;
  }, [banners]);

  const filtered = useMemo(() => {
    if (placementFilter === "all") return banners;
    return banners.filter((b) => b.placement === placementFilter);
  }, [banners, placementFilter]);

  function openCreate(defaultPlacement?: AdminBannerRow["placement"]) {
    const nextPlacement =
      defaultPlacement ??
      (placementFilter !== "all"
        ? (placementFilter as AdminBannerRow["placement"])
        : "hero");
    setEditing(null);
    setPlacement(nextPlacement);
    setTitle("");
    setSubtitle("");
    setDesktopImages([]);
    setMobileImages([]);
    setCtaLabel("Shop Now");
    setCtaHref("/shop");
    setStartsAt("");
    setEndsAt("");
    setSortOrder(String(placementCounts[nextPlacement] ?? 0));
    setIsActive(true);
    setErrorMsg(null);
    setSheetOpen(true);
  }

  function openDuplicate(b: AdminBannerRow) {
    setEditing(null);
    setPlacement(b.placement);
    setTitle(`${b.title} (Copy)`);
    setSubtitle(b.subtitle ?? "");
    setDesktopImages([{ url: b.imageUrl, alt: b.title }]);
    setMobileImages(
      b.mobileImageUrl
        ? [{ url: b.mobileImageUrl, alt: `${b.title} mobile` }]
        : [],
    );
    setCtaLabel(b.ctaLabel ?? "");
    setCtaHref(b.ctaHref ?? "");
    setStartsAt(toDatetimeLocalValue(b.startsAt));
    setEndsAt(toDatetimeLocalValue(b.endsAt));
    setSortOrder(String((placementCounts[b.placement] ?? 0) + 1));
    setIsActive(true);
    setErrorMsg(null);
    setSheetOpen(true);
  }

  function openEdit(b: AdminBannerRow) {
    setEditing(b);
    setPlacement(b.placement);
    setTitle(b.title);
    setSubtitle(b.subtitle ?? "");
    setDesktopImages([{ url: b.imageUrl, alt: b.title }]);
    setMobileImages(
      b.mobileImageUrl
        ? [{ url: b.mobileImageUrl, alt: `${b.title} mobile` }]
        : [],
    );
    setCtaLabel(b.ctaLabel ?? "");
    setCtaHref(b.ctaHref ?? "");
    setStartsAt(toDatetimeLocalValue(b.startsAt));
    setEndsAt(toDatetimeLocalValue(b.endsAt));
    setSortOrder(String(b.sortOrder));
    setIsActive(b.isActive);
    setErrorMsg(null);
    setSheetOpen(true);
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    const res = await updateBannerSettingsAction(sliderSettings);
    setSavingSettings(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Slider & flyer playback settings saved.");
    router.refresh();
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    const parsedOrder = Number.parseInt(sortOrder || "0", 10);
    const res = await upsertBannerAction({
      ...(editing ? { id: editing.id } : {}),
      placement,
      title,
      subtitle: subtitle || null,
      imageUrl: desktopImages[0]?.url ?? "",
      mobileImageUrl: mobileImages[0]?.url ?? null,
      ctaLabel: ctaLabel || null,
      ctaHref: ctaHref || null,
      startsAt: startsAt ? new Date(startsAt).toISOString() : null,
      endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      sortOrder: Number.isFinite(parsedOrder) ? parsedOrder : 0,
      isActive,
    });

    setSaving(false);
    if (!res.ok) {
      setErrorMsg(res.error.message);
      toast.error(res.error.message);
      return;
    }

    toast.success(editing ? "Banner slide updated." : "Banner slide created.");
    setSheetOpen(false);
    router.refresh();
  }

  async function handleToggleActive(b: AdminBannerRow, nextActive: boolean) {
    setBusyId(b.id);
    const res = await toggleBannerActiveAction({
      id: b.id,
      isActive: nextActive,
    });
    setBusyId(null);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success(
      nextActive ? `"${b.title}" activated.` : `"${b.title}" paused.`,
    );
    router.refresh();
  }

  async function handleReorder(b: AdminBannerRow, direction: "up" | "down") {
    setBusyId(b.id);
    const res = await reorderBannerAction({ id: b.id, direction });
    setBusyId(null);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    router.refresh();
  }

  async function handleDelete(id: string) {
    const res = await deleteBannerAction({ id });
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Banner slide deleted.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Carousel & Flyer Playback Controls */}
      <form onSubmit={handleSaveSettings}>
        <FormSection
          title="Carousel &amp; Flyer Slider Settings"
          description="Control automatic slide changing, speed, indicator controls, mobile aspect ratio, and active storefront slots."
          actions={
            <Button type="submit" size="sm" loading={savingSettings}>
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              <span>Save Slider Settings</span>
            </Button>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3.5 py-2.5 text-sm">
              <span className="font-medium text-ink-900">
                Auto-rotate slides
              </span>
              <Switch
                checked={sliderSettings.autoPlay}
                onCheckedChange={(checked) =>
                  setSliderSettings((s) => ({ ...s, autoPlay: checked }))
                }
              />
            </label>

            <Field id="slider-interval" label="Slide Duration (seconds)">
              <Input
                type="number"
                min={2}
                max={15}
                value={sliderSettings.intervalSeconds}
                onChange={(e) => {
                  const val = Number.parseInt(e.target.value || "5", 10);
                  setSliderSettings((s) => ({
                    ...s,
                    intervalSeconds: Number.isFinite(val)
                      ? Math.min(15, Math.max(2, val))
                      : 5,
                  }));
                }}
              />
            </Field>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3.5 py-2.5 text-sm">
              <span className="font-medium text-ink-900">Show slide dots</span>
              <Switch
                checked={sliderSettings.showDots}
                onCheckedChange={(checked) =>
                  setSliderSettings((s) => ({ ...s, showDots: checked }))
                }
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3.5 py-2.5 text-sm">
              <span className="font-medium text-ink-900">
                Show desktop arrows
              </span>
              <Switch
                checked={sliderSettings.showArrows}
                onCheckedChange={(checked) =>
                  setSliderSettings((s) => ({ ...s, showArrows: checked }))
                }
              />
            </label>
          </div>

          <div className="grid gap-4 border-t border-beige-300 pt-4 sm:grid-cols-2 lg:grid-cols-5">
            <Field id="mobile-hero-aspect" label="Mobile Hero Aspect">
              <select
                className={SELECT_CLASS}
                value={sliderSettings.mobileHeroAspect}
                onChange={(e) =>
                  setSliderSettings((s) => ({
                    ...s,
                    mobileHeroAspect: e.target.value as "16/9" | "4/3" | "2/1",
                  }))
                }
              >
                <option value="16/9">16:9 Widescreen</option>
                <option value="4/3">4:3 Taller Flyer</option>
                <option value="2/1">2:1 Compact Banner</option>
              </select>
            </Field>

            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3 py-2 text-xs font-medium">
              <span>Hero Slot</span>
              <Switch
                checked={sliderSettings.heroEnabled}
                onCheckedChange={(checked) =>
                  setSliderSettings((s) => ({ ...s, heroEnabled: checked }))
                }
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3 py-2 text-xs font-medium">
              <span>Promo Strip</span>
              <Switch
                checked={sliderSettings.promoStripEnabled}
                onCheckedChange={(checked) =>
                  setSliderSettings((s) => ({
                    ...s,
                    promoStripEnabled: checked,
                  }))
                }
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3 py-2 text-xs font-medium">
              <span>Homepage Mid</span>
              <Switch
                checked={sliderSettings.homepageMidEnabled}
                onCheckedChange={(checked) =>
                  setSliderSettings((s) => ({
                    ...s,
                    homepageMidEnabled: checked,
                  }))
                }
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3 py-2 text-xs font-medium">
              <span>Category / Shop Top</span>
              <Switch
                checked={sliderSettings.categoryTopEnabled}
                onCheckedChange={(checked) =>
                  setSliderSettings((s) => ({
                    ...s,
                    categoryTopEnabled: checked,
                  }))
                }
              />
            </label>
          </div>
        </FormSection>
      </form>

      {/* Banners & Flyers List */}
      <FormSection
        title="Promotional Banners &amp; Flyer Slides"
        description="Add multiple slides per placement to enable automatic & swipeable carousels across desktop and mobile."
        actions={
          <Button type="button" onClick={() => openCreate()}>
            <Plus className="size-4" aria-hidden="true" />
            <span>New Slide</span>
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPlacementFilter("all")}
            className={`min-h-9 rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
              placementFilter === "all"
                ? "border-forest-700 bg-forest-700 text-cream-50"
                : "border-beige-300 bg-cream-50 text-ink-800 hover:bg-beige-200"
            }`}
          >
            All ({banners.length})
          </button>
          {(
            ["hero", "promo_strip", "homepage_mid", "category_top"] as const
          ).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPlacementFilter(key)}
              className={`min-h-9 rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
                placementFilter === key
                  ? "border-forest-700 bg-forest-700 text-cream-50"
                  : "border-beige-300 bg-cream-50 text-ink-800 hover:bg-beige-200"
              }`}
            >
              {PLACEMENT_META[key].label} ({placementCounts[key]})
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={ImageIcon}
            title="No slides in this placement"
            description="Create a promotional flyer or hero slide for desktop and mobile shoppers."
            actionLabel="Create Slide"
            onAction={() => openCreate()}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((b) => {
              const siblings = banners.filter(
                (x) => x.placement === b.placement,
              );
              const pos = siblings.findIndex((x) => x.id === b.id);
              const isFirst = pos <= 0;
              const isLast = pos === -1 || pos >= siblings.length - 1;

              return (
                <article
                  key={b.id}
                  className="flex flex-col justify-between gap-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-100/70 p-4"
                >
                  <div className="space-y-3">
                    <div className="grid gap-2 sm:grid-cols-12">
                      <div
                        className={`relative aspect-[16/7] overflow-hidden rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200 ${
                          b.mobileImageUrl ? "sm:col-span-8" : "sm:col-span-12"
                        }`}
                      >
                        <Image
                          src={b.imageUrl}
                          alt={b.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 40vw"
                          className="object-cover"
                        />
                        <span className="absolute top-1.5 left-1.5 rounded bg-forest-900/80 px-1.5 py-0.5 text-[10px] font-semibold text-cream-50">
                          Desktop
                        </span>
                      </div>
                      {b.mobileImageUrl ? (
                        <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200 sm:col-span-4 sm:aspect-auto">
                          <Image
                            src={b.mobileImageUrl}
                            alt={`${b.title} mobile`}
                            fill
                            sizes="(max-width: 768px) 50vw, 20vw"
                            className="object-cover"
                          />
                          <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-terracotta-700/90 px-1.5 py-0.5 text-[10px] font-semibold text-cream-50">
                            <Smartphone className="size-2.5" aria-hidden="true" />
                            Mobile
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">
                          {PLACEMENT_META[b.placement].label}
                        </Badge>
                        <StatusBadge
                          status={b.isActive ? "active" : "inactive"}
                        />
                        <span className="text-xs text-ink-500 tabular-nums">
                          Slide #{pos + 1} (order {b.sortOrder})
                        </span>
                      </div>
                      <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-700">
                        <Switch
                          checked={b.isActive}
                          disabled={busyId === b.id}
                          onCheckedChange={(checked) =>
                            void handleToggleActive(b, checked)
                          }
                          aria-label={`Toggle ${b.title} active`}
                        />
                        <span>{b.isActive ? "Live" : "Paused"}</span>
                      </label>
                    </div>

                    <div>
                      <h3 className="font-display text-lg text-ink-900">
                        {b.title}
                      </h3>
                      {b.subtitle ? (
                        <p className="mt-1 text-xs text-ink-600">
                          {b.subtitle}
                        </p>
                      ) : null}
                    </div>

                    {b.ctaLabel || b.ctaHref ? (
                      <p className="text-xs text-forest-700">
                        CTA: <strong>{b.ctaLabel || "Link"}</strong> →{" "}
                        <code>{b.ctaHref || "—"}</code>
                      </p>
                    ) : null}
                    {b.startsAt || b.endsAt ? (
                      <p className="text-[11px] text-ink-500">
                        Schedule:{" "}
                        {b.startsAt
                          ? new Date(b.startsAt).toLocaleDateString("en-IN", {
                              timeZone: "Asia/Kolkata",
                            })
                          : "Now"}{" "}
                        →{" "}
                        {b.endsAt
                          ? new Date(b.endsAt).toLocaleDateString("en-IN", {
                              timeZone: "Asia/Kolkata",
                            })
                          : "No end"}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-beige-300 pt-3">
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={isFirst || busyId === b.id}
                        onClick={() => void handleReorder(b, "up")}
                        aria-label={`Move ${b.title} earlier`}
                        title="Move slide earlier"
                      >
                        <ArrowUp className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={isLast || busyId === b.id}
                        onClick={() => void handleReorder(b, "down")}
                        aria-label={`Move ${b.title} later`}
                        title="Move slide later"
                      >
                        <ArrowDown className="size-4" aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => openDuplicate(b)}
                        title="Duplicate slide"
                      >
                        <Copy className="size-3.5" aria-hidden="true" />
                        <span>Duplicate</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(b)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </Button>
                      <ConfirmDialog
                        destructive
                        title={`Delete "${b.title}"?`}
                        description="This permanently removes the banner slide from storefront placements."
                        confirmLabel="Delete Banner"
                        onConfirm={() => handleDelete(b.id)}
                        trigger={
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete ${b.title}`}
                          >
                            <Trash2
                              className="size-4 text-danger-600"
                              aria-hidden="true"
                            />
                          </Button>
                        }
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </FormSection>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>
              {editing ? "Edit Banner / Flyer Slide" : "Create Banner / Flyer Slide"}
            </SheetTitle>
            <SheetDescription>
              Upload desktop and mobile flyers, configure tap link, and schedule
              display dates.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSave} className="space-y-4 p-4">
            {errorMsg ? (
              <p className="rounded-[var(--radius-sm)] bg-danger-100 px-3 py-2 text-xs font-medium text-danger-600">
                {errorMsg}
              </p>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                id="banner-placement"
                label="Placement"
                hint={PLACEMENT_META[placement].hint}
                required
              >
                <select
                  className={SELECT_CLASS}
                  value={placement}
                  onChange={(e) =>
                    setPlacement(
                      e.target.value as
                        | "hero"
                        | "promo_strip"
                        | "category_top"
                        | "homepage_mid",
                    )
                  }
                >
                  <option value="hero">Hero Carousel</option>
                  <option value="promo_strip">Promo Strip Flyers</option>
                  <option value="homepage_mid">Homepage Mid Flyers</option>
                  <option value="category_top">Category &amp; Shop Top</option>
                </select>
              </Field>
              <Field id="banner-sort" label="Slide Order (0 = first)">
                <Input
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                />
              </Field>
            </div>

            <Field id="banner-title" label="Slide Headline" required>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Festive Ramgarh Tokri Sale — Up to 25% Off"
                required
              />
            </Field>

            <Field id="banner-subtitle" label="Subtitle / Offer Details">
              <Input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. Pure forest honey, bamboo baskets & handloom stoles"
              />
            </Field>

            <ImageUploader
              label="Desktop Banner Image (Required, 16:7 or 15:8)"
              folder="banners"
              multiple={false}
              value={desktopImages}
              onChange={setDesktopImages}
            />

            <ImageUploader
              label="Mobile Flyer Image (Optional — shown on phones)"
              folder="banners"
              multiple={false}
              value={mobileImages}
              onChange={setMobileImages}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="banner-cta-label" label="CTA Button Label">
                <Input
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  placeholder="e.g. Shop Now"
                />
              </Field>
              <Field id="banner-cta-href" label="CTA Link / Route">
                <Input
                  value={ctaHref}
                  onChange={(e) => setCtaHref(e.target.value)}
                  placeholder="e.g. /shop"
                />
              </Field>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-ink-600">
                Quick links:
              </span>
              {CTA_PRESETS.map((preset) => (
                <button
                  key={preset.href}
                  type="button"
                  onClick={() => {
                    setCtaHref(preset.href);
                    if (!ctaLabel) setCtaLabel(preset.label);
                  }}
                  className="rounded-full border border-beige-300 bg-cream-100 px-2.5 py-0.5 text-[11px] font-medium text-ink-800 hover:border-forest-700 hover:bg-beige-200"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="banner-starts-at" label="Schedule Start">
                <Input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </Field>
              <Field id="banner-ends-at" label="Schedule End">
                <Input
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
              </Field>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <span>Active (visible on storefront)</span>
            </label>

            <div className="flex justify-end gap-2 border-t border-beige-300 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSheetOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Save Slide
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
