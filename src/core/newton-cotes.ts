/**
 * Newton-Cotes rules: fit a polynomial through equally spaced samples and
 * integrate it exactly.
 *
 * The composite trapezoid rule joins the samples with straight lines, so it is
 * exact for linear integrands and second-order accurate (error like h^2). Simpson's
 * rule fits a parabola across each pair of panels; it is exact not only for
 * quadratics but for cubics too (the cubic error term cancels by symmetry), making
 * it fourth-order accurate (error like h^4) at almost the same cost. Simpson needs
 * an even number of panels, since the panels are consumed two at a time.
 */
import { Integrand, Interval, QuadratureResult } from "./types";

/** Composite trapezoid rule over n panels. */
export function trapezoid(
  f: Integrand,
  { a, b }: Interval,
  panels: number,
): QuadratureResult {
  if (!Number.isInteger(panels) || panels < 1) {
    throw new Error("panels must be a positive integer.");
  }
  const h = (b - a) / panels;
  let sum = (f(a) + f(b)) / 2;
  for (let i = 1; i < panels; i += 1) {
    sum += f(a + i * h);
  }
  return { value: sum * h, panels, evaluations: panels + 1 };
}

/** Composite Simpson's 1/3 rule over n panels (n must be even). */
export function simpson(
  f: Integrand,
  { a, b }: Interval,
  panels: number,
): QuadratureResult {
  if (!Number.isInteger(panels) || panels < 2 || panels % 2 !== 0) {
    throw new Error("panels must be an even integer >= 2.");
  }
  const h = (b - a) / panels;
  let sum = f(a) + f(b);
  for (let i = 1; i < panels; i += 1) {
    sum += (i % 2 === 1 ? 4 : 2) * f(a + i * h);
  }
  return { value: (sum * h) / 3, panels, evaluations: panels + 1 };
}
