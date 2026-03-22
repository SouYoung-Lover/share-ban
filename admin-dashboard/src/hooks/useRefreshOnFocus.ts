import { useEffect, useRef } from 'react';

/**
 * Re-runs the given function when the browser tab becomes visible again.
 * Prevents stale/hanging fetches after tab switches.
 */
export function useRefreshOnFocus(fn: () => void) {
  const ref = useRef(fn);
  ref.current = fn;

  useEffect(() => {
    const handler = () => {
      if (document.visibilityState === 'visible') {
        ref.current();
      }
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, []);
}
