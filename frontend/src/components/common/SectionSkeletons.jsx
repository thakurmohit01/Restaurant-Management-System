function Skel({ w, h, pill = false, dark = false, className = "", style }) {
  return (
    <span
      className={`skel${pill ? " skel-pill" : ""}${dark ? " skel-hero" : ""}${className ? " " + className : ""}`}
      style={{ width: w, height: h, ...style }}
    />
  );
}

export function SignatureSkeleton() {
  return (
    <section className="container" aria-hidden="true">
      <div className="skel-section-head">
        <Skel w="130px" h="12px" />
        <Skel w="min(280px, 72%)" h="36px" />
        <Skel w="min(440px, 90%)" h="15px" />
      </div>
      <div className="signature-grid">
        {[0, 1, 2, 3].map((i) => (
          <div className="skel-sig-card" key={i}>
            <span className="skel skel-sig-media" />
            <div className="skel-sig-body">
              <Skel w="72%" h="20px" />
              <Skel w="95%" h="13px" />
              <Skel w="70%" h="13px" />
              <div
                className="skel-row"
                style={{ justifyContent: "space-between", marginTop: 8 }}
              >
                <Skel w="58px" h="16px" />
                <Skel w="68px" h="12px" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function MenuSectionSkeleton() {
  return (
    <section className="container" aria-hidden="true">
      <div className="skel-section-head">
        <Skel w="126px" h="12px" />
        <Skel w="min(220px, 64%)" h="36px" />
      </div>
      <div className="menu-controls">
        <div className="skel-row">
          <Skel w="64px" h="40px" pill />
          <Skel w="108px" h="40px" pill />
          <Skel w="84px" h="40px" pill />
          <Skel w="78px" h="40px" pill />
          <Skel w="112px" h="40px" pill />
        </div>
        <div className="skel-row">
          <Skel w="96px" h="36px" pill />
          <Skel w="74px" h="36px" pill />
          <Skel w="98px" h="36px" pill />
        </div>
      </div>
      <div className="dishes dishes-compact">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div className="skel-compact-card" key={i}>
            <div className="skel-dish-info">
              <Skel w="62%" h="20px" />
              <Skel w="88%" h="13px" />
            </div>
            <Skel w="52px" h="18px" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function AboutSkeleton() {
  return (
    <section className="container" aria-hidden="true">
      <div className="about-grid">
        <div className="skel-stack" style={{ gap: 12 }}>
          <Skel w="96px" h="12px" />
          <Skel w="min(420px, 90%)" h="38px" />
          <Skel w="min(340px, 78%)" h="38px" />
          <Skel w="100%" h="14px" />
          <Skel w="94%" h="14px" />
          <Skel w="82%" h="14px" />
          <div className="skel-spacer-sm" />
          <Skel w="96%" h="14px" />
          <Skel w="88%" h="14px" />
        </div>
        <div className="stat-cards">
          {[0, 1, 2].map((i) => (
            <div className="stat-card" key={i}>
              <Skel
                w="48px"
                h="48px"
                style={{ borderRadius: 14, flexShrink: 0 }}
              />
              <div className="skel-stack" style={{ flex: 1 }}>
                <Skel w="68%" h="18px" />
                <Skel w="88%" h="13px" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BookingSkeleton() {
  return (
    <section className="booking-band" aria-hidden="true">
      <div className="container">
        <div className="skel-section-head">
          <Skel w="110px" h="12px" dark />
          <Skel w="min(240px, 66%)" h="38px" dark />
          <Skel w="min(420px, 88%)" h="15px" dark />
        </div>
        <div className="booking-card">
          <div className="booking-grid">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div className="skel-stack" key={i}>
                <Skel w="110px" h="13px" />
                <Skel w="100%" h="46px" style={{ borderRadius: 12 }} />
              </div>
            ))}
            <div className="booking-field full skel-stack">
              <Skel w="150px" h="13px" />
              <Skel w="100%" h="88px" style={{ borderRadius: 12 }} />
            </div>
          </div>
          <div className="skel-spacer-md" />
          <Skel w="180px" h="46px" pill />
        </div>
      </div>
    </section>
  );
}

export function GallerySkeleton() {
  return (
    <section className="container" aria-hidden="true">
      <div className="skel-section-head">
        <Skel w="150px" h="12px" />
        <Skel w="min(240px, 66%)" h="36px" />
        <Skel w="min(280px, 75%)" h="14px" />
      </div>
      <div className="gallery-grid">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div className="skel-gallery-tile" key={i}>
            <span className="skel skel-gallery-fill" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function ReviewsSkeleton() {
  return (
    <section className="container" aria-hidden="true">
      <div className="skel-section-head">
        <Skel w="96px" h="12px" />
        <Skel w="min(260px, 70%)" h="36px" />
      </div>
      <div className="reviews-summary">
        <div className="rating-big">
          <Skel w="64px" h="44px" />
          <div className="skel-stack">
            <Skel w="110px" h="16px" />
            <Skel w="140px" h="14px" />
          </div>
        </div>
        <div className="highlight-pills">
          {[0, 1, 2, 3].map((i) => (
            <Skel key={i} w="112px" h="30px" pill />
          ))}
        </div>
      </div>
      <div className="reviews-grid">
        {[0, 1, 2].map((i) => (
          <div className="review-card skel-stack" style={{ gap: 12 }} key={i}>
            <Skel w="96px" h="16px" />
            <Skel w="100%" h="14px" />
            <Skel w="92%" h="14px" />
            <Skel w="74%" h="14px" />
            <div className="review-meta">
              <Skel w="90px" h="13px" />
              <Skel w="70px" h="11px" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function VisitSkeleton() {
  return (
    <section className="container" aria-hidden="true">
      <div className="skel-section-head">
        <Skel w="84px" h="12px" />
        <Skel w="min(240px, 66%)" h="36px" />
      </div>
      <div className="visit-grid">
        <div className="visit-card skel-stack" style={{ gap: 16 }}>
          <Skel w="180px" h="24px" />
          {[0, 1, 2, 3].map((i) => (
            <div className="skel-stack" key={i}>
              <Skel w="80px" h="11px" />
              <Skel w="85%" h="15px" />
            </div>
          ))}
          <div className="skel-row" style={{ marginTop: 8 }}>
            <Skel w="140px" h="44px" pill />
            <Skel w="104px" h="44px" pill />
          </div>
        </div>
        <div className="visit-map">
          <span
            className="skel"
            style={{ width: "100%", height: "320px", borderRadius: 0 }}
          />
        </div>
      </div>
    </section>
  );
}

export function FooterSkeleton() {
  return (
    <footer className="site-footer" aria-hidden="true">
      <div className="container">
        <div className="footer-grid">
          <div className="skel-stack" style={{ gap: 10 }}>
            <Skel w="118px" h="24px" dark />
            <Skel w="92%" h="13px" dark />
            <Skel w="78%" h="13px" dark />
          </div>
          <div className="skel-stack" style={{ gap: 10 }}>
            <Skel w="90px" h="20px" dark />
            <Skel w="82%" h="13px" dark />
            <Skel w="72%" h="13px" dark />
            <Skel w="68%" h="13px" dark />
          </div>
          <div className="skel-stack" style={{ gap: 10 }}>
            <Skel w="140px" h="20px" dark />
            <Skel w="88%" h="13px" dark />
            <Skel w="70%" h="13px" dark />
          </div>
        </div>
      </div>
    </footer>
  );
}
