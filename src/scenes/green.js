import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, spline, blob, arc } from '../engine/geom.js'
import { lay, bands, ridge, heightAt, streak, grassLine, spiral, glow } from '../kit/paint.js'
import { conifer, bush } from '../kit/plants.js'
import { coat, tint } from '../kit/beast.js'
import { trunk as drawTrunk, resin, spray, fineBark, lichen } from '../kit/green-trunk.js'
import { dropShape, amberVeil, amberRim, castShadow } from '../kit/green-amber.js'
import { clump, mass, masses, youngRedwood, curlPath } from '../kit/green-ferns.js'
import { mossySkull, nest, nestFront } from '../kit/green-skull.js'
import { groundBird, chicks, flockBird } from '../kit/green-birds.js'
import { runner, washer, nestBird } from '../kit/green-mammals.js'
import { dragonfly } from '../kit/bugs.js'

const SAGE = '#A9C0A0'
const FRESH = '#A6C95C'

const CENTER = [-96, 0]
const AT = [24, -22]
const DR = 88
const SUN = [-330, -430]
const SKULL = [-424, 138, 254]
const hole = dropShape(AT, DR, 44)

const LEFT = [
  [-136, -860],
  [-124, -560],
  [-112, -340],
  [-102, -160],
  [-96, -20],
  [-100, 80],
  [-116, 140],
  [-146, 172],
  [-196, 198],
  [-262, 222]
]
const RIGHT = [
  [120, -860],
  [140, -560],
  [156, -340],
  [168, -160],
  [180, -20],
  [192, 80],
  [214, 140],
  [246, 172],
  [298, 198],
  [374, 222]
]

function puff(k, x, y, w, h, R) {
  const n = 5
  const parts = []
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const px = x + (t - 0.5) * w
    const pr = h * (0.45 + 0.55 * Math.sin(Math.PI * (0.15 + 0.7 * t))) * (0.85 + 0.3 * R())
    parts.push([px, y - pr * 0.45, pr])
  }
  for (const [px, py, pr] of parts) k.scribble(dense(blob(px, py, pr * 1.1, pr * 0.72, R, { wob: 0.1 }), true, 8), { color: C.ivory, w: Math.max(10, pr * 0.4), p: 0.95, angle: -6 + 12 * R(), register: 0.2 })
  k.wax([[x - w * 0.55, y + 2], [x, y + 4], [x + w * 0.55, y + 1]], { color: C.mist, w: h * 0.32, p: 0.75, hand: 0.6 })
  for (const [px, py, pr] of parts) k.wax(arc(px, py + pr * 0.1, pr * 0.9, 0.5, 2.4, 6, pr * 0.42), { color: C.sky, w: Math.max(6, pr * 0.22), p: 0.45 })
  for (const [px, py, pr] of parts) k.wax(arc(px, py - pr * 0.05, pr * 0.82, Math.PI * 1.1, Math.PI * 1.75, 6, pr * 0.55), { color: C.butter, w: Math.max(7, pr * 0.24), p: 0.6, hand: 0.6 })
}

function sky(S) {
  const k = S.layer('sky', { rho: 0.22 })
  bands(k, -960, 760, [
    { y0: -900, y1: -210, color: C.dusk, w: 60, p: 0.72 },
    { y0: -700, y1: -110, color: C.sky, w: 56, p: 1.0 },
    { y0: -220, y1: -10, color: C.mist, w: 46, p: 0.95 },
    { y0: -40, y1: 50, color: C.ivory, w: 32, p: 0.6 },
    { y0: 30, y1: 300, color: SAGE, w: 44, p: 0.7 }
  ])
  bands(k, -960, 760, [
    { y0: -880, y1: -300, color: C.navy, w: 40, p: 0.22, n: 4, len: 340 },
    { y0: -560, y1: -260, color: C.dusk, w: 34, p: 0.4, n: 4, len: 320 },
    { y0: -300, y1: -120, color: C.sky, w: 28, p: 0.4, n: 3, len: 280 },
    { y0: -140, y1: -30, color: C.mist, w: 26, p: 0.55, n: 2, len: 280 }
  ])
  glow(k, SUN[0], SUN[1], [
    { r: 56, color: C.butter, p: 0.95 },
    { r: 100, color: C.ivory, p: 0.62 },
    { r: 150, color: C.ivory, p: 0.3 },
    { r: 230, color: C.butter, p: 0.16 },
    { r: 320, color: C.ivory, p: 0.1 }
  ], { r0: 50, r1: 320, w: 34, mix: 90, len: 170, pitch: 0.9 })
  k.wax(spiral(SUN[0], SUN[1], 42, 2.6, { inward: true, core: 0.05, start: 0.6 }), { color: C.butter, w: 18, p: 1.05, hand: 1.2 })
  k.wax(spiral(SUN[0] - 3, SUN[1] - 3, 24, 2, { inward: true, core: 0.1, start: 3 }), { color: C.ivory, w: 13, p: 1.0, hand: 1.2 })
  const R = rng('green-sky')
  for (const [x, y, w, h] of [[-190, -236, 230, 46], [400, -214, 190, 38], [-570, -140, 160, 32], [-60, -500, 260, 52]]) puff(k, x, y, w, h, R)
  for (const [x, y, len, under] of [[160, -150, 220, C.mist], [-420, -330, 200, C.sky], [300, -640, 280, C.sky]]) streak(k, x, y, len, { color: C.ivory, under, n: 3, h: 6, p: 0.7 })
  const far = [
    [-900, 30],
    [-760, 2],
    [-640, -22],
    [-540, -8],
    [-420, 14],
    [-300, 4],
    [-200, -14],
    [-100, 0],
    [40, 18],
    [200, -2],
    [340, -20],
    [480, -2],
    [760, 22]
  ]
  ridge(k, far, 360, { colors: [C.sky, C.mist, C.dusk], w: 28, p: 0.9, ps: [0.95, 0.55, 0.22], angle: 4, line: false })
  for (const [x, y, len] of [[-640, -6, 140], [-200, 2, 120], [340, -4, 150]]) streak(k, x, y, len, { color: C.ivory, n: 2, h: 5, p: 0.7 })
  const near = [
    [-900, 40],
    [-700, 28],
    [-520, 36],
    [-360, 24],
    [-200, 34],
    [-40, 26],
    [140, 36],
    [320, 28],
    [500, 38],
    [760, 30]
  ]
  ridge(k, near, 360, { colors: [SAGE, C.lagoon, C.mist], w: 26, p: 0.9, ps: [0.92, 0.4, 0.3], angle: -4, line: false })
}

