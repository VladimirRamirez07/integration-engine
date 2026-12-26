import { describe, expect, it } from "vitest";
import { gaussLegendre, gaussNodesWeights } from "../src/core/gauss";
import { simpson } from "../src/core/newton-cotes";
import { reference } from "../src/reference";

const sine = reference("sine-arch")!;
const runge = reference("runge")!;

describe("Gauss-Legendre nodes and weights", () => {
  it("weights sum to 2 and nodes are symmetric about zero", () => {
    for (const n of [2, 3, 5, 8]) {
      const { nodes, weights } = gaussNodesWeights(n);
      expect(nodes).toHaveLength(n);
      expect(weights.reduce((s, w) => s + w, 0)).toBeCloseTo(2, 12);
      for (let i = 0; i < n; i += 1) {
        expect(nodes[i]).toBeCloseTo(-nodes[n - 1 - i], 12);
      }
    }
  });

  it("matches the known 2-point nodes and weights", () => {
    const { nodes, weights } = gaussNodesWeights(2);
    const sorted = [...nodes].sort((a, b) => a - b);
    expect(sorted[0]).toBeCloseTo(-1 / Math.sqrt(3), 12);
    expect(sorted[1]).toBeCloseTo(1 / Math.sqrt(3), 12);
    expect(weights[0]).toBeCloseTo(1, 12);
    expect(weights[1]).toBeCloseTo(1, 12);
  });

  it("rejects a non-positive node count", () => {
    expect(() => gaussNodesWeights(0)).toThrow();
  });
});

describe("Gauss-Legendre quadrature", () => {
  it("is exact for polynomials up to degree 2n-1", () => {
    // 3 points integrate degree 5 exactly.
    const poly = (x: number) => 3 * x ** 5 - 2 * x ** 4 + x ** 2 - 7;
    const iv = { a: -1, b: 2 };
    // Antiderivative: x^6/2 - (2/5)x^5 + x^3/3 - 7x, evaluated 2 and -1.
    const F = (x: number) => x ** 6 / 2 - (2 / 5) * x ** 5 + x ** 3 / 3 - 7 * x;
    const exact = F(2) - F(-1);
    expect(gaussLegendre(poly, iv, 3).value).toBeCloseTo(exact, 10);
  });

  it("nails a smooth integrand with very few points", () => {
    expect(gaussLegendre(sine.f, sine.interval, 8).value).toBeCloseTo(sine.exact, 8);
    const r = gaussLegendre(sine.f, sine.interval, 8);
    expect(r.evaluations).toBe(8);
  });

  it("beats Simpson at equal evaluation budget on the Runge function", () => {
    // Gauss with 11 points vs Simpson with 10 panels (both 11 evaluations).
    const g = Math.abs(gaussLegendre(runge.f, runge.interval, 11).value - runge.exact);
    const s = Math.abs(simpson(runge.f, runge.interval, 10).value - runge.exact);
    expect(g).toBeLessThan(s);
  });
});
