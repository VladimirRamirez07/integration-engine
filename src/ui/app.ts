/**
 * Interactive view for the integration engine. The user types f(x), picks an
 * interval and a method, and sees the area under the curve with the method's
 * geometry drawn on top, the estimate against a high-accuracy reference, and a
 * log-log convergence chart comparing the composite rules.
 */
import { compile, CompiledFunction } from "../math/expression";
import { Random } from "../math/random";
import { Integrand, Interval, QuadratureResult } from "../core/types";
import { leftRiemann, midpointRiemann, rightRiemann } from "../core/riemann";
import { simpson, trapezoid } from "../core/newton-cotes";
import { gaussLegendre } from "../core/gauss";
import { adaptiveSimpson, tanhSinh } from "../core/adaptive";
import { monteCarlo1D } from "../core/monte-carlo";
import { convergenceStudy, doublingSequence, PanelRule } from "../core/convergence";
import { diskVolume, shellVolume } from "../core/revolution";
import { REFERENCES } from "../reference";

type Family = "rectangles" | "trapezoid" | "nodes" | "scatter" | "curve";

interface Method {
  id: string;
  label: string;
  family: Family;
  /** Parameter slider descriptor. */
  param: { label: string; min: number; max: number; step: number; value: number; fmt: (v: number) => string };
  run: (f: Integrand, iv: Interval, p: number) => QuadratureResult & { ciLow?: number; ciHigh?: number };
}

const even = (n: number) => (n % 2 === 0 ? n : n + 1);

const METHODS: Method[] = [
  { id: "left", label: "Left Riemann", family: "rectangles",
    param: panels(), run: (f, iv, p) => leftRiemann(f, iv, p) },
  { id: "right", label: "Right Riemann", family: "rectangles",
    param: panels(), run: (f, iv, p) => rightRiemann(f, iv, p) },
  { id: "midpoint", label: "Midpoint", family: "rectangles",
    param: panels(), run: (f, iv, p) => midpointRiemann(f, iv, p) },
  { id: "trapezoid", label: "Trapezoid", family: "trapezoid",
    param: panels(), run: (f, iv, p) => trapezoid(f, iv, p) },
  { id: "simpson", label: "Simpson 1/3", family: "nodes",
    param: panels(), run: (f, iv, p) => simpson(f, iv, even(p)) },
  { id: "gauss", label: "Gauss-Legendre", family: "nodes",
    param: { label: "Points", min: 2, max: 20, step: 1, value: 6, fmt: (v) => String(v) },
    run: (f, iv, p) => gaussLegendre(f, iv, p) },
  { id: "adaptive", label: "Adaptive Simpson", family: "curve",
    param: { label: "Tolerance 10^", min: -12, max: -2, step: 1, value: -8, fmt: (v) => `1e${v}` },
    run: (f, iv, p) => ({ ...adaptiveSimpson(f, iv, 10 ** p), panels: 0 }) },
  { id: "tanh-sinh", label: "Tanh-sinh", family: "curve",
    param: { label: "Points/side", min: 20, max: 200, step: 10, value: 100, fmt: (v) => String(v) },
    run: (f, iv, p) => ({ ...tanhSinh(f, iv, p), panels: 0 }) },
  { id: "monte-carlo", label: "Monte Carlo", family: "scatter",
    param: { label: "Samples", min: 100, max: 50000, step: 100, value: 5000, fmt: (v) => String(v) },
    run: (f, iv, p) => {
      const r = monteCarlo1D(f, iv, p, new Random(12345));
      return { value: r.value, panels: 0, evaluations: r.samples, ciLow: r.ciLow, ciHigh: r.ciHigh };
    } },
];

function panels() {
  return { label: "Panels", min: 2, max: 200, step: 2, value: 20, fmt: (v: number) => String(v) };
}

const INDIGO = "#7c93ff";
const TEAL = "#34d3b4";
const AMBER = "#f2b45b";
const RED = "#ff6b6b";

