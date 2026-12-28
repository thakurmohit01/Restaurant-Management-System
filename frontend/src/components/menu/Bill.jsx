import { money } from "../../utils/format";

export function Bill({ v, serve }) {
  return (
    <>
      <b>
        Bill #{v.id} · {money(v.total)}
      </b>
      {v.orders.map((o, i) => (
        <div key={i} className="order">
          Order {i + 1} · {o.time} ·{" "}
          {o.served
            ? "Served " + o.served.slice(11)
            : v.end
              ? "Closed"
              : "Received"}
          {o.lines.map((l, j) => (
            <div className="between" key={j}>
              <span>
                {l.qty} × {l.name}
                {l.preference || l.spice
                  ? " (" + (l.preference || l.spice) + ")"
                  : ""}
              </span>
              {money(l.qty * l.price)}
            </div>
          ))}
          {serve && !o.served && (
            <button className="light" onClick={() => serve(i)}>
              Mark served
            </button>
          )}
        </div>
      ))}
    </>
  );
}
