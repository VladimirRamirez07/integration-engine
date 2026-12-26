/**
 * Convergence study: how fast each rule's error shrinks as the work grows.
 *
 * A rule is said to have order p when its error behaves like C * h^p, with h the
 * panel width. Doubling the number of panels halves h, so the error should fall by
 * a factor of 2^p; taking the base-2 log of the ratio of successive errors recovers
 * p. This is the empirical counterpart of the theory: the midpoint and trapezoid
 * rules come out near 2, Simpson near 4, and the left and right rules near 1.
 *
 * The estimate is only meaningful while the error is above the floor set by
 * floating-point round-off; once a high-order rule saturates near machine epsilon,
 * further points stop carrying order information, so those are filtered out.
 */
import { Integrand, Interval, QuadratureResult } from "./types";

/** Any composite rule parameterized by a panel (or point) count. */
export type PanelRule = (
  f: Integrand,
  interval: Interval,
  panels: number,
) => QuadratureResult;

export interface ConvergencePoint {
  panels: number;
  evaluations: number;
  value: number;
  error: number;
}

/** Run a rule over a sequence of panel counts and record the absolute error. */
export function convergenceStudy(
  rule: PanelRule,
  f: Integrand,
  interval: Interval,
  exact: number,
  panelCounts: readonly number[],
): ConvergencePoint[] {
  return panelCounts.map((panels) => {
    const r = rule(f, interval, panels);
    return {
      panels: r.panels,
      evaluations: r.evaluations,
      value: r.value,
      error: Math.abs(r.value - exact),
    };
  });
}

/**
 * Estimate the observed order of accuracy from a convergence study, averaging
 * log2(e_i / e_{i+1}) over consecutive points whose errors are both above `floor`
 * (so saturated, round-off-limited points do not corrupt the estimate).
 */
export function estimateOrder(
  points: readonly ConvergencePoint[],
  floor = 1e-11,
): number {
  const orders: number[] = [];
  for (let i = 0; i + 1 < points.length; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (a.error <= floor || b.error <= floor) continue;
    const ratio = Math.log2(b.panels / a.panels);
    if (ratio <= 0) continue;
    orders.push(Math.log2(a.error / b.error) / ratio);
  }
  if (orders.length === 0) return 0;
  return orders.reduce((s, o) => s + o, 0) / orders.length;
}

/** A doubling sequence [start, 2*start, 4*start, ...] of the given length. */
export function doublingSequence(start: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => start * 2 ** i);
}
