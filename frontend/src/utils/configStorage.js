const CACHE_KEY = "kesari-config-cache-v1";

export function readCachedConfig() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.name === "string" &&
      Array.isArray(parsed.menu) &&
      Number.isInteger(parsed.tables)
    ) {
      return parsed;
    }
  } catch {
    // Ignore malformed or blocked storage.
  }
  return null;
}

export function writeCachedConfig(config) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota or private-mode failures.
  }
}

export function clearCachedConfig() {
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    // Ignore blocked storage.
  }
}