export function mountApp(root: HTMLElement): void {
  root.innerHTML = SHELL;

  const fInput = root.querySelector<HTMLInputElement>("#fx")!;
  const presetSel = root.querySelector<HTMLSelectElement>("#preset")!;
  const aInput = root.querySelector<HTMLInputElement>("#a")!;
  const bInput = root.querySelector<HTMLInputElement>("#b")!;
  const methodSel = root.querySelector<HTMLSelectElement>("#method")!;
  const paramInput = root.querySelector<HTMLInputElement>("#param")!;
  const paramLabel = root.querySelector<HTMLSpanElement>("#param-label")!;
  const paramValue = root.querySelector<HTMLSpanElement>("#param-value")!;
  const errMsg = root.querySelector<HTMLDivElement>("#err")!;

  const curveCanvas = root.querySelector<HTMLCanvasElement>("#curve")!;
  const convCanvas = root.querySelector<HTMLCanvasElement>("#conv")!;
  const solidCanvas = root.querySelector<HTMLCanvasElement>("#solid")!;
  const metrics = root.querySelector<HTMLDivElement>("#metrics")!;
  const solidMetrics = root.querySelector<HTMLDivElement>("#solid-metrics")!;

  for (const m of METHODS) {
    const o = document.createElement("option");
    o.value = m.id;
    o.textContent = m.label;
    methodSel.appendChild(o);
  }
  methodSel.value = "simpson";

  for (const r of REFERENCES) {
    const o = document.createElement("option");
    o.value = r.id;
    o.textContent = r.label;
    presetSel.appendChild(o);
  }

  const cctx = setupCanvas(curveCanvas, 800, 360);
  const vctx = setupCanvas(convCanvas, 800, 300);
  const sctx = setupCanvas(solidCanvas, 800, 300);

  function currentMethod(): Method {
    return METHODS.find((m) => m.id === methodSel.value)!;
  }

  function syncParam(): void {
    const p = currentMethod().param;
    paramInput.min = String(p.min);
    paramInput.max = String(p.max);
    paramInput.step = String(p.step);
    paramLabel.textContent = p.label;
    paramInput.value = String(p.value);
    paramValue.textContent = p.fmt(p.value);
  }

  function render(): void {
    errMsg.textContent = "";
    fInput.classList.remove("error");

    let f: CompiledFunction;
    try {
      f = compile(fInput.value || "0");
    } catch (e) {
      fInput.classList.add("error");
      errMsg.textContent = `f(x): ${(e as Error).message}`;
      return;
    }

    const a = Number(aInput.value);
    const b = Number(bInput.value);
    if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) {
      errMsg.textContent = "Interval must satisfy a < b with finite bounds.";
      return;
    }
    const iv: Interval = { a, b };

    const method = currentMethod();
    const p = Number(paramInput.value);
    paramValue.textContent = method.param.fmt(p);

    let result: QuadratureResult & { ciLow?: number; ciHigh?: number };
    try {
      result = method.run(f, iv, p);
    } catch (e) {
      errMsg.textContent = (e as Error).message;
      return;
    }

    // High-accuracy reference ("truth") via tanh-sinh.
    const truth = tanhSinh(f, iv, 200).value;
    const error = Math.abs(result.value - truth);

    drawCurve(cctx, f, iv, method, p);
    drawConvergence(vctx, f, iv, truth);
    drawSolid(sctx, f, iv);

    const disk = diskVolume(f, iv);
    const shell = shellVolume(f, iv);
    solidMetrics.innerHTML = `
      ${metric("Disk volume (about x)", fmtNum(disk.volume), "accent")}
      ${metric("Shell volume (about y)", fmtNum(shell.volume), "teal")}
    `;

    metrics.innerHTML = `
      ${metric("Estimate", fmtNum(result.value), "accent")}
      ${metric("Reference", fmtNum(truth))}
      ${metric("Abs. error", result.ciLow !== undefined ? fmtNum(error) + " (MC)" : fmtErr(error))}
      ${metric("Evaluations", String(result.evaluations), "teal")}
      ${result.ciLow !== undefined ? metric("95% CI", `[${fmtNum(result.ciLow)}, ${fmtNum(result.ciHigh!)}]`) : ""}
    `;
  }

  fInput.addEventListener("input", render);
  aInput.addEventListener("input", render);
  bInput.addEventListener("input", render);
  methodSel.addEventListener("change", () => { syncParam(); render(); });
  paramInput.addEventListener("input", render);
  presetSel.addEventListener("change", () => {
    const ref = REFERENCES.find((r) => r.id === presetSel.value);
    if (!ref) return;
    fInput.value = ref.formula.split(" over ")[0];
    aInput.value = String(round(ref.interval.a));
    bInput.value = String(round(ref.interval.b));
    render();
  });

  syncParam();
  render();
}

