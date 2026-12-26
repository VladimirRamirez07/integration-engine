/**
 * Solids of revolution: spinning the region under y = f(x) around an axis and
 * measuring the volume with the integration engine.
 *
 * Rotating about the x-axis, a thin slice at x is a disk of radius f(x), so the
 * volume is the integral of pi * f(x)^2. Rotating about the y-axis instead, a thin
 * slice is a cylindrical shell of radius x and height f(x), giving the integral of
 * 2 * pi * x * f(x). Both reduce to an ordinary definite integral, which Simpson's
 * rule handles; the two methods are just two ways of slicing the same idea.
 */
import { simpson } from "./newton-cotes";
import { Integrand, Interval } from "./types";

const even = (n: number) => (n % 2 === 0 ? n : n + 1);

export interface RevolutionResult {
  volume: number;
  evaluations: number;
}

/** Volume of the solid formed by rotating y = f(x) about the x-axis (disks). */
export function diskVolume(
  f: Integrand,
  interval: Interval,
  panels = 200,
): RevolutionResult {
  const q = simpson((x) => f(x) ** 2, interval, even(panels));
  return { volume: Math.PI * q.value, evaluations: q.evaluations };
}

/** Volume of the solid formed by rotating y = f(x) about the y-axis (shells). */
export function shellVolume(
  f: Integrand,
  interval: Interval,
  panels = 200,
): RevolutionResult {
  const q = simpson((x) => x * f(x), interval, even(panels));
  return { volume: 2 * Math.PI * q.value, evaluations: q.evaluations };
}

/**
 * Volume of the solid between two curves rotated about the x-axis (washers):
 * the integral of pi * (outer^2 - inner^2). `outer` must dominate `inner`.
 */
export function washerVolume(
  outer: Integrand,
  inner: Integrand,
  interval: Interval,
  panels = 200,
): RevolutionResult {
  const q = simpson((x) => outer(x) ** 2 - inner(x) ** 2, interval, even(panels));
  return { volume: Math.PI * q.value, evaluations: q.evaluations };
}
