// In dev, requests go to the Vite dev server (same origin), which proxies /api to VITE_API_URL (see vite.config.ts).
export const API_URL = import.meta.env.DEV
  ? ""
  : (import.meta.env.VITE_API_URL ?? "http://localhost:5000").replace(/\/+$/, "");
export const STORE_NAME: string = import.meta.env.VITE_STORE_NAME ?? "Thrift Studio";
export const CURRENCY: string = import.meta.env.VITE_CURRENCY ?? "USD";

// `value` is sent to the API as payment_method (letters, numbers, - and _ only).
// Payments are recorded as "pending" and confirmed by the shop owner.
export const PAYMENT_METHODS = [
  { value: "cash_on_delivery", label: "Cash on delivery", hint: "Pay when you receive your order" },
  { value: "bank_transfer", label: "Bank transfer", hint: "The shop will contact you with the account details" },
  { value: "khqr", label: "KHQR", hint: "The shop will send you a QR code to pay" },
] as const;

/** Text for a stored payment_method, including orders the shop accepted without one. */
export const methodLabel = (value: string) =>
  value === "confirmed_by_shop" ? "Confirmed by shop" : (PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value);
