import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth, ease } from '../engine/rng.js'
import { ellipse, dense, blob, arc, spline } from '../engine/geom.js'
import { bands, streak, contour } from '../kit/paint.js'
import { bush } from '../kit/plants.js'
import { coat, tint, blinkAt } from '../kit/beast.js'
import { dragonfly } from '../kit/bugs.js'
import { bough, spray } from '../kit/feather-ginkgo.js'
import { archie, archieEye } from '../kit/feather-archie.js'
import { flock, FEET as FOOT, GRIP } from '../kit/feather-flock.js'

const AT = [16, -80]
const ER = 70
const R0 = rng('feather-hole')
const hole = ellipse(AT[0], AT[1], ER + 1, ER + 1, 44).map((p, i) => {
  const k = 1 + 0.008 * Math.sin(i * 1.9) + 0.006 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})
const HORIZON = -8
const SUN = [-392, HORIZON - 40]
const SUNR = 44
const TREE_A = 272
const TREE_B = 520
const GS = 0.8
const FEET = FOOT * GS
const LOOP = 12

function sky(S) {
  const k = S.layer('sky', { rho: 0.2 })
  const R = rng('feather-sky')
  const row = (y0, y1, color, p, w, o = {}) => ({ y0, y1, color, p, w, len: o.len ?? 520, sag: o.sag ?? 7, tilt: o.tilt ?? 6, n: o.n })
  bands(k, -1080, 1080, [
    row(-1000, -640, C.sky, 0.9, 72),
    row(-700, -470, C.mist, 0.95, 60),
    row(-600, -420, C.sky, 0.4, 48),
    row(-500, -330, C.ivory, 0.85, 50),
    row(-430, -300, C.mist, 0.45, 44),
    row(-360, -230, C.rose, 0.5, 44),
    row(-330, -190, C.peach, 0.75, 42),
    row(-250, -150, C.rose, 0.42, 36),
    row(-210, -110, C.peach, 0.85, 38),
    row(-140, -70, C.butter, 0.75, 34),
    row(-110, -40, C.peach, 0.4, 30),
    row(-80, 30, C.butter, 0.9, 30),
    row(-50, 30, C.ivory, 0.7, 26)
  ])
  for (let i = 0; i < 14; i++) {
    const y = SUN[1] - 30 + (i - 7) * 7 + (R() - 0.5) * 4
    const half = (210 - Math.abs(i - 7) * 22) * (0.7 + 0.5 * R())
    const cx = SUN[0] + (R() - 0.5) * 60
    k.wax([[cx - half, y + (R() - 0.5) * 3], [cx, y], [cx + half, y + (R() - 0.5) * 3]], { color: i % 3 === 0 ? C.ivory : C.butter, w: 9 + R() * 6, p: 0.55 + 0.25 * R(), hand: 0.6 })
  }
  coat(k, ellipse(SUN[0], SUN[1], SUNR, SUNR, 28), { color: C.butter, w: 16, angle: 4 })
  k.wax(spiralRing(SUN[0], SUN[1], SUNR * 0.62), { color: C.ivory, w: 16, p: 1.05, hand: 0.8 })
  const clouds = [
    [SUN[0] - 30, SUN[1] + 10, 320, C.peach, 3, 4],
    [-150, -170, 280, C.rose, 4, 7],
    [-470, -150, 220, C.rose, 4, 7],
    [100, -230, 300, C.rose, 5, 8],
    [420, -190, 260, C.peach, 4, 7],
    [-300, -250, 340, C.peach, 5, 8],
    [-640, -260, 260, C.rose, 4, 7],
    [560, -300, 300, C.rose, 5, 8],
    [-40, -340, 400, C.mist, 5, 9],
    [-500, -420, 360, C.mist, 5, 9],
    [380, -470, 380, C.sky, 5, 9],
    [-160, -580, 420, C.sky, 5, 10],
    [560, -640, 360, C.sky, 5, 10]
  ]
  for (const [x, y, len, under, n, h] of clouds) streak(k, x, y, len, { color: C.ivory, under, n, h, p: 0.85 })
  for (let i = 0; i < 18; i++) {
    const x = -1000 + R() * 2000
    const y = -290 + R() * 250
    k.wax([[x - 60 - R() * 90, y], [x, y - 1.5], [x + 60 + R() * 90, y + 1]], { color: R() < 0.4 ? C.rose : R() < 0.5 ? C.butter : C.ivory, w: 4 + R() * 3, p: 0.5, hand: 0.6 })
  }
  return k
}

function spiralRing(cx, cy, r) {
  const pts = []
  for (let i = 0; i <= 40; i++) {
    const t = i / 40
    const a = t * TAU * 2.2
    const rr = r * (1 - 0.8 * t)
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9])
  }
  return pts
}

function farIslet(k, x, y, w, R, o = {}) {
  const color = o.color ?? C.dusk
  const top = []
  const n = 7
  for (let i = 0; i <= n; i++) {
    const u = i / n
    top.push([x - w / 2 + u * w, y - Math.sin(Math.PI * u) * (5 + R() * 5) * (o.h ?? 1)])
  }
  k.scribble([...spline(top, false, 6), [x + w / 2, y + 3], [x - w / 2, y + 3]], { color, w: 6, p: 1.0, angle: 3, register: 0.2 })
  const trees = o.trees ?? 3
  for (let i = 0; i < trees; i++) {
    const tx = x + (R() - 0.5) * w * 0.66
    const h = 8 + R() * 14
    const b = dense(blob(tx, y - h, 6 + R() * 4, 3 + R() * 2, R, { n: 6, wob: 0.2 }), true, 4)
    k.wax([[tx, y - 3], [tx + (R() - 0.5) * 3, y - h]], { color, w: 2.6, p: 0.9, hand: 0.3 })
    k.scribble(b, { color: R() < 0.5 ? color : C.slate, w: 4.5, p: 0.95, register: 0.2 })
  }
  k.wax([[x - w * 0.56, y + 5], [x, y + 6], [x + w * 0.56, y + 5]], { color: C.ivory, w: 3.2, p: 0.85, hand: 0.5 })
}

