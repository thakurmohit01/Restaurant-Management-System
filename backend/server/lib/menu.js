const { getMenu } = require("../db/menu");
const { check } = require("./access");

function validateDetails(details = {}) {
  check(
    details && typeof details === "object" && !Array.isArray(details),
    "Invalid dish details",
    400,
  );
  const {
    allergy = "",
    base = "",
    sizes = [],
    offer = "",
    discount = 0,
    taste = "auto",
    photo = "",
    hidden = false,
  } = details;
  check(typeof hidden === "boolean", "Invalid visibility setting", 400);
  check(
    [allergy, base, offer].every((x) => typeof x === "string") &&
      allergy.length <= 300 &&
      base.length <= 40 &&
      offer.length <= 100,
    "Check allergy, size and offer text",
    400,
  );
  check(
    Number.isInteger(discount) && discount >= 0 && discount <= 99,
    "Discount must be 0 to 99 percent",
    400,
  );
  check(
    Array.isArray(sizes) &&
      sizes.length <= 10 &&
      (!sizes.length || base.trim()),
    "Name the standard size first",
    400,
  );
  check(
    ["auto", "sweet", "drink", "spice", "none"].includes(taste),
    "Invalid preference type",
    400,
  );
  check(
    typeof photo === "string" && /^(?:none|[a-f0-9]{64})?$/.test(photo),
    "Invalid photo",
    400,
  );
  const labels = new Set([base.trim().toLowerCase()]);
  const options = sizes.map((row) => {
    check(
      Array.isArray(row) &&
        typeof row[0] === "string" &&
        row[0].trim() &&
        row[0].length <= 40 &&
        Number.isInteger(row[1]) &&
        row[1] > 0 &&
        row[1] <= 100000,
      "Invalid size or price",
      400,
    );
    const label = row[0].trim();
    check(!labels.has(label.toLowerCase()), "Use different size names", 400);
    labels.add(label.toLowerCase());
    return [label, row[1]];
  });
  return {
    allergy: allergy.trim(),
    base: base.trim(),
    sizes: options,
    offer: offer.trim(),
    discount,
    taste,
    photo,
    hidden,
  };
}

// The browser and order handler share the same list of individually priced portions.
async function publicMenu() {
  const { menu, revision } = await getMenu();
  return {
    revision,
    menu: menu.flatMap(
      ([category, name, desc, price, veg, spice, details], dishIndex) => {
        const { allergy, base, sizes, offer, discount, taste, photo, hidden } =
          validateDetails(details);
        if (hidden) return [];
        const type =
          taste !== "auto"
            ? taste
            : /\b(tea|chai|coffee|latte|espresso|cappuccino)\b/i.test(name)
              ? "drink"
              : /\b(sweets?|desserts?|lassi|shake|milkshake|jamun|kheer|halwa|juice|cake|ice cream)\b/i.test(
                    category + " " + name,
                  )
                ? "sweet"
                : "spice";
        const choices = {
          spice: ["Normal", "Not spicy", "Mild", "Medium", "Hot", "Extra hot"],
          sweet: ["Normal", "Extra Sweet"],
          drink: ["Normal", "Extra Sweet", "Without Sugar"],
          none: [],
        }[type];
        return [[base, price], ...sizes].map(([label, original]) => {
          const cost = Math.max(
            1,
            Math.round((original * (100 - discount)) / 100),
          );
          return [
            category,
            label ? name + " (" + label + ")" : name,
            desc,
            cost,
            veg,
            spice || "",
            {
              allergy,
              offer,
              discount,
              original,
              type,
              choices,
              photo,
              dishKey: dishIndex,
              dishName: name,
              sizeLabel: label,
            },
          ];
        });
      },
    ),
  };
}

module.exports = { validateDetails, publicMenu };
