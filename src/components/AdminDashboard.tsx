import { Link } from "react-router-dom";
import { adminApi } from "../lib/api";
import { formatDate, money, variantLabel } from "../lib/format";
import type { Dashboard } from "../lib/types";
import { useAsync } from "../lib/useAsync";
import { ErrorBox, Loading } from "./Feedback";
import { StatusBadge } from "./StatusBadge";

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className="stat">
    <span className="muted small">{label}</span>
    <strong>{value}</strong>
  </div>
);

export function AdminDashboard() {
  const { data, loading, error, reload } = useAsync<Dashboard>(() => adminApi.dashboard(), []);
  if (loading) return <Loading rows={4} />;
  if (error || !data) return <ErrorBox message={error ?? "Could not load"} onRetry={reload} />;

  return (
    <>
      <div className="stats">
        <Stat label="Total sales" value={money(data.sales)} />
        <Stat label="Sales, last 30 days" value={money(data.sales_30_days)} />
        <Stat label="All orders" value={data.orders} />
        <Stat label="Waiting for payment" value={data.pending} />
        <Stat label="Paid, to ship" value={data.to_ship} />
        <Stat label="Products" value={data.products} />
      </div>

      <section className="panel">
        <h3>Running out ({data.low_stock_count})</h3>
        {data.low_stock.length === 0 ? (
          <p className="muted small">Everything is well stocked.</p>
        ) : (
          <ul className="dash-list">
            {data.low_stock.map((v) => (
              <li key={v.id}>
                <Link to={`/admin/product/${v.products.id}`} className="dash-row">
                  <div>
                    <div className="row-title">{v.products.name}</div>
                    <div className="muted small">{variantLabel(v) || "Default"}</div>
                  </div>
                  <span className={`status ${v.stock_quantity === 0 ? "status-failed" : "status-pending"}`}>
                    {v.stock_quantity === 0 ? "Sold out" : `${v.stock_quantity} left`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h3>Recent orders</h3>
        {data.recent_orders.length === 0 ? (
          <p className="muted small">No orders yet.</p>
        ) : (
          <ul className="dash-list">
            {data.recent_orders.map((o) => (
              <li key={o.id} className="dash-row">
                <div>
                  <div className="row-title">
                    #{o.id} · {o.users?.first_name ?? "Customer"}
                  </div>
                  <div className="muted small">{formatDate(o.created_at)}</div>
                </div>
                <div className="order-right">
                  <strong>{money(o.total_amount)}</strong>
                  <StatusBadge status={o.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
