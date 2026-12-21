import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import { isTelegram } from "../lib/telegram";
import type { Cart } from "../lib/types";

interface CartValue {
  cart: Cart;
  count: number;
  loading: boolean;
  /** Logged in through Telegram (cart, orders need this). */
  loggedIn: boolean;
  refresh: () => Promise<void>;
  /** Set an exact quantity (1..99). */
  setQuantity: (variantId: number, quantity: number) => Promise<void>;
  /** Add one more of a variant (or `quantity` for a new line). */
  add: (variantId: number, quantity?: number) => Promise<void>;
  remove: (variantId: number) => Promise<void>;
}

const EMPTY: Cart = { items: [], total: 0 };
const CartContext = createContext<CartValue | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function withTotals(items: Cart["items"]): Cart {
  const total = round2(items.reduce((sum, i) => sum + i.line_total, 0));
  return { items, total };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const loggedIn = isTelegram();
  const [cart, setCart] = useState<Cart>(EMPTY);
  const [loading, setLoading] = useState(loggedIn);

  const refresh = useCallback(async () => {
    if (!loggedIn) return;
    try {
      setCart(await api.cart());
    } finally {
      setLoading(false);
    }
  }, [loggedIn]);

  useEffect(() => {
    refresh().catch(() => setLoading(false));
  }, [refresh]);

  const setQuantity = useCallback(
    async (variantId: number, quantity: number) => {
      await api.setCartItem(variantId, quantity);
      // Update locally instead of re-downloading the whole cart (saves requests).
      setCart((prev) =>
        withTotals(
          prev.items.map((i) =>
            i.variant_id === variantId
              ? {
                  ...i,
                  quantity,
                  line_total: round2(Number(i.product_variants.products.price) * quantity),
                }
              : i,
          ),
        ),
      );
    },
    [],
  );

  const add = useCallback(
    async (variantId: number, quantity = 1) => {
      const existing = cart.items.find((i) => i.variant_id === variantId);
      if (existing) {
        await setQuantity(variantId, existing.quantity + quantity);
      } else {
        await api.setCartItem(variantId, quantity);
        await refresh(); // new line: fetch its product details
      }
    },
    [cart.items, refresh, setQuantity],
  );

  const remove = useCallback(async (variantId: number) => {
    await api.removeCartItem(variantId);
    setCart((prev) => withTotals(prev.items.filter((i) => i.variant_id !== variantId)));
  }, []);

  const value = useMemo<CartValue>(
    () => ({
      cart,
      count: cart.items.reduce((n, i) => n + i.quantity, 0),
      loading,
      loggedIn,
      refresh,
      setQuantity,
      add,
      remove,
    }),
    [cart, loading, loggedIn, refresh, setQuantity, add, remove],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
