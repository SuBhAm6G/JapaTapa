import React, { useMemo, useState } from 'react';
import {
  buildHeatmapGrid,
  formatDurationMmSs,
  parseLocalDateKey,
  type HeatmapCell,
  type HeatmapLevel,
  type JapaSessionRecord,
} from '../domain';

interface ContributionHeatmapProps {
  readonly sessions: readonly JapaSessionRecord[];
}

const LEVEL_COLORS: Readonly<Record<HeatmapLevel, string>> = {
  0: 'var(--heatmap-0)',
  1: 'var(--heatmap-1)',
  2: 'var(--heatmap-2)',
  3: 'var(--heatmap-3)',
  4: 'var(--heatmap-4)',
};

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const ContributionHeatmap: React.FC<ContributionHeatmapProps> = ({ sessions }) => {
  const [weeks, setWeeks] = useState<16 | 52>(52);
  const [selectedCell, setSelectedCell] = useState<HeatmapCell | null>(null);

  const columns = useMemo(
    () => buildHeatmapGrid(sessions, new Date(), weeks),
    [sessions, weeks],
  );

  const formattedSelected = useMemo(() => {
    if (!selectedCell) return null;
    const date = parseLocalDateKey(selectedCell.dateKey);
    const label = date.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return {
      ...selectedCell,
      label,
    };
  }, [selectedCell]);

  return (
    <section
      aria-label="Daily practice heatmap"
      className="celestial-glass rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-[var(--shadow-soft)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="font-display-serif text-lg font-bold text-[var(--ink-primary)]">
            Daily Practice Rhythm
          </h3>
          <p className="text-xs text-[var(--ink-muted)]">
            Tap or hover any day to inspect chants and practice duration
          </p>
        </div>

        <div
          role="group"
          aria-label="Heatmap range"
          className="inline-flex rounded-full bg-[var(--bg-surface-muted)] p-0.5 border border-[var(--border-subtle)]"
        >
          <button
            type="button"
            onClick={() => setWeeks(16)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
              weeks === 16
                ? 'bg-[var(--accent-primary)] text-[#FCF9F2]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            16 Weeks
          </button>
          <button
            type="button"
            onClick={() => setWeeks(52)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
              weeks === 52
                ? 'bg-[var(--accent-primary)] text-[#FCF9F2]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            12 Months
          </button>
        </div>
      </div>

      {/* Horizontally scrollable heatmap grid */}
      <div className="overflow-x-auto pb-2">
        <div className="inline-flex items-start gap-2 min-w-max">
          {/* Weekday labels */}
          <div className="flex flex-col gap-[3px] pt-5 pr-1 text-[10px] text-[var(--ink-muted)] select-none">
            {DAY_LABELS.map((day, idx) => (
              <span key={day} className="h-[12px] leading-[12px]">
                {idx % 2 === 1 ? day : ''}
              </span>
            ))}
          </div>

          {/* Week columns */}
          <div className="flex gap-[3px]">
            {columns.map((col) => (
              <div key={col.weekIndex} className="flex flex-col gap-[3px]">
                <div className="h-4 text-[10px] text-[var(--ink-muted)] leading-4 whitespace-nowrap">
                  {col.monthLabel ?? ''}
                </div>
                {col.cells.map((cell) => {
                  const isSelected = selectedCell?.dateKey === cell.dateKey;
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      disabled={cell.isFuture}
                      onMouseEnter={() => setSelectedCell(cell)}
                      onFocus={() => setSelectedCell(cell)}
                      onClick={() => setSelectedCell(cell)}
                      title={`${cell.dateKey}: ${cell.chants} chants`}
                      aria-label={`${cell.dateKey}: ${cell.chants} chants, ${formatDurationMmSs(cell.durationSeconds)}`}
                      style={{
                        backgroundColor: cell.isFuture ? 'transparent' : LEVEL_COLORS[cell.level],
                      }}
                      className={`h-[12px] w-[12px] rounded-[2.5px] transition-transform ${
                        cell.isFuture
                          ? 'border border-dashed border-[var(--border-subtle)] opacity-35 cursor-default'
                          : 'cursor-pointer hover:scale-115'
                      } ${isSelected ? 'ring-2 ring-[var(--ink-primary)] ring-offset-1' : ''}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend & Inspector */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-subtle)] text-xs">
        <div className="text-[var(--ink-secondary)] min-h-[1.25rem]">
          {formattedSelected ? (
            <span>
              <strong className="text-[var(--ink-primary)]">{formattedSelected.label}:</strong>{' '}
              {formattedSelected.chants} chants ·{' '}
              {formatDurationMmSs(formattedSelected.durationSeconds)}
            </span>
          ) : (
            <span className="text-[var(--ink-muted)]">Select a cell to view daily details</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className="inline-block h-2.5 w-2.5 rounded-[2px]"
              style={{ backgroundColor: LEVEL_COLORS[lvl] }}
              aria-hidden="true"
            />
          ))}
          <span>108+</span>
        </div>
      </div>
    </section>
  );
};
