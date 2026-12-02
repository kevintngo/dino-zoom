import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth, ease } from '../engine/rng.js'
import { ellipse, dense, blob, arc, spline } from '../engine/geom.js'
import { lay, bands, ridge, heightAt, streak, pebbles, grassLine, contour } from '../kit/paint.js'
import { fern, horsetail, cycad, conifer, araucaria, bush, treeFern, fiddlehead } from '../kit/plants.js'
import { coat, tint } from '../kit/beast.js'
import { hatchling, sneeze } from '../kit/hatchling.js'
import { dragonflies } from '../kit/chase-flies.js'
import { fallenLog, logTop, lizard, drinker } from '../kit/chase-bank.js'
import { whipStem, ring, spray, crown, puff, snapMarks, collar } from '../kit/chase-fx.js'
import { postosuchus, gallop, amble } from '../kit/chase-posto.js'
import { SAGE, thicketBack, thicketFront, thicketNear } from '../kit/chase-thicket.js'

const MOUTH = [236, 295, -14, 132]
const SHORE = [
  [-200, 194],
  [-80, 198],
  [-20, 212],
  [20, 232],
  [70, 240],
  [132, 236],
  [184, 222],
  [244, 200],
  [300, 178],
  [380, 170],
  [600, 170]
]
function shoreX(y) {
  for (let i = 1; i < SHORE.length; i++) {
    if (SHORE[i][0] >= y) {
      const a = SHORE[i - 1]
      const b = SHORE[i]
      return lerp(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0])))
    }
  }
  return SHORE[SHORE.length - 1][1]
}
const AT = [0, 106]
const RX = 122
const RY = 97
const LANE_A = 110
const LANE_B = -38
const R0 = rng('chase-hole')
const hole = ellipse(AT[0], AT[1], RX, RY, 48).map((p, i) => {
  const k = 1 + 0.008 * Math.sin(i * 1.9) + 0.006 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})

const POOL = [
  [-214, -74],
  [-140, -74],
  [-112, -44],
  [-50, -30],
  [50, -27],
  [140, -31],
  [192, -18],
  [226, 16],
  [238, 70],
  [230, 130],
  [212, 184],
  [186, 244],
  [150, 300],
  [136, 380],
  [190, 520],
  [300, 840],
  [-340, 840],
  [-230, 520],
  [-170, 380],
  [-196, 300],
  [-262, 262],
  [-318, 214],
  [-338, 150],
  [-322, 86],
  [-296, 30],
  [-262, -8],
  [-232, -42]
]

function inPool(x, y) {
  let c = false
  for (let i = 0, j = POOL.length - 1; i < POOL.length; j = i++) {
    const a = POOL[i]
    const b = POOL[j]
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c
  }
  return c
}

function stalk(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'stalk', x, y)
  const lean = o.lean ?? (R() - 0.5) * 0.16
  const nodes = o.nodes ?? clamp(Math.round(h / 21), 4, 12)
  const cols = o.colors ?? [C.moss, C.leaf]
  const pts = []
  const bend = (R() - 0.5) * 0.1
  for (let i = 0; i <= nodes; i++) {
    const t = i / nodes
    pts.push([x + Math.sin(lean + bend * t) * h * t + Math.sin(t * 3 + R() * 6) * 1.4, y - Math.cos(lean) * h * t])
  }
  const go = () => {
    for (let i = 1; i < nodes; i++) {
      const p = pts[i]
      const t = i / nodes
      const len = h * (o.wide ?? 0.17) * Math.sin(Math.PI * Math.pow(t, 0.7)) + h * 0.03
      const fans = o.fans ?? [1.05, 0.62, 0.24]
      for (let f = 0; f < fans.length; f++) {
        const a = fans[f] + (R() - 0.5) * 0.2
        const l = len * (1 - f * 0.08) * (0.85 + 0.3 * R())
        k.wax([[p[0] - Math.sin(a) * l, p[1] - Math.cos(a) * l * 0.8 + l * 0.12], [p[0], p[1] + 1], [p[0] + Math.sin(a) * l, p[1] - Math.cos(a) * l * 0.8 + l * 0.12]], { color: cols[(i + f) % cols.length], w: (o.w ?? 3.4) * (0.8 + 0.4 * R()), p: (o.p ?? 0.8) * (0.8 + 0.3 * R()), hand: 0.4 })
      }
    }
    k.wax(pts, { color: o.stem ?? cols[cols.length - 1], w: clamp(h * 0.034, 3.4, 7.5), p: o.sp ?? 0.98, hand: 0.4 })
    if (o.lit) k.wax(pts.map((q) => [q[0] - 2, q[1]]), { color: o.lit, w: 2.6, p: 0.8, hand: 0.4 })
    if (o.pen) {
      k.pen(pts.map((q) => [q[0] + 2.2, q[1]]), { ink: o.pen, w: 2.3, p: 0.5, hand: 0.4 })
      for (let i = 1; i < nodes; i++) k.pen([[pts[i][0] - 4, pts[i][1] + 1], [pts[i][0] + 4, pts[i][1] - 1]], { ink: o.pen, w: 2.2, p: 0.5, hand: 0 })
    }
    if (o.cone !== false) {
      const tip = pts[nodes]
      k.wax([[tip[0], tip[1] + 4], [tip[0] + Math.sin(lean) * 11, tip[1] - 11]], { color: o.tip ?? C.umber, w: clamp(h * 0.035, 4, 7), p: 0.9, hand: 0.2 })
    }
  }
  if (o.still) go()
  else k.sway({ root: [x, y], height: h, amp: o.amp ?? 4, phase: R() }, go)
  return pts
}

function dashes(k, R, n, box, colors, o = {}) {
  for (let i = 0; i < n; i++) {
    const x = lerp(box[0], box[2], R())
    const y = lerp(box[1], box[3], R())
    const half = (o.len ?? 26) * (0.5 + R())
    const c = R.pick(colors)
    const w = (o.w ?? 6) * (0.7 + 0.7 * R())
    const p = (o.p ?? 0.5) + 0.25 * R()
    const sag = (R() - 0.5) * (o.sag ?? 4)
    if (o.skip && (o.skip(x - half, y) || o.skip(x + half, y) || o.skip(x, y))) continue
    k.wax([[x - half, y + (R() - 0.5) * 3], [x, y + sag], [x + half, y + (R() - 0.5) * 3]], { color: c, w, p, hand: 0.6 })
  }
}

function cumulus(k, R, x, y, s, o = {}) {
  const n = o.n ?? 4
  const flat = y + s * 0.26
  const lobes = []
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5
    const pr = s * (0.42 + 0.36 * Math.sin(t * Math.PI) + 0.12 * R())
    lobes.push([x + (t - 0.5) * s * 2.3 + (R() - 0.5) * s * 0.2, y - pr * 0.28, pr])
  }
  for (const [px, py, pr] of lobes) {
    const b = dense(blob(px, py, pr, pr * 0.74, R, { n: 8, wob: 0.12 }).map((p) => [p[0], Math.min(p[1], flat)]), true, 8)
    coat(k, b, { color: C.ivory, w: Math.max(9, pr * 0.36), angle: -8 + R() * 16 })
  }
  for (const [px, py, pr] of lobes) k.wax(arc(px + pr * 0.1, py + pr * 0.12, pr * 0.78, 0.15, 1.9, 6, pr * 0.5).map((p) => [p[0], Math.min(p[1], flat - 2)]), { color: o.shade ?? C.mist, w: Math.max(7, pr * 0.3), p: 0.75, boil: 0.08 })
  k.wax([[x - s * 1.25, flat - 3], [x, flat - 1], [x + s * 1.3, flat - 4]], { color: o.under ?? C.sky, w: Math.max(8, s * 0.2), p: 0.7, boil: 0.08 })
  for (const [px, py, pr] of lobes.slice(0, 2)) k.wax(arc(px - pr * 0.1, py - pr * 0.05, pr * 0.7, 3.6, 4.6, 5, pr * 0.5), { color: C.butter, w: Math.max(5, pr * 0.16), p: 0.45, boil: 0.08 })
}

