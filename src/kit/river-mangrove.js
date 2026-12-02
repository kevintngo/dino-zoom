import { C } from './palette.js'
import { rng, TAU, lerp, clamp } from '../engine/rng.js'
import { blob, dense, arc, spline } from '../engine/geom.js'
import { coat, tint } from './beast.js'

export function clipY(poly, y0, keep = 'above') {
  const ok = (p) => (keep === 'above' ? p[1] <= y0 : p[1] >= y0)
  const out = []
  const n = poly.length
  for (let i = 0; i < n; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % n]
    const ia = ok(a)
    const ib = ok(b)
    if (ia) out.push(a)
    if (ia !== ib) {
      const t = (y0 - a[1]) / (b[1] - a[1])
      out.push([a[0] + (b[0] - a[0]) * t, y0])
    }
  }
  return out
}

export function clump(k, x, y, r, o = {}) {
  const R = o.R ?? rng(k.seed, 'clump', x, y)
  const colors = o.colors ?? [C.deep, C.pine]
  const b = dense(blob(x, y, r * 1.15, r * 0.82, R, { n: 9, wob: 0.16 }), true, 8)
  if (o.coat) coat(k, b, { color: colors[0], w: clamp(r * 0.36, 7, 22), angle: -20 + 40 * R() })
  else k.scribble(b, { color: colors[0], w: clamp(r * 0.42, 7, 26), p: o.p ?? 0.95, angle: -20 + 40 * R(), register: 0.3, rows: 20 })
  if (colors[1]) k.scribble(dense(blob(x + r * 0.15, y + r * 0.22, r * 0.9, r * 0.5, R, { n: 8, wob: 0.2 }), true, 8), { color: colors[1], w: clamp(r * 0.32, 6, 20), p: (o.p ?? 0.95) * 0.8, angle: 10 + 30 * R(), register: 0.3, coverage: 0.85 })
  const lx = o.light?.[0] ?? -0.5
  const ly = o.light?.[1] ?? -0.8
  const la = Math.atan2(ly, lx)
  if (o.lit) k.wax(arc(x, y, r * 0.98, la - 0.9, la + 0.9, 8, r * 0.72), { color: o.lit, w: clamp(r * 0.2, 4, 12), p: o.litP ?? 0.75, hand: 0.6 })
  if (o.leaf) {
    const n = Math.round(r / 7)
    for (let i = 0; i < n; i++) {
      const a = la + (R() - 0.5) * 2.6
      const d = 0.55 + 0.4 * R()
      const px = x + Math.cos(a) * r * 1.1 * d
      const py = y + Math.sin(a) * r * 0.8 * d
      const an = a + (R() - 0.5) * 1.2
      const L = 5 + R() * 6
      k.wax([[px, py], [px + Math.cos(an) * L, py + Math.sin(an) * L]], { color: R.pick(o.leaf), w: 4 + R() * 2, p: 0.8, hand: 0.3 })
    }
  }
  if (o.pen) k.pen(arc(x, y, r * 1.12, la - 1.4 + R() * 0.3, la + 1.0 + R() * 0.3, 9, r * 0.8), { ink: o.pen, w: 2.3, p: o.penP ?? 0.42, hand: 0.8 })
  return b
}

