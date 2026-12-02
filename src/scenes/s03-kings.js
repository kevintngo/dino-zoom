import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, spline, arc } from '../engine/geom.js'
import { lay, bands, ridge, heightAt, streak, grassLine, spiral, contour } from '../kit/paint.js'
import { fern } from '../kit/plants.js'
import { magnolia, palm, tussock } from '../kit/kings-flora.js'
import { blinkAt } from '../kit/beast.js'
import { calf, calfEye } from '../kit/kings-calf.js'
import { trex, roarAt, roarCurve } from '../kit/trex.js'
import { triceratops, pawAt, pawCurve } from '../kit/triceratops.js'
import { dragonfly } from '../kit/bugs.js'
import { herd } from '../kit/kings-herd.js'
import { pterosaur } from '../kit/kings-pterosaur.js'

const CENTER = [0, -60]
const AT = [0, 20]
const ER = 64
const SUN = [-392, -252]
const COMET = [194, -304]
const TILT = -0.26
const KY = -148
const REX = [-164, KY]
const TRIKE = [166, KY]
const frac = (v) => v - Math.floor(v)
const hush = (n) => frac(Math.sin(n * 91.7) * 43758.5453)
const R0 = rng('kings-hole')
const hole = ellipse(AT[0], AT[1], ER, ER, 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.3) + 0.006 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})

const STAND = [
  [-880, 70],
  [-660, 44],
  [-500, -14],
  [-410, -90],
  [-340, -138],
  [-250, -152],
  [-100, -158],
  [60, -158],
  [220, -154],
  [400, -150],
  [600, -142],
  [880, -136]
]

const NEAR = [
  [-880, 96],
  [-640, 92],
  [-470, 110],
  [-300, 126],
  [-100, 132],
  [100, 130],
  [260, 120],
  [400, 102],
  [540, 86],
  [700, 68],
  [880, 74]
]