function sea(S) {
  const k = S.layer('sea', { rho: 0.4 })
  const R = rng('feather-sea')
  const H = HORIZON
  bands(k, -1080, 1080, [
    { y0: H, y1: H + 20, color: C.mist, p: 1.0, w: 14, len: 300, sag: 2, tilt: 2 },
    { y0: H + 12, y1: H + 60, color: C.sky, p: 0.7, w: 20, len: 320, sag: 3, tilt: 3 },
    { y0: H + 40, y1: H + 170, color: C.lagoon, p: 0.95, w: 30, len: 380, sag: 5, tilt: 4 },
    { y0: H + 150, y1: H + 340, color: C.lagoon, p: 1.02, w: 40, sag: 7, tilt: 5 },
    { y0: H + 300, y1: H + 560, color: C.teal, p: 0.9, w: 50 },
    { y0: H + 520, y1: 1000, color: C.teal, p: 0.98, w: 60 }
  ])
  for (let i = 0; i < 30; i++) {
    const y = H + 50 + Math.pow(R(), 1.3) * 560
    const x = -1000 + R() * 2000
    const len = 90 + R() * 220
    k.wax([[x - len / 2, y + (R() - 0.5) * 4], [x, y], [x + len / 2, y + (R() - 0.5) * 4]], { color: R() < 0.55 ? C.teal : C.lagoon, w: 9 + (y - H) * 0.03 + R() * 8, p: 0.5 + 0.2 * R(), hand: 0.7 })
  }
  for (let i = 0; i < 24; i++) {
    const y = H + 24 + Math.pow(R(), 1.5) * 420
    const x = -1000 + R() * 2000
    const len = 60 + R() * 150
    k.wax([[x - len / 2, y], [x, y + (R() - 0.5) * 3], [x + len / 2, y]], { color: R() < 0.7 ? C.mist : C.ivory, w: 5 + R() * 6, p: 0.5 + 0.25 * R(), hand: 0.6 })
  }
  for (let i = 0; i < 24; i++) {
    const y = H + 5 + i * 7.5 + R() * 4
    const half = (96 - Math.abs(i - 4) * 3.4) * (0.45 + R() * 0.55)
    const cx = SUN[0] + (R() - 0.5) * 30 + Math.sin(i * 1.7) * 8
    k.wax([[cx - half, y], [cx, y + (R() - 0.5) * 2], [cx + half, y]], { color: i % 3 === 0 ? C.ivory : i % 3 === 1 ? C.butter : C.peach, w: 5.5, p: 0.9, hand: 0.6 })
  }
  farIslet(k, -760, H + 1, 170, R, { color: C.slate, trees: 5, h: 1.6 })
  farIslet(k, -560, H + 3, 80, R, { trees: 2 })
  farIslet(k, -170, H + 2, 120, R, { trees: 4, h: 1.2 })
  farIslet(k, 120, H + 3, 90, R, { trees: 3 })
  farIslet(k, 380, H + 2, 110, R, { trees: 3, h: 1.3 })
  farIslet(k, 800, H + 5, 140, R, { trees: 4 })
  for (let i = 0; i < 16; i++) {
    const x = -900 + R() * 1800
    const y = H + 10 + Math.pow(R(), 2) * 220
    k.pen([[x, y], [x + 14 + R() * 30, y + (R() - 0.5) * 2]], { ink: 'light', w: 2.2, p: 0.4, hand: 0.3 })
  }
  return k
}

function islet(k, cx, cy, rx, ry, R, o = {}) {
  const shallows = dense(blob(cx + rx * 0.06, cy + ry * 1.5, rx * 1.5, ry * 3.2, R, { n: 11, wob: 0.14 }), true, 10)
  k.scribble(shallows, { color: C.mist, w: 20, p: 0.85, angle: 2, register: 0.3 })
  k.scribble(dense(blob(cx, cy + ry * 1.3, rx * 1.2, ry * 2.1, R, { n: 11, wob: 0.12 }), true, 10), { color: C.lagoon, w: 12, p: 0.4, angle: -3, register: 0.3, coverage: 0.8 })
  for (let i = 0; i < 9; i++) {
    const a = R() * TAU
    const d = 1.1 + R() * 0.3
    const px = cx + Math.cos(a) * rx * d
    const py = cy + ry * 1.5 + Math.sin(a) * ry * 2.6 * d * 0.8
    k.wax([[px - 5 - R() * 6, py], [px + 5 + R() * 6, py + (R() - 0.5) * 2]], { color: R() < 0.5 ? C.rose : C.peach, w: 5 + R() * 3, p: 0.75, hand: 0.4 })
  }
  const top = []
  const n = 12
  for (let i = 0; i <= n; i++) {
    const u = i / n
    top.push([cx - rx + u * 2 * rx, cy - Math.sin(Math.PI * u) * ry * (0.8 + 0.4 * R())])
  }
  const sand = [...spline(top, false, 8), [cx + rx * 0.96, cy + ry * 0.7], [cx, cy + ry * 1.05], [cx - rx * 0.96, cy + ry * 0.7]]
  coat(k, sand, { color: C.sand, w: 10, angle: 2 })
  tint(k, sand, C.peach, { w: 8, p: 0.6, angle: -6, coverage: 0.8 })
  k.wax([[cx - rx * 0.96, cy + ry * 0.8], [cx - rx * 0.3, cy + ry * 1.15], [cx + rx * 0.4, cy + ry * 1.1]], { color: C.ivory, w: 5, p: 1, hand: 0.6 })
  k.wax([[cx + rx * 0.2, cy + ry * 0.55], [cx + rx * 0.9, cy + ry * 0.5]], { color: C.clay, w: 5, p: 0.5, hand: 0.6 })
  const tufts = o.tufts ?? 5
  for (let i = 0; i < tufts; i++) {
    const u = (i + 0.5) / tufts + (R() - 0.5) * 0.1
    const x = cx - rx * 0.8 + u * rx * 1.6
    if (o.skip != null && o.skip.some((s) => Math.abs(x - s) < 26)) continue
    bush(k, x, cy - Math.sin(Math.PI * u) * ry * 0.7 + 3, 9 + R() * 9, { colors: [C.deep, C.pine, C.leaf], n: 3, p: 0.9, amp: 1.5 })
  }
  contour(k, top, { ink: 'blue', p: 0.4, w: 2.3, run: 8, gap: 7 })
}

