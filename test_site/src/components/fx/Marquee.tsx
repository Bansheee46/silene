import type { ReactNode } from 'react';

type Props = {
  children: ReactNode;
  speed?: number;
  reverse?: boolean;
  className?: string;
};

export function Marquee({ children, speed = 28, reverse = false, className = '' }: Props) {
  const style = { '--marquee-speed': `${speed}s`, animationDirection: reverse ? 'reverse' : 'normal' } as React.CSSProperties;
  return (
    <div className={`marquee ${className}`} style={style} aria-hidden="true">
      <div className="marquee__track">
        <div className="marquee__group">{children}</div>
        <div className="marquee__group">{children}</div>
      </div>
    </div>
  );
}
