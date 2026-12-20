export type Capabilities = {
  hardwareConcurrency: number;
  deviceMemoryGB: number;
  saveData: boolean;
  reducedMotion: boolean;
  webgl: boolean;
  webgl2: boolean;
  screenPixels: number;
};

export declare function readCapabilities(env?: unknown): Capabilities;
export declare function tierFromCapabilities(caps: Capabilities): number;
