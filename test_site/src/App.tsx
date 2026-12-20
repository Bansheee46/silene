import { useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './lib/gsap';
import { useReducedMotion } from './hooks/useReducedMotion';

import { Preloader } from './components/fx/Preloader';
import { Cursor } from './components/fx/Cursor';
import { PlasmaCanvas } from './components/fx/PlasmaCanvas';
import { ScreenFX, ScrollProgress } from './components/fx/ScreenFX';
import { ParticleNetwork } from './components/fx/ParticleNetwork';
import { PointerFX } from './components/fx/PointerFX';
import { SystemHUD } from './components/fx/SystemHUD';
import { SectionFlash } from './components/fx/SectionFlash';
import { AmbientSpecks } from './components/fx/AmbientSpecks';
import { OverloadEngine } from './components/fx/OverloadEngine';
import { StressDom } from './components/fx/StressDom';
import { StressGc } from './components/fx/StressGc';
import { StressSvg } from './components/fx/StressSvg';
import { StressCanvas } from './components/fx/StressCanvas';
import { PerformanceScanner } from './components/fx/PerformanceScanner';
import { startPerfMonitor, stopPerfMonitor } from './lib/perfMonitor';
import { Navbar } from './components/layout/Navbar';
import { Hero } from './sections/Hero';
import { Manifesto } from './sections/Manifesto';
import { Features } from './sections/Features';
import { Pipeline } from './sections/Pipeline';
import { Telemetry } from './sections/Telemetry';
import { ChaosPlayground } from './sections/ChaosPlayground';
import { Benchmarks } from './sections/Benchmarks';
import { CTA } from './sections/CTA';
import { Footer } from './components/layout/Footer';

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [fxReady, setFxReady] = useState(
    () => new URLSearchParams(window.location.search).has('eager'),
  );
  const reduced = useReducedMotion();
  const onLoaded = useCallback(() => setLoaded(true), []);

  // Heavy visual layers are mounted on the frame after first paint: they never
  // block FCP, but appear early enough not to become a late LCP candidate.
  // ?eager=1 keeps the old behaviour for benchmarks.
  useEffect(() => {
    if (fxReady) return;
    const id = requestAnimationFrame(() => setFxReady(true));
    return () => cancelAnimationFrame(id);
  }, [fxReady]);

  useEffect(() => {
    startPerfMonitor();
    return () => stopPerfMonitor();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('is-loaded', loaded);
    if (reduced) return;

    const lenis = new Lenis({ duration: 1.05, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, [loaded, reduced]);

  return (
    <>
      <Preloader onComplete={onLoaded} />
      {fxReady && (
        <>
          <PlasmaCanvas />
          <ParticleNetwork />
          <AmbientSpecks />
          <OverloadEngine />
          <StressDom />
          <StressSvg />
          <StressCanvas />
          <StressGc />
        </>
      )}
      <div className="content-scrim" aria-hidden="true" />
      <ScreenFX />
      <ScrollProgress />
      <Cursor />
      <PointerFX />
      <SystemHUD />
      <SectionFlash />
      <PerformanceScanner />
      <Navbar />
      <main>
        <Hero />
        <Manifesto />
        <Features />
        <Pipeline />
        <Telemetry />
        <ChaosPlayground />
        <Benchmarks />
        <CTA />
      </main>
      <Footer />
    </>
  );
}
