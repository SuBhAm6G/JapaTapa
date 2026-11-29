import React from 'react';

interface LiquidGlassBackdropProps {
  readonly enabled: boolean;
}

/**
 * Layer 1: Slow-drifting ambient colour fields (sandalwood gold, peacock teal, ivory blooms)
 * positioned behind the glass cards so Liquid Glass lenses have rich light and colour to bend.
 */
export const LiquidGlassBackdrop: React.FC<LiquidGlassBackdropProps> = ({ enabled }) => {
  if (!enabled) return null;

  return (
    <div
      data-testid="liquid-ambient-backdrop"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden select-none z-0"
    >
      {/* Top-left warm sandalwood gold bloom */}
      <div className="ambient-bloom ambient-bloom-gold absolute -top-24 -left-20 w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] rounded-full" />
      {/* Center-right deep peacock teal refraction field */}
      <div className="ambient-bloom ambient-bloom-teal absolute top-[28%] -right-24 w-[320px] h-[320px] sm:w-[440px] sm:h-[440px] rounded-full" />
      {/* Lower-left luminous ivory & teal caustic */}
      <div className="ambient-bloom ambient-bloom-ivory absolute bottom-[-80px] left-[12%] w-[300px] h-[300px] sm:w-[420px] sm:h-[420px] rounded-full" />
    </div>
  );
};