function farLand(k) {
  const R = rng('green-far')
  const trees = []
  for (let i = 0; i < 46; i++) {
    const x = -900 + i * 36 + (R() - 0.5) * 20
    trees.push([x, 50 + (R() - 0.5) * 6, 26 + 30 * R(), R()])
  }
  trees.sort((a, b) => a[2] - b[2])
  for (const [x, y, h, r] of trees) {
    if (r < 0.45) conifer(k, x, y, h * 1.2, { needles: false, line: false, colors: [C.lagoon, SAGE], trunk: SAGE, amp: 1.2 })
    else bush(k, x, y, h * 0.4, { colors: [SAGE, C.moss, C.lagoon], n: 3, p: 0.8, amp: 1 })
  }
  const top = [
    [-900, 52],
    [-640, 48],
    [-400, 54],
    [-160, 48],
    [80, 54],
    [320, 48],
    [560, 54],
    [780, 50]
  ]
  ridge(k, top, 420, { colors: [C.moss, SAGE, FRESH], w: 26, p: 0.92, ps: [0.95, 0.5, 0.35], angle: 3, line: false })
  for (let i = 0; i < 10; i++) streak(k, -860 + i * 170 + (R() - 0.5) * 60, 50 + R() * 6, 160 + R() * 100, { color: C.ivory, n: 3, h: 5, p: 0.6 })
}

function meadow(k) {
  const R = rng('green-meadow')
  const top = [
    [-900, 70],
    [-700, 66],
    [-480, 74],
    [-260, 68],
    [-60, 74],
    [160, 68],
    [400, 74],
    [780, 70]
  ]
  const r = ridge(k, top, 520, { colors: [C.leaf, FRESH, C.moss], w: 34, p: 0.95, ps: [0.98, 0.5, 0.4], angle: 3, turn: 9, line: false })
  for (let i = 0; i < 40; i++) {
    const x = -880 + R() * 1640
    const y = heightAt(r.top, x) + 10 + R() * 160
    k.wax([[x - 16 - R() * 34, y], [x, y + (R() - 0.5) * 5], [x + 16 + R() * 34, y]], { color: R.pick([C.deep, C.moss, C.leaf, FRESH, C.butter]), w: 6 + R() * 8, p: 0.4 + 0.3 * R() })
  }
  grassLine(k, top.map((p) => [p[0], p[1] + 2]), { h: 8, density: 0.6, colors: [C.leaf, C.deep, FRESH] })
  const [sx, sy, sl] = SKULL
  const behind = (x, y) => x > sx - 20 && x < sx + sl + 10 && y > sy - sl * 0.3 && y < sy - 10
  masses(k, -900, 780, 74, 100, { n: 110, r0: 8, r1: 13, curls: 0.05 })
  masses(k, -900, 780, 100, 146, { n: 80, r0: 13, r1: 22, curls: 0.15, skip: (x, y) => behind(x, y) || (x > sx && x < sx + sl && y > sy - 20) })
  const skShadow = dense([[sx + sl * 0.2, sy + sl * 0.12], [sx + sl * 0.7, sy + sl * 0.08], [sx + sl * 1.12, sy + sl * 0.1], [sx + sl * 1.2, sy + sl * 0.17], [sx + sl * 0.8, sy + sl * 0.2], [sx + sl * 0.3, sy + sl * 0.2]], true, 8)
  k.scribble(skShadow, { color: C.pine, w: 12, p: 0.8, angle: 4, register: 0.2 })
  k.hatch(skShadow, { angle: 24, gap: 6, p: 0.32, w: 2, ink: 'blue', len: 18, coverage: 0.6 })
  const sk = mossySkull(k, sx, sy, sl)
  nest(k, sk.orbit[0] + 2, sk.orbit[1] + 6, 20)
  const mound = dense([[sx - 50, 200], [sx - 30, sy + 26], [sx + sl * 0.1, sy + sl * 0.17], [sx + sl * 0.35, sy + sl * 0.19], [sx + sl * 0.65, sy + sl * 0.15], [sx + sl * 0.95, sy + sl * 0.1], [sx + sl + 30, sy + sl * 0.12], [sx + sl + 60, 200]], true, 8)
  lay(k, mound, [C.moss, C.leaf, FRESH], { w: 16, p: 0.95, ps: [1.0, 0.7, 0.6], angle: 4, turn: 20, register: 0.3 })
  grassLine(k, [[sx - 30, sy + 28], [sx + sl * 0.1, sy + sl * 0.17], [sx + sl * 0.35, sy + sl * 0.19], [sx + sl * 0.65, sy + sl * 0.15], [sx + sl * 0.95, sy + sl * 0.1], [sx + sl + 30, sy + sl * 0.12]], { h: 9, density: 0.9, colors: [C.leaf, C.deep, FRESH] })
  const teeth = (x, y) => x > sx + sl * 0.2 && x < sx + sl + 30 && y < 196
  masses(k, -900, 780, 146, 200, { n: 60, r0: 22, r1: 34, curls: 0.3, skip: teeth })
  for (let i = 0; i < 26; i++) {
    const x = -880 + R() * 1640
    const y = 84 + R() * 110
    if (x > -130 && x < 280) continue
    const len = 18 + R() * 40
    k.wax([[x - len / 2, y], [x, y - 1.5], [x + len / 2, y + 0.5]], { color: R() < 0.6 ? C.butter : '#C9D27A', w: 5 + R() * 5, p: 0.5 + 0.25 * R(), hand: 0.5 })
  }
  return sk
}

function young(k) {
  const R = rng('green-young')
  for (const [x, y, h] of [[-640, 98, 120], [-585, 104, 78], [-150, 94, 92], [-118, 100, 60], [350, 100, 116], [410, 104, 74]]) youngRedwood(k, x, y, h)
}

function bloom(k, x, y, h, R) {
  const lean = (R() - 0.5) * 0.3
  const tip = [x + Math.sin(lean) * h, y - h]
  k.sway({ root: [x, y], height: h, amp: 2.5, phase: R() }, () => {
    k.wax([[x, y], [x + Math.sin(lean) * h * 0.5, y - h * 0.5], tip], { color: C.deep, w: 3, p: 0.9, hand: 0.4 })
    const c = R.pick([C.ivory, C.butter, C.peach, C.ivory])
    const r = 3 + h * 0.04
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + R()
      k.dot(tip[0] + Math.cos(a) * r, tip[1] + Math.sin(a) * r * 0.8, r * 0.8, { tool: 'wax', color: c, p: 1.1 })
    }
    k.dot(tip[0], tip[1], r * 0.6, { tool: 'wax', color: C.marigold, p: 1.1 })
  })
}

