import { useEffect, useRef } from 'react';
import {
  hasFx, makeRng, overload, onOverloadToggle, overloadRunning,
} from '../../lib/overload';
import { layerPolicy } from '../../silene/runtime';

/**
 * Paint/compositing stress: a pool of overlapping blurred, blended layers
 * driven from JS every frame. No unbounded allocation — the tab must stay
 * alive so before/after measurements are possible.
 */
export function OverloadEngine() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasFx('blur')) return;
    const root = document.documentElement;
    root.classList.add('overload');

    const host = hostRef.current;
    const layers: HTMLDivElement[] = [];
    const rng = makeRng(overload.seed ^ 0xa5a5);
    if (host) {
      for (let i = 0; i < overload.blurLayers; i++) {
        const layer = document.createElement('div');
        layer.className = 'overload-layer';
        const x = rng() * 100;
        const y = rng() * 100;
        layer.style.setProperty('--ox', `${x}%`);
        layer.style.setProperty('--oy', `${y}%`);
        layer.style.animationDelay = `${-rng() * 37}s`;
        host.appendChild(layer);
        layers.push(layer);
      }
    }

    const scratch = new Float32Array(2048);
    let frame = 0;
    let phase = 0;
    let visibleCount = layers.length;
    let cursor = 0;

    const render = () => {
      if (!overloadRunning()) return;
      phase += 0.017;
      const policy = layerPolicy();
      const active = Math.max(1, Math.round(layers.length * policy.ratio));

      // Hide layers the current tier cannot afford to composite.
      if (active !== visibleCount) {
        for (let i = 0; i < layers.length; i++) {
          layers[i].style.display = i < active ? '' : 'none';
        }
        visibleCount = active;
        cursor %= active;
      }

      // Temporal multiplexing: update a rotating slice each frame instead of
      // every layer every frame. Visual density is preserved by persistence.
      const updates = Math.max(1, Math.round(active * policy.updateRatio));
      for (let step = 0; step < Math.min(scratch.length, updates); step++) {
        const i = (cursor + step) % active;
        scratch[i] = Math.sin(phase + i * 0.01) * Math.cos(phase * 0.7 - i * 0.013);
      }
      for (let step = 0; step < updates; step++) {
        const i = (cursor + step) % active;
        const layer = layers[i];
        const s = Math.sin(phase * 2 + i) * 0.5 + 0.5;
        layer.style.transform = `translate3d(${(i % 17) * 7 * s}px, ${(i % 23) * 5 * (1 - s)}px, 0) scale(${0.8 + s * 0.5})`;
        layer.style.opacity = String(0.1 + s * 0.45);
        if (i % 11 === 0) layer.style.filter = `blur(${8 + s * 22}px) hue-rotate(${s * 180}deg)`;
      }
      cursor = (cursor + updates) % active;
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
      root.classList.remove('overload', 'overload--halted');
      layers.forEach((layer) => layer.remove());
    };
  }, []);

  return <div className="overload-host" ref={hostRef} aria-hidden="true" />;
}
