import { API_URL } from "./config";
import { getInitData } from "./telegram";
import type { AdminOrder, AdminOrderSummary, Banner, Cart, Category, Dashboard, Image, Me, Order, Paginated, Payment, Product, Variant } from "./types";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

// ---------------------------------------------------------------------------
// Rate-limit friendliness.
// The backend allows 5 requests per 2 seconds per IP. A page can fire several
// requests at once, so every request takes a "slot" and slots are spaced 450ms
// apart (~2.2 requests/second). If the server still says 429 we wait and retry.
// ---------------------------------------------------------------------------
const MIN_GAP_MS = 450;
const MAX_RETRIES = 3;
const REQUEST_TIMEOUT_MS = 60_000; // free hosting can take ~1 min to wake up

let nextSlot = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function takeSlot() {
  const now = Date.now();
  const start = Math.max(now, nextSlot);
  nextSlot = start + MIN_GAP_MS;
  if (start > now) await sleep(start - now);
}

// ---------------------------------------------------------------------------
// Small in-memory cache for public GETs (categories, products) so going back
// and forth between pages does not spend requests.
// ---------------------------------------------------------------------------
const cache = new Map<string, { expires: number; value: unknown }>();
const inflight = new Map<string, Promise<unknown>>();

interface Options {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Send the Telegram login. Only for routes that need it (avoids CORS preflights on public reads). */
  auth?: boolean;
  /** Cache a GET response for this many milliseconds. */
  cacheMs?: number;
}

interface Envelope<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: { total: number };
}

async function send<T>(path: string, opts: Options): Promise<Envelope<T>> {
  const headers: Record<string, string> = {};
  const file = opts.body instanceof Blob ? opts.body : null; // photo uploads are sent as-is
  if (opts.body !== undefined) headers["Content-Type"] = file ? file.type : "application/json";
  if (opts.auth) headers["Authorization"] = `tma ${getInitData()}`;

  for (let attempt = 0; ; attempt++) {
    await takeSlot();

    let res: Response;
    try {
      res = await fetch(`${API_URL}${path}`, {
        method: opts.method ?? "GET",
        headers,
        body: file ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
    }

    // Too many requests: short waits (burst limit) are retried, long ones are reported.
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get("retry-after")) || 2;
      if (attempt < MAX_RETRIES && retryAfter <= 5) {
        nextSlot = Math.max(nextSlot, Date.now() + retryAfter * 1000);
        continue;
      }
      throw new ApiError(429, "Too many requests. Please wait a moment and try again.");
    }

    if (res.status === 204) return { success: true, data: undefined as T };

    let json: Envelope<T> | null = null;
    try {
      json = (await res.json()) as Envelope<T>;
    } catch {
      /* non-JSON response */
    }

    if (!res.ok || !json?.success) {
      throw new ApiError(res.status, json?.message ?? "Something went wrong. Please try again.");
    }
    return json;
  }
}