function sky(S) {
  const k = S.layer('sky', { rho: 0.25 })
  const R = rng('chase-sky')
  bands(k, -900, 900, [
    { y0: -900, y1: -560, color: C.dusk, w: 60, p: 0.6 },
    { y0: -900, y1: -268, color: C.sky, w: 56, p: 1.05 },
    { y0: -300, y1: -222, color: C.sky, w: 48, p: 0.94 },
    { y0: -238, y1: -200, color: C.mist, w: 40, p: 1.0 },
    { y0: -212, y1: 160, color: C.ivory, w: 44, p: 0.9 }
  ])
  bands(k, -900, 900, [
    { y0: -760, y1: -420, color: C.mist, w: 46, p: 0.22, n: 4, len: 420 },
    { y0: -228, y1: -206, color: C.ivory, w: 22, p: 0.5, n: 1, len: 320 },
    { y0: -222, y1: -198, color: C.butter, w: 14, p: 0.3, n: 1, len: 260 }
  ])
  const streaks = [
    [-420, -470, 260, C.sky],
    [260, -520, 300, C.sky],
    [-80, -620, 280, C.dusk],
    [520, -400, 220, C.mist],
    [-620, -380, 240, C.mist],
    [120, -330, 200, C.mist]
  ]
  for (const [x, y, len, under] of streaks) streak(k, x, y, len, { color: C.ivory, under, n: 4 + Math.floor(R() * 3), h: 7 + R() * 3, p: 0.95 })
  cumulus(k, R, -320, -262, 52, { n: 5 })
  cumulus(k, R, 300, -272, 38, { n: 4 })
  cumulus(k, R, 640, -250, 46, { n: 4 })
  cumulus(k, R, -700, -246, 40, { n: 4 })
  cumulus(k, R, 30, -384, 30, { n: 3 })
}

function far(S) {
  const k = S.layer('far', { rho: 0.5 })
  const R = rng('chase-far')
  const hillA = [
    [-900, -204],
    [-660, -238],
    [-520, -212],
    [-440, -214],
    [-300, -254],
    [-170, -218],
    [10, -204],
    [170, -216],
    [330, -260],
    [470, -226],
    [640, -248],
    [900, -212]
  ]
  ridge(k, hillA, 0, { colors: [C.dusk, C.sky, C.mist], w: 24, p: 0.95, ps: [0.9, 0.55, 0.3], angle: 4, turn: 9, line: false })
  for (const [px, py, sgn] of [[-660, -238, 1], [-300, -254, 1], [330, -260, 1], [640, -248, 1]]) {
    k.wax([[px - 4, py + 4], [px - 60, py + 26], [px - 130, py + 48]], { color: C.mist, w: 12, p: 0.75 * sgn })
    k.hatch([[px, py], [px + 110, py + 30], [px + 140, -200], [px + 10, -200]], { angle: 62, gap: 10, p: 0.3, ink: 'light', len: 18, w: 2.1, coverage: 0.75 })
  }
  contour(k, hillA, { ink: 'light', p: 0.4, w: 2.2, run: 16, gap: 12 })
  const hillB = [
    [-900, -178],
    [-700, -188],
    [-520, -178],
    [-360, -186],
    [-180, -174],
    [0, -170],
    [180, -176],
    [360, -186],
    [540, -178],
    [720, -188],
    [900, -180]
  ]
  ridge(k, hillB, 0, { colors: [SAGE, C.lagoon, C.sky], w: 22, p: 1.0, ps: [1.0, 0.3, 0.4], angle: -4, turn: 10, line: false })
  const trees = []
  for (let i = 0; i < 52; i++) {
    const x = -880 + i * 34 + (R() - 0.5) * 20
    const d = Math.abs(x - 20)
    const open = clamp((d - 140) / 380)
    if (R() > 0.3 + open * 0.6) continue
    trees.push([x, -152 + (R() - 0.5) * 8, (24 + 56 * R()) * (0.45 + open * 0.9), R()])
  }
  trees.sort((a, b) => a[2] - b[2])
  for (const [x, y, h, r] of trees) {
    if (r < 0.5) araucaria(k, x, y, h * 1.2, { amp: 1.2, colors: [C.lagoon, SAGE, C.teal], trunk: C.slate })
    else conifer(k, x, y, h, { needles: false, line: false, colors: [C.lagoon, C.teal], amp: 1.2, trunk: C.slate })
  }
  const plain = [
    [-900, -152],
    [-600, -156],
    [-300, -152],
    [0, -155],
    [300, -152],
    [600, -156],
    [900, -152]
  ]
  ridge(k, plain, 260, { colors: [SAGE, C.moss, C.mist], w: 26, p: 1.0, ps: [1.08, 0.25, 0.35], angle: 2, turn: 5, line: false })
  dashes(k, R, 36, [-880, -148, 880, -104], [C.leaf, C.ivory, C.ivory, C.moss, C.lagoon], { len: 30, w: 4.5, p: 0.36 })
  for (let i = 0; i < 44; i++) {
    const x = -880 + i * 41 + (R() - 0.5) * 30
    if (R() < 0.3) continue
    const r = 4 + R() * 6
    k.wax([[x - r, -152], [x, -152 - r * (0.7 + R())], [x + r, -152]], { color: R.pick([C.lagoon, C.teal, SAGE]), w: 5 + R() * 4, p: 0.7, hand: 0.5 })
  }
}

const REACH = [
  [-760, -130, 6],
  [-600, -126, 9],
  [-480, -116, 13],
  [-380, -100, 19],
  [-290, -92, 25],
  [-214, -80, 32],
  [-180, -48, 38]
]

