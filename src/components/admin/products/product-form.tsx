"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { FormSection } from "@/components/admin/form-section";
import {
  ImageUploader,
  type UploadedImageItem,
} from "@/components/admin/image-uploader";
import { Field } from "@/components/shared/field";
import { SafeMarkdown } from "@/components/shared/safe-markdown";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { discountPercent, formatINR } from "@/lib/money";
import { slugify } from "@/lib/slug";
import {
  archiveProductAction,
  createProductAction,
  deleteProductAction,
  restoreProductAction,
  updateProductAction,
} from "@/server/actions/admin/products";
import type {
  AdminCatalogFormOptions,
  AdminProductDetail,
} from "@/server/services/admin-catalog";

interface VariantDraft {
  clientKey: string;
  id?: string;
  sku: string;
  name: string;
  options: Array<{ key: string; value: string }>;
  mrpRupees: string;
  priceRupees: string;
  weightGrams: string;
  lengthMm: string;
  widthMm: string;
  heightMm: string;
  isDefault: boolean;
  isActive: boolean;
  initialOnHand: string;
  lowStockThreshold: string;
  // Readonly inventory snapshot when editing existing variant
  onHand?: number;
  reserved?: number;
  available?: number;
  hasOrders?: boolean;
}

interface SpecDraft {
  label: string;
  value: string;
}

interface ExternalLinkDraft {
  platform: string;
  url: string;
}

const MARKETPLACE_PRESETS = [
  "Amazon",
  "Flipkart",
  "Myntra",
  "Meesho",
  "JioMart",
] as const;

interface ProductFormState {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  sellerId: string;
  status: "draft" | "active" | "archived";
  isFeatured: boolean;
  isBestseller: boolean;
  isDemo: boolean;
  tags: string[];
  originLocalityId: string;
  originNote: string;
  specifications: SpecDraft[];
  externalLinks: ExternalLinkDraft[];
  seoTitle: string;
  seoDescription: string;
  variants: VariantDraft[];
  images: UploadedImageItem[];
}

function paiseToInputRupees(paise: number): string {
  const r = paise / 100;
  return Number.isInteger(r) ? String(r) : r.toFixed(2);
}

function rupeesInputToPaise(raw: string): number | null {
  const clean = raw.trim();
  if (!clean) return null;
  const num = Number(clean);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100);
}

function optionalIntInput(raw: string): number | null {
  const clean = raw.trim();
  if (!clean) return null;
  const num = Number(clean);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num);
}

function createInitialState(
  product: AdminProductDetail | null,
  options: AdminCatalogFormOptions,
): ProductFormState {
  if (!product) {
    return {
      name: "",
      slug: "",
      shortDescription: "",
      description: "",
      categoryId: options.categories[0]?.id ?? "",
      sellerId: options.sellers[0]?.id ?? "",
      status: "draft",
      isFeatured: false,
      isBestseller: false,
      isDemo: false,
      tags: [],
      originLocalityId: "",
      originNote: "",
      specifications: [],
      externalLinks: [],
      seoTitle: "",
      seoDescription: "",
      variants: [
        {
          clientKey: "var-0",
          sku: "",
          name: "Default",
          options: [],
          mrpRupees: "",
          priceRupees: "",
          weightGrams: "",
          lengthMm: "",
          widthMm: "",
          heightMm: "",
          isDefault: true,
          isActive: true,
          initialOnHand: "0",
          lowStockThreshold: "5",
        },
      ],
      images: [],
    };
  }

  return {
    name: product.name,
    slug: product.slug,
    shortDescription: product.shortDescription ?? "",
    description: product.description,
    categoryId: product.categoryId,
    sellerId: product.sellerId,
    status: product.status,
    isFeatured: product.isFeatured,
    isBestseller: product.isBestseller,
    isDemo: product.isDemo,
    tags: product.tags,
    originLocalityId: product.originLocalityId ?? "",
    originNote: product.originNote ?? "",
    specifications: product.specifications,
    externalLinks: product.externalLinks ?? [],
    seoTitle: product.seoTitle ?? "",
    seoDescription: product.seoDescription ?? "",
    variants: product.variants.map((v, idx) => ({
      clientKey: v.id || `var-${idx}`,
      id: v.id,
      sku: v.sku,
      name: v.name,
      options: Object.entries(v.optionValues).map(([key, value]) => ({
        key,
        value,
      })),
      mrpRupees: paiseToInputRupees(v.mrpPaise),
      priceRupees: paiseToInputRupees(v.pricePaise),
      weightGrams: v.weightGrams !== null ? String(v.weightGrams) : "",
      lengthMm: v.lengthMm !== null ? String(v.lengthMm) : "",
      widthMm: v.widthMm !== null ? String(v.widthMm) : "",
      heightMm: v.heightMm !== null ? String(v.heightMm) : "",
      isDefault: v.isDefault,
      isActive: v.isActive,
      initialOnHand: String(v.onHand),
      lowStockThreshold: String(v.lowStockThreshold),
      onHand: v.onHand,
      reserved: v.reserved,
      available: v.available,
      hasOrders: v.hasOrders,
    })),
    images: product.images.map((img) => ({
      url: img.url,
      alt: img.alt,
      isPlaceholder: img.isPlaceholder,
    })),
  };
}