function trunkLayer(S) {
  const k = S.layer('trunk', { rho: 1 })
  const R = rng('green-trunk-extra')
  const branch = (pts, w) => {
    const p = spline(pts, false, 8)
    k.wax(p, { color: C.umber, w, p: 1.05, hand: 0.5 })
    k.wax(p.map((q) => [q[0], q[1] - w * 0.25]), { color: C.clay, w: w * 0.45, p: 0.9, hand: 0.5 })
    k.pen(p.map((q) => [q[0], q[1] + w * 0.45]), { ink: 'blue', w: 2.4, p: 0.5 })
    return p
  }
  const b1 = branch([[-108, -420], [-210, -470], [-330, -500], [-460, -520], [-590, -510]], 22)
  const b2 = branch([[152, -380], [250, -430], [370, -450], [490, -440]], 20)
  const b3 = branch([[-104, -300], [-170, -320], [-240, -326]], 12)
  const B = drawTrunk(k, LEFT, RIGHT, { floor: 224 })
  fineBark(k, B, -100, 180, -280, 170, { n: 120, flecks: 90, lichen: 8, skip: (x, y) => Math.hypot(x - AT[0], y - AT[1]) < DR + 6 || Math.hypot(x - AT[0], y - AT[1]) > 270 })
  lichen(k, -70, -214, 14)
  lichen(k, 146, -8, 11, { color: C.ivory })
  lichen(k, -80, 66, 10)
  lichen(k, 60, -330, 13)
  const hang = (pts, n, len, seed) => {
    const Rr = rng('green-hang', seed)
    for (let i = 0; i < n; i++) {
      const q = pts[Math.floor((i + 0.5) * (pts.length / n))]
      spray(k, q[0], q[1], len * (0.7 + 0.5 * Rr()), Math.PI / 2 + (Rr() - 0.5) * 0.9, { curl: (Rr() - 0.5) * 0.8, R: Rr, leaf: 13, colors: Rr() < 0.5 ? [FRESH, C.leaf] : [C.leaf, C.deep] })
    }
  }
  hang(b1, 9, 150, 1)
  hang(b2, 7, 140, 2)
  hang(b3, 4, 110, 3)
  castShadow(k, AT, DR)
  resin(k, 138, -76, 34, { w: 6 })
  resin(k, -64, 96, 22, { w: 5 })
  const moss = dense([[-230, 214], [-160, 186], [-120, 150], [-104, 96], [-90, 150], [-40, 184], [40, 190], [120, 184], [200, 178], [250, 190], [320, 214], [200, 222], [0, 220], [-150, 222]], true, 8)
  lay(k, moss, [C.moss, C.leaf, FRESH], { w: 14, p: 0.9, ps: [0.95, 0.7, 0.6], angle: 70, turn: 30, register: 0.3 })
  for (const [x, y, sc] of [[-128, 196, 0.34], [-70, 200, 0.22], [206, 194, 0.3], [250, 204, 0.24]]) clump(k, x, y, sc, { colors: [C.leaf, FRESH], back: [C.deep, C.leaf], n: 6, amp: 2.5, curls: 1 })
  for (let i = 0; i < 30; i++) {
    const x = -96 + R() * 300
    const y = 170 + R() * 40
    k.wax([[x, y], [x + (R() - 0.5) * 6, y - 8 - R() * 20]], { color: R.pick([C.moss, FRESH, C.deep]), w: 5 + R() * 4, p: 0.8, hand: 0.4 })
  }
}

const LOG = [
  [-74, 218],
  [20, 208],
  [120, 202],
  [214, 194]
]

function roots(k) {
  const R = rng('green-roots')
  for (const [x0, y0, x1, y1, w0] of [[-150, 196, -250, 244, 30], [-80, 204, -122, 244, 22], [240, 196, 350, 242, 28], [160, 206, 206, 244, 20]]) {
    const mid = [lerp(x0, x1, 0.6), lerp(y0, y1, 0.25) - 2]
    const c = spline([[x0, y0], mid, [x1, y1]], false, 6)
    const n = c.length
    const top = c.map((q, i) => [q[0], q[1] - lerp(w0, 2, Math.pow(i / (n - 1), 0.7)) * 0.6])
    const bot = c.map((q, i) => [q[0], q[1] + lerp(w0, 2, Math.pow(i / (n - 1), 0.7)) * 0.4])
    const poly = [...top, ...bot.slice().reverse()]
    coat(k, poly, { color: C.umber, w: Math.max(5, w0 * 0.4), angle: 20 })
    k.wax(top.slice(0, -2).map((q) => [q[0], q[1] + 2.5]), { color: x0 < 0 ? C.peach : C.clay, w: Math.max(3, w0 * 0.22), p: 0.9, hand: 0.4 })
    k.wax(bot.slice(0, -2).map((q) => [q[0], q[1] - 2]), { color: C.bark, w: Math.max(3, w0 * 0.2), p: 0.9, hand: 0.4 })
    k.pen(top, { ink: 'sepia', w: 2.2, p: 0.55 })
    k.pen(bot, { ink: 'blue', w: 2.2, p: 0.5 })
    for (let i = 0; i < 8; i++) {
      const q = top[Math.floor(R() * (n - 2))]
      k.wax([[q[0], q[1] + 1], [q[0] + (R() - 0.5) * 6, q[1] - 4 - R() * 5]], { color: R.pick([FRESH, C.moss, C.leaf]), w: 3.4, p: 0.95, hand: 0.3 })
    }
  }
}

