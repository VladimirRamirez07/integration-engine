/**
 * A small seedable pseudo-random generator so Monte Carlo integration is
 * reproducible: the same seed always yields the same estimate, which is what lets
 * the stochastic methods be tested deterministically. This is mulberry32 - fast,
 * with a clean 32-bit state - and is not for cryptography; it only drives the
 * simulation.
 */
export class Random {
  private state: number;

  constructor(seed = 1) {
    this.state = (seed >>> 0) || 0x9e3779b9;
  }

  /** Next float in [0, 1). */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** A uniform float in [min, max). */
  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }
}