interface ProductFormProps {
  mode: "create" | "edit";
  product?: AdminProductDetail | null;
  options: AdminCatalogFormOptions;
  readOnly?: boolean;
  canDelete?: boolean;
}

export function ProductForm({
  mode,
  product = null,
  options,
  readOnly = false,
  canDelete = false,
}: ProductFormProps) {
  const router = useRouter();
  const initialState = useMemo(
    () => createInitialState(product, options),
    [product, options],
  );
  const initialSnapshot = useMemo(
    () => JSON.stringify(initialState),
    [initialState],
  );

  const [form, setForm] = useState<ProductFormState>(initialState);
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [tagDraft, setTagDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorSummary, setErrorSummary] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [nextVarCounter, setNextVarCounter] = useState(
    initialState.variants.length + 1,
  );

  const isDirty = JSON.stringify(form) !== initialSnapshot;

  useEffect(() => {
    if (!isDirty || readOnly) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty, readOnly]);

  const parentNameMap = useMemo(
    () => new Map(options.categories.map((c) => [c.id, c.name])),
    [options.categories],
  );

  function updateField<K extends keyof ProductFormState>(
    key: K,
    value: ProductFormState[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleNameChange(nextName: string) {
    setForm((prev) => ({
      ...prev,
      name: nextName,
      slug: !slugTouched ? slugify(nextName) : prev.slug,
    }));
  }

  function addTagsFromRaw(raw: string) {
    const pieces = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (pieces.length === 0) return;
    setForm((prev) => {
      const merged = [...prev.tags];
      for (const piece of pieces) {
        if (!merged.some((t) => t.toLowerCase() === piece.toLowerCase())) {
          merged.push(piece);
        }
      }
      return { ...prev, tags: merged.slice(0, 25) };
    });
    setTagDraft("");
  }

  function removeTag(tag: string) {
    updateField(
      "tags",
      form.tags.filter((t) => t !== tag),
    );
  }

  function addVariant() {
    const idx = nextVarCounter;
    setNextVarCounter((n) => n + 1);
    updateField("variants", [
      ...form.variants,
      {
        clientKey: `var-new-${idx}`,
        sku: "",
        name: "",
        options: [],
        mrpRupees: "",
        priceRupees: "",
        weightGrams: "",
        lengthMm: "",
        widthMm: "",
        heightMm: "",
        isDefault: false,
        isActive: true,
        initialOnHand: "0",
        lowStockThreshold: "5",
      },
    ]);
  }

  function updateVariant(idx: number, patch: Partial<VariantDraft>) {
    updateField(
      "variants",
      form.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    );
  }

  function setDefaultVariant(idx: number) {
    updateField(
      "variants",
      form.variants.map((v, i) => ({
        ...v,
        isDefault: i === idx,
        isActive: i === idx ? true : v.isActive,
      })),
    );
  }

  function moveVariant(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= form.variants.length) return;
    const copy = [...form.variants];
    const tmp = copy[idx]!;
    copy[idx] = copy[target]!;
    copy[target] = tmp;
    updateField("variants", copy);
  }

  function removeVariant(idx: number) {
    if (form.variants.length <= 1) return;
    const removed = form.variants[idx]!;
    if (removed.hasOrders) {
      toast.error(
        "This variant has past order history and cannot be removed. Disable it with the Active switch instead.",
      );
      return;
    }
    const next = form.variants.filter((_, i) => i !== idx);
    if (!next.some((v) => v.isDefault)) {
      const firstActive = next.findIndex((v) => v.isActive);
      const fallbackIdx = firstActive >= 0 ? firstActive : 0;
      next[fallbackIdx] = { ...next[fallbackIdx]!, isDefault: true };
    }
    updateField("variants", next);
  }

  function addSpec() {
    updateField("specifications", [
      ...form.specifications,
      { label: "", value: "" },
    ]);
  }

  function updateSpec(idx: number, patch: Partial<SpecDraft>) {
    updateField(
      "specifications",
      form.specifications.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    );
  }

  function removeSpec(idx: number) {
    updateField(
      "specifications",
      form.specifications.filter((_, i) => i !== idx),
    );
  }

  function addExternalLink(platform = "") {
    updateField("externalLinks", [
      ...form.externalLinks,
      { platform, url: "" },
    ]);
  }

  function updateExternalLink(idx: number, patch: Partial<ExternalLinkDraft>) {
    updateField(
      "externalLinks",
      form.externalLinks.map((item, i) =>
        i === idx ? { ...item, ...patch } : item,
      ),
    );
  }

  function removeExternalLink(idx: number) {
    updateField(
      "externalLinks",
      form.externalLinks.filter((_, i) => i !== idx),
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (readOnly) return;

    setErrorSummary(null);
    setFieldErrors({});

    // Client-side pre-checks before sending payload
    for (let i = 0; i < form.images.length; i += 1) {
      if (!form.images[i]!.alt.trim()) {
        setErrorSummary(`Image #${i + 1} is missing required alt text.`);
        return;
      }
    }

    const mappedVariants = [];
    for (let i = 0; i < form.variants.length; i += 1) {
      const v = form.variants[i]!;
      const mrpPaise = rupeesInputToPaise(v.mrpRupees);
      const pricePaise = rupeesInputToPaise(v.priceRupees);
      if (mrpPaise === null || pricePaise === null) {
        setErrorSummary(
          `Variant #${i + 1} (${v.name || "unnamed"}) requires valid positive MRP and selling price in ₹.`,
        );
        return;
      }
      if (pricePaise > mrpPaise) {
        setErrorSummary(
          `Variant #${i + 1} (${v.name || "unnamed"}): selling price cannot exceed MRP.`,
        );
        return;
      }

      const optionValues: Record<string, string> = {};
      for (const pair of v.options) {
        const k = pair.key.trim();
        const val = pair.value.trim();
        if (k && val) {
          optionValues[k] = val;
        }
      }

      const initialOnHand = !v.id
        ? optionalIntInput(v.initialOnHand) ?? 0
        : undefined;
      const lowStockThreshold = !v.id
        ? optionalIntInput(v.lowStockThreshold) ?? 5
        : undefined;

      mappedVariants.push({
        ...(v.id ? { id: v.id } : {}),
        sku: v.sku.trim(),
        name: v.name.trim(),
        optionValues,
        mrpPaise,
        pricePaise,
        weightGrams: optionalIntInput(v.weightGrams),
        lengthMm: optionalIntInput(v.lengthMm),
        widthMm: optionalIntInput(v.widthMm),
        heightMm: optionalIntInput(v.heightMm),
        isDefault: v.isDefault,
        isActive: v.isActive,
        ...(initialOnHand !== undefined ? { initialOnHand } : {}),
        ...(lowStockThreshold !== undefined ? { lowStockThreshold } : {}),
      });
    }

    const cleanSpecs = form.specifications
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label && s.value);

    const cleanExternalLinks: ExternalLinkDraft[] = [];
    for (let i = 0; i < form.externalLinks.length; i += 1) {
      const entry = form.externalLinks[i]!;
      const platform = entry.platform.trim();
      const url = entry.url.trim();
      if (!platform && !url) continue;
      if (!platform || !url) {
        setErrorSummary(
          `Trusted marketplace link #${i + 1} requires both a platform name and a product URL.`,
        );
        return;
      }
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          throw new Error("Invalid protocol");
        }
      } catch {
        setErrorSummary(
          `Trusted marketplace link #${i + 1} (${platform}) must start with https:// or http://.`,
        );
        return;
      }
      cleanExternalLinks.push({ platform, url });
    }

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      shortDescription: form.shortDescription.trim() || null,
      description: form.description,
      categoryId: form.categoryId,
      sellerId: form.sellerId,
      status: form.status,
      isFeatured: form.isFeatured,
      isBestseller: form.isBestseller,
      isDemo: form.isDemo,
      tags: form.tags,
      originLocalityId: form.originLocalityId || null,
      originNote: form.originNote.trim() || null,
      specifications: cleanSpecs,
      externalLinks: cleanExternalLinks,
      seoTitle: form.seoTitle.trim() || null,
      seoDescription: form.seoDescription.trim() || null,
      variants: mappedVariants,
      images: form.images.map((img) => ({
        url: img.url.trim(),
        alt: img.alt.trim(),
        isPlaceholder: Boolean(img.isPlaceholder),
      })),
    };

    setSaving(true);
    try {
      const res =
        mode === "create"
          ? await createProductAction(payload)
          : await updateProductAction({ ...payload, id: product!.id });

      if (!res.ok) {
        setErrorSummary(res.error.message);
        if (res.error.fieldErrors) {
          setFieldErrors(res.error.fieldErrors);
        }
        toast.error(res.error.message);
        return;
      }

      toast.success(
        mode === "create" ? "Product created." : "Product updated.",
      );
      if (mode === "create") {
        router.push(`/admin/products/${res.data.id}`);
      } else {
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/products">
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>All Products</span>
            </Link>
          </Button>
          {product ? <StatusBadge status={product.status} /> : null}
          {product?.hasOrders ? (
            <Badge variant="outline">Has Order History</Badge>
          ) : null}
        </div>

        {product && product.status === "active" ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/products/${product.slug}`} target="_blank">
              View on Storefront
            </Link>
          </Button>
        ) : null}
      </div>

      {readOnly ? (
        <div className="rounded-[var(--radius-md)] border border-beige-300 bg-beige-200/60 px-4 py-3 text-sm text-ink-800">
          You have read-only catalog access. Editing, archiving, and deleting
          products require catalog write permissions.
        </div>
      ) : null}

      {errorSummary ? (
        <div
          role="alert"
          aria-live="polite"
          className="flex items-start gap-3 rounded-[var(--radius-md)] border border-danger-600/30 bg-danger-100/70 p-4 text-sm text-danger-600"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">{errorSummary}</p>
            {Object.keys(fieldErrors).length > 0 ? (
              <ul className="mt-1 list-disc pl-5 text-xs">
                {Object.entries(fieldErrors).map(([field, msgs]) => (
                  <li key={field}>
                    <span className="font-medium">{field}:</span>{" "}
                    {msgs.join(", ")}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* 1. Basics */}
      <FormSection
        title="Basics"
        description="Product title, canonical URL slug, and storefront copy."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            id="product-name"
            label="Product Name"
            required
            error={fieldErrors.name?.[0]}
          >
            <Input
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              disabled={readOnly}
              placeholder="e.g. Traditional Mango Pickle"
              required
            />
          </Field>

          <div className="flex items-start gap-2">
            <Field
              id="product-slug"
              label="URL Slug"
              required
              hint={
                mode === "edit"
                  ? "Changing the slug automatically stores a redirect from the previous URL."
                  : "Auto-generated from product name; lowercase letters, numbers, and hyphens only."
              }
              error={fieldErrors.slug?.[0]}
              className="min-w-0 flex-1"
            >
              <Input
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  updateField("slug", e.target.value);
                }}
                disabled={readOnly}
                placeholder="traditional-mango-pickle"
                required
              />
            </Field>
            {!readOnly ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSlugTouched(false);
                  updateField("slug", slugify(form.name));
                }}
                title="Generate slug from name"
                aria-label="Regenerate slug from product name"
                className="mt-6"
              >
                <Sparkles className="size-4" aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        </div>

        <Field
          id="product-short-desc"
          label="Short Description"
          hint="Concise one-line summary shown under the product title."
          error={fieldErrors.shortDescription?.[0]}
        >
          <Input
            value={form.shortDescription}
            onChange={(e) => updateField("shortDescription", e.target.value)}
            disabled={readOnly}
            maxLength={300}
            placeholder="Sun-cured raw mango pieces spiced in mustard oil."
          />
        </Field>

        <div className="space-y-2">
          <p className="text-sm font-medium text-ink-900">
            Full Description (Markdown)
          </p>
          <Tabs defaultValue="write">
            <TabsList>
              <TabsTrigger value="write">Write</TabsTrigger>
              <TabsTrigger value="preview">Preview</TabsTrigger>
            </TabsList>
            <TabsContent value="write">
              <Field
                id="product-description"
                label="Description Markdown"
                error={fieldErrors.description?.[0]}
                className="[&>label]:sr-only"
              >
                <Textarea
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  disabled={readOnly}
                  rows={6}
                  placeholder="Describe preparation, ingredients, craft notes, and storage guidance..."
                />
              </Field>
            </TabsContent>
            <TabsContent value="preview">
              <div className="min-h-36 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-4">
                {form.description.trim() ? (
                  <SafeMarkdown content={form.description} />
                ) : (
                  <p className="text-sm text-ink-500">
                    Nothing written yet. Switch to Write to add markdown copy.
                  </p>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </FormSection>

      {/* 2. Organisation */}
      <FormSection
        title="Organisation & Origin"
        description="Category, seller attribution, visibility, tags, and verified Ramgarh origin."
      >
        <div className="grid gap-4 md:grid-cols-3">
          <Field
            id="product-category"
            label="Category"
            required
            error={fieldErrors.categoryId?.[0]}
          >
            <Select
              value={form.categoryId}
              onValueChange={(v) => updateField("categoryId", v)}
              disabled={readOnly}
            >
              <SelectTrigger id="product-category">
                <SelectValue placeholder="Choose category" />
              </SelectTrigger>
              <SelectContent>
                {options.categories.map((c) => {
                  const parent = c.parentId
                    ? parentNameMap.get(c.parentId)
                    : null;
                  return (
                    <SelectItem key={c.id} value={c.id}>
                      {parent ? `${parent} › ${c.name}` : c.name}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </Field>

          <Field
            id="product-seller"
            label="Seller"
            required
            error={fieldErrors.sellerId?.[0]}
          >
            <Select
              value={form.sellerId}
              onValueChange={(v) => updateField("sellerId", v)}
              disabled={readOnly}
            >
              <SelectTrigger id="product-seller">
                <SelectValue placeholder="Choose seller" />
              </SelectTrigger>
              <SelectContent>
                {options.sellers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.businessName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field
            id="product-status"
            label="Visibility Status"
            required
            error={fieldErrors.status?.[0]}
          >
            <Select
              value={form.status}
              onValueChange={(v) =>
                updateField("status", v as ProductFormState["status"])
              }
              disabled={readOnly}
            >
              <SelectTrigger id="product-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft (hidden)</SelectItem>
                <SelectItem value="active">Active (live on store)</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field
            id="product-origin-locality"
            label="Origin Locality (Optional)"
            hint="Only shown publicly when verified and selected."
            error={fieldErrors.originLocalityId?.[0]}
          >
            <Select
              value={form.originLocalityId || "none"}
              onValueChange={(v) =>
                updateField("originLocalityId", v === "none" ? "" : v)
              }
              disabled={readOnly}
            >
              <SelectTrigger id="product-origin-locality">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None (do not show origin)</SelectItem>
                {options.localities.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id}>
                    {loc.name} ({loc.type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field
            id="product-origin-note"
            label="Origin Note (Optional)"
            hint="Shown on PDP only when origin locality is set."
            error={fieldErrors.originNote?.[0]}
          >
            <Input
              value={form.originNote}
              onChange={(e) => updateField("originNote", e.target.value)}
              disabled={readOnly}
              placeholder="e.g. Woven at seller workshop in Ramgarh"
            />
          </Field>
        </div>

        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <Field
              id="product-tags-input"
              label="Search Tags"
              hint="Press Enter or comma to add keywords used in search indexing."
              className="min-w-0 flex-1"
            >
              <Input
                value={tagDraft}
                disabled={readOnly}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTagsFromRaw(tagDraft);
                  }
                }}
                placeholder="Add tag (e.g. bamboo, handloom, pickle)..."
              />
            </Field>
            {!readOnly ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => addTagsFromRaw(tagDraft)}
                className="mt-6"
              >
                Add
              </Button>
            ) : null}
          </div>

          {form.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {form.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-1.5 pr-1">
                  <span>{tag}</span>
                  {!readOnly ? (
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                      className="rounded-full p-0.5 hover:bg-beige-300"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  ) : null}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-900">
            <Switch
              checked={form.isFeatured}
              disabled={readOnly}
              onCheckedChange={(v) => updateField("isFeatured", v)}
            />
            <span>Featured on Homepage</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-900">
            <Switch
              checked={form.isBestseller}
              disabled={readOnly}
              onCheckedChange={(v) => updateField("isBestseller", v)}
            />
            <span>Mark as Bestseller</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-900">
            <Switch
              checked={form.isDemo}
              disabled={readOnly}
              onCheckedChange={(v) => updateField("isDemo", v)}
            />
            <span>Demo Listing</span>
          </label>
        </div>
      </FormSection>

      {/* 3. Variants & Pricing */}
      <FormSection
        title="Variants, Pricing & Stock"
        description="At least one active variant is required. Prices are entered in rupees and stored as exact integer paise."
        actions={
          !readOnly ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addVariant}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Add Variant</span>
            </Button>
          ) : null
        }
      >
        <div className="space-y-4">
          {form.variants.map((variant, idx) => {
            const mrpP = rupeesInputToPaise(variant.mrpRupees);
            const priceP = rupeesInputToPaise(variant.priceRupees);
            const disc =
              mrpP !== null && priceP !== null
                ? discountPercent(mrpP, priceP)
                : 0;

            return (
              <div
                key={variant.clientKey}
                className="space-y-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-100/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-beige-300 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink-900">
                      Variant #{idx + 1}
                    </span>
                    {variant.isDefault ? (
                      <Badge variant="default">Default</Badge>
                    ) : null}
                    {!variant.isActive ? (
                      <Badge variant="outline">Inactive</Badge>
                    ) : null}
                    {priceP !== null ? (
                      <span className="text-xs font-medium text-forest-700 tabular-nums">
                        {formatINR(priceP)}
                        {mrpP !== null && mrpP > priceP
                          ? ` (MRP ${formatINR(mrpP)}, ${disc}% off)`
                          : ""}
                      </span>
                    ) : null}
                  </div>

                  {!readOnly ? (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant={variant.isDefault ? "secondary" : "outline"}
                        size="xs"
                        disabled={variant.isDefault}
                        onClick={() => setDefaultVariant(idx)}
                      >
                        {variant.isDefault ? "Default" : "Set Default"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={idx === 0}
                        onClick={() => moveVariant(idx, -1)}
                        aria-label="Move variant up"
                      >
                        <ArrowUp className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={idx === form.variants.length - 1}
                        onClick={() => moveVariant(idx, 1)}
                        aria-label="Move variant down"
                      >
                        <ArrowDown className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={form.variants.length <= 1}
                        onClick={() => removeVariant(idx)}
                        aria-label="Remove variant"
                      >
                        <Trash2
                          className="size-3.5 text-danger-600"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  ) : null}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Field
                    id={`var-name-${idx}`}
                    label="Variant Name"
                    required
                  >
                    <Input
                      value={variant.name}
                      onChange={(e) =>
                        updateVariant(idx, { name: e.target.value })
                      }
                      disabled={readOnly}
                      placeholder="e.g. 500 g or Default"
                      required
                    />
                  </Field>

                  <Field id={`var-sku-${idx}`} label="SKU" required>
                    <Input
                      value={variant.sku}
                      onChange={(e) =>
                        updateVariant(idx, { sku: e.target.value })
                      }
                      disabled={readOnly}
                      placeholder="TR-PROD-001"
                      required
                    />
                  </Field>

                  <Field
                    id={`var-mrp-${idx}`}
                    label="MRP (₹)"
                    required
                    hint={mrpP !== null ? `${mrpP} paise` : undefined}
                  >
                    <Input
                      type="number"
                      step="0.01"
                      min="1"
                      value={variant.mrpRupees}
                      onChange={(e) =>
                        updateVariant(idx, { mrpRupees: e.target.value })
                      }
                      disabled={readOnly}
                      placeholder="199"
                      required
                    />
                  </Field>

                  <Field
                    id={`var-price-${idx}`}
                    label="Selling Price (₹)"
                    required
                    hint={priceP !== null ? `${priceP} paise` : undefined}
                  >
                    <Input
                      type="number"
                      step="0.01"
                      min="1"
                      value={variant.priceRupees}
                      onChange={(e) =>
                        updateVariant(idx, { priceRupees: e.target.value })
                      }
                      disabled={readOnly}
                      placeholder="149"
                      required
                    />
                  </Field>
                </div>

                {/* Option Values */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase">
                      Option Values (e.g. Weight: 500 g)
                    </span>
                    {!readOnly ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() =>
                          updateVariant(idx, {
                            options: [
                              ...variant.options,
                              { key: "", value: "" },
                            ],
                          })
                        }
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                        <span>Add Option</span>
                      </Button>
                    ) : null}
                  </div>
                  {variant.options.length > 0 ? (
                    <div className="space-y-2">
                      {variant.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <Input
                            value={opt.key}
                            disabled={readOnly}
                            onChange={(e) => {
                              const next = variant.options.map((o, oi) =>
                                oi === optIdx
                                  ? { ...o, key: e.target.value }
                                  : o,
                              );
                              updateVariant(idx, { options: next });
                            }}
                            placeholder="Option name (e.g. Weight)"
                            className="min-h-9"
                            aria-label={`Variant ${idx + 1} option key ${optIdx + 1}`}
                          />
                          <Input
                            value={opt.value}
                            disabled={readOnly}
                            onChange={(e) => {
                              const next = variant.options.map((o, oi) =>
                                oi === optIdx
                                  ? { ...o, value: e.target.value }
                                  : o,
                              );
                              updateVariant(idx, { options: next });
                            }}
                            placeholder="Value (e.g. 500 g)"
                            className="min-h-9"
                            aria-label={`Variant ${idx + 1} option value ${optIdx + 1}`}
                          />
                          {!readOnly ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() =>
                                updateVariant(idx, {
                                  options: variant.options.filter(
                                    (_, oi) => oi !== optIdx,
                                  ),
                                })
                              }
                              aria-label="Remove option"
                            >
                              <X className="size-3.5" aria-hidden="true" />
                            </Button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Weight & Dimensions */}
                <div className="grid gap-3 sm:grid-cols-4">
                  <Field
                    id={`var-weight-${idx}`}
                    label="Weight (g)"
                  >
                    <Input
                      type="number"
                      min="0"
                      value={variant.weightGrams}
                      onChange={(e) =>
                        updateVariant(idx, { weightGrams: e.target.value })
                      }
                      disabled={readOnly}
                      placeholder="250"
                    />
                  </Field>
                  <Field id={`var-len-${idx}`} label="Length (mm)">
                    <Input
                      type="number"
                      min="0"
                      value={variant.lengthMm}
                      onChange={(e) =>
                        updateVariant(idx, { lengthMm: e.target.value })
                      }
                      disabled={readOnly}
                    />
                  </Field>
                  <Field id={`var-width-${idx}`} label="Width (mm)">
                    <Input
                      type="number"
                      min="0"
                      value={variant.widthMm}
                      onChange={(e) =>
                        updateVariant(idx, { widthMm: e.target.value })
                      }
                      disabled={readOnly}
                    />
                  </Field>
                  <Field id={`var-height-${idx}`} label="Height (mm)">
                    <Input
                      type="number"
                      min="0"
                      value={variant.heightMm}
                      onChange={(e) =>
                        updateVariant(idx, { heightMm: e.target.value })
                      }
                      disabled={readOnly}
                    />
                  </Field>
                </div>

                {/* Inventory */}
                <div className="rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 p-3">
                  {variant.id ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-4 tabular-nums">
                        <span>
                          <strong className="text-ink-900">On hand:</strong>{" "}
                          {variant.onHand ?? 0}
                        </span>
                        <span>
                          <strong className="text-ink-900">Reserved:</strong>{" "}
                          {variant.reserved ?? 0}
                        </span>
                        <span>
                          <strong className="text-ink-900">Available:</strong>{" "}
                          {variant.available ?? 0}
                        </span>
                        <span>
                          <strong className="text-ink-900">Threshold:</strong>{" "}
                          {variant.lowStockThreshold}
                        </span>
                      </div>
                      <Link
                        href={`/admin/inventory?q=${encodeURIComponent(variant.sku)}`}
                        className="font-semibold text-forest-700 hover:underline underline-offset-4"
                      >
                        Adjust stock in Inventory →
                      </Link>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field
                        id={`var-init-stock-${idx}`}
                        label="Initial On-Hand Stock"
                        hint="Recorded as initial inventory movement."
                      >
                        <Input
                          type="number"
                          min="0"
                          value={variant.initialOnHand}
                          onChange={(e) =>
                            updateVariant(idx, {
                              initialOnHand: e.target.value,
                            })
                          }
                          disabled={readOnly}
                        />
                      </Field>
                      <Field
                        id={`var-threshold-${idx}`}
                        label="Low-Stock Threshold"
                        hint="Alert when available stock reaches or drops below this number."
                      >
                        <Input
                          type="number"
                          min="0"
                          value={variant.lowStockThreshold}
                          onChange={(e) =>
                            updateVariant(idx, {
                              lowStockThreshold: e.target.value,
                            })
                          }
                          disabled={readOnly}
                        />
                      </Field>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-900">
                    <Switch
                      size="sm"
                      checked={variant.isActive}
                      disabled={readOnly}
                      onCheckedChange={(checked) =>
                        updateVariant(idx, { isActive: checked })
                      }
                    />
                    <span>Variant active for purchase</span>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </FormSection>

      {/* 4. Media */}
      <FormSection
        title="Media"
        description="First image acts as the primary catalog thumbnail. Descriptive alt text is required on every image."
      >
        <ImageUploader
          value={form.images}
          onChange={(next) => updateField("images", next)}
          folder="catalog"
          multiple
          label="Product Gallery"
        />
      </FormSection>

      {/* 5. Specifications */}
      <FormSection
        title="Specifications"
        description="Key-value specification table rendered on the product detail page."
        actions={
          !readOnly ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addSpec}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Add Row</span>
            </Button>
          ) : null
        }
      >
        {form.specifications.length === 0 ? (
          <p className="text-xs text-ink-600">
            No specification rows added yet. Add rows such as Material, Shelf
            Life, or Packaging.
          </p>
        ) : (
          <div className="space-y-2.5">
            {form.specifications.map((spec, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-2">
                <Input
                  value={spec.label}
                  disabled={readOnly}
                  onChange={(e) => updateSpec(idx, { label: e.target.value })}
                  placeholder="Label (e.g. Packaging)"
                  className="min-w-[160px] flex-1"
                  aria-label={`Specification ${idx + 1} label`}
                />
                <Input
                  value={spec.value}
                  disabled={readOnly}
                  onChange={(e) => updateSpec(idx, { value: e.target.value })}
                  placeholder="Value (e.g. Glass Jar)"
                  className="min-w-[180px] flex-1"
                  aria-label={`Specification ${idx + 1} value`}
                />
                {!readOnly ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeSpec(idx)}
                    aria-label="Remove specification row"
                  >
                    <Trash2
                      className="size-4 text-danger-600"
                      aria-hidden="true"
                    />
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </FormSection>

      {/* 5b. External Trusted Marketplace Links */}
      <FormSection
        title="Also Available On (Trusted Marketplaces)"
        description="Optional links to buy this product on Amazon, Flipkart, Myntra, Meesho, or other trusted platforms."
        actions={
          !readOnly ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addExternalLink("")}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Add Custom Source</span>
            </Button>
          ) : null
        }
      >
        {!readOnly ? (
          <div className="flex flex-wrap items-center gap-2 pb-1">
            <span className="text-xs font-medium text-ink-600">
              Quick add:
            </span>
            {MARKETPLACE_PRESETS.map((preset) => (
              <Button
                key={preset}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addExternalLink(preset)}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>{preset}</span>
              </Button>
            ))}
          </div>
        ) : null}

        {form.externalLinks.length === 0 ? (
          <p className="text-xs text-ink-600">
            No external marketplace links added yet. Click a platform above to
            add a buy link.
          </p>
        ) : (
          <div className="space-y-2.5">
            {form.externalLinks.map((link, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-2">
                <Input
                  value={link.platform}
                  disabled={readOnly}
                  onChange={(e) =>
                    updateExternalLink(idx, { platform: e.target.value })
                  }
                  placeholder="Platform (e.g. Amazon, Flipkart)"
                  className="min-w-[150px] sm:w-48 sm:flex-none"
                  aria-label={`Marketplace ${idx + 1} name`}
                />
                <Input
                  type="url"
                  value={link.url}
                  disabled={readOnly}
                  onChange={(e) =>
                    updateExternalLink(idx, { url: e.target.value })
                  }
                  placeholder="https://www.amazon.in/dp/..."
                  className="min-w-[220px] flex-1"
                  aria-label={`Marketplace ${idx + 1} URL`}
                />
                {!readOnly ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeExternalLink(idx)}
                    aria-label="Remove marketplace link"
                  >
                    <Trash2
                      className="size-4 text-danger-600"
                      aria-hidden="true"
                    />
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </FormSection>

      {/* 6. SEO */}
      <FormSection
        title="Search Engine Optimization (SEO)"
        description="Customize how this product appears in Google search results."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            id="product-seo-title"
            label="SEO Title"
            hint={`${form.seoTitle.length} / 70 recommended characters (max 120)`}
            error={fieldErrors.seoTitle?.[0]}
          >
            <Input
              value={form.seoTitle}
              onChange={(e) => updateField("seoTitle", e.target.value)}
              disabled={readOnly}
              maxLength={120}
              placeholder={form.name || "Product title for search results"}
            />
          </Field>

          <Field
            id="product-seo-description"
            label="SEO Description"
            hint={`${form.seoDescription.length} / 160 recommended characters (max 320)`}
            error={fieldErrors.seoDescription?.[0]}
          >
            <Textarea
              value={form.seoDescription}
              onChange={(e) => updateField("seoDescription", e.target.value)}
              disabled={readOnly}
              maxLength={320}
              rows={3}
              placeholder={
                form.shortDescription ||
                "Brief search snippet describing this Ramgarh product..."
              }
            />
          </Field>
        </div>

        <div className="rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-4">
          <p className="text-[11px] font-semibold tracking-[0.04em] text-ink-500 uppercase">
            Search Snippet Preview
          </p>
          <p className="mt-1 text-base font-medium text-forest-700">
            {form.seoTitle.trim() || form.name.trim() || "Product Title"}
          </p>
          <p className="text-xs text-ink-600">
            /products/{form.slug.trim() || "product-slug"}
          </p>
          <p className="mt-1 line-clamp-2 text-xs text-ink-700">
            {form.seoDescription.trim() ||
              form.shortDescription.trim() ||
              "Product meta description preview will appear here."}
          </p>
        </div>
      </FormSection>

      {/* Sticky Save Bar */}
      {!readOnly ? (
        <div className="relative z-20 mt-8 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 px-4 py-3 shadow-[var(--shadow-sheet)] md:sticky md:bottom-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {isDirty ? (
              <Badge variant="warning">Unsaved changes</Badge>
            ) : (
              <Badge variant="outline">All changes saved</Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {product && product.status !== "archived" ? (
              <ConfirmDialog
                title={`Archive "${product.name}"?`}
                description="Archiving removes this product from the storefront while keeping order history intact."
                confirmLabel="Archive"
                destructive
                onConfirm={async () => {
                  const res = await archiveProductAction({ id: product.id });
                  if (!res.ok) {
                    toast.error(res.error.message);
                    return;
                  }
                  toast.success("Product archived.");
                  router.refresh();
                }}
                trigger={
                  <Button type="button" variant="outline" size="sm">
                    <Archive className="size-4" aria-hidden="true" />
                    <span>Archive</span>
                  </Button>
                }
              />
            ) : null}

            {product && product.status === "archived" ? (
              <ConfirmDialog
                title={`Restore "${product.name}"?`}
                description="Restores this archived product to Draft status."
                confirmLabel="Restore to Draft"
                onConfirm={async () => {
                  const res = await restoreProductAction({
                    id: product.id,
                    status: "draft",
                  });
                  if (!res.ok) {
                    toast.error(res.error.message);
                    return;
                  }
                  toast.success("Product restored to draft.");
                  router.refresh();
                }}
                trigger={
                  <Button type="button" variant="outline" size="sm">
                    <ArchiveRestore className="size-4" aria-hidden="true" />
                    <span>Restore</span>
                  </Button>
                }
              />
            ) : null}

            {product && canDelete && !product.hasOrders ? (
              <ConfirmDialog
                title={`Delete "${product.name}" permanently?`}
                description="This action cannot be undone. All variants, images, and inventory movements for this unused product will be deleted."
                confirmLabel="Delete Permanently"
                destructive
                onConfirm={async () => {
                  const res = await deleteProductAction({ id: product.id });
                  if (!res.ok) {
                    toast.error(res.error.message);
                    return;
                  }
                  toast.success("Product deleted.");
                  router.push("/admin/products");
                }}
                trigger={
                  <Button type="button" variant="destructive" size="sm">
                    <Trash2 className="size-4" aria-hidden="true" />
                    <span>Delete</span>
                  </Button>
                }
              />
            ) : null}

            <Button type="submit" variant="primary" loading={saving}>
              {mode === "create" ? "Create Product" : "Save Changes"}
            </Button>
          </div>
        </div>
      ) : null}
    </form>
  );
}
