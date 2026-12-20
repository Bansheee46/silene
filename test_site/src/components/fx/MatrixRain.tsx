import { useEffect, useRef } from 'react';
import { useChaos } from '../../context/ChaosContext';
import { hasFx, overload } from '../../lib/overload';

const GLYPHS = '01SILENELOD<>[]{}#%&/@$*+';

export function MatrixRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { chaos } = useChaos();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasFx('matrix')) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let columns: number[] = [];
    let visible = true;
    let frame = 0;

    const resize = () => {
      const dpr = overload.dpr;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      columns = Array.from({ length: Math.ceil(width / overload.matrixStep) }, () => Math.random() * -height);
    };

    resize();
    window.addEventListener('resize', resize);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer.observe(canvas);

    const render = () => {
      if (visible) {
        ctx.fillStyle = 'rgba(5,5,8,0.11)';
        ctx.fillRect(0, 0, width, height);
        ctx.font = '12px monospace';
        columns.forEach((y, i) => {
          const char = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          ctx.fillStyle = Math.random() > 0.94 ? '#ffffff' : chaos ? '#ff3d81' : '#9dff36';
          ctx.shadowBlur = 8;
          ctx.shadowColor = chaos ? '#ff3d81' : '#9dff36';
          ctx.fillText(char, i * overload.matrixStep, y);
          columns[i] = y > height + Math.random() * 400 && Math.random() > 0.975 ? -20 : y + (chaos ? 16 : 9);
        });
        ctx.shadowBlur = 0;
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [chaos]);

  return <canvas className="matrix-rain" ref={canvasRef} aria-hidden="true" />;
}
