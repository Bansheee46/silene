import { CDP, closeTarget, newTarget, sleep } from './cdp.mjs';
const url = process.argv[2] ?? 'http://127.0.0.1:5173/?tier=3&eager=1';
const target = await newTarget();
const cdp = await CDP.connect(target.webSocketDebuggerUrl);
await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Page.navigate', { url });
await sleep(6000);
console.log(await cdp.evaluate(`
  (() => {
    const pick = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { text: el.textContent?.slice(0,40), opacity: cs.opacity, visibility: cs.visibility, display: cs.display, transform: cs.transform, rect: [r.x|0,r.y|0,r.width|0,r.height|0] };
    };
    return JSON.stringify({
      loaded: document.documentElement.className,
      hero: pick('h1'),
      heroWrap: pick('.hero'),
      title: pick('.hero__title'),
      main: pick('main'),
      scrim: pick('.content-scrim'),
    });
  })()
`));
cdp.close();
await closeTarget(target.id);
