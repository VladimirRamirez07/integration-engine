/**
 * Reference integrands with known closed-form integrals.
 *
 * These are the yardsticks for the whole engine: every quadrature rule is checked
 * against the exact value here, and the convergence study measures how fast each
 * rule's error shrinks on them. They double as ready-made presets for the
 * interactive view. The set spans the cases that separate the methods: smooth
 * polynomials and transcendentals, an oscillatory integrand, and a function with
 * an integrable endpoint singularity.
 */
import { Integrand, Interval } from "./core/types";

export interface Reference {
  id: string;
  label: string;
  /** Human-readable formula. */
  formula: string;
  f: Integrand;
  interval: Interval;
  /** Exact value of the definite integral over the interval. */
  exact: number;
  /** True when the integrand has a singularity at an endpoint. */
  singular?: boolean;
}

export const REFERENCES: Reference[] = [
  {
    id: "cubic",
    label: "Cubic polynomial",
    formula: "x^3 over [0, 1]",
    f: (x) => x * x * x,
    interval: { a: 0, b: 1 },
    exact: 1 / 4,
  },
  {
    id: "gaussian-bump",
    label: "Gaussian bump",
    formula: "e^(-x^2) over [0, 2]",
    f: (x) => Math.exp(-x * x),
    interval: { a: 0, b: 2 },
    // (sqrt(pi)/2) * erf(2)
    exact: 0.8820813907624215,
  },
  {
    id: "sine-arch",
    label: "Sine arch",
    formula: "sin(x) over [0, pi]",
    f: (x) => Math.sin(x),
    interval: { a: 0, b: Math.PI },
    exact: 2,
  },
  {
    id: "runge",
    label: "Runge function",
    formula: "1 / (1 + 25 x^2) over [-1, 1]",
    f: (x) => 1 / (1 + 25 * x * x),
    interval: { a: -1, b: 1 },
    // (2/5) * arctan(5)
    exact: 0.5493603067780064,
  },
  {
    id: "oscillatory",
    label: "Oscillatory",
    formula: "cos(8x) e^(-x) over [0, pi]",
    f: (x) => Math.cos(8 * x) * Math.exp(-x),
    interval: { a: 0, b: Math.PI },
    // Integral of e^(-x) cos(8x) = [e^(-x)(8 sin 8x - cos 8x)] / 65
    exact: (1 - Math.exp(-Math.PI) * (Math.cos(8 * Math.PI) - 8 * Math.sin(8 * Math.PI))) / 65,
  },
  {
    id: "sqrt-singularity",
    label: "Endpoint singularity",
    formula: "1 / sqrt(x) over (0, 1]",
    f: (x) => 1 / Math.sqrt(x),
    interval: { a: 0, b: 1 },
    exact: 2,
    singular: true,
  },
];

/** Look up a reference by id. */
export function reference(id: string): Reference | undefined {
  return REFERENCES.find((r) => r.id === id);
}
