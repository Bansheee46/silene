/**
 * "Grandma's Nokia" acceptance test.
 * Simulates a device with 1 core, 0.5 GB RAM, no WebGL and 12x CPU slowdown,
 * then checks that the page still boots, renders content and keeps animating.
 */
import { CDP, closeTarget, newTarget, sleep } from './cdp.mjs';

const target = await newTarget();
let cdp;
try {
  cdp = await CDP.connect(target.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      window.__sileneCapsOverride = {
        hardwareConcurrency: 1,
        deviceMemoryGB: 0.5,
        saveData: true,
        webgl: false,
        webgl2: false,
        screenPixels: 76800,
      };
      window.__nokiaErrors = [];
      window.addEventListener('error', (e) => window.__nokiaErrors.push(String(e.message)));
      window.addEventListener('unhandledrejection', (e) => window.__nokiaErrors.push(String(e.reason)));
      window.__nokiaFrames = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => raf((t) => { window.__nokiaFrames++; cb(t); });
    `,
  });
  await cdp.send('Page.bringToFront');
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 320, height: 240, deviceScaleFactor: 1, mobile: true,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 12 });
  await cdp.send('Page.navigate', { url: 'http://127.0.0.1:5173/?eager=1' });
  await sleep(11000);

  const state = JSON.parse(await cdp.evaluate(`
    JSON.stringify({
      initialTier: window.__sileneInitialTier ?? null,
      tier: window.__sileneBudget?.stats().tier ?? null,
      errors: window.__nokiaErrors,
      frames: window.__nokiaFrames,
      heading: (() => {
        const el = document.querySelector('h1');
        if (!el) return null;
        const cs = getComputedStyle(el);
        return { text: el.textContent?.slice(0, 40), opacity: cs.opacity, visibility: cs.visibility };
      })(),
      plasmaFallback: document.querySelector('.plasma')?.classList.contains('plasma--fallback') ?? null,
      scrim: !!document.querySelector('.content-scrim'),
    })
  `));

  console.log(JSON.stringify(state, null, 2));
  const ok = state.initialTier === 0
    && state.tier === 0
    && state.errors.length === 0
    && state.frames > 5
    && state.heading?.opacity === '1'
    && state.plasmaFallback === true;
  console.log(ok ? 'NOKIA ACCEPTANCE: PASS' : 'NOKIA ACCEPTANCE: FAIL');
  process.exitCode = ok ? 0 : 1;
} finally {
  cdp?.close();
  await closeTarget(target.id);
}
