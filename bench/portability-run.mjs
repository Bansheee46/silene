/** Verifies the engine package works on a bare page with no framework. */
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
        hardwareConcurrency: 1, deviceMemoryGB: 0.5, saveData: true,
        webgl: false, webgl2: false, screenPixels: 76800,
      };
    `,
  });
  await cdp.send('Page.bringToFront');
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 12 });
  await cdp.send('Page.navigate', { url: 'http://127.0.0.1:8099/bench/portability/' });
  await sleep(5000);
  const state = JSON.parse(await cdp.evaluate('JSON.stringify(window.__portability ?? {})'));
  console.log(JSON.stringify(state, null, 2));
  const ok = state.tier === 0 && state.frames > 5 && state.errors?.length === 0;
  console.log(ok ? 'PORTABILITY: PASS' : 'PORTABILITY: FAIL');
  process.exitCode = ok ? 0 : 1;
} finally {
  cdp?.close();
  await closeTarget(target.id);
}
