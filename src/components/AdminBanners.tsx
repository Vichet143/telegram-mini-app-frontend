import { Link } from "react-router-dom";
import { api } from "../lib/api";
import type { Banner } from "../lib/types";
import { useAsync } from "../lib/useAsync";
import { Empty, ErrorBox, Loading } from "./Feedback";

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
        <Empty icon="🖼️" title="No banners yet" text="Until you add one, the home screen shows your newest products." />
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
