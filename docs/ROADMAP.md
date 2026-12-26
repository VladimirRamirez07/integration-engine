# Roadmap

Built in small, verifiable phases. Each phase ends with passing tests and a
commit; feature phases are developed on their own branch and merged through a
pull request. The engine core has no browser dependency and is fully unit-tested
against reference integrals with known closed-form values.

- [x] Phase 0 - Foundation: TypeScript, Vite, Vitest, CI, a seedable RNG, the core
      types and a set of reference integrands with exact values.
- [ ] Phase 1 - Riemann sums: left, right and midpoint rules, composite over n
      panels.
- [ ] Phase 2 - Newton-Cotes: composite trapezoid and Simpson's rule.
- [ ] Phase 3 - Gauss-Legendre quadrature from scratch (nodes and weights via
      Newton's method on the Legendre polynomials).
- [ ] Phase 4 - Convergence study: measure the observed order of accuracy and the
      error-vs-panels curve for each rule.
- [ ] Phase 5 - Hard integrands: adaptive quadrature and a change of variables for
      endpoint singularities and oscillatory functions.
- [ ] Phase 6 - Monte Carlo integration: 1D and multi-dimensional, with variance
      and confidence intervals, driven by the seedable RNG.
- [ ] Phase 7 - Interactive view: define f(x), pick a method, see the area under
      the curve, the error-vs-panels chart and a method comparison.
- [ ] Phase 8 - Solids of revolution: volume by disks and shells, with a visual
      preview (optional module).
- [ ] Phase 9 - Polish: README gallery, GIFs and documentation.
