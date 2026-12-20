/** Load-metric harness: FCP / LCP for eager vs deferred FX mounting. */
import { mkdir, writeFile } from 'node:fs/promises';
import { CDP, closeTarget, newTarget, sleep } from './cdp.mjs';

const BASE = 'http://127.0.0.1:5173/';
const DIR = new URL('./reports/', import.meta.url);
await mkdir(DIR, { recursive: true });

const PROFILES = {
  eager: { url: `${BASE}?eager=1`, cpuRate: 1 },
  deferred: { url: BASE, cpuRate: 1 },
  eager_throttled: { url: `${BASE}?eager=1`, cpuRate: 4 },
  deferred_throttled: { url: BASE, cpuRate: 4 },
};

const OBSERVER_SOURCE = `
  (() => {
    window.__sileneLoad = { fcp: null, fp: null, lcp: null, lcpCount: 0 };
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') window.__sileneLoad.fcp = entry.startTime;
          if (entry.name === 'first-paint') window.__sileneLoad.fp = entry.startTime;
        }
      }).observe({ type: 'paint', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        if (entries.length) {
          window.__sileneLoad.lcp = entries[entries.length - 1].startTime;
          window.__sileneLoad.lcpCount += entries.length;
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {}
  })();
`;

async function measure(name) {
  const profile = PROFILES[name];
  const target = await newTarget();
  let cdp;
  try {
    cdp = await CDP.connect(target.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: OBSERVER_SOURCE });
    await cdp.send('Page.bringToFront');
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 800, deviceScaleFactor: 1, mobile: false,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
    await cdp.send('Page.navigate', { url: profile.url });
    await sleep(5000);

    const load = await cdp.evaluate('JSON.parse(JSON.stringify(window.__sileneLoad))');
    const nav = await cdp.evaluate(`
      (() => {
        const n = performance.getEntriesByType('navigation')[0] || {};
        const resources = performance.getEntriesByType('resource');
        return {
          domContentLoadedMs: n.domContentLoadedEventEnd ?? null,
          loadEventMs: n.loadEventEnd ?? null,
          resourceCount: resources.length,
          transferredBytes: resources.reduce((sum, r) => sum + (r.transferSize || 0), 0),
        };
      })()
    `);
    const domNodes = await cdp.evaluate('document.getElementsByTagName("*").length');
    const result = { profile: name, config: profile, load, nav, domNodes };
    await writeFile(new URL(`load-${name}.json`, DIR), JSON.stringify(result, null, 2));
    console.log(
      `${name.padEnd(18)} fcp=${load.fp?.toFixed(0) ?? 'n/a'}ms ` +
      `lcp=${load.lcp?.toFixed(0) ?? 'n/a'}ms (${load.lcpCount} candidates) ` +
      `dcl=${nav.domContentLoadedMs?.toFixed(0) ?? 'n/a'}ms ` +
      `dom=${domNodes}`,
    );
  } finally {
    cdp?.close();
    await closeTarget(target.id);
  }
}

for (const name of Object.keys(PROFILES)) {
  try { await measure(name); } catch (error) { console.error(`${name}: ${error.message}`); }
}
