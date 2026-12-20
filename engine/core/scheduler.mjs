/**
 * Global task scheduler.
 *
 * Every visual layer is a task with a price (ms) and a priority (importance per
 * ms). The scheduler admits work only while the frame budget lasts. Low-priority
 * work is deferred to later frames instead of being dropped forever.
 */
export class Scheduler {
  constructor({ budget, now = () => performance.now(), maxDeferred = 64 } = {}) {
    this.budget = budget;
    this.now = now;
    this.maxDeferred = maxDeferred;
    this.tasks = new Map();
    this.deferred = [];
  }

  /**
   * @param {string} id
   * @param {{ layer: string, price: number, priority: number, run: () => void }} task
   */
  register(id, task) {
    this.tasks.set(id, { periodMs: 0, ...task, lastRun: 0, runs: 0 });
  }

  unregister(id) {
    this.tasks.delete(id);
  }

  /** Run as many affordable tasks as possible in the current frame. */
  frame() {
    const allowed = [...this.tasks.values()].filter((task) =>
      this.budget.allows(task.layer) && this.now() - task.lastRun >= task.periodMs,
    );
    allowed.sort((a, b) => b.priority / b.price - a.priority / a.price);

    let spent = 0;
    let admitted = 0;
    const deadline = Math.max(1, this.budget.frameMs * 0.6);
    for (const task of allowed) {
      if (spent + task.price > deadline) {
        // Bounded queue: a permanently unaffordable task must not accumulate
        // references frame after frame and turn into a memory leak.
        if (this.deferred.length >= this.maxDeferred) this.deferred.shift();
        this.deferred.push(task);
        continue;
      }
      const started = this.now();
      task.run();
      spent += this.now() - started;
      task.lastRun = this.now();
      task.runs++;
      admitted++;
    }
    return { spent, admitted, deferred: this.deferred.length };
  }

  /** Give deferred work another chance, capped so it cannot eat future frames. */
  drain(maxTasks = 2) {
    let done = 0;
    while (this.deferred.length && done < maxTasks) {
      const task = this.deferred.shift();
      task.run();
      task.lastRun = this.now();
      task.runs++;
      done++;
    }
    return done;
  }
}
