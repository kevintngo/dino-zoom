import { C } from '../kit/palette.js'
import { rng, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, spline } from '../engine/geom.js'
import { lay, ridge, heightAt, streak, grassLine, contour } from '../kit/paint.js'
import { magnolia, palm, tussock } from '../kit/kings-flora.js'
import { trex } from '../kit/trex.js'
import { triceratops } from '../kit/triceratops.js'
import { herd } from '../kit/kings-herd.js'
import { pterosaur } from '../kit/kings-pterosaur.js'
import { dragonfly } from '../kit/bugs.js'
import { glowIn, bloom, ring, light, WHITE } from '../kit/impact-light.js'
import { calf } from '../kit/impact-calf.js'
import { fit, reversed, spread } from '../kit/impact-veil.js'

const AT = [0, -70]
const BR = 139
const HZ = -48
const R0 = rng('impact-hole')
const hole = ellipse(AT[0], AT[1], BR, BR, 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.9) + 0.006 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})

const HORIZON = [
  [-940, -52],
  [-640, -53],
  [-320, -50],
  [0, -48],
  [320, -49],
  [640, -52],
  [940, -51]
]

const RIDGE = [
  [-940, 20],
  [-760, 34],
  [-580, 48],
  [-420, 58],
  [-300, 64],
  [-180, 70],
  [-80, 80],
  [0, 88],
  [80, 86],
  [160, 79],
  [260, 70],
  [380, 62],
  [520, 52],
  [700, 38],
  [940, 22]
]

const RIVER = []
for (let i = 0; i <= 30; i++) {
  const u = (i / 30) * 1.3
  RIVER.push([40 - 600 * u + 56 * Math.sin(u * 8.5), HZ + 1 + 78 * u + 6 * Math.sin(u * 6), 1.2 + 15 * u])
}

const HZL = spline(HORIZON, false, 8)
const RGL = spline(RIDGE, false, 8)
const hzAt = (x) => heightAt(HZL, x)
const rgAt = (x) => heightAt(RGL, x)

const REX = [-238, rgAt(-238)]
const TRIKE = [226, rgAt(226)]
const CALF = [96, rgAt(96) + 0.5]
const BASE = [0, HZ]

const HERD = [
  { x: -640, y: 4, s: 0.56 },
  { x: 630, y: 14, s: 0.56, flip: true },
  { x: -480, y: -18, s: 0.5 },
  { x: 470, y: 26, s: 0.6, flip: true },
  { x: -380, y: 22, s: 0.54 },
  { x: 370, y: -12, s: 0.5, flip: true },
  { x: -138, y: 14, s: 0.5 },
  { x: 156, y: 6, s: 0.5, flip: true },
  { x: 96, y: -34, s: 0.38, flip: true },
  { x: -70, y: -30, s: 0.4 }
]

const PALMS = [
  [-700, 260, -0.1],
  [690, 250, 0.1],
  [-480, 180, -0.16],
  [494, 190, 0.15],
  [-566, 120, -0.24],
  [424, 118, 0.22],
  [-650, 34, -0.12, true],
  [-612, 24, -0.08, true],
  [-282, 30, -0.1, true],
  [296, 26, 0.1, true],
  [326, 34, 0.12, true],
  [664, 30, 0.1, true]
].map(([x, h, lean, far]) => [x, far ? hzAt(x) + 1 : rgAt(x) + 2, h, lean])

const MAGNOLIAS = [
  [-386, rgAt(-386) + 2, 24],
  [356, rgAt(356) + 2, 26],
  [-150, rgAt(-150) + 3, 13],
  [-250, HZ + 10, 10],
  [236, HZ + 8, 9],
  [-520, HZ + 12, 12],
  [540, HZ + 12, 13]
]

const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1])
const away = (x, y) => {
  const dx = x - BASE[0]
  const dy = y - BASE[1] + 30
  const l = Math.hypot(dx, dy) || 1
  return [dx / l, dy / l]
}

