import React, { useEffect, useRef, useState } from 'react';

interface LiquidMorphRowProps {
  readonly activeIndex: number;
  readonly variant: 'jewel' | 'neutral';
  readonly enhancedEffects: boolean;
  readonly className?: string;
  readonly children: React.ReactNode;
}

interface LensRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly ready: boolean;
}

/**
 * Layer 5: Renders a single shared floating Liquid Glass lens behind the active item
 * that smoothly slides, stretches, and settles with elastic spring physics.
 */
export const LiquidMorphRow: React.FC<LiquidMorphRowProps> = ({
  activeIndex,
  variant,
  enhancedEffects,
  className = '',
  children,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<LensRect>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !enhancedEffects || activeIndex < 0) {
      return;
    }

    const measure = () => {
      const buttons = container.querySelectorAll<HTMLElement>(':scope > button');
      const activeBtn = buttons[activeIndex];
      if (!activeBtn || activeBtn.offsetWidth === 0) {
        setRect((prev) => (prev.ready ? { ...prev, ready: false } : prev));
        return;
      }
      setRect({
        left: activeBtn.offsetLeft,
        top: activeBtn.offsetTop,
        width: activeBtn.offsetWidth,
        height: activeBtn.offsetHeight,
        ready: true,
      });
    };

    const rafId = window.requestAnimationFrame(measure);
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [activeIndex, enhancedEffects]);

  const lensClass =
    variant === 'jewel'
      ? 'liquid-morph-lens liquid-morph-lens--jewel'
      : 'liquid-morph-lens liquid-morph-lens--neutral';

  const showLens = enhancedEffects && activeIndex >= 0 && rect.ready;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {showLens && (
        <span
          aria-hidden="true"
          style={{
            width: `${rect.width}px`,
            height: `${rect.height}px`,
            transform: `translate3d(${rect.left}px, ${rect.top}px, 0)`,
          }}
          className={`pointer-events-none absolute left-0 top-0 z-0 ${lensClass}`}
        />
      )}
      {children}
    </div>
  );
};
