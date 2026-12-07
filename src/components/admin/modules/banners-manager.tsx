"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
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
  upsertBannerAction,
} from "@/server/actions/admin/banners";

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
}

const SELECT_CLASS =
  "min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-base text-ink-900 transition-colors outline-none focus-visible:border-forest-700 focus-visible:outline-2 focus-visible:outline-forest-700 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm";

function toDatetimeLocalValue(d: Date | string | null): string {
  if (!d) return "";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

export function BannersManager({ banners }: BannersManagerProps) {
  const router = useRouter();
  const [placementFilter, setPlacementFilter] = useState<string>("all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<AdminBannerRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const filtered = useMemo(() => {
    if (placementFilter === "all") return banners;
    return banners.filter((b) => b.placement === placementFilter);
  }, [banners, placementFilter]);

  function openCreate() {
    setEditing(null);
    setPlacement("promo_strip");
    setTitle("");
    setSubtitle("");
    setDesktopImages([]);
    setMobileImages([]);
    setCtaLabel("");
    setCtaHref("");
    setStartsAt("");
    setEndsAt("");
    setSortOrder("0");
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
      b.mobileImageUrl ? [{ url: b.mobileImageUrl, alt: `${b.title} mobile` }] : [],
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

    toast.success(editing ? "Banner updated." : "Banner created.");
    setSheetOpen(false);
    router.refresh();
  }

  async function handleDelete(id: string) {
    const res = await deleteBannerAction({ id });
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Banner deleted.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <FormSection
        title="Promotional Banners"
        description="Manage storefront placements, desktop and mobile creatives, CTAs, and active schedules."
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus className="size-4" aria-hidden="true" />
            <span>New Banner</span>
          </Button>
        }
      >
        <div className="max-w-xs">
          <Field id="banner-placement-filter" label="Filter Placement">
            <select
              className={SELECT_CLASS}
              value={placementFilter}
              onChange={(e) => setPlacementFilter(e.target.value)}
            >
              <option value="all">All placements ({banners.length})</option>
              <option value="hero">Hero</option>
              <option value="promo_strip">Promo Strip</option>
              <option value="category_top">Category Top</option>
              <option value="homepage_mid">Homepage Mid</option>
            </select>
          </Field>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={ImageIcon}
            title="No banners configured"
            description="Create a promotional banner for hero, promo strip, category top, or homepage mid slots."
            actionLabel="Create Banner"
            onAction={openCreate}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((b) => (
              <article
                key={b.id}
                className="flex flex-col justify-between gap-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-100/70 p-4"
              >
                <div className="space-y-3">
                  <div className="relative aspect-[16/7] w-full overflow-hidden rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200">
                    <Image
                      src={b.imageUrl}
                      alt={b.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{b.placement}</Badge>
                    <StatusBadge status={b.isActive ? "active" : "inactive"} />
                    <span className="text-xs text-ink-500 tabular-nums">
                      Order #{b.sortOrder}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg text-ink-900">
                      {b.title}
                    </h3>
                    {b.subtitle ? (
                      <p className="mt-1 text-xs text-ink-600">{b.subtitle}</p>
                    ) : null}
                  </div>
                  {b.ctaLabel || b.ctaHref ? (
                    <p className="text-xs text-forest-700">
                      CTA: <strong>{b.ctaLabel || "Link"}</strong> →{" "}
                      <code>{b.ctaHref || "—"}</code>
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-beige-300 pt-3">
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
                    description="This permanently removes the banner from storefront placements."
                    confirmLabel="Delete Banner"
                    onConfirm={() => handleDelete(b.id)}
                    trigger={
                      <Button type="button" variant="ghost" size="sm">
                        <Trash2
                          className="size-4 text-danger-600"
                          aria-hidden="true"
                        />
                      </Button>
                    }
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </FormSection>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>
              {editing ? "Edit Banner" : "Create Banner"}
            </SheetTitle>
            <SheetDescription>
              Upload desktop and optional mobile artwork with scheduling.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSave} className="space-y-4 p-4">
            {errorMsg ? (
              <p className="rounded-[var(--radius-sm)] bg-danger-100 px-3 py-2 text-xs font-medium text-danger-600">
                {errorMsg}
              </p>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="banner-placement" label="Placement" required>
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
                  <option value="hero">Hero</option>
                  <option value="promo_strip">Promo Strip</option>
                  <option value="category_top">Category Top</option>
                  <option value="homepage_mid">Homepage Mid</option>
                </select>
              </Field>
              <Field id="banner-sort" label="Sort Order">
                <Input
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                />
              </Field>
            </div>

            <Field id="banner-title" label="Title" required>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </Field>

            <Field id="banner-subtitle" label="Subtitle">
              <Input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
            </Field>

            <ImageUploader
              label="Desktop Image (Required)"
              folder="banners"
              multiple={false}
              value={desktopImages}
              onChange={setDesktopImages}
            />

            <ImageUploader
              label="Mobile Image (Optional)"
              folder="banners"
              multiple={false}
              value={mobileImages}
              onChange={setMobileImages}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="banner-cta-label" label="CTA Label">
                <Input
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  placeholder="e.g. Shop Now"
                />
              </Field>
              <Field id="banner-cta-href" label="CTA Link">
                <Input
                  value={ctaHref}
                  onChange={(e) => setCtaHref(e.target.value)}
                  placeholder="e.g. /shop"
                />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="banner-starts-at" label="Starts At">
                <Input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </Field>
              <Field id="banner-ends-at" label="Ends At">
                <Input
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
              </Field>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <span>Active</span>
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
                Save Banner
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
