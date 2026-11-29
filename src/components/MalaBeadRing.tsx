import React, { useMemo } from 'react';
import { PACE_CONFIG, computeMalaRingState, type PaceId } from '../domain';
import { PadmaMayuraMandala } from './MandalaWheels';

export interface BeadBurstEvent {
  readonly index: number;
  readonly seq: number;
}

interface MalaBeadRingProps {
  readonly completedCount: number;
  readonly targetCount: number;
  readonly activeChantProgress?: number;
  readonly reducedMotion?: boolean;
  readonly dhyanaActive?: boolean;
  readonly enhancedEffects?: boolean;
  readonly pace?: PaceId;
  readonly celebrating?: boolean;
  readonly lastBeadBurst?: BeadBurstEvent | null;
  readonly statusLabel?: string;
  readonly elapsedLabel?: string;
}

interface BeadPosition {
  readonly index: number;
  readonly cx: number;
  readonly cy: number;
}

function getBeadRadius(ringSize: number): number {
  if (ringSize <= 6) return 13.5;
  if (ringSize <= 12) return 11;
  if (ringSize <= 27) return 8.2;
  if (ringSize <= 54) return 5.5;
  return 3.45;
}

/**
 * Pure SVG/CSS 3D sculptural mala bead ring.
 * Places all beads evenly spaced around the full 360-degree circular arc
 * with layered 3D gradients and luminous active/completed bead halos.
 */
