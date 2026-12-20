import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { Reveal } from '../components/fx/Reveal';
import { CountUp } from '../components/fx/CountUp';

const ROWS = [
  { label: 'SILENE', value: 240, highlight: true },
  { label: 'ENGINE / A', value: 142 },
  { label: 'ENGINE / B', value: 118 },
  { label: 'ENGINE / C', value: 96 },
  { label: 'LEGACY STREAM', value: 58 },
];

export function Benchmarks() {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.bench__bar-fill', {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 1.5,
        stagger: 0.12,
        ease: 'expo.out',
        scrollTrigger: { trigger: '.bench__chart', start: 'top 82%', once: true },
      });
      gsap.from('.bench__cell', {
        opacity: 0, y: 20, duration: 0.5, stagger: 0.04,
        scrollTrigger: { trigger: '.bench__table', start: 'top 85%', once: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="bench section" id="benchmarks" ref={root}>
      <div className="container">
        <Reveal className="section-head section-head--center" variant="up">
          <div>
            <span className="section-index">06 / BENCHMARKS</span>
            <h2 className="section-title">NUMBERS DON'T <span className="text-acid">BLUFF.</span></h2>
          </div>
          <p className="section-desc">Same hardware. Same scene. One engine that refuses to blink.</p>
        </Reveal>

        <div className="bench__layout">
          <div className="bench__chart">
            <div className="bench__chart-head"><span>FRAMES PER SECOND</span><span>↑ HIGHER IS BETTER</span></div>
            {ROWS.map((row) => (
              <div className={`bench__row ${row.highlight ? 'bench__row--hi' : ''}`} key={row.label}>
                <span className="bench__row-label">{row.label}</span>
                <div className="bench__row-track"><span className="bench__bar-fill" style={{ width: `${(row.value / 240) * 100}%` }} /></div>
                <span className="bench__row-value">{row.value}</span>
              </div>
            ))}
          </div>

          <div className="bench__verdict">
            <span className="bench__verdict-kicker">PERFORMANCE DELTA</span>
            <span className="bench__verdict-value">+<CountUp value={69} suffix="%" /></span>
            <p>Faster than the closest competitor at identical scene complexity and hardware budget.</p>
            <div className="bench__verdict-grid">
              <div><b><CountUp value={94} suffix="%" /></b><span>BANDWIDTH SAVED</span></div>
              <div><b><CountUp value={0.4} decimals={1} suffix="ms" /></b><span>LOD RESOLVE</span></div>
              <div><b><CountUp value={128} suffix="TB" /></b><span>SCENE SUPPORTED</span></div>
              <div><b><CountUp value={0} suffix=" pop" /></b><span>VISIBLE ARTIFACTS</span></div>
            </div>
          </div>
        </div>

        <Reveal className="bench__table" variant="up">
          {['SCENE', 'TRIANGLES', 'SILENE', 'COMPETITOR', 'DELTA'].map((h) => (
            <span className="bench__cell bench__cell--head" key={h}>{h}</span>
          ))}
          {[
            ['MEGACITY 01', '2.4B', '240 FPS', '142 FPS', '+69%'],
            ['ALPINE RANGE', '820M', '240 FPS', '118 FPS', '+103%'],
            ['INTERIOR / DENSE', '140M', '238 FPS', '96 FPS', '+148%'],
            ['STREAMING TEST 44', '4.1B', '236 FPS', '58 FPS', '+307%'],
          ].flat().map((cell, i) => (
            <span className={`bench__cell ${i % 5 === 4 ? 'text-acid' : ''}`} key={i}>{cell}</span>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
