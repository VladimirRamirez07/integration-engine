<h1 align="center">Integration Engine</h1>

<p align="center">
  A numerical integration engine built from scratch in TypeScript &mdash; quadrature rules, adaptive and stochastic methods, a convergence study and solids of revolution, with an interactive view.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white" alt="TypeScript strict" />
  <img src="https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white" alt="Vite 5" />
  <img src="https://img.shields.io/badge/tests-57%20passing-34d399?logo=vitest&logoColor=white" alt="57 tests passing" />
  <img src="https://img.shields.io/badge/runtime%20deps-0-2ea043" alt="Zero runtime dependencies" />
  <img src="https://img.shields.io/badge/license-MIT-7c93ff" alt="MIT license" />
</p>

<p align="center">
  <img src="docs/convergence.gif" alt="Convergence of the quadrature rules" width="88%" />
</p>

Every method here is written from first principles &mdash; no numerical, plotting or
expression-parsing libraries. The quadrature rules, the Gauss-Legendre nodes, the
Richardson-driven adaptive recursion, the Toeplitz-free Monte Carlo estimator, the
expression compiler and the charts are all hand-built and unit-tested against
integrals with known closed-form values.

Part of a set of applied calculus tools alongside a telemetry/throughput analyzer
and an audio DSP envelope analyzer.

---

## Gallery

### Refining the area

Composite rules approximate the area under a curve with panels; as the panel count
grows, the estimate converges to the true integral.

<p align="center"><img src="docs/midpoint-refine.gif" alt="Midpoint refinement" width="88%" /></p>

### Order of accuracy

On a log-log plot the slope is the order: midpoint and trapezoid fall like
`h^2`, Simpson like `h^4`, and Gauss-Legendre converges spectrally, reaching
machine precision within a handful of points.

<p align="center"><img src="docs/convergence.gif" alt="Convergence comparison" width="88%" /></p>

### Adaptive subdivision

Adaptive Simpson spends its panels where the function is hard, refining densely
around a sharp peak and staying coarse where the curve is flat.

<p align="center"><img src="docs/adaptive.gif" alt="Adaptive subdivision" width="88%" /></p>

### Monte Carlo

Throwing random darts into the bounding box estimates the area from the fraction
that land under the curve &mdash; error shrinking like `1/sqrt(n)` in any dimension.

<p align="center"><img src="docs/monte-carlo.gif" alt="Monte Carlo integration" width="88%" /></p>

### Endpoint singularities

Tanh-sinh quadrature clusters its nodes toward the endpoints, so an integrand that
blows up there (like `1/sqrt(x)`) still converges where the fixed rules cannot even
sample the endpoint.

<p align="center"><img src="docs/tanh-sinh.gif" alt="Tanh-sinh quadrature" width="88%" /></p>

### Solids of revolution

Rotating the region under `f(x)` about an axis builds a solid whose volume is itself
an integral, by disks (about the x-axis) or shells (about the y-axis).

<p align="center"><img src="docs/revolution.gif" alt="Solid of revolution" width="88%" /></p>

---

## Methods

| Method | Evaluations | Exact for / order | Notes |
| --- | --- | --- | --- |
| Left / right Riemann | `n` | order 1 | the baseline |
| Midpoint | `n` | order 2 | endpoint errors cancel |
| Trapezoid | `n+1` | linear, order 2 | straight-line panels |
| Simpson 1/3 | `n+1` | cubics, order 4 | parabola per panel pair |
| Gauss-Legendre | `n` | degree `2n-1` | optimal nodes and weights |
| Adaptive Simpson | data-driven | to a tolerance | refines where it is hard |
| Tanh-sinh | `~2m` | endpoint singularities | double-exponential nodes |
| Monte Carlo | `n` | any dimension | with a 95% confidence interval |

---

## Features

- Eight integration methods, each built from scratch and unit-tested against
  closed-form integrals.
- A convergence study that measures the observed order of accuracy of each rule.
- Volumes of solids of revolution by disks, shells and washers.
- An interactive view: type `f(x)`, pick a method, and see the area, the error
  against a high-accuracy reference, the convergence comparison and the 3D solid.
- A from-scratch `f(x)` expression compiler (no `eval`).
- A seedable RNG, so Monte Carlo runs are fully reproducible.

## How it works

- **Riemann and Newton-Cotes** (`core/riemann.ts`, `core/newton-cotes.ts`): fit
  rectangles, trapezoids or parabolas through equally spaced samples.
- **Gauss-Legendre** (`core/gauss.ts`): the nodes are the roots of the Legendre
  polynomial, found by Newton's method on the three-term recurrence; the weights
  come from its derivative. Exact to degree `2n-1` with `n` points.
- **Adaptive and tanh-sinh** (`core/adaptive.ts`): recursion driven by a
  Richardson error estimate, and a double-exponential change of variables for
  endpoint singularities.
- **Monte Carlo** (`core/monte-carlo.ts`): the integral as the domain measure times
  the sample mean, with a standard error and confidence interval.
- **Convergence** (`core/convergence.ts`) and **solids of revolution**
  (`core/revolution.ts`) build on the rules above.
- **Expression parser** (`math/expression.ts`): a recursive-descent compiler
  turning a typed `f(x)` into a numeric function.

## Project structure

    src/math/random.ts       seedable RNG
    src/math/expression.ts   f(x) expression compiler
    src/core/types.ts        Integrand, Interval, QuadratureResult
    src/core/riemann.ts      left, right, midpoint
    src/core/newton-cotes.ts trapezoid and Simpson
    src/core/gauss.ts        Gauss-Legendre
    src/core/adaptive.ts     adaptive Simpson and tanh-sinh
    src/core/monte-carlo.ts  Monte Carlo (1D and n-D)
    src/core/convergence.ts  order-of-accuracy study
    src/core/revolution.ts   disks, shells and washers
    src/reference.ts         reference integrands with exact values
    src/ui/                  interactive view

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # interactive view at http://localhost:5173
```

```bash
npm test           # run the test suite (the engine core is fully unit-tested)
npm run typecheck
npm run build
```

## Rendering the gallery

The gallery GIFs are generated by a Python script that reimplements the rules with
the same formulas and draws the views in the UI's visual language:

```bash
pip install cairocffi      # ffmpeg must be on the PATH
python3 scripts/render_gifs.py   # writes docs/*.gif
```

## Tech stack

TypeScript (strict), Vite, Vitest. No numerical, plotting or expression-parsing
dependencies: the quadrature, the parser and the charts are all written here.

## License

MIT &mdash; see [LICENSE](LICENSE).
