import { useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../lib/api";
import { formatDate, money } from "../lib/format";
import type { AdminOrderSummary, OrderStatus, Paginated } from "../lib/types";
import { useAsync } from "../lib/useAsync";
import { Empty, ErrorBox, Loading } from "./Feedback";
import { StatusBadge } from "./StatusBadge";

const FILTERS: [label: string, status: OrderStatus | ""][] = [
  ["All", ""],
  ["Pending", "pending"],
  ["Paid", "paid"],
  ["Processing", "processing"],
  ["Shipped", "shipped"],
  ["Delivered", "delivered"],
  ["Completed", "completed"],
  ["Cancelled", "cancelled"],
  ["Refunded", "refunded"],
];

/** One order in a list; opens the screen where it can be confirmed and shipped. */
export function OrderLink({ order }: { order: AdminOrderSummary }) {
  const name = order.users?.first_name ?? "Customer";
  return (
    <Link to={`/admin/order/${order.id}`} className="dash-row">
      <span className="dash-avatar" aria-hidden="true">
        {[...name][0]?.toUpperCase()}
      </span>
      <div className="dash-main">
        <b>{name}</b>
        <span>
          #{order.id} · {formatDate(order.created_at)}
        </span>
      </div>
      <div className="dash-side">
        <b>{money(order.total_amount)}</b>
        <StatusBadge status={order.status} />
      </div>
    </Link>
  );
}

export function AdminOrders() {
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [extra, setExtra] = useState<AdminOrderSummary[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const first = useAsync<Paginated<AdminOrderSummary>>(async () => {
    setExtra([]);
    return adminApi.orders(0, status);
  }, [status]);

  const items = [...(first.data?.items ?? []), ...extra];

  async function more() {
    setLoadingMore(true);
    try {
      const page = await adminApi.orders(items.length, status);
      setExtra((prev) => [...prev, ...page.items]);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="dash">
      <div className="chips">
        {FILTERS.map(([label, value]) => (
          <button key={label} className={status === value ? "active" : ""} aria-pressed={status === value} onClick={() => setStatus(value)}>
            {label}
          </button>
        ))}
      </div>

      {first.loading ? (
        <Loading rows={3} />
      ) : first.error || !first.data ? (
        <ErrorBox message={first.error ?? "Could not load"} onRetry={first.reload} />
      ) : items.length === 0 ? (
        <Empty icon="📦" title="No orders" text="Orders from customers show up here." />
      ) : (
        <>
          <section className="dash-card list-card">
            <ul>
              {items.map((o) => (
                <li key={o.id}>
                  <OrderLink order={o} />
                </li>
              ))}
            </ul>
          </section>
          {items.length < first.data.total && (
            <div className="more">
              <button className="btn btn-secondary" onClick={more} disabled={loadingMore}>
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
