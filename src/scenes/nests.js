import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, blob, arc, spline } from '../engine/geom.js'
import { lay, bands, ridge, heightAt, streak, contour, spiral, glow } from '../kit/paint.js'
import { fern, cycad, horsetail, frond } from '../kit/plants.js'
import { coat, tint } from '../kit/beast.js'
import { SAGE, DUN, crater, tuft, shrub, egg } from '../kit/nests-land.js'
import { maiasaura } from '../kit/nests-maiasaura.js'
import { chicks } from '../kit/nests-chicks.js'
import { troodon } from '../kit/nests-troodon.js'
import { colony as herd, stalker, brooder } from '../kit/nests-colony.js'
import { dragonfly } from '../kit/bugs.js'

const AT = [0, 112]
const HR = [124, 115]
const R0 = rng('nests-hole')
const hole = ellipse(AT[0], AT[1], HR[0], HR[1], 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.9) + 0.008 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})
const INNER = { x: 4, y: 92, rx: 168, ry: 140 }
const OUTER = { x: 4, y: 94, rx: 196, ry: 162 }
const HOLE_E = { x: AT[0], y: AT[1], rx: HR[0], ry: HR[1] }
const BASE = { x: 4, y: 124, rx: 250, ry: 172 }
const HORIZON = -168
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const gauss = (a, c, w) => Math.exp(-((wrapA(a - c) / w) ** 2))
const lipN = (a) => 0.045 * Math.sin(3 * a + 0.7) + 0.03 * Math.sin(5 * a + 2.1) + 0.018 * Math.sin(9 * a + 4)
const SLUMPS = [[2.25, 0.22, 0.09], [0.66, 0.18, 0.07], [-0.42, 0.16, 0.06]]
const slump = (a) => SLUMPS.reduce((v, [c, w, d]) => v - d * gauss(a, c, w), 0)
const onE = (e, a, f = 1, d = 0) => [e.x + Math.cos(a) * (e.rx * f + d), e.y + Math.sin(a) * (e.ry * f + d)]
const WT = (a) => onE(INNER, a, 1 + 0.6 * lipN(a + 0.3) * clamp(0.3 - Math.sin(a), 0, 1))
const LO = (a) => onE(OUTER, a, 1 + lipN(a) + slump(a) * (Math.sin(a) > 0 ? 1 : 0.6), 14 * clamp(-Math.sin(a), 0, 1) ** 2)
const BA = (a) => onE(BASE, a, 1 + 1.3 * lipN(a + 0.5) - 0.5 * slump(a))
const HO = (a, d = 0) => onE(HOLE_E, a, 1, d)
const trace = (f, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => f(lerp(a0, a1, i / n)))
const between = (f0, f1, a0, a1, n = 10) => [...trace(f1, a0, a1, n), ...trace(f0, a1, a0, n)]
const mixP = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]

function lipY(x) {
  let best = 0
  let bd = Infinity
  for (let i = 0; i <= 200; i++) {
    const a = Math.PI + 0.05 + (i / 200) * (Math.PI - 0.1)
    const q = LO(a)
    const d = Math.abs(q[0] - x)
    if (d < bd) {
      bd = d
      best = q[1]
    }
  }
  return best
}
const BROOD = [
  { x: -136, s: 0.96 },
  { x: -26, s: 0.92, flip: true, colors: { cap: C.moss } },
  { x: 42, s: 1.04, flip: true },
  { x: 112, s: 0.88, colors: { cap: C.moss } }
].map((c) => ({ ...c, y: lipY(c.x) + 12 }))

const ring = (e, n = 48, a0 = 0, a1 = TAU) => {
  const out = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    out.push([e.x + Math.cos(a) * e.rx, e.y + Math.sin(a) * e.ry])
  }
  return out
}

const VOLC = [398, -228]
const trail = (u) => [VOLC[0] - 700 * u + 60 * u * u, VOLC[1] - 58 * Math.pow(u, 0.6) - 18 * u * u]

function sky(S) {
  const k = S.layer('sky', { rho: 0.25 })
  bands(k, -1000, 1000, [
    { y0: -1100, y1: -300, color: C.sky, p: 0.8, w: 50 },
    { y0: -460, y1: -330, color: C.mist, p: 0.35, w: 40 },
    { y0: -320, y1: -268, color: C.mist, p: 0.75, w: 30 },
    { y0: -276, y1: -244, color: C.peach, p: 0.85, w: 30 },
    { y0: -250, y1: -214, color: C.butter, p: 0.95, w: 28 },
    { y0: -222, y1: -140, color: C.ivory, p: 0.9, w: 28 }
  ])
  glow(k, -860, -200, [
    { r: 90, color: C.ivory, p: 0.95 },
    { r: 180, color: C.butter, p: 0.8 },
    { r: 280, color: C.peach, p: 0.45 },
    { r: 340, color: C.peach, p: 0.2 }
  ], { r0: 80, r1: 340, w: 24, len: 170, a0: -1.7, a1: 0.3 })
  const R = rng('nests-sky')
  for (const [x, y, len, under, h] of [[-300, -296, 440, C.peach, 5], [400, -306, 380, C.peach, 5], [-40, -332, 360, C.peach, 5], [-640, -350, 320, C.peach, 5], [-380, -430, 460, C.mist, 7], [420, -470, 420, C.mist, 7], [-60, -560, 520, C.mist, 8], [-640, -620, 400, C.mist, 8], [520, -700, 460, C.mist, 9], [-120, -400, 300, C.peach, 6], [190, -450, 260, C.mist, 6.5], [-200, -505, 280, C.mist, 7]]) {
    streak(k, x, y, len, { color: C.ivory, under, n: 3, h, p: 0.95 })
  }
  for (const [x, y, len] of [[-300, -292, 300], [400, -302, 240], [-40, -328, 220]]) k.pen([[x - len / 2, y + 3], [x, y + 5], [x + len / 2, y + 2]], { ink: 'light', w: 2.1, p: 0.38, hand: 0.6 })
  const tr = Array.from({ length: 13 }, (_, i) => trail(i / 12))
  k.wax(tr.map((q, i) => [q[0], q[1] - 3 - i * 1.2]), { color: C.ivory, w: 14, p: 0.55, hand: 1.2 })
  k.wax(tr.slice(0, 8).map((q) => [q[0], q[1] + 5]), { color: C.peach, w: 8, p: 0.4, hand: 1.2 })
  const D = 28
  const far = [[-1000, -214], [-760, -236], [-560, -224], [-380, -250], [-200, -232], [-40, -244], [140, -226], [300, -240], [520, -222], [760, -232], [1000, -218]].map(([x, y]) => [x, y + D])
  ridge(k, far, -110, { colors: [C.mist, SAGE, C.peach], w: 26, p: 0.8, ps: [0.85, 0.35, 0.3], angle: 4, line: false })
  contour(k, far, { ink: 'light', p: 0.4, run: 10, gap: 8 })
  const volcano = [[240, -206], [310, -218], [356, -236], [384, -252], [398, -256], [412, -253], [440, -238], [500, -220], [600, -208]].map(([x, y]) => [x, y + D])
  ridge(k, volcano, -110, { colors: [C.dusk, C.mist, C.slate], w: 24, p: 0.85, ps: [0.8, 0.45, 0.25], angle: -50, line: false })
  k.wax([[398, -255 + D], [384, -244 + D], [362, -230 + D], [330, -216 + D]], { color: C.peach, w: 8, p: 0.8 })
  k.wax([[392, -255 + D], [398, -257 + D], [406, -255 + D]], { color: C.tangerine, w: 4, p: 0.8 })
  contour(k, volcano, { ink: 'blue', p: 0.42, run: 8 })
  const near = [[-1000, -196], [-800, -206], [-600, -198], [-420, -210], [-240, -200], [-60, -212], [120, -204], [300, -214], [480, -200], [700, -208], [1000, -198]].map(([x, y]) => [x, y + D])
  ridge(k, near, -90, { colors: [SAGE, C.moss, C.mist], w: 22, p: 0.85, ps: [0.85, 0.35, 0.3], angle: 6, line: false })
  for (let i = 0; i < 26; i++) {
    const x = -980 + i * 76 + (R() - 0.5) * 30
    const y = heightAt(spline(near, false, 8), x) - 2
    k.wax([[x - 8, y + 1], [x, y - 7 - R() * 6], [x + 8, y + 1]], { color: R() < 0.5 ? C.moss : C.deep, w: 6, p: 0.7, hand: 0.5 })
  }
  return k
}

