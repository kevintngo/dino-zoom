import { C } from './palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { dense, blob, arc, ellipse } from '../engine/geom.js'
import { bands, spiral, contour } from './paint.js'

export const GLOOM = '#3F4A63'

const MASSES = [
  { c: [-560, -500], r: [330, 280], n: 26, rr: [100, 170], body: [C.navy, GLOOM, C.navy, C.black] },
  { c: [560, -520], r: [340, 280], n: 26, rr: [100, 170], body: [C.navy, GLOOM, C.navy, C.black] },
  { c: [0, -620], r: [330, 190], n: 18, rr: [90, 150], body: [C.navy, GLOOM, C.black] },
  { c: [-430, -260], r: [230, 170], n: 22, rr: [60, 110], body: [GLOOM, C.slate, C.navy] },
  { c: [440, -280], r: [230, 160], n: 22, rr: [60, 110], body: [GLOOM, C.slate, C.navy] },
  { c: [-40, -400], r: [260, 100], n: 11, rr: [60, 110], body: [GLOOM, C.slate] },
  { c: [-270, -180], r: [100, 170], n: 9, rr: [60, 105], body: [C.slate, GLOOM] },
  { c: [280, -230], r: [110, 140], n: 9, rr: [60, 100], body: [C.slate, GLOOM] },
  { c: [-600, -70], r: [300, 90], n: 22, rr: [45, 90], body: [GLOOM, C.slate, C.navy], base: 4 },
  { c: [620, -60], r: [300, 84], n: 22, rr: [45, 90], body: [GLOOM, C.slate, C.navy], base: 8 },
  { c: [-270, -40], r: [120, 70], n: 12, rr: [36, 64], body: [C.slate, GLOOM], base: 14 },
  { c: [290, -30], r: [130, 64], n: 12, rr: [36, 64], body: [C.slate, GLOOM], base: 18 }
]

export function lightAt(at, x, y) {
  const d = Math.hypot(x - at[0], (y - at[1]) * 1.1)
  return Math.pow(clamp(1 - (d - 150) / 430), 1.6)
}

function puff(k, R, at, x, y, r, m) {
  let L = lightAt(at, x, y)
  if (L > 0.2 && R() < 0.3) L *= 0.35
  const toward = Math.atan2(at[1] - y, at[0] - x)
  const tx = Math.cos(toward)
  const ty = Math.sin(toward)
  const body = L > 0.2 ? R.pick([C.slate, GLOOM]) : R.pick(m.body)
  const sq = m.base != null ? 0.66 : 0.8
  const shape = dense(blob(x, y, r, r * sq, R, { n: 10, wob: 0.08 }), true, 10)
  const ang = (m.angle ?? -14) + (R() - 0.5) * 16
  const w = clamp(r * 0.28, 12, 30)
  k.scribble(shape, { color: body, w, p: 1.1, angle: ang, register: 0.08, rows: 26, boil: 0.05, gap: w * 0.55 })
  k.scribble(dense(blob(x - tx * r * 0.36, y - ty * r * 0.26 + r * 0.14, r * 0.66, r * sq * 0.6, R, { n: 8, wob: 0.1 }), true, 10), { color: L < 0.18 ? C.black : C.navy, w: clamp(r * 0.22, 10, 26), p: L < 0.5 ? 0.45 : 0.35, angle: ang + 10, register: 0.2, rows: 10, boil: 0.05 })
  if (L < 0.1) {
    if (R() < 0.35) k.wax(arc(x, y, r * 0.8, -2.4, -0.9, 8, r * sq * 0.8), { color: C.dusk, w: r * 0.16, p: 0.3, boil: 0.05 })
    return
  }
  const lit = L > 0.55 ? [C.butter, C.ivory, C.mist] : L > 0.3 ? [C.ivory, C.mist, C.stone] : [C.mist, C.stone, C.slate]
  k.scribble(dense(blob(x + tx * r * 0.4, y + ty * r * 0.34, r * 0.6, r * sq * 0.5, R, { n: 8, wob: 0.1 }), true, 10), { color: lit[2], w: clamp(r * 0.22, 8, 22), p: 0.35 + 0.5 * L, angle: ang - 20, register: 0.2, rows: 10, boil: 0.05 })
  const span = 0.8 + 0.7 * L
  k.wax(arc(x, y, r * 0.8, toward - span, toward + span, 12, r * sq * 0.8), { color: lit[1], w: r * (0.16 + 0.2 * L), p: 0.2 + 0.8 * L, boil: 0.05 })
  if (L > 0.22) k.wax(arc(x, y, r * 0.93, toward - span * 0.8, toward + span * 0.75, 12, r * sq * 0.93), { color: lit[0], w: Math.max(4, r * (0.05 + 0.06 * L)), p: 0.2 + 0.8 * L, boil: 0.05 })
}

