import { CDP, closeTarget, newTarget, sleep } from './cdp.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:5173/?fx=particles';
const target = await newTarget();
const cdp = await CDP.connect(target.webSocketDebuggerUrl);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Page.bringToFront');
await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
await cdp.send('Page.navigate', { url });
await sleep(7000);
console.log(url);
console.log(await cdp.evaluate(`
  JSON.stringify({
    initialTier: window.__sileneInitialTier ?? null,
    stats: window.__sileneBudget?.stats() ?? null,
  })
`));
cdp.close();
await closeTarget(target.id);
