import { elapsed } from "../../utils/format";

export function LiveOrders({ active, select }) {
  const orders = active
    .flatMap((v) => v.orders.map((order, i) => ({ v, order, i })))
    .sort(
      (a, b) =>
        Number(!!a.order.served) - Number(!!b.order.served) ||
        a.order.time.localeCompare(b.order.time),
    );
  if (!orders.length) return null;
  return (
    <div className="live-orders">
      <h3>Live orders</h3>
      {orders.map(({ v, order, i }) => (
        <button
          key={v.id + "-" + i}
          className="light"
          onClick={() => select(v.id)}
        >
          <b>
            Table {v.table} / {i + 1}
          </b>
          <span>
            {order.lines
              .map(
                (l) =>
                  l.qty +
                  " x " +
                  l.name +
                  (l.preference || l.spice
                    ? " (" + (l.preference || l.spice) + ")"
                    : ""),
              )
              .join(", ")}
          </span>
          <span>
            {order.time.slice(11, 16)} -{" "}
            {order.served
              ? "Served " + order.served.slice(11, 16)
              : "Open " + elapsed(order.time)}
          </span>
        </button>
      ))}
    </div>
  );
}
