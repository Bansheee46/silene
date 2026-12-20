import { CDP, closeTarget, newTarget, sleep } from './cdp.mjs';

const rate = Number(process.argv[2] ?? 12);
const url = process.argv[3] ?? 'http://127.0.0.1:5173/?intensity=4';
const target = await newTarget();
const cdp = await CDP.connect(target.webSocketDebuggerUrl);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Page.bringToFront');
await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
await cdp.send('Emulation.setCPUThrottlingRate', { rate });
await cdp.send('Page.navigate', { url });
await sleep(8000);
console.log(await cdp.evaluate(`
  JSON.stringify({
    tier: window.__sileneBudget?.stats() ?? null,
    plasmaFallback: document.querySelector('.plasma')?.classList.contains('plasma--fallback') ?? null,
    frames: document.querySelectorAll('canvas').length,
  })
`));
cdp.close();
await closeTarget(target.id);
