import React from 'react';

interface SankalpaFloralBackdropProps {
  readonly enhancedEffects?: boolean;
}

interface FlowerPlacement {
  readonly id: string;
  readonly kind: 'lotus' | 'parijat' | 'aparajita' | 'kadamba' | 'marigold';
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly rot: number;
  readonly anim: 'a' | 'b';
}

const SCATTERED_FLOWERS: readonly FlowerPlacement[] = [
  // Top edge & upper region
  { id: 'f1', kind: 'lotus', x: 74, y: 54, scale: 1.18, rot: -14, anim: 'a' },
  { id: 'f2', kind: 'parijat', x: 188, y: 48, scale: 1.05, rot: 18, anim: 'b' },
  { id: 'f3', kind: 'marigold', x: 316, y: 62, scale: 1.12, rot: 8, anim: 'a' },
  { id: 'f4', kind: 'aparajita', x: 438, y: 56, scale: 1.08, rot: -20, anim: 'b' },
  { id: 'f5', kind: 'lotus', x: 560, y: 70, scale: 1.15, rot: 22, anim: 'a' },

  // Upper-mid band (behind Full Mala & preset pills)
  { id: 'f6', kind: 'kadamba', x: 112, y: 158, scale: 1.1, rot: 0, anim: 'b' },
  { id: 'f7', kind: 'aparajita', x: 242, y: 146, scale: 1.02, rot: 16, anim: 'a' },
  { id: 'f8', kind: 'parijat', x: 368, y: 154, scale: 1.14, rot: -12, anim: 'b' },
  { id: 'f9', kind: 'marigold', x: 508, y: 164, scale: 1.04, rot: 24, anim: 'a' },

  // Center band (behind custom stepper & Pace cards)
  { id: 'f10', kind: 'lotus', x: 66, y: 266, scale: 1.08, rot: 12, anim: 'b' },
  { id: 'f11', kind: 'parijat', x: 182, y: 264, scale: 1.18, rot: -22, anim: 'a' },
  { id: 'f12', kind: 'lotus', x: 320, y: 258, scale: 1.22, rot: 6, anim: 'b' },
  { id: 'f13', kind: 'aparajita', x: 454, y: 268, scale: 1.12, rot: -15, anim: 'a' },
  { id: 'f14', kind: 'kadamba', x: 572, y: 262, scale: 1.05, rot: 0, anim: 'b' },

  // Lower-mid band (behind Mode & Begin Practice CTA)
  { id: 'f15', kind: 'marigold', x: 128, y: 368, scale: 1.1, rot: -18, anim: 'a' },
  { id: 'f16', kind: 'aparajita', x: 266, y: 362, scale: 1.06, rot: 20, anim: 'b' },
  { id: 'f17', kind: 'kadamba', x: 396, y: 374, scale: 1.08, rot: 0, anim: 'a' },
  { id: 'f18', kind: 'parijat', x: 518, y: 364, scale: 1.16, rot: 14, anim: 'b' },

  // Bottom corners & lower edge
  { id: 'f19', kind: 'lotus', x: 88, y: 456, scale: 1.14, rot: 16, anim: 'a' },
  { id: 'f20', kind: 'parijat', x: 222, y: 458, scale: 1.02, rot: -10, anim: 'b' },
  { id: 'f21', kind: 'lotus', x: 362, y: 454, scale: 1.06, rot: -16, anim: 'a' },
  { id: 'f22', kind: 'aparajita', x: 544, y: 452, scale: 1.2, rot: -20, anim: 'b' },
];

/**
 * Richly scattered colorful blooming inline-SVG flowers placed behind
 * the Session Goal (Sankalpa) Liquid Glass card so petals refract everywhere across the glass.
 */
