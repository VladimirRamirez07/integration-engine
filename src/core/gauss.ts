/**
 * Gauss-Legendre quadrature from scratch.
 *
 * Instead of sampling at equally spaced points, Gauss-Legendre chooses both the
 * sample positions (nodes) and their weights to make the rule exact for every
 * polynomial up to degree 2n-1 with only n evaluations. The optimal nodes turn out
 * to be the roots of the nth Legendre polynomial, and the weights follow from its
 * derivative. There is no closed form for the roots, so they are found by Newton's
 * method, seeded with a good asymptotic guess; the Legendre value and derivative at
 * each step come from the three-term recurrence
 *   (k+1) P_{k+1}(x) = (2k+1) x P_k(x) - k P_{k-1}(x).
 */
import { Integrand, Interval, QuadratureResult } from "./types";

export interface NodesWeights {
  /** Nodes on the reference interval [-1, 1]. */
  nodes: number[];
  /** Corresponding weights (they sum to 2). */
  weights: number[];
}

/** Evaluate the Legendre polynomial P_n and its derivative at x via recurrence. */
function legendre(n: number, x: number): { p: number; dp: number } {
  let pPrev = 1; // P_0
  let p = x; // P_1
  if (n === 0) return { p: 1, dp: 0 };
  if (n === 1) return { p: x, dp: 1 };
  for (let k = 1; k < n; k += 1) {
    const pNext = ((2 * k + 1) * x * p - k * pPrev) / (k + 1);
    pPrev = p;
    p = pNext;
  }
  // P_n'(x) = n (x P_n - P_{n-1}) / (x^2 - 1)
  const dp = (n * (x * p - pPrev)) / (x * x - 1);
  return { p, dp };
}

const cache = new Map<number, NodesWeights>();

/** Compute the n Gauss-Legendre nodes and weights on [-1, 1]. */
export function gaussNodesWeights(n: number): NodesWeights {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error("n must be a positive integer.");
  }
  const cached = cache.get(n);
  if (cached) return cached;

  const nodes = new Array<number>(n);
  const weights = new Array<number>(n);
  for (let i = 0; i < n; i += 1) {
    // Asymptotic initial guess for the i-th root, then refine with Newton.
    let x = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    for (let iter = 0; iter < 100; iter += 1) {
      const { p, dp } = legendre(n, x);
      const dx = -p / dp;
      x += dx;
      if (Math.abs(dx) < 1e-15) break;
    }
    const { dp } = legendre(n, x);
    nodes[i] = x;
    weights[i] = 2 / ((1 - x * x) * dp * dp);
  }

  const result = { nodes, weights };
  cache.set(n, result);
  return result;
}

/**
 * Gauss-Legendre quadrature with `points` nodes over [a, b]. Exact for polynomials
 * up to degree 2 * points - 1.
 */
export function gaussLegendre(
  f: Integrand,
  { a, b }: Interval,
  points: number,
): QuadratureResult {
  const { nodes, weights } = gaussNodesWeights(points);
  const half = (b - a) / 2;
  const mid = (a + b) / 2;
  let sum = 0;
  for (let i = 0; i < points; i += 1) {
    sum += weights[i] * f(mid + half * nodes[i]);
  }
  return { value: sum * half, panels: 1, evaluations: points };
}
