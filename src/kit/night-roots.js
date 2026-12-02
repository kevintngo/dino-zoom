import { C } from './palette.js'
import { rng, lerp, clamp } from '../engine/rng.js'
import { spline } from '../engine/geom.js'
import { coat } from './beast.js'
import { SOOT, ASHEN, CHALK } from './night-land.js'

export function rootShape(pts, w0, w1, taper = 1) {
  const path = spline(pts, false, 5)
  const n = path.length
  const top = []
  const bot = []
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)]
    const b = path[Math.min(n - 1, i + 1)]
    const tx = b[0] - a[0]
    const ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    const t = i / (n - 1)
    const r = lerp(w0, w1, Math.pow(t, taper)) * 0.5
    top.push([path[i][0] + (ty / l) * r, path[i][1] - (tx / l) * r])
    bot.push([path[i][0] - (ty / l) * r, path[i][1] + (tx / l) * r])
  }
  return { path, top, bot, poly: [...top, ...bot.slice().reverse()] }
}

export function root(ink, pts, w0, w1, o = {}) {
  const sh = rootShape(pts, w0, w1, o.taper ?? 1)
  const flip = o.flip ? -1 : 1
  const upper = flip > 0 ? sh.top : sh.bot
  const lower = flip > 0 ? sh.bot : sh.top
  coat(ink, sh.poly, { color: o.base ?? SOOT, w: Math.max(4, Math.min(w0, w1) * 0.9), angle: o.angle ?? 60, p: 1.15 })
  const R = rng(ink.seed, 'root', pts[0][0], pts[0][1])
  if (Math.max(w0, w1) > 9) {
    const m = sh.path.length
    for (const v of [0.3, 0.55, 0.78]) {
      let i = Math.floor(R() * 4)
      while (i < m - 4) {
        const run = 3 + Math.floor(R() * 7)
        const seg = []
        for (let j = i; j < Math.min(m, i + run); j++) {
          const a = sh.top[j]
          const b = sh.bot[j]
          seg.push([lerp(a[0], b[0], flip > 0 ? v : 1 - v), lerp(a[1], b[1], flip > 0 ? v : 1 - v)])
        }
        if (seg.length > 2 && R() < 0.7) ink.wax(seg, { color: v > 0.6 ? C.black : R() < 0.5 ? ASHEN : C.black, w: clamp(Math.max(w0, w1) * 0.16, 2.4, 5), p: 1, hand: 0.6 })
        i += run + 1 + Math.floor(R() * 4)
      }
    }
  }
  ink.wax(upper.filter((p, i) => i % 2 === 0), { color: o.light ?? ASHEN, w: Math.max(2.6, Math.max(w0, w1) * 0.3), p: 1, hand: 0.5 })
  if (o.ash !== false) {
    let i = 0
    while (i < upper.length - 3) {
      const run = 3 + Math.floor(R() * 7)
      const seg = upper.slice(i, Math.min(upper.length, i + run))
      if (seg.length > 2 && R() < (o.ashy ?? 0.6)) ink.wax(seg.map((p) => [p[0], p[1] + 1]), { color: R() < 0.5 ? C.stone : C.ash, w: clamp(Math.max(w0, w1) * 0.2, 2.6, 6), p: 1, hand: 0.4 })
      i += run + Math.floor(R() * 4)
    }
  }
  if (o.warm) {
    const seg = lower.slice(Math.floor(lower.length * (o.warm[0] ?? 0)), Math.ceil(lower.length * (o.warm[1] ?? 1)))
    if (seg.length > 2) ink.wax(seg, { color: o.warmColor ?? C.peach, w: clamp(Math.max(w0, w1) * 0.22, 2.4, 5), p: o.warmP ?? 0.85, hand: 0.4 })
  }
  if (o.line !== false) {
    let i = 0
    while (i < upper.length - 3) {
      const run = 4 + Math.floor(R() * 10)
      const seg = upper.slice(i, Math.min(upper.length, i + run))
      if (seg.length > 2 && R() < 0.75) ink.pen(seg, { ink: 'white', w: o.lw ?? 2.2, p: (o.lp ?? 0.45) + (R() - 0.5) * 0.16, hand: 0.5 })
      i += run + 1 + Math.floor(R() * 4)
    }
  }
  return sh
}