function mid(S) {
  const k = S.layer('mid', { rho: 0.8 })
  const R = rng('chase-mid')
  const top = [
    [-900, -116],
    [-660, -110],
    [-460, -118],
    [-260, -106],
    [-90, -102],
    [80, -106],
    [250, -112],
    [440, -106],
    [670, -114],
    [900, -108]
  ]
  const r = ridge(k, top, 300, { colors: [C.moss, C.leaf, SAGE], w: 28, p: 1.0, ps: [1.0, 0.42, 0.5], angle: 3, turn: 6, line: false })
  dashes(k, R, 50, [-880, -100, 880, -50], [C.leaf, C.deep, C.butter, SAGE, C.moss], { len: 28, w: 5, p: 0.36 })
  const up = []
  const dn = []
  for (const [x, y, w] of REACH) {
    up.push([x, y - w * 0.5])
    dn.push([x + w * 0.4, y + w * 0.5])
  }
  const reach = dense([...up, [-110, -40], [-110, 60], [-260, 60], ...dn.slice().reverse()], true, 10)
  coat(k, reach, { color: C.mist, w: 12, angle: 3 })
  k.scribble(reach, { color: C.sky, w: 9, p: 0.5, angle: -2, register: 0.2, coverage: 0.7 })
  for (let i = 0; i < 14; i++) {
    const j = 1 + Math.floor(R() * (REACH.length - 2))
    const [x, y, w] = REACH[j]
    const xx = x + (R() - 0.5) * 80
    const yy = y + (R() - 0.5) * w * 0.6
    k.wax([[xx - 10 - R() * 14, yy], [xx + 10 + R() * 14, yy + (R() - 0.5) * 2]], { color: R.pick([C.ivory, C.lagoon, C.leaf]), w: 3.2, p: 0.7, hand: 0.4 })
  }
  k.wax(spline(up, false, 12), { color: C.deep, w: 4, p: 0.6, hand: 0.8 })
  k.wax(spline(dn, false, 12), { color: C.moss, w: 4.5, p: 0.8, hand: 0.8 })
  contour(k, dn, { ink: 'light', p: 0.45, w: 2.3, run: 9 })
  drinker(k, -372, -110, 0.78)
  drinker(k, -270, -105, 0.72, { flip: true })
  grassLine(k, top, { h: 9, density: 0.6, colors: [C.leaf, C.moss, SAGE], w: 3.4 })
  for (let i = 0; i < 26; i++) {
    const x = -860 + i * 68 + (R() - 0.5) * 44
    if (x > -180 && x < 200) continue
    const y = heightAt(r.top, x) + 14 + R() * 26
    const pick = R()
    if (pick < 0.4) stalk(k, x, y, 36 + 40 * R(), { colors: [C.moss, C.leaf], p: 0.75, amp: 3, fans: [1.05, 0.5] })
    else if (pick < 0.75) fern(k, x, y, 0.34 + 0.2 * R(), { amp: 3, colors: [C.deep, C.leaf], n: 6 })
    else bush(k, x, y, 14 + 12 * R(), { colors: [C.deep, C.leaf, C.moss], n: 3, p: 0.85 })
  }
  for (let i = 0; i < 7; i++) {
    const x = -150 + i * 52 + (R() - 0.5) * 30
    bush(k, x, heightAt(r.top, x) + 12 + R() * 10, 8 + 7 * R(), { colors: [C.leaf, C.moss, C.deep], n: 3, p: 0.8 })
  }
  araucaria(k, -660, -70, 330, { colors: [C.pine, C.deep, C.teal] })
  treeFern(k, -500, -64, 214, { lean: 0.08 })
  cycad(k, -590, -58, 0.6)
  araucaria(k, 640, -74, 280, { colors: [C.pine, C.deep, C.teal] })
  return k
}

const TOP = [
  [-900, -60],
  [-650, -66],
  [-420, -60],
  [-215, -70],
  [-140, -70],
  [0, -64],
  [200, -62],
  [420, -68],
  [650, -62],
  [900, -66]
]

function sandy(k, R, poly, o = {}) {
  const d = dense(poly, true, 12)
  coat(k, d, { color: C.sand, w: 20, angle: o.angle ?? 2, inset: 3 })
  k.scribble(d, { color: C.ivory, w: 14, p: 0.45, angle: -4, register: 0.5, coverage: 0.6 })
  k.scribble(d, { color: C.peach, w: 12, p: 0.3, angle: 7, register: 0.5, coverage: 0.5 })
}

function prints(k, R, x0, x1, y, o = {}) {
  const gap = o.gap ?? 26
  let i = 0
  for (let x = x0; x < x1; x += gap * (0.8 + 0.4 * R())) {
    const yy = y + (i % 2 ? 1 : -1) * (o.wide ?? 4) + (R() - 0.5) * 2
    i++
    if (inPool(x, yy)) continue
    const r = o.r ?? 4
    if (o.big) {
      k.wax([[x - r, yy], [x + r * 0.6, yy + 1]], { color: C.clay, w: r * 1.3, p: 0.7, hand: 0.3 })
      for (const a of [-0.6, -0.2, 0.2, 0.6]) k.pen([[x + r * 0.7, yy + a * r], [x + r * 1.5, yy + a * r * 1.6]], { ink: 'sepia', w: 2.2, p: 0.55, hand: 0 })
      k.pen(arc(x - r * 0.2, yy, r, 1.2, 5.1, 6, r * 0.7), { ink: 'sepia', w: 2.1, p: 0.45 })
    } else for (const a of [-0.55, 0, 0.55]) k.pen([[x, yy], [x + Math.cos(a) * r * 1.5, yy + Math.sin(a) * r * 1.2]], { ink: 'sepia', w: 2.1, p: 0.55, hand: 0 })
  }
}

