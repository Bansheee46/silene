// This page has no React, no Vite, no test_site. It imports the engine package
// directly and proves the runtime is portable to any site.
import {
  createRuntime,
  readCapabilities,
  tierFromCapabilities,
  positionOf,
} from '../../engine/index.mjs';

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const caps = readCapabilities();
const tier = tierFromCapabilities(caps);
const runtime = createRuntime({ initialTier: tier });
runtime.start();

const state = { tier, caps, frames: 0, errors: [] };
window.__portability = state;
window.addEventListener('error', (event) => state.errors.push(String(event.message)));

let t = 0;
runtime.register('dots', {
  layer: 'particles',
  price: 0.2,
  priority: 1,
  run: () => {
    t += 0.02;
    state.frames++;
    ctx.fillStyle = 'rgba(5,7,10,0.2)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const count = tier === 0 ? 40 : 200;
    ctx.fillStyle = 'rgba(157,255,54,0.6)';
    for (let i = 0; i < count; i++) {
      const p = positionOf(i + state.frames * 37, t, 0.5);
      ctx.fillRect((p[0] * 0.8 + 0.5) * canvas.width, (-p[1] * 0.8 + 0.5) * canvas.height, 2, 2);
    }
  },
});

document.getElementById('out').textContent =
  `tier=${tier} cores=${caps.hardwareConcurrency} mem=${caps.deviceMemoryGB}GB webgl=${caps.webgl}`;
