/**
 * Silene baseline harness.
 * Measures the unmodified overload fixture in headless Chrome via CDP.
 * Usage: node bench/baseline.mjs [profile ...]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { CDP, closeTarget, newTarget, sleep } from './cdp.mjs';

const BASE = 'http://127.0.0.1:5173/';
const REPORT_DIR = new URL('./reports/', import.meta.url);

const PROFILES = {
  office: {
    url: BASE,
    viewport: { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
    cpuRate: 1,
  },
  weak_pc: {
    url: BASE,
    viewport: { width: 1024, height: 700, deviceScaleFactor: 1, mobile: false },
    cpuRate: 6,
  },
  nokia: {
    url: `${BASE}?intensity=0.25`,
    viewport: { width: 320, height: 240, deviceScaleFactor: 1, mobile: true },
    cpuRate: 12,
  },
  cpu_only: {
    url: `${BASE}?fx=particles,dom,layout,gc,svg,canvas,matrix,specks`,
    viewport: { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
    cpuRate: 1,
  },
  gpu_only: {
    url: `${BASE}?fx=plasma,blur`,
    viewport: { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
    cpuRate: 1,
  },
  lite_control: {
    url: `${BASE}?lite=1`,
    viewport: { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
    cpuRate: 1,
  },
};

const selected = process.argv.slice(2);
const names = selected.length ? selected : Object.keys(PROFILES);
for (const name of names) {
  if (!PROFILES[name]) throw new Error(`Unknown profile: ${name}`);
}

await mkdir(REPORT_DIR, { recursive: true });

async function measure(name) {
  const profile = PROFILES[name];
  const target = await newTarget();
  let cdp;
  try {
    cdp = await CDP.connect(target.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.bringToFront');

    // Capture the exact JSON report the scanner copies to the clipboard.
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: {
            writeText(text) {
              try { window.__sileneReport = JSON.parse(text); } catch {}
              return Promise.resolve();
            },
          },
        });
      `,
    });

    await cdp.send('Emulation.setDeviceMetricsOverride', profile.viewport);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
    await cdp.send('Page.navigate', { url: profile.url });

    const ready = await cdp.waitFor(
      "document.documentElement.classList.contains('is-loaded')",
      { timeout: 25000 },
    );
    if (!ready) throw new Error('Preloader never completed');

    // Warm up the overload loops, then run a 6-second scan window.
    await sleep(1500);
    await cdp.evaluate('document.body.focus()');
    await cdp.key('F9', 'F9', 120);
    await sleep(6000);
    await cdp.key('F9', 'F9', 120);

    const results = await cdp.waitFor("!!document.querySelector('.scanner--results')", {
      timeout: 15000,
    });
    if (!results) throw new Error('Scanner did not produce results');

    const report = await cdp.evaluate(`
      (() => {
        const copy = document.querySelector('.scanner__copy');
        if (copy) copy.click();
        return window.__sileneReport || null;
      })()
    `);
    if (!report) throw new Error('JSON report was not captured');

    const timing = await cdp.evaluate(`
      (() => {
        const nav = performance.getEntriesByType('navigation')[0] || {};
        const paint = performance.getEntriesByType('paint') || [];
        const lcp = performance.getEntriesByType('largest-contentful-paint') || [];
        const resources = performance.getEntriesByType('resource') || [];
        const pick = (name) => paint.find((p) => p.name === name)?.startTime ?? null;
        return {
          fcpMs: pick('first-contentful-paint'),
          fpMs: pick('first-paint'),
          lcpMs: lcp.length ? lcp[lcp.length - 1].startTime : null,
          domContentLoadedMs: nav.domContentLoadedEventEnd ?? null,
          loadEventMs: nav.loadEventEnd ?? null,
          responseEndMs: nav.responseEnd ?? null,
          resourceCount: resources.length,
          transferredBytes: resources.reduce((sum, r) => sum + (r.transferSize || 0), 0),
          decodedBytes: resources.reduce((sum, r) => sum + (r.decodedBodySize || 0), 0),
        };
      })()
    `);

    const output = { profile: name, config: profile, timing, report };
    const file = new URL(`${name}.json`, REPORT_DIR);
    await writeFile(file, JSON.stringify(output, null, 2));

    const stats = report.stats;
    console.log(
      `${name.padEnd(12)} avg=${stats.avg.toFixed(1)}fps p50=${stats.p50.toFixed(1)} ` +
      `p95=${stats.p95.toFixed(1)} drop=${stats.dropped}/${stats.frames} ` +
      `fcp=${timing.fcpMs ?? 'n/a'}ms lcp=${timing.lcpMs ?? 'n/a'}ms grade=${report.grade}`,
    );
  } finally {
    cdp?.close();
    await closeTarget(target.id);
  }
}

for (const name of names) {
  try {
    await measure(name);
  } catch (error) {
    console.error(`${name}: ${error.message}`);
  }
}
