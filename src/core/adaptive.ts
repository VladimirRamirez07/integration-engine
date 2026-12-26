/**
 * Quadrature for the integrands the fixed rules struggle with.
 *
 * Adaptive Simpson spends effort where the function is hard. It compares a Simpson
 * estimate over a panel with the sum of Simpson estimates over its two halves; the
 * difference, divided by 15, estimates the error (the 1/15 is Richardson
 * extrapolation for a fourth-order rule). Where the estimate is within tolerance it
 * stops and even adds the correction; where it is not it recurses into each half
 * with half the tolerance, so smooth regions get few samples and sharp regions get
 * many.
 *
 * Tanh-sinh (double-exponential) quadrature handles endpoint singularities. The
 * substitution x = tanh((pi/2) sinh(t)) maps the real line onto (-1, 1) so that the
 * transformed integrand decays doubly exponentially and the nodes cluster toward
 * the endpoints without ever landing on them. That makes integrals like the one of
 * 1/sqrt(x), which blows up at an endpoint, converge quickly where Simpson cannot
 * even sample the endpoint.
 */
import { Integrand, Interval } from "./types";

export interface AdaptiveResult {
  value: number;
  evaluations: number;
}

function simpsonPanel(fa: number, fm: number, fb: number, h: number): number {
  return (h / 6) * (fa + 4 * fm + fb);
}

/** Adaptive Simpson quadrature to an absolute tolerance. */
export function adaptiveSimpson(
  f: Integrand,
  { a, b }: Interval,
  tolerance = 1e-8,
  maxDepth = 50,
): AdaptiveResult {
  let evaluations = 0;
  const eval_ = (x: number): number => {
    evaluations += 1;
    return f(x);
  };

  const fa = eval_(a);
  const fb = eval_(b);
  const m = (a + b) / 2;
  const fm = eval_(m);
  const whole = simpsonPanel(fa, fm, fb, b - a);

  function recurse(
    a1: number,
    b1: number,
    fa1: number,
    fb1: number,
    fm1: number,
    whole1: number,
    tol: number,
    depth: number,
  ): number {
    const m1 = (a1 + b1) / 2;
    const lm = (a1 + m1) / 2;
    const rm = (m1 + b1) / 2;
    const flm = eval_(lm);
    const frm = eval_(rm);
    const left = simpsonPanel(fa1, flm, fm1, m1 - a1);
    const right = simpsonPanel(fm1, frm, fb1, b1 - m1);
    const delta = left + right - whole1;
    if (depth <= 0 || Math.abs(delta) <= 15 * tol) {
      return left + right + delta / 15;
    }
    return (
      recurse(a1, m1, fa1, fm1, flm, left, tol / 2, depth - 1) +
      recurse(m1, b1, fm1, fb1, frm, right, tol / 2, depth - 1)
    );
  }

  const value = recurse(a, b, fa, fb, fm, whole, tolerance, maxDepth);
  return { value, evaluations };
}

/**
 * Tanh-sinh (double-exponential) quadrature over [a, b]. `halfPoints` nodes are
 * taken on each side of the center and `tLimit` bounds the transformed variable.
 * Nodes that map to the open interval are evaluated, so integrable endpoint
 * singularities are handled without sampling the endpoints.
 */
export function tanhSinh(
  f: Integrand,
  { a, b }: Interval,
  halfPoints = 100,
  tLimit = 3.5,
): AdaptiveResult {
  const h = tLimit / halfPoints;
  const mid = (a + b) / 2;
  const half = (b - a) / 2;
  const HALF_PI = Math.PI / 2;
  let sum = 0;
  let evaluations = 0;

  for (let k = -halfPoints; k <= halfPoints; k += 1) {
    const t = k * h;
    const sinh = Math.sinh(t);
    const u = HALF_PI * sinh;
    const x = Math.tanh(u); // node on (-1, 1)
    // Weight: dx/dt = (pi/2) cosh(t) / cosh^2((pi/2) sinh(t)).
    const cosh = Math.cosh(u);
    const w = (HALF_PI * Math.cosh(t)) / (cosh * cosh);
    const xi = mid + half * x;
    if (xi <= a || xi >= b) continue; // skip anything that reaches an endpoint
    sum += w * f(xi);
    evaluations += 1;
  }

  return { value: sum * h * half, evaluations };
}
