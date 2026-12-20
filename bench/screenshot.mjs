import { mkdir, writeFile } from 'node:fs/promises';
import { CDP, closeTarget, newTarget, sleep } from './cdp.mjs';

const name = process.argv[2] ?? 'tier3';
const query = process.argv[3] ?? '?tier=3&eager=1';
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
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1280, height: 800, deviceScaleFactor: 1, mobile: false,
  });
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:5173/${query}` });
  const ready = await cdp.waitFor(
    "document.documentElement.classList.contains('is-loaded')",
    { timeout: 30000 },
  );
  if (!ready) throw new Error('preloader did not complete');
  await cdp.waitFor(
    "getComputedStyle(document.querySelector('.preloader')).display === 'none'",
    { timeout: 10000 },
  );
  await sleep(1500);
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await writeFile(new URL(`${name}.png`, DIR), Buffer.from(shot.data, 'base64'));
  console.log(`saved bench/reports/${name}.png`);
} finally {
  cdp?.close();
  await closeTarget(target.id);
}
