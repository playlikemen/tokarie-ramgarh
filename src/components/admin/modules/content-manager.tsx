"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Layers,
  MessageSquareQuote,
  Pencil,
  Plus,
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
import { SafeMarkdown } from "@/components/shared/safe-markdown";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  deleteCollectionAction,
  deleteTestimonialAction,
  updateAnnouncementSettingsAction,
  updateContentPageAction,
  updateHomepageSettingsAction,
  upsertCollectionAction,
  upsertTestimonialAction,
} from "@/server/actions/admin/content";
import type { ReplaceLaunchWarning } from "@/server/services/admin-content";
import type {
  AnnouncementSettingsValue,
  HomepageSettingsValue,
} from "@/server/validators/settings";

interface ContentPageRow {
  id: string;
  slug: string;
  title: string;
  body: string;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: Date;
}

interface CollectionRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  productIds: string[];
  startsAt: Date | null;
  endsAt: Date | null;
  isActive: boolean;
  sortOrder: number;
}

interface TestimonialRow {
  id: string;
  authorName: string;
  authorLocality: string | null;
  body: string;
  isActive: boolean;
  isDemo: boolean;
  sortOrder: number;
}

interface PickerData {
  products: Array<{ id: string; name: string; slug: string; status: string }>;
  categories: Array<{ id: string; name: string; slug: string; isActive: boolean }>;
  sellers: Array<{
    id: string;
    businessName: string;
    slug: string;
    status: string;
  }>;
}

interface ContentManagerProps {
  overview: {
    homepage: HomepageSettingsValue;
    announcement: AnnouncementSettingsValue;
    pages: ContentPageRow[];
    collections: CollectionRow[];
    testimonials: TestimonialRow[];
    replaceWarnings: ReplaceLaunchWarning[];
    pickers: PickerData;
  };
}

const REPLACE_MARKER = "[[REPLACE BEFORE LAUNCH]]";

