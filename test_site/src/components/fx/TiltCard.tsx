import { useRef, type ReactNode, type PointerEvent } from 'react';
import { gsap } from '../../lib/gsap';

type Props = { children: ReactNode; className?: string; strength?: number };

export function TiltCard({ children, className = '', strength = 12 }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    node.style.setProperty('--spot-x', `${px * 100}%`);
    node.style.setProperty('--spot-y', `${py * 100}%`);
    gsap.to(node, {
      rotateY: (px - 0.5) * strength * 2,
      rotateX: (0.5 - py) * strength * 2,
      duration: 0.5,
      ease: 'power3.out',
      overwrite: true,
    });
  };

  const onLeave = () => {
    gsap.to(ref.current, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'elastic.out(1,0.4)' });
  };

  return (
    <div className={`tilt-card ${className}`} ref={ref} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </div>
  );
}