function ground(S) {
  const k = S.layer('ground', { rho: 1 })
  const R = rng('chase-ground')
  const r = ridge(k, TOP, 860, { colors: [C.leaf, C.moss, C.deep], w: 38, p: 1.0, ps: [1.05, 0.55, 0.14], angle: -3, turn: 7, line: false })
  dashes(k, R, 110, [-880, -40, 880, 840], [C.deep, C.moss, C.butter, C.leaf, C.deep, C.pine], { len: 30, w: 7, p: 0.34 })
  sandy(k, R, [[-900, -62], [-650, -68], [-420, -62], [-215, -72], [-140, -72], [0, -66], [200, -64], [420, -70], [650, -64], [900, -68], [900, -12], [300, -2], [-240, -2], [-430, -18], [-660, -24], [-900, -20]])
  sandy(k, R, [[-900, 66], [-640, 72], [-480, 62], [-390, 34], [-340, -8], [-250, -20], [-200, 60], [-200, 240], [-262, 286], [-330, 262], [-386, 224], [-430, 172], [-530, 160], [-700, 158], [-900, 152]], { angle: -3 })
  sandy(k, R, [[160, -20], [300, -12], [316, 70], [300, 170], [262, 250], [214, 320], [150, 330], [120, 200]], { angle: 4 })
  dashes(k, R, 50, [-880, -56, 880, -8], [C.clay, C.umber, C.ivory, C.clay], { len: 30, w: 5, p: 0.3 })
  dashes(k, R, 44, [-880, 70, -210, 250], [C.clay, C.umber, C.ivory, C.clay], { len: 30, w: 6, p: 0.3 })
  grassLine(k, [[-900, 66], [-640, 72], [-480, 62], [-390, 34], [-340, -8]], { h: 10, density: 0.55, colors: [C.leaf, C.deep, C.moss], w: 3.6, pen: 'blue' })
  grassLine(k, [[-900, 152], [-700, 158], [-530, 160], [-430, 172], [-386, 224], [-330, 262]], { h: 12, density: 0.6, colors: [C.leaf, C.deep, C.moss], w: 3.8, pen: 'blue' })
  grassLine(k, [[-900, -20], [-660, -24], [-430, -18], [-340, -8]], { h: 10, density: 0.5, colors: [C.leaf, C.deep, C.moss], w: 3.6 })
  grassLine(k, [[300, -2], [600, -8], [900, -12]], { h: 10, density: 0.5, colors: [C.leaf, C.deep, C.moss], w: 3.6 })
  for (const [x, y, sc] of [[-600, 10, 0.34], [-470, 26, 0.3], [-760, 30, 0.4], [-560, 196, 0.36], [-720, 206, 0.44]]) fern(k, x, y, sc, { amp: 3, colors: [C.deep, C.pine], n: 6 })
  for (const [x, y, h] of [[-520, 24, 44], [-690, 14, 56], [-420, 8, 36], [-640, 204, 60], [-480, 200, 42], [-810, 190, 70]]) stalk(k, x, y, h, { colors: [C.deep, C.leaf], stem: C.deep, p: 0.85, fans: [1.05, 0.5], pen: 'blue' })
  prints(k, R, -880, -330, LANE_A - 2, { gap: 24, r: 3.6 })
  prints(k, R, -870, -340, LANE_A + 12, { gap: 30, r: 3 })
  prints(k, R, -880, 150, LANE_B + 2, { gap: 96, r: 7.5, wide: 7, big: true })
  for (const dy of [-5, 7]) {
    k.wax([[-20, LANE_B + dy], [60, LANE_B + dy + 1], [150, LANE_B + dy]], { color: C.clay, w: 4.4, p: 0.6, hand: 0.6 })
    k.pen([[0, LANE_B + dy + 3], [70, LANE_B + dy + 4], [148, LANE_B + dy + 3]], { ink: 'sepia', w: 2.1, p: 0.4, hand: 0.5 })
  }
  const pool = dense(POOL, true, 10)
  coat(k, pool, { color: C.mist, w: 24, angle: 1, inset: 2 })
  k.scribble(pool, { color: C.sky, w: 18, p: 0.5, angle: -2, register: 0.3, coverage: 0.66 })
  k.scribble(dense(ellipse(-20, 150, 250, 110, 16), true, 12), { color: C.ivory, w: 16, p: 0.5, angle: 1, register: 0.4, coverage: 0.6 })
  for (let i = 0; i < 70; i++) {
    const x = -280 + R() * 520
    const y = -28 + R() * 40
    const half = 14 + R() * 30
    if (!inPool(x - half - 6, y) || !inPool(x + half + 6, y)) continue
    k.wax([[x - half, y], [x, y + (R() - 0.5) * 2], [x + half, y]], { color: R.pick([C.moss, C.leaf, SAGE, C.lagoon, SAGE]), w: 5 + R() * 3, p: 0.62, hand: 0.6 })
  }
  for (let i = 0; i < 90; i++) {
    const x = -330 + R() * 580
    const y = 16 + R() * 800
    const half = 12 + R() * 30
    if (!inPool(x - half - 8, y) || !inPool(x + half + 8, y)) continue
    k.wax([[x - half, y], [x, y + (R() - 0.5) * 2], [x + half, y]], { color: R.pick([C.ivory, C.lagoon, C.ivory, C.sky, C.lagoon]), w: 3.6 + R() * 2.4, p: 0.7, hand: 0.5 })
  }
  for (let i = 0; i < 44; i++) {
    const x = 110 + R() * 130
    const y = -16 + R() * 230
    const half = 10 + R() * 18
    if (!inPool(x - half, y) || !inPool(x + half + 4, y)) continue
    k.wax([[x - half, y], [x + half, y + (R() - 0.5) * 2]], { color: R.pick([C.deep, C.leaf, C.teal, C.moss, C.deep]), w: 4.4 + R() * 3, p: 0.6, hand: 0.6 })
  }
  for (let i = 0; i < 30; i++) {
    const a = R() * TAU
    const x = -40 + Math.cos(a) * 300
    const y = 120 + Math.sin(a) * 150
    const half = 10 + R() * 16
    if (!inPool(x - half - 4, y) || !inPool(x + half + 4, y) || (inPool(x - 64, y) && inPool(x + 64, y))) continue
    k.wax([[x - half, y], [x + half, y + (R() - 0.5) * 2]], { color: R.pick([C.sand, C.peach, C.sand]), w: 5, p: 0.6, hand: 0.6 })
  }
  const shore = spline(POOL, true, 12)
  for (let i = 0; i < shore.length - 4; i += 4) {
    if (R() < 0.8) k.wax([shore[i], shore[i + 2], shore[i + 4]], { color: R.pick([C.umber, C.clay, C.umber]), w: 4.5, p: 0.7, hand: 0.7 })
  }
  contour(k, POOL.slice(2, 13), { ink: 'light', p: 0.5, w: 2.4, run: 9, gap: 7 })
  contour(k, POOL.slice(19), { ink: 'light', p: 0.5, w: 2.4, run: 9, gap: 7 })
  grassLine(k, TOP, { h: 11, density: 0.6, colors: [C.leaf, C.moss, C.deep], pen: 'blue', w: 3.6 })
  pebbles(k, [[-372, 40], [-336, 40], [-336, 150], [-372, 150]], { n: 5, r: 5, ink: 'sepia' })
  pebbles(k, [[-140, 330], [100, 330], [100, 520], [-140, 520]], { n: 9, r: 7, ink: 'sepia' })
  thicketBack(k, R, { mouth: MOUTH, edge: shoreX })
  return { k, r }
}

function splash(S) {
  const k = S.layer('splash', { rho: 1, veil: true, undraw: [0.16, 0.6] })
  const [cx, cy] = AT
  const R = rng('chase-splash')
  const ring = (f, color, w, p, o = {}) => k.ellipse(cx + (o.dx ?? 0), cy + (o.dy ?? 0), RX * f, RY * f, { tool: 'wax', color, w, p, n: Math.max(12, Math.round(44 * f)), hand: 1.2, boil: 0.3, start: R() * TAU })
  ring(0.93, C.mist, 22, 1.12)
  ring(0.96, C.lagoon, 6, 0.8)
  ring(0.79, C.ivory, 22, 1.12)
  ring(0.86, C.sky, 7, 0.7)
  ring(0.65, C.mist, 22, 1.12)
  ring(0.72, C.lagoon, 7, 0.85)
  ring(0.5, C.ivory, 22, 1.12)
  ring(0.57, C.teal, 4.5, 0.6)
  ring(0.36, C.mist, 22, 1.12)
  ring(0.43, C.lagoon, 6, 0.8)
  ring(0.21, C.ivory, 22, 1.12)
  ring(0.28, C.sky, 6, 0.7)
  ring(0.08, C.ivory, 20, 1.12)
  for (const [dy, half, c] of [[-52, 60, C.sky], [-30, 84, C.sky], [22, 92, C.sky], [44, 70, C.lagoon], [62, 50, C.sky]]) {
    k.wax([[cx - half + (R() - 0.5) * 20, cy + dy], [cx + (R() - 0.5) * 20, cy + dy + (R() - 0.5) * 3], [cx + half + (R() - 0.5) * 20, cy + dy]], { color: c, w: 7, p: 0.6, hand: 0.8, boil: 0.3 })
  }
  k.pen(arc(cx, cy, RX * 0.74, 3.5, 4.3, 8, RY * 0.74), { ink: 'white', w: 7, p: 1, boil: 0.3 })
  k.pen(arc(cx, cy, RX * 0.46, 3.7, 4.4, 6, RY * 0.46), { ink: 'white', w: 5, p: 1, boil: 0.3 })
  k.pen(arc(cx, cy, RX * 0.86, 0.4, 0.9, 6, RY * 0.86), { ink: 'white', w: 4, p: 0.9, boil: 0.3 })
}

