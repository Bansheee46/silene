import { useEffect, useRef } from 'react';
import { useChaos } from '../../context/ChaosContext';
import { useAmbientAudio } from '../../hooks/useAmbientAudio';

const BARS = 24;

export function SystemHUD() {
  const { chaos, speed, density, glitch, toggle } = useChaos();
  const { enabled, toggle: toggleAudio, spectrum } = useAmbientAudio();
  const fps = useRef<HTMLSpanElement>(null);
  const vel = useRef<HTMLSpanElement>(null);
  const coords = useRef<HTMLSpanElement>(null);
  const meter = useRef<HTMLSpanElement>(null);
  const bars = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const data = new Uint8Array(64);
    const pointer = { x: 0, y: 0 };
    let lastY = window.scrollY;
    let velocity = 0;
    let frames = 0;
    let lastFps = performance.now();
    let frame = 0;

    const onMove = (event: PointerEvent) => { pointer.x = event.clientX; pointer.y = event.clientY; };
    window.addEventListener('pointermove', onMove);

    const tick = (now: number) => {
      frames++;
      if (now - lastFps >= 500) {
        const value = Math.round((frames * 1000) / (now - lastFps));
        if (fps.current) fps.current.textContent = String(value).padStart(3, '0');
        frames = 0;
        lastFps = now;
      }

      const y = window.scrollY;
      const raw = Math.abs(y - lastY);
      velocity += (raw - velocity) * 0.12;
      lastY = y;
      const factor = Math.max(0.55, Math.min(2.8, 1 + velocity / 60));
      document.documentElement.style.setProperty('--velocity', factor.toFixed(2));
      if (vel.current) vel.current.textContent = `${(velocity / 10).toFixed(1)} px/f`;
      if (coords.current) coords.current.textContent = `${String(Math.round(pointer.x)).padStart(4, '0')}:${String(Math.round(pointer.y)).padStart(4, '0')}`;

      const level = Math.min(100, Math.round((speed * 22 + density * 14 + glitch * 18) * (chaos ? 1.35 : 0.7)));
      if (meter.current) meter.current.style.width = `${level}%`;

      const hasAudio = spectrum(data);
      const children = bars.current?.children;
      if (children) {
        for (let i = 0; i < BARS; i++) {
          const bar = children[i] as HTMLElement;
          const audio = hasAudio ? data[i * 2] / 255 : 0;
          const synthetic = 0.18 + 0.45 * Math.abs(Math.sin(now * 0.003 + i * 0.7)) * (chaos ? 1.4 : 0.7);
          bar.style.transform = `scaleY(${Math.max(0.08, Math.min(1, audio + synthetic * 0.6))})`;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
    };
  }, [chaos, speed, density, glitch, spectrum]);

  return (
    <aside className="hud" aria-label="System telemetry">
      <div className="hud__head">
        <span className="pulse-dot" /> SYS.MONITOR <b>v2.4</b>
      </div>
      <div className="hud__row"><span>FPS</span><span ref={fps}>000</span></div>
      <div className="hud__row"><span>SCROLL</span><span ref={vel}>0.0 px/f</span></div>
      <div className="hud__row"><span>PTR.XY</span><span ref={coords}>0000:0000</span></div>
      <div className="hud__meter"><span ref={meter} /></div>
      <div className="hud__label">CHAOS SATURATION</div>
      <div className="hud__bars" ref={bars}>
        {Array.from({ length: BARS }, (_, i) => <span key={i} style={{ animationDelay: `${i * 0.03}s` }} />)}
      </div>
      <div className="hud__buttons">
        <button onClick={toggle} className={chaos ? 'is-on' : ''} data-cursor="OVERDRIVE">
          {chaos ? 'OVERDRIVE ON' : 'OVERDRIVE OFF'}
        </button>
        <button onClick={toggleAudio} className={enabled ? 'is-on' : ''} data-cursor="AUDIO">
          {enabled ? 'AUDIO ON' : 'AUDIO OFF'}
        </button>
      </div>
    </aside>
  );
}
