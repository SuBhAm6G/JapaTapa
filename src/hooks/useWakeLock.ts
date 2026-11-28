import { useEffect, useRef } from 'react';

/**
 * Keeps the screen awake while a Japa session is actively running,
 * re-acquiring automatically on visibilitychange and releasing on pause or unmount.
 */
export function useWakeLock(active: boolean): void {
  const sentinelRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    let aborted = false;
    const isAborted = () => aborted;

    const release = async () => {
      const current = sentinelRef.current;
      sentinelRef.current = null;
      if (current && !current.released) {
        try {
          await current.release();
        } catch {
          // Ignore release errors on tab teardown
        }
      }
    };

    const request = async () => {
      if (
        isAborted() ||
        !active ||
        typeof navigator === 'undefined' ||
        !('wakeLock' in navigator) ||
        document.visibilityState !== 'visible'
      ) {
        return;
      }

      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (isAborted()) {
          await sentinel.release();
          return;
        }
        sentinelRef.current = sentinel;
        sentinel.addEventListener('release', () => {
          if (sentinelRef.current === sentinel) {
            sentinelRef.current = null;
          }
        });
      } catch {
        // Wake Lock may be denied on low battery or unsupported environments
      }
    };

    if (active) {
      void request();
    } else {
      void release();
    }

    const handleVisibility = () => {
      if (active && document.visibilityState === 'visible') {
        void request();
      } else if (document.visibilityState !== 'visible') {
        void release();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      aborted = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      void release();
    };
  }, [active]);
}
