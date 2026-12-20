import { useEffect } from 'react';
import { hasFx, onOverloadToggle, overload, overloadRunning } from '../../lib/overload';

const RING_MAX = 20000;

/** Bounded allocation churn: keeps GC busy without exhausting memory. */
export function StressGc() {
  useEffect(() => {
    if (!hasFx('gc')) return;
    const ring: Array<{ id: number; label: string; data: Float32Array }> = [];
    let frame = 0;
    let tick = 0;

    const render = () => {
      if (!overloadRunning()) return;
      tick++;
      for (let i = 0; i < overload.gcObjects; i++) {
        const label = `cell-${tick}-${i}-${Math.random().toString(36).slice(2)}`;
        const data = new Float32Array(24);
        data[0] = i;
        data[23] = tick;
        const item = { id: i, label, data };
        if (i % 16 === 0) ring.push(item);
      }
      while (ring.length > RING_MAX) ring.shift();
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
      ring.length = 0;
    };
  }, []);

  return null;
}
