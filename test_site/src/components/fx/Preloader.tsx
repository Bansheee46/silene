import { useEffect, useRef, useState } from 'react';
import { gsap } from '../../lib/gsap';

type Props = { onComplete: () => void };

export function Preloader({ onComplete }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const counter = { value: 0 };
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete });

      tl.to('.preloader__bar-fill', { scaleX: 1, duration: 1.5, ease: 'power3.inOut' }, 0)
        .to(counter, {
          value: 100,
          duration: 1.5,
          ease: 'power3.inOut',
          onUpdate: () => setPercent(Math.round(counter.value)),
        }, 0)
        .to('.preloader__glyph', {
          yPercent: -110,
          stagger: { each: 0.04, from: 'end' },
          duration: 0.6,
          ease: 'power4.inOut',
        }, '+=0.12')
        .to('.preloader__logo', { opacity: 0, duration: 0.3 }, '<')
        .to(root.current, {
          yPercent: -100,
          duration: 0.9,
          ease: 'expo.inOut',
        }, '<0.05')
        .set(root.current, { display: 'none' });
    }, root);

    return () => ctx.revert();
  }, [onComplete]);

  return (
    <div className="preloader" ref={root} aria-hidden="true">
      <div className="preloader__grid" />
      <div className="preloader__center">
        <div className="preloader__logo" aria-label="SILENE">
          {'SILENE'.split('').map((char, i) => (
            <span className="preloader__slot" key={i}>
              <span className="preloader__glyph">{char}</span>
            </span>
          ))}
        </div>
        <div className="preloader__sub">STREAMING LOD ENGINE // BOOT SEQUENCE</div>
      </div>
      <div className="preloader__bottom">
        <div className="preloader__bar"><span className="preloader__bar-fill" /></div>
        <div className="preloader__meta">
          <span>ALLOCATING SHADERS</span>
          <span className="preloader__pct">{String(percent).padStart(3, '0')}%</span>
        </div>
      </div>
      <div className="preloader__scan" />
    </div>
  );
}
