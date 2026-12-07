"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BadgeCheck,
  ExternalLink,
  Package,
  ShieldAlert,
  ShieldX,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatINR } from "@/lib/money";
import {
  toggleSellerStatusAction,
  updateSellerAction,
  verifySellerAction,
} from "@/server/actions/admin/sellers";

interface SellerDetailRecord {
  id: string;
  slug: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  email: string | null;
  description: string | null;
  story: string | null;
  addressLine: string | null;
  localityId: string | null;
  localityName: string | null;
  pincode: string | null;
  profileImageUrl: string | null;
  logoUrl: string | null;
  status: "pending" | "active" | "inactive";
  verification: "unverified" | "verified" | "rejected";
  verifiedAt: Date | null;
  isFeatured: boolean;
  isDemo: boolean;
}

interface SellerProductRow {
  id: string;
  name: string;
  slug: string;
  status: "draft" | "active" | "archived";
  minPricePaise: number;
  maxMrpPaise: number;
  isFeatured: boolean;
  archivedAt: Date | null;
  availableStock: number;
}

interface LocalityOption {
  id: string;
  name: string;
  type: string;
  isDemo: boolean;
}

interface SellerDetailClientProps {
  seller: SellerDetailRecord;
  products: SellerProductRow[];
  localities: LocalityOption[];
}

const SELECT_CLASS =
  "min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-base text-ink-900 transition-colors outline-none focus-visible:border-forest-700 focus-visible:outline-2 focus-visible:outline-forest-700 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm";

function formatIstDateTime(val: Date | string | null): string {
  if (!val) return "Not verified";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(val));
}

