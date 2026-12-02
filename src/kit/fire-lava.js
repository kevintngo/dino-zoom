import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { spline, blob, dense, arc } from '../engine/geom.js'

export const COAL = '#0F0D0D'
export const EMBER = '#9C4A1E'
export const SOOT = '#3A2A22'

function track(pts, step, o = {}) {
  const raw = spline(
    pts.map((p) => [p[0], p[1]]),
    false,
    step
  )
  const seg = [0]
  for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const ctrl = seg[seg.length - 1] || 1
  const wAt = (u) => {
    const d = u * ctrl
    for (let i = 1; i < pts.length; i++) if (seg[i] >= d) return lerp(pts[i - 1][2], pts[i][2], (d - seg[i - 1]) / (seg[i] - seg[i - 1] || 1))
    return pts[pts.length - 1][2]
  }
  const s0 = [0]
  for (let i = 1; i < raw.length; i++) s0.push(s0[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]))
  const total0 = s0[s0.length - 1] || 1
  let path = raw
  if (o.wiggle) {
    const R = rng('wiggle', pts[0][0], pts[0][1])
    const ph0 = R() * TAU
    let ph = ph0
    path = raw.map((p, i) => {
      const a = raw[Math.max(0, i - 1)]
      const b = raw[Math.min(raw.length - 1, i + 1)]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const w = Math.max(5, wAt(s0[i] / total0))
      if (i > 0) ph += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]) / (w * (o.wave ?? 3.2))
      const amp = o.wiggle * w * Math.min(1, s0[i] / 40) * (0.8 + 0.4 * Math.sin(ph * 0.37 + ph0))
      const d = amp * Math.sin(ph)
      return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d]
    })
  }
  const n = path.length
  const s = [0]
  for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
  const total = s[n - 1] || 1
  const out = []
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 2)]
    const b = path[Math.min(n - 1, i + 2)]
    let tx = b[0] - a[0]
    let ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    tx /= l
    ty /= l
    const u = s[i] / total
    const fs = 0.34 + 0.66 * Math.abs(ty)
    const th = wAt(s0[Math.min(i, s0.length - 1)] / total0) * fs
    out.push({ x: path[i][0], y: path[i][1], tx, ty, nx: -ty, ny: tx, th, u, s: s[i] })
  }
  return out
}

const off = (q, d, along = 0) => [q.x + q.nx * d + q.tx * along, q.y + q.ny * d + q.ty * along]

