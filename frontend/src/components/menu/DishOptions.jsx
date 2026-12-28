import { useState } from "react";
import { money } from "../../utils/format";

export function DishOptions({ details = {} }) {
  const [sizes, setSizes] = useState(details.sizes || []);
  function update(i, j, value) {
    setSizes((prev) =>
      prev.map((row, k) =>
        k === i ? row.map((n, c) => (c === j ? value : n)) : row,
      ),
    );
  }
  return (
    <>
      <label>
        Allergy information
        <textarea
          name="allergy"
          defaultValue={details.allergy}
          maxLength={300}
          placeholder="Enter verified ingredients and cross-contact information"
        />
      </label>
      <fieldset>
        <legend>Portions</legend>
        <label>
          Size for the main price
          <input
            name="base"
            maxLength={40}
            defaultValue={details.base}
            placeholder="Regular"
            required={sizes.length > 0}
          />
        </label>
        {sizes.map(([label, price], i) => (
          <div key={i} className="portion">
            <label>
              Size
              <input
                name="size"
                required
                maxLength={40}
                value={label}
                onChange={(e) => update(i, 0, e.target.value)}
              />
            </label>
            <label>
              Price (INR)
              <input
                name="sizePrice"
                type="number"
                required
                min={1}
                max={100000}
                value={price}
                onChange={(e) => update(i, 1, e.target.value)}
              />
            </label>
            <button
              type="button"
              className="light"
              aria-label="Remove size"
              onClick={() => setSizes(sizes.filter((_, k) => k !== i))}
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          className="light"
          disabled={sizes.length >= 10}
          onClick={() => setSizes([...sizes, ["", ""]])}
        >
          Add size
        </button>
      </fieldset>
      <fieldset>
        <legend>Deal</legend>
        <label>
          Offer text
          <input
            name="offer"
            maxLength={100}
            defaultValue={details.offer}
            placeholder="Lunch special"
          />
        </label>
        <label>
          Discount on all sizes (%)
          <input
            type="number"
            min="0"
            max="99"
            name="discount"
            defaultValue={details.discount || 0}
          />
        </label>
        <p>Use 0 for no discount. Prices round to whole rupees, minimum ₹1.</p>
      </fieldset>
    </>
  );
}

export function readOptions(form) {
  const prices = form.getAll("sizePrice");
  return {
    photo: form.get("photo"),
    allergy: form.get("allergy"),
    base: form.get("base"),
    sizes: form.getAll("size").map((label, i) => [label, Number(prices[i])]),
    offer: form.get("offer"),
    discount: Number(form.get("discount")),
    hidden: form.get("hidden") === "on",
  };
}

export function Details({ details = {} }) {
  return (
    <div className="dish-details">
      {details.base && (
        <div>
          {details.base}
          {details.sizes?.map(
            ([label, price]) => " · " + label + " " + money(price),
          )}
        </div>
      )}
      {(details.offer || details.discount > 0) && (
        <strong>
          {[details.offer, details.discount ? details.discount + "% off" : ""]
            .filter(Boolean)
            .join(" · ")}
        </strong>
      )}
      <div>
        Allergens:{" "}
        {details.allergy || "Not provided. Ask staff before ordering."}
      </div>
    </div>
  );
}