function smoke(S) {
  S.live('smoke', { rho: 0.25 }, (k, t) => {
    const n = 10
    for (let i = 0; i < n; i++) {
      const u = (t * 0.025 + i / n) % 1
      const [bx, by] = trail(u)
      const x = bx + Math.sin(u * 8 + i) * 8
      const y = by - 10 * Math.sin(u * 5 + i)
      const r = 5 + 20 * Math.sqrt(u)
      const p = 0.7 * (1 - smooth(0.6, 1, u)) * smooth(0, 0.06, u)
      if (p < 0.05) continue
      const R = rng('nests-puff', i)
      k.scribble(dense(blob(x, y, r * 1.5, r * 0.55, R, { n: 8, wob: 0.14 }), true, 8), { color: C.ivory, w: Math.max(5, r * 0.45), p, angle: -6 + i * 5, register: 0, seed: i, boil: 0.4 })
      if (u < 0.5) k.wax(arc(x, y + r * 0.1, r * 1.2, 0.4, 2.7, 6, r * 0.3), { color: i % 2 ? C.stone : C.peach, w: Math.max(3, r * 0.25), p: p * 0.45, seed: 100 + i, boil: 0.4 })
    }
  })
}

const ROWS = [
  { y: -160, rx: 9, gap: 74, flat: 0.16 },
  { y: -150, rx: 13, gap: 100, flat: 0.18 },
  { y: -136, rx: 20, gap: 140, flat: 0.2 },
  { y: -118, rx: 30, gap: 200, flat: 0.24 }
]

function colony(S) {
  const k = S.layer('colony', { rho: 0.55 })
  const R = rng('nests-colony')
  const plain = [[-1000, HORIZON - 6], [1000, HORIZON - 6], [1000, 900], [-1000, 900]]
  lay(k, plain, [C.sand, C.peach, DUN], { w: 40, p: 0.95, ps: [0.95, 0.5, 0.4], angle: 2, turn: 4, register: 0.3 })
  bands(k, -1000, 1000, [
    { y0: HORIZON - 4, y1: HORIZON + 20, color: C.ivory, p: 0.6, w: 12, len: 300 },
    { y0: HORIZON + 14, y1: HORIZON + 50, color: C.peach, p: 0.55, w: 16, len: 300 },
    { y0: HORIZON + 44, y1: HORIZON + 90, color: DUN, p: 0.5, w: 22, len: 360 },
    { y0: HORIZON + 90, y1: 200, color: C.clay, p: 0.4, w: 34, len: 420 },
    { y0: 200, y1: 900, color: C.clay, p: 0.5, w: 50, len: 480 }
  ])
  for (let i = 0; i < 70; i++) {
    const y = HORIZON + 6 + Math.pow(R(), 1.6) * 232
    const x = -980 + R() * 1960
    const d = (y - HORIZON) / 232
    tuft(k, x, y, 4 + 14 * d, { n: 3 + Math.floor(R() * 3), colors: [SAGE, C.moss] })
  }
  ROWS.forEach((row, j) => {
    let x = -1000 + R() * row.gap
    while (x < 1000) {
      crater(k, x, row.y + (R() - 0.5) * 4, row.rx * (0.85 + 0.3 * R()), { flat: row.flat, tall: 0.45, pen: j > 1 })
      x += row.gap * (0.75 + 0.5 * R())
    }
  })
  for (let i = 0; i < 16; i++) {
    const x = -960 + i * 128 + (R() - 0.5) * 60
    shrub(k, x, HORIZON + 4 + R() * 10, 8 + R() * 8, { n: 3, colors: [SAGE, C.moss, C.deep] })
  }
  return k
}

function nearGround(S) {
  const k = S.layer('ground', { rho: 0.85 })
  const R = rng('nests-ground')
  const top = [[-1000, -100], [-700, -96], [-400, -104], [-100, -98], [200, -104], [500, -96], [800, -102], [1000, -98]]
  const r = ridge(k, top, 900, { colors: [C.clay, DUN, C.sand], w: 40, p: 0.85, ps: [0.85, 0.5, 0.35], angle: 2, turn: 6, line: false })
  for (let i = 0; i < 80; i++) {
    const x = -980 + R() * 1960
    const y = heightAt(r.top, x) + 10 + Math.pow(R(), 0.8) * 800
    k.wax([[x - 20 - R() * 40, y], [x, y + (R() - 0.5) * 6], [x + 20 + R() * 40, y]], { color: R.pick([C.umber, C.sand, C.peach, C.clay]), w: 6 + R() * 8, p: 0.4 + 0.3 * R() })
  }
  for (const [x0, y0, len, w, c, p] of [[-760, 40, 520, 46, C.butter, 0.45], [-640, 150, 460, 40, C.butter, 0.4], [-820, 250, 560, 50, C.butter, 0.35], [-300, 300, 300, 36, C.peach, 0.4], [-560, -40, 380, 30, C.butter, 0.4], [80, -40, 300, 26, C.butter, 0.3], [300, 40, 320, 30, C.peach, 0.35]]) {
    k.wax([[x0, y0], [x0 + len * 0.5, y0 + (R() - 0.5) * 10], [x0 + len, y0 + 4]], { color: c, w, p, hand: 0.8 })
  }
  crater(k, -700, -64, 74, { flat: 0.3, tall: 0.44 })
  for (const [x, y, s] of [[-560, 40, 26], [560, 30, 28], [-760, 200, 34], [740, 220, 34], [330, -30, 16], [-330, -20, 18], [-470, 130, 20], [-300, 240, 16]]) {
    k.wax([[x + s * 0.4, y], [x + s * 2.5, y + 2], [x + s * 4.2, y - 1]], { color: C.umber, w: s * 0.5, p: 0.4, hand: 0.6 })
    shrub(k, x, y, s, { colors: [SAGE, C.moss, C.deep], light: C.butter, line: 'light' })
  }
  return k
}

function veil(S) {
  const k = S.layer('bedding', { rho: 1, veil: true, undraw: [0.16, 0.6] })
  const R = rng('nests-veil')
  const sq = HR[1] / HR[0]
  const [cx, cy] = AT
  k.boilWax = 0.12
  k.wax(spiral(cx, cy, HR[0] + 8, 4.4, { inward: true, core: 0.04, squash: sq, start: 0.4 }), { color: C.deep, w: 36, p: 1.15, hand: 1.2 })
  k.wax(spiral(cx, cy, HR[0] - 2, 3.4, { inward: true, core: 0.08, squash: sq, start: 2.2 }), { color: C.moss, w: 30, p: 0.85, hand: 1.4 })
  k.wax(spiral(cx + 4, cy + 4, HR[0] - 16, 2.4, { inward: true, core: 0.14, squash: sq, start: 4.1 }), { color: C.sand, w: 13, p: 0.7, hand: 1.7 })
  for (let i = 0; i < 12; i++) {
    const u = i / 12
    const a = 0.3 + u * TAU * 1.15
    const r = HR[0] * (0.92 - 0.62 * u)
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r * sq
    const len = (96 - 46 * u) * (0.85 + 0.3 * R())
    frond(k, x, y, len, a + Math.PI / 2 + 0.25, { curl: 0.9 + 0.5 * u, R, colors: i % 3 === 0 ? [C.leaf, SAGE] : [C.leaf, C.moss], wide: 0.34, p: 1.05, stem: C.pine, w: 7 })
  }
  for (let i = 0; i < 6; i++) {
    const a = R() * TAU
    const r = HR[0] * (0.15 + 0.65 * R())
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r * sq
    const rr = 4 + 3 * R()
    k.scribble(dense(blob(x, y, rr * 1.2, rr * 0.9, R, { n: 8, wob: 0.3 }), true, 4), { color: R() < 0.75 ? C.ivory : C.sand, w: 5, p: 1.0, angle: R() * 180, register: 0, gap: 3.4 })
  }
  for (const [dx, dy] of [[-30, 24], [-18, 30], [44, -26], [52, -18], [10, 58]]) {
    k.dot(cx + dx, cy + dy, 4.4, { tool: 'wax', color: C.rose, p: 1.1 })
  }
}

const EGGS = [
  { x: 146, y: 98, w: 33, h: 41, tilt: -0.15 },
  { x: 140, y: 142, w: 32, h: 40, tilt: 0.25 },
  { x: -142, y: 72, w: 32, h: 40, tilt: -0.3 }
]
const STOLEN = { x: 136, y: 54, tilt: 0.35 }
const BROOD_MID = [-80, -60]

function craterLip(k, x, y, rx, flat) {
  const ry = rx * flat
  const top = arc(x, y + ry * 0.35, rx * 0.86, 0.08, Math.PI - 0.08, 14, ry * 0.62)
  const bot = arc(x, y, rx * 1.04, Math.PI - 0.02, 0.02, 14, ry * 1.05)
  const band = [...top, ...bot]
  coat(k, band, { color: C.clay, w: 6, angle: 4, inset: 0 })
  tint(k, band, DUN, { w: 5, p: 0.7, angle: 70, register: 0, coverage: 0.8 })
  k.wax(arc(x, y + ry * 0.05, rx * 0.97, 0.15, Math.PI - 0.15, 12, ry * 0.98), { color: C.butter, w: 4.4, p: 0.9, hand: 0.5 })
  k.pen(arc(x, y, rx * 1.02, 0.08, Math.PI - 0.08, 12, ry * 1.04), { ink: 'blue', w: 2.3, p: 0.5, hand: 0.6 })
}