function cast(k, x0, x1, y, d, len, o = {}) {
  const ex = d[0] * len
  const ey = d[1] * len
  const mx = lerp(x0, x1, 0.5)
  const pts = dense(
    [
      [x0, y],
      [mx, y + 1],
      [x1, y],
      [x1 + ex * 0.55, y + ey * 0.55 + 1],
      [mx + ex * 1.02 + (x1 - x0) * 0.12, y + ey * 1.02],
      [mx + ex, y + ey + 1.5],
      [mx + ex * 0.98 - (x1 - x0) * 0.12, y + ey * 0.98],
      [x0 + ex * 0.6, y + ey * 0.6]
    ],
    true,
    5
  )
  const h = Math.max(4, Math.min(12, Math.abs(ey) * 0.25 + 3))
  k.scribble(pts, { color: o.color ?? C.moss, w: h, p: o.p ?? 0.55, angle: Math.atan2(d[1], d[0]) * 57.3, register: 0.2 })
  k.scribble(pts, { color: C.teal, w: h * 0.8, p: 0.3, angle: Math.atan2(d[1], d[0]) * 57.3 + 20, register: 0.3, coverage: 0.7 })
  k.hatch(pts, { angle: o.angle ?? 58, gap: o.gap ?? 6, p: o.hp ?? 0.2, w: 2, ink: 'blue', len: 14, coverage: 0.5 })
}

function sky(S) {
  return spread(S, 'sky', { rho: 1, veil: true, undraw: [0.05, 0.32] }, (k, sc) => skyDraw(k, sc))
}

function skyDraw(k, sc) {
  const rank = glowIn(
    k,
    AT[0],
    AT[1],
    [
      { r: 128, color: WHITE, p: 1.1 },
      { r: 152, color: C.ivory, p: 1.0 },
      { r: 200, color: C.butter, p: 0.9 },
      { r: 300, color: C.butter, p: 1.0 },
      { r: 380, color: C.peach, p: 0.7 },
      { r: 470, color: C.peach, p: 0.85 },
      { r: 580, color: C.peach, p: 0.8 },
      { r: 680, color: C.rose, p: 0.5 },
      { r: 790, color: C.mist, p: 0.8 },
      { r: 930, color: C.sky, p: 0.8 },
      { r: 1160, color: C.sky, p: 0.85 }
    ],
    { r0: BR - 14, r1: 1160, w: 22, grow: 0.3, mix: 90, whole: true, below: HZ + 8, wob: 0.5, pitch: 0.42, scale: sc }
  )
  glowIn(k, AT[0], AT[1], [{ r: 200, color: C.marigold, p: 0.32 }, { r: 340, color: C.marigold, p: 0.22 }], { r0: 190, r1: 360, w: 16, pitch: 1.6, whole: true, below: HZ - 4, rank, scale: sc })
  const top = rank(0)
  const R = rng('impact-sky')
  const clouds = [
    [-330, -126, 230, C.butter, C.ivory, 8],
    [350, -140, 250, C.butter, C.ivory, 8],
    [-560, -200, 260, C.peach, C.butter, 9],
    [560, -224, 240, C.peach, C.butter, 9],
    [-250, -282, 200, C.peach, C.ivory, 8],
    [260, -306, 220, C.peach, C.ivory, 8],
    [-90, -400, 280, C.rose, C.butter, 10],
    [150, -480, 320, C.mist, C.peach, 11],
    [-440, -440, 300, C.mist, C.peach, 10],
    [470, -540, 320, C.mist, C.rose, 11],
    [-260, -630, 360, C.ivory, C.mist, 12],
    [300, -710, 380, C.ivory, C.sky, 12]
  ]
  for (const [x, y, len, color, under, h] of clouds) {
    k.order = rank(dist([x, y], AT)) * sc
    streak(k, x, y, len, { color, under, n: 5 + Math.floor(R() * 3), h, p: 0.9 })
  }
  k.order = null
  return top
}

