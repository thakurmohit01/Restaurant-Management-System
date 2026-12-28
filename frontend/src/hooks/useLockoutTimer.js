import { useCallback, useEffect, useState } from "react";

function readUntil(storageKey) {
  try {
    const raw = Number(sessionStorage.getItem(storageKey) || 0);
    return raw > Date.now() ? raw : 0;
  } catch {
    return 0;
  }
}

export function formatCountdown(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function useLockoutTimer(storageKey) {
  const [lockedUntil, setLockedUntil] = useState(() => readUntil(storageKey));
  const [now, setNow] = useState(() => Date.now());

  const secondsLeft =
    lockedUntil > now ? Math.ceil((lockedUntil - now) / 1000) : 0;

  useEffect(() => {
    if (secondsLeft <= 0) {
      if (lockedUntil) {
        setLockedUntil(0);
        try {
          sessionStorage.removeItem(storageKey);
        } catch {
          // ignore storage errors
        }
      }
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [secondsLeft > 0, lockedUntil, storageKey]);

  const startLockout = useCallback(
    (seconds) => {
      if (!seconds || seconds <= 0) return;
      const current = Date.now();
      const until = current + seconds * 1000;
      setNow(current);
      setLockedUntil(until);
      try {
        sessionStorage.setItem(storageKey, String(until));
      } catch {
        // ignore storage errors
      }
    },
    [storageKey],
  );

  const clearLockout = useCallback(() => {
    setLockedUntil(0);
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  return {
    secondsLeft,
    formatted: formatCountdown(secondsLeft),
    startLockout,
    clearLockout,
  };
}
