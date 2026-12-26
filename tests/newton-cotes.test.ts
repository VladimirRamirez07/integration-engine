import { describe, expect, it } from "vitest";
import { simpson, trapezoid } from "../src/core/newton-cotes";
import { midpointRiemann } from "../src/core/riemann";
import { reference } from "../src/reference";

const sine = reference("sine-arch")!; // integral = 2
const cubic = reference("cubic")!; // integral of x^3 over [0,1] = 1/4

describe("trapezoid rule", () => {
  it("integrates a linear function exactly", () => {
    const line = (x: number) => 3 * x - 2;
    const iv = { a: 1, b: 5 }; // exact = (3/2)x^2 - 2x = [37.5-10]-[1.5-2] = 28
    expect(trapezoid(line, iv, 8).value).toBeCloseTo(28, 10);
  });

  it("reports n+1 evaluations and converges with panels", () => {
    const r = trapezoid(sine.f, sine.interval, 100);
    expect(r.evaluations).toBe(101);
    expect(r.value).toBeCloseTo(sine.exact, 3);
  });

  it("rejects a non-positive panel count", () => {
    expect(() => trapezoid(sine.f, sine.interval, 0)).toThrow();
  });
});

describe("Simpson's rule", () => {
  it("integrates a cubic exactly (fourth-order)", () => {
    expect(simpson(cubic.f, cubic.interval, 2).value).toBeCloseTo(cubic.exact, 12);
  });

  it("integrates a quadratic exactly with a single pair of panels", () => {
    const quad = (x: number) => x * x; // over [0,3], exact = 9
    expect(simpson(quad, { a: 0, b: 3 }, 2).value).toBeCloseTo(9, 10);
  });

  it("requires an even number of panels >= 2", () => {
    expect(() => simpson(sine.f, sine.interval, 3)).toThrow();
    expect(() => simpson(sine.f, sine.interval, 0)).toThrow();
  });

  it("is far more accurate than trapezoid and midpoint on a smooth integrand", () => {
    const n = 20;
    const err = (v: number) => Math.abs(v - sine.exact);
    const s = err(simpson(sine.f, sine.interval, n).value);
    const t = err(trapezoid(sine.f, sine.interval, n).value);
    const m = err(midpointRiemann(sine.f, sine.interval, n).value);
    expect(s).toBeLessThan(t);
    expect(s).toBeLessThan(m);
  });

  it("reaches very high accuracy on a smooth integrand", () => {
    // Simpson's error shrinks like h^4, so a few hundred panels already gives
    // roughly seven correct decimals here.
    expect(simpson(sine.f, sine.interval, 400).value).toBeCloseTo(sine.exact, 8);
  });
});
