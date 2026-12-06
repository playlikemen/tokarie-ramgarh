import { Badge, type BadgeProps } from "@/components/ui/badge";

type StatusTone = NonNullable<BadgeProps["variant"]>;

const STATUS_MAP: Record<string, { label: string; variant: StatusTone }> = {
  // Order statuses
  placed: { label: "Order Placed", variant: "info" },
  confirmed: { label: "Order Confirmed", variant: "info" },
  processing: { label: "Processing", variant: "info" },
  packed: { label: "Packed", variant: "secondary" },
  shipped: { label: "Shipped", variant: "accent" },
  out_for_delivery: { label: "Out for Delivery", variant: "accent" },
  delivered: { label: "Delivered", variant: "success" },
  cancellation_requested: { label: "Cancellation Requested", variant: "warning" },
  cancelled: { label: "Cancelled", variant: "danger" },
  return_requested: { label: "Return Requested", variant: "warning" },
  returned: { label: "Returned", variant: "secondary" },
  refund_initiated: { label: "Refund Initiated", variant: "warning" },
  refunded: { label: "Refunded", variant: "success" },

  // Payment statuses
  unpaid: { label: "Unpaid", variant: "secondary" },
  pending: { label: "Pending", variant: "warning" },
  authorized: { label: "Authorized", variant: "info" },
  captured: { label: "Captured", variant: "success" },
  paid: { label: "Paid", variant: "success" },
  failed: { label: "Failed", variant: "danger" },
  partially_refunded: { label: "Partially Refunded", variant: "warning" },
  initiated: { label: "Initiated", variant: "warning" },
  processed: { label: "Processed", variant: "success" },

  // Product / seller / review / submission / user
  active: { label: "Active", variant: "success" },
  draft: { label: "Draft", variant: "secondary" },
  archived: { label: "Archived", variant: "outline" },
  inactive: { label: "Inactive", variant: "outline" },
  suspended: { label: "Suspended", variant: "danger" },
  verified: { label: "Verified Seller", variant: "verified" },
  unverified: { label: "Unverified", variant: "secondary" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" },
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const mapped = STATUS_MAP[status] ?? {
    label: status.replace(/_/g, " "),
    variant: "secondary" as StatusTone,
  };
  return (
    <Badge variant={mapped.variant} className={className}>
      {mapped.label}
    </Badge>
  );
}
