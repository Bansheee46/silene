/**
 * Reusable Canvas2D degradation policies.
 *
 * These functions are pure: the caller passes a tier id. They live in the
 * engine package so a new site does not have to copy the policies from the
 * demonstration fixture.
 */

export function linkPolicy(tierId) {
  switch (tierId) {
    case 0: return { maxLinksPerNode: 0, stride: 8, fadeAlpha: 0.04 };
    case 1: return { maxLinksPerNode: 2, stride: 4, fadeAlpha: 0.08 };
    case 2: return { maxLinksPerNode: 6, stride: 2, fadeAlpha: 0.16 };
    default: return { maxLinksPerNode: 24, stride: 1, fadeAlpha: 1 };
  }
}

export function thrashRatio(tierId) {
  return [0.1, 0.25, 0.6, 1, 1][tierId] ?? 1;
}

export function layerPolicy(tierId) {
  switch (tierId) {
    case 0: return { ratio: 0.12, updateRatio: 0.1 };
    case 1: return { ratio: 0.25, updateRatio: 0.2 };
    case 2: return { ratio: 0.5, updateRatio: 0.4 };
    default: return { ratio: 1, updateRatio: 1 };
  }
}

export function rasterPolicy(tierId) {
  switch (tierId) {
    case 0: return { shapesRatio: 0.08, fadeAlpha: 0.06, blurEnabled: false };
    case 1: return { shapesRatio: 0.2, fadeAlpha: 0.12, blurEnabled: false };
    case 2: return { shapesRatio: 0.5, fadeAlpha: 0.25, blurEnabled: true };
    case 3: return { shapesRatio: 0.7, fadeAlpha: 0.5, blurEnabled: false };
    default: return { shapesRatio: 1, fadeAlpha: 1, blurEnabled: true };
  }
}

/** Spatial hash for neighbour queries on a Canvas2D particle field. */
export class SpatialGrid {
  constructor(width, height, cellSize) {
    this.cellSize = Math.max(1, cellSize);
    this.cols = Math.max(1, Math.ceil(width / this.cellSize));
    this.rows = Math.max(1, Math.ceil(height / this.cellSize));
    this.cells = new Map();
  }

  rebuild(nodes) {
    this.cells.clear();
    for (let i = 0; i < nodes.length; i++) {
      const key = this.keyOf(nodes[i].x, nodes[i].y);
      const bucket = this.cells.get(key);
      if (bucket) bucket.push(i);
      else this.cells.set(key, [i]);
    }
  }

  keyOf(x, y) {
    const cx = Math.min(this.cols - 1, Math.max(0, (x / this.cellSize) | 0));
    const cy = Math.min(this.rows - 1, Math.max(0, (y / this.cellSize) | 0));
    return cy * this.cols + cx;
  }

  /**
   * Visit only nodes with a greater index in the eight neighbouring cells.
   * Returning true from the callback stops the traversal.
   */
  forEachNeighbour(x, y, visit) {
    const cx = Math.min(this.cols - 1, Math.max(0, (x / this.cellSize) | 0));
    const cy = Math.min(this.rows - 1, Math.max(0, (y / this.cellSize) | 0));
    for (let oy = -1; oy <= 1; oy++) {
      const ny = cy + oy;
      if (ny < 0 || ny >= this.rows) continue;
      for (let ox = -1; ox <= 1; ox++) {
        const nx = cx + ox;
        if (nx < 0 || nx >= this.cols) continue;
        const bucket = this.cells.get(ny * this.cols + nx);
        if (!bucket) continue;
        for (const j of bucket) {
          if (visit(j)) return true;
        }
      }
    }
    return false;
  }
}

/**
 * Draw distance links with a bounded number of strokes per node.
 * Returns the number of links submitted in this frame.
 */
export function drawLinks(ctx, nodes, options) {
  const { radius, maxPerNode, styles, lineWidth = 0.6 } = options;
  const grid = new SpatialGrid(options.width, options.height, radius);
  grid.rebuild(nodes);
  const radiusSquared = radius * radius;
  const cap = nodes.length * maxPerNode;
  let drawn = 0;

  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    grid.forEachNeighbour(a.x, a.y, (j) => {
      if (j <= i) return;
      const b = nodes[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const squared = dx * dx + dy * dy;
      if (squared >= radiusSquared) return;
      const strength = 1 - Math.sqrt(squared) / radius;
      const bucket = Math.min(styles.length - 1, (strength * styles.length) | 0);
      ctx.strokeStyle = styles[bucket];
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      drawn++;
      return drawn >= cap;
    });
    if (drawn >= cap) break;
  }
  return drawn;
}