function splashRim(S) {
  const k = S.layer('rim', { rho: 1 })
  const [cx, cy] = AT
  const R = rng('chase-rim')
  k.ellipse(cx, cy, RX + 5, RY + 5, { tool: 'wax', color: C.ivory, w: 7, p: 1.0, n: 44 })
  k.ellipse(cx, cy, RX + 3, RY + 3, { ink: 'blue', p: 0.6, n: 44 })
  k.ellipse(cx + 1, cy + 1, RX + 9, RY + 8, { ink: 'light', p: 0.5, n: 44 })
  for (const f of [1.2, 1.38]) {
    let a = R() * 0.6
    while (a < TAU) {
      const b = a + 0.3 + R() * 0.6
      k.pen(arc(cx, cy, RX * f, a, b, 6, RY * f), { ink: 'light', w: 2.2, p: 0.45 })
      if (R() < 0.5) k.wax(arc(cx, cy + 2, RX * f, a, b, 6, RY * f), { color: C.ivory, w: 3.6, p: 0.7 })
      a = b + 0.25 + R() * 0.7
    }
  }
}

function props(S) {
  const k = S.layer('props', { rho: 1 })
  const R = rng('chase-props')
  thicketFront(k, R, { mouth: MOUTH, edge: shoreX })
  thicketNear(k, R, { mouth: MOUTH })
  fallenLog(k, R)
}

function near(S) {
  const k = S.layer('near', { rho: 1.3 })
  const R = rng('chase-near')
  const left = dense([[-900, 222], [-600, 232], [-430, 256], [-300, 290], [-200, 340], [-156, 430], [-176, 860], [-900, 860]], true, 12)
  const right = dense([[900, 236], [600, 242], [430, 262], [310, 292], [214, 340], [162, 430], [182, 860], [900, 860]], true, 12)
  for (const p of [left, right]) {
    k.scribble(p, { color: C.deep, w: 34, p: 1.05, angle: 6, register: 0.5 })
    k.scribble(p, { color: C.pine, w: 26, p: 0.6, angle: -10, register: 0.6 })
    k.scribble(p, { color: C.leaf, w: 18, p: 0.3, angle: 16, register: 0.6, coverage: 0.6 })
  }
  grassLine(k, [[-900, 222], [-600, 232], [-430, 256], [-300, 290], [-200, 340]], { h: 16, density: 0.9, colors: [C.deep, C.pine, C.leaf], w: 4.4, pen: 'blue' })
  grassLine(k, [[900, 236], [600, 242], [430, 262], [310, 292], [214, 340]], { h: 16, density: 0.9, colors: [C.deep, C.pine, C.leaf], w: 4.4, pen: 'blue' })
  for (let i = 0; i < 8; i++) {
    const x = -760 + i * 60 + (R() - 0.5) * 30
    if (x > -470) continue
    stalk(k, x, 300 + R() * 30, 90 + 60 * R(), { colors: [C.deep, C.leaf], stem: C.deep, w: 4, p: 0.9, pen: 'blue' })
  }
  for (const side of [-1, 1]) {
    fern(k, side * 530, 300, 0.9, { amp: 5, colors: [C.pine, C.deep], lean: -side * 0.2 })
    fern(k, side * 640, 440, 1.5, { amp: 7, colors: [C.pine, C.deep] })
    fern(k, side * 290, 450, 1.2, { amp: 6, colors: [C.pine, C.deep] })
    fern(k, side * 460, 560, 1.6, { amp: 7, colors: [C.pine, C.deep] })
    fern(k, side * 610, 440, 1.9, { amp: 8, spread: 2.4, colors: [C.pine, C.deep], lean: -side * 0.3 })
    fern(k, side * 430, 660, 2.2, { amp: 8, colors: [C.pine, C.deep], lean: -side * 0.2 })
  }
}

const LOOP = 13
const PS = 1
const SN = 224 * PS
const U_RUN = 0.7
const U_SK = 3.49
const U_ST = 4.29
const U_TURN = 8.1
const U_WALK = 8.55
const U_OFF = 0.55
const V = 330
const VW = 170
const X_STOP = 165 - SN
const X_SK = X_STOP - (V * (U_ST - U_SK)) / 2
const SNEEZE = 9.3
const LOOK0 = 9.95
const LOOK1 = 10.7
const BRACED = { foreN: { fx: 14, lift: 0, toe: -0.2 }, foreF: { fx: 20, lift: 0, toe: -0.2 }, hindN: { fx: 8, lift: 0, toe: 0 }, hindF: { fx: 14, lift: 0, toe: 0 } }
const Q0 = { pitch: 0, drop: 0, shift: 0, arch: 0, neck: 0, head: 0, jaw: 0, brow: 0, browUp: 0, tailUp: 0, tailAmp: 0.05, tailSpeed: 1.4, heave: 0, blink: 0, face: 0 }
const SKIDQ = { ...Q0, feet: BRACED, pitch: -0.15, drop: 16, shift: -40, arch: -0.04, neck: -0.3, head: 0.12, jaw: 0.55, brow: -0.1, browUp: 1, tailUp: 0.9, tailAmp: 0.12, tailSpeed: 10 }
const STANDQ = { ...Q0, feet: BRACED }
const FACEQ = { ...STANDQ, neck: -0.02, head: 0.1, brow: 0.32, blink: 0.3, face: 1, tailAmp: 0.04 }
const KEYS = [
  [U_ST, SKIDQ],
  [4.42, { ...STANDQ, pitch: 0.04, drop: 6, shift: -6, neck: 0.04, head: 0.04, jaw: 0.12, brow: 0.1, tailUp: 0.2 }],
  [4.58, { ...STANDQ, pitch: -0.06, drop: 9, shift: -22, neck: -0.36, head: -0.2, jaw: 1, brow: 0.35, tailUp: 0.4 }],
  [4.7, { ...STANDQ, pitch: 0.07, drop: 6, shift: 26, neck: 0.26, head: 0.02, jaw: 1, brow: 0.35, tailUp: 0.6 }],
  [4.76, { ...STANDQ, pitch: 0.07, drop: 6, shift: 28, neck: 0.28, head: 0, jaw: 0, brow: 0.35, tailUp: 0.4 }],
  [5.15, { ...STANDQ, pitch: 0.06, drop: 6, shift: 26, neck: 0.26, head: 0.04, jaw: 0, brow: 0.3 }],
  [5.6, { ...STANDQ, drop: 2, neck: 0.1, head: 0.1, brow: 0.15 }],
  [5.84, { ...STANDQ, drop: 0, neck: -0.14, heave: 0.07, brow: 0.2 }],
  [5.96, { ...STANDQ, drop: 3, neck: 0, head: 0.14, heave: -0.03, jaw: 0.1, brow: 0.25 }],
  [6.5, { ...STANDQ, drop: 1, neck: 0.02, head: 0.04, brow: 0.1 }],
  [6.95, FACEQ],
  [7.5, FACEQ],
  [7.6, { ...FACEQ, blink: 1 }],
  [7.74, FACEQ],
  [7.92, { ...STANDQ, neck: -0.1, head: 0.02, heave: 0.07, brow: 0.2, blink: 0.2, face: 0.5 }],
  [U_TURN, { ...STANDQ, neck: -0.06, head: -0.04, brow: 0.1 }]
]

function mixq(a, b, w) {
  if (w <= 0) return a
  if (w >= 1) return b
  const out = {}
  for (const key in b) {
    const av = a[key]
    const bv = b[key]
    if (key === 'feet') {
      out.feet = {}
      for (const tag in bv) {
        const fa = av?.[tag] ?? bv[tag]
        out.feet[tag] = { fx: lerp(fa.fx, bv[tag].fx, w), lift: lerp(fa.lift, bv[tag].lift, w), toe: lerp(fa.toe ?? 0, bv[tag].toe ?? 0, w) }
      }
    } else if (typeof bv === 'number') out[key] = lerp(av ?? bv, bv, w)
    else out[key] = bv
  }
  return out
}

