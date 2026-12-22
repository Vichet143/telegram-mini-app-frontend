import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../lib/api";
import { formatDate, money, variantLabel } from "../lib/format";
import type { Dashboard } from "../lib/types";
import { useAsync } from "../lib/useAsync";
import { ErrorBox, Loading } from "./Feedback";
import { StatusBadge } from "./StatusBadge";

const Glyph = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const Stat = ({ label, value, tone, children }: { label: string; value: number; tone: string; children: ReactNode }) => (
  <div className="stat">
    <span className={`stat-icon tone-${tone}`}>
      <Glyph>{children}</Glyph>
    </span>
    <strong>{value}</strong>
    <span className="muted small">{label}</span>
  </div>
);

const Card = ({ title, count, children }: { title: string; count?: number; children: ReactNode }) => (
  <section className="dash-card">
    <header>
      <h3>{title}</h3>
      {!!count && <span className="dash-count">{count}</span>}
    </header>
    {children}
  </section>
);

export function DashboardView({ data }: { data: Dashboard }) {
  return (
    <div className="dash">
      <div className="sales">
        <span>Total sales</span>
        <strong>{money(data.sales)}</strong>
        <div className="sales-foot">
          <span>Last 30 days</span>
          <b>{money(data.sales_30_days)}</b>
        </div>
      </div>

      <div className="stats">
        <Stat label="All orders" value={data.orders} tone="brown">
          <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
          <path d="M9 8h6M9 12h6" />
        </Stat>
        <Stat label="Awaiting payment" value={data.pending} tone="amber">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </Stat>
        <Stat label="To ship" value={data.to_ship} tone="green">
          <path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" />
          <circle cx="7" cy="18" r="1.8" />
          <circle cx="17" cy="18" r="1.8" />
        </Stat>
        <Stat label="Products" value={data.products} tone="brown">
          <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" />
          <path d="m4 7 8 4 8-4M12 11v10" />
        </Stat>
      </div>

      <Card title="Running out" count={data.low_stock_count}>
        {data.low_stock.length === 0 ? (
          <p className="dash-empty">Everything is well stocked.</p>
        ) : (
          <ul>
            {data.low_stock.map((v) => (
              <li key={v.id}>
                <Link to={`/admin/product/${v.products.id}`} className="dash-row">
                  <div className="dash-main">
                    <b>{v.products.name}</b>
                    <span>{variantLabel(v) || "Default"}</span>
                  </div>
                  <span className={`status ${v.stock_quantity === 0 ? "status-failed" : "status-pending"}`}>
                    {v.stock_quantity === 0 ? "Sold out" : `${v.stock_quantity} left`}
                  </span>
                  <span className="chev" aria-hidden="true">›</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Recent orders">
        {data.recent_orders.length === 0 ? (
          <p className="dash-empty">No orders yet.</p>
        ) : (
          <ul>
            {data.recent_orders.map((o) => {
              const name = o.users?.first_name ?? "Customer";
              return (
                <li key={o.id} className="dash-row">
                  <span className="dash-avatar" aria-hidden="true">
                    {[...name][0]?.toUpperCase()}
                  </span>
                  <div className="dash-main">
                    <b>{name}</b>
                    <span>
                      #{o.id} · {formatDate(o.created_at)}
                    </span>
                  </div>
                  <div className="dash-side">
                    <b>{money(o.total_amount)}</b>
                    <StatusBadge status={o.status} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

export function AdminDashboard() {
  const { data, loading, error, reload } = useAsync<Dashboard>(() => adminApi.dashboard(), []);
  if (loading) return <Loading rows={4} />;
  if (error || !data) return <ErrorBox message={error ?? "Could not load"} onRetry={reload} />;
  return <DashboardView data={data} />;
}
