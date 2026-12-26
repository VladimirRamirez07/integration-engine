/**
 * Riemann sums: the most elementary quadrature.
 *
 * The interval is cut into n equal panels of width h = (b - a) / n, and the area
 * is approximated by rectangles. Where each rectangle takes its height is what
 * distinguishes the rules: the left endpoint, the right endpoint, or the midpoint
 * of its panel. The left and right rules are first-order accurate (error shrinks
 * like h); the midpoint rule is second-order (error like h^2), because the areas
 * it over- and under-estimates on a smooth function largely cancel.
 */
import { Integrand, Interval, QuadratureResult } from "./types";

function requirePanels(panels: number): void {
  if (!Number.isInteger(panels) || panels < 1) {
    throw new Error("panels must be a positive integer.");
  }
}

/** Left Riemann sum: rectangles take their height at the left of each panel. */
export function leftRiemann(
  f: Integrand,
  { a, b }: Interval,
  panels: number,
): QuadratureResult {
  requirePanels(panels);
  const h = (b - a) / panels;
  let sum = 0;
  for (let i = 0; i < panels; i += 1) {
    sum += f(a + i * h);
  }
  return { value: sum * h, panels, evaluations: panels };
}

/** Right Riemann sum: rectangles take their height at the right of each panel. */
export function rightRiemann(
  f: Integrand,
  { a, b }: Interval,
  panels: number,
): QuadratureResult {
  requirePanels(panels);
  const h = (b - a) / panels;
  let sum = 0;
  for (let i = 1; i <= panels; i += 1) {
    sum += f(a + i * h);
  }
  return { value: sum * h, panels, evaluations: panels };
}

/** Midpoint rule: rectangles take their height at the center of each panel. */
export function midpointRiemann(
  f: Integrand,
  { a, b }: Interval,
  panels: number,
): QuadratureResult {
  requirePanels(panels);
  const h = (b - a) / panels;
  let sum = 0;
  for (let i = 0; i < panels; i += 1) {
    sum += f(a + (i + 0.5) * h);
  }
  return { value: sum * h, panels, evaluations: panels };
}