const pauseAt = (u) => smooth(LOOK0 - 0.25, LOOK0 + 0.05, u) * (1 - smooth(LOOK1 - 0.05, LOOK1 + 0.3, u))
const WALK = (() => {
  const out = [0]
  let d = 0
  const dt = 1 / 120
  for (let u = U_WALK; u < U_OFF + LOOP + 0.1; u += dt) {
    d += VW * smooth(0, 0.45, u - U_WALK) * (1 - pauseAt(u)) * (1 + 0.38 * smooth(LOOK1, LOOK1 + 1, u)) * dt
    out.push(d)
  }
  return out
})()
function walkDist(u) {
  const f = clamp((u - U_WALK) * 120, 0, WALK.length - 1.001)
  const i = Math.floor(f)
  return lerp(WALK[i], WALK[i + 1], f - i)
}

function runQ(x, u) {
  const g = gallop((x - X_SK) / 230)
  return { ...Q0, feet: g.feet, pitch: g.pitch, drop: g.drop + 4, arch: g.arch, neck: -0.1, head: 0.04, jaw: 0.34 + 0.12 * Math.sin(u * 9), brow: 0.24, tailUp: 0.25, tailAmp: 0.1, tailSpeed: 8 }
}

function beast(u) {
  if (u >= U_OFF && u < U_RUN) {
    const k = (u - U_OFF) / (U_RUN - U_OFF)
    const x = lerp(X_STOP - walkDist(U_OFF + LOOP), X_SK - V * (U_SK - U_RUN), k)
    return { x, flip: false, sx: 1, q: runQ(x, u), mode: 'off' }
  }
  if (u >= U_RUN && u < U_SK) {
    const x = X_SK - V * (U_SK - u)
    return { x, flip: false, sx: 1, q: runQ(x, u), mode: 'run' }
  }
  if (u >= U_SK && u < U_ST) {
    const tau = u - U_SK
    const D = U_ST - U_SK
    const x = X_SK + V * (tau - (tau * tau) / (2 * D))
    return { x, flip: false, sx: 1, q: mixq(runQ(x, u), SKIDQ, smooth(0, 0.17, tau)), mode: 'skid' }
  }
  if (u >= U_ST && u < U_TURN) {
    let i = 1
    while (i < KEYS.length - 1 && u >= KEYS[i][0]) i++
    const a = KEYS[i - 1]
    const b = KEYS[i]
    return { x: X_STOP, flip: false, sx: 1, q: mixq(a[1], b[1], ease.sine((u - a[0]) / (b[0] - a[0]))), mode: 'stand' }
  }
  if (u >= U_TURN && u < U_WALK) {
    const k = (u - U_TURN) / (U_WALK - U_TURN)
    const c = Math.cos(Math.PI * ease.inOut(k))
    const last = KEYS[KEYS.length - 1][1]
    return { x: X_STOP, flip: c < 0, sx: Math.max(0.12, Math.abs(c)), q: { ...last, drop: 8 * Math.sin(Math.PI * k), neck: 0.22 * Math.sin(Math.PI * k), blink: 0, tailAmp: 0.16, tailSpeed: 9 }, mode: 'turn' }
  }
  const uu = u < U_OFF ? u + LOOP : u
  const d = walkDist(uu)
  const g = amble(d / 126)
  const pz = pauseAt(uu)
  const q = { ...Q0, feet: g.feet, pitch: g.pitch, drop: g.drop, arch: g.arch, neck: lerp(0.16, -0.14, pz), head: lerp(0.07 + 0.03 * Math.sin(uu * 2.2), -0.12, pz), brow: lerp(0.12, 0.34, pz), tailAmp: 0.09, tailSpeed: lerp(2.6, 1.2, pz), tailUp: -0.04, face: 0.6 * pz }
  return { x: X_STOP - d, flip: true, sx: 1, q: mixq(STANDQ, q, smooth(0, 0.35, uu - U_WALK)), mode: 'walk', pause: pz }
}

function snapCurve(a) {
  if (a < 0 || a > 0.6) return null
  if (a < 0.14) {
    const k = ease.sine(a / 0.14)
    return { jaw: k, neck: -0.22 * k, shift: -10 * k, head: -0.1 * k }
  }
  if (a < 0.24) {
    const k = ease.out((a - 0.14) / 0.1)
    return { jaw: 1, neck: lerp(-0.22, 0.2, k), shift: lerp(-10, 20, k), head: lerp(-0.1, 0.02, k) }
  }
  const k = ease.sine((a - 0.24) / 0.36)
  return { jaw: Math.max(0, 1 - (a - 0.24) / 0.04), neck: lerp(0.2, 0, k), shift: lerp(20, 0, k), head: lerp(0.02, 0, k) }
}

const KIDS = [
  { s: 0.8, t0: 0.61, colors: {}, peek: [312, 128], out: 8.85, back: 10.06, out2: 11.45, back2: 12.6 },
  { s: 0.7, t0: 0.9, colors: { back: C.teal, stripe: C.navy }, peek: [306, 92], out: 9.0, back: 10.02, out2: 11.62, back2: 12.66 },
  { s: 0.6, t0: 1.2, colors: { back: C.moss, stripe: C.umber, belly: C.peach }, peek: [300, 60], out: 9.12, back: 10.1, out2: 11.8, back2: 12.72 }
]
const RUN_END = 362
const VK = 330
const KX0 = -640
const LEAP0 = -150
const LEAP1 = 6
const LEAP_H = 62
const WET0 = -326
const WET1 = 232

function kidX(i, u) {
  return KX0 + VK * (u - KIDS[i].t0)
}

function kid(i, u, beastAt) {
  const K = KIDS[i]
  const tau = u - K.t0
  const x = KX0 + VK * tau
  if (tau >= 0 && x < RUN_END) {
    const th = TAU * (tau * 3 + i * 0.37)
    const sn = Math.sin(th)
    const cs = Math.cos(th)
    const q = {
      stride: { N: sn * 12, F: -sn * 12 },
      step: { N: Math.max(0, cs) * 9, F: Math.max(0, -cs) * 9 },
      bob: 2 + 4 * Math.abs(sn),
      lean: 0.3,
      tilt: -0.24,
      nod: -0.1,
      wag: 0.5,
      tailUp: -0.2,
      arms: -0.5 + 0.5 * Math.sin(th * 2),
      jaw: 0.5 + 0.3 * Math.sin(th),
      squash: 1 - 0.05 * Math.abs(sn),
      look: [x + 200, LANE_A - 90]
    }
    let y = LANE_A - (x < -300 ? 5 : x > 196 ? 4 : 0)
    let air = false
    if (i === 2) {
      q.look = beastAt
      q.jaw = 1
      q.arms = -1 + 0.8 * Math.sin(th * 2)
      q.tilt = -0.34
    }
    if (x > LEAP0 && x < LEAP1) {
      const k = (x - LEAP0) / (LEAP1 - LEAP0)
      air = true
      y -= 4 * k * (1 - k) * LEAP_H
      q.stride = { N: 15, F: -13 }
      q.step = { N: 5, F: 2 }
      q.rot = lerp(-0.42, 0.4, k)
      q.lean = 0.1
      q.bob = 0
      q.squash = 0.86
      q.arms = -1.2
      q.jaw = 1
      q.tilt = -0.2
      q.tailUp = -0.5
    } else if (x >= LEAP1 && x < LEAP1 + 50) {
      const k = (x - LEAP1) / 50
      q.crouch = 1 - k
      q.squash = lerp(0.78, 1, k)
      q.bob = 0
      q.lean = 0.2
    } else if (x > MOUTH[0] - 40) {
      const k = clamp((x - MOUTH[0] + 40) / 90)
      q.rot = 0.3 * Math.sin(Math.PI * k)
      q.lean = 0.4
      y -= 10 * Math.sin(Math.PI * k)
      air = k > 0.15 && k < 0.85
    }
    return { x, y, flip: false, q, mode: 'run', air }
  }
  const out = smooth(K.out, K.out + 0.25, u) * (1 - smooth(K.back, K.back + 0.12, u)) + smooth(K.out2, K.out2 + 0.35, u) * (1 - smooth(K.back2, K.back2 + 0.2, u))
  const q = { dx: (1 - out) * 52, tilt: 0.06 * Math.sin(u * 1.3 + i), look: beastAt, nod: -0.05, blink: 0 }
  if (i === 2) Object.assign(q, sneeze((u - SNEEZE) / 1.1) ?? {})
  else if (u > SNEEZE + 0.45 && u < SNEEZE + 0.85) q.look = [K.peek[0] - 40, K.peek[1] - 120]
  return { x: K.peek[0], y: K.peek[1], flip: true, q, mode: 'peek', out }
}

