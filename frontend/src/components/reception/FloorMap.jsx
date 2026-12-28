import { elapsed, money } from "../../utils/format";

export function FloorMap({ tables, active, pending, select, send, busy }) {
  return (
    <>
      <h3>Live floor map</h3>
      <div className="floor-map" aria-label="Live floor map">
        {tables.map((t) => {
          const v = active.find((x) => x.table === t);
          const request = pending.find((x) => x.table === t);
          const stateClass = v?.help
            ? "calling"
            : v
              ? "dining"
              : request
                ? "waiting"
                : "free";
          return (
            <div className={"place " + stateClass} key={t}>
              <div className="seats" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className={v?.help ? "tile urgent" : "tile"}>
                <small>
                  {v
                    ? v.help
                      ? "Help · " + v.help.slice(11)
                      : "Dining"
                    : request
                      ? "Approval requested"
                      : "Available"}
                </small>
                <h3>Table {t}</h3>
                {v && (
                  <strong>
                    Seated {elapsed(v.start)}
                    {v.help && " | Help requested " + elapsed(v.help) + " ago"}
                  </strong>
                )}
                {v ? (
                  <>
                    <p>
                      {v.orders.filter((o) => !o.served).length} open orders ·{" "}
                      {money(v.total)}
                    </p>
                    <button onClick={() => select(v.id)}>Orders & bill</button>
                  </>
                ) : request ? (
                  <button
                    disabled={busy}
                    onClick={() =>
                      send("staff/approve", { table: t, id: request.id })
                    }
                  >
                    Approve
                  </button>
                ) : (
                  <span>Scan QR to join</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