export function crownMass(k, x, top, w, o = {}) {
  const R = o.R ?? rng(k.seed, 'crownmass', x, top)
  const h = o.h ?? w * 0.6
  const pal = { base: C.deep, dark: C.pine, deepest: C.pine, cap: C.moss, cap2: C.leaf, rim: C.butter, ...(o.pal ?? {}) }
  const sx = o.sun?.[0] ?? x
  const lobe = Math.min(o.lobe ?? 999, w * 0.2)
  const n = o.n ?? Math.max(3, Math.round(w / (lobe * 1.35)))
  const tops = []
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0.5
    const r = lobe * (0.72 + 0.36 * Math.sin(Math.PI * u) + 0.22 * R())
    tops.push({ x: x + (u - 0.5) * w * 0.8 + (R() - 0.5) * lobe * 0.4, y: top + r + (1 - Math.sin(Math.PI * u)) * h * 0.32 + (i % 2) * r * 0.35 + R() * r * 0.25, r })
  }
  if (n >= 5) {
    for (let i = 1; i < n - 1; i += 2) {
      const a = tops[i]
      tops.push({ x: a.x + (R() - 0.5) * lobe, y: a.y + h * 0.28, r: a.r * 0.85 })
    }
  }
  const lows = []
  const m = n + 1
  for (let i = 0; i < m; i++) {
    const u = i / (m - 1)
    const r = lobe * (0.75 + 0.3 * R())
    lows.push({ x: x + (u - 0.5) * w * 0.92 + (R() - 0.5) * 10, y: top + h * (0.66 + 0.12 * R()) - r * 0.3, r })
  }
  const shape = (l, k2 = 1) => dense(blob(l.x, l.y, l.r * 1.12 * k2, l.r * 0.86 * k2, R, { n: 9, wob: 0.14 }), true, 7)
  const all = [...lows, ...tops]
  for (const l of all) coat(k, shape(l), { color: pal.base, w: clamp(l.r * 0.34, 7, 20), angle: -16 + 32 * R(), p: o.p ?? 1.1 })
  for (const l of lows) {
    const s = shape(l, 1.02)
    k.scribble(clipY(s, l.y - l.r * 0.1, 'below'), { color: pal.dark, w: clamp(l.r * 0.32, 6, 18), p: 1.05, angle: 6 + 20 * R(), register: 0.2 })
    k.scribble(clipY(s, l.y + l.r * 0.35, 'below'), { color: pal.deepest, w: clamp(l.r * 0.26, 5, 14), p: 0.9, angle: -8, register: 0.2, coverage: 0.85 })
    k.scribble(clipY(s, l.y + l.r * 0.55, 'below'), { color: C.navy, w: clamp(l.r * 0.22, 5, 12), p: 0.3, angle: 10, register: 0.2, coverage: 0.7 })
  }
  for (let i = 0; i < tops.length - 1; i++) {
    const a = tops[i]
    const b = tops[i + 1]
    const px = (a.x + b.x) / 2
    const py = Math.max(a.y, b.y) + Math.min(a.r, b.r) * 0.35
    k.scribble(dense(blob(px, py, Math.min(a.r, b.r) * 0.5, Math.min(a.r, b.r) * 0.42, R, { n: 7 }), true, 6), { color: pal.dark, w: 8, p: 1, angle: 70, register: 0.2 })
  }
  for (const l of tops) {
    const s = shape(l)
    const la = -Math.PI / 2 + clamp((sx - l.x) * 0.0022, -0.75, 0.75)
    k.scribble(clipY(s, l.y - l.r * 0.05, 'above'), { color: pal.cap, w: clamp(l.r * 0.3, 6, 16), p: 0.85, angle: -20 + 40 * R(), register: 0.25 })
    k.scribble(clipY(s, l.y - l.r * 0.5, 'above'), { color: pal.cap2, w: clamp(l.r * 0.24, 5, 12), p: 0.6, angle: 30 * R(), register: 0.25, coverage: 0.7 })
    k.wax(arc(l.x, l.y, l.r * 0.98, la - 0.85, la + 0.85, 9, l.r * 0.78), { color: pal.rim, w: clamp(l.r * 0.14, 3.6, 8), p: o.rimP ?? 0.85, hand: 0.6 })
    const nl = Math.round(l.r / 4.5)
    for (let j = 0; j < nl; j++) {
      const a = la + (R() - 0.5) * 3
      const d = 0.86 + 0.24 * R()
      const px = l.x + Math.cos(a) * l.r * 1.1 * d
      const py = l.y + Math.sin(a) * l.r * 0.86 * d
      const an = a + (R() - 0.5) * 0.9
      const L = (o.leafL ?? 7) * (0.7 + 0.6 * R())
      const lit = Math.cos(a - la) > 0.55
      k.wax([[px - Math.cos(an) * L * 0.4, py - Math.sin(an) * L * 0.4], [px + Math.cos(an) * L * 0.6, py + Math.sin(an) * L * 0.6]], { color: lit && R() < 0.5 ? pal.rim : R.pick([pal.base, pal.cap, pal.cap2, pal.dark]), w: (o.leafW ?? 4.6) * (0.8 + 0.4 * R()), p: 0.95, hand: 0.3 })
    }
    if (o.pen && R() < 0.7) k.pen(arc(l.x, l.y, l.r * 1.1, la - 0.8 + R() * 0.3, la + 0.5 + R() * 0.3, 7, l.r * 0.86), { ink: o.pen, w: 2.2, p: o.penP ?? 0.38, hand: 0.8 })
  }
  for (const l of lows) {
    const nl = Math.round(l.r / 7)
    for (let j = 0; j < nl; j++) {
      const a = Math.PI * (0.15 + 0.7 * R())
      const px = l.x + Math.cos(a) * l.r * 1.05
      const py = l.y + Math.sin(a) * l.r * 0.86
      const L = (o.leafL ?? 7) * (0.7 + 0.6 * R())
      k.wax([[px, py - L * 0.3], [px + (R() - 0.5) * 4, py + L * 0.7]], { color: R() < 0.6 ? pal.dark : pal.base, w: (o.leafW ?? 4.6) * 0.9, p: 0.95, hand: 0.3 })
    }
  }
  return { tops, lows, bottom: top + h * 0.8 }
}