function path(keys) {
  return (u) => {
    let i = 1
    while (i < keys.length - 1 && u >= keys[i][0]) i++
    const a = keys[i - 1]
    const b = keys[i]
    const k = ease.sine(clamp((u - a[0]) / (b[0] - a[0])))
    return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
  }
}

const FLY0 = path([
  [0, -18, 36],
  [1.9, -8, 30],
  [2.3, 120, 26],
  [2.75, 196, -10],
  [3.3, 236, -150],
  [4.2, 150, -236],
  [6.9, 120, -240],
  [9.9, -190, -185],
  [10.5, -150, -110],
  [11.3, -30, 30],
  [LOOP, -18, 36]
])
const FLY1 = path([
  [0, 34, 58],
  [1.95, 30, 50],
  [2.35, 150, 50],
  [2.8, 226, 0],
  [3.4, 306, -170],
  [4.4, 336, -250],
  [6.0, 276, -262],
  [7.6, 356, -240],
  [8.8, 266, -230],
  [9.6, 110, -70],
  [10.4, 40, 52],
  [LOOP, 34, 58]
])

function flyTo(fly, t, u, at, o = {}) {
  const p = at(u)
  const q = at(Math.max(0, u - 0.09))
  const vx = p[0] - q[0]
  const vy = p[1] - q[1]
  const sp = Math.hypot(vx, vy) / 0.09
  const hover = 1 - clamp(sp / 120)
  const ph = o.ph ?? 0
  let x = p[0] + hover * (Math.sin(t * 2.3 + ph) * 16 + Math.sin(t * 5.1 + ph * 2) * 5)
  let y = p[1] + hover * (Math.sin(t * 3.1 + ph * 3) * 9 + Math.sin(t * 6.7 + ph) * 3)
  let flip = sp > 40 ? vx < 0 : Math.sin(t * 0.7 + ph) < 0
  let rot = clamp(Math.atan2(vy, Math.abs(vx) + 60) * 0.6, -0.6, 0.6) * (flip ? -1 : 1)
  let rest = false
  if (o.perch && o.w > 0) {
    x = lerp(x, o.perch[0], o.w)
    y = lerp(y, o.perch[1], o.w)
    rest = o.w > 0.98
    if (o.w > 0.5) {
      flip = o.perchFlip
      rot *= 1 - o.w
    }
  }
  fly.place(x, y, flip, rot)
  fly.wings(Math.floor(t * 12) % 2, rest)
}

const MSTEMS = [
  { x: 226, y: 126, h: 250, lean: -0.05, from: 0.66, wide: 0.13, cone: true },
  { x: 238, y: 138, h: 196, lean: -0.03, from: 0.74, wide: 0.1 },
  { x: 302, y: 150, h: 286, lean: -0.03, from: 0.62, wide: 0.13, cone: true },
  { x: 320, y: 144, h: 226, lean: -0.13, from: 0.6, wide: 0.12 }
]

function impulse(a) {
  if (a < 0 || a > 2.2) return 0
  return Math.exp(-a * 3.2) * Math.sin(a * 12)
}

function whipAt(st, u) {
  let w = 0
  for (let i = 0; i < KIDS.length; i++) {
    const K = KIDS[i]
    const uc = K.t0 + (st.x - 26 - KX0) / VK
    w += 0.42 * (K.s / 0.8) * impulse(u - uc)
    if (st.x > 280) {
      w -= 0.12 * impulse(u - K.out - 0.05)
      w += 0.16 * impulse(u - K.back) - 0.1 * impulse(u - K.out2 - 0.05) + 0.1 * impulse(u - K.back2)
    }
  }
  if (st.x < 260) w += 0.1 * impulse(u - 4.72)
  return w
}

