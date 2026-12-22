const LABELS: Record<string, string> = {
  pending: "Pending",
  paid: "Paid",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  completed: "Completed",
  failed: "Failed",
};

export function StatusBadge({ status, payment }: { status: string; payment?: boolean }) {
  // A "completed" payment means the money was confirmed, not that the order is over.
  const label = payment && status === "completed" ? "Confirmed" : (LABELS[status] ?? status);
  return <span className={`status status-${status}`}>{label}</span>;
}