function castShadow(k) {
  const pts = []
  for (let i = 0; i <= 16; i++) pts.push(BA(lerp(-0.7, 1.4, i / 16)).map((v, j) => v - (j ? 6 : 8)))
  for (let i = 16; i >= 0; i--) {
    const q = BA(lerp(-0.7, 1.4, i / 16))
    const reach = Math.sin(lerp(0, Math.PI, i / 16))
    pts.push([q[0] + 40 + 160 * reach, q[1] + 6 + 22 * reach])
  }
  k.scribble(pts, { color: C.umber, w: 18, p: 0.55, angle: 4, register: 0.2 })
  k.scribble(pts.filter((p, i) => i < 15 || i > 26), { color: C.bark, w: 12, p: 0.3, angle: -20, register: 0.3, coverage: 0.7 })
  k.hatch(ellipse(BASE.x + 290, BASE.y + 44, 70, 64, 14), { angle: 16, gap: 7.5, p: 0.28, w: 2.1, ink: 'blue', len: 16, coverage: 0.45 })
}

function crack(k, x, y, ang, len, R, o = {}) {
  const pts = [[x, y]]
  let a = ang
  let px = x
  let py = y
  const n = 3 + Math.floor(R() * 3)
  for (let i = 0; i < n; i++) {
    a += (R() - 0.5) * 1.1
    const l = (len / n) * (0.7 + 0.6 * R())
    px += Math.cos(a) * l
    py += Math.sin(a) * l * (o.squash ?? 0.7)
    pts.push([px, py])
  }
  k.pen(pts, { ink: o.ink ?? 'sepia', w: o.w ?? 2.1, p: o.p ?? 0.5, hand: 0.3 })
  if (R() < (o.branch ?? 0.5)) {
    const m = pts[1 + Math.floor(R() * (pts.length - 2))]
    const b = a + (R() < 0.5 ? 1 : -1) * (0.8 + 0.6 * R())
    const l = len * (0.25 + 0.25 * R())
    k.pen([m, [m[0] + Math.cos(b) * l * 0.5, m[1] + Math.sin(b) * l * 0.35 + 1], [m[0] + Math.cos(b) * l, m[1] + Math.sin(b) * l * 0.7]], { ink: o.ink ?? 'sepia', w: 2, p: (o.p ?? 0.5) * 0.85, hand: 0.3 })
  }
}

function hadroPrint(k, x, y, s, rot) {
  k.at({ x, y, s, rot }, () => {
    const pad = [[-11, 6], [-15, -6], [-9, -15], [0, -20], [9, -15], [15, -6], [11, 6], [0, 9]]
    k.scribble(pad, { color: C.umber, w: 6, p: 0.6, register: 0, inset: 0.3 })
    for (const [tx, ty] of [[-12, -16], [0, -24], [12, -16]]) {
      const toe = ellipse(tx, ty, 5, 6, 8)
      k.scribble(toe, { color: C.umber, w: 4, p: 0.7, register: 0 })
      k.pen(arc(tx, ty, 5.4, Math.PI * 0.9, Math.PI * 2.1, 6, 6.4), { ink: 'sepia', w: 2, p: 0.45, hand: 0.3 })
    }
    k.wax([[-13, -4], [-9, 5], [2, 8]], { color: C.bark, w: 3.4, p: 0.6, hand: 0.3 })
    k.wax([[12, -12], [14, -3]], { color: C.butter, w: 3, p: 0.7, hand: 0.3 })
    k.pen([[-15, -6], [-11, 6], [0, 9], [11, 6]], { ink: 'sepia', w: 2, p: 0.5, hand: 0.4 })
  })
}