function fx(S, share) {
  S.live('fx', { rho: 1 }, (k, t, env) => {
    const u = ((t % LOOP) + LOOP) % LOOP
    MSTEMS.forEach((st, i) => whipStem(k, st.x, st.y, st.h, st.lean + 0.02 * Math.sin(t * 1.3 + i * 1.7), whipAt(st, u), { seed: i + 1, from: st.from, wide: st.wide, cone: st.cone, pen: st.cone }))
    const pushes = Math.max(0, Math.sin(Math.PI * clamp((u - 2.2) / 1.2) * 3)) + Math.max(0, Math.sin(Math.PI * clamp((u - 6.8) / 1.2) * 3))
    const l1 = logTop(-462)
    lizard(k, -462, l1[0] + 1, 1, { rot: l1[1], push: pushes, head: pushes * -1.5, sway: 0.3 * Math.sin(t * 0.9) }, 1)
    const run = smooth(1.15, 1.55, u) * (1 - smooth(9.0, 9.5, u))
    const moving = (u > 1.15 && u < 1.55) || (u > 9 && u < 9.5)
    const lx = lerp(-346, -414, run)
    const l2 = logTop(lx)
    lizard(k, lx, l2[0] + 1, 0.92, { flip: u < 5 ? run > 0.02 : run > 0.98, rot: l2[1], step: moving ? t * 3 : 0, sway: moving ? Math.sin(t * 18) : 0.2 * Math.sin(t * 0.7 + 1), color: C.moss, throat: C.butter }, 2)
    for (let i = 0; i < 3; i++) {
      const K = KIDS[i]
      const tau = u - K.t0
      if (tau < 0) continue
      const x = kidX(i, u)
      if (x > WET0 && x < WET1 && !(x > LEAP0 && x < LEAP1 + 10)) collar(k, x + 4 * K.s, LANE_A - 2, K.s, 80 + i)
      const tl = K.t0 + (LEAP1 - KX0) / VK
      const la = u - tl
      if (la > 0 && la < 1.4) {
        crown(k, LEAP1 + 18 * K.s, LANE_A + 2, la, 0.85, 10 + i, K.s * 1.15)
        ring(k, LEAP1 + 18, LANE_A + 4, 20 + 110 * la, 0.6 * (1 - la / 1.4), 20 + i, { sq: 0.3 })
      }
      if (x > WET1 + 120) continue
      const ff = tau * 6 + i * 0.74 - 0.5
      const m = Math.floor(ff)
      for (let j = 0; j < 3; j++) {
        const age = (ff - m + j) / 6
        const fx = kidX(i, u - age) + 4 * K.s
        if (fx < WET0 || fx > WET1 || (fx > LEAP0 && fx < LEAP1)) continue
        if (j < 2) spray(k, fx, LANE_A - 1, age, 30 + i * 8 + ((m - j) & 7), { n: 3, vx: -90, vy: 190 * K.s + 40, pen: 'blue' })
        ring(k, fx, LANE_A + 2, 6 + 70 * age, 0.6 * (1 - age * 2), 60 + i * 8 + ((m - j) & 7), { ink: 'blue' })
      }
    }
    for (let j = 0; j < 9; j++) {
      const b = 1.9 + j * 0.18
      const a = u - b
      if (a < 0 || a > 0.9 || b > U_SK) continue
      const bx = X_SK - V * (U_SK - b) - 44
      puff(k, bx - 30 * a, LANE_B - 4 - 10 * a, 6 + 18 * Math.sqrt(a), 0.55 * (1 - a / 0.9), 200 + j, { color: C.sand })
    }
    for (let j = 0; j < 10; j++) {
      const b = U_SK + j * 0.08
      const a = u - b
      if (a < 0 || a > 1.8) continue
      const tau = b - U_SK
      const D = U_ST - U_SK
      const bx = X_SK + V * (tau - (tau * tau) / (2 * D)) + (j % 2 ? 78 : -44)
      puff(k, bx + 22 * a, LANE_B - 2 - 12 * a, 6 + 22 * Math.pow(a, 0.6), 0.6 * (1 - a / 1.8), 300 + j, { color: j % 3 ? C.sand : C.peach, line: 'light' })
    }
    if (u > U_SK && u < U_ST + 0.3) {
      const a = (u - U_SK) % 0.27
      const tau = u - a - U_SK
      const D = U_ST - U_SK
      const bx = X_SK + V * (Math.min(tau, D) - (Math.min(tau, D) ** 2) / (2 * D)) + 92
      spray(k, bx, LANE_B - 2, a, 400 + Math.floor((u - U_SK) / 0.27), { n: 4, vx: 110, vy: 110, color: C.clay })
    }
    const P = share.posto
    const dir = P.flip ? -1 : 1
    for (const [b, n] of [[5.88, 2], [7.95, 2], [10.4, 2]]) {
      const a = u - b
      if (a < 0 || a > 0.6) continue
      for (let j = 0; j < n; j++) puff(k, P.nose[0] + dir * (10 + 56 * a + j * 12), P.nose[1] + 10 + 20 * a + j * 6, 9 + 18 * a, 1.05 * (1 - a / 0.6), 500 + j + Math.round(b * 10), { color: C.mist, top: C.ivory, line: 'blue', minLine: 3 })
    }
    if (u > 4.74 && u < 5.12) snapMarks(k, P.snout[0], P.snout[1] - 6, dir, (u - 4.74) / 0.38, 7)
    if (share.snapAt != null) {
      const a = t - share.snapAt
      if (a > 0.22 && a < 0.6) snapMarks(k, P.snout[0], P.snout[1] - 6, dir, (a - 0.22) / 0.38, 8)
    }
    const sa = u - SNEEZE
    if (sa > 0.5 && sa < 1.2 && share.sneeze) {
      const a = sa - 0.5
      spray(k, share.sneeze[0], share.sneeze[1], a * 0.6, 700, { n: 5, vx: -90, vy: 60, color: C.butter })
      puff(k, share.sneeze[0] - 10 - 30 * a, share.sneeze[1] + 2 - 6 * a, 4 + 10 * a, 0.6 * (1 - a / 0.7), 720, { color: C.butter, top: C.ivory })
    }
  })
}

export default {
  id: 'chase',
  ma: 228,
  ratio: 7,
  center: [0, -6],
  alt: 'A bright morning in a horsetail marsh, 228 million years ago. Three young dinosaurs splash across a stream after two dragonflies and dive into a thicket of horsetails, and the big long-legged land crocodile chasing them skids to a stop, snaps at nothing and stalks off.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    far(S)
    mid(S)
    ground(S)
    const posto = postosuchus(S, 'posto', { s: PS, rho: 1 })
    S.portal()
    splash(S)
    splashRim(S)
    const pair = dragonflies(S, 'flies', [{ s: 0.82 }, { s: 0.72, color: C.teal, thorax: C.navy }], { rho: 1 })
    const kids = KIDS.map((K, i) => hatchling(S, `kid${i}`, { s: K.s, rho: 1, cap: false, colors: K.colors }))
    props(S)
    const share = { posto: posto.state, snapAt: null, sneeze: null }
    fx(S, share)
    near(S)
    const act = { snapAt: -100, seen: -1 }
    S.tick((t, env) => {
      const u = ((t % LOOP) + LOOP) % LOOP
      const B = beast(u)
      const last = kid(2, u, [0, 0])
      posto.state.x = B.x
      posto.state.y = LANE_B
      posto.state.flip = B.flip
      if (env.poke && env.poke.age >= 0 && env.poke.age < 0.25 && B.mode !== 'off' && t - act.snapAt > 0.7) {
        const lx = (env.poke.x - B.x) * (B.flip ? -1 : 1)
        const ly = env.poke.y - LANE_B
        if (lx > -140 && lx < 250 && ly > -200 && ly < 12) act.snapAt = t - env.poke.age
      }
      share.snapAt = t - act.snapAt < 0.7 ? act.snapAt : null
      const q = { ...B.q, sx: B.sx }
      const sc = snapCurve(t - act.snapAt)
      if (sc) {
        q.jaw = Math.max(q.jaw ?? 0, sc.jaw)
        q.neck = (q.neck ?? 0) + sc.neck
        q.shift = (q.shift ?? 0) + sc.shift
        q.head = (q.head ?? 0) + sc.head
      }
      const face = q.face ?? 0
      if (B.mode === 'run' || B.mode === 'skid') q.look = [last.x, last.y - 30]
      else if (B.mode === 'stand' && u < 6.7) q.look = [MOUTH[0] + 20, 40]
      else if (B.mode === 'stand') {
        if (env.pointing) q.look = env.pointer
        else q.gaze = [-4 * (1 - face), 4 * (1 - face)]
      } else if (B.mode === 'walk' && B.pause > 0.3) q.look = [MOUTH[0] + 40, 30]
      else q.gaze = [60, 20]
      posto.pose(t, q)
      posto.rig.set('head', { sx: 1 - 0.16 * face })
      posto.rig.set('pupil', { sx: (1 + 0.12 * face) / (1 - 0.16 * face), sy: 1 + 0.12 * face })
      const eyeAt = posto.state.eye
      for (let i = 0; i < 3; i++) {
        const k = i === 2 ? kid(2, u, eyeAt) : kid(i, u, eyeAt)
        kids[i].state.x = k.x
        kids[i].state.y = k.y
        kids[i].state.flip = k.flip
        kids[i].pose(t, k.q)
      }
      share.sneeze = kids[2].rig.point('head', kids[2].P([92, -80]))
      const w = smooth(6.95, 7.4, u) * (1 - smooth(10.0, 10.35, u))
      flyTo(pair.flies[0], t, u, FLY0, { ph: 0, perch: [posto.state.back[0], posto.state.back[1] - 5], perchFlip: B.flip, w })
      flyTo(pair.flies[1], t, u, FLY1, { ph: 2.1 })
    })
  }
}
