/**
 * Deterministic micro-baseline.
 *
 * Headless RAF counts are unreliable under software WebGL, so instead we
 * measure Chrome's own TaskDuration / ScriptDuration / LayoutDuration over a
 * fixed wall-clock window. These numbers are comparable between runs and let
 * us attribute cost to individual overload categories.
 *
 * Usage: node bench/micro.mjs [profile ...]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { CDP, closeTarget, newTarget, sleep } from './cdp.mjs';

const BASE = 'http://127.0.0.1:5173/';
const DIR = new URL('./reports/', import.meta.url);
const WINDOW_MS = 3500;

const PROFILES = {
  lite: { url: `${BASE}?lite=1` },
  plasma: { url: `${BASE}?fx=plasma` },
  blur: { url: `${BASE}?fx=blur` },
  particles: { url: `${BASE}?fx=particles` },
  dom: { url: `${BASE}?fx=dom` },
  layout: { url: `${BASE}?fx=layout` },
  gc: { url: `${BASE}?fx=gc` },
  svg: { url: `${BASE}?fx=svg` },
  canvas: { url: `${BASE}?fx=canvas` },
  matrix: { url: `${BASE}?fx=matrix` },
  specks: { url: `${BASE}?fx=specks` },
  all: { url: BASE },
  all_quarter: { url: `${BASE}?intensity=0.25` },
  locked_particles: { url: `${BASE}?tier=3&fx=particles` },
  locked_low_particles: { url: `${BASE}?tier=1&fx=particles` },
  locked_all: { url: `${BASE}?tier=3` },
  locked_max: { url: `${BASE}?tier=4` },
};

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PROFILES);
for (const name of names) if (!PROFILES[name]) throw new Error(`Unknown profile: ${name}`);
await mkdir(DIR, { recursive: true });

const PROBE_SOURCE = `
  (() => {
    const probe = { frames: 0, callbackMs: 0, longFrames: 0, longTasks: 0, longTaskMs: 0, longTaskByContainer: {} };
    window.__sileneProbe = probe;
    const original = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => original((time) => {
      const started = performance.now();
      try { callback(time); } finally {
        const duration = performance.now() - started;
        probe.frames++;
        probe.callbackMs += duration;
        if (duration > 50) probe.longFrames++;
      }
    });
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          probe.longTasks++;
          probe.longTaskMs += entry.duration;
          const name = entry.attribution?.[0]?.containerName || 'unknown';
          probe.longTaskByContainer[name] = (probe.longTaskByContainer[name] || 0) + 1;
        }
      }).observe({ type: 'longtask' });
    } catch {}
  })();
`;

async function metrics(cdp) {
  return cdp.evaluate('JSON.parse(JSON.stringify(window.__sileneProbe ?? {}))');
}

async function measure(name) {
  const target = await newTarget();
  let cdp;
  try {
    cdp = await CDP.connect(target.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE_SOURCE });
    await cdp.send('Page.bringToFront');
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 800, deviceScaleFactor: 1, mobile: false,
    });
    await cdp.send('Page.navigate', { url: PROFILES[name].url });

    await sleep(2500);
    await sleep(800);

    const before = await metrics(cdp);
    const wallStart = Date.now();
    await sleep(WINDOW_MS);
    const wallMs = Date.now() - wallStart;
    const after = await metrics(cdp);

    const delta = {};
    for (const key of Object.keys(after)) {
      if (typeof after[key] === 'number' && typeof before[key] === 'number') {
        delta[key] = after[key] - before[key];
      }
    }
    const perSecond = Object.fromEntries(
      Object.entries(delta).map(([key, value]) => [key, (value / wallMs) * 1000]),
    );

    const particleStats = await cdp.evaluate(
      'JSON.parse(JSON.stringify(window.__sileneParticleStats ?? {}))',
    );
    const tier = await cdp.evaluate(
      'JSON.parse(JSON.stringify(window.__sileneBudget?.stats() ?? {}))',
    );
    const result = {
      profile: name,
      url: PROFILES[name].url,
      particleStats,
      tier,
      wallMs,
      delta,
      perSecond,
      callbackMsPerFrame: delta.frames ? delta.callbackMs / delta.frames : null,
      longTaskMsPerSecond: perSecond.longTaskMs ?? 0,
      longTaskByContainer: after.longTaskByContainer ?? {},
    };
    await writeFile(new URL(`micro-${name}.json`, DIR), JSON.stringify(result, null, 2));

    console.log(
      `${name.padEnd(13)} ` +
      `frames=${(perSecond.frames ?? 0).toFixed(1)}/s ` +
      `rafCallback=${(perSecond.callbackMs ?? 0).toFixed(0)}ms/s ` +
      `perFrame=${result.callbackMsPerFrame?.toFixed(2) ?? 'n/a'}ms ` +
      `longFrames=${perSecond.longFrames ?? 0}/s ` +
      `longTasks=${(perSecond.longTasks ?? 0).toFixed(1)}/s ` +
      `uniqLinks=${particleStats.uniqueLinks ?? 0} tier=${tier.tierName ?? 'n/a'} ` +
      `containers=${JSON.stringify(result.longTaskByContainer)}`,
    );
  } finally {
    cdp?.close();
    await closeTarget(target.id);
  }
}

for (const name of names) {
  try { await measure(name); } catch (error) { console.error(`${name}: ${error.message}`); }
}
