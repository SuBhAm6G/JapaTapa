import { useCallback, useRef } from 'react';

export interface LiquidSheenHandlers {
  readonly onPointerMove: (event: React.PointerEvent<HTMLElement>) => void;
  readonly onPointerLeave: (event: React.PointerEvent<HTMLElement>) => void;
}

/**
 * Throttles pointer coordinates into --gx / --gy CSS variables on the target element
 * so a subtle specular sheen follows cursor or touch drag across Liquid Glass surfaces.
 */
export function useLiquidSheen(enabled: boolean): LiquidSheenHandlers {
  const rafRef = useRef<number>(0);

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!enabled) return;
      const el = event.currentTarget;
      const clientX = event.clientX;
      const clientY = event.clientY;

      if (rafRef.current !== 0) {
        window.cancelAnimationFrame(rafRef.current);
      }

      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = 0;
        const rect = el.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        el.style.setProperty('--gx', `${x.toFixed(1)}px`);
        el.style.setProperty('--gy', `${y.toFixed(1)}px`);
      });
    },
    [enabled],
  );

  const onPointerLeave = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!enabled) return;
      if (rafRef.current !== 0) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      event.currentTarget.style.setProperty('--gx', '50%');
      event.currentTarget.style.setProperty('--gy', '-15%');
    },
    [enabled],
  );

  return { onPointerMove, onPointerLeave };
}
