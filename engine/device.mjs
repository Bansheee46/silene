/**
 * Capability-based initial tier.
 *
 * The first frames on a weak device are the most expensive ones: waiting for a
 * slow frame to downgrade is already too late. Pick a sane starting tier from
 * capabilities, then let FrameBudget refine it at runtime.
 */

export function readCapabilities(env = globalThis) {
  const nav = env.navigator ?? {};
  const conn = nav.connection ?? {};
  const screen = env.screen ?? {};
  const matchMedia = env.matchMedia?.bind(env);

  let webgl = false;
  let webgl2 = false;
  // Do NOT create a WebGL context just to detect it: probing costs a real GPU
  // context and measurably perturbs every canvas on the page. Constructor
  // presence is enough for a starting tier; layers handle actual failures.
  webgl = !!env.WebGLRenderingContext;
  webgl2 = !!env.WebGL2RenderingContext;

  return {
    hardwareConcurrency: nav.hardwareConcurrency ?? 4,
    deviceMemoryGB: nav.deviceMemory ?? 4,
    saveData: !!conn.saveData,
    reducedMotion: matchMedia ? !!matchMedia('(prefers-reduced-motion: reduce)').matches : false,
    webgl,
    webgl2,
    screenPixels: (screen.width ?? 1280) * (screen.height ?? 800),
    ...(env.__sileneCapsOverride ?? {}),
  };
}

/** Pure decision function — easy to unit-test with synthetic devices. */
export function tierFromCapabilities(caps) {
  if (!caps.webgl || caps.hardwareConcurrency <= 2 || caps.deviceMemoryGB <= 1 || caps.saveData) return 0;
  if (caps.reducedMotion || caps.hardwareConcurrency <= 4 || caps.deviceMemoryGB <= 2) return 1;
  if (caps.hardwareConcurrency <= 8 || caps.deviceMemoryGB <= 4) return 2;
  if (caps.hardwareConcurrency <= 16 || caps.screenPixels <= 2_500_000) return 3;
  return 4;
}
