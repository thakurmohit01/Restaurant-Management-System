export function VegDot({ veg, decorative = false }) {
  if (decorative) {
    return (
      <span
        className={"veg-dot " + (veg ? "is-veg" : "is-nonveg")}
        aria-hidden="true"
      />
    );
  }
  return (
    <span
      className={"veg-dot " + (veg ? "is-veg" : "is-nonveg")}
      role="img"
      aria-label={veg ? "Vegetarian" : "Non-vegetarian"}
      title={veg ? "Vegetarian" : "Non-vegetarian"}
    />
  );
}
