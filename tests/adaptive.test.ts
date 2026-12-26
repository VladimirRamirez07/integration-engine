import { describe, expect, it } from "vitest";
import { adaptiveSimpson, tanhSinh } from "../src/core/adaptive";
import { simpson } from "../src/core/newton-cotes";
import { reference } from "../src/reference";

const sine = reference("sine-arch")!;
const runge = reference("runge")!;
const osc = reference("oscillatory")!;
const singular = reference("sqrt-singularity")!; // 1/sqrt(x) over (0,1], exact = 2

describe("adaptiveSimpson", () => {
  it("reaches the requested tolerance on a smooth integrand", () => {
    const r = adaptiveSimpson(sine.f, sine.interval, 1e-10);
    expect(Math.abs(r.value - sine.exact)).toBeLessThan(1e-9);
    expect(r.evaluations).toBeGreaterThan(3);
  });

  it("handles the Runge and oscillatory integrands accurately", () => {
    expect(adaptiveSimpson(runge.f, runge.interval, 1e-10).value).toBeCloseTo(runge.exact, 8);
    expect(adaptiveSimpson(osc.f, osc.interval, 1e-10).value).toBeCloseTo(osc.exact, 8);
  });

  it("gets more accurate as the tolerance tightens", () => {
    const loose = Math.abs(adaptiveSimpson(runge.f, runge.interval, 1e-3).value - runge.exact);
    const tight = Math.abs(adaptiveSimpson(runge.f, runge.interval, 1e-10).value - runge.exact);
    expect(tight).toBeLessThan(loose);
  });

  it("spends more evaluations on a peakier integrand", () => {
    const peaky = adaptiveSimpson(runge.f, runge.interval, 1e-8).evaluations;
    const smooth = adaptiveSimpson(sine.f, sine.interval, 1e-8).evaluations;
    expect(peaky).toBeGreaterThan(smooth);
  });
});

describe("tanh-sinh quadrature", () => {
  it("integrates an endpoint singularity that defeats Simpson", () => {
    // Simpson samples the endpoint, where 1/sqrt(x) is infinite -> non-finite.
    const bad = simpson(singular.f, singular.interval, 100).value;
    expect(Number.isFinite(bad)).toBe(false);

    const good = tanhSinh(singular.f, singular.interval);
    expect(good.value).toBeCloseTo(singular.exact, 6);
  });

  it("also integrates smooth functions accurately", () => {
    expect(tanhSinh(sine.f, sine.interval).value).toBeCloseTo(sine.exact, 8);
    expect(tanhSinh(runge.f, runge.interval).value).toBeCloseTo(runge.exact, 8);
  });
});