export function channel(k, pts, o = {}) {
  const R = rng(k.seed, 'channel', pts[0][0], pts[0][1])
  const age = o.age ?? 0
  const T = track(pts, o.step ?? 5, o)
  const n = T.length
  const boil = o.boil ?? 0.45
  const left = T.map((q) => off(q, -q.th / 2))
  const right = T.map((q) => off(q, q.th / 2))
  const poly = [...left, ...right.slice().reverse()]
  const maxTh = Math.max(...T.map((q) => q.th))
  const skip = o.skip ?? (age > 0.7 ? 0.38 : age > 0.4 ? 0.2 : 0.08)
  const crusted = []
  {
    let i = 0
    while (i < n) {
      const run = 6 + Math.floor(R() * 14)
      const dead = i > 4 && R() < skip
      for (let j = i; j < Math.min(n, i + run); j++) crusted[j] = dead
      i += run
    }
  }
  if (o.halo !== false) {
    let i = 0
    while (i < n - 2) {
      const run = 6 + Math.floor(R() * 8)
      const seg = T.slice(i, Math.min(n, i + run + 1))
      if (seg.length > 2) {
        const w = clamp(seg[Math.floor(seg.length / 2)].th * 1.6 + 8, 10, 60)
        if (seg[0].th < (o.haloMax ?? 40)) k.wax(seg.map((q) => [q.x, q.y]), { color: EMBER, w, p: (0.12 + 0.14 * (1 - age)) * (0.7 + 0.6 * R()), hand: 0.9, boil: 0.12 })
      }
      i += run
    }
  }
  const bed = age < 0.5 ? C.tangerine : age < 0.8 ? C.clay : EMBER
  if (maxTh > 14) k.scribble(poly, { color: bed, w: o.bedW ?? clamp(maxTh * 0.12, 6, 16), p: 1.08 - age * 0.25, angle: o.angle ?? 80, gap: o.bedW ? o.bedW * 0.55 : clamp(maxTh * 0.07, 4, 9), register: 0, inset: 0.62, rows: 40, boil: 0.2 })
  if (maxTh > 60) {
    for (const side of [-1, 1]) {
      for (const [c0, color, pp] of [
        [0.86, EMBER, 0.9],
        [0.7, C.clay, 0.85],
        [0.56, C.clay, 0.6]
      ]) {
        let i = Math.floor(R() * 5)
        while (i < n - 2) {
          const run = 8 + Math.floor(R() * 12)
          const seg = T.slice(i, Math.min(n, i + run + 1))
          if (seg.length > 2 && R() < 0.85) k.wax(seg.map((q) => off(q, side * (c0 + (R() - 0.5) * 0.08) * q.th * 0.5)), { color, w: clamp(seg[0].th * 0.05, 3.4, o.filmW ?? 12), p: pp, hand: 0.9, boil: 0.25 })
          i += run + Math.floor(R() * 4)
        }
      }
    }
  }
  const lanes = o.lanes ?? clamp(Math.round(maxTh / 9), 1, 22)
  const palette = (c, ag = age) => {
    const hot = 1 - Math.min(1, Math.abs(c) * 1.15)
    const v = hot * (1 - ag * 0.8) + (R() - 0.5) * 0.34
    if (ag > 0.75) return v > 0.42 ? C.tangerine : v > 0.12 ? C.clay : EMBER
    if (v > 0.74) return C.butter
    if (v > 0.44) return C.marigold
    if (v > 0.12) return C.tangerine
    return C.clay
  }
  const wide = maxTh > 60
  for (let j = 0; j < lanes; j++) {
    const c = lanes > 1 ? (j / (lanes - 1) - 0.5) * 1.76 : 0
    let i = Math.floor(R() * 6)
    while (i < n - 2) {
      const run = Math.round((o.run ?? 9) * (wide ? 1.8 : 1) * (0.6 + 0.9 * R()))
      const seg = T.slice(i, Math.min(n, i + run + 1))
      const mid = seg[Math.floor(seg.length / 2)]
      const lw = wide ? clamp(mid.th * 0.022, 3, 7) * (0.7 + 0.6 * R()) : lanes > 1 ? (mid.th / lanes) * 1.6 : mid.th + 1
      const ag = o.ageAt ? o.ageAt(mid) : age
      const dead = crusted[i + Math.floor(seg.length / 2)] || (o.ageAt && R() < (ag - 0.5) * 0.9)
      if (seg.length > 2 && R() > (wide ? 0.3 : 0.08) && !(wide && dead && !o.ageAt)) {
        const color = dead ? (R() < 0.7 ? SOOT : EMBER) : palette(c, ag)
        const jig = (R() - 0.5) * (mid.th / Math.max(1, lanes)) * 0.6
        const sway = (R() - 0.5) * 0.08
        k.wax(
          seg.map((q, m) => off(q, ((c + sway * (m / seg.length)) * q.th) / 2 + jig)),
          { color, w: clamp(lw, 2.4, o.maxLane ?? 12), p: (color === C.butter ? 1.0 : 1.08) - age * 0.15, hand: 0.9, boil: dead ? 0.15 : boil }
        )
      }
      i += wide ? Math.round(run * (0.7 + 0.6 * R())) : run - (R() < 0.4 ? 2 : 0)
    }
  }
  if (lanes <= 3 && age < 0.65 && maxTh > 2.5) {
    let i = 2
    while (i < n - 3) {
      const run = 3 + Math.floor(R() * 7)
      const seg = T.slice(i, Math.min(n - 1, i + run + 1))
      if (seg.length > 2 && !crusted[i] && R() < 0.8) k.wax(seg.map((q) => [q.x, q.y]), { color: age < 0.25 ? C.butter : C.marigold, w: clamp(seg[0].th * 0.42, 2.2, 7), p: 0.98, hand: 0.5, boil: 0.6 })
      i += run + 1 + Math.floor(R() * 3)
    }
  }
  if (o.ropes !== false && maxTh > 16) {
    const every = o.ropeGap ?? 26
    let d = R() * every
    for (let i = 1; i < n - 1; i++) {
      d += T[i].s - T[i - 1].s
      if (d < every * (0.5 + 0.7 * (T[i].th / maxTh))) continue
      d = 0
      const q = T[i]
      if (q.th < 14 || R() < 0.3) continue
      const side = R() < 0.5 ? -1 : 1
      const a = lerp(0.45, 0.95, R()) * side
      const b = a - side * (0.18 + 0.2 * R())
      const bow = q.th * (0.05 + 0.05 * R())
      const pa = off(q, (a * q.th) / 2)
      const pb = off(q, (b * q.th) / 2)
      const pm = off(q, (((a + b) / 2) * q.th) / 2, bow)
      k.wax([pa, pm, pb], { color: R() < 0.6 ? EMBER : SOOT, w: clamp(q.th * 0.025, 2.2, 3.6), p: 0.85, hand: 0.6, boil })
    }
  }
  if (o.plates) {
    for (let i = 0; i < o.plates; i++) {
      const along = o.plateGrow ? Math.pow(R(), 1 / o.plateGrow) : R()
      const q = T[Math.floor(lerp(0.15, 0.98, along) * (n - 1))]
      const side = R() < 0.5 ? -1 : 1
      const c = side * lerp(o.plateGrow ? 0.1 : 0.35, 0.85, Math.pow(R(), 0.7))
      const p = off(q, (c * q.th) / 2)
      if (o.avoid && o.avoid(p)) continue
      const rx = clamp(q.th * (0.014 + 0.06 * R() * R()) * (1 + Math.abs(c) * 0.5) * (o.plateGrow ? 0.6 + q.u : 1), 2.5, 18)
      plate(k, p[0], p[1], rx, rx * (0.3 + 0.14 * R()) + 0.8, { ew: clamp(rx * 0.2, 2, 3), edge: Math.abs(c) < 0.6 ? C.butter : C.marigold, rot: (R() - 0.5) * 0.5, n: 6 })
    }
  }
  if (o.banks) {
    for (const side of [-1, 1]) {
      let i = 0
      while (i < n - 2) {
        const run = 3 + Math.floor(R() * 5)
        const seg = T.slice(i, Math.min(n, i + run + 1))
        if (seg.length > 2 && R() < 0.55) {
          const w = clamp(seg[0].th * 0.05 + 2.5, 3, 7)
          k.wax(seg.map((q) => off(q, side * (q.th / 2 - w * 0.2) + (R() - 0.5) * 3)), { color: R() < 0.6 ? COAL : SOOT, w, p: 1.1, hand: 0.7, boil: 0.2 })
        }
        i += run + 2 + Math.floor(R() * 6)
      }
    }
  }
  return { track: T, poly, left, right }
}

