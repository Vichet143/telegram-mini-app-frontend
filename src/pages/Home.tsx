import { useEffect, useMemo, useState } from "react";
import { Empty, ErrorBox, Loading, LoginNotice } from "../components/Feedback";
import { ProductCard } from "../components/ProductCard";
import { useCart } from "../context/CartContext";
import { api } from "../lib/api";
import { STORE_NAME } from "../lib/config";
import { primaryImage } from "../lib/format";
import { tg } from "../lib/telegram";
import type { Category, Product } from "../lib/types";
import { useAsync } from "../lib/useAsync";

export function Home() {
  const { loggedIn } = useCart();
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  const categories = useAsync<Category[]>(() => api.categories(), []);

  const first = useAsync(
    async () => {
      const page = await api.products(0, categoryId);
      setItems(page.items);
      setTotal(page.total);
      return page;
    },
    [categoryId],
  );

  // Reset the search when the category changes.
  useEffect(() => {
    setSearch("");
  }, [categoryId]);

  async function loadMore() {
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await api.products(items.length, categoryId);
      setItems((prev) => [...prev, ...page.items]);
      setTotal(page.total);
    } catch (e) {
      setMoreError(e instanceof Error ? e.message : "Could not load more");
    } finally {
      setLoadingMore(false);
    }
  }

  // Search filters what is already loaded (the API has no search endpoint).
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? items.filter((p) => p.name.toLowerCase().includes(q)) : items;
  }, [items, search]);

  const firstName = tg()?.initDataUnsafe?.user?.first_name;
  const bannerImage = primaryImage(items[0]?.product_images);

  return (
    <>
      <header className="topbar">
        <div>
          <div className="topbar-label">{firstName ? `Hi, ${firstName}` : "Welcome to"}</div>
          <div className="topbar-name">{STORE_NAME}</div>
        </div>
        <div className="avatar" aria-hidden="true">
          {firstName ? firstName.charAt(0).toUpperCase() : "🛍"}
        </div>
      </header>

      {!loggedIn && <LoginNotice />}

      <div className="searchbar">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          placeholder="Search"
          value={search}
          maxLength={60}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search products"
        />
      </div>

      <section className="banner">
        <div className="banner-text">
          <h2>New Collection</h2>
          <p>Second-hand finds, one of a kind.</p>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}
          >
            Shop Now
          </button>
        </div>
        <div className="banner-art">
          {bannerImage ? (
            <img src={bannerImage} alt="" referrerPolicy="no-referrer" />
          ) : (
            <div className="art-emoji">👗</div>
          )}
        </div>
      </section>

      {categories.data && categories.data.length > 0 && (
        <>
          <div className="section-head">
            <h3>Category</h3>
          </div>
          <div className="cats" role="tablist" aria-label="Categories">
            <button className={`cat ${!categoryId ? "active" : ""}`} onClick={() => setCategoryId(undefined)}>
              <span className="cat-circle">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                  <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
                  <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
                  <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
                  <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
                </svg>
              </span>
              <span>All</span>
            </button>
            {categories.data.map((c) => (
              <button
                key={c.id}
                className={`cat ${categoryId === c.id ? "active" : ""}`}
                onClick={() => setCategoryId(c.id)}
              >
                <span className="cat-circle">
                  {c.image_url ? (
                    <img src={c.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
                  ) : (
                    c.name.charAt(0).toUpperCase()
                  )}
                </span>
                <span>{c.name}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="section-head" id="products">
        <h3>{search ? "Results" : "Latest"}</h3>
        {total > 0 && <span className="count">{total} items</span>}
      </div>

      {first.loading ? (
        <Loading rows={4} />
      ) : first.error ? (
        <ErrorBox message={first.error} onRetry={first.reload} />
      ) : visible.length === 0 ? (
        <Empty
          icon="🔍"
          title={search ? "No matches" : "Nothing here yet"}
          text={search ? "Try a different word, or load more products." : "New items are added regularly."}
        />
      ) : (
        <>
          <div className="grid">
            {visible.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          {items.length < total && (
            <div className="more">
              {moreError && <p className="error-text small">{moreError}</p>}
              <button className="btn btn-secondary" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
