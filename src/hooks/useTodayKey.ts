import { useEffect, useState } from 'react';
import { formatDateKey } from '../utils/dateUtils';

/**
 * Tracks the current local date (`todayKey`) and timestamp (`now`), updating automatically
 * across local midnight, when the installed PWA returns to foreground visibility, and
 * optionally on a regular polling interval when `tickMs` is specified.
 */
export function useTodayKey(tickMs?: number): { todayKey: string; now: Date } {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    let midnightTimer: number | undefined;

    const scheduleMidnightRefresh = () => {
      const current = new Date();
      const nextMidnight = new Date(
        current.getFullYear(),
        current.getMonth(),
        current.getDate() + 1,
        0,
        0,
        1,
        0
      );
      const delayMs = Math.max(1000, nextMidnight.getTime() - current.getTime());
      midnightTimer = window.setTimeout(() => {
        setNow(new Date());
        scheduleMidnightRefresh();
      }, delayMs);
    };

    scheduleMidnightRefresh();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setNow(new Date());
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const intervalId =
      tickMs && tickMs > 0
        ? window.setInterval(() => {
            setNow(new Date());
          }, tickMs)
        : undefined;

    return () => {
      if (midnightTimer !== undefined) window.clearTimeout(midnightTimer);
      if (intervalId !== undefined) window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [tickMs]);

  return {
    todayKey: formatDateKey(now),
    now
  };
}
