import { useEffect, useState } from "react";

export function Loading({ rows = 0 }: { rows?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setSlow(true), 6000);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="center">
      {rows > 0 ? (
        <div className="skeleton-list">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="skeleton" />
          ))}
        </div>
      ) : (
        <div className="spinner" aria-label="Loading" />
      )}
      {slow && <p className="muted small">Still loading… the server may take up to a minute to wake up.</p>}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="center">
      <p className="error-text">{message}</p>
      {onRetry && (
        <button className="btn btn-secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ icon, title, text, children }: { icon: React.ReactNode; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="center">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      {text && <p className="muted">{text}</p>}
      {children}
    </div>
  );
}

export function LoginNotice() {
  return (
    <div className="notice">
      Open this shop from Telegram to sign in. You can browse here, but cart and orders need Telegram.
    </div>
  );
}
