import type { Tier } from './tiers.mjs';

export type FrameBudgetStats = {
  tier: number;
  tierName: string;
  frameEwmaMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  samples: number;
};

export declare class FrameBudget {
  constructor(options?: {
    targetMs?: number;
    ewma?: number;
    downgradeAfter?: number;
    upgradeAfter?: number;
    initialTier?: number;
    lockedTier?: number | null;
  });
  lockedTier: Tier | null;
  frameMs: number;
  tier: Tier;
  history: number[];
  sample(frameMs: number): Tier;
  submitBudget(pixels: number): number;
  allows(layer: string): boolean;
  stats(): FrameBudgetStats;
  reset(): void;
}
