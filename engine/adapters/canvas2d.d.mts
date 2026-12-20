export type LinkPolicy = { maxLinksPerNode: number; stride: number; fadeAlpha: number };
export type LayerPolicy = { ratio: number; updateRatio: number };
export type RasterPolicy = { shapesRatio: number; fadeAlpha: number; blurEnabled: boolean };

export declare function linkPolicy(tierId: number): LinkPolicy;
export declare function thrashRatio(tierId: number): number;
export declare function layerPolicy(tierId: number): LayerPolicy;
export declare function rasterPolicy(tierId: number): RasterPolicy;

export declare class SpatialGrid {
  constructor(width: number, height: number, cellSize: number);
  rebuild(nodes: Array<{ x: number; y: number }>): void;
  keyOf(x: number, y: number): number;
  forEachNeighbour(x: number, y: number, visit: (index: number) => boolean | void): boolean;
}

export declare function drawLinks(
  ctx: CanvasRenderingContext2D,
  nodes: Array<{ x: number; y: number }>,
  options: {
    radius: number;
    maxPerNode: number;
    styles: string[];
    width: number;
    height: number;
    lineWidth?: number;
  },
): number;
