export type Tier = {
  id: number;
  name: string;
  frameMs: number;
  dprCap: number;
  submitCap: number;
  virtualParticles: number;
  layers: string[];
};

export declare const TIERS: Tier[];
export declare function tierById(id: number): Tier;
export declare function tierForFrameTime(frameMs: number): Tier;
