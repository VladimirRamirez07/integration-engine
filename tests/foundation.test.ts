import { describe, expect, it } from "vitest";
import { Random } from "../src/math/random";
import { REFERENCES, reference } from "../src/reference";

describe("Random", () => {
  it("is deterministic for a given seed", () => {
    const a = new Random(42);
    const b = new Random(42);
    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it("stays within [0, 1) and respects range()", () => {
    const r = new Random(7);
    for (let i = 0; i < 1000; i += 1) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      const s = r.range(-3, 5);
      expect(s).toBeGreaterThanOrEqual(-3);
      expect(s).toBeLessThan(5);
    }
  });
});

describe("reference integrands", () => {
  it("expose finite exact values and a valid interval", () => {
    for (const ref of REFERENCES) {
      expect(Number.isFinite(ref.exact)).toBe(true);
      expect(ref.interval.b).toBeGreaterThan(ref.interval.a);
      const mid = (ref.interval.a + ref.interval.b) / 2;
      expect(Number.isFinite(ref.f(mid))).toBe(true);
    }
  });

  it("looks up by id and has unique ids", () => {
    expect(reference("cubic")?.exact).toBe(0.25);
    expect(reference("missing")).toBeUndefined();
    const ids = new Set(REFERENCES.map((r) => r.id));
    expect(ids.size).toBe(REFERENCES.length);
  });
});
