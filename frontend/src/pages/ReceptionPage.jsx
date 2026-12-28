import { useState } from "react";
import { Brand } from "../components/common/Brand";
import { Tabs } from "../components/common/Tabs";
import {
  ReceptionAlerts,
  enableSound,
} from "../components/reception/ReceptionAlerts";
import { LiveOrders } from "../components/reception/LiveOrders";
import { FloorMap } from "../components/reception/FloorMap";
import { VisitModal } from "../components/reception/VisitModal";
import { HistoryTab } from "../components/reception/HistoryTab";
import { ReportsTab } from "../components/reception/ReportsTab";
import { TableQrTab } from "../components/reception/TableQrTab";
import { useLockoutTimer } from "../hooks/useLockoutTimer";

export function ReceptionPage({ live, cfg, data, send, message, busy }) {
  const [tab, setTab] = useState("Tables");
  const [selected, select] = useState(null);
  const lockout = useLockoutTimer("kesari-lockout-staff");

  if (!data) {
    const locked = lockout.secondsLeft > 0;
    return (
      <>
        <div className="phulkari-top-trim" aria-hidden="true" />
        <div className="app-content">
          <section className="card">
            <Brand cfg={cfg} />
            <h2>Reception sign in</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (locked) return;
                enableSound();
                send(
                  "login",
                  { password: e.currentTarget.elements.password.value },
                  lockout.clearLockout,
                  undefined,
                  (err) => {
                    if (err.retryAfter) lockout.startLockout(err.retryAfter);
                  },
                );
              }}
            >
              <label>
                Password
                <input
                  type="password"
                  autoComplete="current-password"
                  name="password"
                  disabled={locked}
                  required
                />
              </label>
              {locked && (
                <p role="alert" className="lockout-notice">
                  Too many wrong passwords. Try again in {lockout.formatted}.
                </p>
              )}
              <button disabled={busy || locked}>
                {locked ? `Wait ${lockout.formatted}` : "Sign in"}
              </button>
            </form>
          </section>
        </div>
      </>
    );
  }

  const active = data.visits.filter((v) => !v.end);
  const current = active.find((v) => v.id === selected);
  const tableCount = data.tables || cfg.tables;
  const tables = Array.from({ length: tableCount }, (_, i) => i + 1);

  return (
    <>
      <div className="phulkari-top-trim" aria-hidden="true" />
      <header className="app-header">
        <div className="app-header-inner">
          <Brand cfg={cfg} />
          <span className="app-header-badge">Reception</span>
          <button className="light" onClick={() => send("staff/logout", {})}>
            Sign out
          </button>
        </div>
      </header>
      <div className="app-content">
        <section>
          <Tabs
            choices={["Tables", "History", "Reports", "Table QR"]}
            value={tab}
            onChange={setTab}
          />
          <ReceptionAlerts
            restaurantName={cfg.name}
            active={active}
            select={select}
            pending={data.pending}
            send={send}
            busy={busy}
          />
          <h2>{tab}</h2>
          {tab === "Tables" && (
            <>
              <p>
                {active.length} active ·{" "}
                {active.reduce(
                  (n, v) => n + v.orders.filter((o) => !o.served).length,
                  0,
                )}{" "}
                open orders ·{" "}
                {live ? "Live updates" : "Checking every 3 seconds"}
              </p>
              <LiveOrders active={active} select={select} />
              <FloorMap
                tables={tables}
                active={active}
                pending={data.pending}
                select={select}
                send={send}
                busy={busy}
              />
            </>
          )}
          {tab === "History" && <HistoryTab {...data} />}
          {tab === "Reports" && <ReportsTab today={data.today} />}
          {tab === "Table QR" && <TableQrTab cfg={cfg} tables={tables} />}
        </section>
        {current && (
          <VisitModal
            key={current.id + "-" + current.total}
            v={current}
            close={() => select(null)}
            send={send}
            message={message}
            busy={busy}
          />
        )}
      </div>
    </>
  );
}
