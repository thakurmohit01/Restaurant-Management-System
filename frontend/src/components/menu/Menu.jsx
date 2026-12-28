import { useMemo, useState } from "react";
import { DishPhoto } from "./DishPhoto";
import { Details } from "./DishOptions";
import { VegDot } from "../common/VegDot";
import { money } from "../../utils/format";
import { groupMenuDishes } from "../../utils/menuGroups";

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
  const [selectedSizes, setSelectedSizes] = useState({});

  const dishes = useMemo(() => groupMenuDishes(cfg.menu), [cfg.menu]);
  const categories = useMemo(
    () => ["All", ...new Set(dishes.map((d) => d.category))],
    [dishes],
  );
  const visibleDishes = dishes.filter((dish) => {
    if (filter !== "All" && dish.category !== filter) return false;
    if (diet === "veg" && !dish.veg) return false;
    if (diet === "nonveg" && dish.veg) return false;
    return true;
  });

  function selectSize(dish, nextPos) {
    const prevPos = selectedSizes[dish.key] ?? 0;
    const prevVariant = dish.variants[prevPos] || dish.variants[0];
    const nextVariant = dish.variants[nextPos] || dish.variants[0];
    setSelectedSizes((prev) => ({ ...prev, [dish.key]: nextPos }));

    // Carry over taste preference when switching sizes before adding to cart.
    if (
      cart &&
      chooseTaste &&
      choices &&
      !cart[prevVariant.index] &&
      !cart[nextVariant.index] &&
      choices[prevVariant.index] &&
      nextVariant.details.choices?.includes(choices[prevVariant.index])
    ) {
      chooseTaste(nextVariant.index, choices[prevVariant.index]);
    }
  }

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
        {visibleDishes.length === 0 ? (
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
          visibleDishes.map((dish) => {
            const rawPos = selectedSizes[dish.key] ?? 0;
            const activePos = rawPos < dish.variants.length ? rawPos : 0;
            const active = dish.variants[activePos];
            const hasSizes = dish.variants.length > 1;
            const i = active.index;
            const price = active.price;
            const details = active.details;
            const otherSizesInCart =
              cart && hasSizes
                ? dish.variants.filter(
                    (v, pos) => pos !== activePos && cart[v.index] > 0,
                  )
                : [];

            return (
              <article key={dish.key}>
                <div>
                  {compact ? (
                    <div className="dish-compact-head">
                      <VegDot veg={dish.veg} />
                      <h3>{dish.name}</h3>
                    </div>
                  ) : (
                    <>
                      <div className="dish-meta-row">
                        <VegDot veg={dish.veg} />
                        <small className={dish.veg ? "green" : ""}>
                          {dish.veg ? "Veg" : "Non-veg"} · {dish.category}
                        </small>
                      </div>
                      <DishPhoto name={dish.name} photo={details?.photo} />
                      <h3>{dish.name}</h3>
                    </>
                  )}
                  <p>{dish.description}</p>
                  {(hasSizes || (cart && details.choices?.length > 0)) && (
                    <div
                      className={
                        compact
                          ? "dish-selectors dish-selectors-compact"
                          : "dish-selectors"
                      }
                    >
                      {hasSizes && (
                        <label className="spice-choice">
                          Size
                          <select
                            aria-label={"Size for " + dish.name}
                            value={activePos}
                            onChange={(e) =>
                              selectSize(dish, Number(e.target.value))
                            }
                          >
                            {dish.variants.map((variant, pos) => (
                              <option key={variant.index} value={pos}>
                                {variant.sizeLabel || "Regular"}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      {cart && details.choices?.length > 0 ? (
                        <label className="spice-choice">
                          {details.type === "spice"
                            ? "Spice level"
                            : "Sweetness"}
                          <select
                            aria-label={
                              (details.type === "spice"
                                ? "Spice level for "
                                : "Sweetness for ") + dish.name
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
                    </div>
                  )}
                  {otherSizesInCart.length > 0 && (
                    <p className="dish-other-cart">
                      Also in cart:{" "}
                      {otherSizesInCart
                        .map((v) => `${cart[v.index]} × ${v.sizeLabel}`)
                        .join(", ")}
                    </p>
                  )}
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
            );
          })
        )}
      </div>
    </section>
  );
}
