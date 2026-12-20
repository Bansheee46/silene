import { useEffect, useRef } from 'react';
import { hasFx, makeRng, overload, onOverloadToggle, overloadRunning } from '../../lib/overload';
import { thrashRatio } from '../../silene/runtime';

const HUES = [90, 160, 200, 280, 330];

/**
 * Layout stress: thousands of styled nodes plus a forced synchronous reflow
 * loop (write style -> read geometry -> write again). This is the classic
 * layout-thrash pattern an optimization pass can detect and batch.
 */
export function StressDom() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasFx('dom') && !hasFx('layout')) return;
    const host = hostRef.current;
    if (!host) return;

    const rng = makeRng(overload.seed ^ 0x1234);
    const nodes: HTMLDivElement[] = [];
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < overload.domNodes; i++) {
      const node = document.createElement('div');
      node.className = 'stress-node';
      const hue = HUES[i % HUES.length];
      const size = 4 + rng() * 26;
      node.style.cssText = [
        `left:${(rng() * 100).toFixed(2)}%`,
        `top:${(rng() * 100).toFixed(2)}%`,
        `width:${size.toFixed(1)}px`,
        `height:${(size * (0.4 + rng())).toFixed(1)}px`,
        `background:hsla(${hue},100%,60%,${(0.08 + rng() * 0.35).toFixed(2)})`,
        `box-shadow:0 0 ${(4 + rng() * 14).toFixed(1)}px hsla(${hue},100%,60%,0.5)`,
        `animation-delay:${(-rng() * 20).toFixed(2)}s`,
      ].join(';');
      fragment.appendChild(node);
      nodes.push(node);
    }
    host.appendChild(fragment);

    const thrashCount = Math.min(overload.thrashNodes, nodes.length);
    let frame = 0;
    let phase = 0;
    const render = () => {
      if (!overloadRunning()) return;
      phase += 0.02;
      if (hasFx('layout')) {
        // Read after every write: forces a fresh layout each iteration.
        // The global budget decides how many of these reflows a frame affords.
        const allowed = Math.max(1, Math.round(thrashCount * thrashRatio()));
        for (let i = 0; i < allowed; i++) {
          const node = nodes[(i * 7) % nodes.length];
          const shift = Math.sin(phase + i * 0.31) * 12;
          node.style.transform = `translate3d(${shift.toFixed(2)}px, ${(-shift).toFixed(2)}px, 0)`;
          const width = node.offsetWidth; // forced reflow
          node.style.opacity = String(0.15 + (width % 17) / 24);
          const rect = node.getBoundingClientRect(); // another forced reflow
          node.dataset.h = String(rect.height | 0);
        }
      }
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

  return <div className={`stress-dom ${hasFx('layout') ? 'stress-dom--thrash' : ''}`} ref={hostRef} aria-hidden="true" />;
}
