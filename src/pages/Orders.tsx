import { useState } from "react";
import { Link } from "react-router-dom";
import { Empty, ErrorBox, Loading, LoginNotice } from "../components/Feedback";
import { StatusBadge } from "../components/StatusBadge";
import { useCart } from "../context/CartContext";
import { api } from "../lib/api";
import { formatDate, money } from "../lib/format";
import type { Order } from "../lib/types";
import { useAsync } from "../lib/useAsync";

export function OrdersPage() {
  const { loggedIn } = useCart();
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const first = useAsync(
    async () => {
      if (!loggedIn) return null;
      const page = await api.orders(0);
      setOrders(page.items);
      setTotal(page.total);
      return page;
    },
    [loggedIn],
  );

  if (!loggedIn) {
    return (
      <>
        <h2 className="title">My orders</h2>
        <LoginNotice />
      </>
    );
  }
  if (first.loading) return <Loading rows={3} />;
  if (first.error) return <ErrorBox message={first.error} onRetry={first.reload} />;
  if (orders.length === 0) {
    return (
      <Empty icon="📦" title="No orders yet" text="Your orders will show up here.">
        <Link to="/" className="btn btn-primary">
          Start shopping
        </Link>
      </Empty>
    );
  }

  async function loadMore() {
    setLoadingMore(true);
    try {
      const page = await api.orders(orders.length);
      setOrders((prev) => [...prev, ...page.items]);
      setTotal(page.total);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <>
      <h2 className="title">My orders</h2>
      <ul className="list">
        {orders.map((o) => {
          const count = o.order_items?.reduce((n, i) => n + i.quantity, 0) ?? 0;
          return (
            <li key={o.id}>
              <Link to={`/orders/${o.id}`} className="order-card">
                <div>
                  <div className="row-title">Order #{o.id}</div>
                  <div className="muted small">
                    {formatDate(o.created_at)} · {count} {count === 1 ? "item" : "items"}
                  </div>
                </div>
                <div className="order-right">
                  <strong>{money(o.total_amount)}</strong>
                  <StatusBadge status={o.status} />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {orders.length < total && (
        <div className="more">
          <button className="btn btn-secondary" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </>
  );
}
