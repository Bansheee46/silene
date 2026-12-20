import { useEffect, useRef } from 'react';
import { gsap } from '../../lib/gsap';
import { useChaos } from '../../context/ChaosContext';
import { pick, rand } from '../../lib/utils';

const COLORS = ['#9dff36', '#5ae6ff', '#c478ff', '#ff3d81', '#ffffff'];

export function PointerFX() {
  const layer = useRef<HTMLDivElement>(null);
  const { chaos } = useChaos();

  useEffect(() => {
    const host = layer.current;
    if (!host) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    let last = 0;
    let alive = 0;

    const spark = (x: number, y: number, big = false) => {
      if (alive > (chaos ? 130 : 60)) return;
      const el = document.createElement('span');
      el.className = `pointer-spark ${big ? 'pointer-spark--big' : ''}`;
      el.style.background = pick(COLORS);
      el.style.boxShadow = `0 0 12px ${pick(COLORS)}`;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      host.appendChild(el);
      alive++;
      gsap.to(el, {
        x: rand(-70, 70) * (big ? 2 : 1),
        y: rand(-90, 20) * (big ? 2 : 1),
        opacity: 0,
        scale: rand(0.2, 2.2),
        rotation: rand(-180, 180),
        duration: rand(0.45, 1.1),
        ease: 'power2.out',
        onComplete: () => { el.remove(); alive--; },
      });
    };

    const ring = (x: number, y: number) => {
      const el = document.createElement('span');
      el.className = 'pointer-shock';
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      host.appendChild(el);
      gsap.fromTo(el,
        { scale: 0.1, opacity: 0.9 },
        {
          scale: chaos ? 9 : 6,
          opacity: 0,
          duration: chaos ? 0.9 : 0.7,
          ease: 'expo.out',
          onComplete: () => el.remove(),
        },
      );
    };

    const onMove = (event: PointerEvent) => {
      const now = performance.now();
      if (now - last < (chaos ? 18 : 42)) return;
      last = now;
      spark(event.clientX, event.clientY);
      if (chaos) spark(event.clientX + rand(-6, 6), event.clientY + rand(-6, 6));
    };
    const onDown = (event: PointerEvent) => {
      ring(event.clientX, event.clientY);
      for (let i = 0; i < (chaos ? 20 : 9); i++) spark(event.clientX, event.clientY, true);
    };
    const onOver = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('a, button, input, [data-cursor]')) {
        const rect = target.getBoundingClientRect();
        for (let i = 0; i < 5; i++) {
          spark(rect.left + Math.random() * rect.width, rect.top + Math.random() * rect.height);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onDown);
    document.addEventListener('pointerover', onOver);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerover', onOver);
    };
  }, [chaos]);

  return <div className="pointer-layer" ref={layer} aria-hidden="true" />;
}
