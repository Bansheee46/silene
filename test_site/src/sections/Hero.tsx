import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { GlitchText } from '../components/fx/GlitchText';
import { ScrambleText } from '../components/fx/ScrambleText';
import { MagneticButton } from '../components/fx/MagneticButton';
import { CountUp } from '../components/fx/CountUp';

const STATS = [
  { value: 240, suffix: ' FPS', label: 'TARGET CEILING' },
  { value: 0.4, suffix: ' ms', label: 'LOD RESOLVE', decimals: 1 },
  { value: 99, suffix: '%', label: 'STREAM HIT RATE' },
  { value: 128, suffix: ' TB', label: 'WORLD DATA / SESSION' },
];

export function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero__line-inner', {
        yPercent: 120,
        rotateX: -40,
        opacity: 0,
        duration: 1.4,
        stagger: 0.11,
        ease: 'expo.out',
        delay: 2.2,
      });
      gsap.from('.hero__fade', {
        y: 30,
        opacity: 0,
        duration: 1,
        stagger: 0.1,
        ease: 'power3.out',
        delay: 2.9,
      });
      gsap.to('.hero__orb-wrap', {
        y: -120,
        rotateZ: 12,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 1 },
      });
      gsap.to('.hero__orb-inner', {
        rotateY: 360,
        duration: 34,
        repeat: -1,
        ease: 'none',
      });
      gsap.to('.hero__chip', {
        y: (i) => -18 - i * 9,
        duration: 3,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
        stagger: 0.4,
      });
      gsap.to('.hero__ticker-inner', {
        xPercent: -50,
        duration: 26,
        repeat: -1,
        ease: 'none',
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="hero" id="top" ref={root}>
      <div className="hero__hud hero__hud--tl" /><div className="hero__hud hero__hud--tr" />
      <div className="hero__hud hero__hud--bl" /><div className="hero__hud hero__hud--br" />

      <div className="hero__side hero__side--left">// REAL-TIME GEOMETRY TRANSFER</div>
      <div className="hero__side hero__side--right">EST. 2026 — BUILD 0.9.4</div>

      <div className="hero__content">
        <div className="hero__eyebrow hero__fade">
          <span className="pulse-dot" />
          <ScrambleText text="NEXT-GEN STREAMING LOD ENGINE" onMount />
          <span className="hero__eyebrow-sep">/</span>
          <span className="hero__eyebrow-code">v0.9.4-RC</span>
        </div>

        <h1 className="hero__title">
          <span className="hero__line"><span className="hero__line-inner">WORLDS</span></span>
          <span className="hero__line hero__line--outline"><span className="hero__line-inner">WITHOUT</span></span>
          <span className="hero__line"><span className="hero__line-inner"><GlitchText text="WAITING." /></span></span>
        </h1>

        <p className="hero__lead hero__fade">
          Silene streams geometry at the speed of thought. Terrain, structures and entire cities resolve
          from terabytes to triangles in under four milliseconds. No loading screens. No compromise.
        </p>

        <div className="hero__actions hero__fade">
          <MagneticButton>
            <a className="btn btn--primary" href="#access" data-cursor="LAUNCH">
              <span className="btn__glow" />
              <span>INITIALIZE ENGINE</span>
              <span className="btn__arrow">↗</span>
            </a>
          </MagneticButton>
          <MagneticButton strength={0.22}>
            <a className="btn btn--ghost" href="#engine" data-cursor="VIEW">
              <span>EXPLORE ARCHITECTURE</span>
              <span className="btn__arrow">↓</span>
            </a>
          </MagneticButton>
        </div>

        <div className="hero__stats hero__fade">
          {STATS.map((stat) => (
            <div className="hero__stat" key={stat.label}>
              <span className="hero__stat-value">
                <CountUp value={stat.value} suffix={stat.suffix} decimals={stat.decimals ?? 0} />
              </span>
              <span className="hero__stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="hero__orb-wrap" aria-hidden="true">
        <div className="hero__orb-glow" />
        <div className="hero__orb-inner">
          {[0, 1, 2, 3, 4].map((i) => (
            <span className={`hero__orb-ring hero__orb-ring--${i}`} key={i} />
          ))}
          <span className="hero__orb-core" />
        </div>
        <div className="hero__chip hero__chip--1">LOD 0 → 5</div>
        <div className="hero__chip hero__chip--2">STREAM OK</div>
        <div className="hero__chip hero__chip--3">4.2 GB/s</div>
      </div>

      <div className="hero__ticker" aria-hidden="true">
        <div className="hero__ticker-inner">
          {Array.from({ length: 4 }, (_, i) => (
            <span key={i}>
              GEOMETRY STREAMING ✳ ZERO LOADING ✳ ADAPTIVE LOD ✳ 240 FPS ✳ TERA-SCALE WORLDS ✳&nbsp;
            </span>
          ))}
        </div>
      </div>

      <a className="hero__scroll" href="#engine" aria-label="Scroll down">
        <span className="hero__scroll-label">SCROLL TO DECODE</span>
        <span className="hero__scroll-track"><span /></span>
      </a>
    </section>
  );
}
