export const CHANTS_PER_MALA = 108;
export const MIN_CHANT_TARGET = 3;
export const MAX_CHANT_TARGET = 10800; // 100 full malas

export const QUICK_TARGET_PRESETS = [3, 9, 12, 27, 54] as const;
export const EXTENSION_INCREMENT_PRESETS = [3, 9, 12, 27, 54, 108] as const;

export function isValidChantTarget(value: number): boolean {
  return (
    Number.isInteger(value) &&
    value >= MIN_CHANT_TARGET &&
    value <= MAX_CHANT_TARGET &&
    value % 3 === 0
  );
}

export function snapToMultipleOfThree(
  value: number,
  min = MIN_CHANT_TARGET,
  max = MAX_CHANT_TARGET,
): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  const clamped = Math.max(min, Math.min(max, Math.round(value)));
  const remainder = clamped % 3;
  if (remainder === 0) {
    return clamped;
  }
  const rounded = remainder === 1 ? clamped - 1 : clamped + 1;
  return Math.max(min, Math.min(max, rounded));
}

export type ChantTargetValidation =
  | { readonly valid: true; readonly value: number }
  | { readonly valid: false; readonly error: string; readonly suggested: number };

export function validateChantTargetInput(raw: string): ChantTargetValidation {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Enter a whole number that is a multiple of 3 (e.g., 9, 27, 108).',
      suggested: 108,
    };
  }
  const num = Number.parseInt(trimmed, 10);
  if (num < MIN_CHANT_TARGET) {
    return {
      valid: false,
      error: `Minimum Sankalpa is ${MIN_CHANT_TARGET} chants.`,
      suggested: MIN_CHANT_TARGET,
    };
  }
  if (num > MAX_CHANT_TARGET) {
    return {
      valid: false,
      error: `Maximum Sankalpa per session is ${MAX_CHANT_TARGET} chants.`,
      suggested: MAX_CHANT_TARGET,
    };
  }
  if (num % 3 !== 0) {
    const suggested = snapToMultipleOfThree(num);
    return {
      valid: false,
      error: `Chant count must be a multiple of 3 (nearest valid: ${suggested}).`,
      suggested,
    };
  }
  return { valid: true, value: num };
}

export interface MalaRingState {
  readonly ringSize: number;
  readonly completedInRing: number;
  readonly activeBeadIndex: number | null;
  readonly malaIndex: number;
  readonly totalMalas: number;
  readonly isMultiMala: boolean;
}

/**
 * Maps total session progress onto an adaptive circular bead ring.
 * Targets > 108 wrap cleanly onto a 108-bead mala with a Mala X of Y indicator.
 */
export function computeMalaRingState(completedCount: number, targetCount: number): MalaRingState {
  const safeTarget = isValidChantTarget(targetCount) ? targetCount : CHANTS_PER_MALA;
  const safeCompleted = Math.max(0, Math.min(completedCount, safeTarget));

  if (safeTarget <= CHANTS_PER_MALA) {
    const isFinished = safeCompleted >= safeTarget;
    return {
      ringSize: safeTarget,
      completedInRing: safeCompleted,
      activeBeadIndex: isFinished ? null : safeCompleted,
      malaIndex: 1,
      totalMalas: 1,
      isMultiMala: false,
    };
  }

  const totalMalas = Math.ceil(safeTarget / CHANTS_PER_MALA);
  const isFinished = safeCompleted >= safeTarget;

  if (isFinished) {
    const lastRingSize =
      safeTarget % CHANTS_PER_MALA === 0 ? CHANTS_PER_MALA : safeTarget % CHANTS_PER_MALA;
    return {
      ringSize: CHANTS_PER_MALA,
      completedInRing: lastRingSize,
      activeBeadIndex: null,
      malaIndex: totalMalas,
      totalMalas,
      isMultiMala: true,
    };
  }

  const malaIndex = Math.min(totalMalas, Math.floor(safeCompleted / CHANTS_PER_MALA) + 1);
  const completedInRing = safeCompleted % CHANTS_PER_MALA;

  return {
    ringSize: CHANTS_PER_MALA,
    completedInRing,
    activeBeadIndex: completedInRing,
    malaIndex,
    totalMalas,
    isMultiMala: true,
  };
}
