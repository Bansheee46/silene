import { useEffect, useRef } from 'react';
import { gsap } from '../../lib/gsap';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || window.matchMedia('(pointer: coarse)').matches) return;

    const dotX = gsap.quickTo(dot.current, 'x', { duration: 0.08, ease: 'power3' });
    const dotY = gsap.quickTo(dot.current, 'y', { duration: 0.08, ease: 'power3' });
    const ringX = gsap.quickTo(ring.current, 'x', { duration: 0.42, ease: 'power3' });
    const ringY = gsap.quickTo(ring.current, 'y', { duration: 0.42, ease: 'power3' });

    const onMove = (event: PointerEvent) => {
      dotX(event.clientX);
      dotY(event.clientY);
      ringX(event.clientX);
      ringY(event.clientY);

      const target = event.target as HTMLElement;
      const interactive = target.closest('a, button, [data-cursor]') as HTMLElement | null;
      const text = interactive?.dataset.cursor ?? '';
      gsap.to(ring.current, {
        scale: interactive ? 2.1 : 1,
        borderColor: interactive ? 'rgba(157,255,54,0.9)' : 'rgba(255,255,255,0.45)',
        duration: 0.3,
      });
      if (label.current) label.current.textContent = text;
      gsap.to(label.current, { opacity: text ? 1 : 0, duration: 0.2 });
      gsap.to(dot.current, { scale: interactive ? 0.3 : 1, duration: 0.25 });
    };

    const onDown = () => gsap.to(ring.current, { scale: 0.7, duration: 0.15 });
    const onUp = () => gsap.to(ring.current, { scale: 1, duration: 0.3 });
    const onLeave = () => {
      gsap.to([dot.current, ring.current], { opacity: 0, duration: 0.2 });
    };
    const onEnter = () => {
      gsap.to([dot.current, ring.current], { opacity: 1, duration: 0.2 });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
    };
  }, [reduced]);

  if (reduced) return null;

  return (
    <>
      <div className="cursor-dot" ref={dot} />
      <div className="cursor-ring" ref={ring}>
        <span className="cursor-label" ref={label} />
      </div>
    </>
  );
}