function sky(S) {
  const k = S.layer('sky', { rho: 0.2 })
  const R = rng('kings-sky')
  bands(k, -900, 900, [
    { y0: -920, y1: -680, color: C.sky, p: 0.9, w: 60, len: 520 },
    { y0: -700, y1: -560, color: C.mist, p: 0.92, w: 54, len: 480 },
    { y0: -580, y1: -450, color: C.ivory, p: 0.95, w: 48, len: 460 },
    { y0: -470, y1: -350, color: C.butter, p: 0.9, w: 44, len: 440 },
    { y0: -370, y1: -285, color: C.butter, p: 1.0, w: 40, len: 420 },
    { y0: -298, y1: -230, color: C.peach, p: 0.95, w: 36, len: 400 },
    { y0: -244, y1: -120, color: C.marigold, p: 0.85, w: 34, len: 380 }
  ])
  bands(k, -900, 900, [
    { y0: -720, y1: -640, color: C.sky, p: 0.5, w: 30, n: 2, len: 380 },
    { y0: -620, y1: -540, color: C.mist, p: 0.5, w: 28, n: 2, len: 360 },
    { y0: -520, y1: -430, color: C.butter, p: 0.5, w: 26, n: 2, len: 340 },
    { y0: -430, y1: -350, color: C.ivory, p: 0.45, w: 22, n: 2, len: 300 },
    { y0: -350, y1: -280, color: C.peach, p: 0.55, w: 24, n: 2, len: 320 },
    { y0: -306, y1: -246, color: C.marigold, p: 0.5, w: 18, n: 2, len: 300 },
    { y0: -262, y1: -214, color: C.rose, p: 0.5, w: 15, n: 2, len: 260 }
  ])
  for (const [dx, dy, len, color, h] of [
    [-30, -44, 430, C.butter, 12],
    [60, -20, 560, C.butter, 12],
    [-10, 6, 480, C.butter, 12],
    [40, 26, 400, C.butter, 11],
    [10, -8, 320, C.ivory, 9],
    [-40, 16, 260, C.ivory, 8]
  ])
    streak(k, SUN[0] + dx, SUN[1] + dy, len, { color, n: 4, h, p: 0.95 })
  k.wax(spiral(SUN[0], SUN[1], 44, 3.4, { inward: true, core: 0.05, start: R() * 6 }), { color: C.marigold, w: 18, p: 1.1, hand: 1.3 })
  k.wax(spiral(SUN[0], SUN[1], 34, 2.6, { inward: true, core: 0.1, start: R() * 6, dir: -1 }), { color: C.butter, w: 15, p: 1.0, hand: 1.3 })
  k.wax(spiral(SUN[0] - 4, SUN[1] - 6, 16, 1.6, { inward: true, core: 0.1, start: R() * 6 }), { color: C.ivory, w: 11, p: 0.9, hand: 1.2 })
  k.ellipse(SUN[0], SUN[1], 47, 46, { tool: 'wax', color: C.tangerine, w: 4, p: 0.6, n: 26 })
  const clouds = [
    [-330, -268, 200, C.ivory, C.rose, 7],
    [-560, -292, 200, C.peach, C.rose, 8],
    [-120, -330, 190, C.ivory, C.peach, 8],
    [330, -350, 210, C.ivory, C.peach, 8],
    [470, -262, 190, C.peach, C.rose, 8],
    [40, -274, 150, C.peach, C.rose, 6],
    [-250, -420, 260, C.ivory, C.peach, 10],
    [190, -470, 300, C.ivory, C.butter, 10],
    [-470, -520, 260, C.ivory, C.mist, 10],
    [420, -590, 320, C.ivory, C.mist, 11],
    [-150, -640, 340, C.ivory, C.mist, 11],
    [-620, -400, 200, C.ivory, C.peach, 9],
    [640, -440, 220, C.ivory, C.peach, 9],
    [260, -760, 380, C.mist, C.sky, 12],
    [-500, -780, 360, C.mist, C.sky, 12]
  ]
  for (const [x, y, len, color, under, h] of clouds) streak(k, x, y, len, { color, under, n: 5 + Math.floor(R() * 3), h, p: 0.9 })
  const hillA = [
    [-900, -224],
    [-720, -238],
    [-580, -228],
    [-460, -234],
    [-340, -224],
    [-200, -234],
    [-60, -224],
    [80, -232],
    [220, -244],
    [330, -250],
    [430, -238],
    [560, -246],
    [720, -232],
    [900, -238]
  ]
  ridge(k, hillA, -110, { colors: [C.mist, C.sky], w: 24, p: 1.0, ps: [1.05, 0.5], angle: 3, turn: 9, line: false })
  for (const [x0, x1] of [[-330, -240], [100, 200], [240, 320], [470, 550], [-560, -470]]) {
    const pts = spline(hillA, false, 12).filter((p) => p[0] > x0 && p[0] < x1)
    if (pts.length > 2) k.wax(pts.map((p) => [p[0], p[1] + 3]), { color: C.peach, w: 6, p: 0.7, hand: 0.6 })
  }
  contour(k, hillA, { ink: 'light', p: 0.34, w: 2.2, run: 8, gap: 12 })
  const hillB = [
    [-900, -208],
    [-660, -218],
    [-500, -211],
    [-320, -220],
    [-140, -212],
    [30, -217],
    [200, -223],
    [380, -215],
    [540, -224],
    [700, -215],
    [900, -219]
  ]
  ridge(k, hillB, -110, { colors: [C.sky, C.dusk, C.slate], w: 22, p: 1.0, ps: [1.05, 0.5, 0.22], angle: -4, turn: 10, line: false })
  k.hatch([[-320, -220], [-140, -212], [30, -217], [30, -202], [-320, -202]], { angle: 64, gap: 8, p: 0.32, ink: 'light', len: 18, w: 2.2 })
  k.hatch([[200, -223], [380, -215], [540, -224], [540, -204], [200, -204]], { angle: 64, gap: 8, p: 0.32, ink: 'light', len: 18, w: 2.2 })
  contour(k, hillB, { ink: 'light', p: 0.4, w: 2.2, run: 8, gap: 10 })
  return k
}

const RIVER = [
  [760, -199, 2],
  [520, -197, 2.5],
  [300, -193, 3.5],
  [120, -188, 4.5],
  [-80, -184, 6],
  [-250, -178, 8],
  [-380, -163, 13],
  [-456, -126, 22],
  [-474, -72, 34],
  [-530, -12, 50],
  [-650, 46, 70],
  [-900, 110, 96]
]