export function plate(k, x, y, rx, ry, o = {}) {
  const R = rng(k.seed, 'plate', x, y)
  const b = dense(blob(x, y, rx, ry, R, { n: o.n ?? 8, wob: o.wob ?? 0.28, rot: o.rot ?? 0 }), true, 4)
  k.scribble(b, { color: o.color ?? COAL, w: Math.max(3.4, ry * 1.1), p: 1.12, angle: (R() - 0.5) * 8 + (o.rot ?? 0) * 57, register: 0, inset: 0.6, boil: 0.1 })
  if (o.tone !== false && ry > 3.5) k.scribble(b, { color: o.tone ?? SOOT, w: Math.max(3, ry * 0.7), p: 0.5, angle: 24, register: 0.3, coverage: 0.6, boil: 0.1 })
  if (o.edge !== false && R() < (o.edgeChance ?? 0.8)) {
    const a0 = (o.from ?? 0.1) + R() * 0.5
    const e = arc(x, y, rx * 1.02, a0, Math.min(Math.PI - 0.1, a0 + 1.1 + R() * 1.3), 7, ry * 1.15)
    k.wax(e, { color: o.edge ?? C.butter, w: o.ew ?? 2.6, p: 0.95, hand: 0.5, boil: o.boil ?? 0.5 })
  }
  return b
}