function mass(k, R, at, br, m) {
  const [cx, cy] = m.c
  const [rx, ry] = m.r
  const puffs = []
  let guard = 0
  while (puffs.length < m.n && guard++ < m.n * 30) {
    const a = R() * TAU
    const d = Math.sqrt(R())
    const x = cx + Math.cos(a) * rx * d
    const y = cy + Math.sin(a) * ry * d
    const r = lerp(m.rr[0], m.rr[1], R())
    if (m.base != null && y + r * 0.6 > m.base) continue
    if (Math.hypot(x - at[0], y - at[1]) < br + r * 0.9) continue
    puffs.push([x, y, r])
  }
  puffs.sort((p, q) => lightAt(at, p[0], p[1]) - lightAt(at, q[0], q[1]))
  for (const [x, y, r] of puffs) puff(k, R, at, x, y, r, m)
}

function curtains(k, R, list) {
  for (const [x0, x1, y0, y1, color, p] of list) {
    const n = Math.max(2, Math.round((x1 - x0) / 11))
    for (let i = 0; i < n; i++) {
      const x = lerp(x0, x1, (i + R()) / n)
      const top = y0 + R() * 18
      const len = (y1 - y0) * (0.75 + 0.35 * R())
      const edge = Math.sin(Math.PI * (i + 0.5) / n)
      k.wax([[x, top], [x - len * 0.16, top + len * 0.5], [x - len * 0.36, top + len]], { color, w: 7 + R() * 12, p: p * (0.45 + 0.55 * edge) * (0.7 + 0.5 * R()), hand: 0.4, boil: 0.08 })
    }
  }
}

export function stormSky(k, at, br) {
  const R = rng('monsoon-sky')
  bands(k, -900, 900, [
    { y0: -880, y1: -540, color: C.navy, w: 70, p: 1.0, len: 560 },
    { y0: -560, y1: -300, color: C.navy, w: 60, p: 0.95, len: 520 },
    { y0: -320, y1: -110, color: GLOOM, w: 54, p: 0.95, len: 460 },
    { y0: -130, y1: 0, color: C.slate, w: 44, p: 0.95, len: 420 },
    { y0: -14, y1: 64, color: C.stone, w: 34, p: 0.95, len: 380 },
    { y0: 50, y1: 160, color: C.dusk, w: 40, p: 0.9, len: 420 }
  ])
  bands(k, -900, 900, [
    { y0: -40, y1: 56, color: C.mist, w: 26, p: 0.5, len: 300, n: 4 },
    { y0: -880, y1: -380, color: C.black, w: 70, p: 0.28, len: 600 }
  ])
  const g = (rx, ry, color, w, p, angle) => k.scribble(dense(blob(at[0], at[1] + 8, rx, ry, R, { n: 11, wob: 0.07 }), true, 10), { color, w, p, angle, register: 0.15, rows: 26, boil: 0.06 })
  g(310, 250, C.stone, 40, 0.75, 14)
  g(255, 215, C.mist, 34, 0.95, -22)
  g(205, 186, C.ivory, 30, 1.05, 34)
  g(160, 156, C.butter, 28, 1.08, -10)
  g(120, 118, C.ivory, 24, 0.85, 56)
  for (const m of MASSES) mass(k, R, at, br, m)
  curtains(k, R, [
    [-860, -640, 0, 150, C.slate, 0.55],
    [-600, -470, 4, 150, C.stone, 0.5],
    [-430, -330, 12, 150, C.slate, 0.45],
    [330, 470, 14, 150, C.stone, 0.5],
    [520, 700, 10, 150, C.slate, 0.55],
    [740, 880, 6, 150, C.stone, 0.45],
    [-220, -150, 22, 120, C.stone, 0.32],
    [170, 240, 26, 120, C.stone, 0.32]
  ])
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1
    const x = side * (200 + R() * 640)
    const y = -40 + R() * 70
    const len = 120 + R() * 220
    k.wax([[x + len / 2, y - 6], [x, y + (R() - 0.5) * 6], [x - len / 2, y + 4]], { color: R.pick([C.slate, GLOOM, C.dusk]), w: 10 + R() * 12, p: 0.6 + 0.3 * R(), hand: 0.6, boil: 0.08 })
  }
}