function nest(S) {
  const k = S.layer('nest', { rho: 1 })
  const R = rng('nests-nest')
  k.boilWax = 0.14
  prints(k)
  for (const [x, y, sc, rot] of [[-300, 250, 0.95, 0.5], [-250, 290, 1.0, 0.3], [300, 236, 0.9, -0.6], [250, 296, 1.0, -0.2], [-336, 160, 0.85, 0.9], [358, 150, 0.85, -1.0], [40, 322, 1.05, 0.05], [-60, 330, 0.95, -0.15]]) hadroPrint(k, x, y, sc, rot)
  for (let i = 0; i < 9; i++) {
    const a = lerp(0.2, Math.PI + 0.3, (i + R()) / 9)
    const b = BA(a)
    const out = 1.06 + 0.1 * R()
    const x = BASE.x + (b[0] - BASE.x) * out
    const y = BASE.y + (b[1] - BASE.y) * out
    crack(k, x, y, Math.atan2(y - BASE.y, x - BASE.x) + (R() - 0.5) * 0.6, 22 + 18 * R(), R, { p: 0.36, branch: 0.7 })
  }
  const mound = [...trace(LO, -0.32, Math.PI + 0.32, 34), ...trace(BA, Math.PI + 0.44, -0.44, 34)]
  coat(k, mound, { color: C.clay, w: 22, angle: 6 })
  tint(k, between(LO, BA, Math.PI * 0.6, Math.PI + 0.42, 12), DUN, { w: 18, p: 0.9, angle: 70, coverage: 0.95 })
  tint(k, between(LO, (a) => mixP(LO(a), BA(a), 0.6), Math.PI * 0.62, Math.PI + 0.36, 12), C.peach, { w: 14, p: 0.7, angle: 40, coverage: 0.85 })
  tint(k, between(LO, BA, -0.44, 0.95, 14), C.umber, { w: 18, p: 0.85, angle: -40, coverage: 0.95 })
  for (let i = 0; i < 64; i++) {
    const a = lerp(-0.42, Math.PI + 0.42, (i + R()) / 64)
    const lo = LO(a)
    const ba = BA(a)
    const u0 = R() * 0.25
    const u1 = Math.min(0.95, u0 + 0.55 + 0.35 * R())
    const p0 = mixP(lo, ba, u0)
    const p1 = mixP(lo, ba, u1)
    const m = mixP(p0, p1, 0.5)
    const mid = [m[0] + Math.cos(a) * 4, m[1] + Math.sin(a) * 3]
    const c = Math.cos(a)
    const col = c < -0.55 ? R.pick([C.peach, DUN, C.butter]) : c < -0.15 ? R.pick([DUN, C.peach, C.clay]) : c < 0.3 ? R.pick([C.clay, DUN, C.umber]) : R.pick([C.umber, C.bark, C.clay])
    k.wax([p0, mid, p1], { color: col, w: 7 + 4 * R(), p: 0.45 + 0.25 * R(), hand: 0.9 })
  }
  for (const [a0, a1] of [[-0.3, 0.35], [0.55, 1.05], [1.2, 1.5]]) k.wax(trace((a) => mixP(LO(a), BA(a), 0.95), a0, a1, 10), { color: C.bark, w: 10, p: 0.75, hand: 0.8 })
  k.hatch(between((a) => mixP(LO(a), BA(a), 0.15), (a) => mixP(LO(a), BA(a), 0.92), -0.3, 0.85, 10), { angle: 62, gap: 7, p: 0.32, w: 2.1, ink: 'blue', len: 16, coverage: 0.55 })
  for (const [c0, w0] of [[2.25, 0.22], [0.66, 0.18]]) {
    const top0 = LO(c0 - w0)
    const top1 = LO(c0 + w0)
    const foot = BA(c0)
    const tip = [BASE.x + (foot[0] - BASE.x) * 1.05, BASE.y + (foot[1] - BASE.y) * 1.04]
    const tongue = dense([top0, mixP(top0, BA(c0 - w0 * 1.1), 0.7), [tip[0] - 20, tip[1] - 4], [tip[0], tip[1] + 5], [tip[0] + 18, tip[1] - 2], mixP(top1, BA(c0 + w0 * 1.1), 0.7), top1, LO(c0)], true, 10)
    const lit = Math.cos(c0) < 0
    tint(k, tongue, lit ? C.sand : C.umber, { w: 10, p: 0.6, angle: -20, coverage: 0.8 })
    for (let j = 0; j < 3; j++) {
      const q = mixP(LO(c0 + (R() - 0.5) * w0 * 1.4), tip, 0.4 + 0.55 * R())
      const r = 4 + 4 * R()
      const b = blob(q[0], q[1], r * 1.4, r, R, { n: 7, wob: 0.22 })
      coat(k, b, { color: lit ? C.peach : C.clay, w: Math.max(3.4, r * 0.8), angle: R() * 90, inset: 0 })
      k.wax([[q[0] - r * 1.2, q[1] + r * 0.5], [q[0] + r * 1.3, q[1] + r * 0.6]], { color: C.bark, w: 3, p: 0.8, hand: 0.3 })
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = lerp(Math.PI * 0.45, Math.PI + 0.3, R())
    const q = mixP(LO(a), BA(a), 0.25 + 0.5 * R())
    crack(k, q[0], q[1], a + Math.PI * 0.5 * (R() < 0.5 ? 1 : -1) + (R() - 0.5) * 0.6, 14 + 12 * R(), R, { p: 0.48, squash: 0.8 })
  }
  for (let i = 0; i < 6; i++) {
    const a = lerp(0.1, Math.PI * 0.45, R())
    const q = mixP(LO(a), BA(a), 0.3 + 0.45 * R())
    crack(k, q[0], q[1], a + Math.PI * 0.5 + (R() - 0.5) * 0.6, 12 + 12 * R(), R, { p: 0.42, ink: 'blue', branch: 0.3 })
  }
  for (let i = 0; i < 110; i++) {
    const a = (i / 110) * TAU + R() * 0.05
    const wt = WT(a)
    const ho = HO(a, 4)
    const u0 = R() * 0.25
    const u1 = Math.min(1, u0 + 0.45 + 0.4 * R())
    const c = Math.cos(a)
    const sn = Math.sin(a)
    const col = c < -0.35 ? R.pick([C.bark, C.umber, C.bark]) : c > 0.45 ? R.pick([C.sand, C.butter, C.sand, DUN]) : sn < 0 ? R.pick([DUN, C.peach, C.clay]) : R.pick([C.umber, C.clay])
    k.wax([mixP(wt, ho, u0), mixP(wt, ho, u1)], { color: col, w: 11 + 5 * R(), p: 0.95 + 0.2 * R(), hand: 0.6 })
  }
  tint(k, between((a) => HO(a, 3), WT, Math.PI * 0.62, Math.PI * 1.36, 12), C.bark, { w: 12, p: 0.55, angle: -30, coverage: 0.9 })
  k.hatch(between((a) => HO(a, 3), (a) => mixP(WT(a), HO(a, 3), 0.15), Math.PI * 0.68, Math.PI * 1.32, 12), { angle: -58, gap: 5.5, p: 0.38, w: 2.1, ink: 'blue', len: 14, coverage: 0.75 })
  tint(k, between((a) => HO(a, 3), WT, -0.55, 0.6, 10), C.butter, { w: 10, p: 0.45, angle: 30, coverage: 0.7 })
  const lipBand = between(WT, LO, 0, TAU, 60)
  for (let i = 0; i < 150; i++) {
    const a = (i / 150) * TAU + R() * 0.04
    const wt = WT(a)
    const lo = LO(a)
    const u = 0.15 + 0.7 * R()
    const q = mixP(wt, lo, u)
    const ta = a + Math.PI / 2
    const len = 12 + 12 * R()
    const c = Math.cos(a)
    const sn = Math.sin(a)
    const lit = c < -0.25 || (sn < -0.5 && c < 0.4)
    const col = lit ? R.pick([C.butter, C.sand, C.sand, C.ivory, DUN]) : c > 0.5 ? R.pick([C.clay, C.umber, DUN]) : R.pick([DUN, C.sand, C.clay])
    k.wax([[q[0] - Math.cos(ta) * len / 2, q[1] - Math.sin(ta) * len * 0.4], [q[0], q[1] - 2], [q[0] + Math.cos(ta) * len / 2, q[1] + Math.sin(ta) * len * 0.4]], { color: col, w: 9 + 6 * R(), p: 0.95 + 0.2 * R(), hand: 0.7 })
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU + (R() - 0.5) * 0.25
    if (gauss(a, 2.3, 0.3) > 0.5) continue
    const q = mixP(WT(a), LO(a), 0.3 + 0.5 * R())
    const r = 5 + 6 * R()
    const b = blob(q[0], q[1], r * 1.5, r, R, { n: 7, wob: 0.24 })
    const c = Math.cos(a)
    const lit = c < 0.2
    coat(k, b, { color: lit ? C.sand : C.clay, w: Math.max(3.4, r * 0.8), angle: R() * 90, inset: 0 })
    k.wax(arc(q[0], q[1] + r * 0.25, r * 1.4, 0.25, 2.9, 6, r * 0.75), { color: lit ? C.umber : C.bark, w: 3.4, p: 0.85, hand: 0.3 })
    if (lit) k.wax(arc(q[0] - r * 0.2, q[1] - r * 0.2, r, Math.PI * 1.1, Math.PI * 1.7, 4, r * 0.6), { color: C.butter, w: 3, p: 0.9, hand: 0.3 })
    if (i % 3 === 0) k.pen(b.slice(0, 4), { ink: 'sepia', w: 2, p: 0.45, hand: 0.4 })
  }
  for (const [c0] of SLUMPS) {
    const q0 = WT(c0 - 0.12)
    const q1 = WT(c0 + 0.12)
    const o0 = LO(c0 - 0.16)
    const o1 = LO(c0 + 0.16)
    const notch = [q0, mixP(q0, o0, 0.6), mixP(LO(c0), WT(c0), 0.3), mixP(q1, o1, 0.6), q1]
    k.scribble(notch, { color: C.umber, w: 6, p: 0.9, register: 0, inset: 0.2 })
    k.pen([mixP(q0, o0, 0.7), mixP(LO(c0), WT(c0), 0.35), mixP(q1, o1, 0.7)], { ink: 'sepia', w: 2.2, p: 0.6, hand: 0.5 })
  }
  for (const [a, len] of [[-2.2, 40], [-0.85, 34], [-1.5, 26], [0.25, 30], [2.95, 34]]) {
    const q = mixP(WT(a), LO(a), 0.4)
    crack(k, q[0], q[1], a + (R() - 0.5) * 0.4, len, R, { p: 0.55, squash: 0.9, branch: 0.6 })
  }
  contour(k, trace(LO, Math.PI + 0.12, TAU - 0.12, 36), { ink: 'blue', p: 0.55, run: 10, gap: 6 })
  contour(k, trace(BA, -0.1, Math.PI * 0.55, 20), { ink: 'blue', p: 0.5, run: 9, gap: 6 })
  contour(k, trace(BA, Math.PI * 0.6, Math.PI + 0.3, 10), { ink: 'sepia', p: 0.5, run: 7, gap: 5 })
  contour(k, trace(WT, Math.PI + 0.5, TAU - 0.5, 20), { ink: 'sepia', p: 0.45, run: 6, gap: 8 })
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * TAU + R() * 0.08
    const p0 = HO(a, -5)
    const p1 = HO(a + (R() - 0.5) * 0.14, 8 + R() * 12)
    const pick = R()
    k.wax([p0, p1], { color: pick < 0.35 ? C.leaf : pick < 0.6 ? C.moss : pick < 0.8 ? C.sand : C.ivory, w: 3.4 + R() * 2.4, p: 0.95, hand: 0.4 })
  }
  k.loop(hole.map((p) => [AT[0] + (p[0] - AT[0]) * 1.03, AT[1] + (p[1] - AT[1]) * 1.03]), { tool: 'wax', color: C.bark, w: 7, p: 0.85 })
  k.loop(hole.map((p) => [AT[0] + (p[0] - AT[0]) * 1.02, AT[1] + (p[1] - AT[1]) * 1.02]), { ink: 'blue', w: 2.6, p: 0.6 })
  const Rf = rng('nests-rimfern')
  for (const [a, ang, len, curl] of [[-2.5, -2.2, 60, 0.5], [-0.7, -0.4, 50, -0.4], [2.85, 2.6, 56, -0.5], [0.4, 0.5, 40, 0.4]]) {
    const q = mixP(WT(a), LO(a), 0.35)
    frond(k, q[0], q[1], len, ang, { curl, R: Rf, colors: [C.moss, SAGE], wide: 0.28, line: true, stem: C.umber, w: 4.4, p: 0.9 })
  }
  for (const a of [-2.05, -1.2, -0.3, 1.95, 3.3, -2.8]) {
    const q = mixP(WT(a), LO(a), 0.3 + 0.4 * Rf())
    const r = 3.6 + 2.4 * Rf()
    k.scribble(dense(blob(q[0], q[1], r * 1.3, r, Rf, { n: 8, wob: 0.3 }), true, 3), { color: C.ivory, w: 4, p: 1.05, angle: Rf() * 180, register: 0, gap: 3 })
    for (let j = 0; j < 3; j++) {
      const b = -Math.PI / 2 + (j - 1) * 0.7
      k.pen([[q[0] + Math.cos(b) * r * 0.8, q[1] + Math.sin(b) * r * 0.6], [q[0] + Math.cos(b) * r * 1.8, q[1] + Math.sin(b) * r * 1.4]], { ink: 'light', w: 2, p: 0.5, hand: 0.4 })
    }
  }
  for (const e of EGGS) {
    k.scribble(ellipse(e.x + 8, e.y + e.h * 0.36, e.w * 0.5, 6, 10), { color: C.bark, w: 6, p: 0.6, register: 0.1 })
    egg(k, e.x, e.y, e.w, e.h, { tilt: e.tilt })
  }
  const shell = [[-158, 128], [-146, 120], [-139, 128], [-130, 121], [-122, 130], [-118, 146], [-130, 156], [-148, 156], [-160, 146]]
  coat(k, shell, { color: C.ivory, w: 6, angle: 20 })
  tint(k, shell, C.sand, { w: 5, p: 0.5, coverage: 0.8 })
  k.pen(shell, { closed: true, ink: 'blue', w: 2.3, p: 0.6 })
  k.hatch([[-156, 134], [-138, 132], [-126, 140], [-148, 150]], { angle: 60, gap: 4.5, p: 0.36, w: 2, ink: 'light', len: 14 })
  for (const c of BROOD) {
    const y = lipY(c.x) + 5
    for (const dx of [-10, 12]) {
      const hx = c.x + dx * c.s
      k.scribble(ellipse(hx, y + 1, 6.5 * c.s, 4 * c.s, 8), { color: C.sand, w: 4, p: 1.1, register: 0 })
      k.pen(arc(hx, y + 1, 6.5 * c.s, Math.PI * 1.05, Math.PI * 1.95, 5, 4 * c.s), { ink: 'blue', w: 2, p: 0.55 })
      for (let f = 0; f < 2; f++) k.pen([[hx - 2 + f * 4, y + 2], [hx - 2.5 + f * 4.4, y + 7]], { ink: 'blue', w: 2, p: 0.55, hand: 0.2 })
    }
  }
}

