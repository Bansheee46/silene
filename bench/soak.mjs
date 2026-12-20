/** 60-second stability soak: FPS and heap over time under full overload. */
import { mkdir, writeFile } from 'node:fs/promises';
import { CDP, closeTarget, newTarget, sleep } from './cdp.mjs';

const DIR = new URL('./reports/', import.meta.url);
await mkdir(DIR, { recursive: true });
const url = process.argv[2] ?? 'http://127.0.0.1:5173/';

const target = await newTarget();
let cdp;
try {
  cdp = await CDP.connect(target.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      (() => {
        const p = { frames: 0, callbackMs: 0 };
        window.__sileneSoak = p;
        const raf = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (cb) => raf((t) => {
          const s = performance.now();
          try { cb(t); } finally { p.frames++; p.callbackMs += performance.now() - s; }
        });
      })();
    `,
  });
  await cdp.send('Page.bringToFront');
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp.send('Page.navigate', { url });
  await sleep(3000);

  const samples = [];
  let previous = JSON.parse(await cdp.evaluate('JSON.stringify(window.__sileneSoak)'));
  for (let i = 0; i < 12; i++) {
    const wall = Date.now();
    await sleep(5000);
    const current = JSON.parse(await cdp.evaluate(`
      JSON.stringify({
        frames: window.__sileneSoak.frames,
        callbackMs: window.__sileneSoak.callbackMs,
        heap: performance.memory?.usedJSHeapSize ?? 0,
        nodes: document.getElementsByTagName('*').length,
        tier: window.__sileneBudget?.stats().tier ?? null,
      })
    `));
    const seconds = (Date.now() - wall) / 1000;
    const fps = (current.frames - previous.frames) / seconds;
    const jsMs = (current.callbackMs - previous.callbackMs) / (current.frames - previous.frames || 1);
    samples.push({ atSecond: (i + 1) * 5, fps, jsMs, heapMB: current.heap / 1048576, nodes: current.nodes, tier: current.tier });
    previous = current;
    console.log(`t+${(i + 1) * 5}s fps=${fps.toFixed(1)} js=${jsMs.toFixed(2)}ms heap=${(current.heap / 1048576).toFixed(1)}MB tier=${current.tier}`);
  }
  const firstHeap = samples[0]?.heapMB ?? 0;
  const lastHeap = samples[samples.length - 1]?.heapMB ?? 0;
  const slopeMBPerMin = lastHeap - firstHeap;
  const verdict = Math.abs(slopeMBPerMin) < 12 ? 'stable' : 'growing';
  console.log(`summary: heap ${firstHeap.toFixed(1)} -> ${lastHeap.toFixed(1)} MB ` +
    `(${slopeMBPerMin >= 0 ? '+' : ''}${slopeMBPerMin.toFixed(1)} MB/min) ${verdict}`);
  await writeFile(new URL('soak.json', DIR), JSON.stringify({ url, samples, verdict, slopeMBPerMin }, null, 2));
} finally {
  cdp?.close();
  await closeTarget(target.id);
}
