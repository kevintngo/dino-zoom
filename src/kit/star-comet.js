import { C } from './palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { arc } from '../engine/geom.js'
import { spiral } from './paint.js'

export function cometFrame(at, axis, bend = 0.16) {
  const ux = [Math.cos(axis), Math.sin(axis)]
  const uy = [-Math.sin(axis), Math.cos(axis)]
  const P = (s, n) => {
    const b = s > 0 ? -bend * Math.pow(s / 1000, 2) * 1000 : 0
    const nn = n + b
    return [at[0] + ux[0] * s + uy[0] * nn, at[1] + ux[1] * s + uy[1] * nn]
  }
  const width = (d, f, s) => Math.sqrt(Math.max(0, 4 * f * (s + d)))
  const hood = (d, f, n0, n1, m = 10) => {
    const pts = []
    for (let i = 0; i <= m; i++) {
      const n = lerp(n0, n1, i / m)
      pts.push(P((n * n) / (4 * f) - d, n))
    }
    return pts
  }
  const along = (q, d, f, s0, s1, m = 10) => {
    const pts = []
    for (let i = 0; i <= m; i++) {
      const s = lerp(s0, s1, i / m)
      pts.push(P(s, q * width(d, f, s)))
    }
    return pts
  }
  return { P, hood, width, along, ux, uy }
}

export function cometTail(k, at, axis, o = {}) {
  const F = cometFrame(at, axis, o.bend)
  if (o.frame) return F
  const R = rng('star-tail', o.seed ?? 0)
  const reach = o.reach ?? 1150
  const D = o.d ?? 150
  const Fw = o.f ?? 46
  const bands = [
    { n: 18, q: [-1.05, 0.62], colors: [C.scarlet, C.scarlet, C.tangerine], w: [8, 22], p: [0.35, 0.75], len: [380, 1100] },
    { n: 20, q: [-0.8, 0.5], colors: [C.tangerine, C.tangerine, C.scarlet], w: [7, 18], p: [0.45, 0.82], len: [360, 1150] },
    { n: 18, q: [-0.55, 0.36], colors: [C.marigold, C.tangerine, C.marigold], w: [6, 15], p: [0.55, 0.9], len: [340, 1200] },
    { n: 14, q: [-0.3, 0.2], colors: [C.butter, C.marigold, C.butter], w: [5, 12], p: [0.65, 1.0], len: [300, 1100] }
  ]
  for (const b of bands) {
    for (let i = 0; i < b.n; i++) {
      const q = lerp(b.q[0], b.q[1], (i + R()) / b.n)
      const s0 = R.range(-40, 90) + Math.max(0, q) * 60
      const L = R.range(...b.len) * (1 - 0.35 * Math.abs(q)) * (q > 0 ? 0.7 : 1)
      const s1 = Math.min(reach, s0 + L)
      const long = (s1 - s0) / reach
      k.wax(F.along(q, D, Fw, s0, s1, 12), { color: R.pick(b.colors), w: R.range(...b.w), p: R.range(...b.p) * (1 - 0.3 * long), hand: 0.9, boil: 0.1 })
    }
  }
  for (let i = 0; i < 26; i++) {
    const q = lerp(-1.0, 0.5, R())
    const s0 = R.range(380, 760)
    const s1 = Math.min(reach + 120, s0 + R.range(200, 520))
    k.wax(F.along(q, D, Fw, s0, s1, 8), { color: R.pick([C.scarlet, C.tangerine, C.scarlet, C.marigold]), w: R.range(10, 24), p: R.range(0.2, 0.4), hand: 1, boil: 0.1 })
  }
  const envs = [
    { d: 124, f: 24, colors: [C.butter, C.ivory], p: 1.0, w: 6, up: 220, low: 40 },
    { d: 134, f: 30, colors: [C.marigold, C.butter], p: 0.95, w: 8, up: 300, low: 50 },
    { d: 148, f: 38, colors: [C.tangerine, C.marigold], p: 0.9, w: 9, up: 360, low: 60 },
    { d: 164, f: 48, colors: [C.scarlet, C.tangerine], p: 0.85, w: 10, up: 420, low: 60 },
    { d: 184, f: 60, colors: [C.scarlet, C.scarlet], p: 0.6, w: 9, up: 480, low: 40 }
  ]
  for (const e of envs) {
    const nUp = F.width(e.d, e.f, e.up)
    const nLow = F.width(e.d, e.f, e.low)
    const nMid = F.width(e.d, e.f, -e.d * 0.4)
    k.wax(F.hood(e.d, e.f, nMid * 0.9, -nMid * 0.9, 12), { color: e.colors[0], w: e.w, p: e.p, hand: 0.6, boil: 0.12 })
    k.wax(F.hood(e.d, e.f, -nMid * 0.7, -nUp, 12), { color: R.pick(e.colors), w: e.w * 1.2, p: e.p * 0.8, hand: 0.7, boil: 0.12 })
    k.wax(F.hood(e.d, e.f, nMid * 0.7, nLow, 8), { color: R.pick(e.colors), w: e.w, p: e.p * 0.7, hand: 0.7, boil: 0.12 })
  }
  const ion = axis - (o.ion ?? 0.2)
  for (let i = 0; i < 5; i++) {
    const off = (i - 2) * 9 + (R() - 0.5) * 6
    const s0 = 150 + R() * 60
    const s1 = (reach + 150) * (0.75 + 0.25 * R())
    const pts = []
    for (let m = 0; m <= 6; m++) {
      const s = lerp(s0, s1, m / 6)
      const sp = off * (1 + s / 400)
      pts.push([at[0] + Math.cos(ion) * s - Math.sin(ion) * sp, at[1] + Math.sin(ion) * s + Math.cos(ion) * sp])
    }
    k.wax(pts, { color: R.pick([C.mist, C.ivory, C.mist]), w: 2 + R() * 2, p: 0.3 + 0.25 * R(), hand: 0.4, boil: 0.1 })
  }
  return F
}

