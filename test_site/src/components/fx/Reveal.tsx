import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { gsap } from '../../lib/gsap';
import { useReducedMotion } from '../../hooks/useReducedMotion';

type Variant = 'up' | 'down' | 'left' | 'right' | 'scale' | 'blur' | 'clip';

type Props = {
  children: ReactNode;
  className?: string;
  variant?: Variant;
  delay?: number;
  stagger?: boolean;
  duration?: number;
};

const OFFSET: Record<Variant, gsap.TweenVars> = {
  up: { y: 60, opacity: 0 },
  down: { y: -60, opacity: 0 },
  left: { x: -70, opacity: 0 },
  right: { x: 70, opacity: 0 },
  scale: { scale: 0.82, opacity: 0 },
  blur: { filter: 'blur(18px)', opacity: 0, y: 30 },
  clip: { clipPath: 'inset(0 100% 0 0)', opacity: 0 },
};

export function Reveal({
  children,
  className = '',
  variant = 'up',
  delay = 0,
  stagger = false,
  duration = 1,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    if (reduced) return;
    const ctx = gsap.context(() => {
      const targets = stagger
        ? gsap.utils.toArray<HTMLElement>('[data-reveal-item]')
        : [root.current];
      gsap.from(targets, {
        ...OFFSET[variant],
        duration,
        delay,
        ease: 'power4.out',
        stagger: stagger ? 0.09 : 0,
        scrollTrigger: {
          trigger: root.current,
          start: 'top 88%',
          once: true,
        },
      });
    }, root);
    return () => ctx.revert();
  }, [reduced, variant, delay, stagger, duration]);

  return (
    <div className={className} ref={root}>
      {children}
    </div>
  );
}
