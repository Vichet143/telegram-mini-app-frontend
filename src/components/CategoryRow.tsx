import { useEffect, useRef, useState, type ReactNode } from "react";

/** The "Category" heading with its sideways row. Arrows on the heading line show there is more to see. */
export function CategoryRow({ children }: { children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  function check() {
    const el = row.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  }

  useEffect(() => {
    check();
    const resized = new ResizeObserver(check);
    resized.observe(row.current!);
    return () => resized.disconnect();
  }, [children]);

  const move = (direction: 1 | -1) => row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.7, behavior: "smooth" });

  return (
    <>
      <div className="section-head cats-head">
        <h3>Category</h3>
        {(more.left || more.right) && (
          <div className="cats-arrows">
            <button type="button" className="cats-arrow" disabled={!more.left} onClick={() => move(-1)} aria-label="Previous categories">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="m15 6-6 6 6 6" />
              </svg>
            </button>
            <button type="button" className="cats-arrow" disabled={!more.right} onClick={() => move(1)} aria-label="More categories">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </div>
        )}
      </div>
      <div className={`cats-wrap ${more.left ? "more-left" : ""} ${more.right ? "more-right" : ""}`}>
        <div className="cats" ref={row} onScroll={check} role="tablist" aria-label="Categories">
          {children}
        </div>
      </div>
    </>
  );
}
