import { useEffect, useRef } from 'react';
import { hasFx, makeRng, onOverloadToggle, overload, overloadRunning } from '../../lib/overload';
import { rasterPolicy } from '../../silene/runtime';

const COMPOSITE: GlobalCompositeOperation[] = ['source-over', 'lighter', 'screen', 'overlay'];

/** Raster stress: shadowBlur + gradients + composite operations on 2D canvases. */
export function StressCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasFx('canvas')) return;
    const host = hostRef.current;
    if (!host) return;

    const rng = makeRng(overload.seed ^ 0xc0ffee);
    const contexts: Array<{ ctx: CanvasRenderingContext2D; w: number; h: number }> = [];
    for (let i = 0; i < 3; i++) {
      const canvas = document.createElement('canvas');
      canvas.className = 'stress-canvas';
      const w = Math.min(1200, Math.round(window.innerWidth * 0.6 * Math.min(overload.dpr, 2)));
      const h = Math.min(800, Math.round(window.innerHeight * 0.6 * Math.min(overload.dpr, 2)));
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) continue;
      host.appendChild(canvas);
      contexts.push({ ctx, w, h });
    }

    // Gradients are immutable for a given canvas size; recreating them every
    // frame produces long tasks in software rasterizers.
    const gradients = contexts.map(({ ctx, w, h }) => {
      const gradient = ctx.createLinearGradient(0, 0, w, h);
      gradient.addColorStop(0, 'rgba(157,255,54,0.25)');
      gradient.addColorStop(0.5, 'rgba(90,230,255,0.2)');
      gradient.addColorStop(1, 'rgba(255,61,129,0.25)');
      return gradient;
    });

    let frame = 0;
    let phase = 0;
    const shapes = Math.max(8, overload.canvasOverdraw * 18);
    const ctxShadowReset = () => {
      contexts.forEach(({ ctx }) => { ctx.shadowBlur = 0; });
    };
    const render = () => {
      if (!overloadRunning()) return;
      phase += 0.03;
      const policy = rasterPolicy();
      const shapesThisFrame = Math.max(1, Math.round(shapes * policy.shapesRatio));
      for (let c = 0; c < contexts.length; c++) {
        const { ctx, w, h } = contexts[c];
        ctx.globalCompositeOperation = COMPOSITE[(c + (phase | 0)) % COMPOSITE.length];
        if (policy.fadeAlpha >= 1) {
          ctx.clearRect(0, 0, w, h);
        } else {
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = `rgba(0,0,0,${policy.fadeAlpha})`;
          ctx.fillRect(0, 0, w, h);
          ctx.globalCompositeOperation = COMPOSITE[(c + (phase | 0)) % COMPOSITE.length];
        }
        const gradient = gradients[c];
        for (let i = 0; i < shapesThisFrame; i++) {
          const x = rng() * w;
          const y = rng() * h;
          const r = 4 + rng() * 46;
          ctx.fillStyle = gradient;
          ctx.shadowBlur = policy.blurEnabled ? 8 + rng() * 20 : 0;
          ctx.shadowColor = i % 2 ? '#9dff36' : '#ff3d81';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
          if (i % 3 === 0) {
            ctx.strokeStyle = 'rgba(196,120,255,0.35)';
            ctx.lineWidth = 1 + rng() * 3;
            ctx.stroke();
          }
        }
      }
      ctxShadowReset();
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
      host.replaceChildren();
    };
  }, []);

  return <div className="stress-canvas-host" ref={hostRef} aria-hidden="true" />;
}
