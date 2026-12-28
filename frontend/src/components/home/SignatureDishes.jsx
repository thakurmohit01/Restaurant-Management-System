import { SITE_SHOWCASE } from "../../data/siteShowcase";
import { useScrollReveal } from "../../hooks/useScrollReveal";
import { DishPhoto } from "../menu/DishPhoto";
import { VegDot } from "../common/VegDot";
import { money } from "../../utils/format";

export function SignatureDishes({ cfg }) {
  const reveal = useScrollReveal();
  const featured = cfg.menu.slice(0, 4);
  if (!featured.length) return null;

  return (
    <section
      id="signature"
      ref={reveal.ref}
      className={"container " + reveal.className}
    >
      <div className="section-head">
        <small>Most loved by guests</small>
        <h2>Signature dishes</h2>
        <p>
          Slow-simmered gravies, smoky tandoor plates, and comforting breads
          crafted fresh for every table.
        </p>
      </div>
      <div className="signature-grid">
        {featured.map(
          ([category, name, desc, price, veg, _spice, details], i) => (
            <div className="signature-card" key={name + i}>
              <div className="signature-media">
                <DishPhoto name={name} photo={details?.photo} />
                <span className="signature-ribbon">
                  {SITE_SHOWCASE.signatureBadges[i] || category}
                </span>
              </div>
              <div className="signature-body">
                <div className="signature-title-row">
                  <h3>{name}</h3>
                  <VegDot veg={veg} />
                </div>
                <p>{desc}</p>
                <div className="signature-footer">
                  <small>{category}</small>
                  <span>{money(price)}</span>
                </div>
              </div>
            </div>
          ),
        )}
      </div>
    </section>
  );
}