function clump(k, x, y, r, R, o = {}) {
  k.sway({ root: [x, y + r], height: r * 3, amp: o.amp ?? 2, phase: R() }, () => {
    const n = o.n ?? 4
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R()
      const d = i === 0 ? 0 : r * 0.55
      const px = x + Math.cos(a) * d * 1.3
      const py = y + Math.sin(a) * d * 0.6
      const pr = r * (0.55 + 0.25 * R())
      const b = dense(blob(px, py, pr * 1.25, pr * 0.78, R, { n: 8, wob: 0.18 }), true, 7)
      const col = [C.moss, C.deep, C.leaf][i % 3]
      if (o.solid) coat(k, b, { color: col, w: clamp(pr * 0.5, 6, 14), angle: -20 + 40 * R() })
      else k.scribble(b, { color: col, w: clamp(pr * 0.5, 6, 16), p: 0.95, angle: -30 + 60 * R(), register: 0.3 })
    }
    for (let i = 0; i < (o.fans ?? 6); i++) {
      const a = Math.PI * 0.85 + R() * Math.PI * 1.3
      const px = x + Math.cos(a) * r * 1.05
      const py = y + Math.sin(a) * r * 0.62
      const s = r * (0.3 + 0.12 * R())
      const fa = a + (R() - 0.5) * 0.6
      const L = [px + Math.cos(fa) * s, py + Math.sin(fa) * s]
      k.wax([[px, py], L], { color: C.moss, w: 2.4, p: 0.8, hand: 0.2 })
      k.wax(arc(L[0], L[1], s * 0.42, fa - 0.9, fa + 0.9, 4), { color: R() < 0.5 ? C.butter : C.leaf, w: s * 0.5, p: 0.95, hand: 0.3 })
    }
    k.wax(arc(x - r * 0.25, y - r * 0.15, r * 0.85, Math.PI * 1.05, Math.PI * 1.5, 5, r * 0.5), { color: C.butter, w: 4.5, p: 0.75, hand: 0.6 })
    if (o.light) k.wax(arc(x - r * 0.4, y - r * 0.1, r * 0.7, Math.PI * 1.0, Math.PI * 1.35, 4, r * 0.45), { color: C.ivory, w: 3, p: 0.6, hand: 0.6 })
  })
}

const LIMBS = {
  run: { y: -112, x0: TREE_A + 6, x1: TREE_A + 104, rise: 8, w: 9 },
  low: { y: -4, x0: TREE_A + 6, x1: TREE_A + 96, rise: 4, w: 9 },
  land: { y: -36, x0: TREE_B - 6, x1: TREE_B - 56, rise: 3, w: 9 }
}
const limbPts = (L) => [
  [L.x0, L.y],
  [lerp(L.x0, L.x1, 0.5), L.y - L.rise * 0.5 + 2.2],
  [L.x1, L.y - L.rise]
]
const limbTop = (L, x) => {
  const u = clamp((x - L.x0) / (L.x1 - L.x0))
  return L.y - L.rise * u + 2.2 * Math.sin(Math.PI * u) - lerp(L.w * 0.5, 2.4, u)
}
const standY = (L, x) => limbTop(L, x) - FEET

function tree(k, x, base, top, R, o = {}) {
  const lean = o.lean ?? 0
  const trunk = [
    [x - lean * 0.6, base + 6],
    [x, lerp(base, top, 0.26)],
    [x + lean * 0.2, lerp(base, top, 0.52)],
    [x + lean * 1.1, lerp(base, top, 0.8)],
    [x + lean, top]
  ]
  const tx = (y) => {
    const u = clamp((y - base) / (top - base))
    return x + lean * (u < 0.52 ? lerp(0, 0.2, u / 0.52) : lerp(0.2, 1.05, (u - 0.52) / 0.48))
  }
  for (const L of o.back ?? []) {
    const x0 = tx(L.y)
    const pts = [
      [x0, L.y],
      [x0 + L.dx * 0.5, L.y - L.rise * 0.2 + 5],
      [x0 + L.dx, L.y - L.rise]
    ]
    bough(k, pts, 8, 4, { color: C.umber, shade: C.bark, light: null, pen: false })
    clump(k, x0 + L.dx, L.y - L.rise - 4, L.r ?? 24, R, { light: L.dx < 0 })
  }
  bough(k, trunk, o.w ?? 18, 6, { color: C.umber, shade: C.bark, light: C.peach, bark: 0.4, seg: 4, pen: false })
  contour(k, trunk.slice(0, 3).map((p, i) => [p[0] + lerp(9, 6, i / 2), p[1]]), { ink: 'blue', p: 0.3, w: 2.2, run: 4, gap: 10 })
  for (const L of o.limbs ?? []) bough(k, limbPts(L), L.w, 4.5, { color: C.umber, shade: C.bark, light: C.peach, seg: 3, pen: false })
  const cx = x + lean
  const n = 8
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const a = Math.PI + t * Math.PI
    const len = (o.crown ?? 90) * (0.75 + 0.4 * R())
    const tip = [cx + Math.cos(a) * len, top + Math.sin(a) * len * 0.5 + len * 0.26 * Math.abs(Math.cos(a))]
    const mid = [cx + Math.cos(a) * len * 0.55, top + Math.sin(a) * len * 0.48 - len * 0.06]
    k.wax([[cx, top], mid, tip], { color: C.bark, w: 5, p: 0.85, hand: 0.5 })
    clump(k, tip[0], tip[1], 20 + R() * 9, R, { fans: 3, light: t < 0.5 })
  }
}

function islets(S) {
  const k = S.layer('islets', { rho: 0.6 })
  const R = rng('feather-islets')
  islet(k, -560, 58, 130, 12, R, { tufts: 4 })
  islet(k, -230, 22, 110, 10, R, { tufts: 3 })
  islet(k, TREE_A + 40, 52, 170, 15, R, { tufts: 6, skip: [TREE_A] })
  islet(k, TREE_B + 40, 34, 150, 13, R, { tufts: 5, skip: [TREE_B] })
  islet(k, 820, 60, 150, 14, R, { tufts: 5 })
  tree(k, TREE_A, 48, -430, R, {
    lean: -10,
    limbs: [LIMBS.run, LIMBS.low],
    back: [
      { y: -236, dx: -84, rise: 16, r: 26 },
      { y: -320, dx: -72, rise: 18, r: 24 },
      { y: -250, dx: 86, rise: 20, r: 24 },
      { y: -372, dx: 60, rise: 18, r: 20 }
    ]
  })
  tree(k, TREE_B, 30, -400, R, {
    lean: 12,
    limbs: [LIMBS.land],
    back: [
      { y: -190, dx: 96, rise: 16, r: 26 },
      { y: -110, dx: 84, rise: 12, r: 24 },
      { y: -262, dx: -84, rise: 18, r: 24 },
      { y: -336, dx: 64, rise: 20, r: 20 }
    ]
  })
  return k
}

