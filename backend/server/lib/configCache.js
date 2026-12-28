const DEFAULT_TTL_MS = 60_000;

function createTtlCache(defaultTtlMs = DEFAULT_TTL_MS) {
  let cached = null;
  let hasValue = false;
  let expiresAt = 0;
  let inflight = null;
  let generation = 0;

  return {
    async get(loader, ttlMs = defaultTtlMs) {
      if (hasValue && Date.now() < expiresAt) return cached;
      if (inflight) return inflight;

      const currentGen = generation;
      const promise = Promise.resolve()
        .then(loader)
        .then((value) => {
          if (generation === currentGen) {
            cached = value;
            hasValue = true;
            expiresAt = Date.now() + ttlMs;
          }
          return value;
        })
        .finally(() => {
          if (inflight === promise) inflight = null;
        });

      inflight = promise;
      return promise;
    },
    invalidate() {
      generation++;
      cached = null;
      hasValue = false;
      expiresAt = 0;
      inflight = null;
    },
  };
}

const configCache = createTtlCache(DEFAULT_TTL_MS);
const tableCountCache = createTtlCache(DEFAULT_TTL_MS);

function getCachedConfig(loader, ttlMs) {
  return configCache.get(loader, ttlMs);
}

function getCachedTableCount(loader, ttlMs) {
  return tableCountCache.get(loader, ttlMs);
}

function invalidateConfigCache() {
  configCache.invalidate();
  tableCountCache.invalidate();
}

module.exports = {
  getCachedConfig,
  getCachedTableCount,
  invalidateConfigCache,
};
