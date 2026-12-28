import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { HomePage } from "./pages/HomePage";
import { Brand } from "./components/common/Brand";
import { LoadingScreen } from "./components/common/LoadingScreen";
import { api, createStaffEvents } from "./api/client";
import {
  DEFAULT_HOME_CONFIG,
  readCachedConfig,
  writeCachedConfig,
} from "./utils/configStorage";

const GuestPage = lazy(() =>
  import("./pages/GuestPage").then((m) => ({ default: m.GuestPage })),
);
const ReceptionPage = lazy(() =>
  import("./pages/ReceptionPage").then((m) => ({ default: m.ReceptionPage })),
);

const path = location.pathname.replace(/\/$/, "");
const isHome = path === "";
const isReception = path === "/reception";
const isTableRoute = path.startsWith("/t/");
const rawTable = isTableRoute ? path.slice(3) : "";
const table = /^\d+$/.test(rawTable) ? Number(rawTable) : NaN;

export function App() {
  const [cfg, setCfg] = useState(() =>
    isHome ? readCachedConfig() || DEFAULT_HOME_CONFIG : null,
  );
  const [configError, setConfigError] = useState("");
  const [data, setData] = useState(undefined);
  const [message, notify] = useState("");
  const [live, setLive] = useState(false);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const canJoin = useRef(true);
  const generation = useRef(0);
  const scrolledHash = useRef(false);

  const validTable =
    Boolean(cfg) &&
    isTableRoute &&
    Number.isInteger(table) &&
    table >= 1 &&
    table <= cfg.tables;
  const shouldPoll = isReception || validTable;

  const loadConfig = useCallback(() => {
    setConfigError("");
    api("config")
      .then((config) => {
        writeCachedConfig(config);
        document.title =
          config.name +
          (isReception ? " · Reception" : " · Modern Indian kitchen");
        setCfg(config);
      })
      .catch((e) => setConfigError(e.message));
  }, []);

  useEffect(() => {
    if (!isHome || !cfg || scrolledHash.current || !location.hash) return;
    scrolledHash.current = true;
    const id = location.hash.slice(1);
    if (!id) return;
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "auto" });
    });
  }, [cfg]);

  async function refresh() {
    const id = ++generation.current;
    const result = await (isReception
      ? api("staff/data")
      : api("guest/state", { table, join: canJoin.current }));
    if (id !== generation.current) return;
    if (!isReception) canJoin.current = false;
    setData(result);
  }

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const isPendingGuest = isTableRoute && data?.status === "pending";

  useEffect(() => {
    if (!shouldPoll || data === null) return;
    const poll = () => {
      if (!sending.current) refresh().catch((e) => notify(e.message));
    };
    if (data === undefined) poll();
    const timer = setInterval(poll, isPendingGuest ? 1500 : 3000);
    return () => clearInterval(timer);
  }, [shouldPoll, data === null, isPendingGuest]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notify(""), 4500);
    return () => clearTimeout(timer);
  }, [message]);

  async function send(url, body, success, toast, onError) {
    if (sending.current) return;
    sending.current = true;
    generation.current++;
    setBusy(true);
    notify("");
    try {
      const result = await api(url, body);
      if (!result || url === "staff/logout") {
        setData(null);
        return;
      }
      if (result.status) setData(result);
      success?.();
      if (toast) notify(toast);
      if (!result.status) await refresh();
    } catch (e) {
      notify(e.message);
      onError?.(e);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  const signedIn = isReception && Boolean(data);
  useEffect(() => {
    if (!signedIn) return;
    const stream = createStaffEvents();
    function sync() {
      if (!sending.current) refresh().catch((e) => notify(e.message));
    }
    stream.onmessage = () => {
      setLive(true);
      sync();
    };
    stream.onerror = () => setLive(false);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stream.close();
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [signedIn]);

  if (!cfg && configError) {
    return (
      <>
        <div className="phulkari-top-trim" aria-hidden="true" />
        <div className="app-content">
          <section className="card">
            <h2>Unable to connect</h2>
            <p role="alert">{configError}</p>
            <button
              onClick={() => {
                loadConfig();
                if (shouldPoll && data === undefined) {
                  refresh().catch((e) => notify(e.message));
                }
              }}
            >
              Retry
            </button>
          </section>
        </div>
      </>
    );
  }

  const props = { live, cfg, data, send, message, busy };

  const loadingVariant = isReception
    ? "reception"
    : isTableRoute
      ? "guest"
      : "home";

  return (
    <>
      {!cfg || (shouldPoll && data === undefined) ? (
        <LoadingScreen variant={loadingVariant} />
      ) : isHome ? (
        <HomePage cfg={cfg} />
      ) : isReception ? (
        <Suspense fallback={<LoadingScreen variant="reception" />}>
          <ReceptionPage key={data ? "staff" : "login"} {...props} />
        </Suspense>
      ) : validTable ? (
        <Suspense fallback={<LoadingScreen variant="guest" />}>
          <GuestPage key={data.v?.id || "waiting"} {...props} table={table} />
        </Suspense>
      ) : (
        <>
          <div className="phulkari-top-trim" aria-hidden="true" />
          <div className="app-content">
            <section className="card">
              <Brand cfg={cfg} />
              <h2>{isTableRoute ? "Table not found" : "Page not found"}</h2>
              <p>
                {isTableRoute
                  ? "Check the QR code at your table or explore the menu."
                  : "The page you requested does not exist."}
              </p>
              <a className="button" href="/">
                Back to home
              </a>
            </section>
          </div>
        </>
      )}
      {message && <aside role="status">{message}</aside>}
    </>
  );
}