const LOOP = 14
const bump = (u, a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u))
const PILE = [-176, -26]
const THIEF = { x: 238, y: 120, s: 1.15 }

function gait(d, A, H) {
  const out = { stride: {}, lift: {} }
  ;[['N', 0], ['F', 0.5]].forEach(([tag, off]) => {
    const ph = (((d / (2 * A) + off) % 1) + 1) % 1
    if (ph < 0.5) {
      out.stride[tag] = A / 2 - A * (ph / 0.5)
      out.lift[tag] = 0
    } else {
      const k = (ph - 0.5) / 0.5
      out.stride[tag] = -A / 2 + A * (0.5 - 0.5 * Math.cos(Math.PI * k))
      out.lift[tag] = H * Math.sin(Math.PI * k)
    }
  })
  return out
}

function momAct(u) {
  const lower = bump(u, 1.2, 2.6, 4.4, 5.6)
  const pile = bump(u, 11.4, 12.2, 12.8, 13.8)
  const alert = bump(u, 6.9, 7.2, 10.2, 11.2)
  const honk = bump(u, 7.45, 7.65, 8.05, 8.35)
  const st1 = smooth(8.35, 8.62, u) * (1 - smooth(8.62, 8.72, u))
  const st2 = smooth(8.92, 9.18, u) * (1 - smooth(9.18, 9.28, u))
  const stomp = st1 + st2
  const huff = bump(u, 9.9, 10.05, 10.15, 10.4)
  return {
    graze: -0.12 + 0.56 * lower + 1.14 * pile - 0.04 * honk - 0.08 * alert + 0.22 * stomp - 0.1 * huff,
    tilt: -0.1 * lower - 0.22 * pile - 0.1 * honk + 0.08 * Math.sin((u * TAU * 2) / LOOP),
    jaw: 0.6 * bump(u, 3.25, 3.5, 3.7, 4.0) + 0.5 * bump(u, 12.15, 12.35, 12.5, 12.7) + 1.0 * honk + 0.4 * stomp,
    throat: honk + 0.5 * stomp,
    calm: 1 - alert,
    chew: u < 1.3 || u > 12.8 ? 1 : 0,
    food: u < 3.55 ? 1 : u > 12.4 ? smooth(12.4, 12.65, u) : 0,
    wide: 1 - 0.28 * bump(u, 7.0, 7.25, 8.4, 9.4),
    pitch: -0.09 * stomp,
    lift: { foreN: 36 * stomp, foreF: 30 * stomp },
    wag: 0.6 * bump(u, 8.2, 8.5, 9.6, 10.4),
    nod: 0.25 * huff,
    stomp: [st1, st2]
  }
}

function thiefAct(u, eggRest) {
  if (u < 1.8 || u > 9.7) return { q: { x: 980, y: THIEF.y }, egg: null }
  const A = 46
  if (u < 5.0) {
    const k = (u - 1.8) / 3.2
    const pause = 0.42
    const prog = k < pause ? 0.55 * smooth(0, pause, k) : k < 0.62 ? 0.55 : 0.55 + 0.45 * smooth(0.62, 1, k)
    const d = 430 * prog
    const g = gait(d, A, 22)
    const peek = bump(k, 0.4, 0.46, 0.56, 0.62)
    return {
      q: { x: THIEF.x + 430 - d, y: THIEF.y, flip: true, ...g, crouch: 0.45, neck: 0.25 - 0.3 * peek, tilt: -0.2 * peek, arms: -0.5, hand: -0.6, tailUp: 0.1, look: peek > 0.3 ? [-300, -120] : eggRest, wide: 1 - 0.15 * peek },
      egg: null
    }
  }
  if (u < 6.7) {
    const reach = bump(u, 5.0, 5.5, 5.9, 6.3)
    const hug = smooth(5.9, 6.3, u)
    return {
      q: { x: THIEF.x, y: THIEF.y, flip: true, crouch: 0.45 + 0.2 * reach, pitch: 0.42 * reach, neck: 0.25 + 0.35 * reach, arms: lerp(-0.5, 0.9, reach) * (1 - hug) - 0.35 * hug, hand: -0.6 * (1 - reach) + 0.2 * reach, look: u < 6.0 ? eggRest : [600, 40], tilt: -0.1 * hug, jaw: 0.25 * bump(u, 6.1, 6.25, 6.4, 6.6) },
      egg: u > 5.62 ? { blend: smooth(5.62, 5.85, u) } : null
    }
  }
  if (u < 7.55) {
    const d = 60 * smooth(6.72, 7.55, u)
    const g = gait(d + A * 0.5, A * 0.8, 18)
    return { q: { x: THIEF.x + d, y: THIEF.y, flip: false, ...g, crouch: 0.4, neck: 0.2, arms: -0.35, hand: 0.2, look: [700, 60], tailUp: 0.15 }, egg: { blend: 1 } }
  }
  if (u < 8.05) {
    const k = (u - 7.55) / 0.5
    const hop = Math.sin(Math.PI * k)
    return { q: { x: THIEF.x + 60 + 18 * k, y: THIEF.y, flip: false, bob: 34 * hop, puff: hop, wide: 0.7, arms: -1.3 * hop - 0.35 * (1 - hop), lift: { N: 16 * hop, F: 22 * hop }, stride: { N: 6, F: -10 }, tilt: -0.35 * hop, jaw: 0.6 * hop, tailUp: 0.4 * hop, look: [-120, -160] }, egg: k < 0.25 ? { blend: 1 } : null, toss: k >= 0.25 }
  }
  const d = 520 * Math.pow(smooth(8.05, 9.7, u), 0.85)
  const g = gait(d, 74, 26)
  const ph = (d / 148) % 1
  return { q: { x: THIEF.x + 78 + d, y: THIEF.y, flip: false, ...g, bob: 6 * Math.abs(Math.sin(ph * Math.PI * 2)), pitch: 0.12, neck: -0.1, arms: -0.6, tailUp: 0.25, wag: 0.4, puff: 0.3 * (1 - smooth(8.05, 8.6, u)), look: [-200, -120], wide: 0.8 }, egg: null, run: d }
}

function eggPath(u, held) {
  if (held) return null
  if (u < 7.65 || u > 10.4) return { x: STOLEN.x, y: STOLEN.y, rot: STOLEN.tilt }
  if (u < 8.2) {
    const k = (u - 7.65) / 0.55
    return { k, fly: true }
  }
  if (u < 8.42) {
    const k = (u - 8.2) / 0.22
    return { x: lerp(194, 184, k), y: 56 - 16 * Math.sin(Math.PI * k), rot: STOLEN.tilt - 2.2 - 0.8 * k }
  }
  const k = smooth(8.42, 9.6, u)
  const wob = u > 9.6 ? 0.18 * Math.sin((u - 9.6) * 16) * (1 - smooth(9.6, 10.4, u)) : 0
  return { x: lerp(184, STOLEN.x, k), y: lerp(56, STOLEN.y, k) - 6 * Math.sin(Math.PI * k), rot: STOLEN.tilt - 3.0 - 3.4 * (1 - k) + 3.0 + wob }
}

