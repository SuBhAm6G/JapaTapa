import React from 'react';

interface MotifsProps {
  readonly enhancedEffects?: boolean;
}

/**
 * Layered (<15KB) inline SVG botanical & spiritual motifs for Krishna Klesha Nashaya:
 * Top-left Tulasi vine & Parijat buds, top-right Mayur Pankh (peacock feather) & Parijat,
 * bottom-left Kadamba spheres, Aparajita & Venu (flute), bottom-right Kamala lotus & Yamuna ripples.
 * In Celestial mode, adds subtle rising Dhupa (sacred incense) wisps and micro-parallax depth.
 */
export const KrishnaThemeMotifs: React.FC<MotifsProps> = ({ enhancedEffects = false }) => {
  return (
    <div
      className={`pointer-events-none fixed inset-0 overflow-hidden select-none z-0 ${
        enhancedEffects ? 'parallax-layer-bg' : ''
      }`}
      aria-hidden="true"
    >
      {/* Top-left: Delicate Tulasi vine & Parijat blossoms */}
      <svg
        viewBox="0 0 180 180"
        className="hidden sm:block absolute top-8 -left-4 w-40 h-40 opacity-[0.22]"
        fill="none"
      >
        <path
          d="M12 18C38 42 66 54 104 52C76 74 52 96 34 134"
          stroke="#5E7E6C"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M48 44C42 26 56 18 68 32C60 40 54 44 48 44Z"
          fill="#5E7E6C"
          fillOpacity="0.34"
          stroke="#5E7E6C"
          strokeWidth="0.9"
        />
        <path
          d="M68 68C86 64 94 78 78 88C72 82 69 75 68 68Z"
          fill="#5E7E6C"
          fillOpacity="0.3"
          stroke="#5E7E6C"
          strokeWidth="0.9"
        />
        <g transform="translate(114 52)">
          <circle cx="0" cy="-7" r="4" fill="#FCF9F2" stroke="#B68D40" strokeWidth="0.8" />
          <circle cx="6.7" cy="-2.2" r="4" fill="#FCF9F2" stroke="#B68D40" strokeWidth="0.8" />
          <circle cx="4.1" cy="5.7" r="4" fill="#FCF9F2" stroke="#B68D40" strokeWidth="0.8" />
          <circle cx="-4.1" cy="5.7" r="4" fill="#FCF9F2" stroke="#B68D40" strokeWidth="0.8" />
          <circle cx="-6.7" cy="-2.2" r="4" fill="#FCF9F2" stroke="#B68D40" strokeWidth="0.8" />
          <circle cx="0" cy="0" r="2.6" fill="#D16B3E" />
        </g>
      </svg>

      {/* Top-right: Mayur Pankh (Peacock Feather) & Parijat Blossom */}
      <svg
        viewBox="0 0 220 220"
        className="absolute -top-4 -right-6 w-44 h-44 sm:w-60 sm:h-60 opacity-[0.22] sm:opacity-[0.3]"
        fill="none"
      >
        <path
          d="M198 18C156 54 118 98 86 156"
          stroke="#5E7E6C"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M172 42C146 36 122 44 104 62M164 52C142 54 122 65 106 84M154 64C178 66 196 80 202 100M142 78C166 84 182 102 186 124M126 96C106 94 88 106 78 126"
          stroke="#5E7E6C"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
        <ellipse
          cx="148"
          cy="66"
          rx="20"
          ry="26"
          transform="rotate(-38 148 66)"
          fill="#B68D40"
          fillOpacity="0.28"
          stroke="#B68D40"
          strokeWidth="1.2"
        />
        <ellipse
          cx="148"
          cy="66"
          rx="12"
          ry="17"
          transform="rotate(-38 148 66)"
          fill="#2F6670"
          fillOpacity="0.52"
        />
        <circle cx="147" cy="65" r="5.5" fill="#243238" fillOpacity="0.7" />
        <g transform="translate(88 46)">
          <circle cx="0" cy="-9" r="5" fill="#FCF9F2" stroke="#B68D40" strokeWidth="0.9" />
          <circle cx="8.5" cy="-3" r="5" fill="#FCF9F2" stroke="#B68D40" strokeWidth="0.9" />
          <circle cx="5.2" cy="7.5" r="5" fill="#FCF9F2" stroke="#B68D40" strokeWidth="0.9" />
          <circle cx="-5.2" cy="7.5" r="5" fill="#FCF9F2" stroke="#B68D40" strokeWidth="0.9" />
          <circle cx="-8.5" cy="-3" r="5" fill="#FCF9F2" stroke="#B68D40" strokeWidth="0.9" />
          <circle cx="0" cy="0" r="3.4" fill="#D16B3E" />
        </g>
      </svg>

      {/* Bottom-left: Kadamba spheres, Aparajita blossom & minimal Venu (Flute) */}
      <svg
        viewBox="0 0 240 200"
        className="absolute -bottom-4 -left-6 w-48 h-40 sm:w-64 sm:h-52 opacity-[0.2] sm:opacity-[0.28]"
        fill="none"
      >
        <g transform="rotate(-14 90 150)">
          <rect
            x="16"
            y="142"
            width="164"
            height="10"
            rx="5"
            fill="#B68D40"
            fillOpacity="0.34"
            stroke="#8F6A28"
            strokeWidth="1.2"
          />
          <circle cx="52" cy="147" r="1.8" fill="#243238" opacity="0.65" />
          <circle cx="76" cy="147" r="1.6" fill="#243238" opacity="0.65" />
          <circle cx="92" cy="147" r="1.6" fill="#243238" opacity="0.65" />
          <circle cx="108" cy="147" r="1.6" fill="#243238" opacity="0.65" />
          <circle cx="124" cy="147" r="1.6" fill="#243238" opacity="0.65" />
          <circle cx="140" cy="147" r="1.6" fill="#243238" opacity="0.65" />
        </g>
        <g transform="translate(52 88)">
          <circle cx="0" cy="0" r="13" fill="#D4AD5C" fillOpacity="0.48" stroke="#B68D40" strokeWidth="1" />
          <circle cx="0" cy="0" r="16" stroke="#B68D40" strokeWidth="0.9" strokeDasharray="1.5 3.5" />
          <path d="M12 10L34 28" stroke="#5E7E6C" strokeWidth="1.4" strokeLinecap="round" />
        </g>
        <g transform="translate(96 106)">
          <circle cx="0" cy="0" r="9.5" fill="#D4AD5C" fillOpacity="0.42" stroke="#B68D40" strokeWidth="0.9" />
          <circle cx="0" cy="0" r="12" stroke="#B68D40" strokeWidth="0.8" strokeDasharray="1.2 3" />
        </g>
        <g transform="translate(148 134)">
          <path
            d="M0 -14C9 -14 14 -5 9 4C6 9 0 12 0 12C0 12 -6 9 -9 4C-14 -5 -9 -14 0 -14Z"
            fill="#2F6670"
            fillOpacity="0.45"
            stroke="#2F6670"
            strokeWidth="1.1"
          />
          <ellipse cx="0" cy="-2" rx="3.2" ry="4.8" fill="#FCF9F2" fillOpacity="0.85" />
        </g>
      </svg>

      {/* Bottom-right: Kamala lotus & subtle Yamuna water-ripple curves */}
      <svg
        viewBox="0 0 200 160"
        className="absolute -bottom-3 -right-4 w-40 h-32 sm:w-52 sm:h-40 opacity-[0.18] sm:opacity-[0.25]"
        fill="none"
      >
        {/* Serene Yamuna ripples */}
        <path
          d="M28 132Q68 122 108 132T188 132"
          stroke="#2F6670"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M48 144Q88 136 128 144T192 144"
          stroke="#B68D40"
          strokeWidth="1"
          strokeLinecap="round"
          strokeDasharray="4 4"
        />
        {/* Kamala lotus */}
        <g transform="translate(128 112)">
          <path
            d="M0 -28C9 -16 9 -2 0 6C-9 -2 -9 -16 0 -28Z"
            fill="#FCF9F2"
            stroke="#B68D40"
            strokeWidth="1.1"
          />
          <path
            d="M0 6C-14 2 -24 -8 -26 -20C-14 -16 -6 -6 0 6Z"
            fill="#FCF9F2"
            fillOpacity="0.85"
            stroke="#B68D40"
            strokeWidth="1"
          />
          <path
            d="M0 6C14 2 24 -8 26 -20C14 -16 6 -6 0 6Z"
            fill="#FCF9F2"
            fillOpacity="0.85"
            stroke="#B68D40"
            strokeWidth="1"
          />
          <ellipse cx="0" cy="9" rx="22" ry="4.5" fill="#5E7E6C" fillOpacity="0.32" />
        </g>
      </svg>

      {/* Celestial Mode Only: Rising Sacred Incense (Dhupa) Wisps */}
      {enhancedEffects && (
        <>
          <svg
            viewBox="0 0 120 240"
            className="dhupa-wisp-left absolute bottom-0 left-3 w-24 h-48 opacity-[0.18]"
            fill="none"
          >
            <path
              d="M44 236C28 192 64 162 42 118C24 82 58 46 38 10"
              stroke="var(--accent-gold)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M56 236C72 198 38 158 60 112C76 78 48 44 64 14"
              stroke="var(--accent-primary)"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeOpacity="0.7"
            />
          </svg>
          <svg
            viewBox="0 0 120 240"
            className="dhupa-wisp-right absolute bottom-0 right-3 w-24 h-48 opacity-[0.18]"
            fill="none"
          >
            <path
              d="M72 236C88 194 52 158 74 114C92 78 58 44 76 12"
              stroke="var(--accent-gold)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </>
      )}
    </div>
  );
};

/**
 * Soft ambient corner glow for Gayatri Mantra theme (paired with the centerpiece SuryaMandalaCenterpiece).
 */
export const SuryaMandalaWatermark: React.FC<MotifsProps> = ({ enhancedEffects = false }) => {
  return (
    <div
      className={`pointer-events-none fixed inset-0 overflow-hidden select-none z-0 ${
        enhancedEffects ? 'parallax-layer-bg' : ''
      }`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 220 220"
        className="absolute -top-10 -right-10 w-56 h-56 opacity-[0.14]"
        fill="none"
      >
        <circle cx="140" cy="80" r="74" stroke="#D99326" strokeWidth="1" strokeDasharray="3 6" />
        <circle cx="140" cy="80" r="46" stroke="#C46A1C" strokeWidth="0.9" />
      </svg>
      {enhancedEffects && (
        <svg
          viewBox="0 0 120 240"
          className="dhupa-wisp-left absolute bottom-0 left-4 w-24 h-48 opacity-[0.18]"
          fill="none"
        >
          <path
            d="M48 236C32 192 66 160 44 116C28 82 58 46 42 12"
            stroke="var(--accent-gold)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      )}
    </div>
  );
};
