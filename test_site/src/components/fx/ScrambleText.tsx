import { useCallback, useEffect, useRef, useState } from 'react';
import { pick, SCRAMBLE_CHARS } from '../../lib/utils';
import { useReducedMotion } from '../../hooks/useReducedMotion';

type Props = {
  text: string;
  className?: string;
  onMount?: boolean;
};

export function ScrambleText({ text, className, onMount = false }: Props) {
  const [display, setDisplay] = useState(onMount ? '' : text);
  const timer = useRef<number | undefined>(undefined);
  const safety = useRef<number | undefined>(undefined);
  const reduced = useReducedMotion();

  const run = useCallback(() => {
    if (reduced) return;
    window.clearInterval(timer.current);
    window.clearTimeout(safety.current);
    let progress = 0;
    timer.current = window.setInterval(() => {
      progress += 1.1;
      setDisplay(
        text
          .split('')
          .map((char, i) =>
            char === ' ' || i < progress ? char : pick(SCRAMBLE_CHARS.split('')),
          )
          .join(''),
      );
      if (progress >= text.length) {
        window.clearInterval(timer.current);
        setDisplay(text);
      }
    }, 24);
    safety.current = window.setTimeout(() => {
      window.clearInterval(timer.current);
      setDisplay(text);
    }, 1600);
  }, [reduced, text]);

  useEffect(() => {
    if (onMount) run();
    return () => {
      window.clearInterval(timer.current);
      window.clearTimeout(safety.current);
    };
  }, [onMount, run]);

  return (
    <span className={className} onPointerEnter={run} data-cursor="DECODE">
      {display || text}
    </span>
  );
}
