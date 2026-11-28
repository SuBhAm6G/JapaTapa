import { useEffect, useRef, useState } from 'react';
import {
  PACE_CONFIG,
  computePadaSchedule,
  remapElapsedOnPaceChange,
  resolvePadaAtElapsed,
  type PaceId,
  type PadaDefinition,
} from '../domain';

export interface UsePravahaLoopOptions {
  readonly enabled: boolean;
  readonly isRunning: boolean;
  readonly loopMode: 'auto' | 'guide';
  readonly pace: PaceId;
  readonly padas: readonly PadaDefinition[];
  readonly onChantComplete: () => void;
  readonly resetSignal: number;
}

export interface PravahaLoopState {
  readonly activePadaIndex: number;
  readonly padaProgress: number;
  readonly chantProgress: number;
}

interface InternalPravahaState extends PravahaLoopState {
  readonly resetKey: number;
}

/**
 * Drift-free pada progression loop driven by performance.now() and requestAnimationFrame.
 * - 'auto' (Pravaha): loops continuously and increments chant count on cycle completion.
 * - 'guide' (Manual): sweeps Pada 1..4 once per tap as a gentle visual cadence guide.
 */
export function usePravahaLoop({
  enabled,
  isRunning,
  loopMode,
  pace,
  padas,
  onChantComplete,
  resetSignal,
}: UsePravahaLoopOptions): PravahaLoopState {
  const [state, setState] = useState<InternalPravahaState>({
    resetKey: resetSignal,
    activePadaIndex: 0,
    padaProgress: 0,
    chantProgress: 0,
  });

  const elapsedInChantRef = useRef(0);
  const prevPaceRef = useRef<PaceId>(pace);
  const onChantCompleteRef = useRef(onChantComplete);

  useEffect(() => {
    onChantCompleteRef.current = onChantComplete;
  }, [onChantComplete]);

  // Reset elapsed counter when a new session starts or manual tap resets cadence
  useEffect(() => {
    elapsedInChantRef.current = 0;
  }, [resetSignal]);

  // Seamlessly remap intra-chant progress when pace changes mid-session
  useEffect(() => {
    if (prevPaceRef.current !== pace) {
      elapsedInChantRef.current = remapElapsedOnPaceChange(
        elapsedInChantRef.current,
        prevPaceRef.current,
        pace,
      );
      prevPaceRef.current = pace;
    }
  }, [pace]);

  useEffect(() => {
    if (!enabled || !isRunning || padas.length === 0) {
      return;
    }

    const schedule = computePadaSchedule(padas, pace);
    const totalMs = PACE_CONFIG[pace].totalDurationMs;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const deltaMs = Math.max(0, Math.min(now - lastTs, 250));
      lastTs = now;

      elapsedInChantRef.current += deltaMs;

      if (loopMode === 'auto') {
        if (elapsedInChantRef.current >= totalMs) {
          elapsedInChantRef.current = elapsedInChantRef.current % totalMs;
          onChantCompleteRef.current();
        }
      } else if (elapsedInChantRef.current > totalMs) {
        // Guide mode rests softly at the end of Pada 4 until the practitioner taps
        elapsedInChantRef.current = totalMs;
      }

      const matched = resolvePadaAtElapsed(schedule, elapsedInChantRef.current);
      setState((prev) => {
        if (
          prev.resetKey === resetSignal &&
          prev.activePadaIndex === matched.padaIndex &&
          Math.abs(prev.padaProgress - matched.padaProgress) < 0.01 &&
          Math.abs(prev.chantProgress - matched.chantProgress) < 0.008
        ) {
          return prev;
        }
        return {
          resetKey: resetSignal,
          activePadaIndex: matched.padaIndex,
          padaProgress: matched.padaProgress,
          chantProgress: matched.chantProgress,
        };
      });

      if (loopMode === 'auto' || elapsedInChantRef.current < totalMs) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [enabled, isRunning, loopMode, pace, padas, resetSignal]);

  if (state.resetKey !== resetSignal) {
    return { activePadaIndex: 0, padaProgress: 0, chantProgress: 0 };
  }

  return {
    activePadaIndex: state.activePadaIndex,
    padaProgress: state.padaProgress,
    chantProgress: state.chantProgress,
  };
}
