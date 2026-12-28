import { useEffect, useRef, useState } from "react";
import { SITE_SHOWCASE } from "../../data/siteShowcase";
import { useScrollReveal } from "../../hooks/useScrollReveal";

function GalleryVisual({ item }) {
  if (item.type === "img") {
    return (
      /* REPLACE IMAGE with restaurant photography as desired */
      <img src={item.src} alt={item.title} loading="lazy" />
    );
  }
  return (
    <span
      role="img"
      aria-label={item.title}
      className={"gallery-sprite sample dish-" + item.spriteIndex}
    />
  );
}

export function GallerySection() {
  const reveal = useScrollReveal();
  const items = SITE_SHOWCASE.gallery;
  const [activeIndex, setActiveIndex] = useState(null);
  const lastTriggerRef = useRef(null);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") setActiveIndex(null);
      else if (e.key === "ArrowRight") {
        setActiveIndex((i) => (i + 1) % items.length);
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((i) => (i - 1 + items.length) % items.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      lastTriggerRef.current?.focus();
    };
  }, [activeIndex, items.length]);

  const current = activeIndex !== null ? items[activeIndex] : null;

  return (
    <section
      id="gallery"
      ref={reveal.ref}
      className={"container " + reveal.className}
    >
      <div className="section-head">
        <small>From our tandoor & table</small>
        <h2>Photo gallery</h2>
        <p>Tap any dish to view up close.</p>
      </div>
      <div className="gallery-grid">
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            className="gallery-tile"
            aria-label={`View ${item.title}`}
            onClick={(e) => {
              lastTriggerRef.current = e.currentTarget;
              setActiveIndex(idx);
            }}
          >
            <GalleryVisual item={item} />
            <span className="gallery-caption">{item.title}</span>
          </button>
        ))}
      </div>

      {current && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveIndex(null);
          }}
        >
          <div className="lightbox-card">
            <div className="lightbox-stage">
              <GalleryVisual item={current} />
            </div>
            <div className="lightbox-footer">
              <div>
                <h3>
                  {current.title} ({activeIndex + 1}/{items.length})
                </h3>
                <p>{current.caption}</p>
              </div>
              <div className="row">
                <button
                  type="button"
                  className="light"
                  aria-label="Previous photo"
                  onClick={() =>
                    setActiveIndex((i) => (i - 1 + items.length) % items.length)
                  }
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  className="light"
                  aria-label="Next photo"
                  onClick={() => setActiveIndex((i) => (i + 1) % items.length)}
                >
                  Next →
                </button>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setActiveIndex(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