function hills(S) {
  const k = S.layer('hills', { rho: 1.02, veil: true, undraw: [0.02, 0.12] })
  const up = (pts) => pts.map(([x, y]) => [x, y - 14])
  const backL = up([[-940, -88], [-800, -100], [-680, -90], [-560, -104], [-450, -86], [-360, -74], [-280, -58], [-210, -44], [-170, -36]])
  const backR = up([[160, -36], [210, -46], [290, -62], [380, -78], [470, -94], [560, -86], [660, -102], [780, -92], [940, -98]])
  const frontL = up([[-940, -60], [-780, -68], [-640, -58], [-520, -64], [-410, -50], [-320, -42], [-250, -36]])
  const frontR = up([[240, -36], [320, -44], [410, -54], [500, -48], [610, -64], [760, -56], [940, -62]])
  for (const pts of [backL, backR]) {
    ridge(k, pts, HZ + 8, { colors: [C.mist, C.sky, C.ivory], w: 22, p: 1.0, ps: [1.05, 0.45, 0.4], angle: 3, turn: 9, line: false })
    const side = Math.sign(pts[0][0] + pts[pts.length - 1][0])
    const sp = spline(pts, false, 10)
    for (let i = 0; i < sp.length - 4; i += 4) {
      const seg = sp.slice(i, i + 5)
      if ((seg[4][1] - seg[0][1]) * side < 0) k.wax(seg.map((p) => [p[0], p[1] + 3]), { color: C.peach, w: 5, p: 0.75, hand: 0.6 })
    }
    contour(k, pts, { ink: 'light', p: 0.34, w: 2.2, run: 8, gap: 12 })
  }
  for (const pts of [frontL, frontR]) {
    ridge(k, pts, HZ + 8, { colors: [C.sky, C.dusk, C.peach], w: 20, p: 1.0, ps: [1.05, 0.45, 0.3], angle: -4, turn: 10, line: false })
    const sp = spline(pts, false, 10)
    for (let i = 0; i < sp.length - 4; i += 6) k.wax(sp.slice(i, i + 4).map((p) => [p[0], p[1] + 2.5]), { color: C.butter, w: 4.4, p: 0.8, hand: 0.6 })
    contour(k, pts, { ink: 'light', p: 0.4, w: 2.2, run: 8, gap: 10 })
  }
  k.hatch(up([[-640, -58], [-520, -64], [-410, -50], [-410, -36], [-640, -36]]), { angle: 64, gap: 8, p: 0.3, ink: 'light', len: 16, w: 2.1 })
  k.hatch(up([[410, -54], [500, -48], [610, -64], [610, -36], [410, -36]]), { angle: -64, gap: 8, p: 0.3, ink: 'light', len: 16, w: 2.1 })
}

