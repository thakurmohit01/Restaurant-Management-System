import { useState } from "react";
import { Bill } from "../menu/Bill";
import { PAYMENT_METHODS } from "./VisitModal";
import { money } from "../../utils/format";

export function HistoryTab({ visits, today }) {
  const [day, setDay] = useState(today);
  const rows = visits.filter((v) => (v.end || v.start).startsWith(day));
  const paid = rows.filter((v) => v.payment);
  return (
    <>
      <label>
        Closed date or active start date · IST
        <input
          type="date"
          required
          value={day}
          onChange={(e) => setDay(e.target.value || today)}
        />
      </label>
      <h3>
        {new Set(rows.map((v) => v.table)).size} tables · {rows.length} visits ·{" "}
        {rows.reduce((s, v) => s + v.orders.length, 0)} orders
      </h3>
      <p>
        {[...PAYMENT_METHODS, "Total"]
          .map(
            (m) =>
              m +
              " " +
              money(
                paid.reduce(
                  (s, v) =>
                    s + (m === "Total" || v.payment.method === m ? v.total : 0),
                  0,
                ),
              ),
          )
          .join("　")}
      </p>
      {rows.map((v) => (
        <details key={v.id}>
          <summary>
            Table {v.table} · #{v.id} ·{" "}
            {v.payment?.method || (v.end ? "Unpaid" : "Active")} ·{" "}
            {money(v.total)}
          </summary>
          <p>
            {v.start} → {v.end || "Open"}
          </p>
          <Bill v={v} />
        </details>
      ))}
    </>
  );
}