function ground(k) {
  const R = rng('green-ground')
  const top = [
    [-900, 186],
    [-640, 180],
    [-400, 190],
    [-300, 196],
    [-200, 222],
    [-60, 226],
    [100, 226],
    [300, 224],
    [420, 204],
    [520, 196],
    [780, 188]
  ]
  const r = ridge(k, top, 900, { colors: [C.leaf, FRESH, C.moss], w: 40, p: 0.96, ps: [0.98, 0.6, 0.45], angle: 2, turn: 8, line: false })
  for (let i = 0; i < 70; i++) {
    const x = -880 + R() * 1660
    const y = heightAt(r.top, x) + 10 + R() * 600
    k.wax([[x - 16 - R() * 30, y], [x, y + (R() - 0.5) * 5], [x + 16 + R() * 30, y]], { color: R.pick([C.deep, C.moss, C.leaf, FRESH, C.butter]), w: 6 + R() * 8, p: 0.4 + 0.3 * R() })
  }
  for (const [x, y, rx, ry] of [[-470, 262, 70, 9], [-160, 268, 90, 10], [150, 262, 60, 8]]) {
    const patch = dense(blob(x, y, rx, ry, R, { n: 9, wob: 0.3 }), true, 8)
    lay(k, patch, [C.sand, C.butter], { w: 10, p: 0.55, ps: [0.6, 0.45], angle: 2, turn: 8, register: 0.5, cover: [0.9, 0.7] })
  }
  const base = dense([[-330, 236], [-220, 214], [-120, 200], [40, 204], [200, 200], [300, 208], [420, 234], [200, 246], [0, 242], [-200, 246]], true, 8)
  lay(k, base, [C.moss, C.leaf], { w: 16, p: 0.9, ps: [0.95, 0.6], angle: 4, turn: 20, register: 0.3 })
  roots(k)
  const shadow = dense([[-20, 230], [200, 228], [360, 224], [480, 214], [780, 260], [780, 420], [520, 360], [300, 300], [120, 256], [0, 240]], true, 10)
  lay(k, shadow, [C.deep, C.pine], { w: 26, p: 0.8, ps: [0.85, 0.5], angle: 18, turn: 10, register: 0.3 })
  k.hatch(dense([[140, 210], [330, 204], [520, 236], [780, 290], [780, 400], [500, 330], [300, 270], [180, 236]], true, 10), { angle: -30, gap: 10, p: 0.3, w: 2.1, ink: 'light', len: 18, coverage: 0.4 })
  const dark = dense([[-900, 300], [-600, 290], [-300, 312], [0, 320], [300, 310], [780, 300], [780, 900], [-900, 900]], true, 12)
  lay(k, dark, [C.deep, C.pine], { w: 34, p: 0.7, ps: [0.75, 0.55], angle: 4, turn: 8, register: 0.5 })
  for (let i = 0; i < 110; i++) {
    const x = -880 + R() * 1660
    const y = 200 + R() * 130
    const c = R.pick([C.deep, C.moss, FRESH, C.leaf, C.butter, C.pine])
    k.wax([[x - 5 - R() * 10, y], [x + 5 + R() * 10, y + (R() - 0.5) * 3]], { color: c, w: 3.5 + R() * 3, p: 0.7 + 0.3 * R(), hand: 0.4 })
  }
  grassLine(k, top.map((p) => [p[0], p[1] + 2]), { h: 14, density: 0.7, colors: [C.leaf, C.deep, FRESH], pen: 'blue' })
  log(k)
  for (const [x, y] of [[-520, 236], [-40, 232], [260, 226], [-330, 298], [90, 296], [380, 290]]) {
    for (let j = 0; j < 3; j++) bloom(k, x + j * 9 - 9 + (R() - 0.5) * 6, y + (R() - 0.5) * 6, 14 + R() * 16, R)
  }
  for (const [x, y, rr] of [[-600, 312, 30], [-420, 330, 34], [210, 320, 32], [400, 316, 30], [-200, 336, 26], [20, 340, 30]]) mass(k, x, y, rr, { dark: C.pine, lit: [C.deep, C.leaf], curl: R() < 0.5, amp: 3 })
  for (const [x, y] of [[-350, 360], [-180, 410], [-40, 380], [120, 420], [-300, 450], [60, 470]]) {
    for (let j = 0; j < 3; j++) bloom(k, x + j * 10 - 10 + (R() - 0.5) * 8, y + (R() - 0.5) * 8, 18 + R() * 20, R)
  }
  for (let i = 0; i < 18; i++) {
    const x = -860 + R() * 1600
    const y = 360 + R() * 260
    if (R() < 0.6) clump(k, x, y, 0.5 + 0.3 * R(), { colors: [C.deep, C.leaf], back: [C.pine, C.deep], amp: 4, curls: R() < 0.5 ? 1 : 0, pitch: 13 })
    else bloom(k, x, y, 30 + 30 * R(), R)
  }
}

function log(k) {
  const R = rng('green-log')
  const top = spline(LOG.map((p, i) => [p[0], p[1] - 18 - i * 1.5]), false, 6)
  const bot = spline(LOG.map((p, i) => [p[0], p[1] + 14 + i]), false, 6)
  const body = [...top, ...bot.slice().reverse()]
  coat(k, body, { color: C.umber, w: 10, angle: 70 })
  tint(k, bot.length ? [...LOG.map((p) => [p[0], p[1] + 2]), ...bot.slice().reverse()] : body, C.bark, { w: 8, p: 0.8, angle: 60 })
  for (let i = 0; i < 6; i++) {
    const off = -14 + i * 5
    k.wax(spline(LOG.map((p) => [p[0], p[1] + off + (R() - 0.5) * 2]), false, 8).slice(2), { color: i < 2 ? C.clay : C.bark, w: 3, p: 0.8, hand: 0.6 })
  }
  const cap = ellipse(LOG[0][0], LOG[0][1] - 2, 12, 16.5, 16)
  coat(k, cap, { color: C.sand, w: 6, angle: 10 })
  tint(k, cap, C.clay, { w: 4, p: 0.4, coverage: 0.7 })
  for (const rr of [4, 8, 12]) k.pen(ellipse(LOG[0][0], LOG[0][1] - 2, rr * 0.7, rr, 12), { closed: true, ink: 'sepia', w: 2, p: 0.45 })
  k.pen(cap, { closed: true, ink: 'blue', w: 2.4, p: 0.6 })
  k.pen(top, { ink: 'blue', w: 2.4, p: 0.55 })
  k.pen(bot, { ink: 'blue', w: 2.4, p: 0.6 })
  k.hatch([...LOG.map((p) => [p[0], p[1] + 5]), ...bot.slice().reverse()], { angle: 60, gap: 7, p: 0.34, w: 2.1, ink: 'light', len: 10, coverage: 0.7 })
  const moss = [...top.map((p) => [p[0], p[1] - 4]), ...top.slice().reverse().map((p) => [p[0], p[1] + 10])]
  lay(k, moss, [C.moss, FRESH], { w: 8, p: 0.95, ps: [1, 0.8], angle: 0, turn: 30, register: 0.2 })
  for (let i = 0; i < 16; i++) {
    const q = top[Math.floor(R() * top.length)]
    k.wax([[q[0], q[1] - 2], [q[0] + (R() - 0.5) * 6, q[1] - 6 - R() * 8]], { color: R.pick([FRESH, C.leaf, C.moss]), w: 3.4, p: 0.9, hand: 0.3 })
  }
  const f = [70, 216]
  const shelf = [[f[0] - 12, f[1] - 2], [f[0] - 4, f[1] - 9], [f[0] + 10, f[1] - 9], [f[0] + 16, f[1] - 3], [f[0] + 2, f[1] + 1]]
  coat(k, shelf, { color: C.ivory, w: 4, angle: 0 })
  tint(k, shelf.slice(0, 3), C.sand, { w: 3, p: 0.6 })
  k.pen(shelf, { closed: true, ink: 'sepia', w: 2, p: 0.6 })
  clump(k, 180, 196, 0.22, { colors: [FRESH, C.leaf], n: 5, amp: 2, curls: 1 })
}

