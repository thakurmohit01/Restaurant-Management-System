import { SITE_SHOWCASE } from "../../data/siteShowcase";

export function Footer({ cfg }) {
  const telHref = "tel:" + cfg.phone.replaceAll(" ", "");

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h3>✺ {cfg.name}</h3>
            <p>
              {SITE_SHOWCASE.tagline}. Warm tandoor classics, slow-cooked
              curries, and welcoming dining in {cfg.area}.
            </p>
          </div>
          <div>
            <h3>Explore</h3>
            <div className="footer-links">
              <a href="#menu">Menu</a>
              <a href="#booking">Book a Table</a>
              <a href="#about">Our Story</a>
              <a href="#gallery">Gallery</a>
              <a href="#reviews">Reviews</a>
              <a href="#visit">Contact</a>
              <a href="/reception">Reception</a>
              <a href="/admin">Admin</a>
            </div>
          </div>
          <div>
            <h3>Hours & Contact</h3>
            <p>{cfg.address}</p>
            <p>{cfg.hours}</p>
            <a href={telHref}>{cfg.phone}</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {cfg.name}. All rights reserved.
          </span>
          <span>{SITE_SHOWCASE.demoAttribution}</span>
        </div>
      </div>
    </footer>
  );
}
