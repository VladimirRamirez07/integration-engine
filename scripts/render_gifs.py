#!/usr/bin/env python3
"""
Render README gallery GIFs for integration-engine.

This reimplements the quadrature rules (midpoint, trapezoid, Simpson,
Gauss-Legendre) in Python with the same formulas as the TypeScript engine and
draws three views in the UI's visual language: a Riemann/midpoint refinement over
the area under a curve, the log-log convergence comparison, and a solid of
revolution. Frames are assembled into GIFs with ffmpeg.
"""
import math
import os
import shutil
import subprocess

import cairocffi as cairo


# --- Quadrature (mirrors src/core) ----------------------------------------
def midpoint(f, a, b, n):
    h = (b - a) / n
    return h * sum(f(a + (i + 0.5) * h) for i in range(n))


def trapezoid(f, a, b, n):
    h = (b - a) / n
    s = (f(a) + f(b)) / 2 + sum(f(a + i * h) for i in range(1, n))
    return s * h


def simpson(f, a, b, n):
    if n % 2:
        n += 1
    h = (b - a) / n
    s = f(a) + f(b)
    for i in range(1, n):
        s += (4 if i % 2 else 2) * f(a + i * h)
    return s * h / 3


def _legendre(n, x):
    p_prev, p = 1.0, x
    if n == 0:
        return 1.0, 0.0
    if n == 1:
        return x, 1.0
    for k in range(1, n):
        p_prev, p = p, ((2 * k + 1) * x * p - k * p_prev) / (k + 1)
    dp = n * (x * p - p_prev) / (x * x - 1)
    return p, dp


def _nodes_weights(n):
    nodes, weights = [], []
    for i in range(n):
        x = math.cos(math.pi * (i + 0.75) / (n + 0.5))
        for _ in range(100):
            p, dp = _legendre(n, x)
            dx = -p / dp
            x += dx
            if abs(dx) < 1e-15:
                break
        _, dp = _legendre(n, x)
        nodes.append(x)
        weights.append(2 / ((1 - x * x) * dp * dp))
    return nodes, weights


def gauss(f, a, b, n):
    nodes, weights = _nodes_weights(n)
    half, mid = (b - a) / 2, (a + b) / 2
    return half * sum(weights[i] * f(mid + half * nodes[i]) for i in range(n))


# --- Rendering -------------------------------------------------------------
BG = (10 / 255, 12 / 255, 18 / 255)
TEXT = (232 / 255, 235 / 255, 244 / 255)
MUTED = (154 / 255, 163 / 255, 184 / 255)
FAINT = (100 / 255, 110 / 255, 134 / 255)
INDIGO = (124 / 255, 147 / 255, 255 / 255)
TEAL = (52 / 255, 211 / 255, 180 / 255)
AMBER = (242 / 255, 180 / 255, 91 / 255)
RED = (255 / 255, 107 / 255, 107 / 255)

W = 820


def assemble(frames_dir, gif_path, fps):
    palette = os.path.join(frames_dir, "palette.png")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps),
                    "-i", os.path.join(frames_dir, "f%04d.png"),
                    "-vf", "palettegen=max_colors=128", palette], check=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps),
                    "-i", os.path.join(frames_dir, "f%04d.png"), "-i", palette,
                    "-lavfi", "paletteuse=dither=bayer:bayer_scale=3", gif_path],
                   check=True)
    shutil.rmtree(frames_dir)
    return os.path.getsize(gif_path) // 1024