function round(x: number): number {
  return Math.round(x * 1000) / 1000;
}

function metric(name: string, num: string, cls = ""): string {
  return `<div class="metric"><div class="name">${name}</div><div class="num ${cls}">${num}</div></div>`;
}

function fmtNum(x: number): string {
  if (!Number.isFinite(x)) return String(x);
  return Math.abs(x) >= 1e-4 && Math.abs(x) < 1e6 ? x.toFixed(6) : x.toExponential(4);
}

function fmtErr(x: number): string {
  return x === 0 ? "0" : x.toExponential(2);
}

function setupCanvas(canvas: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.aspectRatio = `${w} / ${h}`;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);
  (ctx as unknown as { _w: number; _h: number })._w = w;
  (ctx as unknown as { _w: number; _h: number })._h = h;
  return ctx;
}

function dims(ctx: CanvasRenderingContext2D): { w: number; h: number } {
  const c = ctx as unknown as { _w: number; _h: number };
  return { w: c._w, h: c._h };
}

function drawCurve(
  ctx: CanvasRenderingContext2D,
  f: Integrand,
  iv: Interval,
  method: Method,
  p: number,
): void {
  const { w, h } = dims(ctx);
  const padL = 44;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  ctx.clearRect(0, 0, w, h);

  // Sample the curve, clipping extreme values (singular integrands).
  const cols = 480;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= cols; i += 1) {
    const x = iv.a + ((iv.b - iv.a) * i) / cols;
    const y = f(x);
    xs.push(x);
    ys.push(y);
  }
  const finite = ys.filter((y) => Number.isFinite(y));
  let yMin = Math.min(0, ...finite);
  let yMax = Math.max(0, ...finite);
  // Clip to a robust range so a singularity does not flatten everything.
  const sorted = [...finite].sort((a, b) => a - b);
  if (sorted.length > 10) {
    const lo = sorted[Math.floor(sorted.length * 0.02)];
    const hi = sorted[Math.floor(sorted.length * 0.98)];
    yMin = Math.min(0, lo);
    yMax = Math.max(0, hi);
  }
  if (yMax === yMin) yMax = yMin + 1;
  const pad = (yMax - yMin) * 0.08;
  yMin -= pad;
  yMax += pad;

  const px = (x: number) => padL + ((x - iv.a) / (iv.b - iv.a)) * plotW;
  const py = (y: number) => padT + (1 - (y - yMin) / (yMax - yMin)) * plotH;

  // Axes.
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  const y0 = py(0);
  ctx.beginPath();
  ctx.moveTo(padL, y0);
  ctx.lineTo(padL + plotW, y0);
  ctx.stroke();

  // Shaded area under the curve.
  ctx.beginPath();
  ctx.moveTo(px(iv.a), y0);
  for (let i = 0; i <= cols; i += 1) {
    const y = Number.isFinite(ys[i]) ? Math.max(yMin, Math.min(ys[i], yMax)) : 0;
    ctx.lineTo(px(xs[i]), py(y));
  }
  ctx.lineTo(px(iv.b), y0);
  ctx.closePath();
  ctx.fillStyle = "rgba(124,147,255,0.12)";
  ctx.fill();

  // Method geometry overlay.
  drawGeometry(ctx, f, iv, method, p, px, py, y0, yMin, yMax);

  // The curve itself.
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= cols; i += 1) {
    if (!Number.isFinite(ys[i])) { started = false; continue; }
    const x = px(xs[i]);
    const y = py(Math.max(yMin, Math.min(ys[i], yMax)));
    if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = INDIGO;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // y labels.
  ctx.fillStyle = "rgba(154,163,184,0.8)";
  ctx.font = "10px ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText(yMax.toFixed(2), padL - 6, py(yMax));
  ctx.fillText(yMin.toFixed(2), padL - 6, py(yMin));
}

