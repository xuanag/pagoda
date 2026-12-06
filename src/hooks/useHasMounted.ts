import { useEffect, useState, useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * false during prerender and the hydration pass, true afterwards.
 * Anything read from localStorage (the persisted life store) renders only once this is true,
 * so the static HTML and the first client render always match (no hydration mismatch).
 */
export function useHasMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}

/** Current time, refreshed every `ms`. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
