import React from 'react';

interface WordmarkProps {
  readonly className?: string;
}

export const Wordmark: React.FC<WordmarkProps> = ({ className = '' }) => {
  return (
    <span
      className={`font-display-serif inline-flex items-baseline select-none tracking-tight ${className}`}
      aria-label="JapaTapa"
    >
      <span className="wordmark-j">J</span>
      <span className="text-[1.28em] font-semibold tracking-normal text-[var(--ink-primary)]">
        apa
      </span>
      <span className="wordmark-t ml-[0.03em]">T</span>
      <span className="text-[1.22em] font-semibold tracking-normal text-[var(--ink-primary)]">
        apa
      </span>
    </span>
  );
};
