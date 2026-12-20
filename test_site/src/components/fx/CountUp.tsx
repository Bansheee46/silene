import { useEffect, useRef } from 'react';
import { gsap } from '../../lib/gsap';

type Props = {
  value: number;
  suffix?: string;
  decimals?: number;
  duration?: number;
  className?: string;
};

export function CountUp({ value, suffix = '', decimals = 0, duration = 2, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const counter = { value: 0 };
    const tween = gsap.to(counter, {
      value,
      duration,
      ease: 'power3.out',
      paused: true,
      onUpdate: () => {
        node.textContent = counter.value.toLocaleString('en-US', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }) + suffix;
      },
    });
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          tween.play();
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      tween.kill();
    };
  }, [value, suffix, decimals, duration]);

  return <span className={className} ref={ref}>0{suffix}</span>;
}
