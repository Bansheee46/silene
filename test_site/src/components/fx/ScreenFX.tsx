import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../../lib/gsap';

export function ScreenFX() {
  return (
    <div className="screen-fx" aria-hidden="true">
      <div className="screen-fx__grid" />
      <div className="screen-fx__scanlines" />
      <div className="screen-fx__noise" />
      <div className="screen-fx__vignette" />
    </div>
  );
}

export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(0);

  useEffect(() => {
    const trigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        setValue(Math.round(self.progress * 100));
        gsap.set(bar.current, { scaleX: self.progress });
      },
    });
    return () => trigger.kill();
  }, []);

  return (
    <div className="scroll-progress" aria-hidden="true">
      <div className="scroll-progress__track">
        <div className="scroll-progress__bar" ref={bar} />
      </div>
      <span className="scroll-progress__value">{String(value).padStart(3, '0')}%</span>
    </div>
  );
}