export function puff(k, x, y, r, o = {}) {
  const R = rng(k.seed, 'puff', x, y)
  const b = dense(blob(x, y, r * 1.15, r * 0.84, R, { n: 9, wob: 0.16 }), true, 8)
  k.scribble(b, { color: o.color ?? SOOT, w: Math.max(7, r * 0.5), p: o.p ?? 0.9, angle: -20 + 40 * R(), register: 0.3, boil: 0.1 })
  if (o.cool) k.wax(arc(x + r * 0.12, y - r * 0.05, r * 0.8, Math.PI * 1.2, Math.PI * 1.95, 7, r * 0.6), { color: o.cool, w: Math.max(5, r * 0.3), p: o.cp ?? 0.35, boil: 0.1 })
  if (o.warm && (o.wp ?? 0.6) > 0.05) {
    k.wax(arc(x - r * 0.1, y + r * 0.1, r * 0.88, Math.PI * 0.3, Math.PI * 0.98, 7, r * 0.64), { color: o.warm, w: Math.max(4.5, r * 0.26), p: o.wp ?? 0.6, boil: 0.14 })
    if (o.hot && (o.hp ?? 0) > 0.05) k.wax(arc(x - r * 0.14, y + r * 0.2, r * 0.92, Math.PI * 0.42, Math.PI * 0.86, 6, r * 0.64), { color: o.hot, w: Math.max(3, r * 0.12), p: o.hp, boil: 0.16 })
  }
}

export function column(k, x0, y0, o = {}) {
  const R = rng(k.seed, 'column', x0, y0)
  const n = 22
  const rise = o.rise ?? 520
  const drift = o.drift ?? 240
  const spine = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const fan = o.anvil != null ? Math.max(0, (u - o.anvil) / (1 - o.anvil)) : 0
    spine.push({ x: x0 + drift * Math.pow(u, 1.7) + Math.sin(u * 5 + R() * 0.3) * 8 * u, y: y0 - rise * Math.pow(u, 0.85) + rise * 0.12 * fan * fan, r: lerp(o.r0 ?? 20, o.r1 ?? 130, Math.pow(u, 0.8)) * (1 + 0.8 * fan), u, fan })
  }
  for (let i = 0; i <= n; i++) {
    const a = spine[Math.max(0, i - 1)]
    const b = spine[Math.min(n, i + 1)]
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
    spine[i].nx = -(b.y - a.y) / l
    spine[i].ny = (b.x - a.x) / l
  }
  const puffs = []
  for (let i = n; i >= 1; i--) {
    const q = spine[i]
    const m = q.u < 0.2 ? 1 : q.fan > 0.3 ? 3 : 2
    for (let j = 0; j < m; j++) {
      const c = m === 1 ? (R() - 0.5) * 0.3 : m === 3 ? (j - 1) * 0.7 + (R() - 0.5) * 0.2 : (j ? 0.42 : -0.42) + (R() - 0.5) * 0.2
      const rr = q.r * (m === 1 ? 0.95 : 0.7) * (0.85 + 0.3 * R())
      const sx = 1 + q.fan * 1.4
      puffs.push([q.x + q.nx * q.r * c * sx, q.y + q.ny * q.r * c * 0.5, rr, q.u, c])
    }
  }
  for (const [x, y, r, u] of puffs) {
    const b = dense(blob(x, y, r, r * 0.86, R, { n: 9, wob: 0.16 }), true, 8)
    k.scribble(b, { color: u > 0.5 ? C.navy : o.color ?? SOOT, w: Math.max(7, r * 0.42), p: 1.05, angle: -30 + 60 * R(), register: 0.2, inset: 0.55, boil: 0.1 })
    k.scribble(b, { color: u > 0.5 ? SOOT : COAL, w: Math.max(6, r * 0.34), p: 0.5, angle: 40 + 40 * R(), register: 0.4, coverage: 0.7, boil: 0.1 })
  }
  for (const [x, y, r, u, c] of puffs) {
    if (c > 0 || R() < 0.5) continue
    k.wax(arc(x - r * 0.1, y, r * 0.8, Math.PI * 1.15, Math.PI * 1.7, 6, r * 0.6), { color: R() < 0.5 ? C.slate : C.dusk, w: Math.max(5, r * 0.16), p: 0.16 + 0.12 * u, hand: 0.8, boil: 0.1 })
  }
  for (const [x, y, r, u, c] of puffs) {
    const lit = clamp(1 - u * (o.fade ?? 1.6))
    if (lit < 0.2 || (c < -0.2 && R() < 0.7)) continue
    const b = dense(blob(x + r * 0.1, y + r * 0.3, r * 0.75, r * 0.5, R, { n: 8, wob: 0.2 }), true, 8)
    k.scribble(b, { color: u < 0.12 ? C.tangerine : u < 0.35 ? C.clay : EMBER, w: Math.max(6, r * 0.3), p: 0.2 + 0.55 * lit, angle: 6 + 24 * R(), register: 0.5, coverage: 0.85, boil: 0.14 })
  }
  return spine.filter((_, i) => i % 3 === 0).map((q) => [q.x, q.y, q.r, q.u])
}

