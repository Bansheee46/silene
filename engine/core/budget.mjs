import { TIERS, tierById, tierForFrameTime } from './tiers.mjs';

/**
 * Frame-budget controller.
 *
 * Keeps an EWMA of frame time and chooses a quality tier with hysteresis, so a
 * single slow frame does not instantly drop quality and a single fast frame
 * does not instantly raise it.
 */
export class FrameBudget {
  constructor({
    targetMs = 16.7,
    ewma = 0.12,
    downgradeAfter = 1,
    upgradeAfter = 12,
    initialTier = 3,
    lockedTier = null,
  } = {}) {
    this.lockedTier = lockedTier === null ? null : tierById(lockedTier);
    this.targetMs = targetMs;
    this.ewmaFactor = ewma;
    this.downgradeAfter = downgradeAfter;
    this.upgradeAfter = upgradeAfter;
    this.frameMs = targetMs;
    this.tier = tierById(initialTier);
    this.slowStreak = 0;
    this.fastStreak = 0;
    this.history = [];
  }

  /** Feed a measured frame duration (ms). Returns the (possibly new) tier. */
  sample(frameMs) {
    if (this.lockedTier) {
      this.tier = this.lockedTier;
      return this.tier;
    }
    if (!(frameMs > 0)) return this.tier;
    // A nearly frozen page is the most important slow signal; clamp instead of
    // dropping it, so the controller can still downgrade under starvation.
    const clamped = Math.min(frameMs, 1000);
    this.frameMs += (clamped - this.frameMs) * this.ewmaFactor;
    this.history.push(clamped);
    if (this.history.length > 2400) this.history.shift();

    const affordable = tierForFrameTime(this.frameMs);
    if (affordable.id < this.tier.id) {
      this.slowStreak++;
      this.fastStreak = 0;
      if (this.slowStreak >= this.downgradeAfter) {
        this.tier = affordable;
        this.slowStreak = 0;
      }
    } else if (affordable.id > this.tier.id) {
      this.fastStreak++;
      this.slowStreak = 0;
      if (this.fastStreak >= this.upgradeAfter) {
        this.tier = affordable;
        this.fastStreak = 0;
      }
    } else {
      this.slowStreak = 0;
      this.fastStreak = 0;
    }
    return this.tier;
  }

  /** How many vertices may be submitted for a viewport of `pixels` pixels. */
  submitBudget(pixels) {
    const density = this.tier.id <= 1 ? 0.08 : 0.5;
    return Math.min(this.tier.submitCap, Math.max(0, Math.floor(pixels * density)));
  }

  /** Which layers are allowed to run at the current tier. */
  allows(layer) {
    return this.tier.layers.includes(layer);
  }

  stats() {
    const sorted = [...this.history].sort((a, b) => a - b);
    const at = (q) => sorted[Math.floor(sorted.length * q)] ?? 0;
    return {
      tier: this.tier.id,
      tierName: this.tier.name,
      frameEwmaMs: this.frameMs,
      p50Ms: at(0.5),
      p95Ms: at(0.95),
      p99Ms: at(0.99),
      samples: this.history.length,
    };
  }

  reset() {
    this.frameMs = this.targetMs;
    this.history = [];
    this.slowStreak = 0;
    this.fastStreak = 0;
  }
}

export { TIERS };
