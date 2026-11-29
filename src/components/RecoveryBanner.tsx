import React from 'react';
import { formatDurationMmSs, getMantraById, type ActiveSessionState } from '../domain';

interface RecoveryBannerProps {
  readonly recoverableSession: ActiveSessionState;
  readonly onResume: () => void;
  readonly onDiscard: () => void;
}

export const RecoveryBanner: React.FC<RecoveryBannerProps> = ({
  recoverableSession,
  onResume,
  onDiscard,
}) => {
  const mantra = getMantraById(recoverableSession.mantraId);
  const seconds = Math.floor(recoverableSession.elapsedActiveMs / 1000);

  return (
    <div
      role="region"
      aria-label="Unfinished session recovery"
      className="celestial-glass w-full max-w-md mx-auto mb-4 rounded-2xl border border-[var(--border-gold)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-soft)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent-gold)]">
            Resume Unfinished Practice
          </p>
          <p className="text-sm font-semibold text-[var(--ink-primary)] mt-0.5">
            {mantra.name} · {recoverableSession.completedCount}/{recoverableSession.targetCount} chants
          </p>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Elapsed {formatDurationMmSs(seconds)} · saved safely offline
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onResume}
          className="liquid-btn-primary flex-1 rounded-xl bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-[#FCF9F2] hover:bg-[var(--accent-primary-deep)] cursor-pointer"
        >
          Resume Session
        </button>
        <button
          type="button"
          onClick={onDiscard}
          className="liquid-btn rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
};