function sneezeAt(v) {
  if (v < 0 || v > 1.3) return null
  if (v < 0.55) {
    const k = smooth(0, 0.55, v)
    return { tilt: -0.55 * k, gape: 0.35 * k, blink: k, up: 0.8 * k }
  }
  if (v < 0.68) {
    const k = (v - 0.55) / 0.13
    return { tilt: lerp(-0.55, 0.5, k), gape: lerp(0.35, 0.95, k), blink: 1, up: lerp(0.8, -0.2, k), lean: 0.8 * k }
  }
  const k = smooth(0.68, 1.3, v)
  return { tilt: lerp(0.5, 0, k), gape: lerp(0.95, 0, k), blink: 1 - k, up: lerp(-0.2, 0, k), lean: 0.8 * (1 - k) }
}

function broodAct(u, mom, fly) {
  const feed = bump(u, 1.3, 1.9, 4.2, 5.0)
  const squeak = (i) => 0.55 + 0.45 * Math.sin(u * 22 + i * 1.7)
  const tug = bump(u, 3.6, 3.9, 5.5, 5.8)
  const tugS = Math.sin((u - 3.6) * 7.5)
  const duckT = [9.9, 10.25, 10.6, 10.95]
  const q = [0, 1, 2, 3].map((i) => {
    const duck = smooth(7.55 + i * 0.05, 7.75 + i * 0.05, u) * (1 - smooth(duckT[i], duckT[i] + 0.3, u))
    return { duck, blink: duck > 0.5 ? 1 : 0 }
  })
  const squab = 1 - smooth(1.0, 1.4, u) + smooth(13.3, 13.6, u)
  q[0].duck = Math.max(q[0].duck, bump(u, 11.45, 11.75, 12.55, 12.85))
  q[0] = { ...q[0], gape: feed * squeak(0) * (1 - tug) + tug * 0.3, tilt: -0.55 * feed * (1 - tug) + 0.1 * tug, up: feed, look: tug > 0.5 ? BROOD_MID : mom.mouth, shove: -1.1 * tug * Math.max(0, tugS) - 0.3 * tug }
  q[1] = { ...q[1], gape: feed * squeak(1) * (1 - tug) + tug * 0.3 + 0.5 * bump(u, 5.6, 5.75, 5.9, 6.1), tilt: -0.45 * feed * (1 - tug) + 0.1 * tug - 0.5 * bump(u, 5.8, 6.0, 6.2, 6.5), up: feed, look: tug > 0.5 ? BROOD_MID : mom.mouth, shove: 1.1 * tug * Math.max(0, -tugS) + 0.3 * tug + 0.6 * squab }
  q[2] = { ...q[2], gape: feed * squeak(2) * 0.8 + 0.6 * squab * Math.max(0, Math.sin((u * TAU * 31) / LOOP)), tilt: -0.3 * feed + 0.25 * squab, up: 0.6 * feed, look: u < 1.4 || u > 13.3 ? [BROOD[1].x, -90] : mom.mouth, shove: -0.7 * squab + 0.3 * tug }
  const alarm = bump(u, 6.4, 6.5, 6.9, 7.1)
  const snap = bump(u, 12.55, 12.65, 12.75, 12.95)
  q[3] = { ...q[3], gape: alarm * squeak(3) + snap * 1.0, tilt: 0.25 * (1 - alarm) - 0.2 * alarm - 0.7 * snap, up: alarm * 0.6 + snap * 1.2, reach: -0.6 * snap, look: u > 11.6 ? fly : u > 5.8 && u < 7.6 ? [200, 60] : [40, 110] }
  const sn = sneezeAt(u - 11.0)
  if (sn) q[2] = { ...q[2], ...sn, look: [-300, -200] }
  return { q, feed, tug, tugS, alarm, snap, sneeze: u - 11.0 }
}

function flyPath(u) {
  const base = [60 + 120 * Math.sin((u * TAU) / LOOP + 1), -196 + 26 * Math.sin((u * TAU * 6) / LOOP + 0.5)]
  const dip = bump(u, 11.6, 12.4, 12.65, 12.8)
  const dart = smooth(12.65, 13.2, u) * (1 - smooth(13.6, 14, u))
  return [lerp(base[0], 172, dip) + 50 * dart, lerp(base[1], -100, dip) - 90 * dart]
}

function puff(k, x, y, r, p, seed, o = {}) {
  if (p < 0.04) return
  const R = rng('nests-dust', seed)
  k.scribble(dense(blob(x, y, r, r * 0.62, R, { n: 8, wob: 0.18 }), true, 6), { color: o.color ?? C.ivory, w: Math.max(5, r * 0.45), p: 0.9 * p, angle: R() * 60 - 30, register: 0, seed, boil: 0.35 })
  k.wax(arc(x, y + r * 0.15, r * 0.85, 0.3, 2.8, 6, r * 0.4), { color: o.shade ?? C.sand, w: Math.max(4, r * 0.3), p: 0.7 * p, seed: seed + 500, boil: 0.35 })
  if (r > 10) k.pen(arc(x - r * 0.1, y - r * 0.05, r * 0.7, Math.PI * 1.1, Math.PI * 1.9, 6, r * 0.5), { ink: 'light', w: 2, p: 0.5 * p, seed: seed + 900, boil: 0.4 })
}

function ticks(k, x, y, dir, ang, p, seed, n = 3, r0 = 6, r1 = 15) {
  for (let i = 0; i < n; i++) {
    const a = ang + (i - (n - 1) / 2) * 0.5
    const ca = Math.cos(a) * dir
    const sa = Math.sin(a)
    k.pen([[x + ca * r0, y + sa * r0], [x + ca * r1, y + sa * r1]], { ink: 'blue', w: 2.3, p, hand: 0.2, seed: seed + i, boil: 0.5 })
  }
}

