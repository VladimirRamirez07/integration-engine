# integration-engine

A numerical integration engine built from scratch in TypeScript: Riemann sums,
the trapezoid and Simpson rules, Gauss-Legendre quadrature, adaptive methods,
Monte Carlo integration and a convergence study, with an interactive view. No
numerical or plotting libraries.

Part of a set of applied calculus tools alongside a telemetry/throughput analyzer
and an audio DSP envelope analyzer.

## Status

Phase 0 (foundation) is in place: the TypeScript + Vite + Vitest toolchain, a
seedable RNG for reproducible Monte Carlo, the core types, and a set of reference
integrands with known closed-form values. See `docs/ROADMAP.md` for the plan.

## Getting started

Requires Node.js 20 or newer.

    npm install
    npm run dev        # start the demo at http://localhost:5173

Development tasks:

    npm test           # run the test suite
    npm run typecheck
    npm run build

## License

MIT. See `LICENSE`.
