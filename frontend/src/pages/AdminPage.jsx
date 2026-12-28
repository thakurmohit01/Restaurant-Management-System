import { useState, useEffect } from "react";
import { Brand } from "../components/common/Brand";
import { LoadingScreen } from "../components/common/LoadingScreen";
import { VegDot } from "../components/common/VegDot";
import { DishPhoto } from "../components/menu/DishPhoto";
import { Details, readOptions } from "../components/menu/DishOptions";
import { DishEditorModal } from "../components/admin/DishEditorModal";
import { api } from "../api/client";
import { money } from "../utils/format";
import { clearCachedConfig, writeCachedConfig } from "../utils/configStorage";
import { useLockoutTimer } from "../hooks/useLockoutTimer";

export function AdminPage() {
  const [cfg, setCfg] = useState(null);
  const [data, setData] = useState(undefined);
  const [index, edit] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const lockout = useLockoutTimer("kesari-lockout-admin");

  async function run(fn) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
      if (e.retryAfter) lockout.startLockout(e.retryAfter);
    } finally {
      setBusy(false);
    }
  }

  function loadInitial() {
    run(async () => {
      const [config, menuData] = await Promise.all([
        api("config"),
        api("manage/menu"),
      ]);
      writeCachedConfig(config);
      setCfg(config);
      document.title = config.name + " · Menu admin";
      setData(menuData);
    });
  }

  useEffect(() => {
    loadInitial();
  }, []);

  const menu = data?.menu || [];
  const tableCount = data?.tables ?? cfg?.tables ?? 12;
  const hiddenCount = menu.filter((row) => row[6]?.hidden).length;

  function publish(rows, statusText) {
    run(async () => {
      const result = await api("manage/menu", {
        menu: rows,
        revision: data.revision,
      });
      setData((prev) => (result ? { ...prev, ...result } : null));
      edit(null);
      if (result) {
        clearCachedConfig();
        setNotice(
          statusText || "Menu saved. Changes are live for new page loads.",
        );
      }
    });
  }

  function updateTables(nextCount, statusText) {
    run(async () => {
      const result = await api("manage/tables", { tables: nextCount });
      if (!result) {
        setData(null);
        return;
      }
      setData((prev) => ({ ...prev, tables: result.tables }));
      clearCachedConfig();
      setNotice(
        statusText ||
          `Floor updated to ${result.tables} ${result.tables === 1 ? "table" : "tables"}. QR codes are ready in Reception.`,
      );
    });
  }

  function toggleHidden(i) {
    const nextHidden = !menu[i][6]?.hidden;
    const rows = menu.map((row, idx) =>
      idx === i
        ? [
            row[0],
            row[1],
            row[2],
            row[3],
            row[4],
            row[5] || "",
            { ...(row[6] || {}), hidden: nextHidden },
          ]
        : row,
    );
    publish(
      rows,
      nextHidden
        ? `${menu[i][1]} hidden from guest menu.`
        : `${menu[i][1]} is visible on guest menu again.`,
    );
  }

  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (e.currentTarget.querySelector("input[type=file]:disabled")) return;
    const rows = menu.slice();
    rows[index] = [
      form.get("category"),
      form.get("dish"),
      form.get("description"),
      Number(form.get("price")),
      form.get("diet") === "veg",
      "",
      readOptions(form),
    ];
    publish(rows);
  }

  if (!cfg || data === undefined) {
    if (error) {
      return (
        <>
          <div className="phulkari-top-trim" aria-hidden="true" />
          <div className="app-content">
            <section className="card">
              <h2>Unable to connect</h2>
              <p role="alert">{error}</p>
              <button onClick={loadInitial}>Retry</button>
            </section>
          </div>
        </>
      );
    }
    return <LoadingScreen variant="admin" />;
  }

  if (!data) {
    const locked = lockout.secondsLeft > 0;
    return (
      <>
        <div className="phulkari-top-trim" aria-hidden="true" />
        <div className="app-content">
          <section className="card">
            <Brand cfg={cfg} />
            <h2>Admin sign in</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (locked) return;
                const password = e.currentTarget.elements.password.value;
                run(async () => {
                  await api("manage/login", { password });
                  lockout.clearLockout();
                  setData(await api("manage/menu"));
                });
              }}
            >
              <label>
                Admin password
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  disabled={locked}
                  required
                />
              </label>
              {locked ? (
                <p role="alert" className="lockout-notice">
                  Too many wrong passwords. Try again in {lockout.formatted}.
                </p>
              ) : (
                error && <p role="alert">{error}</p>
              )}
              <button disabled={busy || locked}>
                {locked ? `Wait ${lockout.formatted}` : "Sign in"}
              </button>
            </form>
            <p>
              <a href="/reception">Reception sign in</a>
            </p>
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="phulkari-top-trim" aria-hidden="true" />
      <header className="app-header">
        <div className="app-header-inner">
          <Brand cfg={cfg} />
          <span className="app-header-badge">Menu & Tables Admin</span>
          <a href="/reception">Reception</a>
          <button
            className="light"
            onClick={() =>
              run(async () => {
                await api("manage/logout", {});
                setData(null);
              })
            }
          >
            Sign out
          </button>
        </div>
      </header>
      <div className="app-content">
        <section>
          <small>
            Administration · {tableCount}{" "}
            {tableCount === 1 ? "table" : "tables"} · {menu.length} dishes
            {hiddenCount > 0 ? ` (${hiddenCount} hidden)` : ""}
          </small>
          <div className="tile tables-bar">
            <div>
              <h3>Tables ({tableCount})</h3>
              <p>
                Tables 1 – {tableCount} are active. New tables appear live in
                Reception and Table QR.
              </p>
            </div>
            <div className="tables-controls">
              <button
                type="button"
                disabled={busy || tableCount >= 200}
                onClick={() =>
                  updateTables(
                    tableCount + 1,
                    `Table ${tableCount + 1} added. Its QR code is ready in Reception.`,
                  )
                }
              >
                + Add table
              </button>
              <button
                type="button"
                className="light"
                disabled={busy || tableCount <= 1}
                onClick={() =>
                  updateTables(tableCount - 1, `Removed Table ${tableCount}.`)
                }
              >
                − Remove last
              </button>
              <form
                className="tables-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = Number(e.currentTarget.elements.tables.value);
                  updateTables(value);
                }}
              >
                <input
                  type="number"
                  name="tables"
                  aria-label="Total tables"
                  min="1"
                  max="200"
                  required
                  key={tableCount}
                  defaultValue={tableCount}
                />
                <button className="light" disabled={busy}>
                  Set count
                </button>
              </form>
            </div>
          </div>
          <div className="between">
            <h2>Menu</h2>
            <button
              onClick={() => {
                setError("");
                edit(menu.length);
              }}
            >
              Add dish
            </button>
          </div>
          <p>
            Changes apply to new orders. Existing bills keep their original
            prices. Hide dishes temporarily when a chef or ingredient is
            unavailable.
          </p>
          {notice && <p role="status">{notice}</p>}
          {error && index === null && <p role="alert">{error}</p>}
          <div className="dishes">
            {menu.map(
              ([category, name, desc, price, veg, _spice, details], i) => {
                const isHidden = Boolean(details?.hidden);
                return (
                  <article key={i} className={isHidden ? "dish-hidden" : ""}>
                    <div>
                      <div className="dish-meta-row">
                        <VegDot veg={veg} />
                        <small className={veg ? "green" : ""}>
                          {category} · {veg ? "Veg" : "Non-veg"}
                          {isHidden && (
                            <span className="hidden-badge">Hidden</span>
                          )}
                        </small>
                      </div>
                      <DishPhoto name={name} photo={details?.photo} />
                      <h3>{name}</h3>
                      <p>{desc}</p>
                      <Details details={details} />
                    </div>
                    <div className="price">
                      <div className="price-value">
                        <span>{money(price)}</span>
                      </div>
                      <div className="admin-actions">
                        <button
                          className="light"
                          disabled={busy}
                          onClick={() => toggleHidden(i)}
                        >
                          {isHidden ? "Show" : "Hide"}
                        </button>
                        <button
                          className="light"
                          disabled={busy}
                          onClick={() => {
                            setError("");
                            edit(i);
                          }}
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  </article>
                );
              },
            )}
          </div>
        </section>
        {index !== null && (
          <DishEditorModal
            menu={menu}
            index={index}
            error={error}
            busy={busy}
            onClose={() => {
              edit(null);
              setError("");
            }}
            onSubmit={submit}
            onDelete={() => publish(menu.filter((_, i) => i !== index))}
          />
        )}
      </div>
    </>
  );
}
