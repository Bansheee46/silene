import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../../lib/gsap';
import { useReducedMotion } from '../../hooks/useReducedMotion';

type Props = { text: string; className?: string; as?: 'h2' | 'h3' | 'span' };

export function SplitText({ text, className = '', as: Tag = 'h2' }: Props) {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    if (reduced) return;
    const ctx = gsap.context(() => {
      gsap.from('.split__char', {
        opacity: 0,
        y: () => gsap.utils.random(-70, 70),
        x: () => gsap.utils.random(-40, 40),
        rotate: () => gsap.utils.random(-35, 35),
        scale: () => gsap.utils.random(0.4, 1.4),
        filter: 'blur(12px)',
        duration: 1.1,
        ease: 'expo.out',
        stagger: { each: 0.022, from: 'random' },
        scrollTrigger: { trigger: root.current, start: 'top 88%', once: true },
      });
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <Tag className={`split ${className}`} ref={root as never} aria-label={text}>
      {text.split(' ').map((word, wordIndex, words) => (
        <span className="split__word" key={`${word}-${wordIndex}`}>
          {word.split('').map((char, i) => (
            <span className="split__char" key={i} aria-hidden="true">{char}</span>
          ))}
          {wordIndex < words.length - 1 && '\u00A0'}
        </span>
      ))}
    </Tag>
  );
}