function treeFront(S) {
  const k = S.layer('clumps', { rho: 0.6 })
  const R = rng('feather-clumps')
  clump(k, TREE_A + 2, LIMBS.run.y - 12, 36, R, { solid: true, n: 6, fans: 8, light: true })
  clump(k, TREE_A + 2, LIMBS.low.y - 12, 34, R, { solid: true, n: 6, fans: 7, light: true })
  clump(k, TREE_B - 2, LIMBS.land.y - 12, 36, R, { solid: true, n: 6, fans: 8, light: true })
  return k
}

const CRAB_PATHS = [
  { pts: [[-760, 196], [-640, 206], [-520, 232], [-420, 246], [-330, 280]], period: 52, phase: 0.36 },
  { pts: [[-360, 196], [-440, 214], [-530, 262], [-640, 290], [-740, 322]], period: 66, phase: 0.62 },
  { pts: [[-420, 520], [-260, 500], [-80, 530], [100, 520], [260, 560]], period: 58, phase: 0.2 }
]

function sandbar(k, poly, R, o = {}) {
  const wet = dense(poly, true, 10).map((p) => [p[0] + (R() - 0.5) * 6, p[1] + 10])
  k.scribble(wet, { color: C.mist, w: 18, p: 0.9, angle: 3, register: 0.3 })
  const sand = dense(poly, true, 10)
  coat(k, sand, { color: C.sand, w: 18, angle: 4 })
  tint(k, sand, C.peach, { w: 14, p: 0.55, angle: -5, coverage: 0.8 })
  tint(k, sand, C.ivory, { w: 12, p: 0.45, angle: 9, coverage: 0.5 })
  const [x0, y0, x1, y1] = [Math.min(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[1]))]
  for (let i = 0; i < (o.shine ?? 10); i++) {
    const x = lerp(x0, x1, R())
    const y = lerp(y0 + (y1 - y0) * 0.4, y1, R())
    const len = 30 + R() * 60
    k.wax([[x - len / 2, y], [x, y + (R() - 0.5) * 2], [x + len / 2, y]], { color: R() < 0.4 ? C.butter : R() < 0.5 ? C.ivory : C.mist, w: 4 + R() * 3, p: 0.7, hand: 0.5 })
  }
  for (let i = 0; i < (o.ripples ?? 26); i++) {
    const x = lerp(x0 + 30, x1 - 30, R())
    const y = lerp(y0 + 14, y1 - 10, R())
    const pts = dense(poly, true, 30)
    let ok = false
    for (let j = 0, m = pts.length - 1; j < pts.length; m = j++) if (pts[j][1] > y !== pts[m][1] > y && x < ((pts[m][0] - pts[j][0]) * (y - pts[j][1])) / (pts[m][1] - pts[j][1]) + pts[j][0]) ok = !ok
    if (!ok) continue
    k.pen(arc(x, y + 6, 14 + R() * 8, Math.PI * 1.2, Math.PI * 1.8, 5, 5), { ink: 'sepia', w: 2, p: 0.26, hand: 0.4 })
  }
  for (let i = 0; i < (o.shells ?? 4); i++) {
    const x = lerp(x0 + 40, x1 - 40, R())
    const y = lerp(y0 + 20, y1 - 16, R())
    const b = dense(blob(x, y, 5 + R() * 4, 3 + R() * 2, R, { n: 6, wob: 0.2 }), true, 4)
    k.scribble(b, { color: R() < 0.5 ? C.ivory : C.rose, w: 4, p: 0.9, register: 0.2 })
    k.pen(b, { closed: true, ink: 'sepia', w: 2, p: 0.4 })
  }
  for (let i = 0; i < (o.pools ?? 2); i++) {
    const x = lerp(x0 + 60, x1 - 60, R())
    const y = lerp(y0 + 30, y1 - 20, R())
    const pool = dense(blob(x, y, 26 + R() * 20, 6 + R() * 3, R, { n: 8, wob: 0.15 }), true, 6)
    k.scribble(pool, { color: C.mist, w: 7, p: 1.0, angle: 2, register: 0 })
    k.wax([[x - 14, y - 1], [x + 8, y - 1]], { color: C.butter, w: 3, p: 0.9, hand: 0.3 })
    k.pen(pool.slice(0, Math.ceil(pool.length / 2)), { ink: 'sepia', w: 2, p: 0.32 })
  }
}

function flat(S) {
  const k = S.layer('flat', { rho: 0.8 })
  const R = rng('feather-flat')
  const top = [
    [-920, 150],
    [-720, 158],
    [-560, 150],
    [-430, 164],
    [-320, 184],
    [-250, 214],
    [-226, 250]
  ]
  const bot = [
    [-250, 286],
    [-340, 306],
    [-470, 318],
    [-640, 336],
    [-920, 352]
  ]
  sandbar(k, [...spline(top, false, 14), ...spline(bot, false, 14)], R, { shine: 12, ripples: 34, shells: 6, pools: 2 })
  k.wax(spline(top, false, 14).map((p) => [p[0], p[1] - 3]), { color: C.ivory, w: 5, p: 0.95, hand: 0.6 })
  contour(k, bot.slice().reverse(), { ink: 'blue', p: 0.4, w: 2.4, run: 9, gap: 7 })
  sandbar(k, [[-640, 470], [-420, 440], [-160, 448], [120, 470], [380, 500], [520, 560], [360, 640], [-80, 660], [-520, 640], [-700, 560]], R, { shine: 12, ripples: 40, shells: 5, pools: 3 })
  for (let i = 0; i < 6; i++) {
    const x = -560 + i * 190 + (R() - 0.5) * 60
    k.wax([[x - 30, 690 + R() * 30], [x + 40, 694 + R() * 30]], { color: C.lagoon, w: 8, p: 0.6, hand: 0.6 })
  }
  return k
}

