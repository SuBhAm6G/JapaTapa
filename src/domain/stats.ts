import { CHANTS_PER_MALA } from './sankalpa';
import type { JapaSessionRecord } from './types';

function pad2(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

/**
 * Formats a Date into a local calendar YYYY-MM-DD key without UTC drift.
 */
export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseLocalDateKey(key: string): Date {
  const parts = key.split('-');
  const year = Number.parseInt(parts[0] ?? '1970', 10);
  const month = Number.parseInt(parts[1] ?? '1', 10);
  const day = Number.parseInt(parts[2] ?? '1', 10);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

/**
 * Returns exact calendar day difference (bKey - aKey) immune to DST hour shifts.
 */
export function diffLocalDays(aKey: string, bKey: string): number {
  const aParts = aKey.split('-').map((p) => Number.parseInt(p, 10));
  const bParts = bKey.split('-').map((p) => Number.parseInt(p, 10));
  const aUtc = Date.UTC(aParts[0] ?? 1970, (aParts[1] ?? 1) - 1, aParts[2] ?? 1);
  const bUtc = Date.UTC(bParts[0] ?? 1970, (bParts[1] ?? 1) - 1, bParts[2] ?? 1);
  return Math.round((bUtc - aUtc) / 86_400_000);
}

export function addDaysToLocalDateKey(key: string, deltaDays: number): string {
  const date = parseLocalDateKey(key);
  date.setDate(date.getDate() + deltaDays);
  return toLocalDateKey(date);
}

export interface StatsSummary {
  readonly currentStreak: number;
  readonly longestStreak: number;
  readonly totalChants: number;
  readonly totalCompletedMalas: number;
  readonly totalDurationSeconds: number;
  readonly totalSessions: number;
}

export function getActiveSessions(
  sessions: readonly JapaSessionRecord[],
): readonly JapaSessionRecord[] {
  return sessions.filter((s) => !s.deletedAt && s.completedCount > 0);
}

/**
 * Computes lifetime metrics and local-timezone Abhyasa / Akhanda Dhara streaks.
 */
export function computeStatsSummary(
  sessions: readonly JapaSessionRecord[],
  todayKey = toLocalDateKey(new Date()),
): StatsSummary {
  const active = getActiveSessions(sessions);

  let totalChants = 0;
  let totalDurationSeconds = 0;
  const completedDaysSet = new Set<string>();

  for (const session of active) {
    totalChants += session.completedCount;
    totalDurationSeconds += session.durationSeconds;
    if (session.completed) {
      completedDaysSet.add(session.localDate);
    }
  }

  const sortedCompletedDays = Array.from(completedDaysSet).sort();

  let longestStreak = 0;
  let run = 0;
  let prevDay: string | null = null;

  for (const day of sortedCompletedDays) {
    if (prevDay !== null && diffLocalDays(prevDay, day) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) {
      longestStreak = run;
    }
    prevDay = day;
  }

  // Current streak stays alive if today is completed OR yesterday was completed (today still in progress).
  const yesterdayKey = addDaysToLocalDateKey(todayKey, -1);
  let currentStreak = 0;
  let cursorKey: string | null = null;

  if (completedDaysSet.has(todayKey)) {
    cursorKey = todayKey;
  } else if (completedDaysSet.has(yesterdayKey)) {
    cursorKey = yesterdayKey;
  }

  while (cursorKey !== null && completedDaysSet.has(cursorKey)) {
    currentStreak += 1;
    cursorKey = addDaysToLocalDateKey(cursorKey, -1);
  }

  return {
    currentStreak,
    longestStreak,
    totalChants,
    totalCompletedMalas: Math.floor(totalChants / CHANTS_PER_MALA),
    totalDurationSeconds,
    totalSessions: active.length,
  };
}

export type HeatmapLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatmapCell {
  readonly dateKey: string;
  readonly chants: number;
  readonly durationSeconds: number;
  readonly sessionsCount: number;
  readonly level: HeatmapLevel;
  readonly isFuture: boolean;
}

export interface HeatmapWeekColumn {
  readonly weekIndex: number;
  readonly monthLabel: string | null;
  readonly cells: readonly HeatmapCell[];
}

export function getHeatmapLevel(chants: number): HeatmapLevel {
  if (chants <= 0) return 0;
  if (chants < 27) return 1;
  if (chants < 54) return 2;
  if (chants < CHANTS_PER_MALA) return 3;
  return 4;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * Aggregates daily sessions into a Sunday-anchored GitHub-style heatmap grid.
 */
export function buildHeatmapGrid(
  sessions: readonly JapaSessionRecord[],
  referenceDate = new Date(),
  weeks = 52,
): readonly HeatmapWeekColumn[] {
  const active = getActiveSessions(sessions);
  const byDate = new Map<string, { chants: number; durationSeconds: number; sessionsCount: number }>();

  for (const session of active) {
    const existing = byDate.get(session.localDate);
    if (existing) {
      existing.chants += session.completedCount;
      existing.durationSeconds += session.durationSeconds;
      existing.sessionsCount += 1;
    } else {
      byDate.set(session.localDate, {
        chants: session.completedCount,
        durationSeconds: session.durationSeconds,
        sessionsCount: 1,
      });
    }
  }

  const todayKey = toLocalDateKey(referenceDate);
  const todayLocal = parseLocalDateKey(todayKey);
  const dayOfWeek = todayLocal.getDay(); // 0 = Sun, 6 = Sat
  const endOfCurrentWeek = addDaysToLocalDateKey(todayKey, 6 - dayOfWeek);
  const startDateKey = addDaysToLocalDateKey(endOfCurrentWeek, -(weeks * 7 - 1));

  const columns: HeatmapWeekColumn[] = [];
  let lastMonthSeen: number | null = null;

  for (let week = 0; week < weeks; week += 1) {
    const cells: HeatmapCell[] = [];
    let monthLabel: string | null = null;

    for (let dow = 0; dow < 7; dow += 1) {
      const dateKey = addDaysToLocalDateKey(startDateKey, week * 7 + dow);
      const parsed = parseLocalDateKey(dateKey);
      const monthIdx = parsed.getMonth();
      if (dow === 0 && monthIdx !== lastMonthSeen) {
        monthLabel = MONTH_NAMES[monthIdx] ?? null;
        lastMonthSeen = monthIdx;
      }

      const agg = byDate.get(dateKey);
      const chants = agg?.chants ?? 0;
      const isFuture = diffLocalDays(todayKey, dateKey) > 0;

      cells.push({
        dateKey,
        chants,
        durationSeconds: agg?.durationSeconds ?? 0,
        sessionsCount: agg?.sessionsCount ?? 0,
        level: isFuture ? 0 : getHeatmapLevel(chants),
        isFuture,
      });
    }

    columns.push({
      weekIndex: week,
      monthLabel,
      cells,
    });
  }

  return columns;
}

export function formatDurationMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${pad2(mins)}:${pad2(secs)}`;
}

export function formatTotalPracticeTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hours === 0) {
    return `${mins}m`;
  }
  return `${hours}h ${mins}m`;
}
