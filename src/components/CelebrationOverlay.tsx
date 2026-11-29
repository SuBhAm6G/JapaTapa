import React from 'react';

interface CelebrationOverlayProps {
  readonly active: boolean;
}

interface PetalSpec {
  readonly id: number;
  readonly leftPct: number;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly scale: number;
  readonly variant: 'parijat' | 'lotus';
}

const CELEBRATION_PETALS: readonly PetalSpec[] = [
  { id: 1, leftPct: 8, delaySec: 0, durationSec: 6.2, scale: 0.9, variant: 'parijat' },
  { id: 2, leftPct: 16, delaySec: 0.6, durationSec: 7.1, scale: 0.78, variant: 'lotus' },
  { id: 3, leftPct: 24, delaySec: 0.25, durationSec: 6.6, scale: 0.95, variant: 'parijat' },
  { id: 4, leftPct: 33, delaySec: 1.05, durationSec: 7.4, scale: 0.84, variant: 'lotus' },
  { id: 5, leftPct: 42, delaySec: 0.4, durationSec: 6.8, scale: 0.92, variant: 'parijat' },
  { id: 6, leftPct: 50, delaySec: 0.85, durationSec: 7.6, scale: 0.8, variant: 'lotus' },
  { id: 7, leftPct: 59, delaySec: 0.15, durationSec: 6.5, scale: 0.96, variant: 'parijat' },
  { id: 8, leftPct: 68, delaySec: 0.95, durationSec: 7.2, scale: 0.82, variant: 'lotus' },
  { id: 9, leftPct: 76, delaySec: 0.45, durationSec: 6.9, scale: 0.88, variant: 'parijat' },
  { id: 10, leftPct: 84, delaySec: 1.15, durationSec: 7.5, scale: 0.76, variant: 'lotus' },
  { id: 11, leftPct: 91, delaySec: 0.3, durationSec: 6.4, scale: 0.9, variant: 'parijat' },
  { id: 12, leftPct: 47, delaySec: 1.4, durationSec: 7.8, scale: 0.86, variant: 'parijat' },
];

/**
 * Rewarding, soothing end-of-session celebration layer for Celestial mode:
 * soft lotus sanctum halo + drifting inline-SVG Parijat and lotus petals.
 */
export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({ active }) => {
  if (!active) return null;

  return (
    <div
      data-testid="celestial-celebration"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden select-none"
    >
      {/* Soothing Lotus Sanctum Halo behind the completion view */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="celebration-lotus-halo w-[320px] h-[320px] sm:w-[440px] sm:h-[440px] rounded-full" />
      </div>

      {/* Shared SVG Petal Definitions */}
      <svg className="sr-only" width="0" height="0" aria-hidden="true">
        <defs>
          <g id="celestial-parijat">
            <circle cx="12" cy="5.5" r="3.4" fill="#FCF9F2" stroke="#D4AD5C" strokeWidth="0.6" />
            <circle cx="18" cy="10" r="3.4" fill="#FCF9F2" stroke="#D4AD5C" strokeWidth="0.6" />
            <circle cx="15.8" cy="17" r="3.4" fill="#FCF9F2" stroke="#D4AD5C" strokeWidth="0.6" />
            <circle cx="8.2" cy="17" r="3.4" fill="#FCF9F2" stroke="#D4AD5C" strokeWidth="0.6" />
            <circle cx="6" cy="10" r="3.4" fill="#FCF9F2" stroke="#D4AD5C" strokeWidth="0.6" />
            <circle cx="12" cy="12" r="2.5" fill="#D4743B" />
          </g>
          <g id="celestial-lotus-petal">
            <path
              d="M12 2C16.5 7.5 16.5 16 12 21C7.5 16 7.5 7.5 12 2Z"
              fill="#F7E4B2"
              fillOpacity="0.92"
              stroke="#B68D40"
              strokeWidth="0.8"
            />
          </g>
        </defs>
      </svg>

      {/* Drifting Parijat & Golden Lotus Petals */}
      {CELEBRATION_PETALS.map((petal) => (
        <svg
          key={petal.id}
          viewBox="0 0 24 24"
          style={{
            left: `${petal.leftPct}%`,
            animationDelay: `${petal.delaySec}s`,
            animationDuration: `${petal.durationSec}s`,
          }}
          className="parijat-drift-petal absolute -top-8 w-6 h-6"
        >
          <use
            href={petal.variant === 'parijat' ? '#celestial-parijat' : '#celestial-lotus-petal'}
            transform={`scale(${petal.scale})`}
          />
        </svg>
      ))}
    </div>
  );
};
