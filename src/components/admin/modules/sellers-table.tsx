"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Search, Store } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/admin/data-table";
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
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { createSellerAction } from "@/server/actions/admin/sellers";
import type { AdminSellerRow } from "@/server/services/admin-sellers";

interface LocalityOption {
  id: string;
  name: string;
  type: string;
  district: string;
  isDemo: boolean;
}

interface SellersTableProps {
  rows: AdminSellerRow[];
  total: number;
  page: number;
  pageSize: number;
  sort?: string;
  sortDir?: "asc" | "desc";
  filters: {
    q: string;
    status: string;
    verification: string;
    isDemo: string;
  };
  localities: LocalityOption[];
}

const SELECT_CLASS =
  "min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-base text-ink-900 transition-colors outline-none focus-visible:border-forest-700 focus-visible:outline-2 focus-visible:outline-forest-700 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm";

function CreateSellerSheet({
  localities,
  onCreated,
}: {
  localities: LocalityOption[];
  onCreated: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [businessName, setBusinessName] = useState("");
  const [slug, setSlug] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [localityId, setLocalityId] = useState("");
  const [pincode, setPincode] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [description, setDescription] = useState("");
  const [story, setStory] = useState("");
  const [logoImages, setLogoImages] = useState<UploadedImageItem[]>([]);
  const [profileImages, setProfileImages] = useState<UploadedImageItem[]>([]);
  const [status, setStatus] = useState<"pending" | "active" | "inactive">("pending");
  const [verification, setVerification] = useState<
    "unverified" | "verified" | "rejected"
  >("unverified");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setServerError(null);
    setFieldErrors({});

    const res = await createSellerAction({
      businessName,
      slug,
      contactPerson,
      phone,
      email,
      localityId: localityId || null,
      pincode: pincode || null,
      addressLine: addressLine || null,
      description: description || null,
      story: story || null,
      logoUrl: logoImages[0]?.url ?? null,
      profileImageUrl: profileImages[0]?.url ?? null,
      status,
      verification,
      isFeatured,
      isDemo,
    });

    setSaving(false);
    if (!res.ok) {
      setServerError(res.error.message);
      setFieldErrors(res.error.fieldErrors ?? {});
      toast.error(res.error.message);
      return;
    }

    toast.success(`Seller "${res.data.businessName}" created.`);
    setOpen(false);
    onCreated(res.data.id);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button type="button">
          <Plus className="size-4" aria-hidden="true" />
          <span>New Seller</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Create Seller Profile</SheetTitle>
          <SheetDescription>
            Add a local business, artisan, or collective to Ramgarh की Tokrie.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          {serverError ? (
            <div
              role="alert"
              className="rounded-[var(--radius-sm)] border border-danger-600/30 bg-danger-100 px-3 py-2 text-xs font-medium text-danger-600"
            >
              {serverError}
            </div>
          ) : null}

          <Field
            id="create-seller-business-name"
            label="Business Name"
            required
            error={fieldErrors.businessName?.[0]}
          >
            <Input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              required
            />
          </Field>

          <Field
            id="create-seller-slug"
            label="URL Slug"
            hint="Leave blank to auto-generate from business name."
            error={fieldErrors.slug?.[0]}
          >
            <Input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. ramgarh-bamboo-craft"
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              id="create-seller-contact"
              label="Contact Person"
              required
              error={fieldErrors.contactPerson?.[0]}
            >
              <Input
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                required
              />
            </Field>
            <Field
              id="create-seller-phone"
              label="Mobile Number"
              required
              error={fieldErrors.phone?.[0]}
            >
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile"
                required
              />
            </Field>
          </div>

          <Field
            id="create-seller-email"
            label="Email Address"
            error={fieldErrors.email?.[0]}
          >
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              id="create-seller-locality"
              label="Ramgarh Locality"
              error={fieldErrors.localityId?.[0]}
            >
              <select
                className={SELECT_CLASS}
                value={localityId}
                onChange={(e) => setLocalityId(e.target.value)}
              >
                <option value="">None assigned</option>
                {localities.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} ({loc.type}){loc.isDemo ? " [Demo]" : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              id="create-seller-pincode"
              label="PIN Code"
              error={fieldErrors.pincode?.[0]}
            >
              <Input
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                maxLength={6}
                placeholder="6-digit PIN"
              />
            </Field>
          </div>

          <Field
            id="create-seller-address"
            label="Address Line"
            error={fieldErrors.addressLine?.[0]}
          >
            <Input
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
            />
          </Field>

          <Field
            id="create-seller-description"
            label="Short Description"
            error={fieldErrors.description?.[0]}
          >
            <Textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>

          <Field
            id="create-seller-story"
            label="Maker Story"
            error={fieldErrors.story?.[0]}
          >
            <Textarea
              rows={3}
              value={story}
              onChange={(e) => setStory(e.target.value)}
            />
          </Field>

          <ImageUploader
            label="Profile Image"
            folder="sellers"
            multiple={false}
            value={profileImages}
            onChange={setProfileImages}
          />

          <ImageUploader
            label="Logo Image"
            folder="sellers"
            multiple={false}
            value={logoImages}
            onChange={setLogoImages}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="create-seller-status" label="Account Status">
              <select
                className={SELECT_CLASS}
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "pending" | "active" | "inactive")
                }
              >
                <option value="pending">Pending</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
            <Field id="create-seller-verification" label="Verification">
              <select
                className={SELECT_CLASS}
                value={verification}
                onChange={(e) =>
                  setVerification(
                    e.target.value as "unverified" | "verified" | "rejected",
                  )
                }
              >
                <option value="unverified">Unverified</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-900">
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              <span>Featured on homepage</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-900">
              <Switch checked={isDemo} onCheckedChange={setIsDemo} />
              <span>Demo record</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-beige-300 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create Seller
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function SellersTable({
  rows,
  total,
  page,
  pageSize,
  sort,
  sortDir,
  filters,
  localities,
}: SellersTableProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchText, setSearchText] = useState(filters.q);

  function buildHref(patch: {
    page?: number;
    pageSize?: number;
    sort?: string;
    sortDir?: "asc" | "desc";
    q?: string;
    status?: string;
    verification?: string;
    isDemo?: string;
  }) {
    const params = new URLSearchParams();
    const nextQ = patch.q ?? filters.q;
    const nextStatus = patch.status ?? filters.status;
    const nextVerification = patch.verification ?? filters.verification;
    const nextDemo = patch.isDemo ?? filters.isDemo;
    const nextPage = patch.page ?? page;
    const nextPageSize = patch.pageSize ?? pageSize;
    const nextSort = patch.sort ?? sort;
    const nextDir = patch.sortDir ?? sortDir;

    if (nextQ) params.set("q", nextQ);
    if (nextStatus && nextStatus !== "all") params.set("status", nextStatus);
    if (nextVerification && nextVerification !== "all") {
      params.set("verification", nextVerification);
    }
    if (nextDemo && nextDemo !== "all") params.set("isDemo", nextDemo);
    if (nextPage > 1) params.set("page", String(nextPage));
    if (nextPageSize !== 20) params.set("pageSize", String(nextPageSize));
    if (nextSort) params.set("sort", nextSort);
    if (nextDir) params.set("sortDir", nextDir);

    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  function handleFilterSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(buildHref({ q: searchText.trim(), page: 1 }));
  }

  const columns: DataTableColumn<AdminSellerRow>[] = [
    {
      key: "businessName",
      label: "Business",
      sortKey: "businessName",
      render: (row) => (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={`/admin/sellers/${row.id}`}
              className="font-semibold text-forest-700 hover:underline underline-offset-4"
            >
              {row.businessName}
            </Link>
            {row.isFeatured ? <Badge variant="accent">Featured</Badge> : null}
            {row.isDemo ? <Badge variant="demo">Demo</Badge> : null}
          </div>
          <p className="text-xs text-ink-500">/{row.slug}</p>
        </div>
      ),
    },
    {
      key: "contact",
      label: "Contact & Locality",
      render: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium text-ink-900">{row.contactPerson}</p>
          <p className="text-ink-600 tabular-nums">{row.phone}</p>
          <p className="text-ink-500">
            {row.localityName ?? "Unassigned locality"}
            {row.pincode ? ` · ${row.pincode}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortKey: "status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "verification",
      label: "Verification",
      sortKey: "verification",
      render: (row) => <StatusBadge status={row.verification} />,
    },
    {
      key: "products",
      label: "Products",
      align: "right",
      render: (row) => (
        <span className="font-medium text-ink-900 tabular-nums">
          {row.productCount}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Manage",
      align: "right",
      render: (row) => (
        <Button asChild variant="outline" size="sm">
          <Link href={`/admin/sellers/${row.id}`}>Edit</Link>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <FormSection
        title="Filter Sellers"
        description="Search by business name, contact person, phone, email, or slug."
        actions={
          <CreateSellerSheet
            localities={localities}
            onCreated={(id) => router.push(`/admin/sellers/${id}`)}
          />
        }
      >
        <form
          onSubmit={handleFilterSearch}
          className="grid gap-3 md:grid-cols-12"
        >
          <div className="md:col-span-4">
            <Field id="sellers-search" label="Search">
              <div className="flex gap-2">
                <Input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Name, phone, slug..."
                />
                <Button type="submit" variant="secondary" aria-label="Search">
                  <Search className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </Field>
          </div>

          <div className="md:col-span-3">
            <Field id="sellers-status-filter" label="Status">
              <select
                className={SELECT_CLASS}
                value={filters.status}
                onChange={(e) =>
                  router.push(buildHref({ status: e.target.value, page: 1 }))
                }
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
          </div>

          <div className="md:col-span-3">
            <Field id="sellers-verification-filter" label="Verification">
              <select
                className={SELECT_CLASS}
                value={filters.verification}
                onChange={(e) =>
                  router.push(
                    buildHref({ verification: e.target.value, page: 1 }),
                  )
                }
              >
                <option value="all">All verification states</option>
                <option value="verified">Verified</option>
                <option value="unverified">Unverified</option>
                <option value="rejected">Rejected</option>
              </select>
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field id="sellers-demo-filter" label="Demo Filter">
              <select
                className={SELECT_CLASS}
                value={filters.isDemo}
                onChange={(e) =>
                  router.push(buildHref({ isDemo: e.target.value, page: 1 }))
                }
              >
                <option value="all">All sellers</option>
                <option value="false">Real only</option>
                <option value="true">Demo only</option>
              </select>
            </Field>
          </div>
        </form>
      </FormSection>

      <DataTable
        rows={rows}
        columns={columns}
        total={total}
        page={page}
        pageSize={pageSize}
        sort={sort}
        sortDir={sortDir}
        buildHref={(patch) => buildHref(patch)}
        emptyState={
          <EmptyState
            icon={Store}
            title="No matching sellers"
            description="No seller profiles match the active filters. Clear filters or create a new seller profile."
            actionLabel="Reset filters"
            actionHref="/admin/sellers"
          />
        }
      />
    </div>
  );
}
