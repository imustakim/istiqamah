import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

/**
 * Registers the PWA Service Worker and exposes prompt-based reload state
 * whenever a newer build is waiting to activate.
 */
export function usePwaUpdate() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const updateFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
      }
    });
    updateFnRef.current = updateSW;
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
