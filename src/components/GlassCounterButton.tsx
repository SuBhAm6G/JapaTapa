import React, { useRef, useState } from 'react';

interface GlassCounterButtonProps {
  readonly completedCount: number;
  readonly targetCount: number;
  readonly isPravaha: boolean;
  readonly isPaused: boolean;
  readonly eyesClosedEnabled: boolean;
  readonly useGlassBlur: boolean;
  readonly reducedMotion?: boolean;
  readonly onTap: () => void;
}

interface RippleItem {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

export const GlassCounterButton: React.FC<GlassCounterButtonProps> = ({
  completedCount,
  targetCount,
  isPravaha,
  isPaused,
  eyesClosedEnabled,
  useGlassBlur,
  reducedMotion = false,
  onTap,
}) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const nextRippleIdRef = useRef(1);
  const [ripples, setRipples] = useState<RippleItem[]>([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();

    if (useGlassBlur && !reducedMotion && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
      const id = nextRippleIdRef.current;
      nextRippleIdRef.current += 1;

      setRipples((prev) => [...prev.slice(-3), { id, x, y }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 500);
    }

    onTap();
  };

  const title = isPravaha ? 'Chant' : 'Count';
  const subtitle = isPravaha
    ? isPaused
      ? 'Paused — tap to count or Resume'
      : 'Auto Flow running · tap anytime to count'
    : eyesClosedEnabled
      ? 'or tap anywhere below'
      : 'tap after each recitation';

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleClick}
      aria-label={`Count chant. ${completedCount} of ${targetCount} completed`}
      className={`japa-counter-btn ${
        useGlassBlur ? 'japa-counter-btn--glass' : ''
      } w-full max-w-[272px] py-4 sm:py-5 px-8 rounded-full text-center text-[#FCF9F2] select-none cursor-pointer focus-visible:ring-4 focus-visible:ring-[var(--accent-gold-bright)]`}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className="tap-ripple"
          style={{ left: `${r.x}px`, top: `${r.y}px` }}
        />
      ))}
      <span className="relative z-10 block font-display-serif text-3xl sm:text-[2.1rem] font-semibold tracking-wide leading-tight">
        {title}
      </span>
      <span className="relative z-10 block text-[11px] font-medium tracking-wide text-[#FCF9F2]/85 mt-0.5 tabular-nums">
        {subtitle} · {completedCount}/{targetCount}
      </span>
    </button>
  );
};
