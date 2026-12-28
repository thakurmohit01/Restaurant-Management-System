import { Suspense, useEffect, useRef, useState } from "react";

export function LazySection({
  id,
  fallback,
  rootMargin = "80px 0px",
  children,
}) {
  const slotRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(() => {
    if (typeof window === "undefined") return false;
    return Boolean(id && window.location.hash === `#${id}`);
  });

  useEffect(() => {
    if (shouldLoad) return;

    const onHashChange = () => {
      if (id && window.location.hash === `#${id}`) {
        setShouldLoad(true);
      }
    };
    window.addEventListener("hashchange", onHashChange);

    const el = slotRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return () => window.removeEventListener("hashchange", onHashChange);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold: 0.01 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [id, rootMargin, shouldLoad]);

  return (
    <div
      ref={slotRef}
      id={shouldLoad ? undefined : id}
      className="lazy-section-slot"
    >
      {shouldLoad ? (
        <Suspense fallback={fallback}>
          <div className="lazy-section-content">{children}</div>
        </Suspense>
      ) : (
        <div role="status" aria-busy="true" aria-label="Loading section">
          {fallback}
        </div>
      )}
    </div>
  );
}
