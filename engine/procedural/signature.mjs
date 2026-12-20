import { hash11 } from '../particles/field.mjs';

/**
 * Stateless micro-detail generator — the visual signature layer.
 *
 * Every detail is addressed by an id and derived from a seed, so a site can
 * render millions of unique scratches, treads or specks without storing them
 * and without shipping an asset that a prompt can reproduce verbatim.
 */
export function microDetail(id, seed = 0) {
  const x = hash11(id * 0.731 + seed + 1.3);
  const y = hash11(id * 0.731 + seed + 7.7);
  const angle = hash11(id * 0.113 + seed + 19.1) * Math.PI * 2;
  const length = 0.02 + hash11(id * 0.937 + seed + 31.7) * 0.18;
  const kind = (hash11(id * 0.419 + seed + 53.9) * 4) | 0;
  return { x, y, angle, length, kind };
}

/** GLSL equivalent for GPU-side micro-detail placement. */
export const MICRO_DETAIL_GLSL = /* glsl */ `
vec4 silene_microDetail(float id, float seed) {
  float x = silene_hash(id * 0.731 + seed + 1.3);
  float y = silene_hash(id * 0.731 + seed + 7.7);
  float angle = silene_hash(id * 0.113 + seed + 19.1) * 6.2831853;
  float len = 0.02 + silene_hash(id * 0.937 + seed + 31.7) * 0.18;
  return vec4(x, y, angle, len);
}
`;