function crabs(S) {
  const paths = CRAB_PATHS.map((c) => {
    const pts = spline(c.pts, false, 5)
    const acc = [0]
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    return { ...c, path: pts, acc, L: acc[acc.length - 1] }
  })
  const at = (c, s) => {
    const d = clamp(s, 0, c.L)
    let i = 1
    while (i < c.acc.length - 1 && c.acc[i] < d) i++
    const a = c.path[i - 1]
    const b = c.path[i]
    const t = (d - c.acc[i - 1]) / (c.acc[i] - c.acc[i - 1] || 1)
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2(b[1] - a[1], b[0] - a[0])]
  }
  S.live('crabs', { rho: 0.8 }, (k, t) => {
    paths.forEach((c, ci) => {
      const u = (t / c.period + c.phase) % 1
      const s = u * c.L
      const step = 10
      const first = Math.ceil(Math.max(0, s - 190) / step)
      const last = Math.floor((s - 12) / step)
      for (let j = first; j <= last; j++) {
        const d = j * step
        const [x, y, a] = at(c, d)
        const fade = clamp((d - (s - 190)) / 60)
        const nx = -Math.sin(a)
        const ny = Math.cos(a)
        const sd = ci * 1000 + j * 3
        for (const side of [-1, 1]) k.pen([[x + nx * side * 8, y + ny * side * 4.5], [x + nx * side * 11 - Math.cos(a) * 3, y + ny * side * 6]], { ink: 'sepia', w: 2, p: 0.55 * fade, hand: 0, boil: 0, seed: sd + (side > 0 ? 1 : 2) })
        if (j % 2 === 0) k.pen([[x, y], [x + Math.cos(a) * 9, y + Math.sin(a) * 9 * 0.6]], { ink: 'sepia', w: 2, p: 0.34 * fade, hand: 0.3, boil: 0, seed: sd })
      }
      const show = smooth(0, 0.05, u) * (1 - smooth(0.95, 1, u))
      if (show < 0.1) return
      const [x, y, a] = at(c, s)
      const wob = Math.sin(t * 5 + ci) * 0.06
      const ca = Math.cos(a + wob)
      const sa = Math.sin(a + wob)
      const M = (px, py) => [x + (px * ca - py * sa) * show, y + (px * sa + py * ca) * 0.62 * show - 3]
      const shell = []
      for (let i = 0; i <= 12; i++) {
        const th = -Math.PI * 0.62 + (i / 12) * Math.PI * 1.24
        shell.push(M(Math.cos(th) * 15, Math.sin(th) * 15))
      }
      shell.push(M(-12, 9), M(-22, 5), M(-22, -5), M(-12, -9))
      k.scribble(shell, { color: C.umber, w: 7, p: 1.15, angle: 20, register: 0, gap: 4, rows: 30, seed: 900 + ci, boil: 0.1 })
      k.wax([M(8, -7), M(13, 0), M(8, 7)], { color: C.clay, w: 3.4, p: 0.9, hand: 0.2, seed: 910 + ci, boil: 0.1 })
      k.pen(shell, { closed: true, ink: 'blue', w: 2.3, p: 0.62, hand: 0.3, seed: 920 + ci, boil: 0.2 })
      k.pen([M(-22, 0), M(-40, 0)], { ink: 'blue', w: 2.2, p: 0.62, hand: 0.1, seed: 930 + ci, boil: 0.2 })
      k.pen([M(-10, -8), M(-10, 8)], { ink: 'blue', w: 2, p: 0.4, hand: 0.2, seed: 940 + ci, boil: 0.2 })
      k.dot(...M(3, -8), 1.3, { ink: 'night', seed: 950 + ci, boil: 0 })
      k.dot(...M(3, 8), 1.3, { ink: 'night', seed: 960 + ci, boil: 0 })
    })
  })
}

function glide(tau, seed = 0) {
  const A = LIMBS.run
  const Bq = LIMBS.land
  const xs = A.x0 + 4
  const xe = A.x1 - 10
  const from = [xe, standY(A, xe)]
  const apex = [xe + 24, from[1] - 22]
  const landX = Bq.x1 + 14
  const land = [landX, standY(Bq, landX)]
  const endX = Bq.x0 - 4
  if (tau < 1.5) {
    const u = tau / 1.5
    const x = lerp(xs, xe, u)
    const ph = tau * 22 + seed
    return { x, y: standY(A, x) - Math.abs(Math.sin(ph)) * 2.6, rot: 0.08, spread: 0.18 + 0.16 * smooth(0.5, 1, u), beat: Math.sin(tau * 14), legA: 0.8 * Math.sin(ph), legB: -0.8 * Math.sin(ph), tail: -0.18 + 0.08 * Math.sin(ph), head: -0.06 }
  }
  if (tau < 1.78) {
    const k = ease.sine((tau - 1.5) / 0.28)
    return { x: xe, y: from[1] + 5 * k, sy: 1 - 0.18 * k, rot: -0.25 * k + 0.08 * (1 - k), spread: 0.34 + 0.2 * k, legA: -0.5 * k, legB: -0.3 * k, tail: -0.18 + 0.45 * k, head: -0.08 - 0.2 * k }
  }
  if (tau < 2) {
    const u = (tau - 1.78) / 0.22
    return { x: lerp(xe, apex[0], u), y: lerp(from[1] + 5, apex[1], ease.out(u)), rot: lerp(-0.25, -0.45, Math.sin(Math.PI * u)), spread: lerp(0.54, 1, u), beat: Math.cos(u * Math.PI * 2), legA: u, legB: 0.8 * u, tail: 0.27 * (1 - u), sy: lerp(0.82, 1.05, u) }
  }
  if (tau < 4.25) {
    const g = (tau - 2) / 2.25
    const flare = smooth(0.82, 1, g)
    const x = lerp(apex[0], land[0], g)
    const y = lerp(apex[1], land[1] - 8, Math.pow(g, 0.9)) + 10 * Math.sin(Math.PI * g) - 6 * flare
    return {
      x,
      y,
      rot: lerp(-0.16, 0.14, smooth(0, 0.2, g)) + 0.04 * Math.sin(tau * 5 + seed) - 0.65 * flare,
      spread: 1,
      beat: flare > 0 ? Math.cos(flare * Math.PI * 3) : 1 - 0.06 * (1 + Math.sin(tau * 9 + seed)),
      legA: lerp(1.1, -0.7, flare),
      legB: lerp(0.9, -0.9, flare),
      tail: 0.05 * Math.sin(tau * 4 + seed) + 0.3 * flare,
      head: 0.05 + 0.2 * flare
    }
  }
  if (tau < 4.55) {
    const u = (tau - 4.25) / 0.3
    return { x: land[0] + 4 * u, y: lerp(land[1] - 8, land[1], ease.out(u)) + 3 * Math.sin(Math.PI * u), rot: lerp(-0.5, 0.04, u), spread: 1 - u, beat: Math.cos(u * Math.PI * 3), sy: 1 - 0.16 * Math.sin(Math.PI * u), legA: -0.7 * (1 - u), legB: -0.9 * (1 - u), tail: 0.3 * (1 - u) }
  }
  if (tau < 5.7) {
    const u = (tau - 4.55) / 1.15
    const x = lerp(land[0] + 4, endX, ease.sine(u))
    const ph = tau * 20 + seed
    return { x, y: standY(Bq, x) - Math.abs(Math.sin(ph)) * 2, rot: 0.05, spread: 0.1, legA: 0.7 * Math.sin(ph), legB: -0.7 * Math.sin(ph), tail: -0.18 + 0.08 * Math.sin(ph), head: 0.04 }
  }
  return { hide: true }
}