export function coma(k, at, r, axis, o = {}) {
  const R = rng('star-coma', o.seed ?? 0)
  const [x, y] = at
  const n = o.n ?? 60
  for (let i = 0; i < n; i++) {
    const a = axis + Math.PI + (R() * 2 - 1) * Math.PI * 0.98
    const back = Math.max(0, Math.cos(a - axis))
    const r0 = r * (0.86 + 0.2 * R())
    const reach = r * (0.08 + 0.16 * R()) + back * r * (0.4 + 1.1 * R())
    const pts = []
    const dA = Math.atan2(Math.sin(axis - a), Math.cos(axis - a))
    for (let j = 0; j <= 6; j++) {
      const u = j / 6
      const rr = r0 + reach * u
      const aa = a + dA * back * u * 0.45
      pts.push([x + Math.cos(aa) * rr, y + Math.sin(aa) * rr])
    }
    const c = back > 0.4 ? R.pick([C.tangerine, C.scarlet, C.marigold, C.scarlet]) : R.pick([C.scarlet, C.scarlet, C.tangerine])
    k.wax(pts, { color: c, w: (o.w ?? 9) * (0.6 + 0.8 * R()), p: (o.p ?? 0.8) * (0.6 + 0.5 * R()), hand: 1.2, boil: 0.2 })
  }
}

function wobbly(cx, cy, r, turns, o = {}) {
  const pts = []
  const n = Math.round(turns * 18)
  const a0 = o.start ?? 0
  const ph = o.ph ?? 0
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const k = 1 - t * (1 - (o.core ?? 0.06))
    const a = a0 + t * turns * Math.PI * 2 * (o.dir ?? 1)
    const wob = 1 + 0.07 * Math.sin(a * 3 + ph) + 0.04 * Math.sin(a * 5 + ph * 2) + 0.03 * Math.sin(a * 7 + ph * 3)
    pts.push([cx + Math.cos(a) * r * k * wob, cy + Math.sin(a) * r * k * wob])
  }
  return pts
}