async function request<T>(path: string, opts: Options = {}): Promise<Envelope<T>> {
  const cacheable = (opts.method ?? "GET") === "GET" && opts.cacheMs;
  if (!cacheable) return send<T>(path, opts);

  const hit = cache.get(path);
  if (hit && hit.expires > Date.now()) return hit.value as Envelope<T>;

  // Two components asking for the same URL at once share one request.
  const pending = inflight.get(path);
  if (pending) return pending as Promise<Envelope<T>>;

  const promise = send<T>(path, opts)
    .then((value) => {
      cache.set(path, { expires: Date.now() + opts.cacheMs!, value });
      return value;
    })
    .finally(() => inflight.delete(path));
  inflight.set(path, promise);
  return promise;
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------
const PAGE_SIZE = 20;

export const api = {
  banners: async () => (await request<Banner[]>("/api/banners", { cacheMs: 60_000 })).data,

  categories: async () =>
    (await request<Category[]>("/api/categories", { cacheMs: 60_000 })).data,

  /** `asAdmin` also returns inactive products and skips the cache (admin screens only). */
  products: async (offset = 0, categoryId?: number, asAdmin = false): Promise<Paginated<Product>> => {
    const q = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
    if (categoryId) q.set("category_id", String(categoryId));
    const r = await request<Product[]>(
      `/api/products?${q}`,
      asAdmin ? { auth: true } : { cacheMs: 30_000 },
    );
    return { items: r.data, total: r.pagination?.total ?? r.data.length };
  },

  product: async (id: string, asAdmin = false) =>
    (
      await request<Product>(
        `/api/products/${encodeURIComponent(id)}`,
        asAdmin ? { auth: true } : { cacheMs: 15_000 },
      )
    ).data,

  me: async () => (await request<Me>("/api/me", { auth: true })).data,

  cart: async () => (await request<Cart>("/api/cart", { auth: true })).data,

  setCartItem: async (variantId: number, quantity: number) =>
    (
      await request<{ id: number; variant_id: number; quantity: number }>("/api/cart/items", {
        method: "PUT",
        auth: true,
        body: { variant_id: variantId, quantity },
      })
    ).data,

  removeCartItem: async (variantId: number) => {
    await request<void>(`/api/cart/items/${variantId}`, { method: "DELETE", auth: true });
  },

  createOrder: async () =>
    (await request<Order>("/api/orders", { method: "POST", auth: true })).data,

  orders: async (offset = 0): Promise<Paginated<Order>> => {
    const r = await request<Order[]>(`/api/orders?limit=${PAGE_SIZE}&offset=${offset}`, { auth: true });
    return { items: r.data, total: r.pagination?.total ?? r.data.length };
  },

  order: async (id: string) =>
    (await request<Order>(`/api/orders/${encodeURIComponent(id)}`, { auth: true })).data,

  cancelOrder: async (id: number) =>
    (await request<Order>(`/api/orders/${id}/cancel`, { method: "POST", auth: true })).data,

  confirmReceived: async (id: number) =>
    (await request<Order>(`/api/orders/${id}/received`, { method: "POST", auth: true })).data,

  createPayment: async (orderId: number, paymentMethod: string) =>
    (
      await request<Payment>(`/api/orders/${orderId}/payments`, {
        method: "POST",
        auth: true,
        body: { payment_method: paymentMethod },
      })
    ).data,
};

// ---------------------------------------------------------------------------
// Admin (the backend only accepts these from Telegram ids listed in ADMIN_TELEGRAM_IDS)
// ---------------------------------------------------------------------------
const write = async <T>(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown) => {
  const r = await request<T>(path, { method, auth: true, body });
  clearCache(); // shoppers should see the change right away
  return r.data;
};

export interface CategoryInput {
  name: string;
  description: string;
  image_url: string;
}
export interface ProductInput {
  category_id: number;
  name: string;
  description: string;
  price: number;
  is_active: boolean;
}
export interface VariantInput {
  size: string | null;
  color: string | null;
  sku: string;
  stock_quantity: number;
}

export const adminApi = {
  createBanner: (b: Omit<Banner, "id">) => write<Banner>("/api/banners", "POST", b),
  updateBanner: (id: number, b: Partial<Omit<Banner, "id">>) => write<Banner>(`/api/banners/${id}`, "PATCH", b),
  deleteBanner: (id: number) => write<void>(`/api/banners/${id}`, "DELETE"),
  orders: async (offset = 0, status = "", limit = PAGE_SIZE): Promise<Paginated<AdminOrderSummary>> => {
    const q = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    if (status) q.set("status", status);
    const r = await request<AdminOrderSummary[]>(`/api/admin/orders?${q}`, { auth: true });
    return { items: r.data, total: r.pagination?.total ?? r.data.length };
  },
  order: async (id: string) => (await request<AdminOrder>(`/api/admin/orders/${encodeURIComponent(id)}`, { auth: true })).data,
  acceptOrder: (id: number) => write<AdminOrder>(`/api/admin/orders/${id}/accept`, "POST"),
  setDelivery: (id: number, b: { company: string; tracking_code: string; tracking_url: string }) =>
    write<AdminOrder>(`/api/admin/orders/${id}/delivery`, "PATCH", b),
  setOrderStatus: (id: number, status: string) => write<AdminOrder>(`/api/admin/orders/${id}/status`, "PATCH", { status }),
  setPaymentStatus: (paymentId: number, status: string) => write<AdminOrder>(`/api/admin/payments/${paymentId}/status`, "PATCH", { status }),

  dashboard: async () => (await request<Dashboard>("/api/admin/dashboard", { auth: true })).data,
  uploadImage: async (photo: Blob) => (await write<{ url: string }>("/api/uploads", "POST", photo)).url,

  createCategory: (b: CategoryInput) => write<Category>("/api/categories", "POST", b),
  updateCategory: (id: number, b: Partial<CategoryInput>) => write<Category>(`/api/categories/${id}`, "PATCH", b),

  deleteCategory: (id: number) => write<void>(`/api/categories/${id}`, "DELETE"),
  deleteVariant: (id: number) => write<void>(`/api/variants/${id}`, "DELETE"),
  deleteProduct: (id: number) => write<void>(`/api/products/${id}`, "DELETE"),

  createProduct: (b: ProductInput) => write<Product>("/api/products", "POST", b),
  updateProduct: (id: number, b: Partial<ProductInput>) => write<Product>(`/api/products/${id}`, "PATCH", b),

  createVariant: (productId: number, b: VariantInput) => write<Variant>(`/api/products/${productId}/variants`, "POST", b),
  updateVariant: (id: number, b: Partial<VariantInput>) => write<Variant>(`/api/variants/${id}`, "PATCH", b),

  addImage: (productId: number, image_url: string, is_primary: boolean) =>
    write<Image>(`/api/products/${productId}/images`, "POST", { image_url, is_primary }),
  setPrimaryImage: (id: number) => write<void>(`/api/images/${id}/primary`, "POST"),
  deleteImage: (id: number) => write<void>(`/api/images/${id}`, "DELETE"),
};

/** Forget cached products (call after something changes stock, e.g. placing an order). */
export const clearCache = () => cache.clear();