export const MalaBeadRing: React.FC<MalaBeadRingProps> = ({
  completedCount,
  targetCount,
  activeChantProgress = 0,
  reducedMotion = false,
  dhyanaActive = false,
  enhancedEffects = false,
  pace = 'madhya',
  celebrating = false,
  lastBeadBurst = null,
  statusLabel,
  elapsedLabel,
}) => {
  const ring = computeMalaRingState(completedCount, targetCount);

  const geometry = useMemo(() => {
    const center = 150;
    const radius = 114;
    const beadRadius = getBeadRadius(ring.ringSize);
    const circumference = 2 * Math.PI * radius;
    const positions: BeadPosition[] = [];

    // Distribute all beads evenly around the full 360° circular arc starting at 12 o'clock
    for (let i = 0; i < ring.ringSize; i += 1) {
      const angle = -Math.PI / 2 + (i / ring.ringSize) * Math.PI * 2;
      positions.push({
        index: i,
        cx: Number((center + radius * Math.cos(angle)).toFixed(2)),
        cy: Number((center + radius * Math.sin(angle)).toFixed(2)),
      });
    }

    return {
      center,
      radius,
      beadRadius,
      circumference,
      positions,
    };
  }, [ring.ringSize]);

  const activePos =
    ring.activeBeadIndex !== null ? geometry.positions[ring.activeBeadIndex] : undefined;
  const burstPos =
    enhancedEffects && lastBeadBurst !== null
      ? geometry.positions[lastBeadBurst.index]
      : undefined;
  const arcFraction =
    ring.ringSize > 0
      ? Math.min(1, (ring.completedInRing + (activePos ? activeChantProgress : 0)) / ring.ringSize)
      : 0;
  const arcDashOffset = geometry.circumference * (1 - arcFraction);

  // Leading luminous cord trail tip angle in radians (Effect #4)
  const cordTipAngle = -Math.PI / 2 + arcFraction * Math.PI * 2;
  const cordTipX = Number((geometry.center + geometry.radius * Math.cos(cordTipAngle)).toFixed(2));
  const cordTipY = Number((geometry.center + geometry.radius * Math.sin(cordTipAngle)).toFixed(2));
  const pranayamaDurationSec = (PACE_CONFIG[pace].totalDurationMs / 1000).toFixed(1);

  return (
    <div className="relative flex flex-col items-center justify-center">
      {ring.isMultiMala && (
        <div
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-gold)] bg-[var(--bg-surface)] px-3 py-0.5 text-xs font-medium text-[var(--ink-secondary)] shadow-xs"
          aria-live="polite"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-gold)]" />
          <span>
            Mala {ring.malaIndex} of {ring.totalMalas}
          </span>
        </div>
      )}

      <div className="relative flex items-center justify-center">
        {/* Effect #2: Breath-Synchronized Aura Halo (Pranayama Pulse) in Celestial mode */}
        {enhancedEffects && (
          <div
            aria-hidden="true"
            style={{ '--pranayama-duration': `${pranayamaDurationSec}s` } as React.CSSProperties}
            className="pranayama-aura pointer-events-none absolute w-[264px] h-[264px] sm:w-[310px] sm:h-[310px] rounded-full"
          />
        )}

        {/* Ambient spinning Padma-Mayura Mandala centered directly behind the 3D mala ring */}
        <div
          className={`pointer-events-none absolute inset-0 flex items-center justify-center ${
            enhancedEffects ? 'parallax-layer-mandala' : ''
          }`}
        >
          <div className={enhancedEffects && celebrating ? 'mandala-bloom-active' : undefined}>
            <PadmaMayuraMandala
              dhyanaActive={dhyanaActive}
              className="w-[304px] h-[304px] sm:w-[356px] sm:h-[356px]"
            />
          </div>
        </div>

        <svg
          viewBox="0 0 300 300"
          className={`relative z-10 w-[248px] h-[248px] sm:w-[288px] sm:h-[288px] overflow-visible select-none ${
            enhancedEffects ? 'parallax-layer-ring' : ''
          }`}
          role="img"
          aria-label={`Mala bead ring showing ${ring.completedInRing} of ${ring.ringSize} beads completed`}
        >
          <defs>
            {/* Completed sandalwood/brass gold 3D sphere */}
            <radialGradient id="beadCompletedGrad" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#FFF7DC" />
              <stop offset="28%" stopColor="#E6C26F" />
              <stop offset="68%" stopColor="#B68D40" />
              <stop offset="100%" stopColor="#6D4D18" />
            </radialGradient>

            {/* Active bead luminous peacock-teal 3D sphere */}
            <radialGradient id="beadActiveGrad" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#EEFCFD" />
              <stop offset="30%" stopColor="#5BA8B4" />
              <stop offset="72%" stopColor="#2F6670" />
              <stop offset="100%" stopColor="#163940" />
            </radialGradient>

            {/* Remaining natural carved bone/ivory wood bead */}
            <radialGradient id="beadRemainingGrad" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor="#EAE0CD" />
              <stop offset="84%" stopColor="#CFC0A6" />
              <stop offset="100%" stopColor="#A6957A" />
            </radialGradient>

            {/* Soft warm golden glow behind completed beads */}
            <radialGradient id="completedHaloGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F5D782" stopOpacity="0.52" />
              <stop offset="55%" stopColor="#B68D40" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#B68D40" stopOpacity="0" />
            </radialGradient>

            {/* Multi-stop luminous aura behind the active bead */}
            <radialGradient id="activeHaloGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF2C2" stopOpacity="0.88" />
              <stop offset="36%" stopColor="#64AAB5" stopOpacity="0.48" />
              <stop offset="70%" stopColor="#B68D40" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#B68D40" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Base mala cord */}
          <circle
            cx={geometry.center}
            cy={geometry.center}
            r={geometry.radius}
            fill="none"
            stroke="var(--accent-gold)"
            strokeWidth="1.6"
            strokeOpacity="0.32"
          />

          {/* Glowing progress arc along the circular cord */}
          <circle
            cx={geometry.center}
            cy={geometry.center}
            r={geometry.radius}
            fill="none"
            stroke="var(--accent-gold-bright)"
            strokeWidth="2.8"
            strokeOpacity="0.62"
            strokeLinecap="round"
            strokeDasharray={geometry.circumference}
            strokeDashoffset={arcDashOffset}
            transform={`rotate(-90 ${geometry.center} ${geometry.center})`}
          />

          {/* Subtle inner filigree circle */}
          <circle
            cx={geometry.center}
            cy={geometry.center}
            r={geometry.radius - 13}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="1.15"
            strokeOpacity="0.18"
            strokeDasharray="2 5"
          />

          {/* Active bead luminous glow halo */}
          {activePos && (
            <circle
              cx={activePos.cx}
              cy={activePos.cy}
              r={geometry.beadRadius * (3.15 + activeChantProgress * 0.55)}
              fill="url(#activeHaloGrad)"
              style={reducedMotion ? undefined : { transition: 'cx 180ms ease, cy 180ms ease' }}
            />
          )}

          {/* Effect #4: Luminous cord trail orb & bead completion spark ripple */}
          {enhancedEffects && arcFraction > 0 && arcFraction < 1 && (
            <circle
              cx={cordTipX}
              cy={cordTipY}
              r="4.2"
              fill="#FFF4CE"
              fillOpacity="0.88"
            />
          )}
          {burstPos && lastBeadBurst && (
            <circle
              key={lastBeadBurst.seq}
              cx={burstPos.cx}
              cy={burstPos.cy}
              r={geometry.beadRadius * 1.15}
              fill="none"
              stroke="#E6C26F"
              strokeWidth="2.2"
              className="bead-spark-ring"
            />
          )}

          {/* Render evenly spaced 3D beads around full circle */}
          {geometry.positions.map((pos) => {
            const isCompleted = pos.index < ring.completedInRing;
            const isActive = pos.index === ring.activeBeadIndex;
            const r = isActive ? geometry.beadRadius * 1.28 : geometry.beadRadius;
            const fillId = isActive
              ? 'url(#beadActiveGrad)'
              : isCompleted
                ? 'url(#beadCompletedGrad)'
                : 'url(#beadRemainingGrad)';

            return (
              <g key={pos.index}>
                {/* Warm glow aura behind completed beads */}
                {isCompleted && (
                  <circle
                    cx={pos.cx}
                    cy={pos.cy}
                    r={r * 1.85}
                    fill="url(#completedHaloGrad)"
                  />
                )}
                {/* Ambient occlusion drop shadow */}
                <circle
                  cx={pos.cx + 0.9}
                  cy={pos.cy + 1.4}
                  r={r}
                  fill="#243238"
                  fillOpacity={isCompleted || isActive ? 0.25 : 0.14}
                />
                {/* 3D Spherical Bead */}
                <circle
                  cx={pos.cx}
                  cy={pos.cy}
                  r={r}
                  fill={fillId}
                  fillOpacity={isCompleted || isActive ? 1 : 0.88}
                  stroke={isActive ? '#FFF9E8' : isCompleted ? '#8F6A20' : '#70511B'}
                  strokeWidth={isActive ? 1.05 : isCompleted ? 0.45 : 0.28}
                  strokeOpacity={isActive ? 0.95 : 0.45}
                />
                {/* Crisp specular highlight glint */}
                {r >= 4.2 && (
                  <ellipse
                    cx={pos.cx - r * 0.28}
                    cy={pos.cy - r * 0.3}
                    rx={r * 0.28}
                    ry={r * 0.17}
                    transform={`rotate(-28 ${pos.cx - r * 0.28} ${pos.cy - r * 0.3})`}
                    fill="#FFFFFF"
                    fillOpacity={isActive ? 0.7 : isCompleted ? 0.54 : 0.38}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Center Readout inside the Mala Ring */}
        {statusLabel && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-8 text-center">
            <span className="text-[10px] uppercase tracking-[0.18em] font-semibold px-2.5 py-0.5 rounded-full mb-1 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
              {statusLabel}
            </span>
            <div className="font-display-serif flex items-baseline justify-center leading-none text-[var(--ink-primary)]">
              <span className="text-5xl sm:text-[3.3rem] font-semibold tabular-nums">
                {completedCount}
              </span>
              <span className="text-2xl sm:text-3xl mx-1 opacity-45">/</span>
              <span className="text-2xl sm:text-3xl font-medium opacity-70 tabular-nums">
                {targetCount}
              </span>
            </div>
            {elapsedLabel && (
              <div className="mt-1.5 text-xs font-medium tracking-wider tabular-nums text-[var(--ink-muted)]">
                {elapsedLabel}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
