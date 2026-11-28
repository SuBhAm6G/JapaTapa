import React from 'react';

interface PadmaMayuraMandalaProps {
  readonly className?: string;
  readonly dhyanaActive?: boolean;
}

/**
 * Ambient Padma-Mayura Mandala for Krishna Klesha Nashaya.
 * Uses shared <defs> + <use> geometry (<3KB) and GPU-only CSS transform/opacity.
 */
export const PadmaMayuraMandala: React.FC<PadmaMayuraMandalaProps> = ({
  className = 'w-[312px] h-[312px] sm:w-[360px] sm:h-[360px]',
  dhyanaActive = false,
}) => {
  const outerAngles = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const innerAngles = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <svg
      viewBox="0 0 340 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      data-dhyana-softened={dhyanaActive ? 'true' : 'false'}
      className={`pointer-events-none select-none transition-opacity duration-500 ${
        dhyanaActive ? 'opacity-[0.09]' : 'opacity-[0.14]'
      } ${className}`}
    >
      <defs>
        <g id="pm-mayur-motif">
          <path
            d="M170 10C176 20 176 31 170 40C164 31 164 20 170 10Z"
            stroke="var(--accent-primary)"
            strokeWidth="1.25"
          />
          <ellipse
            cx="170"
            cy="24"
            rx="3.4"
            ry="5.2"
            stroke="var(--accent-gold)"
            strokeWidth="1.05"
          />
          <circle cx="170" cy="23" r="1.4" fill="var(--accent-primary)" />
          <path
            d="M159 38Q170 31 181 38"
            stroke="var(--accent-gold)"
            strokeWidth="0.95"
            strokeLinecap="round"
          />
        </g>

        <g id="pm-inner-petal">
          <path
            d="M170 68C178 83 178 100 170 112C162 100 162 83 170 68Z"
            stroke="var(--accent-gold)"
            strokeWidth="1.15"
          />
          <circle cx="170" cy="60" r="1.6" fill="var(--accent-primary)" />
        </g>
      </defs>

      {/* Outer Ring: 16 Mayur Pankh & lotus tips (110s clockwise) */}
      <g className="mandala-spin mandala-layer-padma-outer">
        <circle
          cx="170"
          cy="170"
          r="158"
          stroke="var(--accent-gold)"
          strokeWidth="0.9"
          strokeDasharray="3 6"
        />
        <circle
          cx="170"
          cy="170"
          r="134"
          stroke="var(--accent-primary)"
          strokeWidth="1.05"
        />
        {outerAngles.map((deg) => (
          <use key={deg} href="#pm-mayur-motif" transform={`rotate(${deg} 170 170)`} />
        ))}
      </g>

      {/* Inner Ring: Dotted filigree & 12 geometric petals (85s counter-clockwise) */}
      <g className="mandala-spin mandala-layer-padma-inner">
        <circle
          cx="170"
          cy="170"
          r="116"
          stroke="var(--accent-primary)"
          strokeWidth="1.15"
          strokeDasharray="1.8 6.5"
        />
        <circle
          cx="170"
          cy="170"
          r="76"
          stroke="var(--accent-gold)"
          strokeWidth="1"
        />
        {innerAngles.map((deg) => (
          <use key={deg} href="#pm-inner-petal" transform={`rotate(${deg} 170 170)`} />
        ))}
      </g>

      {/* Core: Calm inner sacred ring & bindu */}
      <g className="mandala-spin mandala-layer-padma-core">
        <circle
          cx="170"
          cy="170"
          r="46"
          stroke="var(--accent-primary)"
          strokeWidth="1"
          strokeDasharray="2 4"
        />
        <circle cx="170" cy="170" r="24" stroke="var(--accent-gold)" strokeWidth="1.2" />
        <circle cx="170" cy="170" r="4.5" fill="var(--accent-gold)" />
      </g>
    </svg>
  );
};

/**
 * Centerpiece Surya Mandala (Solar Wheel) for the Gayatri Mantra preview page.
 * Built with shared <defs> + <use> primitives (<3KB) and 3 GPU-composited <g> layers.
 */
export const SuryaMandalaCenterpiece: React.FC<{ readonly className?: string }> = ({
  className = 'w-56 h-56 sm:w-64 sm:h-64',
}) => {
  const pairAngles = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <svg
      viewBox="0 0 320 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`pointer-events-none select-none opacity-[0.84] ${className}`}
    >
      <defs>
        <radialGradient id="suryaBinduGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--accent-gold-bright)" stopOpacity="0.95" />
          <stop offset="45%" stopColor="var(--accent-gold)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
        </radialGradient>

        {/* Pair of alternating long + short rays => 12 uses = 24 rays */}
        <g id="surya-ray-pair">
          <path
            d="M160 12L163.2 46H156.8L160 12Z"
            fill="var(--accent-gold)"
            fillOpacity="0.58"
            stroke="var(--accent-primary)"
            strokeWidth="0.95"
          />
          <path
            d="M160 28L162 48H158L160 28Z"
            fill="var(--accent-primary)"
            fillOpacity="0.45"
            transform="rotate(15 160 160)"
          />
        </g>

        <g id="surya-lotus-petal">
          <path
            d="M160 56C171 76 171 98 160 112C149 98 149 76 160 56Z"
            fill="var(--accent-gold)"
            fillOpacity="0.16"
            stroke="var(--accent-primary)"
            strokeWidth="1.2"
          />
          <path
            d="M160 68C165 80 165 94 160 104C155 94 155 80 160 68Z"
            stroke="var(--accent-gold)"
            strokeWidth="0.9"
          />
        </g>
      </defs>

      {/* Outer Ring: 24 alternating rays + fine dotted halo (80s clockwise) */}
      <g className="mandala-spin mandala-layer-surya-outer">
        <circle
          cx="160"
          cy="160"
          r="150"
          stroke="var(--accent-gold)"
          strokeWidth="1.15"
          strokeDasharray="2 7"
        />
        <circle
          cx="160"
          cy="160"
          r="112"
          stroke="var(--accent-primary)"
          strokeWidth="1.2"
        />
        {pairAngles.map((deg) => (
          <use key={deg} href="#surya-ray-pair" transform={`rotate(${deg} 160 160)`} />
        ))}
      </g>

      {/* Middle Ring: 12-petal sacred lotus geometry (55s counter-clockwise) */}
      <g className="mandala-spin mandala-layer-surya-mid">
        <circle
          cx="160"
          cy="160"
          r="98"
          stroke="var(--accent-gold)"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        <circle
          cx="160"
          cy="160"
          r="52"
          stroke="var(--accent-primary)"
          strokeWidth="1.15"
        />
        {pairAngles.map((deg) => (
          <use key={deg} href="#surya-lotus-petal" transform={`rotate(${deg} 160 160)`} />
        ))}
      </g>

      {/* Core: Surya Bindu gently breathing (6s ease-in-out) */}
      <g className="mandala-spin mandala-layer-surya-core">
        <circle cx="160" cy="160" r="40" fill="url(#suryaBinduGlow)" />
        <circle
          cx="160"
          cy="160"
          r="30"
          stroke="var(--accent-gold)"
          strokeWidth="1.5"
        />
        <circle
          cx="160"
          cy="160"
          r="17"
          stroke="var(--accent-primary)"
          strokeWidth="1.2"
        />
        <circle cx="160" cy="160" r="6.5" fill="var(--accent-gold-bright)" />
        <circle cx="160" cy="160" r="2.8" fill="var(--accent-primary)" />
      </g>
    </svg>
  );
};
