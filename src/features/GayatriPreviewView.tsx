import React from 'react';
import { SuryaMandalaCenterpiece } from '../components';

interface GayatriPreviewViewProps {
  readonly onReturnToKrishna: () => void;
}

export const GayatriPreviewView: React.FC<GayatriPreviewViewProps> = ({
  onReturnToKrishna,
}) => {
  return (
    <div className="w-full max-w-lg mx-auto py-4 sm:py-8 px-2 flex flex-col items-center">
      {/* Centerpiece Spinning Surya Mandala */}
      <div className="parallax-layer-mandala relative z-10 -mb-6 flex items-center justify-center">
        <SuryaMandalaCenterpiece className="w-56 h-56 sm:w-64 sm:h-64" />
      </div>

      <div className="celestial-glass relative z-10 w-full rounded-3xl border border-[var(--border-gold)] bg-[var(--bg-surface)]/92 p-7 sm:p-9 text-center shadow-[var(--shadow-soft)]">
        <span className="inline-flex items-center rounded-full bg-[var(--accent-gold-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-primary-deep)]">
          Solar Preview · Coming Soon
        </span>

        <h1 className="font-display-serif text-3xl sm:text-4xl font-bold text-[var(--ink-primary)] mt-4">
          Gayatri Mantra
        </h1>
        <p className="text-xs uppercase tracking-[0.16em] text-[var(--accent-primary)] font-semibold mt-1">
          Sāvitrī Gāyatrī · Pratiṣṭhā in Progress
        </p>

        <p className="mt-5 text-sm sm:text-base leading-relaxed text-[var(--ink-secondary)]">
          <em>Gayatri Sadhana</em> — Pratishtha in progress. We are carefully crafting the sacred
          cadence, script accuracy, and visual atmosphere for Gayatri Mantra. Currently
          unavailable; returning soon.
        </p>

        <div className="mt-7">
          <button
            type="button"
            onClick={onReturnToKrishna}
            className="liquid-btn-primary inline-flex items-center justify-center rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-[#FFFBF2] hover:bg-[var(--accent-primary-deep)] transition-colors cursor-pointer"
          >
            Return to Krishna Klesha Nashaya
          </button>
        </div>
      </div>
    </div>
  );
};
