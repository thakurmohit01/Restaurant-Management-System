import { useState } from "react";
import { Dialog } from "../common/Dialog";
import { ThemedSelect } from "../common/ThemedSelect";
import { Bill } from "../menu/Bill";
import { money } from "../../utils/format";

export const PAYMENT_METHODS = ["Cash", "UPI", "Other"];

export function VisitModal({ v, close, send, message, busy }) {
  const [mode, setMode] = useState("");
  const [method, setMethod] = useState("");
  const pay = mode === "pay";

  function action(name, extra = {}) {
    send("staff/" + name, { table: v.table, id: v.id, ...extra }, close);
  }

  function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (mode) {
      action(mode, {
        method: fields.method,
        amount: v.total,
      });
    }
  }

  return (
    <Dialog close={close} error={message}>
      <h3>
        Table {v.table} · {money(v.total)}
      </h3>
      <p>
        Visit #{v.id} · {v.start}
      </p>
      {mode ? (
        <form key={mode} onSubmit={submit}>
          {pay ? (
            <>
              <Bill v={v} />
              <p className="between">
                <strong>Total payable</strong>
                <strong data-testid="payment-total">{money(v.total)}</strong>
              </p>
              <p>Confirm only after collecting payment.</p>
              <ThemedSelect
                name="method"
                required
                ariaLabel="Payment method"
                placeholder="Payment method"
                value={method}
                options={PAYMENT_METHODS}
                onChange={(val) => setMethod(val)}
              />
            </>
          ) : (
            <p>End this visit without recording payment?</p>
          )}
          <button disabled={busy}>
            {pay ? "Confirm paid" : "Confirm unpaid close"}
          </button>
        </form>
      ) : (
        <>
          {v.help && (
            <button onClick={() => action("resolve")}>
              Resolve help request
            </button>
          )}
          <Bill v={v} serve={(order) => action("serve", { order })} />
          {v.total > 0 && (
            <button onClick={() => setMode("pay")}>Record payment</button>
          )}
          <button className="light" onClick={() => setMode("close")}>
            Close unpaid
          </button>
        </>
      )}
    </Dialog>
  );
}
