import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { ScrambleText } from '../fx/ScrambleText';
import { useChaos } from '../../context/ChaosContext';

const LINKS = [
  { label: 'ENGINE', href: '#engine' },
  { label: 'PIPELINE', href: '#pipeline' },
  { label: 'TELEMETRY', href: '#telemetry' },
  { label: 'OVERDRIVE', href: '#overdrive' },
  { label: 'BENCHMARKS', href: '#benchmarks' },
];

export function Navbar() {
  const nav = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [clock, setClock] = useState('--:--:--');
  const { chaos, toggle } = useChaos();

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date().toISOString().slice(11, 19)), 1000);
    const trigger = ScrollTrigger.create({
      start: 40,
      onUpdate: (self) => nav.current?.classList.toggle('nav--compact', self.scroll() > 40),
    });
    return () => {
      window.clearInterval(id);
      trigger.kill();
    };
  }, []);

  useEffect(() => {
    gsap.to('.nav__drawer', {
      yPercent: open ? 0 : -100,
      duration: 0.7,
      ease: 'expo.inOut',
      pointerEvents: open ? 'auto' : 'none',
    });
  }, [open]);

  return (
    <>
      <header className="nav" ref={nav}>
        <a className="nav__brand" href="#top" aria-label="Silene home">
          <span className="nav__mark">
            <span /><span /><span />
          </span>
          <span className="nav__wordmark">SILENE<span className="nav__wordmark-dot">.</span></span>
          <span className="nav__badge">LOD Engine</span>
        </a>

        <nav className="nav__links" aria-label="Primary navigation">
          {LINKS.map((link, i) => (
            <a className="nav__link" href={link.href} key={link.href}>
              <span className="nav__link-index">0{i + 1}</span>
              <ScrambleText text={link.label} />
            </a>
          ))}
        </nav>

        <div className="nav__right">
          <div className="nav__status">
            <span className="pulse-dot" /> ALL SYSTEMS NOMINAL
          </div>
          <span className="nav__clock">{clock} UTC</span>
          <button className={`nav__overdrive ${chaos ? 'is-on' : ''}`} onClick={toggle} data-cursor="OVERDRIVE">
            <span>⚡</span> {chaos ? 'OVERDRIVE ON' : 'OVERDRIVE OFF'}
          </button>
          <a className="btn btn--ghost nav__cta" href="#access" data-cursor="ENTER">
            <span>REQUEST ACCESS</span>
            <span className="btn__arrow">↗</span>
          </a>
          <button
            className={`nav__burger ${open ? 'is-open' : ''}`}
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            <span /><span />
          </button>
        </div>
      </header>

      <div className="nav__drawer">
        <div className="nav__drawer-inner">
          {LINKS.map((link, i) => (
            <a href={link.href} key={link.href} onClick={() => setOpen(false)}>
              <span className="nav__drawer-index">0{i + 1}</span>
              {link.label}
            </a>
          ))}
          <a href="#access" onClick={() => setOpen(false)}>REQUEST ACCESS ↗</a>
        </div>
      </div>
    </>
  );
}