export function bend(a, b, sag, n = 10) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const L = Math.hypot(dx, dy) || 1
  const nx = -dy / L
  const ny = dx / L
  const pts = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const k = sag * Math.sin(Math.PI * t)
    pts.push([a[0] + dx * t + nx * k, a[1] + dy * t + ny * k])
  }
  return pts
}

export function limbShape(path, w0, w1, wf) {
  const n = path.length
  const L = []
  const Rr = []
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)]
    const b = path[Math.min(n - 1, i + 1)]
    const tx = b[0] - a[0]
    const ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    const w = (wf ? wf(i / (n - 1)) : lerp(w0, w1, i / (n - 1))) / 2
    L.push([path[i][0] + (ty / l) * w, path[i][1] - (tx / l) * w])
    Rr.push([path[i][0] - (ty / l) * w, path[i][1] + (tx / l) * w])
  }
  return { L, R: Rr, poly: [...L, ...Rr.slice().reverse()] }
}

export function root(k, path, w0, w1, o = {}) {
  const pts = o.raw ? path : spline(path, false, 6)
  const sh = limbShape(pts, w0, w1, o.wf)
  if (o.coat !== false) coat(k, sh.poly, { color: o.base ?? C.clay, w: clamp(w0 * 0.7, 3.5, 14), angle: o.angle ?? 70, p: o.p ?? 1.1 })
  if (o.tone) tint(k, sh.poly, o.tone, { w: clamp(w0 * 0.55, 3, 10), p: o.toneP ?? 0.6, angle: (o.angle ?? 70) - 30, coverage: 0.85 })
  if (o.dark) k.wax(o.darkSide === 'L' ? sh.L : sh.R, { color: o.dark, w: clamp(w0 * 0.32, 2.6, 8), p: 0.85, hand: 0.5 })
  if (o.lit) k.wax((o.darkSide === 'L' ? sh.R : sh.L).map((p, i, a) => [lerp(p[0], pts[i][0], o.litIn ?? 0.16), lerp(p[1], pts[i][1], o.litIn ?? 0.16)]), { color: o.lit, w: clamp(w0 * 0.18, 2.4, 5.5), p: o.litP ?? 0.8, hand: 0.5 })
  if (o.pen) {
    k.pen(o.darkSide === 'L' ? sh.L : sh.R, { ink: o.pen, w: o.lw ?? 2.4, p: o.penP ?? 0.5, hand: 0.6 })
    if (o.both) k.pen(o.darkSide === 'L' ? sh.R : sh.L, { ink: o.pen, w: o.lw ?? 2.2, p: (o.penP ?? 0.5) * 0.7, hand: 0.6 })
  }
  return sh
}

