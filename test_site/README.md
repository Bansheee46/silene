# SILENE — Streaming LOD Engine

An intentionally over-engineered landing page: React + TypeScript + Vite, GSAP/ScrollTrigger, Lenis smooth scroll, raw WebGL plasma background, two canvas simulation layers, a global live-parameter context, custom cursor, WebAudio drone and roughly a hundred simultaneous animation layers.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build into ./dist
npm run preview  # serve the built bundle
```

## Structure

```
src/
  components/
    fx/        Preloader, Cursor, PlasmaCanvas, ParticleNetwork, PointerFX,
               SystemHUD, SectionFlash, ScreenFX, ScrollProgress, ScrambleText,
               SplitText, MatrixRain, GlitchText, Reveal, TiltCard,
               MagneticButton, Marquee, CountUp, Oscilloscope, AmbientSpecks,
               PerformanceScanner
    layout/    Navbar, Footer
  sections/    Hero, Manifesto, Features, Pipeline, Telemetry,
               ChaosPlayground, Benchmarks, CTA
  context/     ChaosProvider — global live parameters (speed, density, hue, glitch)
  hooks/       useReducedMotion, useAmbientAudio (WebAudio drone + analyser)
  lib/         gsap setup, math/random helpers, perfMonitor, deviceInfo
  styles/      tokens, base, effects, layout, sections, micro, scanner
```

## Overload benchmark (default)

This page is a **stress fixture for measuring a performance-improvement engine**.
It intentionally concentrates several independent bottleneck classes so an
optimizer has something measurable to fix:

| Category | What it stresses | Where |
| --- | --- | --- |
| `plasma` | GPU — multi-pass 10–12 octave fbm at 2–4× DPR | `fx/PlasmaCanvas.tsx` |
| `particles` | CPU — O(n²) link pass over ~1400–2400 nodes | `fx/ParticleNetwork.tsx` |
| `dom` | DOM size — ~1800–2600 styled nodes with CSS loops | `fx/StressDom.tsx` |
| `layout` | Forced synchronous reflow — write style, read geometry, repeat | `fx/StressDom.tsx` |
| `gc` | Allocation churn with a bounded retention ring | `fx/StressGc.tsx` |
| `svg` | Paint — animated viewport-sized turbulence/displacement/blur filter | `fx/StressSvg.tsx` |
| `canvas` | Raster — shadowBlur + gradients + composite modes on 3 canvases | `fx/StressCanvas.tsx` |
| `blur` | Compositing — stacked blurred/screen-blended layers | `fx/OverloadEngine.tsx` |
| `matrix`, `specks` | Extra canvas + CSS animation load | existing fx components |

The scene is **deterministic** (seeded `makeRng`) so runs before/after an
optimization are comparable. There is no memory bomb: the tab is meant to stay
alive long enough to collect numbers with the **F9** scanner.

### Controls

- `?intensity=0.25…4` — scales counts/passes/DPR (default `1`).
- `?fx=plasma,particles,dom` — enable only the listed categories (comma-separated).
- `?lite=1` (or `?safe=1`, `?overload=0`) — disable everything.
- **F10** — halt/resume all overload loops at runtime.

Profile and feature flags live in `src/lib/overload.ts`; CSS layers in `src/styles/overload.css`.

## System scan

Press **F9** (or `` ` ``) once to start the scanner, press again to output the report. `Esc` closes it. The scanner samples RAF intervals and input events from page load (`perfMonitor`), then renders **237 fields** across 12 sections: hardware/browser/GPU identity (including `WEBGL_debug_renderer_info` and WebGL capability limits), FPS min/max/avg/P50/P95/P99/spread/stddev/jitter/budget overruns/frame-time percentiles, frame-rate histogram, JS heap growth, resource/network breakdown, paint and navigation timings, DOM topology, input counters, render pipeline, storage/API capabilities, user preferences and an overall grade. `COPY JSON REPORT` exports the whole thing.

`micro.css` adds 100+ situational loops: every nav item, hero line, stat, card, icon, gauge, log row, table cell, footer link and panel border breathes, flickers, skews, shimmers or drifts on its own clock. `AmbientSpecks` adds 48 independently floating specks with three layered loops each. Every loop is scaled by the live `--chaos-speed` parameter.

## Overdrive

The deck in `ChaosPlayground` and the `⚡ OVERDRIVE` button in the navbar reconfigure the whole site at runtime:

- **Temporal velocity** scales the global GSAP timeline plus every CSS loop.
- **Particle density** rebuilds the fullscreen network canvas.
- **Spectral hue** rotates the WebGL plasma and particle field.
- **Glitch probability** increases random text-burst frequency.
- **Panic button** shakes the document and inverts the scanline stack.

The fixed `SYS.MONITOR` HUD reports FPS, scroll velocity, pointer coordinates and a live spectrum fed by the optional WebAudio drone.

## Animation inventory

WebGL domain-warped plasma responding to pointer · fullscreen particle network with pointer repulsion and distance links · pointer spark trail with click shockwaves and hover bursts · sector flash transitions between every section · split-character random-direction headline reveals · WebAudio drone with LFO-swept filter and analyser-driven spectrum · boot preloader with glyph cascade · animated grid · rolling scanlines · SVG grain · vignette · scroll progress readout · velocity-reactive marquees · custom lerped cursor with magnetic hover states · glitch text with random bursts · scramble-on-hover text · scroll-triggered reveals (7 variants) · 3D tilt cards with cursor spotlight · magnetic buttons · count-up numerics · orbiting HUD rings · pulse indicators · animated orbital diagram · travelling pipeline packet · live canvas oscilloscope · matrix rain · system log stream · bar-chart grows · gradient text cycling · conic aurora.
