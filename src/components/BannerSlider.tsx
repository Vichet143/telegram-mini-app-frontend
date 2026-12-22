import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { money, primaryImage } from "../lib/format";
import type { Product } from "../lib/types";

const SLIDE_MS = 4500;
const MAX_SLIDES = 5;

/** Swipeable banner of the newest products that have a photo. */
export function BannerSlider({ products }: { products: Product[] }) {
  const slides = products.filter((p) => primaryImage(p.product_images)).slice(0, MAX_SLIDES);
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);

  const show = (i: number) => {
    const el = track.current;
    el?.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  // Moves on by itself. Restarts after a swipe, and waits while a finger is on it.
  useEffect(() => {
    if (slides.length < 2 || held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => {
      if (document.visibilityState === "visible") show((index + 1) % slides.length);
    }, SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, held, slides.length]);

  if (slides.length === 0) {
    return (
      <section className="slider">
        <div className="slide slide-empty">
          <span className="slide-tag">New Collection</span>
          <h2>Second-hand finds, one of a kind.</h2>
        </div>
      </section>
    );
  }

  return (
    <section className="slider" aria-roledescription="carousel" aria-label="New arrivals">
      <div
        className="slider-track"
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        onPointerDown={() => setHeld(true)}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
        onTouchEnd={() => setHeld(false)}
        onPointerLeave={() => setHeld(false)}
      >
        {slides.map((p) => (
          <Link key={p.id} to={`/product/${p.id}`} className="slide">
            <img src={primaryImage(p.product_images)} alt="" referrerPolicy="no-referrer" draggable={false} />
            <div className="slide-text">
              <span className="slide-tag">New arrival</span>
              <h2>{p.name}</h2>
              <div className="slide-foot">
                <strong>{money(p.price)}</strong>
                <span className="slide-cta">Shop now →</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="slider-dots">
          {slides.map((p, i) => (
            <button key={p.id} type="button" className={i === index ? "active" : ""} aria-label={`Show ${p.name}`} aria-current={i === index} onClick={() => show(i)} />
          ))}
        </div>
      )}
    </section>
  );
}
