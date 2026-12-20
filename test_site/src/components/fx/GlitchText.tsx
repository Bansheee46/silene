import { useEffect, useRef } from 'react';
import { rand } from '../../lib/utils';
import { useChaos } from '../../context/ChaosContext';

type Props = {
  text: string;
  className?: string;
  as?: 'span' | 'h1' | 'h2' | 'h3';
};

export function GlitchText({ text, className = '', as: Tag = 'span' }: Props) {
  const ref = useRef<HTMLElement>(null);
  const { glitch } = useChaos();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let timer: number;
    const schedule = () => {
      timer = window.setTimeout(() => {
        node.style.setProperty('--gx', `${rand(-9, 9)}px`);
        node.style.setProperty('--gy', `${rand(-3, 3)}px`);
        node.classList.add('is-glitching');
        window.setTimeout(() => node.classList.remove('is-glitching'), rand(70, 180));
        schedule();
      }, rand(2200, 6500) / Math.max(0.15, glitch));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [glitch]);

  return (
    <Tag className={`glitch ${className}`} data-text={text} ref={ref as never}>
      <span className="glitch__main">{text}</span>
    </Tag>
  );
}