function effects(S, state, mom, brood, thief) {
  S.live('fx', { rho: 1 }, (k, t) => {
    const u = state.u
    if (!state.brood) return
    const b = state.brood
    const flick = Math.floor(t * 12) % 4
    brood.chicks.forEach((c, i) => {
      const g = b.q[i].gape ?? 0
      const loud = i < 3 ? bump(u, 1.4, 1.7, 3.9, 4.2) : b.alarm
      if (g > 0.45 && loud > 0.3 && flick !== 3) ticks(k, c.tip[0] + c.dir * 4, c.tip[1] - 4, c.dir, -0.7 + (flick % 2) * 0.12, 0.75 * loud, 10 + i * 7)
    })
    const pq = b.pokeSqueak ?? []
    brood.chicks.forEach((c, i) => {
      if ((pq[i] ?? 0) > 0.3 && flick !== 3) ticks(k, c.tip[0] + c.dir * 4, c.tip[1] - 4, c.dir, -0.7 + (flick % 2) * 0.12, 0.75 * pq[i], 30 + i * 7)
    })
    const sv = b.sneeze
    if (sv > 0.55 && sv < 1.6) {
      const c = brood.chicks[2]
      const v = sv - 0.55
      if (v < 0.08) state.sneezeFrom = [c.tip[0], c.tip[1]]
      const [sx, sy] = state.sneezeFrom ?? c.tip
      const fx = sx + c.dir * (56 * (1 - Math.exp(-3 * v)) + 6 * Math.sin(v * 11))
      const fy = sy - 70 * Math.sin(Math.min(1, v * 2.2) * Math.PI * 0.5) + 120 * Math.max(0, v - 0.45) ** 1.3
      const a = 0.6 + v * 6
      const p = 1 - smooth(0.85, 1.05, v)
      if (p > 0.05) {
        k.at({ x: fx, y: fy, rot: a, s: 1.5 }, () => {
          k.wax([[-12, 0], [-2, -2], [10, 0]], { color: C.pine, w: 2.6, p: 1.1 * p, hand: 0, seed: 402, boil: 0.2 })
          for (let j = 0; j < 4; j++) {
            const x = -8 + j * 5
            for (const sd of [-1, 1]) k.wax([[x, -1], [x + 4, sd * 6]], { color: j % 2 ? C.leaf : C.deep, w: 4, p: 1.1 * p, hand: 0, seed: 403 + j * 2 + (sd > 0 ? 1 : 0), boil: 0.2 })
          }
          k.pen([[-13, 0], [-2, -2], [11, 0]], { ink: 'blue', w: 2, p: 0.5 * p, hand: 0, seed: 401, boil: 0.2 })
        })
      }
      if (v < 0.35) {
        for (let i = 0; i < 4; i++) {
          const an = -0.7 + i * 0.32
          const r0 = 8 + v * 40
          k.pen([[sx + c.dir * Math.cos(an) * r0, sy + Math.sin(an) * r0], [sx + c.dir * Math.cos(an) * (r0 + 8), sy + Math.sin(an) * (r0 + 8)]], { ink: 'blue', w: 2.2, p: 0.65 * (1 - v / 0.35), hand: 0, seed: 410 + i, boil: 0.3 })
        }
      }
    }
    const honk = Math.max(bump(u, 7.5, 7.6, 8.3, 8.6), state.mom?.honkPoke ?? 0)
    if (honk > 0.02) {
      const [nx, ny] = mom.state.nose
      for (let i = 0; i < 3; i++) {
        const ph = ((t * 2.2) + i / 3) % 1
        const r = 16 + ph * 70
        k.pen(arc(nx + 6, ny - 6, r, -1.25, 0.15, 8), { ink: 'blue', w: 2.8, p: 0.8 * honk * (1 - ph * 0.6), hand: 0.4, seed: 40 + i, boil: 0.5 })
      }
    }
    const feet = mom.state.feet
    for (const [at, seed] of [[8.66, 60], [9.22, 80]]) {
      const k2 = (u - at) / 0.9
      if (k2 < 0 || k2 > 1) continue
      for (const tag of ['foreN', 'foreF']) {
        const f = feet[tag]
        if (!f) continue
        const r = 10 + 26 * Math.sqrt(k2)
        puff(k, f[0] - 10 - 20 * k2, f[1] - 4 - 10 * k2, r, 1 - k2, seed + (tag === 'foreN' ? 0 : 5))
        puff(k, f[0] + 22 + 30 * k2, f[1] - 2 - 6 * k2, r * 0.8, 1 - k2, seed + 2 + (tag === 'foreN' ? 0 : 5))
      }
    }
    const huff = bump(u, 9.95, 10.1, 10.4, 10.9)
    if (huff > 0.02) {
      const [nx, ny] = mom.state.nose
      const k2 = smooth(9.95, 10.9, u)
      puff(k, nx + 10 + 26 * k2, ny + 4 - 10 * k2, 6 + 10 * k2, huff, 120, { color: C.ivory, shade: C.mist })
    }
    const th = state.thief
    if (th && th.q.x < 900) {
      if (u > 7.5 && u < 8.4) {
        const k2 = (u - 7.5) / 0.9
        puff(k, THIEF.x + 70 + 10, THIEF.y - 2, 8 + 18 * k2, 1 - k2, 140)
      }
      if (th.run != null) {
        const step = 148
        const last = Math.floor(th.run / (step / 2))
        for (let j = Math.max(0, last - 2); j <= last; j++) {
          const dist = j * (step / 2)
          const age = (th.run - dist) / 120
          if (age < 0 || age > 1) continue
          puff(k, THIEF.x + 78 + dist - 30 - 20 * age, THIEF.y - 2 - 6 * age, 6 + 14 * age, 1 - age, 160 + (j % 6))
        }
      }
    }
    {
      const k2 = u / LOOP
      const bx = lerp(-400, -250, k2)
      const by = lerp(276, 292, k2)
      const roll = u * 3.2
      const r = 7
      k.scribble(ellipse(bx + 9, by - r, r, r, 10), { color: C.umber, w: 5, p: 1.1, register: 0, seed: 300, boil: 0.1 })
      k.pen(ellipse(bx + 9, by - r, r, r, 12), { closed: true, ink: 'sepia', w: 2.1, p: 0.6, seed: 301, boil: 0.2 })
      k.pen([[bx + 9 + Math.cos(roll) * r * 0.6, by - r + Math.sin(roll) * r * 0.6], [bx + 9 + Math.cos(roll + 2) * r * 0.5, by - r + Math.sin(roll + 2) * r * 0.5]], { ink: 'sepia', w: 2, p: 0.5, seed: 302, boil: 0.2 })
      k.wax([[bx - 6, by - 4], [bx + 1, by - 6]], { color: C.navy, w: 7, p: 1.1, hand: 0, seed: 303, boil: 0.1 })
      const leg = Math.floor(t * 12) % 2
      for (let j = 0; j < 3; j++) k.pen([[bx - 6 + j * 3.5, by - 3], [bx - 8 + j * 3.5 + (leg ? 2 : -1), by + 1]], { ink: 'night', w: 2, p: 0.8, hand: 0, seed: 310 + j, boil: 0.2 })
      k.pen([[bx + 1, by - 6], [bx + 4, by - 9]], { ink: 'night', w: 2, p: 0.8, hand: 0, seed: 314, boil: 0.2 })
      k.dot(bx - 2, by - 6.5, 0.8, { ink: 'white', seed: 315 })
    }
    if (u > 8.18 && u < 8.9) {
      const k2 = (u - 8.18) / 0.72
      puff(k, 196, 62, 5 + 12 * k2, 1 - k2, 200)
    }
  })
}

function front(S) {
  const k = S.layer('front', { rho: 1.3 })
  const R = rng('nests-front')
  k.boilWax = 0.16
  const dark = [C.deep, C.pine, C.moss]
  shrub(k, -620, 250, 78, { colors: [SAGE, C.moss, C.deep, SAGE], light: C.butter, line: 'blue', n: 5 })
  for (const [x, y] of [[-660, 170], [-610, 196], [-566, 178], [-640, 214], [-590, 150], [-548, 210], [-676, 236]]) {
    k.dot(x, y, 4.8, { tool: 'wax', color: R() < 0.6 ? C.rose : C.clay, p: 1.1 })
    k.dot(x - 1.6, y - 1.6, 1, { ink: 'white' })
  }
  fern(k, -480, 340, 1.25, { amp: 6, colors: dark, lean: 0.3, spread: 2.0 })
  fern(k, -700, 400, 1.7, { amp: 7, colors: dark, lean: 0.3 })
  fern(k, 500, 330, 1.3, { amp: 6, colors: dark, lean: -0.3, spread: 2.1 })
  fern(k, 720, 280, 1.6, { amp: 7, colors: dark, lean: -0.3 })
  shrub(k, 640, 400, 66, { colors: [SAGE, C.moss, C.deep], light: C.butter, line: 'blue', n: 4 })
  for (let i = 0; i < 5; i++) horsetail(k, 410 + i * 24 + R() * 10, 390 + R() * 30, 80 + 60 * R(), { amp: 4, ink: 'blue' })
  fern(k, -250, 560, 1.5, { amp: 7, colors: dark, lean: 0.25 })
  fern(k, 270, 580, 1.6, { amp: 7, colors: dark, lean: -0.25 })
  fern(k, -20, 700, 1.8, { amp: 7, colors: dark })
  shrub(k, -120, 520, 44, { colors: [SAGE, C.moss, C.deep], light: C.butter, line: 'blue', n: 4 })
  for (const [x, y] of [[-140, 486], [-108, 474], [-90, 494]]) k.dot(x, y, 4.2, { tool: 'wax', color: C.rose, p: 1.1 })
  for (let i = 0; i < 14; i++) {
    const x = -280 + R() * 560
    const y = 400 + R() * 120
    const st = [[x, y + 18], [x + (R() - 0.5) * 6, y]]
    k.wax(st, { color: C.moss, w: 2.6, p: 1, hand: 0.4 })
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * TAU
      k.wax([[x, y], [x + Math.cos(a) * 4.5, y + Math.sin(a) * 3.5]], { color: R() < 0.5 ? C.ivory : C.butter, w: 4, p: 1.1, hand: 0 })
    }
    k.dot(x, y, 1.4, { tool: 'wax', color: C.marigold, p: 1 })
  }
}