export function strand(ink, from, len, o = {}) {
  const R = o.R ?? rng(ink.seed, 'strand', from[0], from[1])
  const bad = o.bad ?? (() => false)
  const n = Math.max(6, Math.round(len / 5))
  const pts = [from]
  let a = Math.PI / 2 + (o.lean ?? (R() - 0.5) * 0.5) + (o.out ?? 0)
  for (let i = 1; i <= n; i++) {
    a += (Math.PI / 2 - a) * 0.12 + (R() - 0.5) * 0.25
    const p = pts[pts.length - 1]
    const q = [p[0] + Math.cos(a) * (len / n), p[1] + Math.sin(a) * (len / n)]
    if (bad(q[0], q[1])) break
    pts.push(q)
  }
  if (pts.length < 3) return
  const m = pts.length
  const w0 = o.w ?? 5
  const cut = Math.max(2, Math.round(m * (0.45 + 0.2 * R())))
  const color = o.color ?? C.black
  ink.wax(pts.slice(0, cut + 1), { color, w: w0, p: 1.1, hand: 0.4 })
  if (w0 > 3.4) ink.wax(pts.slice(0, Math.max(2, Math.round(cut * 0.7))).map((p) => [p[0] - w0 * 0.25, p[1]]), { color: o.light ?? ASHEN, w: Math.max(1.6, w0 * 0.3), p: 0.9, hand: 0.4 })
  const tail = pts.slice(cut)
  const k = o.hairs ?? 2 + Math.floor(R() * 2)
  for (let h = 0; h < k; h++) {
    const spread = (h - (k - 1) / 2) * (2 + R() * 3)
    const ok = []
    for (let i = 0; i < tail.length; i++) {
      const p = [tail[i][0] + spread * Math.pow(i / Math.max(1, tail.length - 1), 1.2) + (R() - 0.5) * 1.2, tail[i][1] + i * 0.4 * R()]
      if (bad(p[0], p[1])) break
      ok.push(p)
    }
    if (ok.length > 1) ink.wax(ok, { color, w: Math.max(1.4, w0 * (h === 0 ? 0.55 : 0.35)), p: 1, hand: 0.5 })
    if (o.tip && ok.length > 1) {
      const e = ok[ok.length - 1]
      ink.wax([[e[0], e[1] - 2], [e[0] + 0.4, e[1]]], { color: o.tip, w: 1.8, p: 0.9, hand: 0 })
    }
  }
}

