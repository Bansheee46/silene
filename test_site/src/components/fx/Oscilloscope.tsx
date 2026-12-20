import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

type Particle = { x: number; y: number; vx: number; vy: number; life: number };

export function Oscilloscope() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.001,
      vy: -Math.random() * 0.0015 - 0.0002,
      life: Math.random(),
    }));

    let frame = 0;
    let t = 0;
    const render = () => {
      t += reduced ? 0 : 0.016;
      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(157,255,54,0.06)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      }
      for (let y = 0; y < height; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
      }

      const waves = [
        { color: 'rgba(157,255,54,0.95)', amp: height * 0.19, freq: 0.018, speed: 2.2, offset: 0 },
        { color: 'rgba(90,230,255,0.55)', amp: height * 0.12, freq: 0.031, speed: -1.6, offset: 1.7 },
        { color: 'rgba(196,120,255,0.40)', amp: height * 0.07, freq: 0.052, speed: 3.1, offset: 3.4 },
      ];

      waves.forEach((wave) => {
        ctx.beginPath();
        ctx.strokeStyle = wave.color;
        ctx.lineWidth = wave.offset === 0 ? 2 : 1.2;
        ctx.shadowBlur = 14;
        ctx.shadowColor = wave.color;
        for (let x = 0; x <= width; x += 3) {
          const envelope = 0.35 + 0.65 * Math.abs(Math.sin(x * 0.006 + t * 0.5));
          const y = height / 2
            + Math.sin(x * wave.freq + t * wave.speed + wave.offset) * wave.amp * envelope
            + Math.sin(x * wave.freq * 3.3 - t * 4) * wave.amp * 0.12;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      });

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.004;
        if (p.life <= 0 || p.y < -0.05) {
          p.x = Math.random(); p.y = 1.05; p.life = 1;
        }
        ctx.fillStyle = `rgba(157,255,54,${p.life * 0.6})`;
        ctx.fillRect(p.x * width, p.y * height, 2, 2);
      });

      if (!reduced) frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  return <canvas className="oscilloscope" ref={canvasRef} aria-hidden="true" />;
}