function prints(k) {
  const R = rng('nests-prints')
  const mom = [[-520, 300], [-470, 250], [-470, 190], [-420, 150], [-420, 90], [-380, 50]]
  mom.forEach(([x, y], i) => {
    const s = 0.75 + 0.25 * ((y - 50) / 250)
    const rot = -0.5
    k.at({ x, y, s, rot }, () => {
      const pr = [[-10, 4], [-16, -10], [-12, -20], [-5, -12], [0, -24], [5, -12], [12, -20], [16, -10], [10, 4], [0, 8]]
      k.scribble(pr, { color: C.clay, w: 6, p: 0.7, register: 0, inset: 0.3 })
      k.wax([[-14, -10], [-10, 2], [0, 7]], { color: C.umber, w: 4, p: 0.8, hand: 0.3 })
      k.wax([[12, -18], [15, -8], [10, 3]], { color: C.butter, w: 3, p: 0.8, hand: 0.3 })
      k.pen(pr, { closed: true, ink: 'sepia', w: 2.1, p: 0.5 })
    })
  })
  const th = [[520, 168], [490, 156], [458, 160], [428, 148], [396, 152], [366, 140], [336, 144], [306, 134]]
  th.forEach(([x, y]) => {
    k.at({ x, y, s: 0.9, rot: Math.PI }, () => {
      for (const a of [-0.22, 0.22]) k.pen([[0, 0], [Math.cos(a) * 12, Math.sin(a) * 12]], { ink: 'sepia', w: 2.4, p: 0.55, hand: 0.2 })
      k.dot(-1, 0, 1.6, { ink: 'sepia' })
    })
  })
  for (const [x, y, r, a] of [[-282, 236, 11, 0.4], [270, 268, 10, 1.2]]) {
    const pts = [[x - r, y], [x - r * 0.4, y - r * 0.7], [x + r * 0.2, y - r * 0.2], [x + r * 0.7, y - r * 0.8], [x + r, y + r * 0.3], [x, y + r * 0.6]]
    coat(k, pts, { color: C.ivory, w: 4, inset: 0 })
    k.pen(pts, { closed: true, ink: 'blue', w: 2.1, p: 0.55 })
  }
  for (let i = 0; i < 18; i++) {
    const x = R.pick([-1, 1]) * (270 + R() * 260)
    const y = -30 + R() * 330
    if (Math.abs(x) < 300 && y > 260) continue
    tuft(k, x, y, 10 + 10 * R(), { n: 4, colors: [SAGE, C.moss, C.deep], pen: R() < 0.5 ? 'blue' : null })
  }
}

export default {
  id: 'nests',
  ma: 76,
  ratio: 6,
  center: [0, -14],
  alt: 'A warm morning 76 million years ago. Mud nests of a Maiasaura colony stretch away to the hills. A green duck-billed mother brings ferns and berries to four freckled chicks peeking over the rim of the nearest nest, and two of them fight over a frond. A small feathered Troodon tiptoes in and lifts an egg, the mother honks and stamps, and the thief drops it and runs; the egg rolls back into the nest.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    smoke(S)
    colony(S)
    const walkers = herd(S, 'walkers', [
      { x: 186, y: -128, s: 0.92, flip: true, peck: true },
      { x: 300, y: -146, s: 0.66, walk: -9, food: true, flip: true },
      { x: -40, y: -156, s: 0.44, walk: 7, food: true },
      { x: 470, y: -154, s: 0.44, peck: true, flip: true },
      { x: 120, y: -163, s: 0.32, walk: 5, food: true }
    ], { rho: 0.6 })
    const ptero = stalker(S, 'ptero', { rho: 0.6, s: 0.7, x: 262, y: -140, travel: 50, flyers: [{ s: 1.1, x: -300, y: -420, speed: 14, dir: 1, span: 900 }, { s: 0.8, x: 200, y: -380, speed: 11, dir: 1, span: 900 }] })
    nearGround(S)
    const mom = maiasaura(S, 'mom', { rho: 0.92, s: 0.92, x: -392, y: -52, pile: PILE })
    const brood = chicks(S, 'chicks', BROOD, {
      rho: 1,
      food: [-70, -110],
      under: castShadow,
      extra: (ink, rig) => brooder(ink, rig, { at: [428, -70], s: 1.0, flip: true, under: (k) => crater(k, 420, -74, 68, { flat: 0.3, tall: 0.44 }), lip: (k) => craterLip(k, 420, -74, 68, 0.3) })
    })
    S.portal()
    veil(S)
    nest(S)
    const thief = troodon(S, 'thief', { rho: 1, s: THIEF.s, x: THIEF.x, y: THIEF.y, flip: true })
    const fly = dragonfly(S, 'dragonfly', { rho: 1, s: 0.9 })
    const state = { mom: null, brood: null, thief: null, egg: null, u: 0, pokes: [], seen: -99, momPoke: -99 }
    S.tick((t, env) => {
      const u = ((t % LOOP) + LOOP) % LOOP
      state.u = u
      walkers.pose(t)
      ptero.pose(t)
      brood.extra.pose(t)
      const poke = env.poke
      if (poke && poke.age >= 0 && poke.age < 1.2 && Math.abs(t - poke.age - state.seen) > 0.05) {
        state.seen = t - poke.age
        brood.chicks.forEach((c, i) => {
          if (Math.hypot(poke.x - c.tip[0] + 30 * c.dir * c.s, poke.y - c.tip[1] + 10) < 46) state.pokes[i] = t - poke.age
        })
        if (Math.hypot(poke.x - mom.state.eye[0], poke.y - mom.state.eye[1] - 40) < 110) state.momPoke = t - poke.age
      }
      const m = momAct(u)
      const chickMouth = brood.chicks[1].mouth
      const mv = t - (state.momPoke ?? -99)
      if (mv >= 0 && mv < 1.1 && !(u > 6.9 && u < 10.4)) {
        const k = Math.sin(Math.PI * clamp(mv / 1.1))
        m.jaw = Math.max(m.jaw, 0.9 * k)
        m.graze -= 0.25 * k
        m.tilt += 0.1 * k
        m.honkPoke = k
      }
      mom.pose(t, { ...m, look: u > 6.9 && u < 10.6 ? thief.state.eye : u > 11.2 && u < 12.8 ? PILE : env.pointing && Math.hypot(env.pointer[0] + 200, env.pointer[1] + 80) < 320 ? env.pointer : chickMouth })
      fly.fly(t)
      const fp = flyPath(u)
      fly.rig.place({ x: fp[0], y: fp[1], flip: Math.cos((u * TAU) / LOOP + 1) < 0 && !(u > 12.6 && u < 13.6) })
      fly.pos[0] = fp[0]
      fly.pos[1] = fp[1]
      const b = broodAct(u, mom.state, fp)
      b.q.forEach((q, i) => {
        const v = t - (state.pokes[i] ?? -99)
        if (v >= 0 && v < 1.2) {
          const k = Math.sin(Math.PI * clamp(v / 1.2))
          q.gape = Math.max(q.gape ?? 0, k * (0.6 + 0.4 * Math.sin(v * 24)))
          q.up = Math.max(q.up ?? 0, k)
          q.tilt = (q.tilt ?? 0) - 0.4 * k
          q.duck = (q.duck ?? 0) * (1 - k)
          b.pokeSqueak = b.pokeSqueak ?? []
          b.pokeSqueak[i] = k
        }
        if (env.pointing && !(u > 7.5 && u < 11) && !(v >= 0 && v < 1.2)) {
          const c = brood.chicks[i]
          if (Math.hypot(env.pointer[0] - c.tip[0], env.pointer[1] - c.tip[1]) < 260) q.look = env.pointer
        }
      })
      brood.pose(t, b.q)
      if (u > 3.5 && u < 6.1) {
        const A0 = brood.chicks[0].mouth
        const B0 = brood.chicks[1].mouth
        if (u < 3.65) brood.frondAt({ x: mom.state.mouth[0], y: mom.state.mouth[1] + 6, rot: 0.3, sx: smooth(3.5, 3.6, u) })
        else if (u < 5.7) brood.frondAt({ x: (A0[0] + B0[0]) / 2 + 6 * b.tugS * b.tug, y: (A0[1] + B0[1]) / 2 + 4, rot: -0.15 * b.tugS, sx: 1 + 0.12 * Math.abs(b.tugS) })
        else brood.frondAt({ x: lerp((A0[0] + B0[0]) / 2, B0[0], smooth(5.7, 5.95, u)), y: lerp((A0[1] + B0[1]) / 2, B0[1], smooth(5.7, 5.95, u)), rot: 0.6, sx: 1 - smooth(5.85, 6.1, u) })
      } else brood.frondAt({ x: -70, y: -110, sx: 0.001 })
      const eggRest = [STOLEN.x, STOLEN.y]
      const th = thiefAct(u, eggRest)
      thief.pose(t, th.q)
      const held = th.egg
      let ep = null
      if (held) {
        const hx = lerp(STOLEN.x, thief.state.hand[0], held.blend)
        const hy = lerp(STOLEN.y, thief.state.hand[1], held.blend)
        thief.eggAt(hx, hy, STOLEN.tilt + 0.3 * held.blend, 1)
        state.release = [hx, hy]
      } else {
        ep = eggPath(u, false)
        if (ep.fly) {
          const r = state.release ?? [330, 60]
          const k = ep.k
          const x = lerp(r[0], 194, k)
          const y = lerp(r[1], 56, k) - 150 * Math.sin(Math.PI * k) * (1 - 0.3 * k)
          thief.eggAt(x, y, STOLEN.tilt + k * 6, 1)
        } else thief.eggAt(ep.x, ep.y, ep.rot, 1)
      }
      state.mom = m
      state.brood = b
      state.thief = th
    })
    effects(S, state, mom, brood, thief)
    front(S)
  }
}
