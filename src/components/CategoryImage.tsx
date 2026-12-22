import type { ReactNode } from "react";
import { findIcon, iconFrom } from "../lib/icons";

/** One outline icon, coloured by the surrounding text. */
export const CategoryIcon = ({ path }: { path: string }) => (
  <svg className="cat-glyph" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
    <path d={path} />
  </svg>
);

/** A category's icon or photo; `fallback` when it has neither. */
export function CategoryImage({ url, fallback }: { url: string; fallback: ReactNode }) {
  if (!url) return <>{fallback}</>;
  const name = iconFrom(url);
  if (name === null) return <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" />;
  const path = findIcon(name);
  return path ? <CategoryIcon path={path} /> : <>{fallback}</>;
}
