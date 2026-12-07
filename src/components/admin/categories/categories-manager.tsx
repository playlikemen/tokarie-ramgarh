"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  FolderPlus,
  FolderTree,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import {
  ImageUploader,
  type UploadedImageItem,
} from "@/components/admin/image-uploader";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { slugify } from "@/lib/slug";
import {
  createCategoryAction,
  deleteCategoryAction,
  reorderCategoryAction,
  toggleCategoryActiveAction,
  updateCategoryAction,
} from "@/server/actions/admin/categories";
import type { AdminCategoryNode } from "@/server/services/admin-catalog";

interface CategoryFormDraft {
  id: string | null;
  parentId: string;
  name: string;
  slug: string;
  description: string;
  images: UploadedImageItem[];
  isActive: boolean;
  sortOrder: string;
  seoTitle: string;
  seoDescription: string;
  hasChildren: boolean;
}

function emptyDraft(parentId = "", nextSortOrder = 0): CategoryFormDraft {
  return {
    id: null,
    parentId,
    name: "",
    slug: "",
    description: "",
    images: [],
    isActive: true,
    sortOrder: String(nextSortOrder),
    seoTitle: "",
    seoDescription: "",
    hasChildren: false,
  };
}

function draftFromNode(node: AdminCategoryNode): CategoryFormDraft {
  return {
    id: node.id,
    parentId: node.parentId ?? "",
    name: node.name,
    slug: node.slug,
    description: node.description ?? "",
    images: node.imageUrl
      ? [
          {
            url: node.imageUrl,
            alt: node.name,
            isPlaceholder: node.imageUrl.includes("/placeholders/"),
          },
        ]
      : [],
    isActive: node.isActive,
    sortOrder: String(node.sortOrder),
    seoTitle: node.seoTitle ?? "",
    seoDescription: node.seoDescription ?? "",
    hasChildren: node.children.length > 0,
  };
}

