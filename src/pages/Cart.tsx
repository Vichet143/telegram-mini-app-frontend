import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Empty, Loading, LoginNotice } from "../components/Feedback";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { api, clearCache } from "../lib/api";
import { money, primaryImage, variantLabel } from "../lib/format";
import { confirmAction, haptic } from "../lib/telegram";

export function CartPage() {
  const { cart, loading, loggedIn, setQuantity, remove, refresh } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<number | "order" | null>(null);

  if (!loggedIn) {
    return (
      <>
        <h2 className="title">Cart</h2>
        <LoginNotice />
      </>
    );
  }
  if (loading) return <Loading rows={3} />;

  if (cart.items.length === 0) {
    return (
      <Empty icon="🛒" title="Your cart is empty" text="Find something you like and add it here.">
        <Link to="/" className="btn btn-primary">
          Start shopping
        </Link>
      </Empty>
    );
  }

  async function run(variantId: number, action: () => Promise<void>) {
    setBusy(variantId);
    try {
      await action();
      haptic("tap");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Something went wrong", "error");
      refresh().catch(() => {}); // re-sync if the server disagrees (e.g. stock changed)
    } finally {
      setBusy(null);
    }
  }

  async function placeOrder() {
    if (!(await confirmAction(`Place order for ${money(cart.total)}?`))) return;
    setBusy("order");
    try {
      const order = await api.createOrder();
      clearCache(); // stock changed
      await refresh();
      toast("Order placed", "success");
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not place the order", "error");
      refresh().catch(() => {});
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <h2 className="title">Cart</h2>
      <ul className="list">
        {cart.items.map((item) => {
          const v = item.product_variants;
          const p = v.products;
          const image = primaryImage(p.product_images);
          const rowBusy = busy === item.variant_id;
          return (
            <li key={item.id} className="row">
              <Link to={`/product/${p.id}`} className="row-img">
                {image ? <img src={image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span>👕</span>}
              </Link>
              <div className="row-main">
                <div className="row-title">{p.name}</div>
                {variantLabel(v) && <div className="muted small">{variantLabel(v)}</div>}
                {!p.is_active && <div className="error-text small">No longer available</div>}
                <div className="row-price">{money(item.line_total)}</div>
                <div className="stepper">
                  <button
                    aria-label="Decrease"
                    disabled={rowBusy || item.quantity <= 1}
                    onClick={() => run(item.variant_id, () => setQuantity(item.variant_id, item.quantity - 1))}
                  >
                    −
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    aria-label="Increase"
                    disabled={rowBusy || item.quantity >= Math.min(99, v.stock_quantity)}
                    onClick={() => run(item.variant_id, () => setQuantity(item.variant_id, item.quantity + 1))}
                  >
                    +
                  </button>
                </div>
              </div>
              <button
                className="icon-btn"
                aria-label={`Remove ${p.name}`}
                disabled={rowBusy}
                onClick={() => run(item.variant_id, () => remove(item.variant_id))}
              >
                ✕
              </button>
            </li>
          );
        })}
      </ul>

      <div className="bottom-bar column">
        <div className="total">
          <span>Total</span>
          <strong>{money(cart.total)}</strong>
        </div>
        <button className="btn btn-primary" disabled={busy !== null} onClick={placeOrder}>
          {busy === "order" ? "Placing order…" : "Place order"}
        </button>
      </div>
    </>
  );
}
