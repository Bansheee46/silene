import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger } from '../../lib/gsap';

export function SectionFlash() {
  const overlay = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const run = (index: number, section: HTMLElement) => {
        if (index === 0 && window.scrollY < 60) return;
        if (label.current) label.current.textContent = `SECTOR // ${String(index).padStart(2, '0')} · ${(section.id || 'UNKNOWN').toUpperCase()}`;
        gsap.timeline()
          .set(overlay.current, { display: 'block', clipPath: 'inset(0 0 100% 0)' })
          .to(overlay.current, { clipPath: 'inset(0 0 0% 0)', duration: 0.18, ease: 'power4.out' })
          .fromTo(label.current, { x: -40, opacity: 0, skewX: 30 }, { x: 0, opacity: 1, skewX: 0, duration: 0.22 }, '<')
          .to(overlay.current, { clipPath: 'inset(100% 0 0 0)', duration: 0.3, ease: 'power4.in' }, '+=0.08')
          .set(overlay.current, { display: 'none' });
      };

      gsap.utils.toArray<HTMLElement>('section').forEach((section, index) => {
        ScrollTrigger.create({
          trigger: section,
          start: 'top 94%',
          onEnter: () => run(index, section),
          onEnterBack: () => run(index, section),
        });
      });
    });
    return () => ctx.revert();
  }, []);

  return (
    <div className="sector-flash" ref={overlay} aria-hidden="true">
      <span ref={label} />
      <div className="sector-flash__bars" />
    </div>
  );
}
