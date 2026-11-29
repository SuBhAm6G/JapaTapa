import React, { useMemo } from 'react';

/**
 * Generates a lightweight 128x128 convex-bevel normal map data URI via an offscreen canvas.
 * R channel encodes horizontal surface normal (X), G encodes vertical surface normal (Y)
 * for SVG <feDisplacementMap> optical edge refraction.
 */
function buildBevelDisplacementDataUri(): string | null {
  if (typeof document === 'undefined') return null;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const bevelBand = 0.22; // outer 22% edge acts as curved refractive lens bezel

  for (let y = 0; y < size; y += 1) {
    const ny = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x += 1) {
      const nx = (x / (size - 1)) * 2 - 1;
      const edgeDist = Math.max(Math.abs(nx), Math.abs(ny));

      let dx: number;
      let dy: number;

      if (edgeDist > 1 - bevelBand) {
        const t = Math.min(1, (edgeDist - (1 - bevelBand)) / bevelBand);
        const curve = Math.sin(t * (Math.PI / 2));
        const len = Math.hypot(nx, ny) || 1;
        dx = (nx / len) * curve;
        dy = (ny / len) * curve;
      } else {
        // Subtle convex lens curvature across center
        dx = nx * 0.14;
        dy = ny * 0.14;
      }

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(128 + dx * 120);
      data[idx + 1] = Math.round(128 + dy * 120);
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  try {
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

interface LiquidGlassFilterProps {
  readonly enabled: boolean;
}

/**
 * Hidden SVG optical displacement + micro chromatic edge dispersion filter (#liquid-glass-refract).
 */
export const LiquidGlassFilter: React.FC<LiquidGlassFilterProps> = ({ enabled }) => {
  const mapHref = useMemo(
    () => (enabled ? buildBevelDisplacementDataUri() : null),
    [enabled],
  );

  if (!enabled || !mapHref) return null;

  return (
    <svg
      width="0"
      height="0"
      className="pointer-events-none fixed opacity-0"
      aria-hidden="true"
    >
      <defs>
        <filter
          id="liquid-glass-refract"
          x="-6%"
          y="-6%"
          width="112%"
          height="112%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={mapHref}
            x="0"
            y="0"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="bevelNormalMap"
          />
          {/* Primary optical edge refraction */}
          <feDisplacementMap
            in="SourceGraphic"
            in2="bevelNormalMap"
            scale="10"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
          {/* Subtle 0.7px micro chromatic dispersion between R and B channels */}
          <feOffset in="refracted" dx="0.7" dy="0" result="rShift" />
          <feColorMatrix
            in="rShift"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="redOnly"
          />
          <feColorMatrix
            in="refracted"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="greenOnly"
          />
          <feOffset in="refracted" dx="-0.7" dy="0" result="bShift" />
          <feColorMatrix
            in="bShift"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="blueOnly"
          />
          <feBlend in="redOnly" in2="greenOnly" mode="screen" result="rgMerged" />
          <feBlend in="rgMerged" in2="blueOnly" mode="screen" result="dispersed" />
          <feColorMatrix in="dispersed" type="saturate" values="1.08" />
        </filter>
      </defs>
    </svg>
  );
};
