import { useMemo, useState } from "react";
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

export function ProductPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { cart, add, loggedIn } = useCart();
  const { data: product, loading, error, reload } = useAsync(() => api.product(id), [id]);

  const variants: Variant[] = useMemo(() => product?.product_variants ?? [], [product]);
  // Size is chosen first; the colors shown are only the ones that size comes in.
  const sizes = useMemo(() => [...new Set(variants.map((v) => v.size))], [variants]);

  // `undefined` = the customer has not tapped one yet.
  const [pickedSize, setSize] = useState<string | null | undefined>(undefined);
  const [pickedColor, setColor] = useState<string | null | undefined>(undefined);
  const [imageIndex, setImageIndex] = useState(0);
  const [adding, setAdding] = useState(false);

  const size =
    pickedSize !== undefined && sizes.includes(pickedSize)
      ? pickedSize
      : (variants.find((v) => v.stock_quantity > 0) ?? variants[0])?.size ?? null;
  const forSize = variants.filter((v) => v.size === size);
  const inStock = forSize.filter((v) => v.stock_quantity > 0);
  // A color is only filled in for the customer when there is nothing else to choose.
  const variant =
    forSize.find((v) => v.color === pickedColor && v.stock_quantity > 0) ??
    (inStock.length === 1 ? inStock[0] : forSize.length === 1 ? forSize[0] : undefined);
  const sizeSoldOut = forSize.length > 0 && inStock.length === 0;

  const inCart = variant ? (cart.items.find((i) => i.variant_id === variant.id)?.quantity ?? 0) : 0;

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

        {/* A one-of-a-kind piece has nothing to choose, so it just states what it is. */}
        {variants.length === 1 && (variants[0]!.size || variants[0]!.color) && (
          <dl className="option facts">
            {variants[0]!.size && (
              <div>
                <dt>Size</dt>
                <dd>{variants[0]!.size}</dd>
              </div>
            )}
            {variants[0]!.color && (
              <div>
                <dt>Color</dt>
                <dd>
                  {isCssColor(variants[0]!.color) && <i className="swatch" style={{ background: variants[0]!.color }} />}
                  {variants[0]!.color}
                </dd>
              </div>
            )}
          </dl>
        )}

        {variants.length > 1 && sizes.some(Boolean) && (
          <div className="option">
            <div className="option-label">Select Size</div>
            <div className="options">
              {sizes.map((s) => {
                const out = variants.every((v) => v.size !== s || v.stock_quantity === 0);
                return (
                  <button
                    key={s ?? ""}
                    className={`opt ${s === size ? "active" : ""} ${out ? "oos" : ""}`}
                    aria-pressed={s === size}
                    onClick={() => setSize(s)}
                  >
                    <span className="opt-name">{s ?? "One size"}</span>
                    {out && <small>Sold out</small>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {variants.length > 1 && forSize.some((v) => v.color) && (
          <div className="option">
            <div className="option-label">
              Select Color{variant?.color && <b>: {variant.color}</b>}
            </div>
            <div className="options">
              {forSize.map((v) => {
                const out = v.stock_quantity === 0;
                return (
                  <button
                    key={v.id}
                    className={`opt ${v.id === variant?.id ? "active" : ""} ${out ? "oos" : ""}`}
                    aria-pressed={v.id === variant?.id}
                    disabled={out}
                    onClick={() => setColor(v.color)}
                  >
                    {v.color && isCssColor(v.color) && <i className="swatch" style={{ background: v.color }} />}
                    <span className="opt-name">{v.color ?? "Default"}</span>
                    {out && <small>Sold out</small>}
                  </button>
                );
              })}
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
          {variant && !sizeSoldOut && !adding && (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 8h14l-1 12H6L5 8Z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
          )}
          {soldOut || sizeSoldOut ? "Sold out" : adding ? "Adding…" : variant ? "Add to Cart" : "Select a color"}
        </button>
      </div>
    </>
  );
}
