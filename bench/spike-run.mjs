/** Runs bench/spike in headless Chrome and stores the scaling-law results. */
import { mkdir, writeFile } from 'node:fs/promises';
import { CDP, closeTarget, newTarget, sleep } from './cdp.mjs';

const SPIKE_URL = 'http://127.0.0.1:8099/bench/spike/';
const DIR = new URL('./reports/', import.meta.url);
await mkdir(DIR, { recursive: true });

const target = await newTarget();
let cdp;
try {
  cdp = await CDP.connect(target.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Page.bringToFront');
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp.send('Page.navigate', { url: SPIKE_URL });

  const ready = await cdp.waitFor('!!window.__spikeResults', { timeout: 60000 });
  if (!ready) {
    const text = await cdp.evaluate("document.getElementById('out')?.textContent ?? ''");
    throw new Error(`Spike did not finish: ${text}`);
  }

  const results = await cdp.evaluate('JSON.parse(JSON.stringify(window.__spikeResults))');
  await writeFile(new URL('spike.json', DIR), JSON.stringify(results, null, 2));
  for (const row of results.results) {
    console.log(
      `${row.label.padEnd(12)} nominal=${String(row.nominal).padStart(12)} ` +
      `draw=${String(row.drawCount).padStart(9)} median=${row.medianMs.toFixed(2)}ms`,
    );
  }
  for (const p of results.perceptual ?? []) {
    console.log(
      `perceptual    frames=${String(p.frames).padStart(3)} ` +
      `coverage=${(p.coverage * 100).toFixed(1)}% gain=${p.coverageGain.toFixed(2)}x ` +
      `uniqueIds=${p.uniqueIds.toLocaleString('en-US')}`,
    );
  }
  console.log('reference:', results.reference.map((v) => v.toFixed(4)).join(', '));
} finally {
  cdp?.close();
  await closeTarget(target.id);
}
