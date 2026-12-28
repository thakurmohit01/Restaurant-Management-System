const crypto = require("node:crypto");

const staffPassword = process.env.STAFF_PASSWORD;
if (!staffPassword || staffPassword.length < 12) {
  throw Error("Set STAFF_PASSWORD to at least 12 characters");
}
const adminPassword = process.env.ADMIN_PASSWORD;
if (
  !adminPassword ||
  adminPassword.length < 12 ||
  adminPassword === staffPassword
) {
  throw Error("Use a distinct admin password of at least 12 characters");
}

function token() {
  return crypto.randomBytes(32).toString("hex");
}

function check(ok, msg = "Access denied", status = 403) {
  if (!ok) throw Object.assign(Error(msg), { status });
}

function digest(value) {
  return crypto.createHash("sha256").update(value).digest();
}

function verifyPassword(input, expected) {
  if (typeof input !== "string" || typeof expected !== "string") return false;
  return crypto.timingSafeEqual(digest(input), digest(expected));
}

function createSessionStore(ttlMs = 43200000) {
  const map = new Map();
  return {
    create() {
      const id = token();
      map.set(id, Date.now() + ttlMs);
      return id;
    },
    isValid(id) {
      if (!id) return false;
      const expires = map.get(id);
      if (!expires) return false;
      if (expires <= Date.now()) {
        map.delete(id);
        return false;
      }
      return true;
    },
    delete(id) {
      if (id) map.delete(id);
    },
    prune() {
      const now = Date.now();
      for (const [id, expires] of map) {
        if (expires <= now) map.delete(id);
      }
    },
  };
}

function formatDuration(seconds) {
  const mins = Math.ceil(seconds / 60);
  return mins === 1 ? "1 minute" : `${mins} minutes`;
}

function lockoutError(retryAfter) {
  return Object.assign(
    Error(
      `Too many wrong passwords. Try again in ${formatDuration(retryAfter)}.`,
    ),
    { status: 429, retryAfter },
  );
}

function createLoginGuard({
  maxFailures = 5,
  lockDurationsMs = [60000, 600000],
  staleMs = 3600000,
  nowFn = () => Date.now(),
} = {}) {
  const map = new Map();

  return {
    assertAllowed(key) {
      const now = nowFn();
      const entry = map.get(key);
      if (!entry) return;
      if (entry.lockedUntil > now) {
        const retryAfter = Math.max(
          1,
          Math.ceil((entry.lockedUntil - now) / 1000),
        );
        throw lockoutError(retryAfter);
      }
    },
    recordFailure(key) {
      const now = nowFn();
      const entry = map.get(key) || {
        failures: 0,
        strikes: 0,
        lockedUntil: 0,
        updatedAt: now,
      };
      entry.updatedAt = now;
      entry.failures += 1;
      if (entry.failures >= maxFailures) {
        const duration =
          lockDurationsMs[Math.min(entry.strikes, lockDurationsMs.length - 1)];
        entry.failures = 0;
        entry.strikes += 1;
        entry.lockedUntil = now + duration;
        map.set(key, entry);
        throw lockoutError(Math.max(1, Math.ceil(duration / 1000)));
      }
      map.set(key, entry);
      return { remaining: maxFailures - entry.failures };
    },
    recordSuccess(key) {
      map.delete(key);
    },
    prune() {
      const now = nowFn();
      for (const [key, entry] of map) {
        const idleSince = Math.max(entry.updatedAt, entry.lockedUntil);
        if (entry.lockedUntil <= now && now - idleSince >= staleMs) {
          map.delete(key);
        }
      }
    },
  };
}

const staffSessions = createSessionStore();
const adminSessions = createSessionStore();
const loginGuard = createLoginGuard();
const attempts = new Map();

function limit(key, maxPerMinute) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.until <= now) {
    attempts.set(key, { until: now + 60000, count: 1 });
    check(1 <= maxPerMinute, "Try again in a minute", 429);
    return;
  }
  check(++entry.count <= maxPerMinute, "Try again in a minute", 429);
}

function pruneAttempts() {
  const now = Date.now();
  for (const [key, entry] of attempts) {
    if (entry.until <= now) attempts.delete(key);
  }
}

const cleanupTimer = setInterval(() => {
  staffSessions.prune();
  adminSessions.prune();
  loginGuard.prune();
  pruneAttempts();
}, 300000);
cleanupTimer.unref();

function stopCleanup() {
  clearInterval(cleanupTimer);
}

function cookieOptions() {
  const secure = process.env.HTTPS === "1";
  const requestedSameSite = (process.env.COOKIE_SAMESITE || "lax")
    .trim()
    .toLowerCase();
  const sameSite =
    requestedSameSite === "none" && secure
      ? "none"
      : requestedSameSite === "strict"
        ? "strict"
        : "lax";
  return {
    httpOnly: true,
    sameSite,
    secure,
  };
}

module.exports = {
  token,
  check,
  verifyPassword,
  limit,
  cookieOptions,
  createSessionStore,
  createLoginGuard,
  loginGuard,
  staffPassword,
  adminPassword,
  staffSessions,
  adminSessions,
  stopCleanup,
};
