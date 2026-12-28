import { SITE_SHOWCASE } from "../../data/siteShowcase";
import { useScrollReveal } from "../../hooks/useScrollReveal";

export function AboutSection({ cfg }) {
  const reveal = useScrollReveal();

  return (
    <section
      id="about"
      ref={reveal.ref}
      className={"container " + reveal.className}
    >
      <div className="about-grid">
        <div>
          <small>Our story</small>
          <h2>Warm dhaba soul, elevated for every gathering</h2>
          <p>
            At {cfg.name}, every recipe starts with whole roasted spices,
            overnight-simmered lentils, and live charcoal tandoor heat. Located
            in {cfg.area}, our kitchen brings together comforting North Indian
            favourites—from smoky kebabs and signature butter chicken to
            hand-rolled garlic naan.
          </p>
          <p>
            Whether you are dropping in for a family dinner, celebrating with
            friends, or ordering directly from your table QR, our team focuses
            on honest flavours, a spotless dining room, and attentive
            hospitality from first bite to warm gulab jamun.
          </p>
        </div>
        <div className="stat-cards">
          <div className="stat-card">
            <div className="stat-icon" aria-hidden="true">
              ★
            </div>
            <div>
              <h3>{SITE_SHOWCASE.rating} ★ Guest Rating</h3>
              <p>Loved across {SITE_SHOWCASE.reviewCount} Google reviews</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" aria-hidden="true">
              🕒
            </div>
            <div>
              <h3>{cfg.hours}</h3>
              <p>Fresh tandoor service every single day</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" aria-hidden="true">
              🔥
            </div>
            <div>
              <h3>Authentic Kitchen Craft</h3>
              <p>Whole spices, charcoal tandoor & {SITE_SHOWCASE.priceRange}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