function riverShape() {
  const mid = spline(
    RIVER.map((p) => [p[0], p[1]]),
    false,
    6
  )
  const wAt = (i) => {
    const t = (i / (mid.length - 1)) * (RIVER.length - 1)
    const a = Math.floor(t)
    const b = Math.min(RIVER.length - 1, a + 1)
    return lerp(RIVER[a][2], RIVER[b][2], t - a)
  }
  const up = []
  const dn = []
  for (let i = 0; i < mid.length; i++) {
    const a = mid[Math.max(0, i - 1)]
    const b = mid[Math.min(mid.length - 1, i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const nx = -(b[1] - a[1]) / l
    const ny = (b[0] - a[0]) / l
    const w = wAt(i)
    up.push([mid[i][0] + nx * w * 0.5, mid[i][1] + ny * w])
    dn.push([mid[i][0] - nx * w * 0.5, mid[i][1] - ny * w])
  }
  return { mid, up, dn, wAt }
}

function plain(S) {
  return spread(S, 'plain', { rho: 1.05, veil: true, undraw: [0.08, 0.32] }, (k, sc) => plainDraw(k, sc))
}

function plainDraw(k, sc) {
  const R = rng('impact-plain')
  const marks = []
  const rank = (y) => {
    for (const [yy, n] of marks) if (y >= yy) return n * sc
    return marks[marks.length - 1][1] * sc
  }
  const nearPal = (y) =>
    y > 380
      ? [[C.deep, C.pine, C.deep], [C.moss, C.pine]]
      : y > 250
        ? [[C.moss, C.deep, C.moss, C.deep], [C.pine, C.moss]]
        : y > 160
          ? [[C.moss, C.moss, C.leaf], [C.deep, C.marigold, C.sand]]
          : [[C.sand, C.butter, C.sand], [C.marigold, C.moss]]
  const farPal = (y) => (y < -30 ? [[C.butter, C.ivory, C.butter], [WHITE, C.sand]] : y < 10 ? [[C.butter, C.sand, C.butter], [C.marigold, C.ivory]] : [[C.sand, C.butter], [C.marigold, C.moss, C.ivory]])
  const runs = (y, top, bot) => {
    const out = []
    let a = null
    for (let x = -960; x <= 960; x += 12) {
      const on = y >= top(x) && y <= bot(x)
      if (on && a == null) a = x
      if (!on && a != null) {
        out.push([a - 10, x + 4])
        a = null
      }
    }
    if (a != null) out.push([a - 10, 970])
    return out
  }
  const row = (y, x0, x1, w, colors, ps) => {
    const pieces = x0 < 0 && x1 > 0 ? [[x0, 6 + R() * 50], [x1, -6 - R() * 50]] : Math.abs(x0) > Math.abs(x1) ? [[x0, x1]] : [[x1, x0]]
    for (const [a, b] of pieces) {
      const n = Math.max(2, Math.round(Math.abs(b - a) / 140))
      const pts = []
      for (let i = 0; i <= n; i++) pts.push([lerp(a, b, i / n), y + (R() - 0.5) * w * 0.35])
      k.wax(pts, { color: R.pick(colors[0]), w: w * (0.9 + 0.2 * R()), p: clamp(ps[0] + (R() - 0.5) * 0.12, 0.2, 1.15), boil: 0.08 })
      if (R() < 0.22) {
        const c = lerp(a, b, 0.15 + 0.5 * R())
        const q = []
        for (let i = 0; i <= n; i++) q.push([lerp(a, c, i / n), y + w * 0.3 + (R() - 0.5) * w * 0.3])
        k.wax(q, { color: R.pick(colors[1]), w: w * 0.7, p: clamp(ps[1] + (R() - 0.5) * 0.12, 0.2, 1.1), boil: 0.08 })
      }
    }
  }
  let y = 860
  while (y > HZ - 8) {
    marks.push([y, k.strokes])
    k.order = marks[Math.max(0, marks.length - 1 - Math.floor(R() * 4))][1] * sc
    const deep = y > rgAt(0) + 10
    const w = y > 500 ? 22 : y > 300 ? 17 : y > 180 ? 13 : y > 40 ? 10 : 8
    for (const [x0, x1] of runs(y, (x) => rgAt(x) - 4, () => 2000)) row(y, x0, x1, w * (deep ? 1 : 0.9), nearPal(y), [1.0, 0.7])
    for (const [x0, x1] of runs(y, (x) => hzAt(x) - 6, (x) => rgAt(x) + 4)) row(y, x0, x1, Math.min(w, 10) * (y < -20 ? 0.8 : 1), farPal(y), [1.02, 0.75])
    y -= w * 0.5 * (0.85 + 0.3 * R())
  }
  k.order = null
  marks.push([-1e9, k.strokes])
  for (let i = 0; i < 12; i++) {
    const y = HZ + 2 + i * 5.5
    const half = 280 - i * 18
    k.order = rank(y)
    const R2 = rng('bleach', i)
    for (const side of [-1, 1]) {
      const end = side * half * (0.6 + 0.6 * R2())
      const pts = [[end, y + (R2() - 0.5) * 3], [end * 0.6, y + (R2() - 0.5) * 3], [end * 0.25, y + (R2() - 0.5) * 2], [-side * 10, y]]
      k.wax(pts, { color: i < 5 ? WHITE : C.ivory, w: 10 - i * 0.4, p: 1.1 - i * 0.05, hand: 0.8 })
      const tail = side * half * (0.8 + 0.5 * R2())
      k.wax([[tail, y + 3 + (R2() - 0.5) * 3], [tail * 0.82, y + 2], [tail * 0.6, y + 3]], { color: C.ivory, w: 6, p: 0.55, hand: 0.6 })
    }
  }

  const rv = riverShape()
  const n = rv.mid.length
  for (let i = 0; i < n - 1; i += 5) {
    const j = Math.min(n - 1, i + 6)
    const poly = [...rv.up.slice(i, j + 1), ...rv.dn.slice(i, j + 1).reverse()]
    const y = rv.mid[i][1]
    const glare = 1 - smooth(60, 260, Math.abs(rv.mid[i][0]))
    k.order = rank(y)
    lay(k, poly, glare > 0.4 ? [C.ivory, WHITE, C.butter] : [C.mist, C.ivory, C.sky], { w: 4 + rv.wAt(i) * 0.5, ps: [1.1, 0.8, 0.4], angle: 2, turn: 6, register: 0.1, rows: 20 })
  }
  for (let i = 0; i < 40; i++) {
    const u = Math.pow(R(), 0.8)
    const j = Math.floor(u * (n - 1))
    const m = rv.mid[j]
    const w = rv.wAt(j)
    if (w < 2) continue
    const glare = 1 - smooth(40, 300, Math.abs(m[0]))
    const half = 3 + w * (0.5 + 0.6 * R())
    k.order = rank(m[1])
    k.wax([[m[0] - half, m[1] + (R() - 0.5) * w * 0.8], [m[0] + half, m[1] + (R() - 0.5) * w * 0.8]], { color: glare > 0.3 && R() < 0.7 ? WHITE : R.pick([C.butter, C.ivory, C.marigold]), w: 2.2 + w * 0.12, p: 1.05, hand: 0.4 })
  }
  for (let i = 0; i < n - 5; i += 5) {
    k.order = rank(rv.mid[i][1])
    k.wax(rv.dn.slice(i, i + 6), { color: C.teal, w: 2.4 + rv.wAt(i) * 0.1, p: 0.45, hand: 0.6 })
    k.wax(rv.up.slice(i, i + 6), { color: C.moss, w: 2.6 + rv.wAt(i) * 0.12, p: 0.7, hand: 0.6 })
    if (rv.wAt(i) > 7 && R() < 0.6) k.pen(rv.up.slice(i, i + 5).map((p) => [p[0], p[1] + 1]), { ink: 'light', w: 2.2, p: 0.42 })
  }

  for (let i = 0; i < RGL.length - 12; i += 10) {
    const seg = RGL.slice(i, i + 12)
    k.order = rank(seg[0][1] + 4)
    k.wax(seg.map((p) => [p[0], p[1] + 2.5]), { color: C.butter, w: 4.4, p: 0.85, hand: 0.6 })
    grassLine(k, seg.filter((p, j) => j % 2 === 0), { h: 9, density: 0.6, colors: [C.moss, C.leaf, C.marigold, C.butter], pen: 'blue', w: 3.2, step: 9 })
  }
  for (let i = 0; i < 26; i++) {
    const x = -900 + R() * 1800
    const y = rgAt(x) + 16 + Math.pow(R(), 1.3) * 640
    k.order = rank(y)
    const s = 1 + (y - 100) / 300
    k.wax([[x - (16 + R() * 34) * s, y], [x, y + (R() - 0.5) * 4], [x + (16 + R() * 34) * s, y]], { color: R.pick(y < 200 ? [C.sand, C.marigold, C.butter] : [C.moss, C.deep, C.pine]), w: (4 + R() * 4) * s, p: 0.35 + 0.25 * R(), hand: 0.6 })
  }
  for (let i = 0; i < 220; i++) {
    const x = -900 + R() * 1800
    const y = rgAt(x) + 10 + Math.pow(R(), 1.5) * 700
    const s = 0.6 + (y - 60) / 220
    const h = (5 + R() * 7) * s
    const d = away(x, y)
    const lean = (R() - 0.5) * h * 0.6 - d[0] * h * 0.25
    k.order = rank(y)
    const base = [x, y]
    const tip = [x + lean, y - h]
    if (R() < 0.12) k.pen([base, [x + lean * 0.4, y - h * 0.6], tip], { ink: 'blue', w: 2.1, p: 0.4, hand: 0.4 })
    else k.wax([base, [x + lean * 0.4, y - h * 0.6], tip], { color: R.pick(y < 180 ? [C.moss, C.marigold, C.leaf, C.butter] : [C.deep, C.pine, C.moss, C.leaf]), w: clamp(2.4 * s, 2.4, 6), p: 0.75, hand: 0.4 })
    if (R() < 0.35) k.wax([[tip[0] - lean * 0.2, tip[1] + h * 0.25], tip], { color: R() < 0.6 ? C.butter : C.ivory, w: clamp(2 * s, 2.2, 4.5), p: 0.9, hand: 0.2 })
  }
  for (let i = 0; i < 30; i++) {
    const x = -900 + R() * 1800
    const y = lerp(hzAt(x) + 3, rgAt(x) - 4, Math.pow(R(), 0.8))
    k.order = rank(y)
    const l = 10 + R() * 26
    k.wax([[x - l, y], [x, y + (R() - 0.5) * 2], [x + l, y]], { color: R.pick([C.marigold, C.ivory, C.sand]), w: 2.6 + R() * 2.4, p: 0.4 + 0.3 * R(), hand: 0.5 })
  }
  const tufts = [
    [-320, 128, 26],
    [-180, 150, 22],
    [-450, 170, 34],
    [-600, 120, 30],
    [200, 140, 26],
    [350, 120, 30],
    [470, 170, 36],
    [40, 170, 22],
    [-250, 250, 44],
    [280, 270, 48],
    [-640, 270, 56],
    [640, 250, 56],
    [-110, 360, 60],
    [140, 400, 66],
    [-400, 420, 76],
    [430, 440, 80],
    [-40, 560, 90],
    [300, 600, 100],
    [-300, 620, 100]
  ]
  for (const [x, y, h] of tufts) {
    k.order = rank(y)
    cast(k, x - h * 0.2, x + h * 0.2, y + 1, away(x, y), h * 0.8, { color: C.pine, p: 0.4, hp: 0.22, gap: 5 })
    tussock(k, x, y, h, { colors: [C.pine, C.deep, C.moss, C.teal], n: Math.round(6 + h / 14), amp: 3, pen: 'blue', seed: R() < 0.5 ? C.marigold : null })
  }
  k.order = null
  return marks[marks.length - 1][1]
}

function trees(S) {
  const k = S.layer('trees', { rho: 1.06, veil: true, undraw: [0.04, 0.17] })
  for (const [x, y, r] of MAGNOLIAS.slice(0, 3)) {
    cast(k, x - r * 0.7, x + r * 0.7, y + 1, away(x, y), r * 2.2, { p: 0.5 })
    magnolia(k, x, y, r, { line: r > 20 ? 'blue' : undefined })
  }
  for (const [x, y, h, lean] of PALMS) {
    if (h > 60) {
      const d = away(x, y)
      cast(k, x - 5, x + 5, y + 1, d, h * 1.1, { p: 0.45 })
      const e = [x + d[0] * h * 1.15, y + d[1] * h * 1.15]
      const blob = dense(ellipse(e[0], e[1], h * 0.22, h * 0.07, 10, Math.atan2(d[1], d[0]) + Math.PI / 2), true, 5)
      k.scribble(blob, { color: C.moss, w: 8, p: 0.45, angle: 4, register: 0.2 })
      k.hatch(blob, { angle: 58, gap: 4.6, p: 0.3, w: 2, ink: 'blue', len: 14, coverage: 0.8 })
    }
    palm(k, x, y, h, { lean, amp: h > 60 ? 5 : 2, light: x < 0 ? 1 : -1 })
  }
  for (const [x, y, r] of MAGNOLIAS.slice(3)) magnolia(k, x, y, r, { light: x < 0 ? 1 : -1 })
}

function herdLayer(S) {
  const h = herd(S, 'herd', HERD, { rho: 1.03 })
  h.layer.veil = true
  h.layer.undraw = [0.09, 0.22]
  return h
}

function flight(S) {
  const { ink, rig, layer } = S.puppet('flight', { rho: 1.02, veil: true, undraw: [0.06, 0.2] })
  ink.boilPen = 0.5
  const birds = [
    pterosaur(ink, rig, 'A', { s: 0.9, x: -260, y: -236, speed: 10, dir: -1, span: 820 }),
    pterosaur(ink, rig, 'B', { s: 0.75, x: 330, y: -282, speed: 8, dir: 1, color: C.dusk, span: 820 }),
    pterosaur(ink, rig, 'C', { s: 0.6, x: -470, y: -168, speed: 12, dir: -1, color: C.dusk, span: 820 })
  ]
  return (t) => birds.forEach((b) => b.fly(t))
}

function groundLine(S) {
  const k = S.layer('line', { rho: 1.05, veil: true, undraw: [0.42, 0.56] })
  const R = rng('impact-line')
  const rg = spline(RIDGE, false, 6)
  const left = rg.filter((p) => p[0] <= -58)
  const right = rg.filter((p) => p[0] >= 56).reverse()
  for (const side of [left, right]) {
    const n = side.length
    const cuts = [0, Math.round(n * (0.36 + 0.08 * R())), Math.round(n * (0.7 + 0.08 * R())), n - 1]
    for (let i = 0; i < 3; i++) k.pen(side.slice(Math.max(0, cuts[i] - 2), cuts[i + 1] + 1), { ink: 'blue', w: 2.6, p: 0.5 + 0.08 * R(), hand: 0.9 })
  }
}

function kings(S) {
  const rex = reversed(S, (s) => trex(s, 'rex', { s: 0.5, rho: 1.05, x: REX[0], y: REX[1] }))
  fit(rex.layer, 0.14, 0.27)
  cast(rex.ink, -40, 40, 1, away(REX[0], REX[1]), 190, { p: 0.5 })
  const trike = reversed(S, (s) => triceratops(s, 'trike', { s: 0.56, rho: 1.05, x: TRIKE[0], y: TRIKE[1], flip: true }))
  fit(trike.layer, 0.2, 0.33)
  const dt = away(TRIKE[0], TRIKE[1])
  cast(trike.ink, -44, 44, 1, [-dt[0], dt[1]], 190, { p: 0.5 })
  return { rex, trike }
}

export default {
  id: 'impact',
  ma: 66,
  ratio: 5,
  center: [0, 0],
  alt: 'The light, 66 million years ago. On the wide golden plain a white light rises at the horizon, without a sound. The herd, the Tyrannosaurus, the Triceratops and her calf lift their heads, and as you go nearer the pen takes its lines back: the hills, the trees, the herd, the kings, until only the calf is left, and then the light.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    S.portal()
    bloom(S, AT, BR, { undraw: [0.54, 0.8] })
    hills(S)
    groundLine(S)
    plain(S)
    trees(S)
    const flock = herdLayer(S)
    const fly = flight(S)
    const { rex, trike } = kings(S)
    const baby = calf(S, 'calf', { s: 1.05, rho: 1.05, x: CALF[0], y: CALF[1], flip: true, veil: true, undraw: [0.3, 0.47], shadow: (() => { const d = away(CALF[0], CALF[1]); return [-d[0], d[1]] })(), shadowLen: 120 })
    const wave = ring({ period: 12, travel: 9.5, r0: 150, r1: 1150 })
    light(S, AT, wave, { trees: [[-440, -90], [460, -100], [-386, 26], [356, 34], [-150, 58], [-250, -36], [236, -36], [-540, -40], [420, -40]] })
    const bug = dragonfly(S, 'dragonfly', { rho: 1.1, s: 1 })
    const lift = (s) => smooth(0.1, 1.1, s) * (1 - smooth(5.5, 8.5, s))
    const REXHEAD = [REX[0] + 45, REX[1] - 60]
    const TRIKEHEAD = [TRIKE[0] - 50, TRIKE[1] - 40]
    const CALFHEAD = [CALF[0] - 30, CALF[1] - 30]
    S.tick((t, env) => {
      const f = env.f ?? 0
      const up = (p) => Math.max(lift(wave.since(t, dist(p, AT))), smooth(0.06, 0.3, f))
      flock.pose(t, (a) => 0.5 * up([a.x, a.y - 10]))
      fly(t)
      rex.pose(t, { lift: 0.7 * up(REXHEAD) })
      trike.pose(t, { nod: -0.3 * up(TRIKEHEAD) })
      baby.pose(t, { lift: up(CALFHEAD) })
      const c = t % 14
      let x = 0
      let y = 4000
      let s = 1
      let rot = 0
      let flip = false
      if (c < 2.4) {
        const u = smooth(0, 2.4, c)
        x = lerp(8, 4, u) + 8 * Math.sin(c * 3)
        y = lerp(-50, 34, u)
        s = lerp(0.14, 0.42, u)
        rot = 0.5
      } else if (c < 6.2) {
        const u = c - 2.4
        x = 4 + 18 * Math.sin(u * 1.7) + 6 * Math.sin(u * 4.3)
        y = 34 + 8 * Math.sin(u * 2.3) - 4 * Math.cos(u * 5.1)
        s = 0.44
        flip = Math.cos(u * 1.7) < 0
        rot = 0.12 * Math.sin(u * 3)
      } else if (c < 8.8) {
        const u = Math.pow((c - 6.2) / 2.6, 1.5)
        x = lerp(4, 760, u)
        y = lerp(34, 236, u) - 70 * Math.sin(Math.PI * u)
        s = lerp(0.44, 3.8, Math.pow(u, 1.4))
        rot = 0.32 - 0.5 * Math.cos(Math.PI * u) * 0.5
      }
      bug.rig.place({ x, y, s, rot: flip ? -rot : rot, flip })
      const beat = Math.floor(t * 12) % 2
      bug.rig.set('wingA', { sy: beat ? 1 : 0.35, rot: beat ? 0.1 : -0.1 })
      bug.rig.set('wingB', { sy: beat ? 0.4 : 1, rot: beat ? -0.1 : 0.12 })
    })
  }
}
