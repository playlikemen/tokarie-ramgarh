import {
  AlertCircle,
  Check,
  Clock,
  CreditCard,
  PackageCheck,
  RotateCcw,
  Truck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface TimelineHistoryEntry {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  note: string | null;
  actorType: "customer" | "staff" | "system" | "gateway";
  createdAt: Date | string;
}

interface OrderTimelineProps {
  currentStatus: string;
  history: TimelineHistoryEntry[];
}

const HAPPY_PATH = [
  {
    key: "placed",
    label: "Order Placed",
    description: "Order received by Ramgarh की Tokrie.",
  },
  {
    key: "confirmed",
    label: "Order Confirmed",
    description: "Verified and confirmed for preparation.",
  },
  {
    key: "processing",
    label: "Processing",
    description: "Items being sourced and checked.",
  },
  {
    key: "packed",
    label: "Packed",
    description: "Packed securely for dispatch.",
  },
  {
    key: "shipped",
    label: "Shipped",
    description: "Handed over to courier partner.",
  },
  {
    key: "out_for_delivery",
    label: "Out for Delivery",
    description: "On the way to your delivery address.",
  },
  {
    key: "delivered",
    label: "Delivered",
    description: "Delivered to recipient.",
  },
] as const;

const SIDE_BRANCH_LABELS: Record<
  string,
  { label: string; tone: "warning" | "danger" | "secondary" | "success" }
> = {
  cancellation_requested: { label: "Cancellation Requested", tone: "warning" },
  cancelled: { label: "Cancelled", tone: "danger" },
  return_requested: { label: "Return Requested", tone: "warning" },
  returned: { label: "Returned", tone: "secondary" },
  refund_initiated: { label: "Refund Initiated", tone: "warning" },
  refunded: { label: "Refunded", tone: "success" },
};

const ACTOR_LABELS: Record<TimelineHistoryEntry["actorType"], string> = {
  customer: "You",
  staff: "Store Team",
  system: "System",
  gateway: "Payment Gateway",
};

function formatTimelineDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function getSideBranchIcon(status: string) {
  switch (status) {
    case "cancelled":
      return XCircle;
    case "return_requested":
    case "returned":
      return RotateCcw;
    case "refund_initiated":
    case "refunded":
      return CreditCard;
    default:
      return AlertCircle;
  }
}

export function OrderTimeline({ currentStatus, history }: OrderTimelineProps) {
  const happyEntryByStatus = new Map<string, TimelineHistoryEntry>();
  for (const entry of history) {
    if (HAPPY_PATH.some((step) => step.key === entry.toStatus)) {
      happyEntryByStatus.set(entry.toStatus, entry);
    }
  }

  const currentHappyIdx = HAPPY_PATH.findIndex(
    (step) => step.key === currentStatus,
  );
  const isSideBranchCurrent = currentHappyIdx === -1;

  const sideBranchEntries = history.filter(
    (entry) => entry.toStatus in SIDE_BRANCH_LABELS,
  );

  return (
    <div className="space-y-6">
      <ol className="relative space-y-0" aria-label="Order progress timeline">
        {HAPPY_PATH.map((step, index) => {
          const entry = happyEntryByStatus.get(step.key);
          const isCompleted = isSideBranchCurrent
            ? Boolean(entry)
            : index <= currentHappyIdx;
          const isCurrent = !isSideBranchCurrent && index === currentHappyIdx;
          const isLast = index === HAPPY_PATH.length - 1;

          return (
            <li
              key={step.key}
              aria-current={isCurrent ? "step" : undefined}
              className="relative flex gap-4 pb-6 last:pb-0"
            >
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-8 bottom-0 left-4 w-0.5 -translate-x-1/2",
                    isCompleted &&
                      !isCurrent &&
                      (!isSideBranchCurrent ||
                        happyEntryByStatus.has(HAPPY_PATH[index + 1]!.key))
                      ? "bg-forest-700"
                      : "bg-beige-300",
                  )}
                />
              ) : null}

              <span
                className={cn(
                  "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                  isCompleted
                    ? "border-forest-700 bg-forest-700 text-cream-50"
                    : "border-beige-300 bg-cream-50 text-ink-500",
                )}
              >
                {isCompleted ? (
                  step.key === "shipped" || step.key === "out_for_delivery" ? (
                    <Truck className="size-4" aria-hidden="true" />
                  ) : step.key === "delivered" ? (
                    <PackageCheck className="size-4" aria-hidden="true" />
                  ) : (
                    <Check className="size-4" aria-hidden="true" />
                  )
                ) : (
                  <Clock className="size-3.5" aria-hidden="true" />
                )}
              </span>

              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p
                    className={cn(
                      "text-sm font-semibold",
                      isCompleted ? "text-ink-900" : "text-ink-500",
                    )}
                  >
                    {step.label}
                  </p>
                  {entry ? (
                    <time
                      dateTime={new Date(entry.createdAt).toISOString()}
                      className="text-xs text-ink-600 tabular-nums"
                    >
                      {formatTimelineDate(entry.createdAt)}
                    </time>
                  ) : (
                    <span className="text-xs text-ink-500">
                      {isSideBranchCurrent ? "Not reached" : "Pending"}
                    </span>
                  )}
                </div>

                {entry?.note ? (
                  <p className="mt-1 text-xs text-ink-700">{entry.note}</p>
                ) : (
                  <p className="mt-0.5 text-xs text-ink-500">
                    {step.description}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {sideBranchEntries.length > 0 ? (
        <div className="space-y-3 rounded-[var(--radius-md)] border border-beige-300 bg-beige-200/40 p-4">
          <p className="text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase">
            Cancellation, Return &amp; Refund Updates
          </p>
          <ol className="space-y-3">
            {sideBranchEntries.map((entry) => {
              const meta = SIDE_BRANCH_LABELS[entry.toStatus] ?? {
                label: entry.toStatus.replaceAll("_", " "),
                tone: "secondary" as const,
              };
              const Icon = getSideBranchIcon(entry.toStatus);
              const isCurrentSide = currentStatus === entry.toStatus;

              return (
                <li
                  key={entry.id}
                  aria-current={isCurrentSide ? "step" : undefined}
                  className="flex items-start gap-3 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 p-3"
                >
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-beige-200 text-ink-900">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.tone}>{meta.label}</Badge>
                        <span className="text-xs text-ink-500">
                          by {ACTOR_LABELS[entry.actorType]}
                        </span>
                      </div>
                      <time
                        dateTime={new Date(entry.createdAt).toISOString()}
                        className="text-xs text-ink-600 tabular-nums"
                      >
                        {formatTimelineDate(entry.createdAt)}
                      </time>
                    </div>
                    {entry.note ? (
                      <p className="text-xs text-ink-700">{entry.note}</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
