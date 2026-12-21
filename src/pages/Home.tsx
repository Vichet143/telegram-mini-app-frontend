import { useEffect, useMemo, useState } from "react";
import { Empty, ErrorBox, Loading, LoginNotice } from "../components/Feedback";
import { ProductCard } from "../components/ProductCard";
import { useCart } from "../context/CartContext";
import { api } from "../lib/api";
import { STORE_NAME } from "../lib/config";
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

  return (
    <>
      <header className="hero">
        <h1>{STORE_NAME}</h1>
        <p>Second-hand finds, one of a kind.</p>
      </header>

      {!loggedIn && <LoginNotice />}

      <div className="searchbar">
        <input
          type="search"
          placeholder="Search products"
          value={search}
          maxLength={60}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search products"
        />
      </div>

      {categories.data && categories.data.length > 0 && (
        <div className="chips" role="tablist" aria-label="Categories">
          <button className={`chip ${!categoryId ? "active" : ""}`} onClick={() => setCategoryId(undefined)}>
            All
          </button>
          {categories.data.map((c) => (
            <button
              key={c.id}
              className={`chip ${categoryId === c.id ? "active" : ""}`}
              onClick={() => setCategoryId(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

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
