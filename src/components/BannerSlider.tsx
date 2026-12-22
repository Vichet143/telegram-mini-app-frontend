import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { money, primaryImage } from "../lib/format";
import type { Banner, Product } from "../lib/types";

const SLIDE_MS = 4500;
const MAX_SLIDES = 5;

interface Slide {
  key: number;
  image: string;
  tag?: string;
  title: string;
  text: string;
  to?: string; // where tapping goes; without it, down to the product list
}

const SlideBody = ({ slide }: { slide: Slide }) => (
  <>
    <img src={slide.image} alt="" referrerPolicy="no-referrer" draggable={false} />
    {/* A banner with no words is shown as the picture alone. */}
    {(slide.title || slide.text) && (
      <div className="slide-text">
        {slide.tag && <span className="slide-tag">{slide.tag}</span>}
        {slide.title && <h2>{slide.title}</h2>}
        <div className="slide-foot">
          <span>{slide.text}</span>
          <span className="slide-cta">Shop now →</span>
        </div>
      </div>
    )}
  </>
);

/** Swipeable home banner: the admin's banners, or else the newest products with a photo. */
export function BannerSlider({ banners, products }: { banners: Banner[]; products: Product[] }) {
  const slides: Slide[] =
    banners.length > 0
      ? banners.map((b) => ({ key: b.id, image: b.image_url, title: b.title, text: b.subtitle }))
      : products
          .filter((p) => primaryImage(p.product_images))
          .slice(0, MAX_SLIDES)
          .map((p) => ({ key: p.id, image: primaryImage(p.product_images)!, tag: "New arrival", title: p.name, text: money(p.price), to: `/product/${p.id}` }));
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
    <section className="slider" aria-roledescription="carousel" aria-label="Highlights">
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
        {slides.map((s) =>
          s.to ? (
            <Link key={s.key} to={s.to} className="slide">
              <SlideBody slide={s} />
            </Link>
          ) : (
            <button key={s.key} type="button" className="slide" onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}>
              <SlideBody slide={s} />
            </button>
          ),
        )}
      </div>
      {slides.length > 1 && (
        <div className="slider-dots">
          {slides.map((s, i) => (
            <button key={s.key} type="button" className={i === index ? "active" : ""} aria-label={`Show slide ${i + 1}`} aria-current={i === index} onClick={() => show(i)} />
          ))}
        </div>
      )}
    </section>
  );
}
