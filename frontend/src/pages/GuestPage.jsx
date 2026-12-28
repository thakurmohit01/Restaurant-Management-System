import { useState } from "react";
import { Brand } from "../components/common/Brand";
import { Dialog } from "../components/common/Dialog";
import { Menu } from "../components/menu/Menu";
import { Bill } from "../components/menu/Bill";
import { money } from "../utils/format";

export function GuestPage({
  cfg,
  data: { status, v },
  table,
  send,
  message,
  busy,
}) {
  const empty = () => cfg.menu.map(() => 0);
  const defaults = () => cfg.menu.map((row) => row[6].choices[0] || "");
  const [choices, setChoices] = useState(defaults);
  const [cart, setCart] = useState(empty);
  const [modal, setModal] = useState("");
  const total = cart.reduce((s, n, i) => s + n * cfg.menu[i][3], 0);

  function update(i, d) {
    setCart((prev) =>
      prev.map((n, j) => (j === i ? Math.min(20, Math.max(0, n + d)) : n)),
    );
  }

  function order() {
    send(
      "guest/order",
      {
        table,
        visit: v.id,
        revision: cfg.revision,
        items: cart,
        choices,
        sequence: v.orders.length,
      },
      () => {
        setCart(empty());
        setChoices(defaults());
        setModal("");
      },
      "Order received",
    );
  }

  return (
    <>
      <div className="phulkari-top-trim" aria-hidden="true" />
      <header className="app-header">
        <div className="app-header-inner">
          <Brand cfg={cfg} />
          <span className="app-header-badge">
            <b>Table {table}</b>
          </span>
        </div>
      </header>
      <div className="app-content">
        {v ? (
          <div className="strip">
            <button
              disabled={busy || !!v.help}
              onClick={() => send("guest/help", { table, visit: v.id })}
            >
              {v.help ? "Help requested ✓" : "Request help"}
            </button>{" "}
            <button className="light" onClick={() => setModal("bill")}>
              Bill · {money(v.total)}
            </button>
          </div>
        ) : (
          <section className="card">
            <small>Table {table}</small>
            {status === "ended" ? (
              <>
                <h2>Visit or request ended</h2>Scan the table QR again for a new
                visit.
              </>
            ) : status === "taken" ? (
              <>
                <h2>Table in use</h2>Ordering is locked to the first browser and
                its network address.
              </>
            ) : (
              <>
                <h2>Wait for approval</h2>Reception has been notified. Ordering
                will unlock here automatically.
              </>
            )}
          </section>
        )}
        <Menu
          cfg={cfg}
          cart={v ? cart : null}
          update={update}
          choices={choices}
          chooseTaste={(i, value) =>
            setChoices((old) => old.map((x, j) => (i === j ? value : x)))
          }
        />
        {total > 0 && (
          <button className="dock" onClick={() => setModal("review")}>
            Review order · {money(total)}
          </button>
        )}
        {modal && (
          <Dialog close={() => setModal("")} error={message}>
            {modal === "bill" ? (
              <Bill v={v} />
            ) : (
              <>
                <h3>Your order</h3>
                {cart.map(
                  (n, i) =>
                    n > 0 && (
                      <p key={i}>
                        {n} × {cfg.menu[i][1]}
                        {choices[i] ? " (" + choices[i] + ")" : ""} ·{" "}
                        {money(n * cfg.menu[i][3])}
                      </p>
                    ),
                )}
                <button disabled={busy} onClick={order}>
                  Place order
                </button>
              </>
            )}
          </Dialog>
        )}
      </div>
    </>
  );
}