function front(S) {
  const k = S.layer('front', { rho: 1.4 })
  const dark = [C.pine, C.deep]
  const cx = CENTER[0]
  const lit = [C.deep, C.leaf, FRESH]
  clump(k, -640, 340, 1.5, { amp: 7, colors: lit, back: dark, lean: 0.35, pitch: 15, curls: 1, rim: FRESH })
  clump(k, 470, 350, 1.5, { amp: 7, colors: lit, back: dark, lean: -0.35, pitch: 15, curls: 1, rim: FRESH })
  for (const [x, y, sc, lean] of [[-380, 470, 1.1, 0.3], [-250, 560, 1.4, 0.15], [-110, 500, 0.9, 0], [40, 580, 1.5, -0.1], [180, 480, 1.1, -0.3]]) clump(k, x, y, sc, { amp: 7, colors: lit, back: dark, lean, pitch: 15, curls: 1, rim: FRESH })
  for (const side of [-1, 1]) {
    clump(k, cx + side * 600, 400, 1.6, { amp: 7, colors: dark, back: [C.pine, C.pine], lean: -side * 0.25, pitch: 16, curls: 1 })
    clump(k, side < 0 ? -340 : 170, 640, 1.8, { amp: 8, colors: [C.deep, C.leaf], back: dark, lean: -side * 0.2, pitch: 16, curls: 2 })
    clump(k, cx + side * 720, 620, 2.2, { amp: 8, colors: dark, back: [C.pine, C.pine], lean: -side * 0.3, pitch: 18 })
  }
  clump(k, cx - 40, 900, 2.4, { amp: 8, colors: dark, pitch: 18 })
}

const WALK = [
  ['w', 18],
  ['p', 2.6],
  ['w', 18],
  ['p', 5.2],
  ['w', 18],
  ['p', 2.4],
  ['w', 18]
]
const STEP_T = 0.3
const PERIOD = WALK.reduce((a, [k, v]) => a + (k === 'w' ? v * STEP_T : v), 0)
const HS = 14 * 1.15
const LOOP_R = 18
const LOOP_X = -360
const LOOP_Y = 268
const LOOP_L = 72 * HS
const LOOP_W = (LOOP_L - 2 * Math.PI * LOOP_R) / 2

function mother(t, hs) {
  let u = (((t + 30.3) % PERIOD) + PERIOD) % PERIOD
  let steps = 0
  let pause = null
  for (const [kind, v] of WALK) {
    const d = kind === 'w' ? v * STEP_T : v
    if (u < d) {
      if (kind === 'w') steps += u / STEP_T
      else pause = { at: u, len: v }
      return { dist: steps * hs, pause, steps }
    }
    u -= d
    if (kind === 'w') steps += v
  }
  return { dist: steps * hs, pause, steps }
}

function onLoop(d) {
  const s = ((d % LOOP_L) + LOOP_L) % LOOP_L
  const W = LOOP_W
  const turn = Math.PI * LOOP_R
  const cy = LOOP_Y - LOOP_R
  let x
  let y
  let flip
  if (s < W) {
    x = LOOP_X + s
    y = LOOP_Y
    flip = false
  } else if (s < W + turn) {
    const a = Math.PI / 2 - (s - W) / LOOP_R
    x = LOOP_X + W + Math.cos(a) * LOOP_R
    y = cy + Math.sin(a) * LOOP_R
    flip = a < 0
  } else if (s < 2 * W + turn) {
    x = LOOP_X + W - (s - W - turn)
    y = LOOP_Y - 2 * LOOP_R
    flip = true
  } else {
    const a = -Math.PI / 2 - (s - 2 * W - turn) / LOOP_R
    x = LOOP_X + Math.cos(a) * LOOP_R
    y = cy + Math.sin(a) * LOOP_R
    flip = a > -Math.PI
  }
  return { x, y: y + 2.5 * Math.sin(s * 0.013), flip }
}

function lag3(t) {
  const u = ((t % 9) + 9) % 9
  if (u < 2.4) return { tau: smooth(0, 0.3, u) * u, still: smooth(0.1, 0.4, u) * (1 - smooth(2.2, 2.4, u)), run: 0 }
  if (u < 3.9) return { tau: 2.4 - 1.6 * (u - 2.4), still: 0, run: smooth(2.4, 2.6, u) * (1 - smooth(3.7, 3.9, u)) }
  return { tau: 0, still: 0, run: 0 }
}

const GAPS = [48, 86, 124]
const TAUS = [0.45, 0.9, 1.35]

function chickAt(i, t) {
  const lg = lag3(t)
  const tau = TAUS[i] + (i === 2 ? lg.tau : 0)
  const d = mother(t - tau, HS).dist - GAPS[i]
  const p = onLoop(d)
  return { x: p.x, y: p.y + 2, flip: p.flip, d, lg }
}

function sneezeAt(t) {
  const u = ((t % 9) + 9) % 9
  return (u - 0.9) / 1.1
}