function riverShape() {
  const mid = spline(
    RIVER.map((p) => [p[0], p[1]]),
    false,
    10
  )
  const wAt = (x, y) => {
    let best = 0
    let bd = Infinity
    for (let i = 0; i < RIVER.length; i++) {
      const d = Math.hypot(RIVER[i][0] - x, RIVER[i][1] - y)
      if (d < bd) {
        bd = d
        best = i
      }
    }
    const a = RIVER[best]
    const b = RIVER[Math.min(RIVER.length - 1, best + 1)]
    const c = RIVER[Math.max(0, best - 1)]
    const db = Math.hypot(b[0] - x, b[1] - y)
    const dc = Math.hypot(c[0] - x, c[1] - y)
    const o = db < dc ? b : c
    const t = bd / (bd + Math.min(db, dc) || 1)
    return lerp(a[2], o[2], t)
  }
  const up = []
  const dn = []
  for (let i = 0; i < mid.length; i++) {
    const a = mid[Math.max(0, i - 1)]
    const b = mid[Math.min(mid.length - 1, i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const nx = -(b[1] - a[1]) / l
    const ny = (b[0] - a[0]) / l
    const w = wAt(mid[i][0], mid[i][1])
    up.push([mid[i][0] + nx * w, mid[i][1] + ny * w * 0.6])
    dn.push([mid[i][0] - nx * w, mid[i][1] - ny * w * 0.6])
  }
  return { mid, up, dn, poly: [...up, ...dn.slice().reverse()] }
}

function plain(S) {
  const k = S.layer('plain', { rho: 0.45 })
  const R = rng('kings-plain')
  const top = [
    [-900, -204],
    [-600, -207],
    [-300, -205],
    [0, -207],
    [300, -205],
    [600, -208],
    [900, -205]
  ]
  ridge(k, top, 420, { colors: [C.butter, C.sand, C.moss], w: 30, p: 1.0, ps: [1.05, 0.5, 0.3], angle: 1, turn: 4, line: false })
  bands(k, -900, 900, [
    { y0: -202, y1: -188, color: C.moss, p: 0.55, w: 8, n: 2, len: 200 },
    { y0: -188, y1: -160, color: C.marigold, p: 0.4, w: 10, n: 2, len: 240 },
    { y0: -150, y1: -100, color: C.moss, p: 0.4, w: 14, n: 3, len: 260 },
    { y0: -90, y1: 120, color: C.leaf, p: 0.3, w: 18, n: 5, len: 280 }
  ])
  for (let i = 0; i < 46; i++) {
    const x = -880 + i * 39 + (R() - 0.5) * 30
    if (R() < 0.3) continue
    const y = -205 + R() * 5
    const r = 4 + R() * 6
    k.wax([[x - r, y], [x, y - r * (0.7 + R())], [x + r, y]], { color: R.pick([C.lagoon, C.teal, C.dusk]), w: 5 + R() * 4, p: 0.7, hand: 0.5 })
  }
  const rv = riverShape()
  lay(k, rv.poly, [C.mist, C.sky], { w: 12, p: 1.1, ps: [1.15, 0.5], angle: 4, turn: 8, register: 0.15, rows: 20 })
  for (let i = 0; i < 40; i++) {
    const t = Math.pow(R(), 0.6)
    const j = Math.floor(t * (rv.mid.length - 1))
    const m = rv.mid[j]
    const half = Math.abs(rv.up[j][1] - rv.dn[j][1]) * 0.5 + Math.abs(rv.up[j][0] - rv.dn[j][0]) * 0.3
    if (half < 4) continue
    const y = m[1] + (R() - 0.5) * half * 1.2
    const len = 8 + half * (0.6 + R())
    k.wax([[m[0] - len, y], [m[0] + (R() - 0.5) * 6, y + (R() - 0.5) * 2], [m[0] + len, y]], { color: R.pick([C.butter, C.ivory, C.peach, C.marigold]), w: 3 + half * 0.08, p: 0.9, hand: 0.5 })
  }
  k.wax(rv.up.filter((p, i) => i % 2 === 0), { color: C.teal, w: 4, p: 0.55, hand: 0.8 })
  k.wax(rv.dn.filter((p, i) => i % 2 === 0), { color: C.moss, w: 4.5, p: 0.75, hand: 0.8 })
  contour(k, rv.dn.filter((p) => p[0] < -200), { ink: 'light', p: 0.5, w: 2.4, run: 10 })
  contour(k, rv.up.filter((p) => p[0] < -330), { ink: 'light', p: 0.45, w: 2.4, run: 8 })
  for (let i = 0; i < 9; i++) {
    const j = Math.floor((0.55 + 0.4 * R()) * (rv.mid.length - 1))
    const m = rv.mid[j]
    k.pen([[m[0] - 10 - R() * 14, m[1] + (R() - 0.5) * 20], [m[0] + 10 + R() * 14, m[1] + (R() - 0.5) * 20]], { ink: 'light', w: 2.2, p: 0.4, hand: 0.4 })
  }
  for (let i = 0; i < 22; i++) {
    const x = -860 + R() * 1720
    const y = -198 + R() * 30
    k.wax([[x - 12 - R() * 22, y], [x, y + (R() - 0.5) * 3], [x + 12 + R() * 22, y]], { color: R.pick([C.sand, C.moss, C.ivory, C.clay]), w: 3 + R() * 3, p: 0.45 + 0.3 * R(), hand: 0.5 })
  }
  return k
}

function stand(S) {
  const k = S.layer('stand', { rho: 0.6 })
  const R = rng('kings-stand')
  const r = ridge(k, STAND, 620, { colors: [C.butter, C.sand], w: 34, p: 1.0, ps: [1.1, 0.6], angle: 2, turn: 5, line: false })
  for (let i = 0; i < 90; i++) {
    const x = -860 + R() * 1720
    const y = heightAt(r.top, x) + 10 + R() * 360
    k.wax([[x - 24 - R() * 60, y], [x, y + (R() - 0.5) * 5], [x + 24 + R() * 60, y]], { color: R.pick([C.marigold, C.sand, C.ivory, C.peach, C.moss, C.sand, C.clay]), w: 5 + R() * 9, p: 0.4 + 0.3 * R(), hand: 0.6 })
  }
  const edge = spline(STAND, false, 12)
  for (let i = 0; i < edge.length - 3; i += 3) if (R() < 0.7) k.wax([edge[i], edge[i + 1], edge[i + 2]].map((p) => [p[0], p[1] + 2]), { color: C.butter, w: 4.5, p: 0.85, hand: 0.6 })
  grassLine(k, STAND, { h: 9, density: 0.75, colors: [C.moss, C.leaf, C.marigold, C.butter], pen: 'blue', w: 3.4 })
  contour(k, STAND.slice(0, 5), { ink: 'light', p: 0.5, w: 2.4, run: 9 })
  return { k, r, R }
}

function near(S) {
  const k = S.layer('near', { rho: 0.85, draw: [0.3, 0.5] })
  const R = rng('kings-near')
  const r = ridge(k, NEAR, 860, { colors: [C.moss, C.deep, C.clay], w: 40, p: 1.0, ps: [1.08, 0.55, 0.3], angle: -2, turn: 7, line: false })
  for (let i = 0; i < 80; i++) {
    const x = -860 + R() * 1720
    const y = heightAt(r.top, x) + 14 + R() * 560
    k.wax([[x - 18 - R() * 40, y], [x, y + (R() - 0.5) * 6], [x + 18 + R() * 40, y]], { color: R.pick([C.pine, C.deep, C.moss, C.teal, C.clay, C.marigold, C.deep]), w: 6 + R() * 9, p: 0.45 + 0.3 * R() })
  }
  const edge = spline(NEAR, false, 12)
  for (let i = 0; i < edge.length - 3; i += 3) if (R() < 0.65) k.wax([edge[i], edge[i + 1], edge[i + 2]].map((p) => [p[0], p[1] + 2]), { color: C.marigold, w: 5, p: 0.8, hand: 0.6 })
  grassLine(k, NEAR, { h: 20, density: 0.85, colors: [C.deep, C.pine, C.moss, C.teal], pen: 'blue', w: 4.6 })
  return { k, r, R }
}

function front(S) {
  const a = S.layer('front', { rho: 1.25 })
  const R = rng('kings-front')
  const dark = [C.pine, C.deep, C.teal]
  for (const side of [-1, 1]) {
    fern(a, side * 440, 322, 1.2, { amp: 6, colors: [C.pine, C.deep], lean: -side * 0.3 })
    fern(a, side * 300, 530, 1.4, { amp: 6, colors: [C.pine, C.teal], lean: -side * 0.2 })
    fern(a, side * 560, 400, 1.7, { amp: 8, colors: [C.pine, C.deep], lean: -side * 0.32 })
    fern(a, side * 620, 620, 2.2, { amp: 8, colors: [C.pine, C.deep] })
    tussock(a, side * 520, 304, 120, { colors: dark, n: 11, pen: 'blue' })
    tussock(a, side * 356, 336, 84, { colors: dark, n: 9, seed: C.sand })
    tussock(a, side * 210, 520, 96, { colors: dark, n: 10, pen: 'blue', seed: C.sand })
    tussock(a, side * 96, 556, 84, { colors: dark, n: 9 })
    tussock(a, side * 440, 470, 150, { colors: dark, n: 12, pen: 'blue', seed: C.marigold })
    tussock(a, side * 250, 660, 130, { colors: dark, n: 12 })
  }
  fern(a, 30, 800, 2.4, { amp: 8, colors: [C.pine, C.deep] })
  tussock(a, -20, 600, 100, { colors: dark, n: 12, pen: 'blue' })
  for (let i = 0; i < 16; i++) {
    const x = -760 + i * 100 + (R() - 0.5) * 60
    tussock(a, x, 760 + R() * 40, 130 + R() * 60, { colors: dark, n: 10 })
  }
}

const TUFTS = [
  [-424, -40, 15],
  [-296, -16, 12],
  [-474, 34, 17],
  [-244, -112, 10],
  [262, -112, 10],
  [296, 14, 15],
  [424, -18, 13],
  [226, -44, 11],
  [486, 44, 16],
  [352, 72, 13],
  [12, -136, 8],
  [566, -60, 12],
  [-566, -8, 13],
  [-380, 70, 14]
]

const HERD = [
  { x: -236, y: -170, s: 0.62, at: 0.03 },
  { x: 300, y: -176, s: 0.62, flip: true, at: 0.06 },
  { x: 8, y: -184, s: 0.46, at: 0.09 },
  { x: -344, y: -183, s: 0.5, at: 0.12 },
  { x: 410, y: -171, s: 0.68, flip: true, at: 0.15 },
  { x: 366, y: -185, s: 0.48, flip: true, at: 0.18 },
  { x: -486, y: -180, s: 0.54, at: 0.2 },
  { x: -590, y: -188, s: 0.46, at: 0.22 },
  { x: 610, y: -182, s: 0.5, flip: true, at: 0.24 }
]

function shadow(k, x0, x1, y, h, o = {}) {
  const pts = dense(
    [
      [x0, y],
      [lerp(x0, x1, 0.3), y - h * 0.5],
      [lerp(x0, x1, 0.8), y - h * 0.2 + (o.drop ?? 10) * 0.8],
      [x1, y + (o.drop ?? 10)],
      [lerp(x0, x1, 0.7), y + h * 0.6 + (o.drop ?? 10) * 0.7],
      [lerp(x0, x1, 0.2), y + h * 0.6]
    ],
    true,
    6
  )
  k.scribble(pts, { color: o.color ?? C.moss, w: Math.max(4, h * 0.5), p: o.p ?? 0.5, angle: 3, register: 0.2 })
  k.scribble(pts, { color: C.teal, w: Math.max(4, h * 0.4), p: 0.3, angle: -6, register: 0.3, coverage: 0.7 })
  k.hatch(pts, { angle: o.angle ?? 58, gap: o.gap ?? 5, p: o.hp ?? 0.34, w: 2.1, ink: 'blue', len: 14, coverage: 0.85 })
}

function aloft(S) {
  const { ink, rig } = S.puppet('aloft', { rho: 0.22 })
  ink.boilPen = 0.5
  const a = pterosaur(ink, rig, 'A', { s: 1.0, x: -170, y: -312, speed: 7, dir: 1 })
  const b = pterosaur(ink, rig, 'B', { s: 0.85, x: 150, y: -470, speed: 5, dir: -1, color: C.dusk })
  rig.bone('tailA', { at: COMET })
  rig.bone('tail', { parent: 'tailA', at: COMET })
  rig.bone('star', { at: COMET })
  rig.bone('glint', { at: COMET })
  const [x, y] = COMET
  ink.bind(rig.rigid('tail'), () => {
    ink.wax([[x + 5, y - 2], [x + 16, y - 2.6], [x + 27, y - 2]], { color: C.ivory, w: 3.2, p: 0.7, hand: 0.4 })
    ink.wax([[x + 5, y + 2], [x + 14, y + 2.4], [x + 22, y + 1.6]], { color: C.peach, w: 3, p: 0.75, hand: 0.4 })
    ink.pen([[x + 7, y], [x + 20, y + 0.4], [x + 33, y - 0.4]], { ink: 'light', w: 2.2, p: 0.7, hand: 0.5 })
    ink.pen([[x + 8, y - 4.6], [x + 19, y - 5]], { ink: 'light', w: 2, p: 0.5, hand: 0.5 })
  })
  ink.pen(arc(x, y, 10.5, 0.7, 0.7 + TAU * 0.84, 14, 9.4), { ink: 'light', w: 2.2, p: 0.75 })
  ink.bind(rig.rigid('glint'), () => {
    for (let i = 0; i < 3; i++) {
      const g = (i / 3) * TAU + 2.6
      ink.pen([[x + Math.cos(g) * 13.5, y + Math.sin(g) * 13.5], [x + Math.cos(g) * 17, y + Math.sin(g) * 17]], { ink: 'white', w: 2, p: 0.85, hand: 0 })
    }
  })
  ink.bind(rig.rigid('star'), () => {
    ink.wax(spiral(x, y, 2.5, 1.5, { core: 0.2 }), { color: C.scarlet, w: 5.4, p: 1.25, hand: 0, boil: 0.25 })
  })
  const dir = -0.36
  return (t, env) => {
    a.fly(t)
    b.fly(t)
    const grow = 1 + 1.1 * smooth(0.02, 0.34, env.f)
    rig.set('tailA', { rot: dir, sx: grow })
    rig.set('tail', { rot: 0 })
    const k = Math.floor(t * 6)
    const tw = hush(k * 0.37)
    rig.set('star', { sx: 0.9 + 0.28 * tw, sy: 0.9 + 0.28 * tw })
    rig.set('glint', { rot: k * 0.4, sx: 0.5 + 0.9 * hush(k * 0.61 + 3), sy: 0.5 + 0.9 * hush(k * 0.61 + 3) })
  }
}

export default {
  id: 'kings',
  ma: 66,
  ratio: 11,
  center: CENTER,
  alt: 'The last evening, 66 million years ago. On a golden plain a Tyrannosaurus and a Triceratops face each other while duck-billed dinosaurs graze by a river. In front, a Triceratops calf has stopped chewing to look up at a small red star that was not in the sky yesterday.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    const fly = aloft(S)
    plain(S)
    const duck = herd(S, 'herd', HERD, { rho: 0.45 })
    const st = stand(S)
    shadow(st.k, REX[0] - 30, REX[0] + 180, KY + 2, 9, { drop: 9 })
    shadow(st.k, TRIKE[0] - 62, TRIKE[0] + 170, KY + 2, 10, { drop: 9 })
    magnolia(st.k, 334, -72, 30)
    shadow(st.k, 330, 420, -70, 9, { drop: 5, p: 0.4 })
    magnolia(st.k, 478, -106, 22)
    shadow(st.k, 476, 540, -105, 7, { drop: 4, p: 0.4 })
    magnolia(st.k, -322, -92, 24)
    shadow(st.k, -324, -250, -90, 7, { drop: 5, p: 0.4 })
    for (const [x, y, h] of TUFTS) {
      shadow(st.k, x - 2, x + h * 3.4, y + 1, 3.4, { drop: h * 0.3, p: 0.4, gap: 4.4 })
      tussock(st.k, x, y, h, { colors: [C.moss, C.leaf, C.marigold, C.deep], n: 6, amp: 2, pen: 'blue' })
    }
    const rex = trex(S, 'rex', { s: 0.76, rho: 0.6, x: REX[0], y: REX[1] })
    const trike = triceratops(S, 'trike', { s: 0.85, rho: 0.6, x: TRIKE[0], y: TRIKE[1], flip: true })
    let rr = { u: -1 }
    let pw = { u: -1 }
    S.live('roar', { rho: 0.6 }, (k) => {
      if (rr.u >= 0.16 && rr.u < 0.84) {
        const m = rex.mouth()
        const dir = rex.aim()
        const u = (rr.u - 0.16) / 0.68
        for (let i = 0; i < 4; i++) {
          const v = (u * 2.2 + i * 0.25) % 1
          const rad = 10 + v * 40
          const half = 0.62 - v * 0.14
          k.pen(arc(m[0], m[1], rad, dir - half, dir + half, 7), { ink: 'blue', w: 2.5, p: 0.7 * (1 - v) * smooth(0, 0.12, u) * (1 - smooth(0.85, 1, u)) + 0.05, hand: 0.6, seed: i, boil: 0.5 })
        }
      }
      if (pw.scrape >= 0) {
        const h = trike.hoof()
        for (let i = 0; i < 3; i++) {
          const v = clamp(pw.scrape * 1.2 - i * 0.12)
          if (v <= 0) continue
          k.wax(arc(h[0] + 8 + v * 16 + i * 5, h[1] - 2 - v * 7 - i * 2, 4 + v * 5, Math.PI * 1.05, Math.PI * 1.9, 5), { color: i % 2 ? C.ivory : C.sand, w: 4, p: 0.9 * (1 - v), hand: 0.5, seed: 20 + i, boil: 0.5 })
        }
      }
    })
    const nr = near(S)
    for (const [x0, x1, y, h] of [[-510, -300, 152, 7], [-572, -430, 172, 6], [508, 740, 112, 7], [392, 560, 154, 16], [250, 340, 172, 9], [-640, -530, 142, 11]]) shadow(nr.k, x0, x1, y, h, { drop: (x1 - x0) * 0.1, color: C.pine, p: 0.5, hp: 0.24, gap: 6 })
    palm(nr.k, -512, 150, 216, { lean: 0.1 })
    palm(nr.k, -574, 170, 150, { lean: -0.12 })
    palm(nr.k, 506, 110, 250, { lean: -0.1 })
    magnolia(nr.k, 392, 150, 64, { line: 'blue' })
    magnolia(nr.k, 250, 170, 34)
    magnolia(nr.k, -640, 140, 44)
    const baby = calf(S, { at: AT, r: ER, tilt: TILT, draw: [0.36, 0.58] })
    const perch = baby.H([177, -86])
    const bug = dragonfly(S, 'dragonfly', { rho: 1, s: 0.72 })
    S.portal()
    const eye = calfEye(S, { at: AT, r: ER, tilt: TILT })
    const near2 = (p, c, d) => !!p && Math.hypot(p.x - c[0], p.y - c[1]) < d
    S.tick((t, env) => {
      fly(t, env)
      duck.pose(t, (a) => (env.f - a.at) / 0.035)
      const poke = env.poke
      rr = near2(poke, [REX[0] + 30, KY - 60], 130) && poke.age < 3.4 ? roarCurve(poke.age / 3.4) : roarAt(t)
      rex.pose(t, { lift: rr.lift, roar: rr.roar })
      pw = near2(poke, [TRIKE[0] - 30, KY - 50], 120) && poke.age < 4.2 ? pawCurve(poke.age / 4.2) : pawAt(t)
      trike.pose(t, { low: pw.low, paw: pw.paw, lift: pw.lift, wag: pw.low })
      const tickle = near2(poke, [AT[0] - 40, AT[1]], 230) && poke.age < 0.5 ? Math.sin((poke.age / 0.5) * Math.PI) : 0
      baby.pose(t, { flick: tickle })
      const cyc = (t + 5) % 16
      const hop = cyc < 2.6 ? Math.sin((cyc / 2.6) * Math.PI) : 0
      bug.rig.place({ x: perch[0] - 2 + hop * 16 * Math.sin(cyc * 2.4), y: perch[1] - 5 - hop * 22, rot: -0.5 + hop * 0.35 })
      const beat = Math.floor(t * 12) % 2
      const rest = Math.max(0, Math.sin(t * 0.9) - 0.9) * 6
      bug.rig.set('wingA', hop > 0.03 ? { sy: beat ? 1 : 0.35, rot: beat ? 0.1 : -0.1 } : { sy: 1 - rest * 0.3, rot: 0.06 })
      bug.rig.set('wingB', hop > 0.03 ? { sy: beat ? 0.4 : 1, rot: beat ? -0.1 : 0.12 } : { sy: 1 - rest * 0.3, rot: -0.06 })
      const k = Math.floor(t / 2.6)
      const dx = COMET[0] - AT[0]
      const dy = COMET[1] - AT[1]
      const d = Math.hypot(dx, dy)
      eye.look((dx / d) * 9 + (hush(k) - 0.5) * 3.4, (dy / d) * 9 + (hush(k + 13) - 0.5) * 2.4)
      eye.blink(env.f < 0.08 ? Math.max(blinkAt(t, 4.7, 1.3), tickle > 0.2 ? 1 : 0) : 0)
    })
    front(S)
  }
}