def header(ctx, title, subtitle):
    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(19)
    ctx.set_source_rgb(*TEXT)
    ctx.move_to(24, 34)
    ctx.show_text(title)
    if subtitle:
        ctx.select_font_face("DejaVu Sans Mono", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
        ctx.set_font_size(12)
        ext = ctx.text_extents(subtitle)
        ctx.set_source_rgb(*MUTED)
        ctx.move_to(W - 24 - ext[2], 32)
        ctx.show_text(subtitle)


# --- 1. Midpoint refinement -----------------------------------------------
def render_refine(outdir):
    H = 360
    f = math.sin
    a, b = 0.0, math.pi
    exact = 2.0
    padL, padR, padT, padB = 44, 16, 56, 26
    plotW, plotH = W - padL - padR, H - padT - padB
    frames_dir = os.path.join(outdir, "_f_refine")
    os.makedirs(frames_dir, exist_ok=True)
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surface)

    ns = list(range(2, 41))
    fi = 0

    def frame(n):
        nonlocal fi
        ctx.set_source_rgb(*BG)
        ctx.rectangle(0, 0, W, H)
        ctx.fill()
        est = midpoint(f, a, b, n)
        header(ctx, "Midpoint rule", f"n={n:3d}   estimate={est:.6f}   error={abs(est - exact):.2e}")

        ymin, ymax = -0.08, 1.08
        px = lambda x: padL + (x - a) / (b - a) * plotW
        py = lambda y: padT + (1 - (y - ymin) / (ymax - ymin)) * plotH
        y0 = py(0)

        # rectangles
        h = (b - a) / n
        ctx.set_source_rgba(*TEAL, 0.12)
        for i in range(n):
            xl = a + i * h
            yv = f(xl + h / 2)
            ctx.rectangle(px(xl), py(yv), px(xl + h) - px(xl), y0 - py(yv))
        ctx.fill()
        ctx.set_source_rgba(*TEAL, 0.7)
        ctx.set_line_width(1)
        for i in range(n):
            xl = a + i * h
            yv = f(xl + h / 2)
            ctx.rectangle(px(xl), py(yv), px(xl + h) - px(xl), y0 - py(yv))
            ctx.stroke()

        # axis
        ctx.set_source_rgba(1, 1, 1, 0.1)
        ctx.move_to(padL, y0)
        ctx.line_to(padL + plotW, y0)
        ctx.stroke()

        # curve
        ctx.set_source_rgb(*INDIGO)
        ctx.set_line_width(1.9)
        ctx.new_path()
        cols = 300
        for i in range(cols + 1):
            x = a + (b - a) * i / cols
            (ctx.move_to if i == 0 else ctx.line_to)(px(x), py(f(x)))
        ctx.stroke()

        surface.write_to_png(os.path.join(frames_dir, f"f{fi:04d}.png"))
        fi += 1

    for n in ns:
        frame(n)
    for _ in range(20):
        frame(ns[-1])
    kb = assemble(frames_dir, os.path.join(outdir, "midpoint-refine.gif"), 12)
    print(f"  midpoint-refine.gif ({kb} KB)")


