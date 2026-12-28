import { SITE_SHOWCASE } from "../../data/siteShowcase";
import { useScrollReveal } from "../../hooks/useScrollReveal";

export function VisitSection({ cfg }) {
  const reveal = useScrollReveal();
  const telHref = "tel:" + cfg.phone.replaceAll(" ", "");
  const query = encodeURIComponent(`${cfg.name} ${cfg.address}`);
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${query}`;
  const mapsEmbed = `https://www.google.com/maps?q=${query}&output=embed`;

  return (
    <section
      id="visit"
      ref={reveal.ref}
      className={"container " + reveal.className}
    >
      <div className="section-head">
        <small>Come by</small>
        <h2>Visit {cfg.name}</h2>
      </div>
      <div className="visit-grid">
        <div className="visit-card">
          <div>
            <h3>{cfg.area}</h3>
            <div className="visit-list">
              <div className="visit-item">
                <strong>Address</strong>
                <span>{cfg.address}</span>
              </div>
              <div className="visit-item">
                <strong>Hours</strong>
                <span>{cfg.hours}</span>
              </div>
              <div className="visit-item">
                <strong>Price range</strong>
                <span>{SITE_SHOWCASE.priceRange}</span>
              </div>
              <div className="visit-item">
                <strong>Phone</strong>
                <a href={telHref}>{cfg.phone}</a>
              </div>
            </div>
          </div>
          <div className="row">
            <a
              className="button button-turmeric"
              href={mapsLink}
              target="_blank"
              rel="noreferrer"
            >
              Get Directions
            </a>
            <a className="button light" href={telHref}>
              Call Us
            </a>
          </div>
        </div>
        <div className="visit-map">
          {reveal.visible ? (
            <iframe
              title={`Map showing ${cfg.name}`}
              src={mapsEmbed}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="visit-map-placeholder">Map loads on scroll…</div>
          )}
        </div>
      </div>
    </section>
  );
}
