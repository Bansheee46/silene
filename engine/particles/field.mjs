/**
 * Stateless particle field.
 *
 * A particle is not an object in memory — it is an address (id) plus a pure
 * function of (id, time, seed). That is what makes 8e9 addressable particles
 * possible on a device that cannot store 8e9 floats.
 */

export function hash11(x) {
  const v = Math.sin(x * 127.1) * 43758.5453;
  return v - Math.floor(v);
}

/** Reference implementation; the GPU version mirrors this in GLSL below. */
export function positionOf(id, time, seed = 0) {
  const a = hash11(id * 0.1031 + seed);
  const b = hash11(id * 0.1031 + 17.13 + seed);
  const c = hash11(id * 0.1031 + 39.71 + seed);
  const speed = 0.1 + 0.9 * hash11(id * 0.017 + 5.0 + seed);
  const phase = a * Math.PI * 2 + time * speed;
  const radius = 0.2 + b * 0.8;
  return [
    Math.cos(phase) * radius + Math.sin(time * 0.3 + c * 6.28) * 0.1,
    (c - 0.5) * 1.4 + Math.sin(phase * 0.5 + time * speed) * 0.2,
    Math.sin(phase) * radius,
  ];
}

/** GLSL chunk for WebGL2: position is computed from gl_VertexID, no buffers. */
export const FIELD_GLSL = /* glsl */ `
float silene_hash(float x) {
  return fract(sin(x * 127.1) * 43758.5453);
}

vec3 silene_particlePosition(uint id, float time, float seed) {
  float f = float(id);
  float a = silene_hash(f * 0.1031 + seed);
  float b = silene_hash(f * 0.1031 + 17.13 + seed);
  float c = silene_hash(f * 0.1031 + 39.71 + seed);
  float speed = 0.1 + 0.9 * silene_hash(f * 0.017 + 5.0 + seed);
  float phase = a * 6.2831853 + time * speed;
  float radius = 0.2 + b * 0.8;
  return vec3(
    cos(phase) * radius + sin(time * 0.3 + c * 6.28) * 0.1,
    (c - 0.5) * 1.4 + sin(phase * 0.5 + time * speed) * 0.2,
    sin(phase) * radius
  );
}
`;

/** Map a 2D pixel coordinate to a stable particle id (for screen-space sampling). */
export function idForPixel(x, y, width, frameSalt = 0) {
  return ((y * width + x) >>> 0) ^ ((frameSalt * 0x9e3779b1) >>> 0);
}
