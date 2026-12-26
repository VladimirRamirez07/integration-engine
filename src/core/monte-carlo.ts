/**
 * Monte Carlo integration.
 *
 * Instead of a deterministic grid, the integral is estimated by averaging the
 * integrand at random points: the integral equals the domain's measure times the
 * mean value of f over it, so sampling the mean gives an estimate. Its error does
 * not depend on the dimension - it shrinks like 1/sqrt(n) regardless - which is why
 * Monte Carlo wins in high dimensions where grid rules need exponentially many
 * points. The sample variance gives a standard error and a confidence interval, so
 * the method reports not just an estimate but how sure it is.
 */
import { Random } from "../math/random";
import { Integrand, Interval } from "./types";

export interface MonteCarloResult {
  value: number;
  /** Standard error of the estimate. */
  stdError: number;
  /** 95% confidence interval [low, high]. */
  ciLow: number;
  ciHigh: number;
  samples: number;
}

/** Two-sided 95% normal critical value. */
const Z95 = 1.959963984540054;

function summarize(
  values: Float64Array,
  measure: number,
  samples: number,
): MonteCarloResult {
  let mean = 0;
  for (let i = 0; i < samples; i += 1) mean += values[i];
  mean /= samples;

  let varSum = 0;
  for (let i = 0; i < samples; i += 1) {
    const d = values[i] - mean;
    varSum += d * d;
  }
  // Unbiased sample variance of f; the estimator's variance is measure^2 s^2 / n.
  const sampleVar = samples > 1 ? varSum / (samples - 1) : 0;
  const value = measure * mean;
  const stdError = measure * Math.sqrt(sampleVar / samples);

  return {
    value,
    stdError,
    ciLow: value - Z95 * stdError,
    ciHigh: value + Z95 * stdError,
    samples,
  };
}

/** Monte Carlo integration of f over [a, b]. */
export function monteCarlo1D(
  f: Integrand,
  { a, b }: Interval,
  samples: number,
  rng: Random,
): MonteCarloResult {
  if (!Number.isInteger(samples) || samples < 1) {
    throw new Error("samples must be a positive integer.");
  }
  const values = new Float64Array(samples);
  for (let i = 0; i < samples; i += 1) {
    values[i] = f(a + (b - a) * rng.next());
  }
  return summarize(values, b - a, samples);
}

/** Monte Carlo integration of f over a box domain (one interval per dimension). */
export function monteCarloND(
  f: (point: number[]) => number,
  domain: readonly Interval[],
  samples: number,
  rng: Random,
): MonteCarloResult {
  if (!Number.isInteger(samples) || samples < 1) {
    throw new Error("samples must be a positive integer.");
  }
  if (domain.length === 0) {
    throw new Error("domain must have at least one dimension.");
  }
  let measure = 1;
  for (const { a, b } of domain) measure *= b - a;

  const dims = domain.length;
  const values = new Float64Array(samples);
  const point = new Array<number>(dims);
  for (let i = 0; i < samples; i += 1) {
    for (let d = 0; d < dims; d += 1) {
      const { a, b } = domain[d];
      point[d] = a + (b - a) * rng.next();
    }
    values[i] = f(point);
  }
  return summarize(values, measure, samples);
}
