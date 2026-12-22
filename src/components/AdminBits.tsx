import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Loading } from "./Feedback";
import { useIsAdmin } from "../lib/useIsAdmin";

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

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}