export function cometHead(S, at, r, o = {}) {
  const v = S.layer('head', { rho: 1, veil: true, undraw: o.undraw ?? [0.16, 0.6] })
  const R = rng('star-head')
  const [x, y] = at
  const ax = o.axis ?? 0
  const fx = x - Math.cos(ax) * r * 0.2 + Math.sin(ax) * r * 0.08
  const fy = y - Math.sin(ax) * r * 0.2 - Math.cos(ax) * r * 0.08
  coma(v, at, r, ax, { n: 46, w: 12, p: 0.9, seed: 1 })
  v.wax(wobbly(x, y, r + 8, 5.4, { start: R() * 6, ph: R() * 6 }), { color: C.scarlet, w: 34, p: 1.15, hand: 1.6, boil: 0.18 })
  v.wax(wobbly(x + 3, y - 2, r - 10, 3.6, { start: R() * 6, ph: R() * 6, core: 0.35, dir: -1 }), { color: C.tangerine, w: 12, p: 0.55, hand: 2.6, boil: 0.2 })
  for (let i = 0; i < 70; i++) {
    const rr = r * (0.3 + 0.68 * Math.sqrt(R()))
    const a0 = R() * Math.PI * 2
    const span = (0.25 + 0.6 * R()) * (40 / Math.max(30, rr))
    const pts = []
    for (let j = 0; j <= 5; j++) {
      const a = a0 + span * (j / 5)
      const k = rr * (1 + 0.05 * (j / 5) * (R() - 0.5))
      pts.push([x + (fx - x) * (1 - rr / r) + Math.cos(a) * k, y + (fy - y) * (1 - rr / r) + Math.sin(a) * k])
    }
    const inner = 1 - rr / r
    const c = inner > 0.5 ? R.pick([C.tangerine, C.marigold, C.tangerine]) : R.pick([C.tangerine, C.scarlet, C.tangerine, C.scarlet])
    v.wax(pts, { color: c, w: 5 + R() * 8, p: 0.4 + 0.5 * R(), hand: 1.6, boil: 0.2 })
  }
  for (let i = 0; i < 7; i++) {
    const a = ax + (R() * 2 - 1) * 0.5
    const s0 = r * 0.15
    const s1 = r * (0.35 + 0.3 * R())
    const off = (R() - 0.5) * r * 0.25
    const pts = [0, 0.5, 1].map((u) => {
      const ss = s0 + (s1 - s0) * u
      return [fx + Math.cos(a) * ss - Math.sin(a) * off * u, fy + Math.sin(a) * ss + Math.cos(a) * off * u]
    })
    v.wax(pts, { color: R.pick([C.marigold, C.tangerine]), w: 5 + R() * 5, p: 0.6 + 0.3 * R(), hand: 1.2, boil: 0.22 })
  }
  v.wax(wobbly(fx, fy, r * 0.42, 2.2, { start: R() * 6, ph: R() * 6, core: 0.12 }), { color: C.marigold, w: 16, p: 1.05, hand: 1.8, boil: 0.22 })
  v.wax(wobbly(fx - 2, fy - 1, r * 0.26, 1.9, { start: R() * 6, ph: R() * 6, core: 0.12, dir: -1 }), { color: C.butter, w: 14, p: 1.15, hand: 1.5, boil: 0.24 })
  v.wax(wobbly(fx - 3, fy - 2, r * 0.12, 1.5, { start: R() * 6, ph: R() * 6, core: 0.2 }), { color: C.ivory, w: 10, p: 1.1, hand: 1, boil: 0.3 })
  const rim = S.layer('rim', { rho: 1 })
  for (let pass = 0; pass < 2; pass++) {
    let a = R() * Math.PI * 2
    const end = a + Math.PI * 2
    while (a < end) {
      const span = 0.4 + R() * 0.8
      const b = Math.min(end, a + span)
      const pts = []
      const ph = R() * 6
      for (let j = 0; j <= 8; j++) {
        const aa = a + (b - a) * (j / 8)
        const rr = r + 2 + pass * 3 + 3.5 * Math.sin(aa * 5 + ph) + 2 * Math.sin(aa * 11 + ph)
        pts.push([x + Math.cos(aa) * rr, y + Math.sin(aa) * rr])
      }
      rim.wax(pts, { color: pass === 0 ? C.scarlet : R.pick([C.scarlet, C.tangerine]), w: pass === 0 ? 11 : 7, p: pass === 0 ? 1.05 : 0.7, hand: 1.4 })
      if (b >= end) break
      a = b - 0.1 - R() * 0.12
    }
  }
  for (let i = 0; i < 44; i++) {
    const a = R() * Math.PI * 2
    const dA = Math.atan2(Math.sin(ax - a), Math.cos(ax - a))
    const back = Math.max(0, Math.cos(a - ax))
    const side = 1 - Math.abs(Math.cos(a - ax))
    const r0 = r - 6 + R() * 5
    const reach = 6 + Math.pow(R(), 1.6) * 20 + side * 24 + back * 30
    const sweep = (0.08 + 0.3 * side + 0.2 * back) * Math.sign(dA) * (0.6 + 0.6 * R())
    const pts = []
    for (let j = 0; j <= 5; j++) {
      const u = j / 5
      const rr = r0 + reach * u
      const aa = a + sweep * u * u
      pts.push([x + Math.cos(aa) * rr, y + Math.sin(aa) * rr])
    }
    const c = R() < 0.4 ? C.scarlet : R() < 0.6 ? C.tangerine : R() < 0.7 ? C.marigold : C.butter
    rim.wax(pts, { color: c, w: 5 + R() * 7, p: 0.35 + 0.45 * R(), hand: 1.2 })
  }
  for (const [a0, a1] of [[1.5, 2.5], [3.5, 4.6]]) rim.pen(arc(x, y, r + 12, ax + a0, ax + a1, 12, r + 10), { color: '#F6D97A', body: 0.5, w: 2.2, p: 0.4, hand: 2 })
  return { v, rim }
}
