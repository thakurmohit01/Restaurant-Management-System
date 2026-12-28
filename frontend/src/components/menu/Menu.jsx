import { useState } from "react";
import { DishPhoto } from "./DishPhoto";
import { Details } from "./DishOptions";
import { VegDot } from "../common/VegDot";
import { money } from "../../utils/format";

export function Menu({
  cfg,
  cart,
  update,
  choices,
  chooseTaste,
  inContainer = false,
  compact = false,
}) {
  const [filter, setFilter] = useState("All");
  const [diet, setDiet] = useState("all");
  const categories = ["All", ...new Set(cfg.menu.map((m) => m[0]))];
  const visibleItems = cfg.menu
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => {
      const [category, , , , veg] = row;
      if (filter !== "All" && category !== filter) return false;
      if (diet === "veg" && !veg) return false;
      if (diet === "nonveg" && veg) return false;
      return true;
    });

  return (
    <section id="menu" className={inContainer ? "container" : undefined}>
      <div className={inContainer ? "section-head" : undefined}>
        <small>From the kitchen</small>
        <h2>Our menu</h2>
      </div>
      <div className="menu-controls">
        <nav
          className="menu-tabs no-scrollbar"
          role="tablist"
          aria-label="Menu categories"
        >
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={c === filter}
              className={c === filter ? "" : "light"}
              onClick={() => setFilter(c)}
            >
              {c}
            </button>
          ))}
        </nav>
        <div className="diet-filter" role="group" aria-label="Dietary filter">
          <button
            type="button"
            className={diet === "all" ? "" : "light"}
            aria-pressed={diet === "all"}
            onClick={() => setDiet("all")}
          >
            All dishes
          </button>
          <button
            type="button"
            className={diet === "veg" ? "" : "light"}
            aria-pressed={diet === "veg"}
            onClick={() => setDiet("veg")}
          >
            <VegDot veg={true} decorative /> Veg
          </button>
          <button
            type="button"
            className={diet === "nonveg" ? "" : "light"}
            aria-pressed={diet === "nonveg"}
            onClick={() => setDiet("nonveg")}
          >
            <VegDot veg={false} decorative /> Non-Veg
          </button>
        </div>
      </div>
      <div className={compact ? "dishes dishes-compact" : "dishes"}>
        {visibleItems.length === 0 ? (
          <div className="menu-empty">
            <p>
              {cfg.menu.length === 0
                ? "No dishes are currently available."
                : "No matching dishes in this category for the selected dietary filter."}
            </p>
            {cfg.menu.length > 0 && (
              <button
                type="button"
                className="light"
                onClick={() => {
                  setFilter("All");
                  setDiet("all");
                }}
              >
                Show all dishes
              </button>
            )}
          </div>
        ) : (
          visibleItems.map(
            ({
              row: [category, name, description, price, veg, _spice, details],
              index: i,
            }) => (
              <article key={i}>
                <div>
                  {compact ? (
                    <div className="dish-compact-head">
                      <VegDot veg={veg} />
                      <h3>{name}</h3>
                    </div>
                  ) : (
                    <>
                      <div className="dish-meta-row">
                        <VegDot veg={veg} />
                        <small className={veg ? "green" : ""}>
                          {veg ? "Veg" : "Non-veg"} · {category}
                        </small>
                      </div>
                      <DishPhoto name={name} photo={details?.photo} />
                      <h3>{name}</h3>
                    </>
                  )}
                  <p>{description}</p>
                  {cart && details.choices.length > 0 ? (
                    <label className="spice-choice">
                      {details.type === "spice" ? "Spice level" : "Sweetness"}
                      <select
                        aria-label={
                          (details.type === "spice"
                            ? "Spice level for "
                            : "Sweetness for ") + name
                        }
                        value={choices[i]}
                        onChange={(e) => chooseTaste(i, e.target.value)}
                      >
                        {details.choices.map((level) => (
                          <option key={level}>{level}</option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                  {!compact && <Details details={details} />}
                </div>
                <div className="price">
                  <div className="price-value">
                    {details?.discount > 0 && (
                      <del>{money(details.original)}</del>
                    )}
                    <span>{money(price)}</span>
                  </div>
                  {cart &&
                    (cart[i] ? (
                      <div className="row price-qty">
                        <button className="light" onClick={() => update(i, -1)}>
                          −
                        </button>
                        <span className="price-qty-count">{cart[i]}</span>
                        <button
                          disabled={cart[i] >= 20}
                          onClick={() => update(i, 1)}
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => update(i, 1)}>Add +</button>
                    ))}
                </div>
              </article>
            ),
          )
        )}
      </div>
    </section>
  );
}
