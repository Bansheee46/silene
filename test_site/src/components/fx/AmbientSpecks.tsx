import { useMemo } from 'react';
import { hasFx, overload } from '../../lib/overload';

const COLORS = ['#9dff36', '#5ae6ff', '#c478ff', '#ff3d81', '#ffffff'];

export function AmbientSpecks() {
  const specks = useMemo(() => Array.from({ length: hasFx('specks') ? overload.specks : 0 }, (_, i) => {
    const seed = Math.sin(i * 12.9898) * 43758.5453;
    const rnd = seed - Math.floor(seed);
    return {
      x: rnd * 100,
      y: ((i * 37) % 97),
      size: 1 + (i % 5) * 0.7,
      dur: 7 + (i % 11) * 1.3,
      delay: -(i % 17) * 0.8,
      drift: 12 + (i % 7) * 9,
      color: COLORS[i % COLORS.length],
    };
  }), []);

  return (
    <div className="specks" aria-hidden="true">
      {specks.map((s, i) => (
        <span
          key={i}
          className={`speck speck--${i % 4}`}
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            background: s.color,
            boxShadow: `0 0 8px ${s.color}`,
            animationDuration: `${s.dur}s`,
            animationDelay: `${s.delay}s`,
            '--drift': `${s.drift}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