function tumble(tau) {
  const A = LIMBS.run
  const Lw = LIMBS.low
  const xs = A.x0 + 4
  const xe = A.x1 - 10
  const from = [xe, standY(A, xe)]
  const apex = [xe + 12, from[1] - 30]
  const stall = [apex[0] + 30, apex[1] + 2]
  const gx = Lw.x1 - 14
  const grip = [gx, limbTop(Lw, gx) + 2]
  const hang = (rot) => [grip[0] - GRIP * GS * Math.cos(rot), grip[1] - GRIP * GS * Math.sin(rot)]
  const sx = gx - 10
  const stand = [sx, standY(Lw, sx)]
  if (tau < 1.5) {
    const u = tau / 1.5
    const x = lerp(xs, xe, u)
    const ph = tau * 24
    return { x, y: standY(A, x) - Math.abs(Math.sin(ph)) * 3, rot: 0.02, spread: 0.6 * smooth(0.1, 0.5, u), beat: Math.sin(tau * 30), legA: 0.9 * Math.sin(ph), legB: -0.9 * Math.sin(ph), tail: -0.28 + 0.12 * Math.sin(ph), head: -0.2 }
  }
  if (tau < 1.78) {
    const k = ease.sine((tau - 1.5) / 0.28)
    return { x: xe, y: from[1] + 5 * k, sy: 1 - 0.24 * k, rot: -0.4 * k, spread: 0.6, beat: Math.sin(tau * 30), legA: -0.5 * k, legB: -0.3 * k, tail: -0.28 + 0.6 * k, head: -0.3 }
  }
  if (tau < 2) {
    const u = (tau - 1.78) / 0.22
    return { x: lerp(xe, apex[0], u), y: lerp(from[1] + 5, apex[1], ease.out(u)), rot: lerp(-0.4, -0.8, u), spread: 1, beat: Math.sin(tau * 40), legA: u, legB: 0.6 * u, tail: 0.3, sy: lerp(0.76, 1.06, u) }
  }
  if (tau < 2.8) {
    const u = (tau - 2) / 0.8
    return { x: lerp(apex[0], stall[0], ease.out(u)), y: apex[1] - 7 * Math.sin(Math.PI * u) + (stall[1] - apex[1]) * u * u, rot: lerp(-0.8, -1.15, u) + 0.1 * Math.sin(tau * 31), spread: 1, beat: Math.sin(tau * 38), legA: Math.sin(tau * 27), legB: -Math.sin(tau * 27), tail: 0.4 * Math.sin(tau * 19), head: -0.3 }
  }
  if (tau < 3.75) {
    const u = (tau - 2.8) / 0.95
    const end = hang(-Math.PI / 2)
    const rot = -1.15 - (TAU + Math.PI / 2 - 1.15) * ease.sine(u)
    return { x: lerp(stall[0], end[0], ease.sine(u)) + 14 * Math.sin(Math.PI * u), y: lerp(stall[1], end[1], u * u), rot, spread: 0.75 + 0.25 * Math.sin(tau * 23), beat: Math.sin(tau * 41), legA: Math.sin(tau * 30), legB: Math.cos(tau * 30), tail: 0.5 * Math.sin(tau * 21), head: 0.3 * Math.sin(tau * 17), reach: smooth(0.8, 1, u) }
  }
  if (tau < 5) {
    const d = tau - 3.75
    const sw = 0.5 * Math.exp(-d * 1.5) * Math.cos(d * 7.4)
    const rot = -Math.PI / 2 + sw
    const p = hang(rot)
    return { x: p[0], y: p[1], rot, spread: 1, reach: 1, legA: 0.6 * Math.sin(tau * 9) + sw, legB: 0.6 * Math.cos(tau * 9) + sw, tail: -sw * 1.6, head: -0.3 + 0.3 * Math.sin(tau * 4) }
  }
  if (tau < 5.9) {
    const u = (tau - 5) / 0.9
    const k = ease.inOut(u)
    const rot = lerp(-Math.PI / 2, 0, k)
    const p0 = hang(-Math.PI / 2)
    return { x: lerp(p0[0], stand[0], k) + 8 * Math.sin(Math.PI * u), y: lerp(p0[1], stand[1], k) - 5 * Math.sin(Math.PI * u), rot, spread: 0.7 * Math.sin(Math.PI * u), beat: Math.sin(tau * 34), reach: 1 - smooth(0, 0.6, u), legA: Math.sin(tau * 22) * (1 - u), legB: -Math.sin(tau * 22) * (1 - u), tail: 0.4 * (1 - u), head: -0.2 * (1 - u) }
  }
  if (tau < 7.3) {
    const d = tau - 5.9
    const shake = smooth(0.4, 0.5, d) * (1 - smooth(0.95, 1.05, d))
    const ruff = smooth(0, 0.12, d) * (1 - 0.6 * smooth(1.05, 1.4, d))
    return { x: stand[0], y: stand[1] + 2 - 2 * shake * Math.abs(Math.sin(d * 40)), rot: 0.2 * shake * Math.sin(d * 44), sy: 1 - 0.08 * ruff, sx: 1 + 0.06 * ruff, spread: 0.2 * shake, beat: Math.sin(d * 44), ruff, ruffRot: 0.3 * shake * Math.sin(d * 50), tail: -0.3 * ruff + 0.3 * shake * Math.sin(d * 38), head: 0.3 * Math.sin(d * 3.4) * (1 - shake) + 0.25 * shake * Math.sin(d * 47) }
  }
  if (tau < 7.56) {
    const u = (tau - 7.3) / 0.26
    return { x: stand[0], y: stand[1], flip: u > 0.5, sx: Math.max(0.2, Math.abs(1 - 2 * u)), ruff: 0.4, spread: 0, tail: -0.2 }
  }
  if (tau < 8.5) {
    const u = (tau - 7.56) / 0.94
    const x = lerp(stand[0], Lw.x0 - 4, ease.sine(u))
    const ph = tau * 18
    return { x, y: standY(Lw, x) - Math.abs(Math.sin(ph)) * 2, flip: true, rot: 0.04, spread: 0, ruff: 0.4 * (1 - u), legA: 0.7 * Math.sin(ph), legB: -0.7 * Math.sin(ph), tail: -0.3 + 0.08 * Math.sin(ph), head: 0.1 }
  }
  return { hide: true }
}

