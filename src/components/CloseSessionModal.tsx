import React, { useRef } from 'react';
import { useFocusTrap } from '../hooks';

interface CloseSessionModalProps {
  readonly isOpen: boolean;
  readonly completedCount: number;
  readonly targetCount: number;
  readonly onSaveAndClose: () => void;
  readonly onDiscard: () => void;
  readonly onCancel: () => void;
}

export const CloseSessionModal: React.FC<CloseSessionModalProps> = ({
  isOpen,
  completedCount,
  targetCount,
  onSaveAndClose,
  onDiscard,
  onCancel,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(modalRef, isOpen, onCancel);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B2529]/55"
      role="presentation"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="close-session-title"
        className="celestial-glass w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl"
      >
        <h2
          id="close-session-title"
          className="font-display-serif text-2xl font-bold text-[var(--ink-primary)]"
        >
          Close Session?
        </h2>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          You have completed <strong className="text-[var(--ink-primary)]">{completedCount}</strong> of{' '}
          <strong>{targetCount}</strong> chants in this practice. Save this progress to your Practice Log?
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onSaveAndClose}
            className="liquid-btn-primary w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[#FCF9F2] hover:bg-[var(--accent-primary-deep)] cursor-pointer"
          >
            Save Progress &amp; Close
          </button>
          <button
            type="button"
            onClick={onDiscard}
            className="liquid-btn w-full rounded-xl border border-red-300 bg-red-50/70 px-4 py-2.5 text-sm font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
          >
            Discard Session
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="liquid-btn w-full rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          >
            Continue Practice
          </button>
        </div>
      </div>
    </div>
  );
};
