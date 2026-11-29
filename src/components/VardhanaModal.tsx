import React, { useRef, useState } from 'react';
import {
  EXTENSION_INCREMENT_PRESETS,
  formatDurationMmSs,
  validateChantTargetInput,
} from '../domain';
import { useFocusTrap } from '../hooks';

interface VardhanaModalProps {
  readonly isOpen: boolean;
  readonly mantraName: string;
  readonly completedCount: number;
  readonly durationSeconds: number;
  readonly onExtend: (additionalChants: number) => void;
  readonly onFinishAndSave: () => void;
}

export const VardhanaModal: React.FC<VardhanaModalProps> = ({
  isOpen,
  mantraName,
  completedCount,
  durationSeconds,
  onExtend,
  onFinishAndSave,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const [customInput, setCustomInput] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);

  useFocusTrap(modalRef, isOpen);

  if (!isOpen) return null;

  const handleCustomExtend = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = validateChantTargetInput(customInput);
    if (!validation.valid) {
      setCustomError(validation.error);
      return;
    }
    setCustomError(null);
    setCustomInput('');
    onExtend(validation.value);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B262B]/45"
      role="presentation"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vardhana-title"
        className="celestial-glass w-full max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
      >
        <div className="text-center mb-5">
          <div
            className="w-12 h-12 mx-auto mb-3 rounded-full flex items-center justify-center bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]"
            aria-hidden="true"
          >
            <svg
              className="w-6 h-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </div>
          <h2
            id="vardhana-title"
            className="font-display-serif text-3xl font-semibold text-[var(--ink-primary)]"
          >
            Session Goal Complete
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-1 tabular-nums">
            <span className="font-semibold text-[var(--ink-primary)]">{completedCount}</span> chants
            completed in{' '}
            <span className="font-semibold text-[var(--ink-primary)]">
              {formatDurationMmSs(durationSeconds)}
            </span>{' '}
            · {mantraName}
          </p>
        </div>

        {/* Extend Session (Vardhana) Controls */}
        <div className="liquid-pill-track rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4 mb-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-2.5 text-center text-[var(--ink-secondary)]">
            Extend Session (Vardhana)
          </h3>

          <div className="grid grid-cols-3 gap-1.5 mb-2">
            {EXTENSION_INCREMENT_PRESETS.map((inc) => (
              <button
                key={inc}
                type="button"
                onClick={() => onExtend(inc)}
                className={`liquid-btn py-2 rounded-xl text-xs font-semibold bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--accent-primary-soft)] transition-colors cursor-pointer ${
                  inc === 108 ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-primary)]'
                }`}
              >
                {inc === 108 ? '+108 Mala' : `+${inc}`}
              </button>
            ))}
          </div>

          <form onSubmit={handleCustomExtend} className="mt-2.5">
            <div className="flex items-center gap-2">
              <label htmlFor="vardhana-custom-input" className="sr-only">
                Custom extension multiple of 3
              </label>
              <input
                id="vardhana-custom-input"
                type="number"
                min={3}
                step={3}
                value={customInput}
                onChange={(e) => {
                  setCustomInput(e.target.value);
                  setCustomError(null);
                }}
                placeholder="Custom (+3, +6...)"
                className="liquid-input flex-1 h-9 px-3 rounded-xl text-xs font-semibold border border-[var(--border-subtle)] bg-white/75 text-[var(--ink-primary)]"
              />
              <button
                type="submit"
                className="liquid-btn-gold px-3.5 h-9 rounded-xl text-xs font-semibold bg-[var(--accent-gold)] text-[#FFFDF8] hover:opacity-95 transition-opacity cursor-pointer shrink-0"
              >
                Extend
              </button>
            </div>
            {customError && (
              <p className="mt-1.5 text-[11px] text-red-700" role="alert">
                {customError}
              </p>
            )}
          </form>
        </div>

        <button
          type="button"
          onClick={onFinishAndSave}
          className="liquid-btn-primary w-full py-3.5 rounded-full text-sm font-semibold bg-[var(--accent-primary)] text-[#FCF9F2] shadow-sm hover:bg-[var(--accent-primary-deep)] transition-all active:scale-[0.98] cursor-pointer"
        >
          Finish &amp; Save Session
        </button>
      </div>
    </div>
  );
};
