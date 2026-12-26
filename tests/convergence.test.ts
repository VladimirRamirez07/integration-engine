import { describe, expect, it } from "vitest";
import {
  convergenceStudy,
  doublingSequence,
  estimateOrder,
} from "../src/core/convergence";
import {
  leftRiemann,
  midpointRiemann,
  rightRiemann,
} from "../src/core/riemann";
import { simpson, trapezoid } from "../src/core/newton-cotes";
import { reference } from "../src/reference";

const sine = reference("sine-arch")!;
// A smooth integrand with distinct endpoint values, so the left/right rules show
// their genuine first order (on sin over [0, pi] the endpoints vanish and the
// first-order error term cancels, lifting them to second order).
const bump = reference("gaussian-bump")!;

describe("doublingSequence", () => {
  it("doubles from the start value", () => {
    expect(doublingSequence(4, 4)).toEqual([4, 8, 16, 32]);
  });
});

describe("convergenceStudy", () => {
  it("records error shrinking as panels grow", () => {
    const pts = convergenceStudy(trapezoid, sine.f, sine.interval, sine.exact, [8, 16, 32, 64]);
    expect(pts).toHaveLength(4);
    for (let i = 1; i < pts.length; i += 1) {
      expect(pts[i].error).toBeLessThan(pts[i - 1].error);
    }
  });
});

describe("estimateOrder", () => {
  it("recovers the exponent from a clean synthetic error law", () => {
    // error = 10 * n^-3 exactly -> order 3.
    const pts = [1, 2, 4, 8].map((n) => ({
      panels: n,
      evaluations: n,
      value: 0,
      error: 10 * n ** -3,
    }));
    expect(estimateOrder(pts)).toBeCloseTo(3, 6);
  });

  it("measures the expected order for each rule on a smooth integrand", () => {
    const order = (rule: typeof trapezoid, seq: number[]) =>
      estimateOrder(convergenceStudy(rule, bump.f, bump.interval, bump.exact, seq));

    expect(order(leftRiemann, doublingSequence(32, 4))).toBeCloseTo(1, 1);
    expect(order(rightRiemann, doublingSequence(32, 4))).toBeCloseTo(1, 1);
    expect(order(midpointRiemann, doublingSequence(16, 4))).toBeCloseTo(2, 1);
    expect(order(trapezoid, doublingSequence(16, 4))).toBeCloseTo(2, 1);
    // Simpson saturates fast, so use a modest range that stays above round-off.
    expect(order(simpson, doublingSequence(4, 4))).toBeCloseTo(4, 1);
  });

  it("ignores round-off-saturated points", () => {
    const pts = [
      { panels: 1, evaluations: 1, value: 0, error: 1e-4 },
      { panels: 2, evaluations: 2, value: 0, error: 1e-8 },
      { panels: 4, evaluations: 4, value: 0, error: 2e-15 }, // saturated
      { panels: 8, evaluations: 8, value: 0, error: 3e-15 }, // saturated
    ];
    // Only the first pair is used: log2(1e-4 / 1e-8) = ~13.3.
    expect(estimateOrder(pts)).toBeCloseTo(Math.log2(1e-4 / 1e-8), 6);
  });
});
