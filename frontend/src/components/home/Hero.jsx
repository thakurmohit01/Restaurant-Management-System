import { SITE_SHOWCASE } from "../../data/siteShowcase";

export function Hero({ cfg }) {
  const telHref = "tel:" + cfg.phone.replaceAll(" ", "");
  const mapsHref =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(`${cfg.name} ${cfg.address}`);

  return (
    <>
      <section className="zaika-hero" aria-label="Welcome">
        {/* REPLACE IMAGE with restaurant photography as desired */}
        <img
          src="/feast.webp"
          alt="Signature butter chicken, charred garlic naan, and saffron rice spread"
          className="zaika-hero-bg"
          fetchPriority="high"
        />
        <div className="zaika-hero-overlay" aria-hidden="true" />
        <div className="zaika-hero-content">
          <div className="hero-badges">
            <a className="hero-badge" href="#reviews">
              <span className="hero-badge-star">★</span> {SITE_SHOWCASE.rating}{" "}
              · {SITE_SHOWCASE.reviewCount} Google reviews
            </a>
            <span className="hero-badge">
              <span className="hero-pulse-dot" aria-hidden="true" />
              {cfg.hours}
            </span>
          </div>
          <span className="hero-overline">{SITE_SHOWCASE.cuisine}</span>
          <h1>{cfg.name}</h1>
          <p className="hero-tagline">{SITE_SHOWCASE.tagline}</p>
          <p className="hero-copy">
            Charred garlic naan, slow-cooked dal makhani, and warm Indian
            hospitality in {cfg.area}. Dining from {SITE_SHOWCASE.priceRange}.
          </p>
          <div className="hero-ctas">
            <a className="button button-turmeric" href="#booking">
              Book a Table
            </a>
            <a className="button hero-btn-outline" href="#menu">
              Explore Menu
            </a>
            <a className="button hero-btn-outline" href={telHref}>
              Call Now
            </a>
            <a
              className="button hero-btn-outline"
              href={mapsHref}
              target="_blank"
              rel="noreferrer"
            >
              Get Directions
            </a>
          </div>
        </div>
      </section>
      <div className="qr-banner">
        ✺ Dining in with us? Scan the QR card at your table to order directly
        from your phone.
      </div>
    </>
  );
}
