import type { FrameBudget, FrameBudgetStats } from './budget.mjs';
import type { Scheduler, ScheduledTask } from './scheduler.mjs';

export declare function createRuntime(options?: {
  targetMs?: number;
  ewma?: number;
  downgradeAfter?: number;
  upgradeAfter?: number;
  initialTier?: number;
  lockedTier?: number | null;
}): {
  budget: FrameBudget;
  scheduler: Scheduler;
  layers: Map<string, ScheduledTask>;
  start(): void;
  stop(): void;
  register(id: string, task: ScheduledTask): void;
  unregister(id: string): void;
  stats(): FrameBudgetStats;
};
