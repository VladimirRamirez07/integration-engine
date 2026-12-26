import { describe, expect, it } from "vitest";
import { diskVolume, shellVolume, washerVolume } from "../src/core/revolution";

describe("diskVolume (rotation about the x-axis)", () => {
  it("gives a cone from y = x", () => {
    // V = pi * integral_0^1 x^2 dx = pi/3.
    expect(diskVolume((x) => x, { a: 0, b: 1 }).volume).toBeCloseTo(Math.PI / 3, 8);
  });

  it("gives a cylinder from a constant", () => {
    // radius 2, height 5 -> pi * 4 * 5 = 20 pi.
    expect(diskVolume(() => 2, { a: 0, b: 5 }).volume).toBeCloseTo(20 * Math.PI, 8);
  });

  it("gives a sphere from the semicircle", () => {
    // f = sqrt(1 - x^2) over [-1, 1] -> (4/3) pi. The disk integrand 1 - x^2 is a
    // smooth polynomial, so Simpson is essentially exact.
    const r = diskVolume((x) => Math.sqrt(1 - x * x), { a: -1, b: 1 });
    expect(r.volume).toBeCloseTo((4 / 3) * Math.PI, 8);
  });
});

describe("shellVolume (rotation about the y-axis)", () => {
  it("matches the analytic shell integral for a constant height", () => {
    // 2 pi * integral_1^2 x * 1 dx = 2 pi * (3/2) = 3 pi.
    expect(shellVolume(() => 1, { a: 1, b: 2 }).volume).toBeCloseTo(3 * Math.PI, 8);
  });

  it("gives the paraboloid shell volume", () => {
    // f = x over [0, 1]: 2 pi * integral x^2 dx = 2 pi / 3.
    expect(shellVolume((x) => x, { a: 0, b: 1 }).volume).toBeCloseTo((2 * Math.PI) / 3, 8);
  });
});

describe("washerVolume", () => {
  it("subtracts the inner solid", () => {
    // outer = 2, inner = 1 over [0, 3]: pi (4 - 1) * 3 = 9 pi.
    const r = washerVolume(() => 2, () => 1, { a: 0, b: 3 });
    expect(r.volume).toBeCloseTo(9 * Math.PI, 8);
  });
});
