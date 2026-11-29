import { describe, expect, it } from 'vitest';
import {
  GlassModeSchema,
  MANTRA_REGISTRY,
  PACE_CONFIG,
  buildHeatmapGrid,
  computeMalaRingState,
  computePadaSchedule,
  computeStatsSummary,
  diffLocalDays,
  isValidChantTarget,
  remapElapsedOnPaceChange,
  resolvePadaAtElapsed,
  snapToMultipleOfThree,
  toLocalDateKey,
  validateChantTargetInput,
  type JapaSessionRecord,
} from '../src/domain';

function makeSession(overrides: Partial<JapaSessionRecord>): JapaSessionRecord {
  return {
    id: overrides.id ?? 's-1',
    mantraId: overrides.mantraId ?? 'krishna-klesha-nashaya',
    startedAt: overrides.startedAt ?? '2026-11-28T06:00:00.000Z',
    endedAt: overrides.endedAt ?? '2026-11-28T06:15:00.000Z',
    localDate: overrides.localDate ?? '2026-11-28',
    targetCount: overrides.targetCount ?? 108,
    completedCount: overrides.completedCount ?? 108,
    extendedCount: overrides.extendedCount ?? 0,
    durationSeconds: overrides.durationSeconds ?? 840,
    pace: overrides.pace ?? 'madhya',
    mode: overrides.mode ?? 'manual',
    completed: overrides.completed ?? true,
    updatedAt: overrides.updatedAt ?? '2026-11-28T06:15:00.000Z',
    deletedAt: overrides.deletedAt ?? null,
  };
}

describe('Sankalpa multiple-of-3 & Mala ring logic', () => {
  it('validates multiples of 3 and rejects invalid values', () => {
    expect(isValidChantTarget(3)).toBe(true);
    expect(isValidChantTarget(108)).toBe(true);
    expect(isValidChantTarget(216)).toBe(true);
    expect(isValidChantTarget(0)).toBe(false);
    expect(isValidChantTarget(5)).toBe(false);
    expect(isValidChantTarget(-3)).toBe(false);
    expect(isValidChantTarget(10.5)).toBe(false);
  });

  it('snaps arbitrary numbers to nearest multiple of 3', () => {
    expect(snapToMultipleOfThree(1)).toBe(3);
    expect(snapToMultipleOfThree(10)).toBe(9);
    expect(snapToMultipleOfThree(11)).toBe(12);
    expect(snapToMultipleOfThree(108)).toBe(108);
  });

  it('provides helpful validation feedback for string input', () => {
    expect(validateChantTargetInput('27')).toEqual({ valid: true, value: 27 });
    const bad = validateChantTargetInput('10');
    expect(bad.valid).toBe(false);
    if (!bad.valid) {
      expect(bad.suggested).toBe(9);
    }
  });

  it('maps multi-mala targets (>108) cleanly onto 108-bead rings', () => {
    const start = computeMalaRingState(0, 216);
    expect(start.ringSize).toBe(108);
    expect(start.malaIndex).toBe(1);
    expect(start.totalMalas).toBe(2);
    expect(start.isMultiMala).toBe(true);

    const secondMala = computeMalaRingState(110, 216);
    expect(secondMala.malaIndex).toBe(2);
    expect(secondMala.completedInRing).toBe(2);

    const finished = computeMalaRingState(216, 216);
    expect(finished.completedInRing).toBe(108);
    expect(finished.activeBeadIndex).toBeNull();
  });
});

