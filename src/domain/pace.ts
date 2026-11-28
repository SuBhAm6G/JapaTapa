import type { PaceId, PadaDefinition } from './types';

export interface PaceMeta {
  readonly id: PaceId;
  readonly label: string;
  readonly sanskritTerm: string;
  readonly totalDurationMs: number;
  readonly summary: string;
}

export const PACE_CONFIG: Readonly<Record<PaceId, PaceMeta>> = {
  vilambita: {
    id: 'vilambita',
    label: 'Slow',
    sanskritTerm: 'Vilambita',
    totalDurationMs: 11000,
    summary: '~11.0s · reflective breath',
  },
  madhya: {
    id: 'madhya',
    label: 'Steady',
    sanskritTerm: 'Madhya',
    totalDurationMs: 7800,
    summary: '~7.8s · natural cadence',
  },
  druta: {
    id: 'druta',
    label: 'Brisk',
    sanskritTerm: 'Druta',
    totalDurationMs: 5400,
    summary: '~5.4s · focused rhythm',
  },
};

export const PACE_ORDER: readonly PaceId[] = ['vilambita', 'madhya', 'druta'];

export interface PadaTimingSlot {
  readonly index: number;
  readonly startMs: number;
  readonly endMs: number;
  readonly durationMs: number;
}

/**
 * Computes human-calibrated pada timing slots normalized cleanly to the pace duration.
 */
export function computePadaSchedule(
  padas: readonly PadaDefinition[],
  pace: PaceId,
): readonly PadaTimingSlot[] {
  if (padas.length === 0) {
    return [];
  }
  const totalMs = PACE_CONFIG[pace].totalDurationMs;
  const totalWeight = padas.reduce((sum, pada) => sum + pada.weight, 0);
  const safeWeightSum = totalWeight > 0 ? totalWeight : padas.length;

  const slots: PadaTimingSlot[] = [];
  let cursor = 0;

  for (let i = 0; i < padas.length; i += 1) {
    const pada = padas[i];
    if (!pada) continue;
    const isLast = i === padas.length - 1;
    const rawDuration = isLast
      ? totalMs - cursor
      : Math.round((pada.weight / safeWeightSum) * totalMs);
    const durationMs = Math.max(1, rawDuration);
    const startMs = cursor;
    const endMs = isLast ? totalMs : startMs + durationMs;
    slots.push({
      index: pada.index,
      startMs,
      endMs,
      durationMs: endMs - startMs,
    });
    cursor = endMs;
  }

  return slots;
}

export interface ActivePadaMatch {
  readonly padaIndex: number;
  readonly padaProgress: number;
  readonly chantProgress: number;
}

export function resolvePadaAtElapsed(
  schedule: readonly PadaTimingSlot[],
  elapsedInChantMs: number,
): ActivePadaMatch {
  if (schedule.length === 0) {
    return { padaIndex: 0, padaProgress: 0, chantProgress: 0 };
  }
  const lastSlot = schedule[schedule.length - 1];
  const totalMs = lastSlot ? lastSlot.endMs : 1;
  const clamped = Math.max(0, Math.min(elapsedInChantMs, totalMs));
  const chantProgress = totalMs > 0 ? clamped / totalMs : 0;

  for (const slot of schedule) {
    if (clamped < slot.endMs || slot === lastSlot) {
      const span = Math.max(1, slot.durationMs);
      const padaProgress = Math.max(0, Math.min(1, (clamped - slot.startMs) / span));
      return {
        padaIndex: slot.index,
        padaProgress,
        chantProgress,
      };
    }
  }

  return { padaIndex: 0, padaProgress: 0, chantProgress: 0 };
}

/**
 * Preserves relative progress inside the current mantra when the practitioner changes Laya mid-session.
 */
export function remapElapsedOnPaceChange(
  currentElapsedInChantMs: number,
  oldPace: PaceId,
  newPace: PaceId,
): number {
  if (oldPace === newPace) {
    return currentElapsedInChantMs;
  }
  const oldTotal = PACE_CONFIG[oldPace].totalDurationMs;
  const newTotal = PACE_CONFIG[newPace].totalDurationMs;
  const ratio = Math.max(0, Math.min(0.999, currentElapsedInChantMs / oldTotal));
  return Math.round(ratio * newTotal);
}