function drawGeometry(
  ctx: CanvasRenderingContext2D,
  f: Integrand,
  iv: Interval,
  method: Method,
  p: number,
  px: (x: number) => number,
  py: (y: number) => number,
  y0: number,
  yMin: number,
  yMax: number,
): void {
  const clamp = (y: number) => py(Math.max(yMin, Math.min(y, yMax)));
  if (method.family === "rectangles") {
    const n = Math.min(even2(p), 48);
    const hh = (iv.b - iv.a) / n;
    ctx.strokeStyle = "rgba(52,211,180,0.7)";
    ctx.fillStyle = "rgba(52,211,180,0.10)";
    ctx.lineWidth = 1;
    for (let i = 0; i < n; i += 1) {
      const xl = iv.a + i * hh;
      const sample =
        method.id === "left" ? xl : method.id === "right" ? xl + hh : xl + hh / 2;
      const yv = f(sample);
      if (!Number.isFinite(yv)) continue;
      const top = clamp(yv);
      ctx.beginPath();
      ctx.rect(px(xl), Math.min(top, y0), px(xl + hh) - px(xl), Math.abs(top - y0));
      ctx.fill();
      ctx.stroke();
    }
  } else if (method.family === "trapezoid") {
    const n = Math.min(p, 48);
    const hh = (iv.b - iv.a) / n;
    ctx.strokeStyle = "rgba(52,211,180,0.8)";
    ctx.lineWidth = 1;
    for (let i = 0; i < n; i += 1) {
      const x1 = iv.a + i * hh;
      const x2 = x1 + hh;
      const y1 = f(x1);
      const y2 = f(x2);
      if (!Number.isFinite(y1) || !Number.isFinite(y2)) continue;
      ctx.beginPath();
      ctx.moveTo(px(x1), y0);
      ctx.lineTo(px(x1), clamp(y1));
      ctx.lineTo(px(x2), clamp(y2));
      ctx.lineTo(px(x2), y0);
      ctx.stroke();
    }
  } else if (method.family === "nodes") {
    const n = method.id === "gauss" ? p : Math.min(even2(p), 60);
    ctx.strokeStyle = "rgba(242,180,91,0.6)";
    ctx.lineWidth = 1;
    // For Simpson show panel dividers; for Gauss approximate node positions.
    const count = method.id === "gauss" ? n : n + 1;
    for (let i = 0; i < count; i += 1) {
      const x = iv.a + ((iv.b - iv.a) * i) / (count - 1);
      ctx.beginPath();
      ctx.moveTo(px(x), py(yMax));
      ctx.lineTo(px(x), py(yMin));
      ctx.stroke();
    }
  } else if (method.family === "scatter") {
    const n = Math.min(p, 600);
    const rng = new Random(12345);
    ctx.fillStyle = "rgba(242,180,91,0.7)";
    for (let i = 0; i < n; i += 1) {
      const x = iv.a + (iv.b - iv.a) * rng.next();
      const yv = f(x);
      if (!Number.isFinite(yv)) continue;
      ctx.beginPath();
      ctx.arc(px(x), clamp(yv), 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function even2(n: number): number {
  return Math.max(1, Math.round(n));
}

function drawConvergence(
  ctx: CanvasRenderingContext2D,
  f: Integrand,
  iv: Interval,
  truth: number,
): void {
  const { w, h } = dims(ctx);
  const padL = 48;
  const padR = 14;
  const padT = 16;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  ctx.clearRect(0, 0, w, h);

  const seq = doublingSequence(2, 7); // 2..128
  const series: Array<{ label: string; rule: PanelRule; color: string }> = [
    { label: "midpoint", rule: midpointRiemann, color: TEAL },
    { label: "trapezoid", rule: trapezoid, color: AMBER },
    { label: "simpson", rule: (fn, i, n) => simpson(fn, i, even(n)), color: INDIGO },
    { label: "gauss", rule: (fn, i, n) => gaussLegendre(fn, i, n), color: RED },
  ];

  // Collect points as (log10 panels, log10 error), clamped away from zero.
  const floor = 1e-16;
  const allErr: number[] = [];
  const data = series.map((s) => {
    // Use the requested count for the x-axis: single-interval rules like Gauss
    // report panels=1, so reading it back would stack every point at x=1.
    const pts = convergenceStudy(s.rule, f, iv, truth, seq).map((pt, i) => {
      const e = Math.max(pt.error, floor);
      allErr.push(e);
      return { x: Math.log10(seq[i]), y: Math.log10(e) };
    });
    return { ...s, pts };
  });

  const xMin = Math.log10(seq[0]);
  const xMax = Math.log10(seq[seq.length - 1]);
  const yHi = Math.log10(Math.max(...allErr));
  const yLo = Math.log10(Math.max(Math.min(...allErr), floor));
  const yTop = Math.ceil(yHi);
  // One decade of margin below the smallest error so a rule that reaches the
  // round-off floor (Gauss on a smooth integrand) stays off the bottom edge.
  const yBot = Math.floor(yLo) - 1;

  const px = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
  const py = (y: number) => padT + (1 - (y - yBot) / (yTop - yBot)) * plotH;

  // Gridlines + y labels (powers of ten).
  ctx.font = "10px ui-monospace, monospace";
  ctx.textBaseline = "middle";
  for (let e = yBot; e <= yTop; e += 1) {
    const y = py(e);
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    ctx.fillStyle = "rgba(154,163,184,0.7)";
    ctx.textAlign = "right";
    ctx.fillText(`1e${e}`, padL - 6, y);
  }
  // x labels (panel counts).
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (const n of seq) {
    ctx.fillStyle = "rgba(154,163,184,0.7)";
    ctx.fillText(String(n), px(Math.log10(n)), padT + plotH + 8);
  }
  ctx.fillStyle = "rgba(100,110,134,0.9)";
  ctx.fillText("panels / points  (absolute error, log scale)", padL + plotW / 2, padT + plotH + 20);

  for (const s of data) {
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    s.pts.forEach((pt, i) => {
      const X = px(pt.x);
      const Y = py(pt.y);
      if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
    });
    ctx.stroke();
    ctx.fillStyle = s.color;
    for (const pt of s.pts) {
      ctx.beginPath();
      ctx.arc(px(pt.x), py(pt.y), 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSolid(ctx: CanvasRenderingContext2D, f: Integrand, iv: Interval): void {
  const { w, h } = dims(ctx);
  const padL = 24;
  const padR = 24;
  const padT = 16;
  const padB = 16;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const cy = padT + plotH / 2;

  ctx.clearRect(0, 0, w, h);

  const N = 160;
  const radii: number[] = [];
  for (let i = 0; i < N; i += 1) {
    const x = iv.a + ((iv.b - iv.a) * i) / (N - 1);
    const r = Math.abs(f(x));
    radii.push(Number.isFinite(r) ? r : 0);
  }
  const sorted = [...radii].filter((r) => Number.isFinite(r)).sort((a, b) => a - b);
  const rMax = sorted.length ? sorted[Math.floor(sorted.length * 0.98)] || sorted[sorted.length - 1] : 1;
  if (rMax <= 0) return;
  const sy = (plotH / 2 - 14) / rMax;
  const clamp = (r: number) => Math.min(r, rMax * 1.08) * sy;
  const X = (i: number) => padL + (plotW * i) / (N - 1);

  // Silhouette fill (top envelope then bottom envelope reversed).
  const grad = ctx.createLinearGradient(0, cy - plotH / 2, 0, cy + plotH / 2);
  grad.addColorStop(0, "rgba(52,211,180,0.30)");
  grad.addColorStop(0.5, "rgba(124,147,255,0.22)");
  grad.addColorStop(1, "rgba(52,211,180,0.30)");
  ctx.beginPath();
  for (let i = 0; i < N; i += 1) ctx.lineTo(X(i), cy - clamp(radii[i]));
  for (let i = N - 1; i >= 0; i -= 1) ctx.lineTo(X(i), cy + clamp(radii[i]));
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Cross-section rings (circles seen in perspective as narrow ellipses).
  ctx.strokeStyle = "rgba(52,211,180,0.4)";
  ctx.lineWidth = 1;
  const rings = 15;
  for (let k = 1; k < rings; k += 1) {
    const i = Math.round(((N - 1) * k) / rings);
    const ry = clamp(radii[i]);
    if (ry <= 0) continue;
    ctx.beginPath();
    ctx.ellipse(X(i), cy, Math.max(1, ry * 0.24), ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // End caps.
  ctx.strokeStyle = "rgba(124,147,255,0.9)";
  ctx.lineWidth = 1.6;
  for (const i of [0, N - 1]) {
    const ry = clamp(radii[i]);
    if (ry <= 0.5) continue;
    ctx.beginPath();
    ctx.ellipse(X(i), cy, Math.max(1, ry * 0.24), ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Top and bottom envelopes.
  ctx.strokeStyle = INDIGO;
  ctx.lineWidth = 1.8;
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i < N; i += 1) {
      const y = cy + sign * clamp(radii[i]);
      if (i === 0) ctx.moveTo(X(i), y); else ctx.lineTo(X(i), y);
    }
    ctx.stroke();
  }

  // Axis of revolution.
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, cy);
  ctx.lineTo(padL + plotW, cy);
  ctx.stroke();
  ctx.setLineDash([]);
}

const SHELL = `
  <header class="masthead">
    <div><h1>Integration Engine <span>&mdash; numerical quadrature</span></h1></div>
    <p>Type a function, choose a method, and watch the area, the error against a high-accuracy reference, and how the rules converge.</p>
  </header>
  <div class="layout">
    <section class="stage">
      <div class="card">
        <h2>Area under the curve</h2>
        <div class="canvas-frame"><canvas id="curve"></canvas></div>
        <div class="metrics" id="metrics"></div>
      </div>
      <div class="card">
        <h2>Convergence (error vs panels)</h2>
        <div class="canvas-frame"><canvas id="conv"></canvas></div>
        <div class="legend">
          <span class="key"><span class="chip" style="background:#34d3b4"></span>midpoint</span>
          <span class="key"><span class="chip" style="background:#f2b45b"></span>trapezoid</span>
          <span class="key"><span class="chip" style="background:#7c93ff"></span>Simpson</span>
          <span class="key"><span class="chip" style="background:#ff6b6b"></span>Gauss-Legendre</span>
        </div>
      </div>
      <div class="card">
        <h2>Solid of revolution</h2>
        <div class="canvas-frame"><canvas id="solid"></canvas></div>
        <div class="metrics" id="solid-metrics"></div>
        <div class="legend"><span>The shaded region rotated about the x-axis (disks); the y-axis volume (shells) is listed too.</span></div>
      </div>
    </section>
    <aside class="panel">
      <div class="card">
        <h2>Integrand</h2>
        <div class="control">
          <label>f(x)</label>
          <input type="text" id="fx" value="sin(x)" spellcheck="false" />
          <div class="err-msg" id="err"></div>
        </div>
        <div class="control">
          <label>Preset</label>
          <select id="preset"><option value="">Custom</option></select>
        </div>
        <div class="control">
          <label>Interval</label>
          <div class="ab">
            <div><input type="text" id="a" value="0" /></div>
            <div><input type="text" id="b" value="3.14159265" /></div>
          </div>
        </div>
      </div>
      <div class="card">
        <h2>Method</h2>
        <div class="control">
          <label>Rule</label>
          <select id="method"></select>
        </div>
        <div class="control">
          <label><span id="param-label">Panels</span> <span class="value" id="param-value"></span></label>
          <input type="range" id="param" />
        </div>
      </div>
    </aside>
  </div>
`;