function flock(S) {
  const pts = [
    [-150, 120],
    [-190, 20],
    [-300, -120],
    [-470, -200],
    [-600, -150],
    [-560, -60],
    [-420, -40],
    [-300, -110],
    [-220, -190],
    [-120, -170],
    [-110, -60],
    [-150, 60]
  ]
  const path = spline(pts, true, 6)
  const L = path.length - 1
  const at = (u) => {
    const f = (((u % 1) + 1) % 1) * L
    const i = Math.floor(f)
    const a = path[i]
    const b = path[Math.min(L, i + 1)]
    const fr = f - i
    return [lerp(a[0], b[0], fr), lerp(a[1], b[1], fr), Math.atan2(b[1] - a[1], b[0] - a[0])]
  }
  const birds = []
  for (let i = 0; i < 9; i++) {
    const R = rng('green-flock', i)
    birds.push({ dx: (R() - 0.5) * 70, dy: (R() - 0.5) * 30, lag: R() * 0.035, sz: 11 + R() * 4, ph: R() * TAU, col: R.pick([C.slate, C.navy, C.umber, C.slate]) })
  }
  S.live('flock', { rho: 0.7 }, (k, t) => {
    const T = 12
    const c = ((t % T) + T) % T
    if (c < 1.0 || c > 11.2) return
    const prog = smooth(1.0, 11.2, c)
    birds.forEach((b, i) => {
      const u = clamp(prog - b.lag, 0, 1)
      if (u <= 0.002 || u >= 0.995) return
      const [x, y, head] = at(u)
      const spread = smooth(0, 0.12, u) * (1 - smooth(0.9, 1, u))
      const px = x + b.dx * (0.5 + 0.5 * spread)
      const py = y + b.dy * (0.4 + 0.6 * spread) + Math.sin(t * 1.3 + b.ph) * 6 * spread
      const takeoff = 1 - smooth(0.04, 0.16, u)
      const land = smooth(0.88, 0.97, u)
      const glide = smooth(0.4, 0.46, u) * (1 - smooth(0.58, 0.64, u))
      const rate = 14 + 10 * takeoff + 8 * land
      const flap = (1 - glide * 0.9) * Math.sin(t * rate + b.ph) + glide * 0.25
      const tilt = clamp(Math.sin(head) * Math.sign(Math.cos(head) || 1) * 0.35, -0.35, 0.35)
      flockBird(k, px, py, b.sz, flap, tilt, i * 10, { color: b.col })
    })
  })
}

function bark(S) {
  const trail = [[152, 130], [144, 106], [136, 84], [128, 62], [120, 44]]
  const tr = spline(trail, false, 4)
  const seeds = []
  for (let i = 0; i < 7; i++) {
    const R = rng('green-seed', i)
    seeds.push({ y: -260 + R() * 360, sp: 9 + R() * 8, ph: R() * TAU, x0: R() * 1600, sz: 6 + R() * 4 })
  }
  S.live('bark', { rho: 1 }, (k, t) => {
    const u = ((t / 70) % 1 + 1) % 1
    const fade = smooth(0, 0.06, u) * (1 - smooth(0.94, 1, u))
    const f = u * (tr.length - 1)
    const i = Math.floor(f)
    const a = tr[i]
    const b = tr[Math.min(tr.length - 1, i + 1)]
    const sx = lerp(a[0], b[0], f - i)
    const sy = lerp(a[1], b[1], f - i)
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
    if (i > 0) k.pen(tr.slice(0, i + 1), { ink: 'white', w: 2.6, p: 0.5 * fade, hand: 0.2, seed: 1, boil: 0 })
    const pulse = 1 + 0.08 * Math.sin(t * 2.2)
    k.at({ x: sx, y: sy, rot: ang + Math.PI / 2 }, () => {
      k.wax([[0, 10 * pulse], [0, 0], [0, -14 * pulse]], { color: C.sand, w: 7, p: 1.05 * fade, hand: 0.2, seed: 2, boil: 0.1 })
      k.pen([[-3.4, 10 * pulse], [-3.4, -12 * pulse], [0, -15 * pulse], [3.4, -12 * pulse]], { ink: 'sepia', w: 2, p: 0.6 * fade, hand: 0.2, seed: 3, boil: 0.2 })
      for (const side of [-1, 1]) k.pen([[side * 1.5, -13 * pulse], [side * (4 + Math.sin(t * 1.7 + side)), -21 * pulse], [side * (5 + Math.sin(t * 1.7 + side)), -23 * pulse]], { ink: 'sepia', w: 2, p: 0.7 * fade, hand: 0.1, seed: 4 + side, boil: 0.2 })
      k.wax([[2, 4], [9, 3], [10, -4], [4, -6], [3, -1], [6, -1]], { color: C.clay, w: 4.5, p: 1.05 * fade, hand: 0.2, seed: 6, boil: 0.1 })
      k.pen(spiral(6.5, -1, 7.5, 2.2, { inward: true, core: 0.1, start: 2 }), { ink: 'sepia', w: 2.1, p: 0.7 * fade, hand: 0.2, seed: 7, boil: 0.2 })
    })
    for (let j = 0; j < 3; j++) {
      const v = ((t * 0.045 + j * 0.13) % 1 + 1) % 1
      const ay = 150 - v * 330
      const ax = edgeAtX(ay) + 22 + Math.sin(ay * 0.05 + j) * 3
      const af = smooth(0, 0.05, v) * (1 - smooth(0.9, 1, v))
      if (af < 0.05) continue
      k.at({ x: ax, y: ay, rot: -Math.PI / 2 + 0.2 * Math.sin(t * 6 + j) }, () => {
        const st = Math.floor(t * 12 + j) % 2 ? 0.8 : -0.8
        for (const lx of [-1.2, 0.4, 2]) k.pen([[lx - st, -3.2], [lx, 0], [lx + st, 3.2]], { ink: 'night', w: 2, p: 0.55 * af, hand: 0, seed: 30 + j, boil: 0 })
        k.pen([[4.2, 0], [6.5, -2], [7.5, -2.4]], { ink: 'night', w: 2, p: 0.5 * af, hand: 0, seed: 33 + j, boil: 0 })
        k.pen([[4.2, 0], [6.5, 2], [7.5, 2.4]], { ink: 'night', w: 2, p: 0.5 * af, hand: 0, seed: 36 + j, boil: 0 })
        for (const [dx, r] of [[-3.2, 1.8], [0.4, 1.2], [3.4, 1.4]]) k.dot(ax * 0 + dx, 0, r, { tool: 'wax', color: C.black, p: 1.15 * af, seed: 40 + j * 3 + r * 10, boil: 0 })
      })
    }
    seeds.forEach((sd, j) => {
      const x = -900 + ((sd.x0 + t * sd.sp) % 1700)
      const y = sd.y + Math.sin(t * 0.5 + sd.ph) * 26 + Math.sin(t * 1.3 + sd.ph) * 6
      const sp = smooth(-900, -760, x) * (1 - smooth(640, 780, x))
      if (sp < 0.05) return
      const r = sd.sz
      k.wax([[x - 1.5, y + r * 0.7], [x + 1.5, y + r * 1.3]], { color: C.umber, w: 3, p: 1.05 * sp, hand: 0, seed: 40 + j, boil: 0 })
      k.pen([[x, y + r * 0.6], [x, y]], { ink: 'sepia', w: 2, p: 0.6 * sp, hand: 0, seed: 50 + j, boil: 0 })
      for (let q = 0; q < 7; q++) {
        const a = -Math.PI / 2 + (q - 3) * 0.42 + 0.1 * Math.sin(t + q)
        k.pen([[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8]], { ink: 'white', w: 2, p: 0.85 * sp, hand: 0, seed: 60 + j * 8 + q, boil: 0 })
      }
    })
  })
}

