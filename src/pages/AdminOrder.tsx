import { useState } from "react";
import { useParams } from "react-router-dom";
import { AdminHeader, AdminOnly } from "../components/AdminBits";
import { CourierForm, DeliveryTracking } from "../components/Delivery";
import { ErrorBox, Loading } from "../components/Feedback";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../context/ToastContext";
import { adminApi } from "../lib/api";
import { methodLabel } from "../lib/config";
import { formatDate, money, variantLabel } from "../lib/format";
import { confirmAction, tg } from "../lib/telegram";
import type { AdminOrder, OrderStatus } from "../lib/types";
import { useAsync } from "../lib/useAsync";

// The next step the shop can take from each status.
const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  paid: { status: "processing", label: "Start preparing" },
  processing: { status: "shipped", label: "Mark as shipped" },
  shipped: { status: "delivered", label: "Mark as delivered" },
  delivered: { status: "completed", label: "Mark as completed" },
};

type Act = (question: string, action: () => Promise<AdminOrder>, done: string) => void;

export function OrderView({ order, busy, act }: { order: AdminOrder; busy: boolean; act: Act }) {
  const payments = order.payments ?? [];
  const waiting = payments.find((p) => p.status === "pending");
  const completed = payments.find((p) => p.status === "completed");
  const next = NEXT[order.status];
  const username = order.users?.username;
  const chat = username ? `https://t.me/${username}` : null;

  return (
    <div className="dash">
      <section className="dash-card">
        <div className="dash-row">
          <div className="dash-main">
            <b>{order.users?.first_name ?? "Customer"}</b>
            <span>
              {username ? `@${username} · ` : ""}
              {formatDate(order.created_at)}
            </span>
          </div>
          <StatusBadge status={order.status} />
          {chat && (
            <a
              className="btn btn-secondary btn-sm"
              href={chat}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => {
                const app = tg();
                if (app?.openTelegramLink) {
                  e.preventDefault();
                  app.openTelegramLink(chat);
                }
              }}
            >
              Message
            </a>
          )}
        </div>
      </section>

      <section className="dash-card">
        <header>
          <h3>Items</h3>
        </header>
        <ul>
          {order.order_items.map((item) => {
            const v = item.product_variants;
            return (
              <li key={item.id} className="dash-row">
                <div className="dash-main">
                  <b>{v?.products.name ?? `Item #${item.variant_id}`}</b>
                  <span>
                    {v && variantLabel(v) ? `${variantLabel(v)} · ` : ""}
                    {item.quantity} × {money(item.unit_price)}
                  </span>
                </div>
                <b>{money(item.quantity * item.unit_price)}</b>
              </li>
            );
          })}
          <li className="dash-row">
            <b className="dash-main">Total</b>
            <b>{money(order.total_amount)}</b>
          </li>
        </ul>
      </section>

      <section className="dash-card">
        <header>
          <h3>Payment</h3>
        </header>
        {payments.length === 0 ? (
          <p className="dash-empty">The customer has not chosen how to pay yet.</p>
        ) : (
          <ul>
            {payments.map((p) => (
              <li key={p.id} className="dash-row">
                <div className="dash-main">
                  <b>{methodLabel(p.payment_method)}</b>
                  <span>{money(p.amount)}</span>
                </div>
                <StatusBadge status={p.status} payment />
              </li>
            ))}
          </ul>
        )}
      </section>

      <DeliveryTracking order={order} />

      {(order.status === "paid" || order.status === "processing" || order.status === "shipped") && (
        <CourierForm
          order={order}
          busy={busy}
          onSave={(input) =>
            act(
              `Send order #${order.id} with ${input.company}? The customer will see the tracking details.`,
              () => adminApi.setDelivery(order.id, input),
              "Tracking saved",
            )
          }
        />
      )}

      <div className="order-actions">
        {order.status === "pending" && (
          <button
            className="btn btn-primary"
            disabled={busy}
            onClick={() =>
              act(
                `${waiting ? "" : "The customer has not chosen how to pay. "}Accept order #${order.id}? It will be marked as paid (${money(order.total_amount)}).`,
                () => adminApi.acceptOrder(order.id),
                "Order accepted",
              )
            }
          >
            Accept order
          </button>
        )}
        {order.status === "pending" && waiting && (
          <button
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => act("Reject this payment? The customer can choose how to pay again.", () => adminApi.setPaymentStatus(waiting.id, "failed"), "Payment rejected")}
          >
            Reject payment
          </button>
        )}
        {next && (
          <button
            className="btn btn-primary"
            disabled={busy}
            onClick={() => act(`${next.label}: order #${order.id}?`, () => adminApi.setOrderStatus(order.id, next.status), "Order updated")}
          >
            {next.label}
          </button>
        )}
        {order.status === "pending" && (
          <button
            className="btn btn-danger"
            disabled={busy}
            onClick={() => act(`Cancel order #${order.id}? The items go back into stock.`, () => adminApi.setOrderStatus(order.id, "cancelled"), "Order cancelled")}
          >
            Cancel order
          </button>
        )}
        {completed && (
          <button
            className="btn btn-danger"
            disabled={busy}
            onClick={() => act(`Mark order #${order.id} as refunded? This only records it; send the money yourself.`, () => adminApi.setPaymentStatus(completed.id, "refunded"), "Marked as refunded")}
          >
            Mark as refunded
          </button>
        )}
      </div>
    </div>
  );
}

function OrderScreen() {
  const { id = "" } = useParams();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const { data: order, loading, error, reload, setData } = useAsync(() => adminApi.order(id), [id]);

  const act: Act = async (question, action, done) => {
    if (!(await confirmAction(question))) return;
    setBusy(true);
    try {
      setData(await action());
      toast(done, "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not update the order", "error");
      reload(); // someone else may have changed it
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AdminHeader title={`Order #${id}`} />
      {loading && !order ? (
        <Loading rows={3} />
      ) : error || !order ? (
        <ErrorBox message={error ?? "Order not found"} onRetry={reload} />
      ) : (
        <OrderView order={order} busy={busy} act={act} />
      )}
    </>
  );
}

export function AdminOrderPage() {
  return (
    <AdminOnly>
      <OrderScreen />
    </AdminOnly>
  );
}