# --- 2. Convergence --------------------------------------------------------
def render_convergence(outdir):
    H = 340
    f = math.sin
    a, b = 0.0, math.pi
    truth = 2.0
    seq = [2, 4, 8, 16, 32, 64, 128]
    series = [
        ("midpoint", TEAL, lambda n: midpoint(f, a, b, n)),
        ("trapezoid", AMBER, lambda n: trapezoid(f, a, b, n)),
        ("Simpson", INDIGO, lambda n: simpson(f, a, b, n)),
        ("Gauss", RED, lambda n: gauss(f, a, b, n)),
    ]
    floor = 1e-16
    data = []
    all_err = []
    for label, color, rule in series:
        pts = []
        for n in seq:
            e = max(abs(rule(n) - truth), floor)
            all_err.append(e)
            pts.append((math.log10(n), math.log10(e)))
        data.append((label, color, pts))

    padL, padR, padT, padB = 52, 16, 52, 40
    plotW, plotH = W - padL - padR, H - padT - padB
    xmin, xmax = math.log10(seq[0]), math.log10(seq[-1])
    ytop = math.ceil(math.log10(max(all_err)))
    ybot = math.floor(math.log10(min(all_err))) - 1

    frames_dir = os.path.join(outdir, "_f_conv")
    os.makedirs(frames_dir, exist_ok=True)
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surface)

    px = lambda x: padL + (x - xmin) / (xmax - xmin) * plotW
    py = lambda y: padT + (1 - (y - ybot) / (ytop - ybot)) * plotH

    def frame(reveal):
        ctx.set_source_rgb(*BG)
        ctx.rectangle(0, 0, W, H)
        ctx.fill()
        header(ctx, "Convergence", "absolute error vs panels (log-log)")
        ctx.select_font_face("DejaVu Sans Mono", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
        ctx.set_font_size(10)
        ctx.set_line_width(1)
        for e in range(ybot, ytop + 1, 2):
            y = py(e)
            ctx.set_source_rgba(1, 1, 1, 0.05)
            ctx.move_to(padL, y)
            ctx.line_to(padL + plotW, y)
            ctx.stroke()
            ctx.set_source_rgba(*MUTED, 0.75)
            s = f"1e{e}"
            ext = ctx.text_extents(s)
            ctx.move_to(padL - 6 - ext[2], y + 3)
            ctx.show_text(s)
        for n in seq:
            ctx.set_source_rgba(*MUTED, 0.75)
            s = str(n)
            ext = ctx.text_extents(s)
            ctx.move_to(px(math.log10(n)) - ext[2] / 2, padT + plotH + 14)
            ctx.show_text(s)

        for label, color, pts in data:
            ctx.set_source_rgb(*color)
            ctx.set_line_width(2)
            ctx.new_path()
            k = min(reveal, len(pts))
            for i in range(k):
                X, Y = px(pts[i][0]), py(pts[i][1])
                (ctx.move_to if i == 0 else ctx.line_to)(X, Y)
            ctx.stroke()
            for i in range(k):
                ctx.arc(px(pts[i][0]), py(pts[i][1]), 2.6, 0, 2 * math.pi)
                ctx.fill()
        # legend
        ctx.set_font_size(11)
        lx = padL
        for label, color, _ in data:
            ctx.set_source_rgb(*color)
            ctx.rectangle(lx, H - 18, 14, 3)
            ctx.fill()
            ctx.set_source_rgb(*MUTED)
            ctx.move_to(lx + 20, H - 12)
            ctx.show_text(label)
            lx += 40 + ctx.text_extents(label)[2] + 24

    frames_dir_list = []
    fi = 0
    for reveal in range(0, len(seq) + 1):
        frame(reveal)
        surface.write_to_png(os.path.join(frames_dir, f"f{fi:04d}.png"))
        fi += 1
    for _ in range(24):
        frame(len(seq))
        surface.write_to_png(os.path.join(frames_dir, f"f{fi:04d}.png"))
        fi += 1
    kb = assemble(frames_dir, os.path.join(outdir, "convergence.gif"), 6)
    print(f"  convergence.gif ({kb} KB)")
    _ = frames_dir_list


# --- 3. Solid of revolution ------------------------------------------------
def render_solid(outdir):
    H = 320
    # A vase-like profile.
    f = lambda x: 0.55 + 0.33 * math.sin(2.3 * x)
    a, b = 0.0, 3.2
    padL, padR, padT, padB = 24, 24, 40, 16
    plotW, plotH = W - padL - padR, H - padT - padB
    cy = padT + plotH / 2
    N = 160
    radii = [abs(f(a + (b - a) * i / (N - 1))) for i in range(N)]
    rmax = max(radii)
    sy = (plotH / 2 - 14) / rmax
    X = lambda i: padL + plotW * i / (N - 1)

    frames_dir = os.path.join(outdir, "_f_solid")
    os.makedirs(frames_dir, exist_ok=True)
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surface)

    disk_vol = math.pi * simpson(lambda x: f(x) ** 2, a, b, 400)

    def frame(reveal_frac):
        ctx.set_source_rgb(*BG)
        ctx.rectangle(0, 0, W, H)
        ctx.fill()
        header(ctx, "Solid of revolution", f"disk volume = {disk_vol:.4f}")
        upto = max(2, int(N * reveal_frac))

        # silhouette fill
        grad = cairo.LinearGradient(0, cy - plotH / 2, 0, cy + plotH / 2)
        grad.add_color_stop_rgba(0, *TEAL, 0.30)
        grad.add_color_stop_rgba(0.5, *INDIGO, 0.22)
        grad.add_color_stop_rgba(1, *TEAL, 0.30)
        ctx.new_path()
        for i in range(upto):
            ctx.line_to(X(i), cy - radii[i] * sy)
        for i in range(upto - 1, -1, -1):
            ctx.line_to(X(i), cy + radii[i] * sy)
        ctx.close_path()
        ctx.set_source(grad)
        ctx.fill()

        # rings
        ctx.set_source_rgba(*TEAL, 0.4)
        ctx.set_line_width(1)
        rings = 16
        for k in range(1, rings):
            i = round((N - 1) * k / rings)
            if i >= upto:
                continue
            ry = radii[i] * sy
            ctx.new_sub_path()
            ctx.save()
            ctx.translate(X(i), cy)
            ctx.scale(max(1, ry * 0.24), ry)
            ctx.arc(0, 0, 1, 0, 2 * math.pi)
            ctx.restore()
            ctx.stroke()

        # envelopes
        ctx.set_source_rgb(*INDIGO)
        ctx.set_line_width(1.8)
        for sign in (-1, 1):
            ctx.new_path()
            for i in range(upto):
                (ctx.move_to if i == 0 else ctx.line_to)(X(i), cy + sign * radii[i] * sy)
            ctx.stroke()

        # end cap at the revealed front
        if upto >= 2:
            i = upto - 1
            ry = radii[i] * sy
            ctx.set_source_rgba(*INDIGO, 0.9)
            ctx.save()
            ctx.translate(X(i), cy)
            ctx.scale(max(1, ry * 0.24), ry)
            ctx.arc(0, 0, 1, 0, 2 * math.pi)
            ctx.restore()
            ctx.stroke()

        # axis
        ctx.set_source_rgba(1, 1, 1, 0.18)
        ctx.set_dash([4, 4])
        ctx.move_to(padL, cy)
        ctx.line_to(padL + plotW, cy)
        ctx.stroke()
        ctx.set_dash([])

    fi = 0
    steps = 48
    for s in range(1, steps + 1):
        frame(s / steps)
        surface.write_to_png(os.path.join(frames_dir, f"f{fi:04d}.png"))
        fi += 1
    for _ in range(20):
        frame(1.0)
        surface.write_to_png(os.path.join(frames_dir, f"f{fi:04d}.png"))
        fi += 1
    kb = assemble(frames_dir, os.path.join(outdir, "revolution.gif"), 20)
    print(f"  revolution.gif ({kb} KB)")


def main():
    outdir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "docs"))
    os.makedirs(outdir, exist_ok=True)
    print("Rendering gallery GIFs:")
    render_refine(outdir)
    render_convergence(outdir)
    render_solid(outdir)
    print("Done.")


if __name__ == "__main__":
    main()