const edgeAtX = (y) => {
  for (let i = 1; i < LEFT.length; i++) {
    if (LEFT[i][1] >= y) {
      const a = LEFT[i - 1]
      const b = LEFT[i]
      return lerp(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1] || 1)))
    }
  }
  return LEFT[LEFT.length - 1][0]
}

const CURLS = [
  [-580, 226, 44, 1, 0.0],
  [-540, 230, 32, -1, 0.9],
  [250, 238, 40, 1, 4.2],
  [330, 228, 42, -1, 1.3],
  [-460, 322, 64, 1, 3.3],
  [-430, 326, 46, -1, 2.0],
  [150, 318, 60, -1, 5.1]
]

function curls(S) {
  S.live('curls', { rho: 1.15 }, (k, t, env) => {
    const a = env?.a ?? 1
    const sz = sneezeAt(t)
    if (sz > 0.5 && sz < 1.6) {
      const c = chickAt(2, t - (sz - 0.5) * 1.1)
      const bx = c.x + (c.flip ? -22 : 22)
      const by = c.y - 20
      const e = clamp((sz - 0.5) / 1.1)
      for (let i = 0; i < 6; i++) {
        const R = rng('green-sneeze', i)
        const a2 = -0.9 + R() * 1.4
        const d = 6 + e * (22 + R() * 26)
        const px = bx + Math.cos(a2) * d * (c.flip ? -1 : 1)
        const py = by + Math.sin(a2) * d + e * e * 14
        const fd = 1 - smooth(0.6, 1, e)
        k.dot(px, py, 2.6 + R() * 1.6, { tool: 'wax', color: R() < 0.5 ? C.butter : C.ivory, p: 1.15 * fd, seed: 200 + i, boil: 0 })
        k.dot(px, py, 1.3, { ink: 'white', p: fd, seed: 220 + i, boil: 0 })
      }
      const sg = c.flip ? -1 : 1
      if (e < 0.4) for (const [a3, l3] of [[-0.9, 9], [-0.4, 11], [0.1, 9]]) k.pen([[bx + sg * (4 + Math.cos(a3) * 4), by + Math.sin(a3) * 4], [bx + sg * (4 + Math.cos(a3) * l3), by + Math.sin(a3) * l3]], { ink: 'blue', w: 2, p: 0.6 * (1 - e / 0.4), hand: 0.1, seed: 230 + l3, boil: 0.2 })
    }
    CURLS.forEach(([x, y, h, dir, ph], i) => {
      const open = clamp(0.15 + 0.7 * smooth(0.35, 0.95, a) * (0.5 + 0.5 * Math.sin(t * 0.21 + ph)))
      const pts = curlPath(x, y, h, dir, open, -dir * 0.08)
      const w = clamp(h * 0.13, 4.5, 9)
      k.wax(pts, { color: FRESH, w, p: 1.0, hand: 0.3, seed: i * 20, boil: 0.15 })
      k.wax(pts.slice(0, -8).map((q) => [q[0] - w * 0.25, q[1]]), { color: C.butter, w: w * 0.3, p: 0.75, hand: 0.3, seed: i * 20 + 1, boil: 0.15 })
      const n = pts.length
      for (const side of [-1, 1]) {
        const zig = []
        for (let j = Math.floor(n * 0.3); j < n - 2; j++) {
          const q = pts[j]
          const tt = (j - n * 0.3) / (n * 0.7)
          const reach = h * 0.16 * Math.sin(Math.PI * Math.pow(tt, 0.7)) * smooth(0.25, 0.85, open) * (1 - 0.6 * smooth(0.6, 1, tt) * (1 - open))
          if (reach < 1.5) continue
          const an = q[2] + side * 1.25
          zig.push(j % 2 ? [q[0], q[1]] : [q[0] + Math.cos(an) * reach, q[1] + Math.sin(an) * reach])
        }
        if (zig.length > 3) k.wax(zig, { color: side > 0 ? C.leaf : FRESH, w: w * 0.6, p: 0.95, hand: 0.3, seed: i * 20 + 2 + side, boil: 0.15 })
      }
      k.pen(pts.map((q) => [q[0] + w * 0.35, q[1]]), { ink: 'light', w: 2.1, p: 0.5, hand: 0.3, seed: i * 20 + 5, boil: 0.2 })
    })
  })
}

