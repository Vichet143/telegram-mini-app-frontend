import { CURRENCY } from "./config";

let formatter: Intl.NumberFormat;
try {
  formatter = new Intl.NumberFormat(undefined, { style: "currency", currency: CURRENCY });
} catch {
  formatter = new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" });
}

export const money = (value: number | string) => formatter.format(Number(value));

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export const primaryImage = (images?: { image_url: string; is_primary: boolean }[]) =>
  images?.find((i) => i.is_primary)?.image_url ?? images?.[0]?.image_url;

export const variantLabel = (v: { size: string | null; color: string | null }) =>
  [v.size, v.color].filter(Boolean).join(" · ");
