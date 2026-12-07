"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { MapPin, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { FormSection } from "@/components/admin/form-section";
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/money";
import {
  bulkImportZonesAction,
  createLocalityAction,
  deleteDeliveryZoneAction,
  deleteLocalityAction,
  saveDeliveryZoneAction,
  updateLocalityAction,
} from "@/server/actions/admin/localities";
import type {
  AdminDeliveryZoneRow,
  AdminLocalityRow,
  BulkImportZonesResult,
} from "@/server/services/admin-localities";

interface LocalitiesManagerProps {
  localities: AdminLocalityRow[];
  zones: AdminDeliveryZoneRow[];
}

const SELECT_CLASS =
  "min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-base text-ink-900 transition-colors outline-none focus-visible:border-forest-700 focus-visible:outline-2 focus-visible:outline-forest-700 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm";

interface LocalityTreeItem {
  node: AdminLocalityRow;
  depth: number;
}

function buildLocalityTree(items: AdminLocalityRow[]): LocalityTreeItem[] {
  const byParent = new Map<string | null, AdminLocalityRow[]>();
  const idSet = new Set(items.map((i) => i.id));
  for (const item of items) {
    const parentKey =
      item.parentId && idSet.has(item.parentId) ? item.parentId : null;
    const list = byParent.get(parentKey) ?? [];
    list.push(item);
    byParent.set(parentKey, list);
  }

  const out: LocalityTreeItem[] = [];
  const visited = new Set<string>();
  function visit(parentId: string | null, depth: number) {
    const children = byParent.get(parentId) ?? [];
    for (const child of children) {
      if (visited.has(child.id)) continue;
      visited.add(child.id);
      out.push({ node: child, depth });
      visit(child.id, depth + 1);
    }
  }
  visit(null, 0);
  return out;
}

