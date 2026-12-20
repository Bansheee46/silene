export type ScheduledTask = {
  layer: string;
  price: number;
  priority: number;
  periodMs?: number;
  run: () => void;
};

export declare class Scheduler {
  constructor(options?: { budget?: unknown; now?: () => number; maxDeferred?: number });
  register(id: string, task: ScheduledTask): void;
  unregister(id: string): void;
  frame(): { spent: number; admitted: number; deferred: number };
  drain(maxTasks?: number): number;
}
