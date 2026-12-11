import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Registers the PWA Service Worker and exposes prompt-based reload state
 * whenever a newer build is waiting to activate.
 */
export function usePwaUpdate() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const updateFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    let cleanupVisibility: (() => void) | undefined;
    let lastCheckedAt = Date.now();

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration || typeof document === 'undefined') return;
        const handleVisibilityChange = () => {
          if (document.visibilityState !== 'visible') return;
          const now = Date.now();
          if (now - lastCheckedAt < UPDATE_CHECK_INTERVAL_MS) return;
          lastCheckedAt = now;
          void registration.update().catch(() => {});
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        cleanupVisibility = () => {
          document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
      }
    });
    updateFnRef.current = updateSW;

    return () => {
      cleanupVisibility?.();
    };
  }, []);

  const applyUpdate = useCallback(() => {
    void updateFnRef.current?.(true);
  }, []);

  const dismissUpdate = useCallback(() => {
    setNeedRefresh(false);
  }, []);

  return {
    needRefresh,
    applyUpdate,
    dismissUpdate
  };
}