export function mangrove(k, x, top, wl, o = {}) {
  const R = o.R ?? rng(k.seed, 'mangrove', x, top)
  const s = o.s ?? 1
  const tw = (o.tw ?? 16) * s
  const fork = wl - (o.fork ?? 70 + R() * 40) * s
  const lean = (R() - 0.5) * 16 * s
  const trunk = [[x - lean, top], [x + lean * 0.3, lerp(top, fork, 0.5)], [x + lean, fork]]
  const pal = o.pal ?? { base: C.umber, tone: C.bark, dark: C.bark, lit: C.peach }
  const toLight = o.lightX == null ? 1 : Math.sign(o.lightX - x) || 1
  root(k, trunk, tw, tw * 0.9, { base: pal.base, tone: pal.tone, dark: pal.dark, darkSide: toLight > 0 ? 'L' : 'R', lit: pal.lit, litP: 0.6, pen: o.pen, penP: 0.4 })
  const n = o.n ?? 5
  for (let j = 0; j < n; j++) {
    const side = j % 2 ? 1 : -1
    const u = j / Math.max(1, n - 1)
    const sy = lerp(fork + 4, fork + 34 * s, R())
    const reach = (26 + 70 * R() * (0.5 + u * 0.5)) * side * s
    const a = [x + lean + (R() - 0.5) * 6, sy]
    const b = [x + lean + reach, wl + (R() - 0.2) * 6]
    const path = bend(a, b, -side * (14 + R() * 18) * s, 9)
    const lit = side === toLight ? pal.lit : null
    root(k, path, (6 + R() * 3) * s, 4 * s, { base: R() < 0.5 ? pal.base : pal.tone, tone: pal.dark, toneP: 0.45, lit, litP: 0.55, dark: pal.dark, darkSide: side > 0 ? 'L' : 'R' })
  }
  const m = o.aerial ?? 2
  for (let j = 0; j < m; j++) {
    const ax = x + (R() - 0.5) * 60 * s
    const ay = top + R() * 30
    k.wax([[ax, ay], [ax + (R() - 0.5) * 6, lerp(ay, wl, 0.5)], [ax + (R() - 0.5) * 10, wl - R() * 20]], { color: pal.tone, w: 3 + R() * 2, p: 0.8, hand: 0.6 })
  }
  return { fork, x: x + lean }
}

export function leaves(k, x, y, s, ang, o = {}) {
  const R = rng(k.seed, 'leaves', x, y)
  const n = o.n ?? 5
  for (let i = 0; i < n; i++) {
    const a = ang + (i / Math.max(1, n - 1) - 0.5) * (o.spread ?? 2.2) + (R() - 0.5) * 0.3
    const L = (16 + 8 * R()) * s
    const W = L * 0.36
    const c = [x + Math.cos(a) * L * 0.55, y + Math.sin(a) * L * 0.55]
    const pts = []
    for (let j = 0; j < 10; j++) {
      const u = (j / 10) * TAU
      const px = Math.cos(u) * L * 0.5
      const py = Math.sin(u) * W * 0.5 * (1 - 0.25 * Math.cos(u))
      pts.push([c[0] + px * Math.cos(a) - py * Math.sin(a), c[1] + px * Math.sin(a) + py * Math.cos(a)])
    }
    const col = o.colors ? R.pick(o.colors) : R() < 0.5 ? C.deep : C.leaf
    if (o.coat) coat(k, pts, { color: col, w: Math.max(3, W * 0.6), angle: (a * 180) / Math.PI + 70, p: 1.05 })
    else k.scribble(pts, { color: col, w: Math.max(3, W * 0.6), p: 0.95, angle: (a * 180) / Math.PI + 70, register: 0.1 })
    if (o.lit && R() < 0.6) k.wax([[c[0] - Math.cos(a) * L * 0.25, c[1] - Math.sin(a) * L * 0.25 - W * 0.15], [c[0] + Math.cos(a) * L * 0.25, c[1] + Math.sin(a) * L * 0.25 - W * 0.15]], { color: o.lit, w: Math.max(2.4, W * 0.3), p: 0.7, hand: 0.3 })
    if (o.pen) k.pen([[x, y], [c[0] + Math.cos(a) * L * 0.45, c[1] + Math.sin(a) * L * 0.45]], { ink: o.pen, w: 2, p: o.penP ?? 0.45, hand: 0.3 })
  }
}