export function rootPlate(ink, o) {
  const R = rng(ink.seed, 'plate', o.c[0], o.c[1])
  const [cx, cy] = o.c
  const { rx, ry } = o
  const rot = o.rot ?? 0
  const cr = Math.cos(rot)
  const sr = Math.sin(rot)
  const P = (x, y) => [cx + x * cr - y * sr, cy + x * sr + y * cr]
  const bad = o.bad ?? (() => false)
  const n = 60
  const outline = []
  const ang = []
  const ph = [R() * 6, R() * 6, R() * 6]
  const rad = (a) => 1 + 0.08 * Math.sin(a * 3 + ph[0]) + 0.05 * Math.sin(a * 5 + ph[1]) + 0.04 * Math.sin(a * 9 + ph[2])
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const k = rad(a) + 0.05 * (R() - 0.5)
    const flat = Math.sin(a) > 0.55 ? 1 - (Math.sin(a) - 0.55) * 0.5 : 1
    outline.push(P(Math.cos(a) * rx * k, Math.sin(a) * ry * k * flat))
    ang.push(a)
  }
  coat(ink, outline.map((p) => [p[0] + 10, p[1] + 6]), { color: C.black, w: 20, angle: 40 })
  coat(ink, outline, { color: SOOT, w: 20, angle: 50 })
  ink.scribble(outline.map((p) => [lerp(p[0], cx, 0.15) + 8, lerp(p[1], cy, 0.15) + 10]), { color: C.black, w: 18, p: 0.9, angle: -36, register: 0.4, coverage: 0.7, rows: 10 })
  for (let i = 0; i < 18; i++) {
    const a = R() * Math.PI * 2
    const d = Math.sqrt(R()) * 0.82
    const c = P(Math.cos(a) * rx * d, Math.sin(a) * ry * d)
    const r = 7 + R() * 12
    const lump = []
    for (let j = 0; j < 8; j++) {
      const b = (j / 8) * Math.PI * 2
      const kk = 1 + (R() - 0.5) * 0.35
      lump.push([c[0] + Math.cos(b) * r * kk, c[1] + Math.sin(b) * r * 0.75 * kk])
    }
    ink.scribble(lump, { color: R() < 0.5 ? SOOT : C.black, w: Math.max(5, r * 0.55), p: 1, angle: R() * 180, register: 0.2 })
    const hi = []
    for (let j = 0; j <= 4; j++) {
      const b = Math.PI * 1.1 + (j / 4) * Math.PI * 0.55
      hi.push([c[0] + Math.cos(b) * r * 0.85, c[1] + Math.sin(b) * r * 0.62])
    }
    ink.wax(hi, { color: c[1] < cy - ry * 0.35 ? C.ash : ASHEN, w: 2.4 + r * 0.14, p: 0.95, hand: 0.5 })
  }
  const loops = o.loops ?? 7
  for (let i = 0; i < loops; i++) {
    const d = 0.3 + R() * 0.62
    const a0 = R() * Math.PI * 2
    const span = 0.9 + R() * 1.6
    const dir = R() < 0.5 ? -1 : 1
    const pts = []
    for (let j = 0; j <= 7; j++) {
      const t = j / 7
      const a = a0 + dir * span * t
      const dd = d * (1 + 0.12 * Math.sin(t * 4 + i) + 0.25 * t * (R() - 0.3))
      pts.push(P(Math.cos(a) * rx * dd * rad(a), Math.sin(a) * ry * dd * rad(a)))
    }
    const w0 = 6 + R() * 9
    const mid = pts[3]
    const up = mid[1] < cy
    root(ink, pts, w0, w0 * 0.45, { base: C.black, light: ASHEN, line: false, ash: false, flip: dir * (up ? 1 : -1) < 0 })
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.15 + (i / 8) * Math.PI * 0.75 + (R() - 0.5) * 0.15
    const p0 = P(Math.cos(a) * rx * 0.55, Math.sin(a) * ry * 0.55)
    const p1 = P(Math.cos(a) * rx * 1.12, Math.sin(a) * ry * 1.05 + 10)
    const pts = [p0, [lerp(p0[0], p1[0], 0.5) + (R() - 0.5) * 10, lerp(p0[1], p1[1], 0.5)], p1]
    if (bad(p1[0], p1[1])) continue
    root(ink, pts, 7 + R() * 6, 2.4, { base: C.black, light: ASHEN, line: false, ash: false, flip: p1[0] < p0[0] })
  }
  const cap = []
  for (let i = 0; i < n; i++) if (ang[i] > Math.PI * 1.04 && ang[i] < Math.PI * 1.85) cap.push(outline[i])
  if (cap.length > 3) {
    const inset = cap.map((p) => [p[0] + (cx - p[0]) * 0.07, p[1] + (cy - p[1]) * 0.07])
    ink.wax(inset, { color: C.ash, w: 13, p: 1, hand: 1 })
    ink.wax(inset.slice(1, -3).map((p) => [p[0], p[1] - 3]), { color: C.stone, w: 6, p: 0.95, hand: 1 })
    let i = 0
    while (i < inset.length - 2) {
      const run = 2 + Math.floor(R() * 3)
      if (R() < 0.45) ink.wax(inset.slice(i, i + run).map((p) => [p[0], p[1] - 5]), { color: CHALK, w: 3, p: 0.85, hand: 0.5 })
      i += run + 1 + Math.floor(R() * 3)
    }
  }
  for (let i = 0; i < 90; i++) {
    const k = Math.floor(R() * n)
    const p = outline[k]
    const a = ang[k] + rot
    const low = Math.sin(a) > 0.1
    const len = (low ? 12 + R() * 30 : 5 + R() * 18) * (0.6 + 0.6 * R())
    const g = low ? 0.6 : 0.1
    const swing = (R() - 0.5) * 0.9
    const dir = [Math.cos(a + swing) * (1 - g), Math.sin(a + swing) * (1 - g) + g]
    const dl = Math.hypot(dir[0], dir[1])
    const tip = [p[0] + (dir[0] / dl) * len, p[1] + (dir[1] / dl) * len]
    const mid = [lerp(p[0], tip[0], 0.5) + (R() - 0.5) * 5, lerp(p[1], tip[1], 0.5) + (low ? 3 : 0)]
    if (bad(tip[0], tip[1]) || bad(mid[0], mid[1])) continue
    const w = 1.6 + R() * 3.4
    ink.wax([p, mid], { color: C.black, w, p: 1.1, hand: 0.4 })
    ink.wax([mid, tip], { color: R() < 0.7 ? C.black : SOOT, w: Math.max(1.2, w * 0.5), p: 1, hand: 0.5 })
    if (!low && R() < 0.25) ink.wax([[tip[0] - 1, tip[1] - 1.5], tip], { color: C.ash, w: Math.max(1.6, w * 0.6), p: 0.9, hand: 0 })
  }
  for (const [a0, a1, count] of o.hang ?? []) {
    for (let i = 0; i < count; i++) {
      const a = lerp(a0, a1, (i + R() * 0.8) / count)
      const k = Math.floor((((((a - rot) / (Math.PI * 2)) % 1) + 1) % 1) * n) % n
      const p = outline[k]
      strand(ink, [p[0], p[1] - 4], 24 + R() * 60, { w: 2.2 + R() * 3, bad, R })
    }
  }
  return { outline, P }
}

