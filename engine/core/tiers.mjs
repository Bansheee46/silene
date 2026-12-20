/**
 * Quality tiers. A tier is a contract: how much time a frame may take, how much
 * work may be submitted, and which visual layers are allowed to run.
 *
 * `virtualParticles` is the number of *addressable* particles (unique IDs).
 * It is NOT the number of vertices submitted per frame — that is derived from
 * the viewport and the frame budget.
 */
export const TIERS = [
  {
    id: 0,
    name: 'nokia',
    frameMs: 100,
    dprCap: 1,
    submitCap: 0,
    virtualParticles: 1e6,
    layers: ['static'],
  },
  {
    id: 1,
    name: 'low',
    frameMs: 33.3,
    dprCap: 1,
    submitCap: 5e4,
    virtualParticles: 1e8,
    layers: ['static', 'dom'],
  },
  {
    id: 2,
    name: 'mid',
    frameMs: 20,
    dprCap: 1.25,
    submitCap: 5e5,
    virtualParticles: 1e9,
    layers: ['static', 'dom', 'particles', 'audio'],
  },
  {
    id: 3,
    name: 'high',
    frameMs: 16.7,
    dprCap: 2,
    submitCap: 5e6,
    virtualParticles: 8e9,
    layers: ['static', 'dom', 'particles', 'audio', 'post'],
  },
  {
    id: 4,
    name: 'max',
    frameMs: 12,
    dprCap: 2,
    submitCap: 2e7,
    virtualParticles: 8e9,
    layers: ['static', 'dom', 'particles', 'audio', 'post', 'ultra'],
  },
];

export function tierById(id) {
  return TIERS.find((tier) => tier.id === id) ?? TIERS[0];
}

/** Largest tier whose frame allowance still fits the measured frame time. */
export function tierForFrameTime(frameMs) {
  let chosen = TIERS[0];
  for (const tier of TIERS) {
    if (frameMs <= tier.frameMs) chosen = tier;
  }
  return chosen;
}