function pterosaur(k, x, y, s, flap, bank, dir, seed) {
  const c = Math.cos(bank)
  const sn = Math.sin(bank)
  const M = (px, py) => [x + (px * c - py * sn) * s * dir, y + (px * sn + py * c) * s]
  const up = flap * 7
  k.wax([M(-22, -3 - up), M(-10, -6 - up * 0.4), M(0, 0)], { color: C.slate, w: 3.6 * s, p: 1.05, hand: 0.3, seed, boil: 0.2 })
  k.wax([M(0, 0), M(10, -6 - up * 0.4), M(22, -3 - up)], { color: C.slate, w: 3.6 * s, p: 1.05, hand: 0.3, seed: seed + 1, boil: 0.2 })
  k.wax([M(-3, 1), M(5, 0)], { color: C.navy, w: 4 * s, p: 1.1, hand: 0.1, seed: seed + 2, boil: 0.2 })
  k.pen([M(5, 0), M(13, 1.5)], { ink: 'night', w: 2, p: 0.8, hand: 0.1, seed: seed + 3, boil: 0.2 })
  k.pen([M(-3, 1), M(-18, 3 + up * 0.2)], { ink: 'night', w: 2, p: 0.7, hand: 0.2, seed: seed + 4, boil: 0.2 })
  k.wax([M(-18, 3 + up * 0.2), M(-21, 3.5 + up * 0.2)], { color: C.clay, w: 4.4 * s, p: 1.1, hand: 0, seed: seed + 5, boil: 0.2 })
}

function plumelet(k, x, y, ang, len, o = {}) {
  const c = Math.cos(ang)
  const s = Math.sin(ang)
  const M = (u, v) => [x + (u * c - v * s) * len, y + (u * s + v * c) * len]
  const vane = []
  const prof = [
    [0.12, 0.05],
    [0.3, 0.17],
    [0.55, 0.2],
    [0.8, 0.15],
    [1, 0.02]
  ]
  for (const [u, v] of prof) vane.push(M(u, -v))
  for (const [u, v] of prof.slice().reverse()) vane.push(M(u, v * 0.8))
  k.scribble(vane, { color: o.color ?? C.navy, w: Math.max(3, len * 0.1), p: (o.p ?? 1) * 1.1, gap: Math.max(2.4, len * 0.06), angle: (ang * 180) / Math.PI + 60, register: 0, rows: 30, seed: o.seed, boil: 0.1 })
  if (o.bar) k.wax([M(0.7, -0.14), M(0.72, 0), M(0.7, 0.12)], { color: C.ivory, w: Math.max(2.4, len * 0.08), p: (o.p ?? 1) * 1.1, hand: 0.2, seed: o.seed + 1, boil: 0.1 })
  k.pen([M(-0.12, 0), M(0.4, 0.01), M(0.98, 0)], { ink: o.ink ?? 'night', w: 2.1, p: 0.7 * (o.p ?? 1), hand: 0.3, seed: o.seed + 2, boil: 0.2 })
  if (o.line) {
    k.pen(vane.slice(0, 5), { ink: 'night', w: 2, p: 0.5 * (o.p ?? 1), hand: 0.3, seed: o.seed + 3, boil: 0.2 })
    for (const u of [0.36, 0.52, 0.66]) k.pen([M(u, 0), M(u + 0.1, 0.15)], { ink: 'white', w: 2, p: 0.4 * (o.p ?? 1), hand: 0.1, seed: o.seed + 4 + u * 10, boil: 0.2 })
  }
}

const FLURRY = []
{
  const R = rng('feather-flurry')
  for (let i = 0; i < 12; i++) FLURRY.push({ at: 2.86 + i * 0.075, vx: (R() - 0.5) * 70, vy: -20 - R() * 40, life: 2.2 + R() * 1.2, ph: R() * 6, len: 10 + R() * 6, ivory: i % 4 === 1 })
  for (let i = 0; i < 6; i++) FLURRY.push({ at: 3.75 + i * 0.02, vx: (R() - 0.5) * 110, vy: -50 - R() * 40, life: 2.4 + R() * 1.2, ph: R() * 6, len: 10 + R() * 6, ivory: i % 3 === 1 })
  for (let i = 0; i < 6; i++) FLURRY.push({ at: 6.34 + i * 0.09, vx: (R() - 0.5) * 80, vy: -30 - R() * 30, life: 2 + R(), ph: R() * 6, len: 9 + R() * 5, ivory: i % 3 === 1 })
}

function air(S) {
  S.live('air', { rho: 0.6 }, (k, t) => {
    const groups = [
      { c: [-250, -200], rx: 110, ry: 24, n: 3, s: 0.9, w: 0.4 },
      { c: [-560, -250], rx: 90, ry: 20, n: 2, s: 0.75, w: -0.32 }
    ]
    groups.forEach((g, gi) => {
      for (let i = 0; i < g.n; i++) {
        const th = t * g.w + (i / g.n) * TAU + gi
        const x = g.c[0] + Math.cos(th) * g.rx
        const y = g.c[1] + Math.sin(th) * g.ry
        const dir = -Math.sin(th) * g.w > 0 ? 1 : -1
        const s = g.s * (0.86 + 0.2 * Math.sin(th))
        const gl = Math.sin(t * 0.7 + i * 2 + gi) > 0.3
        const flap = gl ? 0.4 : Math.sin(t * 7 + i * 1.7)
        pterosaur(k, x, y, s, flap, 0.3 * Math.cos(th) * dir, dir, gi * 100 + i * 10)
      }
    })
    const tau = (t + 8) % LOOP
    FLURRY.forEach((f, i) => {
      const age = tau - f.at
      if (age < 0 || age > f.life) return
      const p0 = tumble(f.at)
      if (p0.hide) return
      const drag = 1 - Math.exp(-age * 2.2)
      const x = p0.x + (f.vx * drag) / 2.2 + 9 * Math.sin(age * 2.6 + f.ph)
      const y = p0.y + (f.vy * drag) / 2.2 + 16 * age + 5 * age * age
      const p = 1 - smooth(f.life - 0.7, f.life, age)
      plumelet(k, x, y, f.ph + age * 2.4 + Math.sin(age * 2.6 + f.ph), f.len, { color: f.ivory ? C.ivory : i % 3 ? C.navy : C.dusk, p, seed: 500 + i * 7, ink: f.ivory ? 'blue' : 'night' })
    })
  })
}