export default {
  id: 'green',
  ma: 62,
  ratio: 8,
  center: CENTER,
  alt: 'The first clear morning, 62 million years ago. Under a blue sky ferns are uncurling everywhere. A ground bird leads her chicks across the clearing, small furry mammals are out in the sun, birds lift from the ferns, and the old T. rex skull is a mossy garden with a nest in its eye. On a great trunk a drop of amber glows.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    farLand(S.layer('far', { rho: 0.45 }))
    const md = S.puppet('meadow', { rho: 0.7 })
    md.rig.bone('still', { parent: null })
    let sk
    md.ink.bind(md.rig.rigid('still'), () => {
      young(md.ink)
      sk = meadow(md.ink)
    })
    const nestAt = [sk.orbit[0] + 2, sk.orbit[1] + 6]
    const nb = nestBird(md.ink, md.rig, { s: 1 })
    md.ink.bind(md.rig.rigid('still'), () => nestFront(md.ink, nestAt[0], nestAt[1] + 2, 20))
    const washAt = sk.P([0.6, -0.39])
    const wa = washer(md.ink, md.rig, { s: 0.9 })
    flock(S)
    trunkLayer(S)
    bark(S)
    S.portal()
    amberVeil(S, AT, DR)
    const rimRig = amberRim(S, AT, DR)
    const gr = S.puppet('ground', { rho: 1.15 })
    gr.rig.bone('still', { parent: null })
    gr.ink.bind(gr.rig.rigid('still'), () => ground(gr.ink))
    const ru = runner(gr.ink, gr.rig, { s: 1 })
    curls(S)
    const mo = S.puppet('mother', { rho: 1.15 })
    const mum = groundBird(mo.ink, mo.rig, { s: 1.15 })
    const ch = chicks(S, 'chicks', { rho: 1.15, s: 1.15 })
    const fly = dragonfly(S, 'dragonfly', { rho: 1.15, s: 1.35, center: [-200, 150], rx: 210, ry: 36, period: 13 })
    front(S)
    const logTop = spline(LOG.map((p, i) => [p[0], p[1] - 18 - i * 1.5]), false, 6)
    const logY = (x) => heightAt(logTop, x)
    S.tick((t, env) => {
      const notice = smooth(0.02, 0.1, env.f ?? 0) * (env.a ?? 1)
      const gl = ((t % 7.3) + 7.3) % 7.3
      const gs = Math.sin(Math.PI * clamp((gl - 5.6) / 1.2)) * (1 - smooth(0.04, 0.1, env.f ?? 0))
      rimRig.set('glint', gs > 0.05 ? { ty: 0, sx: gs, sy: gs } : { ty: 9999 })
      fly.fly(t)
      const hs = 14 * mum.s
      const m = mother(t, hs)
      const mp = onLoop(m.dist)
      const mx = mp.x
      const mEarly = mother(t - 0.08, hs)
      const mMoving = clamp((m.dist - mEarly.dist) / 3)
      let peck = 0
      let cock = 0
      if (m.pause) {
        const pu = m.pause.at
        peck = Math.pow(Math.max(0, Math.sin(Math.max(0, pu - 0.3) * 4.4)), 2) * (pu < m.pause.len - 0.8 ? 1 : 0)
        if (m.pause.len > 4 && pu > 2.6) {
          peck = 0
          cock = -0.25 * smooth(2.6, 3.0, pu) * (1 - smooth(4.4, 4.9, pu))
        }
      }
      mum.pose(t, { x: mx, y: mp.y, flip: mp.flip, dist: m.dist, moving: mMoving, peck: peck * (1 - notice), cock: lerp(cock, -0.2, notice), look: notice > 0.5 ? AT : [mx + (mp.flip ? -120 : 120), mp.y - 40] })
        ch.birds.forEach((b, i) => {
        const c = chickAt(i, t)
        const c0 = chickAt(i, t - 0.06)
        const mv = clamp((c.d - c0.d) / 2)
        const run = i === 2 ? c.lg.run : 0
        const cp = m.pause && i < 2 ? Math.pow(Math.max(0, Math.sin(t * 5 + i * 2)), 6) : 0
        const look = notice > 0.5 ? AT : i === 2 && c.lg.still > 0.3 ? fly.pos : [mx, mp.y - 50]
        const q = { x: c.x, y: c.y, flip: c.flip, dist: c.d, moving: mv, run, peck: cp, cock: i === 2 ? -0.3 * c.lg.still : 0, look }
        if (i === 2) {
          const sz = sneezeAt(t)
          if (sz > 0 && sz < 1) {
            if (sz < 0.45) {
              const e = smooth(0, 0.45, sz)
              q.cock = -0.5 * e
              q.squash = -0.6 * e
            } else if (sz < 0.6) {
              const e = (sz - 0.45) / 0.15
              q.cock = lerp(-0.5, 0.2, e)
              q.peck = e
              q.squash = lerp(-0.6, 1, e)
            } else {
              const e = smooth(0.6, 1, sz)
              q.peck = 1 - e
              q.squash = 1 - e
              q.cock = 0.2 * (1 - e)
            }
          }
        }
        b.set(t, q)
      })
      const rc = ((t % 12) + 12) % 12
      let rx
      let flipR = false
      let runK = 0
      let sit = 0
      let hop = 0
      const RA = -56
      const RB = 190
      if (rc < 2.2) {
        rx = lerp(RA, RB, smooth(0, 2.2, rc))
        runK = 1
      } else if (rc < 5.6) {
        rx = RB
        sit = smooth(2.4, 2.9, rc) * (1 - smooth(5.0, 5.4, rc))
      } else if (rc < 7.8) {
        rx = lerp(RB, RA, smooth(5.6, 7.8, rc))
        runK = 1
        flipR = true
      } else {
        rx = RA
        flipR = true
        sit = smooth(8.0, 8.5, rc) * (1 - smooth(11.4, 11.8, rc))
      }
      if ((rc > 5.4 && rc < 5.7) || (rc > 11.7 || rc < 0.05)) hop = 4 * Math.sin(Math.PI * clamp(((rc > 5 ? rc - 5.4 : (rc + 12 - 11.7) % 12)) / 0.3))
      const runDist = rc < 2.2 ? rx - RA : rc < 7.8 && rc >= 5.6 ? RB - rx : 0
      const slope = Math.atan2(logY(rx + 10) - logY(rx - 10), 20)
      ru.pose(t, { x: rx, y: logY(rx) + 2, flip: flipR, run: runK, dist: runDist, sit: Math.max(sit, notice * (1 - runK)), hop, slope: flipR ? -slope : slope, sniff: sit * (1 - notice), look: notice > 0.5 || !flipR ? AT : [-600, 120] })
      const wc = ((t + 3) % 10) / 10
      const wash = smooth(0.05, 0.12, wc) * (1 - smooth(0.55, 0.62, wc))
      wa.pose(t, { x: washAt[0], y: washAt[1] - 6, wash: wash * (1 - notice), cock: wash ? 0 : 0.15 * Math.sin(t * 0.8), look: notice > 0.5 ? AT : fly.pos })
      const nc = ((t + 1) % 11) / 11
      const turn = nc < 0.45 ? 1 : -1
      const chickUp = smooth(0.6, 0.66, nc) * (1 - smooth(0.78, 0.84, nc))
      nb.pose(t, { x: nestAt[0] - 2, y: nestAt[1] + 2, turn, cock: 0.12 * Math.sin(t * 0.9), k1: chickUp, k2: smooth(0.63, 0.69, nc) * (1 - smooth(0.8, 0.86, nc)), flick: Math.max(0, Math.sin(t * 2.2)) > 0.97 ? 1 : 0 })
    })
  }
}
