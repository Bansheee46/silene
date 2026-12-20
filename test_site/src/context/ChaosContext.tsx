import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { gsap } from '../lib/gsap';

type ChaosState = {
  chaos: boolean;
  speed: number;
  density: number;
  hue: number;
  glitch: number;
  toggle: () => void;
  setSpeed: (value: number) => void;
  setDensity: (value: number) => void;
  setHue: (value: number) => void;
  setGlitch: (value: number) => void;
  reset: () => void;
};

const ChaosContext = createContext<ChaosState | null>(null);

export function ChaosProvider({ children }: { children: ReactNode }) {
  const [chaos, setChaos] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [density, setDensity] = useState(1);
  const [hue, setHue] = useState(0);
  const [glitch, setGlitch] = useState(1);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('chaos', chaos);
    root.style.setProperty('--chaos-speed', String(speed));
    root.style.setProperty('--density', String(density));
    root.style.setProperty('--hue-deg', `${hue}deg`);
    root.style.setProperty('--glitch-rate', String(glitch));
    root.style.setProperty('--glow', String(chaos ? 1.8 : 1));
    gsap.globalTimeline.timeScale(chaos ? speed * 1.9 : speed);
  }, [chaos, speed, density, hue, glitch]);

  const value = useMemo<ChaosState>(() => ({
    chaos,
    speed,
    density,
    hue,
    glitch,
    toggle: () => setChaos((v) => !v),
    setSpeed,
    setDensity,
    setHue,
    setGlitch,
    reset: () => {
      setChaos(false);
      setSpeed(1);
      setDensity(1);
      setHue(0);
      setGlitch(1);
    },
  }), [chaos, speed, density, hue, glitch]);

  return <ChaosContext.Provider value={value}>{children}</ChaosContext.Provider>;
}

export function useChaos() {
  const ctx = useContext(ChaosContext);
  if (!ctx) throw new Error('useChaos must be used inside ChaosProvider');
  return ctx;
}