export function SellerDetailClient({
  seller,
  products,
  localities,
}: SellerDetailClientProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState("");

  const [businessName, setBusinessName] = useState(seller.businessName);
  const [slug, setSlug] = useState(seller.slug);
  const [contactPerson, setContactPerson] = useState(seller.contactPerson);
  const [phone, setPhone] = useState(seller.phone);
  const [email, setEmail] = useState(seller.email ?? "");
  const [description, setDescription] = useState(seller.description ?? "");
  const [story, setStory] = useState(seller.story ?? "");
  const [addressLine, setAddressLine] = useState(seller.addressLine ?? "");
  const [localityId, setLocalityId] = useState(seller.localityId ?? "");
  const [pincode, setPincode] = useState(seller.pincode ?? "");
  const [profileImages, setProfileImages] = useState<UploadedImageItem[]>(
    seller.profileImageUrl
      ? [{ url: seller.profileImageUrl, alt: `${seller.businessName} profile` }]
      : [],
  );
  const [logoImages, setLogoImages] = useState<UploadedImageItem[]>(
    seller.logoUrl
      ? [{ url: seller.logoUrl, alt: `${seller.businessName} logo` }]
      : [],
  );
  const [status, setStatus] = useState(seller.status);
  const [verification, setVerification] = useState(seller.verification);
  const [isFeatured, setIsFeatured] = useState(seller.isFeatured);
  const [isDemo, setIsDemo] = useState(seller.isDemo);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setServerError(null);
    setFieldErrors({});

    const res = await updateSellerAction({
      id: seller.id,
      businessName,
      slug,
      contactPerson,
      phone,
      email: email || null,
      description: description || null,
      story: story || null,
      addressLine: addressLine || null,
      localityId: localityId || null,
      pincode: pincode || null,
      profileImageUrl: profileImages[0]?.url ?? null,
      logoUrl: logoImages[0]?.url ?? null,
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

    toast.success("Seller profile saved.");
    router.refresh();
  }

  async function handleQuickVerify(nextVerification: "verified" | "unverified") {
    setBusyAction(true);
    const res = await verifySellerAction({
      id: seller.id,
      verification: nextVerification,
    });
    setBusyAction(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    setVerification(res.data.verification);
    toast.success(
      nextVerification === "verified"
        ? "Seller marked as verified."
        : "Seller verification cleared.",
    );
    router.refresh();
  }

  async function handleRejectVerification() {
    setBusyAction(true);
    const res = await verifySellerAction({
      id: seller.id,
      verification: "rejected",
      note: rejectNote,
    });
    setBusyAction(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    setVerification("rejected");
    setRejectOpen(false);
    setRejectNote("");
    toast.success("Seller verification rejected.");
    router.refresh();
  }

  async function handleToggleStatus(nextStatus: "active" | "inactive") {
    setBusyAction(true);
    const res = await toggleSellerStatusAction({
      id: seller.id,
      status: nextStatus,
    });
    setBusyAction(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    setStatus(res.data.status);
    toast.success(
      nextStatus === "active"
        ? "Seller activated on storefront."
        : "Seller deactivated — storefront profile and products are now hidden.",
    );
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={seller.status} />
            <StatusBadge status={seller.verification} />
            {seller.isFeatured ? <Badge variant="accent">Featured</Badge> : null}
            {seller.isDemo ? <Badge variant="demo">Demo</Badge> : null}
          </div>
          <h1 className="text-h2 text-ink-900">{seller.businessName}</h1>
          <p className="text-xs text-ink-600">
            Slug: <code className="font-mono">/{seller.slug}</code> · Verified
            at: {formatIstDateTime(seller.verifiedAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {seller.status === "active" ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/sellers/${seller.slug}`} target="_blank">
                <span>View Public Page</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          ) : null}

          {seller.verification !== "verified" ? (
            <Button
              type="button"
              size="sm"
              loading={busyAction}
              onClick={() => void handleQuickVerify("verified")}
            >
              <BadgeCheck className="size-4" aria-hidden="true" />
              <span>Verify Seller</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={busyAction}
              onClick={() => void handleQuickVerify("unverified")}
            >
              Clear Verification
            </Button>
          )}

          {seller.verification !== "rejected" ? (
            <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
              <DialogTrigger asChild>
                <Button type="button" variant="outline" size="sm">
                  <ShieldX className="size-4 text-danger-600" aria-hidden="true" />
                  <span>Reject Verification</span>
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Reject Seller Verification</DialogTitle>
                  <DialogDescription>
                    Record a verification rejection note in the audit log for{" "}
                    {seller.businessName}.
                  </DialogDescription>
                </DialogHeader>
                <Field
                  id="reject-seller-note"
                  label="Rejection Note"
                  required
                >
                  <Textarea
                    rows={3}
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    placeholder="Reason for rejecting verification..."
                  />
                </Field>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setRejectOpen(false)}
                    disabled={busyAction}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    loading={busyAction}
                    onClick={() => void handleRejectVerification()}
                  >
                    Reject Verification
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          ) : null}

          {seller.status === "active" ? (
            <ConfirmDialog
              destructive
              title={`Deactivate ${seller.businessName}?`}
              description="Deactivating hides this seller's public profile AND hides all of their products from storefront listings, category pages, and search results immediately."
              confirmLabel="Deactivate Seller"
              onConfirm={() => handleToggleStatus("inactive")}
              trigger={
                <Button type="button" variant="destructive" size="sm">
                  <ShieldAlert className="size-4" aria-hidden="true" />
                  <span>Deactivate</span>
                </Button>
              }
            />
          ) : (
            <ConfirmDialog
              title={`Activate ${seller.businessName}?`}
              description="Activating makes this seller profile public and exposes their active products in storefront listings."
              confirmLabel="Activate Seller"
              onConfirm={() => handleToggleStatus("active")}
              trigger={
                <Button type="button" variant="secondary" size="sm">
                  <span>Activate Seller</span>
                </Button>
              }
            />
          )}
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {serverError ? (
          <div
            role="alert"
            className="rounded-[var(--radius-md)] border border-danger-600/30 bg-danger-100 px-4 py-3 text-sm font-medium text-danger-600"
          >
            {serverError}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <FormSection
              title="Business Profile"
              description="Identity, slug (updates automatically create a 308 redirect), and story."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  id="seller-business-name"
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
                  id="seller-slug"
                  label="Public Slug"
                  required
                  hint="Changing the slug stores a redirect from the previous URL."
                  error={fieldErrors.slug?.[0]}
                >
                  <Input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    required
                  />
                </Field>
              </div>

              <Field
                id="seller-description"
                label="Short Description"
                error={fieldErrors.description?.[0]}
              >
                <Textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </Field>

              <Field
                id="seller-story"
                label="Business Story"
                error={fieldErrors.story?.[0]}
              >
                <Textarea
                  rows={5}
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                />
              </Field>
            </FormSection>

            <FormSection
              title="Contact & Ramgarh Location"
              description="Operational contact information and district locality."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  id="seller-contact-person"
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
                  id="seller-phone"
                  label="Mobile Number"
                  required
                  error={fieldErrors.phone?.[0]}
                >
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field
                  id="seller-email"
                  label="Email"
                  error={fieldErrors.email?.[0]}
                >
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Field>

                <Field
                  id="seller-locality"
                  label="Locality / Block"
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
                  id="seller-pincode"
                  label="PIN Code"
                  error={fieldErrors.pincode?.[0]}
                >
                  <Input
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    maxLength={6}
                  />
                </Field>
              </div>

              <Field
                id="seller-address-line"
                label="Address Line"
                error={fieldErrors.addressLine?.[0]}
              >
                <Input
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                />
              </Field>
            </FormSection>

            <FormSection
              title="Media"
              description="Upload seller profile imagery and logo."
            >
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
            </FormSection>
          </div>

          <div className="space-y-6 lg:col-span-4">
            <FormSection title="Visibility & Flags">
              <Field id="seller-status-select" label="Account Status">
                <select
                  className={SELECT_CLASS}
                  value={status}
                  onChange={(e) =>
                    setStatus(
                      e.target.value as "pending" | "active" | "inactive",
                    )
                  }
                >
                  <option value="pending">Pending</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </Field>

              <Field id="seller-verification-select" label="Verification Status">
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

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3 py-2.5 text-sm">
                <span className="font-medium text-ink-900">
                  Featured on homepage
                </span>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 px-3 py-2.5 text-sm">
                <span className="font-medium text-ink-900">Demo seller</span>
                <Switch checked={isDemo} onCheckedChange={setIsDemo} />
              </label>

              <Button type="submit" loading={saving} className="w-full">
                Save Changes
              </Button>
            </FormSection>
          </div>
        </div>
      </form>

      <FormSection
        title={`Products (${products.length})`}
        description="Listings attributed to this seller."
      >
        {products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products yet"
            description="No products are currently assigned to this seller."
            actionLabel="Go to Products"
            actionHref="/admin/products"
          />
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-sm)] border border-beige-300">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-beige-300 bg-beige-200/70 text-xs font-semibold text-ink-700 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Product</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Price</th>
                  <th className="px-4 py-2.5 text-right">Available Stock</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-300 bg-cream-50">
                {products.map((prod) => (
                  <tr key={prod.id}>
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/admin/products/${prod.id}`}
                        className="font-medium text-forest-700 hover:underline underline-offset-4"
                      >
                        {prod.name}
                      </Link>
                      <p className="text-xs text-ink-500">/{prod.slug}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge
                        status={prod.archivedAt ? "archived" : prod.status}
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatINR(prod.minPricePaise)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {prod.availableStock}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/admin/products/${prod.id}`}>Open</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </FormSection>
    </div>
  );
}
