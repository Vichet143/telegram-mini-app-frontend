import { useState, type FormEvent } from "react";
import { useToast } from "../context/ToastContext";
import { formatDateTime } from "../lib/format";
import { tg } from "../lib/telegram";
import type { Order, OrderStatus } from "../lib/types";

const STEPS: [OrderStatus, string][] = [
  ["pending", "Ordered"],
  ["paid", "Accepted"],
  ["processing", "Preparing"],
  ["shipped", "On the way"],
  ["delivered", "Delivered"],
  ["completed", "Completed"],
];

/** Where the order is, plus the courier's tracking link and code once it has left. */
export function DeliveryTracking({ order }: { order: Order }) {
  const toast = useToast();
  const current = STEPS.findIndex(([status]) => status === order.status);
  if (current < 0) return null; // cancelled or refunded

  const url = order.tracking_url;

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      toast("Code copied", "success");
    } catch {
      toast("Press and hold the code to copy it.", "error");
    }
  }

  return (
    <section className="panel">
      <h3>Delivery</h3>
      <ol className="steps">
        {STEPS.map(([status, label], i) => {
          // "Ordered" is the order date, for orders placed before times were recorded.
          const at = order.status_times?.[status] ?? (status === "pending" ? order.created_at : undefined);
          return (
            <li key={status} className={i <= current ? "done" : ""} aria-current={i === current ? "step" : undefined}>
              <span>{label}</span>
              {i <= current && at && <time dateTime={at}>{formatDateTime(at)}</time>}
            </li>
          );
        })}
      </ol>
      {order.delivery_company && (
        <div className="line">
          <span className="muted">Courier</span>
          <strong>{order.delivery_company}</strong>
        </div>
      )}
      {order.tracking_code && (
        <div className="line">
          <span className="muted">Tracking code</span>
          <button type="button" className="tracking-code" onClick={() => copy(order.tracking_code!)}>
            {order.tracking_code} ⧉
          </button>
        </div>
      )}
      {url && (
        <a
          className="btn btn-primary track-btn"
          href={url}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => {
            const app = tg();
            if (app?.openLink) {
              e.preventDefault();
              app.openLink(url);
            }
          }}
        >
          Track delivery
        </a>
      )}
    </section>
  );
}

export interface DeliveryInput {
  company: string;
  tracking_code: string;
  tracking_url: string;
}

const COURIERS = ["Grab", "J&T Express", "VET Express"];

/** Admin: who is delivering, and how to follow it. */
export function CourierForm({ order, busy, onSave }: { order: Order; busy: boolean; onSave: (input: DeliveryInput) => void }) {
  const toast = useToast();
  const [company, setCompany] = useState(order.delivery_company ?? "Grab");
  const [link, setLink] = useState(order.tracking_url ?? "");
  const [code, setCode] = useState(order.tracking_code ?? "");

  function submit(e: FormEvent) {
    e.preventDefault();
    // Courier apps share a sentence with the link inside it, so take just the link.
    const url = link.match(/https:\/\/\S+/)?.[0] ?? "";
    if (link.trim() && !url) return toast("The tracking link must start with https://", "error");
    if (!company.trim()) return toast("Enter the courier's name.", "error");
    if (!url && !code.trim()) return toast("Add a tracking link or code.", "error");
    onSave({ company: company.trim(), tracking_url: url, tracking_code: code.trim() });
  }

  return (
    <section className="dash-card courier">
      <header>
        <h3>Send with a courier</h3>
      </header>
      <form className="form" onSubmit={submit}>
        <div className="chips">
          {COURIERS.map((c) => (
            <button type="button" key={c} className={company === c ? "active" : ""} aria-pressed={company === c} onClick={() => setCompany(c)}>
              {c}
            </button>
          ))}
        </div>
        <label className="field">
          <span className="field-label">Courier</span>
          <input value={company} maxLength={50} onChange={(e) => setCompany(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Tracking link</span>
          <input value={link} maxLength={2048} inputMode="url" placeholder="Paste the link from the courier app" onChange={(e) => setLink(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Tracking code</span>
          <input value={code} maxLength={100} placeholder="Optional if you have a link" onChange={(e) => setCode(e.target.value)} />
        </label>
        <button className="btn btn-primary" disabled={busy}>
          {order.status === "shipped" ? "Update tracking" : "Save and mark as shipped"}
        </button>
      </form>
    </section>
  );
}
