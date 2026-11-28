import { useEffect, useState } from 'react';
import type { GlassMode } from '../domain';

export interface AdaptivePerformanceResult {
  readonly useGlassBlur: boolean;
  readonly reducedMotion: boolean;
  readonly lowConcurrencyDevice: boolean;
}

/**
 * Evaluates whether backdrop-filter glassmorphism should be enabled or downgraded
 * to a zero-latency layered CSS gradient for low-end smartphones.
 */
export function useAdaptiveGlass(glassMode: GlassMode): AdaptivePerformanceResult {
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const lowConcurrencyDevice =
    typeof navigator !== 'undefined' &&
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 4;

  const useGlassBlur =
    glassMode === 'glass'
      ? true
      : glassMode === 'lightweight'
        ? false
        : !reducedMotion && !lowConcurrencyDevice;

  return {
    useGlassBlur,
    reducedMotion,
    lowConcurrencyDevice,
  };
}