export function cone(k, prof, o = {}) {
  const R = rng(k.seed, 'cone', prof[0][0], prof[0][1])
  const floor = o.floor ?? 0
  const top = spline(prof, false, 7)
  const poly = [...top, [top[top.length - 1][0], floor], [top[0][0], floor]]
  const body = o.body ?? COAL
  k.scribble(poly, { color: body, w: 24, p: 1.15, angle: 64, gap: 11, register: 0, inset: 0.55, rows: 40, boil: 0.08 })
  k.scribble(poly, { color: body, w: 20, p: 1.1, angle: -58, gap: 12, register: 0, inset: 0.55, rows: 40, coverage: 0.8, boil: 0.08 })
  if (o.tone) k.scribble(poly, { color: o.tone, w: 16, p: 0.4, angle: 70, register: 0.5, coverage: 0.5, boil: 0.08 })
  const [cx, cy] = o.crater
  for (let i = 0; i < (o.streaks ?? 26); i++) {
    const side = R() < 0.5 ? -1 : 1
    const base = top.filter((p) => (p[0] - cx) * side > 10)
    if (base.length < 4) continue
    const j = Math.floor(R() * (base.length - 3))
    const p = base[j]
    const q = base[Math.min(base.length - 1, j + 3)]
    const dx = q[0] - p[0]
    const dy = q[1] - p[1]
    const l = Math.hypot(dx, dy) || 1
    const d = Math.abs(p[0] - cx)
    const len = 20 + R() * 46
    const sink = 6 + R() * 30
    const a = [p[0], p[1] + sink]
    const b = [a[0] + (dx / l) * len, a[1] + (dy / l) * len + 3]
    const glow = clamp(1 - d / (o.reach ?? 240))
    const color = glow > 0.55 && R() < 0.5 ? C.clay : glow > 0.2 && R() < 0.6 ? EMBER : SOOT
    k.wax([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2], b], { color, w: 3 + R() * 3, p: color === SOOT ? 0.6 : 0.25 + 0.45 * glow, hand: 0.7, boil: 0.1 })
  }
  return { top, poly }
}

