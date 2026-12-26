/**
 * Core vocabulary for the integration engine.
 *
 * Everything integrates a one-dimensional real function f(x) over a closed
 * interval [a, b]. Quadrature rules return an estimate of the definite integral;
 * when the exact value is known we also report the absolute error, which is what
 * the convergence study is built on.
 */

/** A real function of one real variable. */
export type Integrand = (x: number) => number;

/** A closed integration interval [a, b]. */
export interface Interval {
  a: number;
  b: number;
}

/** The result of a quadrature rule over an interval. */
export interface QuadratureResult {
  /** Estimated value of the integral. */
  value: number;
  /** Number of subintervals (panels) used. */
  panels: number;
  /** Number of times the integrand was evaluated. */
  evaluations: number;
}
