"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, ScrollText, Search } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/admin/data-table";
import { FormSection } from "@/components/admin/form-section";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { AdminAuditLogRow } from "@/server/services/admin-audit";

interface AuditLogsViewerProps {
  rows: AdminAuditLogRow[];
  total: number;
  page: number;
  pageSize: number;
  filters: {
    actorUserId: string;
    action: string;
    entityType: string;
    from: string;
    to: string;
  };
  filterOptions: {
    actors: Array<{ id: string; name: string }>;
    entityTypes: string[];
  };
}

const SELECT_CLASS =
  "min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-base text-ink-900 transition-colors outline-none focus-visible:border-forest-700 focus-visible:outline-2 focus-visible:outline-forest-700 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm";

function formatIst(val: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(new Date(val));
}

export function AuditLogsViewer({
  rows,
  total,
  page,
  pageSize,
  filters,
  filterOptions,
}: AuditLogsViewerProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [actorUserId, setActorUserId] = useState(filters.actorUserId);
  const [actionText, setActionText] = useState(filters.action);
  const [entityType, setEntityType] = useState(filters.entityType);
  const [fromDate, setFromDate] = useState(filters.from);
  const [toDate, setToDate] = useState(filters.to);
  const [inspecting, setInspecting] = useState<AdminAuditLogRow | null>(null);

  function buildHref(patch: {
    page?: number;
    pageSize?: number;
    actorUserId?: string;
    action?: string;
    entityType?: string;
    from?: string;
    to?: string;
  }) {
    const params = new URLSearchParams();
    const nextActor = patch.actorUserId ?? filters.actorUserId;
    const nextAction = patch.action ?? filters.action;
    const nextEntity = patch.entityType ?? filters.entityType;
    const nextFrom = patch.from ?? filters.from;
    const nextTo = patch.to ?? filters.to;
    const nextPage = patch.page ?? page;
    const nextPageSize = patch.pageSize ?? pageSize;

    if (nextActor && nextActor !== "all") params.set("actor", nextActor);
    if (nextAction) params.set("action", nextAction);
    if (nextEntity && nextEntity !== "all") params.set("entity", nextEntity);
    if (nextFrom) params.set("from", nextFrom);
    if (nextTo) params.set("to", nextTo);
    if (nextPage > 1) params.set("page", String(nextPage));
    if (nextPageSize !== 20) params.set("pageSize", String(nextPageSize));

    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  function handleFilterSubmit(e: React.FormEvent) {
    e.preventDefault();
    router.push(
      buildHref({
        actorUserId,
        action: actionText.trim(),
        entityType,
        from: fromDate,
        to: toDate,
        page: 1,
      }),
    );
  }

  const columns: DataTableColumn<AdminAuditLogRow>[] = [
    {
      key: "createdAt",
      label: "Timestamp (IST)",
      render: (row) => (
        <span className="text-xs whitespace-nowrap text-ink-700 tabular-nums">
          {formatIst(row.createdAt)}
        </span>
      ),
    },
    {
      key: "actor",
      label: "Actor",
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-ink-900">
            {row.actorName ?? "System / Automated"}
          </p>
          {row.actorEmail ? (
            <p className="text-ink-500">{row.actorEmail}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "action",
      label: "Action",
      render: (row) => (
        <Badge variant="secondary" className="font-mono">
          {row.action}
        </Badge>
      ),
    },
    {
      key: "entity",
      label: "Entity",
      render: (row) => (
        <div className="text-xs">
          <span className="font-medium text-ink-900">{row.entityType}</span>
          <p className="max-w-44 truncate font-mono text-[11px] text-ink-500">
            {row.entityId}
          </p>
        </div>
      ),
    },
    {
      key: "diff",
      label: "Changes",
      align: "right",
      render: (row) => (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setInspecting(row)}
        >
          <Eye className="size-3.5" aria-hidden="true" />
          <span>Diff</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <FormSection
        title="Filter Audit Trail"
        description="Redacted audit records written transactionally with critical admin mutations."
      >
        <form
          onSubmit={handleFilterSubmit}
          className="grid gap-3 md:grid-cols-12"
        >
          <div className="md:col-span-3">
            <Field id="audit-actor-filter" label="Actor">
              <select
                className={SELECT_CLASS}
                value={actorUserId}
                onChange={(e) => setActorUserId(e.target.value)}
              >
                <option value="all">All actors</option>
                {filterOptions.actors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="md:col-span-3">
            <Field id="audit-entity-filter" label="Entity Type">
              <select
                className={SELECT_CLASS}
                value={entityType}
                onChange={(e) => setEntityType(e.target.value)}
              >
                <option value="all">All entities</option>
                {filterOptions.entityTypes.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field id="audit-action-filter" label="Action">
              <Input
                value={actionText}
                onChange={(e) => setActionText(e.target.value)}
                placeholder="e.g. seller.update"
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field id="audit-from-date" label="From (IST)">
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field id="audit-to-date" label="To (IST)">
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-12">
            <Button type="submit" size="sm">
              <Search className="size-3.5" aria-hidden="true" />
              <span>Apply Filters</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setActorUserId("all");
                setActionText("");
                setEntityType("all");
                setFromDate("");
                setToDate("");
                router.push(pathname);
              }}
            >
              Reset
            </Button>
          </div>
        </form>
      </FormSection>

      <DataTable
        rows={rows}
        columns={columns}
        total={total}
        page={page}
        pageSize={pageSize}
        buildHref={(patch) => buildHref(patch)}
        emptyState={
          <EmptyState
            icon={ScrollText}
            title="No audit events match"
            description="No audit entries were recorded for the selected filters."
            actionLabel="Clear Filters"
            actionHref="/admin/audit-logs"
          />
        }
      />

      <Dialog
        open={inspecting !== null}
        onOpenChange={(open) => {
          if (!open) setInspecting(null);
        }}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              Audit Entry: {inspecting?.action ?? ""}
            </DialogTitle>
            <DialogDescription>
              {inspecting
                ? `${inspecting.entityType} (${inspecting.entityId}) · ${formatIst(inspecting.createdAt)}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-ink-700 uppercase">
                Before
              </p>
              <pre className="max-h-96 overflow-auto rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3 font-mono text-xs text-ink-900">
                {inspecting?.before
                  ? JSON.stringify(inspecting.before, null, 2)
                  : "null"}
              </pre>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-ink-700 uppercase">
                After
              </p>
              <pre className="max-h-96 overflow-auto rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3 font-mono text-xs text-ink-900">
                {inspecting?.after
                  ? JSON.stringify(inspecting.after, null, 2)
                  : "null"}
              </pre>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
