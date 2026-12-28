import { useEffect, useState, useRef } from "react";
import {
  collectNewOrders,
  pruneUnreadOrders,
  formatItemCount,
  formatReceptionTitle,
} from "../../utils/orderAlerts";

let audio;

export function enableSound() {
  try {
    audio ||= new AudioContext();
    return audio
      .resume()
      .then(() => audio.state === "running")
      .catch(() => false);
  } catch {
    return Promise.resolve(false);
  }
}

function ring() {
  if (audio?.state !== "running") return false;
  for (const offset of [0, 0.34, 0.68]) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const t = audio.currentTime + offset;
    tone.frequency.value = 920;
    volume.gain.setValueAtTime(0, t);
    volume.gain.linearRampToValueAtTime(0.55, t + 0.015);
    volume.gain.setValueAtTime(0.55, t + 0.15);
    volume.gain.linearRampToValueAtTime(0, t + 0.25);
    tone.connect(volume).connect(audio.destination);
    tone.start(t);
    tone.stop(t + 0.26);
  }
  return true;
}

function ringOrder() {
  if (audio?.state !== "running") return false;
  const notes = [
    { offset: 0, freq: 660 },
    { offset: 0.18, freq: 880 },
  ];
  for (const { offset, freq } of notes) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const t = audio.currentTime + offset;
    tone.frequency.value = freq;
    volume.gain.setValueAtTime(0, t);
    volume.gain.linearRampToValueAtTime(0.45, t + 0.015);
    volume.gain.setValueAtTime(0.45, t + 0.11);
    volume.gain.linearRampToValueAtTime(0, t + 0.17);
    tone.connect(volume).connect(audio.destination);
    tone.start(t);
    tone.stop(t + 0.18);
  }
  return true;
}

export function ReceptionAlerts({
  restaurantName = "Kesari",
  active,
  select,
  pending,
  send,
  busy,
}) {
  const requests = active.filter((v) => v.help);
  const [ready, setReady] = useState(audio?.state === "running");
  const [failed, setFailed] = useState(false);
  const [unreadOrders, setUnreadOrders] = useState([]);
  const last = useRef(new Map());
  const seenOrders = useRef(null);
  const pendingOrderChime = useRef(false);
  const defaultTitle = `${restaurantName} · Reception`;

  useEffect(() => {
    function unlock() {
      if (audio?.state !== "running") enableSound().then(setReady);
      else setReady(true);
    }
    document.addEventListener("pointerdown", unlock);
    return () => document.removeEventListener("pointerdown", unlock);
  }, []);

  // Track newly placed orders and prune served/closed ones
  useEffect(() => {
    const { nextSeen, added } = collectNewOrders(active, seenOrders.current);
    seenOrders.current = nextSeen;
    if (added.length) pendingOrderChime.current = true;
    setUnreadOrders((prev) => pruneUnreadOrders([...prev, ...added], active));
  }, [active]);

  // Ring once per newly arrived order (deferred until audio unlocks if needed)
  useEffect(() => {
    if (!pendingOrderChime.current || !ready) return;
    if (ringOrder()) {
      pendingOrderChime.current = false;
    } else {
      setReady(false);
    }
  }, [unreadOrders, ready]);

  // Repeat urgent 3-beep alarm every 20s for pending approvals and help requests
  useEffect(() => {
    const now = Date.now();
    const next = new Map();
    let due = false;
    for (const request of [...requests, ...pending]) {
      const key = request.id + "-" + (request.help || "pending");
      const previous = last.current.get(key) || 0;
      if (ready && now - previous >= 20000) {
        due = true;
        next.set(key, now);
      } else {
        next.set(key, previous);
      }
    }
    if (due && !ring()) {
      setReady(false);
      next.clear();
    }
    last.current = next;
  }, [active, ready, pending]);

  // Keep browser tab title synchronized with highest-priority active alert
  useEffect(() => {
    document.title = formatReceptionTitle({
      restaurantName,
      pending,
      helpRequests: requests,
      unreadOrders,
    });
    return () => {
      document.title = defaultTitle;
    };
  }, [restaurantName, defaultTitle, pending, active, unreadOrders]);

  return (
    <div className="alerts">
      <button
        className="light"
        onClick={async () => {
          const enabled = await enableSound();
          setReady(enabled);
          setFailed(!enabled);
          if (enabled) ring();
        }}
      >
        {ready ? "Test alert sound" : "Enable alert sound"}
      </button>
      {failed && <p>Allow sound in this browser and try again.</p>}
      <div role="alert">
        {pending.map(({ table, id }) => (
          <div className="approval" key={id}>
            <strong>Table {table} requests approval</strong>
            <button
              disabled={busy}
              onClick={() => send("staff/approve", { table, id })}
            >
              Approve table {table}
            </button>
            <button
              disabled={busy}
              className="light"
              onClick={() => send("staff/decline", { table, id })}
            >
              Decline
            </button>
          </div>
        ))}
        {requests.map((v) => (
          <button key={v.id} className="alert" onClick={() => select(v.id)}>
            Help · Table {v.table}
          </button>
        ))}
        {unreadOrders.map((order) => (
          <div className="order-alert" key={order.key}>
            <button
              onClick={() => {
                setUnreadOrders((prev) =>
                  prev.filter((item) => item.visitId !== order.visitId),
                );
                select(order.visitId);
              }}
            >
              New order · Table {order.table} (
              {formatItemCount(order.itemCount)})
            </button>
            <button
              className="light"
              onClick={() =>
                setUnreadOrders((prev) =>
                  prev.filter((item) => item.key !== order.key),
                )
              }
            >
              Dismiss
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
