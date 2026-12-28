function parseFallbackSize(fullName) {
  const match = String(fullName || "").match(/^(.+?)\s+\(([^()]{1,40})\)$/);
  if (!match) return null;
  return { dishName: match[1].trim(), sizeLabel: match[2].trim() };
}

export function groupMenuDishes(menu = []) {
  const groups = [];
  const byKey = new Map();

  menu.forEach((row, index) => {
    const [category, fullName, description, price, veg, spice, details = {}] =
      row;

    let key;
    let dishName = fullName;
    let sizeLabel = "";

    if (
      details.dishKey !== undefined &&
      details.dishKey !== null &&
      typeof details.dishName === "string"
    ) {
      key = `k:${details.dishKey}`;
      dishName = details.dishName;
      sizeLabel = details.sizeLabel || "";
    } else {
      const parsed = parseFallbackSize(fullName);
      if (parsed) {
        key = `f:${category}\u0000${parsed.dishName}\u0000${description}\u0000${veg ? 1 : 0}\u0000${details.photo || ""}`;
        dishName = parsed.dishName;
        sizeLabel = parsed.sizeLabel;
      } else {
        key = `i:${index}`;
      }
    }

    const variant = {
      index,
      row,
      fullName,
      sizeLabel,
      price,
      details,
    };

    const existing = byKey.get(key);
    if (existing) {
      existing.variants.push(variant);
    } else {
      const group = {
        key,
        category,
        name: dishName,
        description,
        veg,
        spice,
        details,
        variants: [variant],
      };
      byKey.set(key, group);
      groups.push(group);
    }
  });

  // Preserve original full name for standalone dishes whose name happens to have parentheses.
  for (const group of groups) {
    if (group.variants.length === 1 && !group.variants[0].details?.dishName) {
      group.name = group.variants[0].fullName;
      group.variants[0].sizeLabel = "";
    }
  }

  return groups;
}
