import { useState } from 'react';
import { gsap } from '../lib/gsap';
import { useChaos } from '../context/ChaosContext';
import { Reveal } from '../components/fx/Reveal';
import { SplitText } from '../components/fx/SplitText';
import { MatrixRain } from '../components/fx/MatrixRain';
import { ScrambleText } from '../components/fx/ScrambleText';

type Knob = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  set: (value: number) => void;
};

export function ChaosPlayground() {
  const { chaos, speed, density, hue, glitch, toggle, setSpeed, setDensity, setHue, setGlitch, reset } = useChaos();
  const [bursts, setBursts] = useState<number[]>([]);

  const knobs: Knob[] = [
    { label: 'TEMPORAL VELOCITY', value: speed, min: 0.4, max: 3, step: 0.1, unit: '×', set: setSpeed },
    { label: 'PARTICLE DENSITY', value: density, min: 0.2, max: 2.4, step: 0.1, unit: '×', set: setDensity },
    { label: 'SPECTRAL HUE', value: hue, min: 0, max: 360, step: 1, unit: '°', set: setHue },
    { label: 'GLITCH PROBABILITY', value: glitch, min: 0, max: 4, step: 0.1, unit: '×', set: setGlitch },
  ];

  const panic = () => {
    gsap.fromTo(document.body,
      { x: -12, skewX: 4 },
      { x: 0, skewX: 0, duration: 0.7, ease: 'elastic.out(1,0.2)', clearProps: 'transform' },
    );
    document.body.classList.add('panic');
    window.setTimeout(() => document.body.classList.remove('panic'), 650);
    setBursts((prev) => [...prev.slice(-6), Date.now()]);
  };

  return (
    <section className="overdrive section" id="overdrive">
      <div className="container">
        <Reveal className="section-head section-head--center" variant="clip">
          <div>
            <span className="section-index">05 / OVERDRIVE DECK</span>
            <SplitText text="BEND THE ENGINE." as="h2" className="section-title" />
          </div>
          <p className="section-desc">Every dial below rewires the render in real time. There is no safe configuration. There is only more.</p>
        </Reveal>

        <Reveal className="overdrive__layout" variant="scale">
          <div className="deck">
            <div className="deck__head">
              <span><span className="pulse-dot" /> PARAMETER CONSOLE</span>
              <span>LIVE / UNBOUNDED</span>
            </div>

            <div className="deck__knobs">
              {knobs.map((knob) => (
                <label className="deck__knob" key={knob.label}>
                  <span className="deck__knob-top">
                    <span>{knob.label}</span>
                    <b>{knob.value.toFixed(knob.step < 1 ? 1 : 0)}{knob.unit}</b>
                  </span>
                  <input
                    type="range"
                    min={knob.min}
                    max={knob.max}
                    step={knob.step}
                    value={knob.value}
                    onChange={(e) => knob.set(Number(e.target.value))}
                    style={{ '--fill': `${((knob.value - knob.min) / (knob.max - knob.min)) * 100}%` } as React.CSSProperties}
                  />
                  <span className="deck__knob-scale"><i /> <i /> <i /> <i /> <i /> <i /> <i /></span>
                </label>
              ))}
            </div>

            <div className="deck__actions">
              <button className={`deck__btn deck__btn--main ${chaos ? 'is-on' : ''}`} onClick={toggle} data-cursor="ENGAGE">
                <span className="btn__glow" />
                {chaos ? 'OVERDRIVE // ENGAGED' : 'ENGAGE OVERDRIVE'}
              </button>
              <button className="deck__btn" onClick={reset} data-cursor="RESET">RESET MATRIX</button>
              <button className="deck__btn deck__btn--danger" onClick={panic} data-cursor="PANIC">PANIC BUTTON</button>
            </div>

            <div className="deck__readout">
              {['FRAME BUDGET: UNBOUNDED', 'SAFETY PROTOCOL: DISABLED', 'RENDER THREADS: 128', 'DETAIL CEILING: ∞'].map((line, i) => (
                <span key={line} style={{ opacity: 0.9 - i * 0.14 }}><ScrambleText text={line} /></span>
              ))}
              {bursts.map((id) => <b key={id}>⚠ SIGNAL SPIKE {String(id).slice(-5)}</b>)}
            </div>
          </div>

          <div className="overdrive__console">
            <MatrixRain />
            <div className="overdrive__console-overlay">
              <span className="overdrive__console-tag">LIVE SIGNAL / 0xDEADBEEF</span>
              <span className="overdrive__console-big">{chaos ? 'OVERDRIVE' : 'STANDBY'}</span>
              <span className="overdrive__console-sub">{bursts.length} ANOMALIES INJECTED</span>
            </div>
            <div className="overdrive__console-lines" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => <span key={i} style={{ animationDelay: `${i * 0.12}s` }} />)}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
