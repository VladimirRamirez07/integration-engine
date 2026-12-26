import { describe, expect, it } from "vitest";
import { compile } from "../src/math/expression";

describe("expression compiler", () => {
  it("evaluates arithmetic with correct precedence", () => {
    expect(compile("2 + 3 * 4")(0)).toBe(14);
    expect(compile("(2 + 3) * 4")(0)).toBe(20);
    expect(compile("2 - 3 - 4")(0)).toBe(-5); // left associative
  });

  it("handles the variable x", () => {
    const f = compile("x*x + 2*x + 1");
    expect(f(3)).toBe(16);
    expect(f(-1)).toBe(0);
  });

  it("is right-associative for exponentiation", () => {
    expect(compile("2^3^2")(0)).toBe(512); // 2^(3^2), not (2^3)^2 = 64
    expect(compile("x^2")(5)).toBe(25);
  });

  it("applies unary minus, including on powers", () => {
    expect(compile("-3")(0)).toBe(-3);
    expect(compile("-x^2")(3)).toBe(-9); // -(x^2)
    expect(compile("2^-1")(0)).toBe(0.5);
  });

  it("knows functions and constants", () => {
    expect(compile("sin(pi/2)")(0)).toBeCloseTo(1, 12);
    expect(compile("exp(0)")(0)).toBe(1);
    expect(compile("sqrt(x)")(9)).toBe(3);
    expect(compile("ln(e)")(0)).toBeCloseTo(1, 12);
    expect(compile("abs(x)")(-4)).toBe(4);
  });

  it("parses scientific notation and nested calls", () => {
    expect(compile("1e-3")(0)).toBeCloseTo(0.001, 12);
    expect(compile("cos(2*x) + sin(x)^2")(1)).toBeCloseTo(
      Math.cos(2) + Math.sin(1) ** 2,
      12,
    );
  });

  it("throws on invalid input", () => {
    expect(() => compile("2 +")(0)).toThrow();
    expect(() => compile("foo(x)")).toThrow();
    expect(() => compile("2 ) 3")).toThrow();
    expect(() => compile("@")).toThrow();
  });
});