export function breakVeil(S, at, br) {
  const { ink: v, rig } = S.puppet('veil', {
    rho: 1,
    veil: true,
    undraw: [0.14, 0.58],
    animate: (t, r) => {
      r.set('swirl', { rot: -t * 0.03 })
      r.set('drift', { tx: 7 * Math.sin(t * 0.23) })
    }
  })
  const R = rng('monsoon-veil')
  const [x, y] = at
  rig.bone('swirl', { at })
  rig.bone('drift', { at })
  v.bind(rig.rigid('swirl'), () => {
    v.scribble(ellipse(x, y, br + 4, br + 4, 30), { color: C.butter, w: 30, p: 1.12, angle: 18, register: 0, rows: 30, boil: 0.1 })
    v.wax(spiral(x - 6, y + 6, br - 10, 3.0, { inward: true, core: 0.08, start: R() * 6 }), { color: C.ivory, w: 28, p: 0.8, hand: 1.4, boil: 0.15 })
    v.scribble(dense(blob(x - 14, y + 14, 46, 42, R, { n: 9, wob: 0.12 }), true, 8), { color: C.ivory, w: 18, p: 1.1, angle: -30, register: 0.2, rows: 12, boil: 0.15 })
  })
  v.bind(rig.rigid('drift'), () => {
    const wisps = [
      [2.5, 0.34, 0.52, 30, C.stone, C.dusk],
      [-0.25, 0.3, 0.6, 26, C.mist, C.slate],
      [1.2, 0.26, 0.66, 22, C.stone, C.dusk]
    ]
    for (const [a, turns, core, w, color, dark] of wisps) {
      const pts = spiral(x, y, br + 4, turns, { inward: true, core, start: a })
      v.wax(pts, { color, w, p: 0.6, hand: 1.5, boil: 0.2 })
      v.wax(pts.map((q) => [x + (q[0] - x) * 1.05, y + (q[1] - y) * 1.05]).slice(0, -2), { color: dark, w: w * 0.45, p: 0.5, hand: 1.5, boil: 0.2 })
      v.wax(pts.map((q) => [x + (q[0] - x) * 0.92, y + (q[1] - y) * 0.92]), { color: C.ivory, w: 5, p: 0.85, hand: 1.5, boil: 0.2 })
    }
  })
  return rig
}

export function breakRim(S, at, br) {
  const k = S.layer('rim', { rho: 1 })
  const R = rng('monsoon-rim')
  const [cx, cy] = at
  let a = R() * TAU
  const end = a + TAU + 0.2
  while (a < end) {
    const span = 0.4 + 0.5 * R()
    const r = br + 5 + (R() - 0.35) * 5
    k.wax(arc(cx, cy, r, a, a + span, 10), { color: C.butter, w: 9 + 5 * R(), p: 1.0, hand: 1.1, boil: 0.1 })
    a += span * (0.75 + 0.2 * R())
  }
  a = R() * TAU
  while (a < end + 1) {
    const span = 0.25 + 0.5 * R()
    k.wax(arc(cx, cy, br + 9 + 3 * R(), a, a + span, 9), { color: R() < 0.5 ? C.ivory : C.mist, w: 4 + 3 * R(), p: 0.85, hand: 1.2, boil: 0.1 })
    a += span + 0.3 + 0.6 * R()
  }
  contour(k, ellipse(cx, cy, br + 3, br + 3, 36), { ink: 'light', p: 0.55, run: 7, gap: 5 })
  return k
}

