import React, { useMemo, useState } from 'react';
import {
  PACE_CONFIG,
  computeStatsSummary,
  formatDurationMmSs,
  formatTotalPracticeTime,
  getActiveSessions,
  getMantraById,
  type JapaSessionRecord,
  type MantraId,
} from '../domain';
import { ContributionHeatmap } from '../components';

interface StatsViewProps {
  readonly sessions: readonly JapaSessionRecord[];
  readonly onDeleteSession: (id: string) => void;
  readonly onBackToPractice: () => void;
}

export const StatsView: React.FC<StatsViewProps> = ({
  sessions,
  onDeleteSession,
  onBackToPractice,
}) => {
  const [mantraFilter, setMantraFilter] = useState<'all' | MantraId>('all');

  const activeSessions = useMemo(() => getActiveSessions(sessions), [sessions]);
  const summary = useMemo(() => computeStatsSummary(activeSessions), [activeSessions]);

  const filteredHistory = useMemo(() => {
    const list =
      mantraFilter === 'all'
        ? activeSessions
        : activeSessions.filter((s) => s.mantraId === mantraFilter);
    return [...list].sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt));
  }, [activeSessions, mantraFilter]);

  return (
    <div className="w-full max-w-3xl mx-auto space-y-5 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display-serif text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
            Practice Log <span className="font-normal text-[var(--ink-muted)]">(Sadhana Patra)</span>
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-0.5">
            Local-first chronicle of your daily discipline and lifetime chanting
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToPractice}
          className="liquid-btn rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
        >
          Back to Practice
        </button>
      </div>

      {/* Streak & Lifetime Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="celestial-glass rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Current Streak
          </div>
          <div className="text-[11px] text-[var(--accent-primary)] font-medium">(Abhyasa)</div>
          <div className="font-display-serif text-3xl font-bold text-[var(--ink-primary)] mt-1 tabular-nums">
            {summary.currentStreak} <span className="text-sm font-normal">days</span>
          </div>
        </div>

        <div className="celestial-glass rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Longest Streak
          </div>
          <div className="text-[11px] text-[var(--accent-gold)] font-medium">(Akhanda Dhara)</div>
          <div className="font-display-serif text-3xl font-bold text-[var(--ink-primary)] mt-1 tabular-nums">
            {summary.longestStreak} <span className="text-sm font-normal">days</span>
          </div>
        </div>

        <div className="celestial-glass rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Lifetime Chants
          </div>
          <div className="text-[11px] text-[var(--ink-muted)]">(Avritti)</div>
          <div className="font-display-serif text-3xl font-bold text-[var(--ink-primary)] mt-1 tabular-nums">
            {summary.totalChants.toLocaleString()}
          </div>
        </div>

        <div className="celestial-glass rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Full Malas · Time
          </div>
          <div className="text-[11px] text-[var(--ink-muted)]">108-bead cycles</div>
          <div className="font-display-serif text-2xl sm:text-3xl font-bold text-[var(--ink-primary)] mt-1 tabular-nums">
            {summary.totalCompletedMalas}{' '}
            <span className="text-sm font-normal text-[var(--ink-secondary)]">
              · {formatTotalPracticeTime(summary.totalDurationSeconds)}
            </span>
          </div>
        </div>
      </div>

      {/* GitHub-Style Contribution Heatmap */}
      <ContributionHeatmap sessions={activeSessions} />

      {/* Session History */}
      <section
        aria-label="Session history"
        className="celestial-glass rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-[var(--shadow-soft)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display-serif text-xl font-bold text-[var(--ink-primary)]">
            Session History
          </h2>
          <div className="flex items-center gap-2">
            <label htmlFor="history-mantra-filter" className="text-xs text-[var(--ink-muted)]">
              Filter:
            </label>
            <select
              id="history-mantra-filter"
              value={mantraFilter}
              onChange={(e) => setMantraFilter(e.target.value as 'all' | MantraId)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
            >
              <option value="all">All Mantras</option>
              <option value="krishna-klesha-nashaya">Krishna Klesha Nashaya</option>
            </select>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-sm text-[var(--ink-muted)]">
            No completed or saved sessions yet. Begin a practice to record your Sadhana.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {filteredHistory.map((session) => {
              const mantra = getMantraById(session.mantraId);
              const paceMeta = PACE_CONFIG[session.pace];
              const dt = new Date(session.endedAt);
              const dateLabel = dt.toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              });

              return (
                <li
                  key={session.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[var(--ink-primary)]">
                        {mantra.name}
                      </span>
                      {session.extendedCount > 0 && (
                        <span className="rounded-full bg-[var(--accent-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-primary-deep)]">
                          +{session.extendedCount} Vardhana
                        </span>
                      )}
                      {!session.completed && (
                        <span className="rounded-full bg-[var(--bg-surface-muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                          Partial
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      {dateLabel} · {paceMeta.label} ({paceMeta.sanskritTerm}) ·{' '}
                      {session.mode === 'pravaha' ? 'Auto Flow (Pravaha)' : 'Manual Tap'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                        {session.completedCount} chants
                      </div>
                      <div className="text-xs text-[var(--ink-muted)] tabular-nums">
                        {formatDurationMmSs(session.durationSeconds)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(session.id)}
                      aria-label={`Delete session from ${dateLabel}`}
                      className="rounded-lg px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