function toDatetimeLocalValue(d: Date | string | null): string {
  if (!d) return "";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

export function ContentManager({ overview }: ContentManagerProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("homepage");

  // Homepage state
  const [hero, setHero] = useState(overview.homepage.hero);
  const [sections, setSections] = useState(overview.homepage.sections);
  const [expandedSectionKey, setExpandedSectionKey] = useState<string | null>(
    null,
  );
  const [savingHomepage, setSavingHomepage] = useState(false);

  // Announcement state
  const [annEnabled, setAnnEnabled] = useState(overview.announcement.enabled);
  const [annMessages, setAnnMessages] = useState(
    overview.announcement.messages,
  );
  const [savingAnn, setSavingAnn] = useState(false);

  // Pages state
  const [selectedSlug, setSelectedSlug] = useState(
    overview.pages[0]?.slug ?? "about",
  );
  const initialPage =
    overview.pages.find((p) => p.slug === (overview.pages[0]?.slug ?? "about")) ??
    overview.pages[0];
  const [pageTitle, setPageTitle] = useState(initialPage?.title ?? "");
  const [pageBody, setPageBody] = useState(initialPage?.body ?? "");
  const [pageSeoTitle, setPageSeoTitle] = useState(initialPage?.seoTitle ?? "");
  const [pageSeoDesc, setPageSeoDesc] = useState(
    initialPage?.seoDescription ?? "",
  );
  const [savingPage, setSavingPage] = useState(false);

  // Collections state
  const [colSheetOpen, setColSheetOpen] = useState(false);
  const [editingCol, setEditingCol] = useState<CollectionRow | null>(null);
  const [colTitle, setColTitle] = useState("");
  const [colSlug, setColSlug] = useState("");
  const [colDesc, setColDesc] = useState("");
  const [colImages, setColImages] = useState<UploadedImageItem[]>([]);
  const [colProductIds, setColProductIds] = useState<string[]>([]);
  const [colProductQuery, setColProductQuery] = useState("");
  const [colStartsAt, setColStartsAt] = useState("");
  const [colEndsAt, setColEndsAt] = useState("");
  const [colSortOrder, setColSortOrder] = useState("0");
  const [colIsActive, setColIsActive] = useState(true);
  const [savingCol, setSavingCol] = useState(false);

  // Testimonials state
  const [testDialogOpen, setTestDialogOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<TestimonialRow | null>(null);
  const [testAuthor, setTestAuthor] = useState("");
  const [testLocality, setTestLocality] = useState("");
  const [testBody, setTestBody] = useState("");
  const [testIsDemo, setTestIsDemo] = useState(false);
  const [testIsActive, setTestIsActive] = useState(true);
  const [testSortOrder, setTestSortOrder] = useState("0");
  const [savingTest, setSavingTest] = useState(false);

  const filteredPickerProducts = useMemo(() => {
    const q = colProductQuery.trim().toLowerCase();
    if (!q) return overview.pickers.products;
    return overview.pickers.products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q),
    );
  }, [overview.pickers.products, colProductQuery]);

  function selectPage(slug: string) {
    const found = overview.pages.find((p) => p.slug === slug);
    setSelectedSlug(slug);
    setPageTitle(found?.title ?? "");
    setPageBody(found?.body ?? "");
    setPageSeoTitle(found?.seoTitle ?? "");
    setPageSeoDesc(found?.seoDescription ?? "");
  }

  function moveSection(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const tmp = copy[index]!;
    copy[index] = copy[target]!;
    copy[target] = tmp;
    setSections(copy);
  }

  function toggleSectionSelection(
    idx: number,
    field: "productIds" | "categoryIds" | "sellerIds",
    id: string,
  ) {
    setSections((prev) =>
      prev.map((sec, i) => {
        if (i !== idx) return sec;
        const current = sec[field] ?? [];
        const next = current.includes(id)
          ? current.filter((x) => x !== id)
          : [...current, id];
        return { ...sec, [field]: next };
      }),
    );
  }

  async function handleSaveHomepage(e: React.FormEvent) {
    e.preventDefault();
    setSavingHomepage(true);
    const res = await updateHomepageSettingsAction({ hero, sections });
    setSavingHomepage(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Homepage layout & hero updated.");
    router.refresh();
  }

  async function handleSaveAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    setSavingAnn(true);
    const cleanedMessages = annMessages
      .filter((m) => m.text.trim().length > 0)
      .map((m) => ({
        text: m.text.trim(),
        ...(m.href && m.href.trim() ? { href: m.href.trim() } : {}),
      }));
    const res = await updateAnnouncementSettingsAction({
      enabled: annEnabled,
      messages: cleanedMessages,
    });
    setSavingAnn(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Announcement bar updated.");
    router.refresh();
  }

  async function handleSavePage(e: React.FormEvent) {
    e.preventDefault();
    setSavingPage(true);
    const res = await updateContentPageAction({
      slug: selectedSlug,
      title: pageTitle,
      body: pageBody,
      seoTitle: pageSeoTitle || null,
      seoDescription: pageSeoDesc || null,
    });
    setSavingPage(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success(`Saved "/${selectedSlug}" page content.`);
    router.refresh();
  }

  function openNewCollection() {
    setEditingCol(null);
    setColTitle("");
    setColSlug("");
    setColDesc("");
    setColImages([]);
    setColProductIds([]);
    setColProductQuery("");
    setColStartsAt("");
    setColEndsAt("");
    setColSortOrder("0");
    setColIsActive(true);
    setColSheetOpen(true);
  }

  function openEditCollection(col: CollectionRow) {
    setEditingCol(col);
    setColTitle(col.title);
    setColSlug(col.slug);
    setColDesc(col.description ?? "");
    setColImages(col.imageUrl ? [{ url: col.imageUrl, alt: col.title }] : []);
    setColProductIds(col.productIds ?? []);
    setColProductQuery("");
    setColStartsAt(toDatetimeLocalValue(col.startsAt));
    setColEndsAt(toDatetimeLocalValue(col.endsAt));
    setColSortOrder(String(col.sortOrder));
    setColIsActive(col.isActive);
    setColSheetOpen(true);
  }

  async function handleSaveCollection(e: React.FormEvent) {
    e.preventDefault();
    setSavingCol(true);
    const parsedOrder = Number.parseInt(colSortOrder || "0", 10);
    const res = await upsertCollectionAction({
      ...(editingCol ? { id: editingCol.id } : {}),
      title: colTitle,
      slug: colSlug,
      description: colDesc || null,
      imageUrl: colImages[0]?.url ?? null,
      productIds: colProductIds,
      startsAt: colStartsAt ? new Date(colStartsAt).toISOString() : null,
      endsAt: colEndsAt ? new Date(colEndsAt).toISOString() : null,
      sortOrder: Number.isFinite(parsedOrder) ? parsedOrder : 0,
      isActive: colIsActive,
    });
    setSavingCol(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success(editingCol ? "Collection updated." : "Collection created.");
    setColSheetOpen(false);
    router.refresh();
  }

  async function handleDeleteCollection(id: string) {
    const res = await deleteCollectionAction({ id });
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Collection deleted.");
    router.refresh();
  }

  function openNewTestimonial() {
    setEditingTest(null);
    setTestAuthor("");
    setTestLocality("");
    setTestBody("");
    setTestIsDemo(false);
    setTestIsActive(true);
    setTestSortOrder("0");
    setTestDialogOpen(true);
  }

  function openEditTestimonial(t: TestimonialRow) {
    setEditingTest(t);
    setTestAuthor(t.authorName);
    setTestLocality(t.authorLocality ?? "");
    setTestBody(t.body);
    setTestIsDemo(t.isDemo);
    setTestIsActive(t.isActive);
    setTestSortOrder(String(t.sortOrder));
    setTestDialogOpen(true);
  }

  async function handleSaveTestimonial(e: React.FormEvent) {
    e.preventDefault();
    setSavingTest(true);
    const parsedOrder = Number.parseInt(testSortOrder || "0", 10);
    const res = await upsertTestimonialAction({
      ...(editingTest ? { id: editingTest.id } : {}),
      authorName: testAuthor,
      authorLocality: testLocality || null,
      body: testBody,
      isDemo: testIsDemo,
      isActive: testIsActive,
      sortOrder: Number.isFinite(parsedOrder) ? parsedOrder : 0,
    });
    setSavingTest(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success(
      editingTest ? "Testimonial updated." : "Testimonial created.",
    );
    setTestDialogOpen(false);
    router.refresh();
  }

  async function handleDeleteTestimonial(id: string) {
    const res = await deleteTestimonialAction({ id });
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Testimonial deleted.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {overview.replaceWarnings.length > 0 ? (
        <div
          role="alert"
          className="space-y-2 rounded-[var(--radius-md)] border border-warning-600/40 bg-warning-100 p-4 text-sm text-ink-900"
        >
          <div className="flex items-center gap-2 font-semibold text-warning-600">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            <span>
              Launch Check: {overview.replaceWarnings.length} content item(s)
              still contain{" "}
              <code className="font-mono">{REPLACE_MARKER}</code>
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {overview.replaceWarnings.map((w) =>
              w.source === "page" ? (
                <Button
                  key={`warn-${w.keyOrSlug}`}
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => {
                    selectPage(w.keyOrSlug);
                    setActiveTab("pages");
                  }}
                >
                  Edit /{w.keyOrSlug}
                </Button>
              ) : (
                <Badge key={`warn-${w.keyOrSlug}`} variant="warning">
                  {w.title}
                </Badge>
              ),
            )}
          </div>
        </div>
      ) : null}

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <TabsList className="flex-wrap">
          <TabsTrigger value="homepage">Homepage</TabsTrigger>
          <TabsTrigger value="announcement">Announcement</TabsTrigger>
          <TabsTrigger value="pages">
            Pages ({overview.pages.length})
          </TabsTrigger>
          <TabsTrigger value="collections">
            Collections ({overview.collections.length})
          </TabsTrigger>
          <TabsTrigger value="testimonials">
            Testimonials ({overview.testimonials.length})
          </TabsTrigger>
        </TabsList>

        {/* HOMEPAGE TAB */}
        <TabsContent value="homepage">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-forest-700/25 bg-forest-100/55 px-4 py-3 text-sm">
            <div>
              <p className="font-semibold text-forest-900">
                Sliding Hero Flyers, Promo Strips &amp; Mid-Page Banners
              </p>
              <p className="text-xs text-ink-700">
                Add multiple hero or promo flyer slides, configure auto-rotate timing, and upload mobile flyers.
              </p>
            </div>
            <Button asChild size="sm" variant="primary">
              <Link href="/admin/banners">Manage Banner &amp; Flyer Slides</Link>
            </Button>
          </div>
          <form onSubmit={handleSaveHomepage} className="space-y-6">
            <FormSection
              title="Hero Copy & Media"
              description="Main storefront above-the-fold hero content."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="hero-eyebrow" label="Eyebrow">
                  <Input
                    value={hero.eyebrow}
                    onChange={(e) =>
                      setHero({ ...hero, eyebrow: e.target.value })
                    }
                  />
                </Field>
                <Field id="hero-title" label="Hero Title" required>
                  <Input
                    value={hero.title}
                    onChange={(e) =>
                      setHero({ ...hero, title: e.target.value })
                    }
                    required
                  />
                </Field>
              </div>

              <Field id="hero-subtitle" label="Hero Subtitle">
                <Textarea
                  rows={2}
                  value={hero.subtitle}
                  onChange={(e) =>
                    setHero({ ...hero, subtitle: e.target.value })
                  }
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="hero-cta1-label" label="Primary CTA Label">
                  <Input
                    value={hero.primaryCtaLabel}
                    onChange={(e) =>
                      setHero({ ...hero, primaryCtaLabel: e.target.value })
                    }
                  />
                </Field>
                <Field id="hero-cta1-href" label="Primary CTA Link">
                  <Input
                    value={hero.primaryCtaHref}
                    onChange={(e) =>
                      setHero({ ...hero, primaryCtaHref: e.target.value })
                    }
                  />
                </Field>
                <Field id="hero-cta2-label" label="Secondary CTA Label">
                  <Input
                    value={hero.secondaryCtaLabel}
                    onChange={(e) =>
                      setHero({ ...hero, secondaryCtaLabel: e.target.value })
                    }
                  />
                </Field>
                <Field id="hero-cta2-href" label="Secondary CTA Link">
                  <Input
                    value={hero.secondaryCtaHref}
                    onChange={(e) =>
                      setHero({ ...hero, secondaryCtaHref: e.target.value })
                    }
                  />
                </Field>
              </div>

              <ImageUploader
                label="Hero Image"
                folder="homepage"
                multiple={false}
                value={
                  hero.imageUrl
                    ? [{ url: hero.imageUrl, alt: hero.title || "Hero artwork" }]
                    : []
                }
                onChange={(next) =>
                  setHero({
                    ...hero,
                    imageUrl:
                      next[0]?.url ?? "/images/placeholders/hero-bazaar.svg",
                  })
                }
              />
            </FormSection>

            <FormSection
              title="Homepage Section Order & Copy"
              description="Reorder sections, toggle visibility, edit titles/subtitles, and configure curated picks."
            >
              <div className="space-y-3">
                {sections.map((sec, idx) => {
                  const isExpanded = expandedSectionKey === sec.key;
                  return (
                    <div
                      key={sec.key}
                      className="space-y-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={sec.enabled}
                            onCheckedChange={(checked) =>
                              setSections((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, enabled: checked } : s,
                                ),
                              )
                            }
                            aria-label={`Toggle ${sec.key} section`}
                          />
                          <div>
                            <p className="font-mono text-xs font-semibold text-forest-700">
                              {sec.key}
                            </p>
                            <p className="text-sm font-medium text-ink-900">
                              {sec.title}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() =>
                              setExpandedSectionKey(
                                isExpanded ? null : sec.key,
                              )
                            }
                          >
                            {isExpanded ? "Hide Picks" : "Curate IDs"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={idx === 0}
                            onClick={() => moveSection(idx, -1)}
                            aria-label={`Move ${sec.key} up`}
                          >
                            <ArrowUp className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={idx === sections.length - 1}
                            onClick={() => moveSection(idx, 1)}
                            aria-label={`Move ${sec.key} down`}
                          >
                            <ArrowDown className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                          id={`sec-title-${sec.key}`}
                          label="Section Title"
                          required
                        >
                          <Input
                            value={sec.title}
                            onChange={(e) =>
                              setSections((prev) =>
                                prev.map((s, i) =>
                                  i === idx
                                    ? { ...s, title: e.target.value }
                                    : s,
                                ),
                              )
                            }
                            required
                          />
                        </Field>
                        <Field
                          id={`sec-subtitle-${sec.key}`}
                          label="Section Subtitle"
                        >
                          <Input
                            value={sec.subtitle ?? ""}
                            onChange={(e) =>
                              setSections((prev) =>
                                prev.map((s, i) =>
                                  i === idx
                                    ? { ...s, subtitle: e.target.value }
                                    : s,
                                ),
                              )
                            }
                          />
                        </Field>
                      </div>

                      {isExpanded ? (
                        <div className="space-y-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 p-3 text-xs">
                          {sec.key === "categories" ? (
                            <div className="space-y-2">
                              <p className="font-semibold text-ink-700">
                                Curated Categories (optional)
                              </p>
                              <div className="grid max-h-40 gap-2 overflow-y-auto sm:grid-cols-3">
                                {overview.pickers.categories.map((cat) => (
                                  <label
                                    key={cat.id}
                                    className="flex cursor-pointer items-center gap-2"
                                  >
                                    <Checkbox
                                      checked={(sec.categoryIds ?? []).includes(
                                        cat.id,
                                      )}
                                      onCheckedChange={() =>
                                        toggleSectionSelection(
                                          idx,
                                          "categoryIds",
                                          cat.id,
                                        )
                                      }
                                    />
                                    <span className="truncate">{cat.name}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          ) : sec.key === "sellers_spotlight" ? (
                            <div className="space-y-2">
                              <p className="font-semibold text-ink-700">
                                Curated Sellers (optional)
                              </p>
                              <div className="grid max-h-40 gap-2 overflow-y-auto sm:grid-cols-2">
                                {overview.pickers.sellers.map((s) => (
                                  <label
                                    key={s.id}
                                    className="flex cursor-pointer items-center gap-2"
                                  >
                                    <Checkbox
                                      checked={(sec.sellerIds ?? []).includes(
                                        s.id,
                                      )}
                                      onCheckedChange={() =>
                                        toggleSectionSelection(
                                          idx,
                                          "sellerIds",
                                          s.id,
                                        )
                                      }
                                    />
                                    <span className="truncate">
                                      {s.businessName}
                                    </span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <p className="font-semibold text-ink-700">
                                Curated Products (optional)
                              </p>
                              <div className="grid max-h-44 gap-2 overflow-y-auto sm:grid-cols-2">
                                {overview.pickers.products.map((p) => (
                                  <label
                                    key={p.id}
                                    className="flex cursor-pointer items-center gap-2"
                                  >
                                    <Checkbox
                                      checked={(sec.productIds ?? []).includes(
                                        p.id,
                                      )}
                                      onCheckedChange={() =>
                                        toggleSectionSelection(
                                          idx,
                                          "productIds",
                                          p.id,
                                        )
                                      }
                                    />
                                    <span className="truncate">{p.name}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <Button type="submit" loading={savingHomepage}>
                Save Homepage Configuration
              </Button>
            </FormSection>
          </form>
        </TabsContent>

        {/* ANNOUNCEMENT TAB */}
        <TabsContent value="announcement">
          <FormSection
            title="Announcement Bar"
            description="Configure top-of-site announcement strip messages and visibility."
          >
            <form onSubmit={handleSaveAnnouncement} className="space-y-4">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
                <Switch
                  checked={annEnabled}
                  onCheckedChange={setAnnEnabled}
                />
                <span>Enable announcement bar on storefront</span>
              </label>

              <div className="space-y-3">
                {annMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className="grid gap-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-7">
                      <Field id={`ann-text-${idx}`} label="Message Text" required>
                        <Input
                          value={msg.text}
                          onChange={(e) =>
                            setAnnMessages((prev) =>
                              prev.map((m, i) =>
                                i === idx ? { ...m, text: e.target.value } : m,
                              ),
                            )
                          }
                          required
                        />
                      </Field>
                    </div>
                    <div className="sm:col-span-4">
                      <Field id={`ann-href-${idx}`} label="Link (Optional)">
                        <Input
                          value={msg.href ?? ""}
                          onChange={(e) =>
                            setAnnMessages((prev) =>
                              prev.map((m, i) =>
                                i === idx ? { ...m, href: e.target.value } : m,
                              ),
                            )
                          }
                          placeholder="/shop"
                        />
                      </Field>
                    </div>
                    <div className="flex items-end justify-end sm:col-span-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          setAnnMessages((prev) =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                        aria-label="Remove announcement message"
                      >
                        <Trash2
                          className="size-4 text-danger-600"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setAnnMessages((prev) => [...prev, { text: "", href: "" }])
                  }
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Add Message</span>
                </Button>
                <Button type="submit" loading={savingAnn}>
                  Save Announcement Bar
                </Button>
              </div>
            </form>
          </FormSection>
        </TabsContent>

        {/* PAGES TAB */}
        <TabsContent value="pages" className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {overview.pages.map((p) => {
              const hasPlaceholder = p.body.includes(REPLACE_MARKER);
              const isSelected = selectedSlug === p.slug;
              return (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => selectPage(p.slug)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-3 py-1.5 text-sm font-medium transition-colors",
                    isSelected
                      ? "border-forest-700 bg-forest-700 text-cream-50"
                      : "border-beige-300 bg-cream-50 text-ink-900 hover:bg-beige-200",
                  )}
                >
                  <span>/{p.slug}</span>
                  {hasPlaceholder ? (
                    <AlertTriangle
                      className={cn(
                        "size-3.5",
                        isSelected ? "text-terracotta-100" : "text-warning-600",
                      )}
                      aria-label="Needs replacement before launch"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          <FormSection
            title={`Editing /${selectedSlug}`}
            description="Write sanitized Markdown and review the live preview before publishing."
          >
            <form onSubmit={handleSavePage} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="page-title" label="Page Title" required>
                  <Input
                    value={pageTitle}
                    onChange={(e) => setPageTitle(e.target.value)}
                    required
                  />
                </Field>
                <Field id="page-seo-title" label="SEO Title">
                  <Input
                    value={pageSeoTitle}
                    onChange={(e) => setPageSeoTitle(e.target.value)}
                  />
                </Field>
              </div>

              <Field id="page-seo-desc" label="SEO Description">
                <Input
                  value={pageSeoDesc}
                  onChange={(e) => setPageSeoDesc(e.target.value)}
                />
              </Field>

              <div className="grid gap-6 lg:grid-cols-2">
                <Field id="page-markdown-body" label="Markdown Body" required>
                  <Textarea
                    rows={16}
                    value={pageBody}
                    onChange={(e) => setPageBody(e.target.value)}
                    className="font-mono text-xs"
                  />
                </Field>

                <div className="space-y-1.5">
                  <p className="text-sm font-medium text-ink-900">
                    Live Storefront Preview
                  </p>
                  <div className="min-h-64 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-4">
                    <SafeMarkdown content={pageBody || "*Nothing to preview*"} />
                  </div>
                </div>
              </div>

              <Button type="submit" loading={savingPage}>
                Save Page /{selectedSlug}
              </Button>
            </form>
          </FormSection>
        </TabsContent>

        {/* COLLECTIONS TAB */}
        <TabsContent value="collections" className="space-y-4">
          <FormSection
            title="Seasonal & Curated Collections"
            description="Group products into seasonal edits displayed on the storefront."
            actions={
              <Button type="button" onClick={openNewCollection}>
                <Plus className="size-4" aria-hidden="true" />
                <span>New Collection</span>
              </Button>
            }
          >
            {overview.collections.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No collections yet"
                description="Create a seasonal or thematic product collection."
                actionLabel="New Collection"
                onAction={openNewCollection}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {overview.collections.map((col) => (
                  <article
                    key={col.id}
                    className="flex flex-col justify-between gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-100 p-4"
                  >
                    <div className="flex gap-3">
                      {col.imageUrl ? (
                        <div className="relative size-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200">
                          <Image
                            src={col.imageUrl}
                            alt={col.title}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                      ) : null}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg text-ink-900">
                            {col.title}
                          </h3>
                          <StatusBadge
                            status={col.isActive ? "active" : "inactive"}
                          />
                        </div>
                        <p className="text-xs text-ink-500">
                          /{col.slug} ·{" "}
                          <span className="tabular-nums">
                            {col.productIds.length} products
                          </span>{" "}
                          · Order #{col.sortOrder}
                        </p>
                        {col.description ? (
                          <p className="text-xs text-ink-700">
                            {col.description}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-beige-300 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditCollection(col)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </Button>
                      <ConfirmDialog
                        destructive
                        title={`Delete "${col.title}"?`}
                        description="Removes this collection from storefront displays."
                        confirmLabel="Delete"
                        onConfirm={() => handleDeleteCollection(col.id)}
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
        </TabsContent>

        {/* TESTIMONIALS TAB */}
        <TabsContent value="testimonials" className="space-y-4">
          <FormSection
            title="Customer Testimonials"
            description="Verified customer notes. Demo rows are hidden automatically in production once real testimonials exist."
            actions={
              <Button type="button" onClick={openNewTestimonial}>
                <Plus className="size-4" aria-hidden="true" />
                <span>Add Testimonial</span>
              </Button>
            }
          >
            {overview.testimonials.length === 0 ? (
              <EmptyState
                icon={MessageSquareQuote}
                title="No testimonials"
                description="Add real verified customer feedback when collected."
                actionLabel="Add Testimonial"
                onAction={openNewTestimonial}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {overview.testimonials.map((t) => (
                  <article
                    key={t.id}
                    className="flex flex-col justify-between gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-100 p-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          status={t.isActive ? "active" : "inactive"}
                        />
                        {t.isDemo ? <Badge variant="demo">Demo</Badge> : null}
                        <span className="text-xs text-ink-500 tabular-nums">
                          Order #{t.sortOrder}
                        </span>
                      </div>
                      <p className="text-sm text-ink-900">&ldquo;{t.body}&rdquo;</p>
                      <p className="text-xs font-medium text-ink-600">
                        {t.authorName}
                        {t.authorLocality ? ` · ${t.authorLocality}` : ""}
                      </p>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-beige-300 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditTestimonial(t)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </Button>
                      <ConfirmDialog
                        destructive
                        title="Delete testimonial?"
                        description={`Remove testimonial by ${t.authorName}.`}
                        confirmLabel="Delete"
                        onConfirm={() => handleDeleteTestimonial(t.id)}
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
        </TabsContent>
      </Tabs>

      {/* Collection Editor Sheet */}
      <Sheet open={colSheetOpen} onOpenChange={setColSheetOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>
              {editingCol ? `Edit ${editingCol.title}` : "New Collection"}
            </SheetTitle>
            <SheetDescription>
              Pick products and optional schedule window.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSaveCollection} className="space-y-4 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="col-title" label="Title" required>
                <Input
                  value={colTitle}
                  onChange={(e) => setColTitle(e.target.value)}
                  required
                />
              </Field>
              <Field
                id="col-slug"
                label="Slug"
                hint="Auto-generated if blank"
              >
                <Input
                  value={colSlug}
                  onChange={(e) => setColSlug(e.target.value)}
                />
              </Field>
            </div>

            <Field id="col-desc" label="Description">
              <Textarea
                rows={2}
                value={colDesc}
                onChange={(e) => setColDesc(e.target.value)}
              />
            </Field>

            <ImageUploader
              label="Cover Image"
              folder="collections"
              multiple={false}
              value={colImages}
              onChange={setColImages}
            />

            <div className="space-y-2 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink-900">
                  Products ({colProductIds.length} selected)
                </p>
                <Input
                  value={colProductQuery}
                  onChange={(e) => setColProductQuery(e.target.value)}
                  placeholder="Filter products..."
                  className="max-w-48"
                />
              </div>
              <div className="max-h-48 space-y-1.5 overflow-y-auto pt-1">
                {filteredPickerProducts.map((p) => (
                  <label
                    key={p.id}
                    className="flex cursor-pointer items-center gap-2 text-xs"
                  >
                    <Checkbox
                      checked={colProductIds.includes(p.id)}
                      onCheckedChange={() =>
                        setColProductIds((prev) =>
                          prev.includes(p.id)
                            ? prev.filter((id) => id !== p.id)
                            : [...prev, p.id],
                        )
                      }
                    />
                    <span className="truncate font-medium text-ink-900">
                      {p.name}
                    </span>
                    <span className="text-ink-500">({p.status})</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Field id="col-starts" label="Starts At">
                <Input
                  type="datetime-local"
                  value={colStartsAt}
                  onChange={(e) => setColStartsAt(e.target.value)}
                />
              </Field>
              <Field id="col-ends" label="Ends At">
                <Input
                  type="datetime-local"
                  value={colEndsAt}
                  onChange={(e) => setColEndsAt(e.target.value)}
                />
              </Field>
              <Field id="col-sort" label="Sort Order">
                <Input
                  type="number"
                  min={0}
                  value={colSortOrder}
                  onChange={(e) => setColSortOrder(e.target.value)}
                />
              </Field>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Switch checked={colIsActive} onCheckedChange={setColIsActive} />
              <span>Active</span>
            </label>

            <div className="flex justify-end gap-2 border-t border-beige-300 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setColSheetOpen(false)}
                disabled={savingCol}
              >
                Cancel
              </Button>
              <Button type="submit" loading={savingCol}>
                Save Collection
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Testimonial Modal */}
      <Dialog open={testDialogOpen} onOpenChange={setTestDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingTest ? "Edit Testimonial" : "Add Testimonial"}
            </DialogTitle>
            <DialogDescription>
              Keep demo testimonials flagged with isDemo until verified feedback
              is published.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveTestimonial} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="test-author" label="Author Name" required>
                <Input
                  value={testAuthor}
                  onChange={(e) => setTestAuthor(e.target.value)}
                  required
                />
              </Field>
              <Field id="test-location" label="Author Location">
                <Input
                  value={testLocality}
                  onChange={(e) => setTestLocality(e.target.value)}
                  placeholder="e.g. Ramgarh"
                />
              </Field>
            </div>

            <Field id="test-body" label="Testimonial Copy" required>
              <Textarea
                rows={3}
                value={testBody}
                onChange={(e) => setTestBody(e.target.value)}
                required
              />
            </Field>

            <Field id="test-sort" label="Sort Order">
              <Input
                type="number"
                min={0}
                value={testSortOrder}
                onChange={(e) => setTestSortOrder(e.target.value)}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-6">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Switch
                  checked={testIsActive}
                  onCheckedChange={setTestIsActive}
                />
                <span>Active</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Switch checked={testIsDemo} onCheckedChange={setTestIsDemo} />
                <span>Demo record</span>
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTestDialogOpen(false)}
                disabled={savingTest}
              >
                Cancel
              </Button>
              <Button type="submit" loading={savingTest}>
                Save Testimonial
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