export const SankalpaFloralBackdrop: React.FC<SankalpaFloralBackdropProps> = ({
  enhancedEffects = false,
}) => {
  return (
    <div
      data-testid="sankalpa-floral-backdrop"
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-x-6 -inset-y-5 z-0 overflow-visible select-none transition-opacity duration-500 ${
        enhancedEffects ? 'opacity-85' : 'opacity-30'
      }`}
    >
      <svg
        viewBox="0 0 640 520"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
      >
        <defs>
          <radialGradient id="sfLotusGrad" cx="45%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#FFE1E8" />
            <stop offset="55%" stopColor="#E47490" />
            <stop offset="100%" stopColor="#B64462" />
          </radialGradient>
          <radialGradient id="sfBlueGrad" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#BED9FA" />
            <stop offset="55%" stopColor="#5682BE" />
            <stop offset="100%" stopColor="#2B5288" />
          </radialGradient>
          <radialGradient id="sfKadambaGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFF2BF" />
            <stop offset="55%" stopColor="#E4B042" />
            <stop offset="100%" stopColor="#9C6916" />
          </radialGradient>
          <radialGradient id="sfMarigoldGrad" cx="45%" cy="35%" r="72%">
            <stop offset="0%" stopColor="#FFE89E" />
            <stop offset="52%" stopColor="#F09D38" />
            <stop offset="100%" stopColor="#C85D1E" />
          </radialGradient>

          {/* Rose Kamala Lotus */}
          <g id="sf-lotus">
            <path
              d="M-8 6C-26 -8 -40 -2 -42 14C-26 20 -12 16 -8 6Z"
              fill="#5E8A6E"
              fillOpacity="0.62"
            />
            <path d="M0 -34C10 -18 10 -4 0 4C-10 -4 -10 -18 0 -34Z" fill="url(#sfLotusGrad)" />
            <path
              d="M0 -30C9 -16 9 -3 0 4C-9 -3 -9 -16 0 -30Z"
              fill="url(#sfLotusGrad)"
              transform="rotate(52)"
            />
            <path
              d="M0 -30C9 -16 9 -3 0 4C-9 -3 -9 -16 0 -30Z"
              fill="url(#sfLotusGrad)"
              transform="rotate(-52)"
            />
            <path
              d="M0 -24C8 -12 8 -1 0 4C-8 -1 -8 -12 0 -24Z"
              fill="#F7BAC7"
              transform="rotate(102)"
            />
            <path
              d="M0 -24C8 -12 8 -1 0 4C-8 -1 -8 -12 0 -24Z"
              fill="#F7BAC7"
              transform="rotate(-102)"
            />
            <circle cx="0" cy="-2" r="6.5" fill="#F2C34E" />
            <circle cx="0" cy="-2" r="3" fill="#D9742B" />
          </g>

          {/* Coral-White Parijat Blossom */}
          <g id="sf-parijat">
            <circle cx="0" cy="-11" r="6" fill="#FFFDF8" stroke="#E2C792" strokeWidth="0.8" />
            <circle cx="10.5" cy="-3.5" r="6" fill="#FFFDF8" stroke="#E2C792" strokeWidth="0.8" />
            <circle cx="6.5" cy="9" r="6" fill="#FFFDF8" stroke="#E2C792" strokeWidth="0.8" />
            <circle cx="-6.5" cy="9" r="6" fill="#FFFDF8" stroke="#E2C792" strokeWidth="0.8" />
            <circle cx="-10.5" cy="-3.5" r="6" fill="#FFFDF8" stroke="#E2C792" strokeWidth="0.8" />
            <circle cx="0" cy="0" r="4.2" fill="#E4682C" />
            <circle cx="0" cy="0" r="1.8" fill="#F7C96E" />
          </g>

          {/* Sapphire Aparajita Blossom */}
          <g id="sf-aparajita">
            <path
              d="M6 6C24 -6 38 2 38 18C22 22 10 16 6 6Z"
              fill="#4B785D"
              fillOpacity="0.58"
            />
            <path
              d="M0 -24C16 -24 24 -7 14 9C7 18 -7 18 -14 9C-24 -7 -16 -24 0 -24Z"
              fill="url(#sfBlueGrad)"
            />
            <ellipse cx="0" cy="1" rx="5" ry="7" fill="#FCF9F2" />
            <circle cx="0" cy="3" r="2.3" fill="#E2B24C" />
          </g>

          {/* Golden Kadamba Sphere */}
          <g id="sf-kadamba">
            <circle cx="0" cy="0" r="15" fill="url(#sfKadambaGrad)" />
            <circle cx="0" cy="0" r="19" stroke="#E4B042" strokeWidth="1.2" strokeDasharray="2 4" />
          </g>

          {/* Saffron-Amber Genda / Marigold */}
          <g id="sf-marigold">
            <circle cx="0" cy="-10" r="7.5" fill="url(#sfMarigoldGrad)" />
            <circle cx="9.5" cy="-3" r="7.5" fill="url(#sfMarigoldGrad)" />
            <circle cx="6" cy="8.5" r="7.5" fill="url(#sfMarigoldGrad)" />
            <circle cx="-6" cy="8.5" r="7.5" fill="url(#sfMarigoldGrad)" />
            <circle cx="-9.5" cy="-3" r="7.5" fill="url(#sfMarigoldGrad)" />
            <circle cx="0" cy="0" r="6.5" fill="#F9CF5E" />
            <circle cx="0" cy="0" r="3" fill="#C85D1E" />
          </g>
        </defs>

        {SCATTERED_FLOWERS.map((f) => (
          <g key={f.id} transform={`translate(${f.x}, ${f.y})`}>
            <g className={f.anim === 'a' ? 'floral-bloom-a' : 'floral-bloom-b'}>
              <use
                href={`#sf-${f.kind}`}
                transform={`rotate(${f.rot}) scale(${f.scale})`}
              />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
};
