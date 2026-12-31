import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useToast } from "../context/ToastContext";
import { adminApi } from "../lib/api";
import { money, variantLabel } from "../lib/format";
import type { Dashboard } from "../lib/types";
import { useAsync } from "../lib/useAsync";
import { OrderLink } from "./AdminOrders";
import { ErrorBox, Loading } from "./Feedback";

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

const PER_PAGE = 5;

/** Previous / next arrows under a list. Hidden when everything fits on one page. */
function Pager({ page, total, busy, onPage }: { page: number; total: number; busy?: boolean; onPage: (page: number) => void }) {
  const pages = Math.ceil(total / PER_PAGE);
  if (pages < 2) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <button type="button" disabled={busy || page === 0} onClick={() => onPage(page - 1)} aria-label="Previous page">
        <Glyph>
          <path d="m15 6-6 6 6 6" />
        </Glyph>
      </button>
      <span>
        Page {page + 1} of {pages}
      </span>
      <button type="button" disabled={busy || page >= pages - 1} onClick={() => onPage(page + 1)} aria-label="Next page">
        <Glyph>
          <path d="m9 6 6 6-6 6" />
        </Glyph>
      </button>
    </nav>
  );
}

function LowStock({ items, count }: { items: Dashboard["low_stock"]; count: number }) {
  const [page, setPage] = useState(0);

  if (items.length === 0) return <p className="dash-empty">Everything is well stocked.</p>;
  return (
    <>
      <ul>
        {items.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((v) => (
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
      <Pager page={page} total={items.length} onPage={setPage} />
      {/* The server only sends the lowest few. */}
      {count > items.length && <p className="muted small">Showing the {items.length} lowest of {count}.</p>}
    </>
  );
}

/** The first page comes with the dashboard; older ones are fetched when asked for. */
function RecentOrders({ first, total }: { first: Dashboard["recent_orders"]; total: number }) {
  const toast = useToast();
  const [page, setPage] = useState(0);
  const [orders, setOrders] = useState(first);
  const [busy, setBusy] = useState(false);

  async function go(next: number) {
    setBusy(true);
    try {
      setOrders(next === 0 ? first : (await adminApi.orders(next * PER_PAGE, "", PER_PAGE)).items);
      setPage(next);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not load orders", "error");
    } finally {
      setBusy(false);
    }
  }

  if (first.length === 0) return <p className="dash-empty">No orders yet.</p>;
  return (
    <>
      <ul>
        {orders.map((o) => (
          <li key={o.id}>
            <OrderLink order={o} />
          </li>
        ))}
      </ul>
      <Pager page={page} total={total} busy={busy} onPage={go} />
    </>
  );
}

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
        <LowStock items={data.low_stock} count={data.low_stock_count} />
      </Card>

      <Card title="Recent orders">
        <RecentOrders first={data.recent_orders} total={data.orders} />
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
