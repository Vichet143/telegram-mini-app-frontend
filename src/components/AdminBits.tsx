import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Loading } from "./Feedback";
import { useIsAdmin } from "../lib/useIsAdmin";
import { useToast } from "../context/ToastContext";
import { confirmAction } from "../lib/telegram";

export function AdminHeader({ title, back = true, right }: { title: string; back?: boolean; right?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <header className="page-head">
      {back ? (
        <button className="round-btn" onClick={() => navigate(-1)} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
        </button>
      ) : (
        <span style={{ width: 40 }} />
      )}
      <h2>{title}</h2>
      <div className="page-head-right">{right}</div>
    </header>
  );
}

/** Renders children only for shop admins; everyone else sees a short notice. */
export function AdminOnly({ children }: { children: ReactNode }) {
  const isAdmin = useIsAdmin();
  if (isAdmin === null) return <Loading />;
  if (!isAdmin) {
    return (
      <>
        <AdminHeader title="Admin" />
        <div className="notice">This area is only for shop admins. Open the shop from Telegram with an admin account.</div>
      </>
    );
  }
  return <>{children}</>;
}

/** Red button that asks "are you sure?" before deleting, then goes back to the admin list. */
export function DeleteButton({ kind, name, onDelete }: { kind: "product" | "category" | "banner"; name: string; onDelete: () => Promise<unknown> }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function remove() {
    // Telegram popups allow 256 characters, so long names are cut.
    const short = name.length > 60 ? `${name.slice(0, 60)}…` : name;
    if (!(await confirmAction(`Delete the ${kind} "${short}"? This can't be undone.`))) return;
    setBusy(true);
    try {
      await onDelete();
      toast(`${kind.charAt(0).toUpperCase()}${kind.slice(1)} deleted`, "success");
      navigate("/admin", { replace: true });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not delete", "error");
      setBusy(false);
    }
  }

  return (
    <button type="button" className="btn btn-danger delete-btn" disabled={busy} onClick={remove}>
      {busy ? "Deleting…" : `Delete ${kind}`}
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}