export function LocalitiesManager({
  localities,
  zones,
}: LocalitiesManagerProps) {
  const router = useRouter();

  // Locality dialog state
  const [locDialogOpen, setLocDialogOpen] = useState(false);
  const [editingLoc, setEditingLoc] = useState<AdminLocalityRow | null>(null);
  const [locName, setLocName] = useState("");
  const [locSlug, setLocSlug] = useState("");
  const [locType, setLocType] = useState<"block" | "town" | "village" | "locality">("block");
  const [locParentId, setLocParentId] = useState("");
  const [locDistrict, setLocDistrict] = useState("Ramgarh");
  const [locPincodesText, setLocPincodesText] = useState("");
  const [locDescription, setLocDescription] = useState("");
  const [locSortOrder, setLocSortOrder] = useState("0");
  const [locIsActive, setLocIsActive] = useState(true);
  const [locIsDemo, setLocIsDemo] = useState(false);
  const [locSaving, setLocSaving] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  // Delivery zone dialog state
  const [zoneDialogOpen, setZoneDialogOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<AdminDeliveryZoneRow | null>(null);
  const [zoneSearch, setZoneSearch] = useState("");
  const [zonePincode, setZonePincode] = useState("");
  const [zoneLocalityId, setZoneLocalityId] = useState("");
  const [zoneServiceable, setZoneServiceable] = useState(true);
  const [zoneCod, setZoneCod] = useState(true);
  const [zoneEtaMin, setZoneEtaMin] = useState("2");
  const [zoneEtaMax, setZoneEtaMax] = useState("5");
  const [zoneFeeRupees, setZoneFeeRupees] = useState("");
  const [zoneNotes, setZoneNotes] = useState("");
  const [zoneSaving, setZoneSaving] = useState(false);
  const [zoneError, setZoneError] = useState<string | null>(null);

  // Bulk CSV state
  const [csvText, setCsvText] = useState("");
  const [csvBusy, setCsvBusy] = useState(false);
  const [csvResult, setCsvResult] = useState<BulkImportZonesResult | null>(null);

  const treeRows = useMemo(() => buildLocalityTree(localities), [localities]);

  const filteredZones = useMemo(() => {
    const q = zoneSearch.trim().toLowerCase();
    if (!q) return zones;
    return zones.filter(
      (z) =>
        z.pincode.includes(q) ||
        (z.localityName ?? "").toLowerCase().includes(q) ||
        (z.notes ?? "").toLowerCase().includes(q),
    );
  }, [zones, zoneSearch]);

  function openNewLocality(defaultParentId = "") {
    setEditingLoc(null);
    setLocName("");
    setLocSlug("");
    setLocType("block");
    setLocParentId(defaultParentId);
    setLocDistrict("Ramgarh");
    setLocPincodesText("");
    setLocDescription("");
    setLocSortOrder("0");
    setLocIsActive(true);
    setLocIsDemo(false);
    setLocError(null);
    setLocDialogOpen(true);
  }

  function openEditLocality(row: AdminLocalityRow) {
    setEditingLoc(row);
    setLocName(row.name);
    setLocSlug(row.slug);
    setLocType(row.type);
    setLocParentId(row.parentId ?? "");
    setLocDistrict(row.district);
    setLocPincodesText(row.pincodes.join(", "));
    setLocDescription(row.description ?? "");
    setLocSortOrder(String(row.sortOrder));
    setLocIsActive(row.isActive);
    setLocIsDemo(row.isDemo);
    setLocError(null);
    setLocDialogOpen(true);
  }

  async function handleSaveLocality(e: React.FormEvent) {
    e.preventDefault();
    setLocSaving(true);
    setLocError(null);

    const pincodes = locPincodesText
      .split(/[\s,]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    const sortOrder = Number.parseInt(locSortOrder || "0", 10);

    const payload = {
      name: locName,
      slug: locSlug,
      type: locType,
      parentId: locParentId || null,
      district: locDistrict,
      pincodes,
      description: locDescription || null,
      sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
      isActive: locIsActive,
      isDemo: locIsDemo,
    };

    const res = editingLoc
      ? await updateLocalityAction({ ...payload, id: editingLoc.id, slug: locSlug })
      : await createLocalityAction(payload);

    setLocSaving(false);
    if (!res.ok) {
      setLocError(res.error.message);
      toast.error(res.error.message);
      return;
    }

    toast.success(editingLoc ? "Locality updated." : "Locality created.");
    setLocDialogOpen(false);
    router.refresh();
  }

  async function handleDeleteLocality(id: string) {
    const res = await deleteLocalityAction({ id });
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Locality deleted.");
    router.refresh();
  }

  function openNewZone() {
    setEditingZone(null);
    setZonePincode("");
    setZoneLocalityId("");
    setZoneServiceable(true);
    setZoneCod(true);
    setZoneEtaMin("2");
    setZoneEtaMax("5");
    setZoneFeeRupees("");
    setZoneNotes("");
    setZoneError(null);
    setZoneDialogOpen(true);
  }

  function openEditZone(zone: AdminDeliveryZoneRow) {
    setEditingZone(zone);
    setZonePincode(zone.pincode);
    setZoneLocalityId(zone.localityId ?? "");
    setZoneServiceable(zone.isServiceable);
    setZoneCod(zone.codAvailable);
    setZoneEtaMin(String(zone.etaMinDays));
    setZoneEtaMax(String(zone.etaMaxDays));
    setZoneFeeRupees(
      zone.shippingFeePaise !== null
        ? String(paiseToRupees(zone.shippingFeePaise))
        : "",
    );
    setZoneNotes(zone.notes ?? "");
    setZoneError(null);
    setZoneDialogOpen(true);
  }

  async function handleSaveZone(e: React.FormEvent) {
    e.preventDefault();
    setZoneSaving(true);
    setZoneError(null);

    const etaMinDays = Number.parseInt(zoneEtaMin, 10);
    const etaMaxDays = Number.parseInt(zoneEtaMax, 10);
    const shippingFeePaise =
      zoneFeeRupees.trim() === ""
        ? null
        : rupeesToPaise(Number.parseFloat(zoneFeeRupees));

    const res = await saveDeliveryZoneAction({
      ...(editingZone ? { id: editingZone.id } : {}),
      pincode: zonePincode.trim(),
      localityId: zoneLocalityId || null,
      isServiceable: zoneServiceable,
      codAvailable: zoneCod,
      etaMinDays: Number.isFinite(etaMinDays) ? etaMinDays : 2,
      etaMaxDays: Number.isFinite(etaMaxDays) ? etaMaxDays : 5,
      shippingFeePaise,
      notes: zoneNotes || null,
    });

    setZoneSaving(false);
    if (!res.ok) {
      setZoneError(res.error.message);
      toast.error(res.error.message);
      return;
    }

    toast.success(editingZone ? "Delivery zone updated." : "Delivery zone saved.");
    setZoneDialogOpen(false);
    router.refresh();
  }

  async function handleDeleteZone(id: string) {
    const res = await deleteDeliveryZoneAction({ id });
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Delivery zone removed.");
    router.refresh();
  }

  async function handleCsvFile(file: File | null) {
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    setCsvBusy(true);
    setCsvResult(null);

    const res = await bulkImportZonesAction({ csv: csvText });
    setCsvBusy(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }

    setCsvResult(res.data);
    if (res.data.errors.length === 0) {
      toast.success(`Imported ${res.data.importedCount} delivery zone(s).`);
    } else {
      toast.warning(
        `Imported ${res.data.importedCount} row(s), ${res.data.errors.length} row(s) had errors.`,
      );
    }
    router.refresh();
  }

  return (
    <Tabs defaultValue="localities" className="space-y-6">
      <TabsList>
        <TabsTrigger value="localities">
          Localities ({localities.length})
        </TabsTrigger>
        <TabsTrigger value="zones">Delivery Zones ({zones.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="localities" className="space-y-4">
        <FormSection
          title="District & Block Hierarchy"
          description="Manage verified Ramgarh blocks, towns, villages, and localities."
          actions={
            <Button type="button" onClick={() => openNewLocality()}>
              <Plus className="size-4" aria-hidden="true" />
              <span>Add Locality</span>
            </Button>
          }
        >
          {treeRows.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="No localities configured"
              description="Add the root Ramgarh district and verified blocks or towns."
              actionLabel="Add Locality"
              onAction={() => openNewLocality()}
            />
          ) : (
            <div className="overflow-x-auto rounded-[var(--radius-sm)] border border-beige-300">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-beige-300 bg-beige-200/70 text-xs font-semibold text-ink-700 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Name & Hierarchy</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">PIN Codes</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Usage</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige-300 bg-cream-50">
                  {treeRows.map(({ node, depth }) => (
                    <tr key={node.id}>
                      <td className="px-4 py-3">
                        <div
                          className="flex items-center gap-2"
                          style={{ paddingLeft: `${depth * 20}px` }}
                        >
                          {depth > 0 ? (
                            <span className="text-ink-400" aria-hidden="true">
                              └─
                            </span>
                          ) : null}
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-ink-900">
                                {node.name}
                              </span>
                              {node.isDemo ? (
                                <Badge variant="demo">Demo</Badge>
                              ) : null}
                            </div>
                            <p className="text-xs text-ink-500">
                              /{node.slug} · {node.district}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 capitalize">{node.type}</td>
                      <td className="px-4 py-3 text-xs tabular-nums">
                        {node.pincodes.length > 0
                          ? node.pincodes.join(", ")
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={node.isActive ? "active" : "inactive"}
                        />
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-ink-600 tabular-nums">
                        {node.sellerCount} sellers · {node.productCount} products
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openNewLocality(node.id)}
                            aria-label={`Add child under ${node.name}`}
                          >
                            <Plus className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEditLocality(node)}
                            aria-label={`Edit ${node.name}`}
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Button>
                          <ConfirmDialog
                            destructive
                            title={`Delete ${node.name}?`}
                            description="Deleting this locality clears locality references on linked sellers and products. Child localities must be moved or deleted first."
                            confirmLabel="Delete"
                            onConfirm={() => handleDeleteLocality(node.id)}
                            trigger={
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Delete ${node.name}`}
                              >
                                <Trash2
                                  className="size-4 text-danger-600"
                                  aria-hidden="true"
                                />
                              </Button>
                            }
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </FormSection>
      </TabsContent>

      <TabsContent value="zones" className="space-y-6">
        <FormSection
          title="PIN Code Serviceability Rules"
          description="Configure serviceable PIN codes, Cash on Delivery availability, ETA windows, and per-PIN shipping fee overrides."
          actions={
            <Button type="button" onClick={openNewZone}>
              <Plus className="size-4" aria-hidden="true" />
              <span>Add PIN Zone</span>
            </Button>
          }
        >
          <div className="max-w-sm">
            <Field id="zone-search" label="Filter Zones">
              <Input
                value={zoneSearch}
                onChange={(e) => setZoneSearch(e.target.value)}
                placeholder="Search by PIN code or locality..."
              />
            </Field>
          </div>

          {filteredZones.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="No delivery zones configured"
              description="Add individual PIN codes or bulk import a CSV below."
              actionLabel="Add PIN Zone"
              onAction={openNewZone}
            />
          ) : (
            <div className="overflow-x-auto rounded-[var(--radius-sm)] border border-beige-300">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-beige-300 bg-beige-200/70 text-xs font-semibold text-ink-700 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">PIN Code</th>
                    <th className="px-4 py-2.5">Locality</th>
                    <th className="px-4 py-2.5">Serviceable</th>
                    <th className="px-4 py-2.5">COD</th>
                    <th className="px-4 py-2.5">ETA Window</th>
                    <th className="px-4 py-2.5 text-right">Fee Override</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige-300 bg-cream-50">
                  {filteredZones.map((zone) => (
                    <tr key={zone.id}>
                      <td className="px-4 py-2.5 font-semibold tabular-nums">
                        {zone.pincode}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-ink-700">
                        {zone.localityName ?? "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          variant={zone.isServiceable ? "success" : "danger"}
                        >
                          {zone.isServiceable ? "Yes" : "No"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          variant={zone.codAvailable ? "success" : "secondary"}
                        >
                          {zone.codAvailable ? "COD Allowed" : "Prepaid Only"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-xs tabular-nums">
                        {zone.etaMinDays}–{zone.etaMaxDays} days
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs tabular-nums">
                        {zone.shippingFeePaise !== null
                          ? formatINR(zone.shippingFeePaise)
                          : "Store default"}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEditZone(zone)}
                            aria-label={`Edit PIN ${zone.pincode}`}
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Button>
                          <ConfirmDialog
                            destructive
                            title={`Delete PIN ${zone.pincode}?`}
                            description="Removing this PIN zone deletes its serviceability and COD rules."
                            confirmLabel="Delete"
                            onConfirm={() => handleDeleteZone(zone.id)}
                            trigger={
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Delete PIN ${zone.pincode}`}
                              >
                                <Trash2
                                  className="size-4 text-danger-600"
                                  aria-hidden="true"
                                />
                              </Button>
                            }
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </FormSection>

        <FormSection
          title="Bulk CSV Import"
          description="Upsert delivery zones from CSV. Header must be: pincode,isServiceable,codAvailable,etaMinDays,etaMaxDays,shippingFeePaise"
        >
          <form onSubmit={handleCsvImport} className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-sm font-medium text-ink-900 hover:bg-beige-200">
                <Upload className="size-4" aria-hidden="true" />
                <span>Load .csv file</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={(e) =>
                    void handleCsvFile(e.target.files?.[0] ?? null)
                  }
                />
              </label>
              <span className="text-xs text-ink-600">
                Leave <code>shippingFeePaise</code> blank to use the default flat
                shipping fee.
              </span>
            </div>

            <Field id="zones-csv-input" label="CSV Rows">
              <Textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={
                  "pincode,isServiceable,codAvailable,etaMinDays,etaMaxDays,shippingFeePaise\n829122,true,true,2,4,4900"
                }
                className="font-mono text-xs"
              />
            </Field>

            <Button type="submit" loading={csvBusy}>
              Import & Upsert Zones
            </Button>

            {csvResult ? (
              <div className="space-y-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-4 text-xs">
                <p className="font-semibold text-ink-900 tabular-nums">
                  Processed {csvResult.totalRows} row(s):{" "}
                  {csvResult.createdCount} created, {csvResult.updatedCount}{" "}
                  updated, {csvResult.errors.length} error(s).
                </p>
                {csvResult.errors.length > 0 ? (
                  <ul className="space-y-1 text-danger-600">
                    {csvResult.errors.map((err, idx) => (
                      <li key={idx}>
                        Row {err.row}
                        {err.pincode ? ` (PIN ${err.pincode})` : ""}:{" "}
                        {err.message}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </form>
        </FormSection>
      </TabsContent>

      {/* Locality Modal */}
      <Dialog open={locDialogOpen} onOpenChange={setLocDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingLoc ? `Edit ${editingLoc.name}` : "Add Locality"}
            </DialogTitle>
            <DialogDescription>
              Keep district/block/town data grounded in verified geography.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveLocality} className="space-y-4">
            {locError ? (
              <p className="rounded-[var(--radius-sm)] bg-danger-100 px-3 py-2 text-xs font-medium text-danger-600">
                {locError}
              </p>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="loc-name" label="Name" required>
                <Input
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  required
                />
              </Field>
              <Field
                id="loc-slug"
                label="Slug"
                required={Boolean(editingLoc)}
                hint={editingLoc ? undefined : "Auto-generated if blank"}
              >
                <Input
                  value={locSlug}
                  onChange={(e) => setLocSlug(e.target.value)}
                  required={Boolean(editingLoc)}
                />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="loc-type" label="Type" required>
                <select
                  className={SELECT_CLASS}
                  value={locType}
                  onChange={(e) =>
                    setLocType(
                      e.target.value as
                        | "block"
                        | "town"
                        | "village"
                        | "locality",
                    )
                  }
                >
                  <option value="block">Block</option>
                  <option value="town">Town</option>
                  <option value="village">Village</option>
                  <option value="locality">Locality</option>
                </select>
              </Field>
              <Field id="loc-parent" label="Parent Locality">
                <select
                  className={SELECT_CLASS}
                  value={locParentId}
                  onChange={(e) => setLocParentId(e.target.value)}
                >
                  <option value="">Root (No parent)</option>
                  {localities
                    .filter((l) => l.id !== editingLoc?.id)
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} ({l.type})
                      </option>
                    ))}
                </select>
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="loc-district" label="District" required>
                <Input
                  value={locDistrict}
                  onChange={(e) => setLocDistrict(e.target.value)}
                  required
                />
              </Field>
              <Field id="loc-sort" label="Sort Order">
                <Input
                  type="number"
                  min={0}
                  value={locSortOrder}
                  onChange={(e) => setLocSortOrder(e.target.value)}
                />
              </Field>
            </div>

            <Field
              id="loc-pincodes"
              label="Associated PIN Codes"
              hint="Comma-separated 6-digit PIN codes."
            >
              <Input
                value={locPincodesText}
                onChange={(e) => setLocPincodesText(e.target.value)}
                placeholder="e.g. 829122, 829117"
              />
            </Field>

            <Field id="loc-description" label="Description">
              <Textarea
                rows={3}
                value={locDescription}
                onChange={(e) => setLocDescription(e.target.value)}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-6">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Switch checked={locIsActive} onCheckedChange={setLocIsActive} />
                <span>Active</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Switch checked={locIsDemo} onCheckedChange={setLocIsDemo} />
                <span>Demo record</span>
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setLocDialogOpen(false)}
                disabled={locSaving}
              >
                Cancel
              </Button>
              <Button type="submit" loading={locSaving}>
                Save Locality
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delivery Zone Modal */}
      <Dialog open={zoneDialogOpen} onOpenChange={setZoneDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingZone
                ? `Edit PIN ${editingZone.pincode}`
                : "Add Delivery Zone"}
            </DialogTitle>
            <DialogDescription>
              Controls checkout PIN validation and storefront PIN checker results.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveZone} className="space-y-4">
            {zoneError ? (
              <p className="rounded-[var(--radius-sm)] bg-danger-100 px-3 py-2 text-xs font-medium text-danger-600">
                {zoneError}
              </p>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="zone-pincode" label="6-Digit PIN Code" required>
                <Input
                  value={zonePincode}
                  onChange={(e) => setZonePincode(e.target.value)}
                  maxLength={6}
                  required
                />
              </Field>
              <Field id="zone-locality" label="Linked Locality">
                <select
                  className={SELECT_CLASS}
                  value={zoneLocalityId}
                  onChange={(e) => setZoneLocalityId(e.target.value)}
                >
                  <option value="">None</option>
                  {localities.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Field id="zone-eta-min" label="Min ETA (days)" required>
                <Input
                  type="number"
                  min={0}
                  value={zoneEtaMin}
                  onChange={(e) => setZoneEtaMin(e.target.value)}
                  required
                />
              </Field>
              <Field id="zone-eta-max" label="Max ETA (days)" required>
                <Input
                  type="number"
                  min={0}
                  value={zoneEtaMax}
                  onChange={(e) => setZoneEtaMax(e.target.value)}
                  required
                />
              </Field>
              <Field
                id="zone-fee-inr"
                label="Fee Override (INR)"
                hint="Blank = store default"
              >
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={zoneFeeRupees}
                  onChange={(e) => setZoneFeeRupees(e.target.value)}
                  placeholder="Default"
                />
              </Field>
            </div>

            <Field id="zone-notes" label="Notes">
              <Input
                value={zoneNotes}
                onChange={(e) => setZoneNotes(e.target.value)}
                placeholder="Optional note shown in PIN checker"
              />
            </Field>

            <div className="flex flex-wrap items-center gap-6">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Switch
                  checked={zoneServiceable}
                  onCheckedChange={setZoneServiceable}
                />
                <span>Serviceable</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Switch checked={zoneCod} onCheckedChange={setZoneCod} />
                <span>COD Available</span>
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setZoneDialogOpen(false)}
                disabled={zoneSaving}
              >
                Cancel
              </Button>
              <Button type="submit" loading={zoneSaving}>
                Save Zone
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
}