describe('Pada timing weights & Laya pacing', () => {
  const padas = MANTRA_REGISTRY['krishna-klesha-nashaya'].padas;

  it('distributes total duration proportionally across 4 padas for every pace', () => {
    for (const pace of ['vilambita', 'madhya', 'druta'] as const) {
      const schedule = computePadaSchedule(padas, pace);
      expect(schedule).toHaveLength(4);
      const total = schedule.reduce((acc, s) => acc + s.durationMs, 0);
      expect(total).toBe(PACE_CONFIG[pace].totalDurationMs);
      expect(schedule[3]?.endMs).toBe(PACE_CONFIG[pace].totalDurationMs);
    }
  });

  it('resolves active pada index across chant duration', () => {
    const schedule = computePadaSchedule(padas, 'madhya');
    expect(resolvePadaAtElapsed(schedule, 100).padaIndex).toBe(0);
    const secondPadaStart = schedule[1]?.startMs ?? 2000;
    expect(resolvePadaAtElapsed(schedule, secondPadaStart + 50).padaIndex).toBe(1);
    const fourthPadaStart = schedule[3]?.startMs ?? 6000;
    expect(resolvePadaAtElapsed(schedule, fourthPadaStart + 50).padaIndex).toBe(3);
  });

  it('remaps elapsed progress seamlessly when changing pace mid-chant', () => {
    const halfMadhya = PACE_CONFIG.madhya.totalDurationMs / 2;
    const remapped = remapElapsedOnPaceChange(halfMadhya, 'madhya', 'vilambita');
    expect(remapped).toBe(PACE_CONFIG.vilambita.totalDurationMs / 2);
  });
});

describe('Local-timezone streaks & heatmap aggregation', () => {
  it('computes calendar day differences reliably', () => {
    expect(diffLocalDays('2026-11-26', '2026-11-28')).toBe(2);
    expect(diffLocalDays('2026-11-28', '2026-11-28')).toBe(0);
  });

  it('computes Abhyasa and Akhanda Dhara streaks across consecutive and multi-session days', () => {
    const sessions: JapaSessionRecord[] = [
      makeSession({ id: '1', localDate: '2026-11-20', completedCount: 108, completed: true }),
      makeSession({ id: '2', localDate: '2026-11-21', completedCount: 54, completed: true }),
      makeSession({ id: '3', localDate: '2026-11-22', completedCount: 27, completed: true }),
      makeSession({ id: '4', localDate: '2026-11-23', completedCount: 27, completed: true }),
      // Gap on 2026-11-24
      makeSession({ id: '5', localDate: '2026-11-26', completedCount: 12, completed: true }),
      // Two sessions on same day should count as 1 streak day
      makeSession({ id: '6', localDate: '2026-11-27', completedCount: 54, completed: true }),
      makeSession({ id: '7', localDate: '2026-11-27', completedCount: 54, completed: true }),
      // Partial uncompleted session today does not extend completed streak
      makeSession({ id: '8', localDate: '2026-11-28', completedCount: 9, completed: false }),
    ];

    // Yesterday (27th) was completed, so current streak stays alive at 2 days (26th + 27th)
    const summary = computeStatsSummary(sessions, '2026-11-28');
    expect(summary.currentStreak).toBe(2);
    expect(summary.longestStreak).toBe(4);
    expect(summary.totalChants).toBe(345);
    expect(summary.totalCompletedMalas).toBe(3);

    // If a day is missed (checking on 29th), current streak resets to 0
    const missedSummary = computeStatsSummary(sessions, '2026-11-29');
    expect(missedSummary.currentStreak).toBe(0);
    expect(missedSummary.longestStreak).toBe(4);
  });

  it('aggregates heatmap intensity levels accurately', () => {
    const refDate = new Date(2026, 10, 28, 12, 0, 0);
    const key = toLocalDateKey(refDate);
    const grid = buildHeatmapGrid(
      [makeSession({ localDate: key, completedCount: 108, durationSeconds: 600 })],
      refDate,
      16,
    );
    expect(grid).toHaveLength(16);
    const matchingCell = grid.flatMap((w) => w.cells).find((c) => c.dateKey === key);
    expect(matchingCell).toBeDefined();
    expect(matchingCell?.chants).toBe(108);
    expect(matchingCell?.level).toBe(4);
  });

  it('validates enhanced GlassMode in schema', () => {
    expect(GlassModeSchema.safeParse('enhanced').success).toBe(true);
    expect(GlassModeSchema.safeParse('auto').success).toBe(true);
    expect(GlassModeSchema.safeParse('invalid-mode').success).toBe(false);
  });
});
