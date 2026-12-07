"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  CheckCheck,
  Download,
  Inbox,
  Mail,
  Search,
  UserCheck,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  markAllInquiriesReadAction,
  markInquiryReadAction,
  toggleSubscriberStatusAction,
} from "@/server/actions/admin/inbox";
import type { AdminInboxOverview } from "@/server/services/admin-inbox";

function formatIstDateTime(value: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

function escapeCsvCell(raw: string): string {
  const safe = raw.replace(/"/g, '""');
  return `"${safe}"`;
}

export function InboxManager({ overview }: { overview: AdminInboxOverview }) {
  const router = useRouter();
  const [inquiryQuery, setInquiryQuery] = useState("");
  const [inquiryFilter, setInquiryFilter] = useState<"all" | "unread">("all");
  const [subQuery, setSubQuery] = useState("");
  const [subFilter, setSubFilter] = useState<"all" | "active" | "unsubscribed">(
    "all",
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const filteredInquiries = useMemo(() => {
    const q = inquiryQuery.trim().toLowerCase();
    return overview.inquiries.filter((row) => {
      if (inquiryFilter === "unread" && row.readAt) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.body.toLowerCase().includes(q)
      );
    });
  }, [overview.inquiries, inquiryFilter, inquiryQuery]);

  const filteredSubscribers = useMemo(() => {
    const q = subQuery.trim().toLowerCase();
    return overview.subscribers.filter((sub) => {
      if (subFilter === "active" && sub.unsubscribedAt) return false;
      if (subFilter === "unsubscribed" && !sub.unsubscribedAt) return false;
      if (!q) return true;
      return sub.email.toLowerCase().includes(q);
    });
  }, [overview.subscribers, subFilter, subQuery]);

  async function handleMarkRead(id: string) {
    setBusyId(id);
    try {
      const res = await markInquiryReadAction({ id });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success("Marked as read");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkAllRead() {
    setMarkingAll(true);
    try {
      const res = await markAllInquiriesReadAction({});
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success(
        res.data.updatedCount > 0
          ? `Marked ${res.data.updatedCount} item(s) as read`
          : "All items were already read",
      );
      router.refresh();
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleToggleSubscriber(id: string, subscribed: boolean) {
    setBusyId(id);
    try {
      const res = await toggleSubscriberStatusAction({ id, subscribed });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success(
        subscribed ? "Subscriber reactivated" : "Subscriber unsubscribed",
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  function handleExportSubscribersCsv() {
    const rows = [
      ["Email", "Status", "Subscribed At (IST)", "Unsubscribed At (IST)"],
      ...filteredSubscribers.map((s) => [
        s.email,
        s.unsubscribedAt ? "unsubscribed" : "active",
        formatIstDateTime(s.createdAt),
        s.unsubscribedAt ? formatIstDateTime(s.unsubscribedAt) : "",
      ]),
    ];
    const csv = rows.map((r) => r.map(escapeCsvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tokrie-newsletter-${subFilter}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Tabs defaultValue="inquiries" className="space-y-4">
      <TabsList className="h-auto flex-wrap justify-start gap-1">
        <TabsTrigger value="inquiries" className="gap-2">
          <Inbox className="size-4" aria-hidden="true" />
          <span>Inquiries & Alerts</span>
          {overview.unreadInquiriesCount > 0 ? (
            <Badge variant="warning">{overview.unreadInquiriesCount}</Badge>
          ) : null}
        </TabsTrigger>
        <TabsTrigger value="subscribers" className="gap-2">
          <Mail className="size-4" aria-hidden="true" />
          <span>Newsletter Subscribers</span>
          <Badge variant="secondary">{overview.activeSubscribersCount}</Badge>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="inquiries" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-64 sm:w-80">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-500"
                aria-hidden="true"
              />
              <Input
                value={inquiryQuery}
                onChange={(e) => setInquiryQuery(e.target.value)}
                placeholder="Search contact messages..."
                aria-label="Search inquiries"
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant={inquiryFilter === "all" ? "primary" : "outline"}
                onClick={() => setInquiryFilter("all")}
              >
                All ({overview.inquiries.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={inquiryFilter === "unread" ? "primary" : "outline"}
                onClick={() => setInquiryFilter("unread")}
              >
                Unread ({overview.unreadInquiriesCount})
              </Button>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={markingAll || overview.unreadInquiriesCount === 0}
            onClick={() => void handleMarkAllRead()}
          >
            <CheckCheck className="size-4" aria-hidden="true" />
            <span>{markingAll ? "Updating..." : "Mark all read"}</span>
          </Button>
        </div>

        {filteredInquiries.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No messages match"
            description="Customer Contact Us messages and staff alerts appear here once received."
          />
        ) : (
          <div className="space-y-3">
            {filteredInquiries.map((item) => {
              const unread = !item.readAt;
              return (
                <article
                  key={item.id}
                  className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 shadow-[var(--shadow-card)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-ink-900">
                          {item.title}
                        </h3>
                        <Badge variant={unread ? "warning" : "outline"}>
                          {unread ? "Unread" : "Read"}
                        </Badge>
                      </div>
                      <p className="text-sm leading-relaxed text-ink-700">
                        {item.body}
                      </p>
                      <p className="text-xs text-ink-500">
                        Received {formatIstDateTime(item.createdAt)} IST
                      </p>
                    </div>

                    {unread ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === item.id}
                        onClick={() => void handleMarkRead(item.id)}
                      >
                        Mark read
                      </Button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </TabsContent>

      <TabsContent value="subscribers" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-64 sm:w-80">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-500"
                aria-hidden="true"
              />
              <Input
                value={subQuery}
                onChange={(e) => setSubQuery(e.target.value)}
                placeholder="Filter by email..."
                aria-label="Filter subscribers"
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant={subFilter === "all" ? "primary" : "outline"}
                onClick={() => setSubFilter("all")}
              >
                All ({overview.subscribers.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={subFilter === "active" ? "primary" : "outline"}
                onClick={() => setSubFilter("active")}
              >
                Active ({overview.activeSubscribersCount})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={subFilter === "unsubscribed" ? "primary" : "outline"}
                onClick={() => setSubFilter("unsubscribed")}
              >
                Unsubscribed ({overview.unsubscribedCount})
              </Button>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={filteredSubscribers.length === 0}
            onClick={handleExportSubscribersCsv}
          >
            <Download className="size-4" aria-hidden="true" />
            <span>Export CSV</span>
          </Button>
        </div>

        {filteredSubscribers.length === 0 ? (
          <EmptyState
            icon={Mail}
            title="No subscribers found"
            description="Storefront footer newsletter signups will appear here automatically."
          />
        ) : (
          <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email Address</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Subscribed (IST)</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSubscribers.map((sub) => {
                  const isActive = !sub.unsubscribedAt;
                  return (
                    <TableRow key={sub.id}>
                      <TableCell className="font-medium text-ink-900">
                        {sub.email}
                      </TableCell>
                      <TableCell>
                        <Badge variant={isActive ? "success" : "outline"}>
                          {isActive ? "Subscribed" : "Unsubscribed"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-ink-600">
                        {formatIstDateTime(sub.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId === sub.id}
                          onClick={() =>
                            void handleToggleSubscriber(sub.id, !isActive)
                          }
                        >
                          {isActive ? (
                            <>
                              <UserX className="size-3.5" aria-hidden="true" />
                              <span>Unsubscribe</span>
                            </>
                          ) : (
                            <>
                              <UserCheck
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              <span>Reactivate</span>
                            </>
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
