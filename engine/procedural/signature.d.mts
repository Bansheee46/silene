export type MicroDetail = {
  x: number;
  y: number;
  angle: number;
  length: number;
  kind: number;
};

export declare function microDetail(id: number, seed?: number): MicroDetail;
export declare const MICRO_DETAIL_GLSL: string;