function front(S) {
  const k = S.layer('front', { rho: 1.3 })
  const R = rng('feather-front')
  const leaves = { colors: [C.butter, C.butter, C.leaf, C.moss], veins: 5, line: 'blue', amp: 9 }
  const a = bough(k, [[-980, -560], [-760, -420], [-640, -330], [-560, -300]], 22, 9, { bark: 0.3, seg: 4 })
  const pick = (u) => a[Math.round(clamp(u) * (a.length - 1))]
  for (const [u, n, ang, size] of [[0.35, 4, 1.7, 100], [0.55, 4, 1.2, 96], [0.72, 5, 1.6, 104], [0.9, 4, 1.0, 96], [1, 5, 0.6, 100], [0.6, 3, -0.6, 84]]) {
    const p = pick(u)
    spray(k, p[0], p[1] + 6, { ...leaves, n, ang, size: size * (0.9 + 0.2 * R()), spread: 2.1 })
  }
  return k
}

export default {
  id: 'feather',
  ma: 147,
  ratio: 10,
  center: [0, 40],
  alt: 'Dawn over a lagoon, 147 million years ago. A feathered Archaeopteryx with a fine-toothed snout, clawed fingers at the bend of its wing and a long feathered tail sits on a ginkgo branch and looks straight at you. Behind it two others glide from tree to tree over turquoise shallows, and a third misses, tumbles and hangs on by its wing claws.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    sea(S)
    islets(S)
    const birds = flock(S, 'flock', { rho: 0.6, s: GS, n: 3 })
    treeFront(S)
    air(S)
    flat(S)
    crabs(S)
    const hero = archie(S, { at: AT, r: ER })
    S.portal()
    const eye = archieEye(S, { at: AT, r: ER })
    S.live('lid', { rho: 1 }, (k, t) => {
      eye.lid(k)
      const u = (t / 22 + 0.3) % 1
      const sw = Math.sin(u * TAU * 3.5)
      const x = -430 + 54 * sw + 16 * Math.sin(u * TAU * 8)
      const y = lerp(-470, 470, u) - 12 * Math.abs(sw)
      plumelet(k, x, y, 0.5 + 0.9 * Math.cos(u * TAU * 3.5), 46, { color: C.navy, bar: true, line: true, seed: 40 })
    })
    const fly = dragonfly(S, 'dragonfly', { rho: 1, s: 0.95, center: [-330, 130], rx: 150, ry: 46, period: 9 })
    const perch = hero.perch
    const act = { px: -300, snapAt: -10, seen: -1 }
    S.tick((t, env) => {
      const lt = t % LOOP
      birds.birds[0].set(glide(t % 6, 0))
      birds.birds[1].set(glide((t + 3) % 6, 2))
      birds.birds[2].set(tumble((t + 8) % LOOP))

      fly.fly(t)
      const w = smooth(1.2, 2.3, lt) * (1 - smooth(5.5, 6.2, lt))
      const fx = lerp(fly.pos[0], perch[0], w)
      const fy = lerp(fly.pos[1], perch[1], w) - 26 * Math.sin(Math.PI * w) * (lt < 3 ? 1 : 0.4)
      const dir = fx - act.px
      act.px = fx
      if (w > 0.02) {
        const settled = w > 0.985
        fly.rig.place({ x: fx, y: fy, flip: settled ? false : dir < 0, rot: settled ? -0.42 : 0 })
        if (settled) {
          const q = Math.sin(t * 2.2)
          fly.rig.set('wingA', { sy: 1, rot: 0.08 * q })
          fly.rig.set('wingB', { sy: 1, rot: -0.1 * q })
        }
        fly.pos[0] = fx
        fly.pos[1] = fy
      }

      if (env.poke && env.poke.age >= 0 && env.poke.age < 0.2 && env.poke.age !== act.seen && Math.hypot(env.poke.x - (AT[0] - 60), env.poke.y - (AT[1] + 60)) < 260) {
        act.snapAt = t - env.poke.age
        act.seen = env.poke.age
      }
      const tq = tumble((t + 8) % LOOP)
      const peek = tq.hide ? 0 : smooth(2.7, 3.0, (t + 8) % LOOP) * (1 - smooth(5.6, 6.2, (t + 8) % LOOP))
      const seen = [lerp(fly.pos[0], tq.x ?? fly.pos[0], peek), lerp(fly.pos[1], tq.y ?? fly.pos[1], peek)]
      const target = env.pointing ? env.pointer : seen
      const dx = target[0] - AT[0]
      const dy = target[1] - AT[1]
      const d = Math.hypot(dx, dy) || 1
      const reach = Math.min(1, d / 200) * 16
      eye.look((dx / d) * reach, (dy / d) * reach)
      const snapU = (lt - 5.36) / 0.5
      const poked = (t - act.snapAt) / 0.5
      const snapOf = (u) => (u < 0 || u > 1 ? 0 : u < 0.35 ? ease.sine(u / 0.35) : 1 - ease.out((u - 0.35) / 0.65))
      const snap = Math.max(snapOf(snapU), snapOf(poked))
      const curious = smooth(2.1, 2.5, lt) * (1 - smooth(5.9, 6.6, lt))
      const jolt = smooth(2.1, 2.3, lt) * (1 - smooth(2.3, 3.2, lt))
      const watch = smooth(6.8, 7.2, lt) * (1 - smooth(9.2, 10, lt))
      const puff = smooth(10.4, 10.8, lt) * (1 - smooth(11.2, 11.9, lt))
      hero.pose(t, {
        gape: snap + 0.16 * curious * (0.5 + 0.5 * Math.sin(t * 1.9)),
        crest: 0.5 * curious + 0.5 * jolt + 0.6 * snap + 0.3 * watch + 0.5 * puff,
        brow: 0.7 * curious + 0.3 * jolt + 0.5 * watch,
        tap: lt > 8 && lt < 10.4 ? (lt - 8) * 2.4 : 0,
        puff,
        tail: puff * Math.sin(t * 20) * 0.5,
        hitch: puff
      })
      const calm = env.f < 0.08 ? 1 : 0
      const landed = lt > 2.36 && lt < 2.58 ? Math.sin(((lt - 2.36) / 0.22) * Math.PI) : 0
      const after = lt > 5.9 && lt < 6.12 ? Math.sin(((lt - 5.9) / 0.22) * Math.PI) : 0
      eye.blink(calm * Math.max(blinkAt(t, 5.1, 1.7) * (lt > 6.4 || lt < 2 ? 1 : 0), landed, after, snapOf(poked) > 0.5 ? 1 : 0))
    })
    front(S)
  }
}