export function droop(k, x, y, s, o = {}) {
  const R = rng(k.seed, 'droop', x, y)
  const n = o.n ?? 4
  const tw = [x + (o.lean ?? 0) * 10 * s, y + 8 * s]
  k.wax([[x, y], tw], { color: C.bark, w: 3 * s, p: 0.9, hand: 0.3 })
  for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + (o.lean ?? 0) + (i / Math.max(1, n - 1) - 0.5) * (o.spread ?? 1.9) + (R() - 0.5) * 0.25
    const L = (o.len ?? 22) * s * (0.75 + 0.4 * R())
    const W = L * 0.34
    const c = [tw[0] + Math.cos(a) * L * 0.52, tw[1] + Math.sin(a) * L * 0.52]
    const pts = []
    for (let j = 0; j < 12; j++) {
      const u = (j / 12) * TAU
      const px = Math.cos(u) * L * 0.5
      const py = Math.sin(u) * W * 0.5 * (1 - 0.3 * Math.cos(u))
      pts.push([c[0] + px * Math.cos(a) - py * Math.sin(a), c[1] + px * Math.sin(a) + py * Math.cos(a)])
    }
    coat(k, pts, { color: R() < 0.6 ? o.color ?? C.pine : o.alt ?? C.deep, w: Math.max(3, W * 0.55), angle: (a * 180) / Math.PI + 80, p: 1.05 })
    if (o.lit) k.wax(pts.slice(7, 12), { color: o.lit, w: Math.max(2.2, W * 0.24), p: 0.8, hand: 0.3 })
    if (o.pen && i % 2 === 0) k.pen([tw, [c[0] + Math.cos(a) * L * 0.4, c[1] + Math.sin(a) * L * 0.4]], { ink: o.pen, w: 2, p: 0.4, hand: 0.3 })
  }
}

export function vine(k, top, len, o = {}) {
  const R = rng(k.seed, 'vine', top[0], top[1])
  const pts = [top]
  const n = 6
  for (let i = 1; i <= n; i++) {
    const t = i / n
    pts.push([top[0] + Math.sin(t * 2.6 + R() * 2) * (o.wave ?? 6) + (o.lean ?? 0) * t * len, top[1] + t * len])
  }
  k.wax(pts, { color: o.color ?? C.pine, w: o.w ?? 3.4, p: o.p ?? 0.95, hand: 0.5 })
  if (o.pen) k.pen(pts, { ink: o.pen, w: 2, p: o.penP ?? 0.4, hand: 0.5 })
  const path = spline(pts, false, 4)
  const m = o.leaves ?? 5
  for (let i = 1; i <= m; i++) {
    const p = path[Math.min(path.length - 1, Math.round((i / (m + 0.5)) * (path.length - 1)))]
    const side = i % 2 ? 1 : -1
    const a = Math.PI / 2 + side * (0.9 + 0.4 * R())
    const L = (6 + 4 * R()) * (o.s ?? 1)
    k.wax([p, [p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L * 0.6]], { color: o.leaf ?? C.deep, w: 4.4 * (o.s ?? 1), p: 0.95, hand: 0.2 })
  }
  return pts
}