export function CategoriesManager({ tree }: { tree: AdminCategoryNode[] }) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<CategoryFormDraft>(() => emptyDraft());
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const rootParents = useMemo(() => tree, [tree]);

  function openCreate(parentId = "") {
    const siblingCount = parentId
      ? rootParents.find((r) => r.id === parentId)?.children.length ?? 0
      : rootParents.length;
    setDraft(emptyDraft(parentId, siblingCount + 1));
    setSlugTouched(false);
    setErrorMsg(null);
    setDialogOpen(true);
  }

  function openEdit(node: AdminCategoryNode) {
    setDraft(draftFromNode(node));
    setSlugTouched(true);
    setErrorMsg(null);
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const sortNum = Number(draft.sortOrder);
    const sortOrder =
      Number.isFinite(sortNum) && sortNum >= 0 ? Math.floor(sortNum) : 0;

    const payload = {
      parentId: draft.parentId || null,
      name: draft.name.trim(),
      slug: draft.slug.trim(),
      description: draft.description.trim() || null,
      imageUrl: draft.images[0]?.url.trim() || null,
      isActive: draft.isActive,
      sortOrder,
      seoTitle: draft.seoTitle.trim() || null,
      seoDescription: draft.seoDescription.trim() || null,
    };

    setSaving(true);
    try {
      const res = draft.id
        ? await updateCategoryAction({ ...payload, id: draft.id })
        : await createCategoryAction(payload);
      if (!res.ok) {
        setErrorMsg(res.error.message);
        toast.error(res.error.message);
        return;
      }
      toast.success(draft.id ? "Category updated." : "Category created.");
      setDialogOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(node: AdminCategoryNode, isActive: boolean) {
    setBusyId(node.id);
    try {
      const res = await toggleCategoryActiveAction({ id: node.id, isActive });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success(
        `${node.name} ${isActive ? "activated" : "disabled"}.`,
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleReorder(node: AdminCategoryNode, direction: "up" | "down") {
    setBusyId(node.id);
    try {
      const res = await reorderCategoryAction({ id: node.id, direction });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      if (res.data.updated) {
        toast.success(`Updated order for ${node.name}.`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  function renderCategoryRow(
    node: AdminCategoryNode,
    idx: number,
    siblingsCount: number,
    isChild: boolean,
  ) {
    const deleteBlockedReason =
      node.children.length > 0
        ? `Cannot delete "${node.name}" because it has ${node.children.length} subcategory(ies). Delete or move its subcategories first.`
        : node.directProductCount > 0
          ? `Cannot delete "${node.name}" because ${node.directProductCount} product(s) are assigned to it. Reassign those products first.`
          : null;

    return (
      <div
        key={node.id}
        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-3.5 shadow-[var(--shadow-card)]"
      >
        <div className="flex min-w-[220px] flex-1 items-center gap-3">
          <div className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-beige-300 bg-beige-200">
            {node.imageUrl ? (
              <Image
                src={node.imageUrl}
                alt={node.name}
                fill
                sizes="44px"
                className="object-cover"
              />
            ) : (
              <FolderTree
                className="size-5 text-forest-700"
                aria-hidden="true"
              />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold text-ink-900">{node.name}</p>
              <StatusBadge status={node.isActive ? "active" : "inactive"} />
              <Badge variant="outline" className="tabular-nums">
                {isChild
                  ? `${node.directProductCount} product(s)`
                  : `${node.totalProductCount} total (${node.directProductCount} direct)`}
              </Badge>
            </div>
            <p className="truncate text-xs text-ink-600">
              /{node.slug} · Sort #{node.sortOrder}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={busyId === node.id || idx === 0}
              onClick={() => void handleReorder(node, "up")}
              aria-label={`Move ${node.name} up`}
            >
              <ArrowUp className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={busyId === node.id || idx === siblingsCount - 1}
              onClick={() => void handleReorder(node, "down")}
              aria-label={`Move ${node.name} down`}
            >
              <ArrowDown className="size-4" aria-hidden="true" />
            </Button>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-ink-700">
            <Switch
              size="sm"
              checked={node.isActive}
              disabled={busyId === node.id}
              onCheckedChange={(checked) => void handleToggle(node, checked)}
              aria-label={`Toggle ${node.name} active state`}
            />
            <span className="hidden sm:inline">Active</span>
          </label>

          {!isChild ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openCreate(node.id)}
            >
              <FolderPlus className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Subcategory</span>
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openEdit(node)}
          >
            <Pencil className="size-3.5" aria-hidden="true" />
            <span>Edit</span>
          </Button>

          <ConfirmDialog
            title={
              deleteBlockedReason
                ? `Cannot delete "${node.name}"`
                : `Delete category "${node.name}"?`
            }
            description={
              deleteBlockedReason ??
              "This empty category will be permanently deleted."
            }
            confirmLabel={deleteBlockedReason ? "Attempt Delete" : "Delete"}
            destructive
            onConfirm={async () => {
              const res = await deleteCategoryAction({ id: node.id });
              if (!res.ok) {
                toast.error(res.error.message);
                return;
              }
              toast.success("Category deleted.");
              router.refresh();
            }}
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete ${node.name}`}
              >
                <Trash2
                  className={
                    deleteBlockedReason
                      ? "size-4 text-ink-500"
                      : "size-4 text-danger-600"
                  }
                  aria-hidden="true"
                />
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-600">
          Organize top-level categories and subcategories (up to 2 levels),
          control storefront visibility, and reorder display priority.
        </p>
        <Button type="button" variant="primary" onClick={() => openCreate("")}>
          <Plus className="size-4" aria-hidden="true" />
          <span>New Category</span>
        </Button>
      </div>

      {tree.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="No categories yet"
          description="Create your first product category to organize the marketplace."
          actionLabel="Create Category"
          onAction={() => openCreate("")}
        />
      ) : (
        <div className="space-y-4">
          {tree.map((parent, pIdx) => (
            <div key={parent.id} className="space-y-2">
              {renderCategoryRow(parent, pIdx, tree.length, false)}

              {parent.children.length > 0 ? (
                <div className="ml-5 space-y-2 border-l-2 border-beige-300 pl-4">
                  {parent.children.map((child, cIdx) =>
                    renderCategoryRow(
                      child,
                      cIdx,
                      parent.children.length,
                      true,
                    ),
                  )}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {draft.id ? "Edit Category" : "New Category"}
            </DialogTitle>
            <DialogDescription>
              Configure category details, parent grouping, display image, and
              SEO metadata.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            {errorMsg ? (
              <p
                role="alert"
                className="rounded-[var(--radius-sm)] border border-danger-600/30 bg-danger-100/60 px-3 py-2 text-xs font-medium text-danger-600"
              >
                {errorMsg}
              </p>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="cat-name" label="Category Name" required>
                <Input
                  value={draft.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      name,
                      slug: !slugTouched ? slugify(name) : prev.slug,
                    }));
                  }}
                  required
                  placeholder="e.g. Bamboo & Cane Craft"
                />
              </Field>

              <Field id="cat-slug" label="URL Slug" required>
                <Input
                  value={draft.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setDraft((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  required
                  placeholder="bamboo-and-cane-craft"
                />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                id="cat-parent"
                label="Parent Category"
                hint={
                  draft.hasChildren
                    ? "Cannot assign a parent because this category has subcategories."
                    : "Leave empty for a top-level category."
                }
              >
                <Select
                  value={draft.parentId || "root"}
                  disabled={draft.hasChildren}
                  onValueChange={(v) =>
                    setDraft((prev) => ({
                      ...prev,
                      parentId: v === "root" ? "" : v,
                    }))
                  }
                >
                  <SelectTrigger id="cat-parent">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="root">None (Top-level)</SelectItem>
                    {rootParents
                      .filter((r) => r.id !== draft.id)
                      .map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field id="cat-sort" label="Sort Order">
                <Input
                  type="number"
                  min="0"
                  value={draft.sortOrder}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, sortOrder: e.target.value }))
                  }
                />
              </Field>
            </div>

            <Field id="cat-desc" label="Description">
              <Textarea
                value={draft.description}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, description: e.target.value }))
                }
                rows={3}
                placeholder="Short category overview for shoppers..."
              />
            </Field>

            <ImageUploader
              value={draft.images}
              onChange={(images) => setDraft((prev) => ({ ...prev, images }))}
              folder="categories"
              multiple={false}
              label="Category Image"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="cat-seo-title" label="SEO Title">
                <Input
                  value={draft.seoTitle}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, seoTitle: e.target.value }))
                  }
                  maxLength={120}
                />
              </Field>
              <Field id="cat-seo-desc" label="SEO Description">
                <Input
                  value={draft.seoDescription}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      seoDescription: e.target.value,
                    }))
                  }
                  maxLength={320}
                />
              </Field>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-900">
              <Switch
                checked={draft.isActive}
                onCheckedChange={(checked) =>
                  setDraft((prev) => ({ ...prev, isActive: checked }))
                }
              />
              <span>Visible on storefront</span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                {draft.id ? "Save Category" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
