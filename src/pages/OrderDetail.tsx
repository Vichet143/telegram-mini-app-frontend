import { useState } from "react";
import { useParams } from "react-router-dom";
import { ErrorBox, Loading, LoginNotice } from "../components/Feedback";
import { StatusBadge } from "../components/StatusBadge";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { api, clearCache } from "../lib/api";
import { PAYMENT_METHODS } from "../lib/config";
import { formatDate, money, variantLabel } from "../lib/format";
import { confirmAction } from "../lib/telegram";
import { useAsync } from "../lib/useAsync";

const methodLabel = (value: string) => PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value;

export function OrderDetailPage() {
  const { id = "" } = useParams();
  const { loggedIn } = useCart();
  const toast = useToast();
  const [method, setMethod] = useState<string>(PAYMENT_METHODS[0].value);
  const [busy, setBusy] = useState(false);

  const { data: order, loading, error, reload, setData } = useAsync(
    () => (loggedIn ? api.order(id) : Promise.resolve(null)),
    [id, loggedIn],
  );

  if (!loggedIn) return <LoginNotice />;
  if (loading) return <Loading rows={3} />;
  if (error || !order) return <ErrorBox message={error ?? "Order not found"} onRetry={reload} />;

  const payments = order.payments ?? [];
  const openPayment = payments.find((p) => p.status === "pending");
  const needsPayment = order.status === "pending" && !openPayment;

  async function pay() {
    if (!order) return;
    setBusy(true);
    try {
      await api.createPayment(order.id, method);
      setData(await api.order(id));
      toast("Payment request sent", "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not start the payment", "error");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!order) return;
    if (!(await confirmAction("Cancel this order?"))) return;
    setBusy(true);
    try {
      setData(await api.cancelOrder(order.id));
      clearCache(); // stock was returned
      toast("Order cancelled", "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not cancel the order", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="order-head">
        <div>
          <h2 className="title">Order #{order.id}</h2>
          <div className="muted small">{formatDate(order.created_at)}</div>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <ul className="list">
        {order.order_items.map((item) => {
          const v = item.product_variants;
          return (
            <li key={item.id} className="line">
              <div>
                <div className="row-title">{v?.products.name ?? `Item #${item.variant_id}`}</div>
                {v && variantLabel(v) && <div className="muted small">{variantLabel(v)}</div>}
                <div className="muted small">
                  {item.quantity} × {money(item.unit_price)}
                </div>
              </div>
              <strong>{money(item.quantity * item.unit_price)}</strong>
            </li>
          );
        })}
      </ul>

      <div className="total panel">
        <span>Total</span>
        <strong>{money(order.total_amount)}</strong>
      </div>

      {payments.length > 0 && (
        <section className="panel">
          <h3>Payment</h3>
          {payments.map((p) => (
            <div key={p.id} className="line">
              <span>
                {methodLabel(p.payment_method)} · {money(p.amount)}
              </span>
              <StatusBadge status={p.status} />
            </div>
          ))}
          {openPayment && (
            <p className="muted small">Your payment request was received. The shop will confirm it shortly.</p>
          )}
        </section>
      )}

      {needsPayment && (
        <section className="panel">
          <h3>How would you like to pay?</h3>
          <div className="methods">
            {PAYMENT_METHODS.map((m) => (
              <label key={m.value} className={`method ${method === m.value ? "active" : ""}`}>
                <input type="radio" name="method" value={m.value} checked={method === m.value} onChange={() => setMethod(m.value)} />
                <span>
                  <strong>{m.label}</strong>
                  <span className="muted small">{m.hint}</span>
                </span>
              </label>
            ))}
          </div>
          <button className="btn btn-primary" disabled={busy} onClick={pay}>
            {busy ? "Please wait…" : `Pay ${money(order.total_amount)}`}
          </button>
        </section>
      )}

      <div className="actions">
        <button className="btn btn-secondary" onClick={reload} disabled={busy}>
          Refresh
        </button>
        {order.status === "pending" && (
          <button className="btn btn-danger" onClick={cancel} disabled={busy}>
            Cancel order
          </button>
        )}
      </div>
    </>
  );
}
