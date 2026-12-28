const DEFAULT_TTL_MS = 15_000;

let cached = null;
let expiresAt = 0;
let inflight = null;
let generation = 0;

async function getCachedConfig(loader, ttlMs = DEFAULT_TTL_MS) {
  if (cached && Date.now() < expiresAt) return cached;
  if (inflight) return inflight;

  const currentGen = generation;
  const promise = Promise.resolve()
    .then(loader)
    .then((value) => {
      if (generation === currentGen) {
        cached = value;
        expiresAt = Date.now() + ttlMs;
      }
      return value;
    })
    .finally(() => {
      if (inflight === promise) inflight = null;
    });

  inflight = promise;
  return promise;
}

function invalidateConfigCache() {
  generation++;
  cached = null;
  expiresAt = 0;
  inflight = null;
}

module.exports = { getCachedConfig, invalidateConfigCache };
