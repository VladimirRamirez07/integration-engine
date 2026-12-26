import { describe, expect, it } from "vitest";
import { Random } from "../src/math/random";
import { monteCarlo1D, monteCarloND } from "../src/core/monte-carlo";
import { reference } from "../src/reference";

const sine = reference("sine-arch")!; // integral = 2

describe("monteCarlo1D", () => {
  it("estimates a known integral within a few standard errors", () => {
    const r = monteCarlo1D(sine.f, sine.interval, 200000, new Random(1));
    expect(Math.abs(r.value - sine.exact)).toBeLessThan(3 * r.stdError);
    expect(r.value).toBeCloseTo(sine.exact, 1);
  });

  it("is deterministic for a fixed seed", () => {
    const a = monteCarlo1D(sine.f, sine.interval, 5000, new Random(7));
    const b = monteCarlo1D(sine.f, sine.interval, 5000, new Random(7));
    expect(a.value).toBe(b.value);
    expect(a.stdError).toBe(b.stdError);
  });

  it("reports a 95% confidence interval around the estimate", () => {
    const r = monteCarlo1D(sine.f, sine.interval, 10000, new Random(3));
    expect(r.ciLow).toBeLessThan(r.value);
    expect(r.ciHigh).toBeGreaterThan(r.value);
    expect(r.ciHigh - r.value).toBeCloseTo(r.value - r.ciLow, 10);
  });

  it("error shrinks like 1/sqrt(n): 4x samples roughly halves the std error", () => {
    const small = monteCarlo1D(sine.f, sine.interval, 10000, new Random(11));
    const big = monteCarlo1D(sine.f, sine.interval, 40000, new Random(11));
    const ratio = small.stdError / big.stdError;
    expect(ratio).toBeGreaterThan(1.7);
    expect(ratio).toBeLessThan(2.3);
  });

  it("rejects a non-positive sample count", () => {
    expect(() => monteCarlo1D(sine.f, sine.interval, 0, new Random(1))).toThrow();
  });
});

describe("monteCarloND", () => {
  it("estimates the area of the unit disk (pi) by an indicator", () => {
    const disk = (p: number[]) => (p[0] * p[0] + p[1] * p[1] <= 1 ? 1 : 0);
    const r = monteCarloND(disk, [{ a: -1, b: 1 }, { a: -1, b: 1 }], 400000, new Random(5));
    expect(Math.abs(r.value - Math.PI)).toBeLessThan(0.02);
  });

  it("integrates a separable 3D function with a known value", () => {
    // integral over [0,1]^3 of (x + y + z) = 3/2.
    const f = (p: number[]) => p[0] + p[1] + p[2];
    const box = [{ a: 0, b: 1 }, { a: 0, b: 1 }, { a: 0, b: 1 }];
    const r = monteCarloND(f, box, 200000, new Random(9));
    expect(Math.abs(r.value - 1.5)).toBeLessThan(3 * r.stdError);
    expect(r.value).toBeCloseTo(1.5, 1);
  });

  it("rejects an empty domain", () => {
    expect(() => monteCarloND(() => 1, [], 100, new Random(1))).toThrow();
  });
});