export function bolt(seed, x0, y0, len, lean) {
  const R = rng('monsoon-bolt', seed)
  const main = [[x0, y0]]
  let x = x0
  let y = y0
  const n = 13
  for (let i = 1; i <= n; i++) {
    y += (len / n) * (0.7 + 0.6 * R())
    x += lean * (len / n) + (R() < 0.7 ? (i % 2 ? 1 : -1) : (i % 2 ? -1 : 1)) * (3 + 14 * R() * R() + 4 * R())
    main.push([x, y])
  }
  const forks = []
  for (const i of [3, 6, 9]) {
    const p = main[i]
    const dir = R() < 0.5 ? -1 : 1
    const f = [[p[0], p[1]]]
    let fx = p[0]
    let fy = p[1]
    const m = 3 + Math.floor(R() * 2)
    for (let j = 0; j < m; j++) {
      fy += (len / n) * (0.6 + 0.5 * R())
      fx += dir * (5 + R() * 9) + (j % 2 ? 4 : -4)
      f.push([fx, fy])
    }
    forks.push({ at: i / n, pts: f })
  }
  return { main, forks }
}

function at(pts, u) {
  const n = pts.length - 1
  const f = clamp(u) * n
  const i = Math.min(n - 1, Math.floor(f))
  const t = f - i
  return [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)]
}

export function seg(pts, a, b) {
  if (b - a < 0.02) return null
  const n = pts.length - 1
  const out = [at(pts, a)]
  for (let i = 1; i < n; i++) if (i / n > a && i / n < b) out.push(pts[i])
  out.push(at(pts, b))
  return out
}

export function lightning(k, t, o) {
  const period = o.period ?? 7
  const u = (((t - (o.offset ?? 0)) % period) + period) % period
  const strike = Math.floor((t - (o.offset ?? 0)) / period)
  const spots = o.spots
  const spot = spots[((strike % spots.length) + spots.length) % spots.length]
  const on = smooth(0, 0.22, u)
  const off = smooth(0.5, 1.05, u)
  const patch = smooth(0, 0.18, u) * (1 - smooth(0.4, 1.3, u))
  if (patch > 0.01) {
    const R = rng('monsoon-patch', spot[0])
    for (let i = 0; i < 5; i++) {
      const cx = spot[0] + (R() - 0.5) * 90
      const cy = spot[1] - 14 - R() * 40
      const r = 26 + 26 * R()
      k.wax(arc(cx, cy, r, 0.2, 2.9, 8, r * 0.5), { color: i % 2 ? C.mist : C.ivory, w: 10 + 8 * R(), p: (0.22 + 0.16 * R()) * patch, seed: 11 + i, boil: 0.3 })
    }
  }
  if (u > 1.1) return
  const B = bolt(strike, spot[0], spot[1], spot[2], spot[3])
  const show = (pts, a, b, seed, w, ink) => {
    const s = seg(pts, a, b)
    if (!s) return
    if (ink === 'wax') k.wax(s, { color: C.ivory, w, p: 0.85, hand: 0.2, seed, boil: 0.3 })
    else k.pen(s, { ink, w, p: 1, hand: 0.2, seed, boil: 0.3 })
  }
  show(B.main, off, on, 21, 5.5, 'wax')
  show(B.main, off, on, 22, 3.2, 'white')
  B.forks.forEach((f, i) => show(f.pts, clamp((off - f.at) / (1 - f.at)), clamp((on - f.at) / (1 - f.at)), 30 + i, 2.4, 'white'))
}
