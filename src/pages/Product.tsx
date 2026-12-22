import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ErrorBox, Loading } from "../components/Feedback";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { money } from "../lib/format";
import { haptic } from "../lib/telegram";
import type { Variant } from "../lib/types";
import { useAsync } from "../lib/useAsync";

const isCssColor = (c: string) => typeof CSS !== "undefined" && CSS.supports("color", c.toLowerCase());
const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => !!v))];

export function ProductPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { cart, add, loggedIn } = useCart();
  const { data: product, loading, error, reload } = useAsync(() => api.product(id), [id]);

  const variants: Variant[] = useMemo(() => product?.product_variants ?? [], [product]);
  const sizes = useMemo(() => unique(variants.map((v) => v.size)), [variants]);
  const colors = useMemo(() => unique(variants.map((v) => v.color)), [variants]);

  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [imageIndex, setImageIndex] = useState(0);
  const [adding, setAdding] = useState(false);

  // Pre-select the first option of each kind (first size, first color), whether or not it is in stock.
  useEffect(() => {
    const first = variants[0];
    setSize(first?.size ?? null);
    setColor(first?.color ?? null);
    setImageIndex(0);
  }, [variants]);

  const variant = variants.find((v) => (v.size ?? null) === size && (v.color ?? null) === color);
  const inCart = variant ? (cart.items.find((i) => i.variant_id === variant.id)?.quantity ?? 0) : 0;

  // An option is selectable if some in-stock variant has it together with the other chosen option.
  const available = (kind: "size" | "color", value: string) =>
    variants.some(
      (v) =>
        v[kind] === value &&
        v.stock_quantity > 0 &&
        (kind === "size" ? !color || v.color === color : !size || v.size === size),
    );

  // When the other option changes, move to a combination that exists.
  function pick(kind: "size" | "color", value: string) {
    const nextSize = kind === "size" ? value : size;
    const nextColor = kind === "color" ? value : color;
    const exact = variants.find((v) => v.size === nextSize && v.color === nextColor);
    if (exact) {
      setSize(nextSize);
      setColor(nextColor);
      return;
    }
    const fallback = variants.find((v) => v[kind] === value && v.stock_quantity > 0) ?? variants.find((v) => v[kind] === value);
    setSize(fallback?.size ?? null);
    setColor(fallback?.color ?? null);
  }

  async function addToCart() {
    if (!variant) return;
    if (!loggedIn) return toast("Open this shop from Telegram to order.", "error");
    if (inCart + 1 > variant.stock_quantity) return toast("No more stock for this item.", "error");

    setAdding(true);
    try {
      await add(variant.id);
      haptic("success");
      toast("Added to cart", "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not add to cart", "error");
    } finally {
      setAdding(false);
    }
  }

  if (loading) return <Loading rows={3} />;
  if (error || !product) return <ErrorBox message={error ?? "Product not found"} onRetry={reload} />;

  const images = [...product.product_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
  const soldOut = variants.length === 0 || variants.every((v) => v.stock_quantity === 0);
  const canAdd = !!variant && variant.stock_quantity > 0 && !adding;

  return (
    <>
      <div className="hero-wrap">
        <div className="product-top">
          <button className="round-btn" onClick={() => navigate(-1)} aria-label="Back">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </button>
          <h2>Product Details</h2>
          <span style={{ width: 40 }} />
        </div>
        <div className="gallery">
          {images.length > 0 ? (
            <img
              src={images[Math.min(imageIndex, images.length - 1)]!.image_url}
              alt={product.name}
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="img-placeholder big">👕</div>
          )}
        </div>
        {images.length > 1 && (
          <div className="thumbs">
            {images.map((img, i) => (
              <button
                key={img.id}
                className={`thumb ${i === imageIndex ? "active" : ""}`}
                onClick={() => setImageIndex(i)}
                aria-label={`Photo ${i + 1}`}
              >
                <img src={img.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
              </button>
            ))}
          </div>
        )}
      </div>

      <section className="detail">
        <div className="detail-head">
          <h1>{product.name}</h1>
          <div className="price">{money(product.price)}</div>
        </div>
        {variant && (
          <span className={`stock-pill ${variant.stock_quantity === 0 ? "out" : variant.stock_quantity <= 3 ? "low" : ""}`}>
            {variant.stock_quantity === 0
              ? "Sold out"
              : variant.stock_quantity <= 3
                ? `Only ${variant.stock_quantity} left`
                : "In stock"}
            {inCart > 0 && ` · ${inCart} in your cart`}
          </span>
        )}
        {product.description && (
          <>
            <h3 className="section-title">Product Details</h3>
            <p className="desc">{product.description}</p>
          </>
        )}

        {sizes.length > 0 && (
          <div className="option">
            <div className="option-label">Select Size</div>
            <div className="options">
              {sizes.map((s) => (
                <button
                  key={s}
                  className={`opt ${s === size ? "active" : ""} ${available("size", s) ? "" : "oos"}`}
                  aria-pressed={s === size}
                  onClick={() => pick("size", s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {colors.length > 0 && (
          <div className="option">
            <div className="option-label">
              Select Color{color && <b>: {color}</b>}
            </div>
            <div className="options">
              {colors.map((c) => (
                <button
                  key={c}
                  className={`opt ${c === color ? "active" : ""} ${available("color", c) ? "" : "oos"}`}
                  aria-pressed={c === color}
                  onClick={() => pick("color", c)}
                >
                  {isCssColor(c) && <i className="swatch" style={{ background: c }} />}
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}

      </section>

      <div className="bottom-bar">
        <div className="bar-price">
          <span>Total Price</span>
          <strong>{money(product.price)}</strong>
        </div>
        {inCart > 0 && (
          <button className="bar-cart" onClick={() => navigate("/cart")} aria-label={`View cart (${inCart} of this item)`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 8h14l-1 12H6L5 8Z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            <span className="bar-cart-count">{inCart}</span>
          </button>
        )}
        <button className="btn btn-primary grow add-btn" disabled={!canAdd} onClick={addToCart}>
          {!soldOut && !adding && (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 8h14l-1 12H6L5 8Z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
          )}
          {soldOut ? "Sold out" : adding ? "Adding…" : "Add to Cart"}
        </button>
      </div>
    </>
  );
}
