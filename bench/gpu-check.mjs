import { CDP, closeTarget, newTarget, sleep } from './cdp.mjs';
const target = await newTarget();
const cdp = await CDP.connect(target.webSocketDebuggerUrl);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Page.navigate', { url: 'http://127.0.0.1:5173/?eager=1&tier=3' });
await sleep(4000);
console.log(await cdp.evaluate(`
  (() => {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return JSON.stringify({
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'n/a',
      webgl2: !!document.createElement('canvas').getContext('webgl2'),
      tier: window.__sileneBudget?.stats().tier ?? null,
    });
  })()
`));
cdp.close();
await closeTarget(target.id);
