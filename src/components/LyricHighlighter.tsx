import React from 'react';
import { SCRIPT_LABELS, type PadaDefinition, type ScriptId } from '../domain';
import { useLiquidSheen } from '../hooks';

interface LyricHighlighterProps {
  readonly padas: readonly PadaDefinition[];
  readonly script: ScriptId;
  readonly onScriptChange: (script: ScriptId) => void;
  readonly activePadaIndex: number | null;
  readonly padaProgress?: number;
  readonly isFlowActive: boolean;
  readonly enhancedEffects?: boolean;
}

const SCRIPT_ORDER: readonly ScriptId[] = ['iast', 'devanagari', 'bangla'];

function getScriptTypographyClasses(script: ScriptId): string {
  if (script === 'devanagari') {
    return 'font-script-devanagari text-[1.28rem] sm:text-[1.48rem] leading-[1.72] tracking-[0.005em]';
  }
  if (script === 'bangla') {
    return 'font-script-bangla text-[1.26rem] sm:text-[1.46rem] leading-[1.72] tracking-[0.005em]';
  }
  return 'font-script-iast text-[1.42rem] sm:text-[1.66rem] leading-[1.46] tracking-[0.018em]';
}

const SacredOrnamentDivider: React.FC = () => (
  <div className="flex items-center justify-center gap-2.5 my-1 opacity-55" aria-hidden="true">
    <span className="h-px w-10 bg-gradient-to-r from-transparent to-[var(--accent-gold)]" />
    <svg viewBox="0 0 14 14" className="w-2.5 h-2.5 text-[var(--accent-gold)]" fill="currentColor">
      <path d="M7 0.5L8.7 5.3L13.5 7L8.7 8.7L7 13.5L5.3 8.7L0.5 7L5.3 5.3Z" />
    </svg>
    <span className="h-px w-10 bg-gradient-to-l from-transparent to-[var(--accent-gold)]" />
  </div>
);

export const LyricHighlighter: React.FC<LyricHighlighterProps> = ({
  padas,
  script,
  onScriptChange,
  activePadaIndex,
  padaProgress = 0,
  isFlowActive,
  enhancedEffects = false,
}) => {
  const typographyClasses = getScriptTypographyClasses(script);
  const sheenHandlers = useLiquidSheen(enhancedEffects);

  return (
    <section
      aria-label="Mantra Text"
      {...sheenHandlers}
      className="celestial-glass w-full max-w-lg mx-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-4 py-4 sm:px-7 sm:py-5 shadow-[var(--shadow-soft)]"
    >
      {/* 3-Script Instant Pill Switcher */}
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[var(--ink-muted)]">
          Script
        </span>
        <div
          role="radiogroup"
          aria-label="Mantra script selector"
          className="liquid-pill-track inline-flex rounded-full bg-[var(--bg-surface-muted)] p-0.5 border border-[var(--border-subtle)]"
        >
          {SCRIPT_ORDER.map((id) => {
            const selected = script === id;
            const meta = SCRIPT_LABELS[id];
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onScriptChange(id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  id === 'devanagari'
                    ? 'font-script-devanagari'
                    : id === 'bangla'
                      ? 'font-script-bangla'
                      : ''
                } ${
                  selected
                    ? 'liquid-btn-primary bg-[var(--accent-primary)] text-[#FCF9F2] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {meta.nativeLabel}
              </button>
            );
          })}
        </div>
      </div>

      <SacredOrnamentDivider />

      {/* Pada-by-Pada Synchronized Lyric Display with Couplet Breathing & Underline Sweep */}
      <div className={`flex flex-col items-center text-center py-1 ${typographyClasses}`}>
        {padas.map((pada, idx) => {
          const isHighlighted =
            activePadaIndex !== null && pada.index === activePadaIndex;
          const clampedProgress = Math.max(0, Math.min(1, padaProgress));
          const lineClass =
            activePadaIndex === null
              ? 'text-[var(--ink-primary)] font-medium opacity-95'
              : isHighlighted
                ? 'pada-line--active'
                : 'pada-line--inactive';

          // Gentle hemistich breath gap between first half (Pada 1-2) and second half (Pada 3-4)
          const coupletGap = idx === 2 ? 'mt-2' : idx > 0 ? 'mt-0.5' : '';

          return (
            <div
              key={pada.index}
              data-pada-index={pada.index}
              data-active={isHighlighted ? 'true' : 'false'}
              className={`pada-line w-full px-3 py-0.5 ${coupletGap} ${lineClass}`}
            >
              <span className="pada-text">{pada.text[script]}</span>
              <div className="pada-progress-track" aria-hidden="true">
                <div
                  className="pada-progress-fill"
                  style={{
                    transform: isHighlighted
                      ? `scaleX(${clampedProgress.toFixed(3)})`
                      : 'scaleX(0)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <SacredOrnamentDivider />

      {isFlowActive && (
        <p className="mt-2 text-center text-[11px] text-[var(--ink-muted)] tracking-wide">
          Auto Flow (<span className="italic">Pravaha</span>) · synchronized recitation
        </p>
      )}
    </section>
  );
};