export function bark(ink, axis, r0, r1, o = {}) {
  const R = rng(ink.seed, 'bark', axis[0][0], axis[0][1])
  const sh = rootShape(axis, r0 * 2, r1 * 2)
  const m = sh.path.length
  const at = (i, v) => [lerp(sh.top[i][0], sh.bot[i][0], v), lerp(sh.top[i][1], sh.bot[i][1], v)]
  const band = (f0, f1) => [...sh.path.map((p, i) => at(i, f0(i))), ...sh.path.map((p, i) => at(i, f1(i))).reverse()]
  const c = (v) => () => v
  ink.scribble([...sh.bot.map((p) => [p[0] + 4, p[1] - 4]), ...sh.bot.slice().reverse().map((p) => [p[0] + 14, p[1] + 14])], { color: C.black, w: 12, p: 1.05, angle: 8, register: 0.2 })
  coat(ink, sh.poly, { color: SOOT, w: 22, angle: o.angle ?? 70, p: 1.15 })
  ink.scribble(band(c(0.12), c(0.38)), { color: ASHEN, w: 14, p: 0.9, angle: (o.angle ?? 70) + 10, register: 0.2, rows: 20 })
  ink.scribble(band(c(0.62), c(1)), { color: C.black, w: 16, p: 1.05, angle: (o.angle ?? 70) - 20, register: 0.2, rows: 20 })
  const lines = o.lines ?? 9
  for (let r = 0; r < lines; r++) {
    const v = 0.18 + (r / (lines - 1)) * 0.76 + (R() - 0.5) * 0.04
    const ph = R() * 6
    const amp = 0.02 + R() * 0.02
    const line = []
    for (let i = 0; i < m; i++) line.push(at(i, clamp(v + amp * Math.sin(i * 0.28 + ph) + 0.01 * Math.sin(i * 1.1 + ph * 3), 0, 1)))
    let i = Math.floor(R() * 6)
    while (i < m - 3) {
      const run = Math.floor(m * (0.12 + 0.3 * R()))
      const seg = line.slice(i, i + run)
      if (seg.length > 2) {
        const w = lerp(r0, r1, i / m) * 0.04 + 1.6 + R() * 1.2
        ink.wax(seg, { color: C.black, w, p: 1.05, hand: 1 })
        if (v < 0.42 && R() < 0.5) ink.wax(seg.slice(1, -1).map((p) => [p[0], p[1] - w * 1.2]), { color: C.ash, w: w * 0.6, p: 0.8, hand: 1 })
      }
      i += run + 3 + Math.floor(R() * 8)
    }
  }
  const ph = R() * 6
  const capLow = (i) => 0.1 + 0.05 * Math.sin(i * 0.7 + ph) + 0.03 * Math.sin(i * 1.9 + ph * 2)
  const cap = band(c(-0.03), capLow)
  coat(ink, cap, { color: C.ash, w: 8, angle: 10 })
  ink.scribble(band(c(-0.03), (i) => capLow(i) * 0.6), { color: C.stone, w: 7, p: 1.05, angle: -10, register: 0.2, rows: 20 })
  const crest = sh.path.map((p, i) => at(i, 0.0))
  let j = 0
  while (j < m - 2) {
    const run = 3 + Math.floor(R() * 7)
    const seg = crest.slice(j, j + run)
    if (seg.length > 1 && R() < 0.7) ink.wax(seg.map((p) => [p[0], p[1] + 1]), { color: CHALK, w: 4 + R() * 3, p: 0.95, hand: 0.7 })
    j += run + Math.floor(R() * 3)
  }
  for (let k = 0; k < 10; k++) {
    const i = 2 + Math.floor(R() * (m - 4))
    const p = at(i, capLow(i))
    ink.wax([p, [p[0] + (R() - 0.5) * 2, p[1] + 3 + R() * 4]], { color: C.ash, w: 3.4, p: 1, hand: 0.2 })
  }
  for (const [u, len, lean] of o.stubs ?? []) {
    const i = Math.round(u * (m - 1))
    const b = at(i, 0.1)
    const r = lerp(r0, r1, u)
    const tip = [b[0] + Math.sin(lean) * len, b[1] - Math.cos(lean) * len]
    root(ink, [[b[0], b[1] + r * 0.2], [lerp(b[0], tip[0], 0.5), lerp(b[1], tip[1], 0.5)], tip], r * 0.4, r * 0.24, { base: SOOT, light: C.stone, line: false, ashy: 0.9, flip: lean < 0 })
    ink.wax([[tip[0] - r * 0.12, tip[1] + 2], [tip[0] + 1, tip[1] - 3], [tip[0] + r * 0.12, tip[1] + 1]], { color: C.stone, w: 3.4, p: 1, hand: 0.3 })
  }
  const end = m - 1
  const top = sh.top[end]
  const bot = sh.bot[end]
  const dir = [sh.path[end][0] - sh.path[end - 3][0], sh.path[end][1] - sh.path[end - 3][1]]
  const dl = Math.hypot(dir[0], dir[1]) || 1
  const d = [dir[0] / dl, dir[1] / dl]
  const spikes = []
  const k = 9
  for (let s2 = 0; s2 <= k; s2++) {
    const t = s2 / k
    const base = [lerp(top[0], bot[0], t), lerp(top[1], bot[1], t)]
    const len = s2 % 2 ? 3 + R() * 5 : 9 + R() * 20 * Math.sin(Math.PI * t + 0.3)
    spikes.push([base[0] + d[0] * len, base[1] + d[1] * len])
  }
  const tear = [top, ...spikes, bot, [bot[0] - d[0] * 10, bot[1] - d[1] * 10], [top[0] - d[0] * 10, top[1] - d[1] * 10]]
  coat(ink, tear, { color: SOOT, w: 6, angle: 10, inset: 0 })
  for (let s2 = 0; s2 <= k; s2 += 2) {
    const t = s2 / k
    const base = [lerp(top[0], bot[0], t), lerp(top[1], bot[1], t)]
    ink.wax([[base[0] - d[0] * 4, base[1] - d[1] * 4], spikes[s2]], { color: t < 0.5 ? C.stone : C.ash, w: 3, p: 1, hand: 0.3 })
  }
  ink.wax([[top[0] - d[0] * 4, top[1] + 4], [lerp(top[0], bot[0], 0.5) - d[0] * 8, lerp(top[1], bot[1], 0.5)], [bot[0] - d[0] * 4, bot[1] - 4]], { color: CHALK, w: 4, p: 0.9, hand: 0.6 })
  return sh
}
