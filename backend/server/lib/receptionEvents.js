const { staffSessions } = require("./access");

const subscribers = new Set();

// Only send an invalidation signal. Data stays behind the authenticated staff endpoint.
function subscribe(req, res) {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-store, no-transform",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();

  const send = (heartbeat = false) => {
    if (res.destroyed || res.writableEnded) return;
    if (!staffSessions.isValid(req.cookies.staff)) return res.end();
    res.write(heartbeat ? ": alive\n\n" : "data: refresh\n\n");
  };

  const timer = setInterval(() => send(true), 15000);
  timer.unref();

  const close = () => {
    clearInterval(timer);
    subscribers.delete(entry);
    if (!res.destroyed && !res.writableEnded) res.end();
  };

  const entry = { send, close };
  subscribers.add(entry);
  res.once("close", () => {
    clearInterval(timer);
    subscribers.delete(entry);
  });

  send();
}

function changed() {
  for (const entry of subscribers) entry.send();
}

function closeAll() {
  for (const entry of [...subscribers]) entry.close();
}

module.exports = { subscribe, changed, closeAll };
