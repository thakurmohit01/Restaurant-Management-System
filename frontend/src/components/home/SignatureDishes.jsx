import { SITE_SHOWCASE } from "../../data/siteShowcase";
import { useScrollReveal } from "../../hooks/useScrollReveal";
import { DishPhoto } from "../menu/DishPhoto";
import { VegDot } from "../common/VegDot";
import { money } from "../../utils/format";
import { groupMenuDishes } from "../../utils/menuGroups";

export function SignatureDishes({ cfg }) {
  const reveal = useScrollReveal();
  const featured = groupMenuDishes(cfg.menu).slice(0, 4);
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
        {featured.map((dish, i) => {
          const base = dish.variants[0];
          const minPrice = Math.min(...dish.variants.map((v) => v.price));
          return (
            <div className="signature-card" key={dish.key}>
              <div className="signature-media">
                <DishPhoto name={dish.name} photo={base.details?.photo} />
                <span className="signature-ribbon">
                  {SITE_SHOWCASE.signatureBadges[i] || dish.category}
                </span>
              </div>
              <div className="signature-body">
                <div className="signature-title-row">
                  <h3>{dish.name}</h3>
                  <VegDot veg={dish.veg} />
                </div>
                <p>{dish.description}</p>
                <div className="signature-footer">
                  <small>{dish.category}</small>
                  <span>
                    {dish.variants.length > 1
                      ? `From ${money(minPrice)}`
                      : money(base.price)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
