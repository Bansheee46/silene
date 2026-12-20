import { useEffect, useRef } from 'react';
import { hasFx, onOverloadToggle, overloadRunning } from '../../lib/overload';

/**
 * Paint stress: a viewport-sized SVG filter chain (fractal noise ->
 * displacement -> blur). Mutating filter primitives every frame forces the
 * whole region to be re-rasterized, which is a common real-world paint cost.
 */
export function StressSvg() {
  const turbulenceRef = useRef<SVGFETurbulenceElement>(null);
  const displacementRef = useRef<SVGFEDisplacementMapElement>(null);
  const blurRef = useRef<SVGFEGaussianBlurElement>(null);

  useEffect(() => {
    if (!hasFx('svg')) return;
    const turbulence = turbulenceRef.current;
    const displacement = displacementRef.current;
    const blur = blurRef.current;
    let frame = 0;
    let phase = 0;

    const render = () => {
      if (!overloadRunning()) return;
      phase += 0.016;
      const fx = 0.006 + (Math.sin(phase) * 0.5 + 0.5) * 0.024;
      turbulence?.setAttribute('baseFrequency', `${fx.toFixed(4)} ${(fx * 1.7).toFixed(4)}`);
      turbulence?.setAttribute('seed', String((phase * 100) | 0));
      displacement?.setAttribute('scale', String(10 + (Math.sin(phase * 1.3) * 0.5 + 0.5) * 60));
      blur?.setAttribute('stdDeviation', String(1 + (Math.cos(phase * 0.8) * 0.5 + 0.5) * 7));
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    const off = onOverloadToggle(() => {
      if (!overloadRunning()) {
        cancelAnimationFrame(frame);
      } else {
        frame = requestAnimationFrame(render);
      }
    });

    return () => {
      cancelAnimationFrame(frame);
      off();
    };
  }, []);

  return (
    <svg className="stress-svg" aria-hidden="true">
      <defs>
        <linearGradient id="stress-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9dff36" />
          <stop offset="35%" stopColor="#5ae6ff" />
          <stop offset="70%" stopColor="#c478ff" />
          <stop offset="100%" stopColor="#ff3d81" />
        </linearGradient>
        <filter id="stress-filter" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence ref={turbulenceRef} type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="4" seed="2" result="noise" />
          <feDisplacementMap ref={displacementRef} in="SourceGraphic" in2="noise" scale="30" xChannelSelector="R" yChannelSelector="G" result="displaced" />
          <feGaussianBlur ref={blurRef} in="displaced" stdDeviation="3" result="blurred" />
          <feColorMatrix in="blurred" type="saturate" values="1.6" />
        </filter>
      </defs>
      <rect width="100%" height="100%" fill="url(#stress-grad)" filter="url(#stress-filter)" opacity="0.55" />
    </svg>
  );
}
