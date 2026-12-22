import type { ReactNode } from "react";
import { iconFrom } from "../lib/icons";

/** A category's icon or photo; `fallback` when it has neither. */
export function CategoryImage({ url, fallback }: { url: string; fallback: ReactNode }) {
  if (!url) return <>{fallback}</>;
  const icon = iconFrom(url);
  if (icon) return <span className="cat-emoji" aria-hidden="true">{icon}</span>;
  return <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" />;
}
