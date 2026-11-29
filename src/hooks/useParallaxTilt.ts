import { useEffect, type RefObject } from 'react';

/**
 * Drives subtle GPU micro-parallax CSS variables (--px, --py in [-1, 1])
 * from pointer movement or mobile gyro tilt when Celestial / Rich Effects are enabled.
 */
export function useParallaxTilt(
  targetRef: RefObject<HTMLElement | null>,
  enabled: boolean,
): void {
  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    if (!enabled) {
      el.style.setProperty('--px', '0');
      el.style.setProperty('--py', '0');
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;

    const scheduleFrame = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        currentX += (targetX - currentX) * 0.16;
        currentY += (targetY - currentY) * 0.16;

        el.style.setProperty('--px', currentX.toFixed(3));
        el.style.setProperty('--py', currentY.toFixed(3));

        if (Math.abs(targetX - currentX) > 0.01 || Math.abs(targetY - currentY) > 0.01) {
          scheduleFrame();
        }
      });
    };

    const handlePointerMove = (event: PointerEvent) => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      targetX = Math.max(-1, Math.min(1, (event.clientX / vw - 0.5) * 2));
      targetY = Math.max(-1, Math.min(1, (event.clientY / vh - 0.5) * 2));
      scheduleFrame();
    };

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma === null || event.beta === null) return;
      // Subtle +/-25 deg tilt mapped into [-1, 1]
      targetX = Math.max(-1, Math.min(1, event.gamma / 25));
      targetY = Math.max(-1, Math.min(1, (event.beta - 35) / 25));
      scheduleFrame();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('deviceorientation', handleOrientation, { passive: true });

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('deviceorientation', handleOrientation);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      el.style.setProperty('--px', '0');
      el.style.setProperty('--py', '0');
    };
  }, [targetRef, enabled]);
}