export function fountain(k, t, v, o = {}) {
  const H = (v.h ?? 90) * (o.grow ?? 1)
  const w0 = v.w ?? 4
  const pulse = 0.9 + 0.07 * Math.sin(t * 1.3 + v.x * 0.01) + 0.05 * Math.sin(t * 3.7 + v.x)
  const top = H * pulse
  const lean = v.lean ?? 0.08
  const jets = v.jets ?? 5
  const tip = [v.x + top * lean, v.y - top]
  for (let j = 0; j < jets; j++) {
    const R = rng('jet', v.x, j)
    const c = jets > 1 ? j / (jets - 1) - 0.5 : 0
    const h = top * (1 - Math.abs(c) * 0.5) * (0.86 + 0.14 * Math.sin(t * (2 + R() * 2) + R() * TAU))
    const pts = []
    for (let i = 0; i <= 7; i++) {
      const q = i / 7
      pts.push([v.x + c * w0 * 1.4 + (top * lean + c * w0 * 5) * q * q + Math.sin(q * 5 + t * 3 + j) * w0 * 0.25 * q, v.y - h * q])
    }
    const core = Math.abs(c) < 0.15
    k.wax(pts, { color: core ? C.butter : Math.abs(c) < 0.35 ? C.marigold : C.tangerine, w: w0 * (core ? 1.1 : 0.8), p: core ? 1.1 : 0.95, hand: 0.4, boil: 0.6, seed: `j${v.x}:${j}` })
  }
  k.wax([[v.x - w0 * 2.4, v.y + 1], [v.x, v.y - w0 * 0.8], [v.x + w0 * 2.6, v.y + 1]], { color: C.butter, w: w0 * 1.3, p: 1.05, hand: 0.4, boil: 0.5, seed: `vent${v.x}` })
  const m = v.arcs ?? 16
  for (let j = 0; j < m; j++) {
    const R = rng('arc', v.x, j)
    const side = j % 2 ? 1 : -1
    const u0 = 0.55 + 0.45 * R()
    const sx = v.x + top * lean * u0 * u0
    const sy = v.y - top * u0
    const vx = side * (0.12 + 0.5 * Math.pow(R(), 0.8)) * top * (v.spread ?? 1) + top * lean * 0.8
    const up = top * (0.04 + 0.16 * R())
    const fall = top * u0 + top * (0.05 + 0.25 * R())
    const pos = (q) => [sx + vx * q, sy - up * 4 * q * (1 - q) + (fall + up * 0.2) * q * q]
    const trail = []
    for (let i = 0; i <= 8; i++) trail.push(pos(i / 8))
    k.wax(trail, { color: C.tangerine, w: w0 * 0.55, p: 0.42, hand: 0.4, boil: 0.35, seed: `t${v.x}:${j}` })
    const T = 1.3 + R() * 1.2
    const ph = (t / T + R()) % 1
    const a = clamp(ph - 0.42)
    const b = clamp(ph)
    if (b - a < 0.05) continue
    const pts = []
    for (let i = 0; i <= 6; i++) pts.push(pos(lerp(a, b, i / 6)))
    const fade = clamp((1 - ph) / 0.3)
    k.wax(pts, { color: ph < 0.4 ? C.butter : ph < 0.72 ? C.marigold : C.tangerine, w: w0 * (0.55 + 0.3 * R()), p: clamp(0.4 + 0.7 * fade, 0.25, 1.05), hand: 0.4, boil: 0.4, seed: `a${v.x}:${j}` })
  }
  const clots = v.clots ?? 14
  for (let j = 0; j < clots; j++) {
    const R = rng('clot', v.x, j)
    const side = R() < 0.5 ? -1 : 1
    const vx = side * (0.1 + 0.6 * R()) * top * (v.spread ?? 1) + top * lean
    const hi = top * (0.8 + 0.35 * R())
    const T = 1.4 + R() * 1.2
    const ph = (t / T + R()) % 1
    const x = v.x + vx * ph
    const y = v.y - hi * Math.sin(Math.PI * Math.min(1, ph * 1.25)) * (ph < 0.4 ? 1 : 1) + top * 0.35 * ph * ph
    const life = clamp((1 - ph) / 0.22) * clamp(ph / 0.06)
    if (life < 0.1) continue
    const r = w0 * (0.35 + 0.35 * R())
    k.wax([[x - r * 0.4, y - r * 0.5], [x + r * 0.4, y + r * 0.5]], { color: ph < 0.45 ? C.butter : ph < 0.75 ? C.marigold : C.tangerine, w: r * 1.6, p: clamp(0.3 + 0.8 * life, 0.2, 1.05), hand: 0, boil: 0.3, seed: `c${v.x}:${j}` })
  }
}

export function embers(k, t, o = {}) {
  const n = o.n ?? 40
  const box = o.box ?? [-500, 60, 500, 260]
  for (let i = 0; i < n; i++) {
    const R = rng('ember', o.key ?? 0, i)
    const T = 3.4 + R() * 3.6
    const u = (t / T + R()) % 1
    const fx = o.focus != null && R() < (o.focusShare ?? 0.45) ? clamp((o.focus - box[0]) / (box[2] - box[0]) + (R() - 0.5) * 0.12) : R()
    const x0 = lerp(box[0], box[2], fx)
    const y0 = lerp(box[1], box[3], R())
    const rise = (o.rise ?? 190) * (0.5 + R())
    const x = x0 + (o.wind ?? 60) * u * (0.5 + R()) + Math.sin(u * 7 + R() * TAU) * 7
    const y = y0 - rise * (1 - Math.pow(1 - u, 1.7))
    const life = clamp(u / 0.08) * clamp((1 - u) / 0.4)
    if (life < 0.08) continue
    const len = 2 + 3 * R()
    const color = u < 0.35 ? C.butter : u < 0.65 ? C.marigold : C.tangerine
    k.wax([[x, y + len], [x + 1.2, y]], { color, w: (o.w ?? 2.8) * (0.7 + 0.6 * R()), p: clamp(0.25 + 0.85 * life, 0.1, 1.1), hand: 0, boil: 0.2, seed: `e${o.key ?? 0}:${i}` })
  }
}
