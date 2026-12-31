import { Link } from "react-router-dom";
import { api } from "../lib/api";
import type { Banner } from "../lib/types";
import { useAsync } from "../lib/useAsync";
import { Empty, ErrorBox, Loading } from "./Feedback";

/** Picture icon with a "+" badge, drawn in the shop colours so it looks the same on every phone. */
function BannerArt() {
  return (
    <span className="empty-art" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="3.5" />
        <circle cx="8.5" cy="9.5" r="1.6" />
        <path d="M21 15.5l-4.5-4.5L6 20" />
      </svg>
      <span className="empty-art-badge">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </span>
    </span>
  );
}

export function AdminBanners() {
  const { data, loading, error, reload } = useAsync<Banner[]>(() => api.banners(), []);
  if (loading) return <Loading rows={3} />;
  if (error || !data) return <ErrorBox message={error ?? "Could not load"} onRetry={reload} />;
  return (
    <>
      <Link to="/admin/banner/new" className="btn btn-primary add-new">
        + New banner
      </Link>
      {data.length === 0 ? (
        <div className="empty-card">
          <Empty icon={<BannerArt />} title="No banners yet" text="Until you add one, the home screen shows a plain welcome card." />
        </div>
      ) : (
        <ul className="list">
          {data.map((b) => (
            <li key={b.id}>
              <Link to={`/admin/banner/${b.id}`} className="banner-item">
                <img src={b.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
                <div>
                  <b>{b.title || "No title"}</b>
                  <span className="muted small">{b.subtitle || "No text"}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
