import { describe, expect, it } from "vitest";
import {
  leftRiemann,
  midpointRiemann,
  rightRiemann,
} from "../src/core/riemann";
import { reference } from "../src/reference";

const sine = reference("sine-arch")!; // integral of sin(x) over [0, pi] = 2

describe("Riemann sums", () => {
  it("integrates a constant exactly with any rule", () => {
    const one = () => 1;
    const iv = { a: 2, b: 7 }; // exact area = 5
    for (const rule of [leftRiemann, rightRiemann, midpointRiemann]) {
      expect(rule(one, iv, 10).value).toBeCloseTo(5, 10);
    }
  });

  it("midpoint integrates a linear function exactly", () => {
    const line = (x: number) => 2 * x + 1;
    const iv = { a: 0, b: 3 }; // exact = x^2 + x = 12
    expect(midpointRiemann(line, iv, 4).value).toBeCloseTo(12, 10);
  });

  it("reports panels and evaluation counts", () => {
    const r = leftRiemann(sine.f, sine.interval, 50);
    expect(r.panels).toBe(50);
    expect(r.evaluations).toBe(50);
  });

  it("converges to the exact integral as panels grow", () => {
    const coarse = midpointRiemann(sine.f, sine.interval, 10);
    const fine = midpointRiemann(sine.f, sine.interval, 2000);
    expect(Math.abs(fine.value - sine.exact)).toBeLessThan(
      Math.abs(coarse.value - sine.exact),
    );
    expect(fine.value).toBeCloseTo(sine.exact, 4);
  });

  it("brackets the integral: left under, right over for an increasing function", () => {
    const inc = (x: number) => x * x; // increasing on [0, 1], exact = 1/3
    const iv = { a: 0, b: 1 };
    const left = leftRiemann(inc, iv, 100).value;
    const right = rightRiemann(inc, iv, 100).value;
    expect(left).toBeLessThan(1 / 3);
    expect(right).toBeGreaterThan(1 / 3);
  });

  it("midpoint is more accurate than the endpoint rules on a smooth integrand", () => {
    const n = 20;
    const err = (v: number) => Math.abs(v - sine.exact);
    const mid = err(midpointRiemann(sine.f, sine.interval, n).value);
    const left = err(leftRiemann(sine.f, sine.interval, n).value);
    const right = err(rightRiemann(sine.f, sine.interval, n).value);
    expect(mid).toBeLessThan(left);
    expect(mid).toBeLessThan(right);
  });

  it("rejects a non-positive or non-integer panel count", () => {
    expect(() => leftRiemann(sine.f, sine.interval, 0)).toThrow();
    expect(() => rightRiemann(sine.f, sine.interval, -3)).toThrow();
    expect(() => midpointRiemann(sine.f, sine.interval, 2.5)).toThrow();
  });
});
