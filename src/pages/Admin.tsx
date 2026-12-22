import { useState } from "react";
import { Link } from "react-router-dom";
import { AdminHeader, AdminOnly } from "../components/AdminBits";
import { AdminBanners } from "../components/AdminBanners";
import { AdminDashboard } from "../components/AdminDashboard";
import { AdminOrders } from "../components/AdminOrders";
import { CategoryImage } from "../components/CategoryImage";
import { Empty, ErrorBox, Loading } from "../components/Feedback";
import { api } from "../lib/api";
import { money, primaryImage } from "../lib/format";
import type { Category, Paginated, Product } from "../lib/types";
import { useAsync } from "../lib/useAsync";

function ProductsTab() {
  const [extra, setExtra] = useState<Product[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const first = useAsync<Paginated<Product>>(async () => {
    setExtra([]);
    return api.products(0, undefined, true);
  }, []);

  if (first.loading) return <Loading rows={4} />;
  if (first.error || !first.data) return <ErrorBox message={first.error ?? "Could not load"} onRetry={first.reload} />;

  const items = [...first.data.items, ...extra];
  async function more() {
    setLoadingMore(true);
    try {
      const page = await api.products(items.length, undefined, true);
      setExtra((prev) => [...prev, ...page.items]);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <>
      <Link to="/admin/product/new" className="btn btn-primary add-new">
        + New product
      </Link>
      {items.length === 0 ? (
        <Empty icon="👗" title="No products yet" text="Add your first product." />
      ) : (
        <ul className="list">
          {items.map((p) => {
            const image = primaryImage(p.product_images);
            return (
              <li key={p.id}>
                <Link to={`/admin/product/${p.id}`} className="row">
                  <div className="row-img">
                    {image ? <img src={image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span>👕</span>}
                  </div>
                  <div className="row-main">
                    <div className="row-title">{p.name}</div>
                    <div className="row-price">{money(p.price)}</div>
                    <span className={`pill ${p.is_active ? "pill-ok" : "pill-off"}`}>{p.is_active ? "Active" : "Hidden"}</span>
                  </div>
                  <span className="chev" aria-hidden="true">›</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {items.length < first.data.total && (
        <div className="more">
          <button className="btn btn-secondary" onClick={more} disabled={loadingMore}>
            {loadingMore ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </>
  );
}

function CategoriesTab() {
  const { data, loading, error, reload } = useAsync<Category[]>(() => api.categories(), []);
  if (loading) return <Loading rows={3} />;
  if (error || !data) return <ErrorBox message={error ?? "Could not load"} onRetry={reload} />;
  return (
    <>
      <Link to="/admin/category/new" className="btn btn-primary add-new">
        + New category
      </Link>
      {data.length === 0 ? (
        <Empty icon="🗂️" title="No categories yet" text="Products need a category, so add one first." />
      ) : (
        <ul className="list">
          {data.map((c) => (
            <li key={c.id}>
              <Link to={`/admin/category/${c.id}`} className="row">
                <div className="row-img">
                  <CategoryImage url={c.image_url} fallback={<span>🗂️</span>} />
                </div>
                <div className="row-main">
                  <div className="row-title">{c.name}</div>
                  <div className="muted small clamp-2">{c.description}</div>
                </div>
                <span className="chev" aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const TABS = { dashboard: "Dashboard", orders: "Orders", products: "Products", categories: "Categories", banners: "Banners" } as const;
type Tab = keyof typeof TABS;
// Remembered so that coming back from an edit screen opens the same tab.
let lastTab: Tab = "dashboard";

export function AdminPage() {
  const [tab, setTab] = useState<Tab>(lastTab);
  return (
    <AdminOnly>
      <AdminHeader title="Manage shop" back={false} />
      <div className="seg seg-5" role="tablist">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "active" : ""} onClick={() => setTab((lastTab = t))}>
            {TABS[t]}
          </button>
        ))}
      </div>
      {tab === "dashboard" ? <AdminDashboard /> : tab === "orders" ? <AdminOrders /> : tab === "products" ? <ProductsTab /> : tab === "categories" ? <CategoriesTab /> : <AdminBanners />}
    </AdminOnly>
  );
}
