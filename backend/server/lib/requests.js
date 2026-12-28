const { token, check, cookieOptions, limit } = require("./access");
const { now } = require("./visits");
const { save } = require("../db/visits");
const receptionEvents = require("./receptionEvents");

const requests = new Map();

function current(table) {
  const entry = requests.get(table);
  if (entry && !entry.processing && entry.expires <= Date.now()) {
    requests.delete(table);
  }
  return requests.get(table);
}

function requestSeat(req, res, table) {
  const name = "guest" + table;
  let entry = current(table);
  if (!entry) {
    if (req.body.join !== true) return res.json({ status: "ended" });
    limit("seat:" + req.ip, 30);
    entry = {
      table,
      id: token(),
      start: now(),
      owner: token(),
      ownerIp: req.ip,
      expires: Date.now() + 300000,
    };
    requests.set(table, entry);
    receptionEvents.changed();
    res.cookie(name, entry.owner, cookieOptions());
  } else if (entry.owner !== req.cookies[name] || entry.ownerIp !== req.ip) {
    return res.json({ status: "taken" });
  }
  res.json({ status: "pending" });
}

function waiting() {
  return [...requests.keys()]
    .map(current)
    .filter(Boolean)
    .map(({ table, id, start }) => ({ table, id, start }));
}

async function decide(table, id, approve, existing) {
  const entry = current(table);
  check(
    entry && entry.id === id && !entry.processing && !existing?.owner,
    "Request expired or already handled",
    409,
  );
  entry.processing = true;
  try {
    if (approve) {
      const time = now();
      const visit = existing || { table, orders: [], total: 0 };
      Object.assign(visit, {
        start: time,
        approved: time,
        owner: entry.owner,
        ownerIp: entry.ownerIp,
      });
      await save(visit);
    }
    requests.delete(table);
  } finally {
    entry.processing = false;
  }
}

module.exports = { requestSeat, waiting, decide };
