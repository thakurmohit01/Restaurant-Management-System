export const money = (n) => "₹" + n.toLocaleString("en-IN");

export function elapsed(start) {
  const ms = Date.now() - Date.parse(start.replace(" ", "T") + "+05:30");
  return Math.max(0, Math.floor(ms / 60000)) + " min";
}
