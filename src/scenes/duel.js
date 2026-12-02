import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, spline, arc, blob } from '../engine/geom.js'
import { lay, bands, ridge, heightAt, streak, grassLine, contour, pebbles, spiral, halo, cloud } from '../kit/paint.js'
import { magnolia, palm, tussock } from '../kit/kings-flora.js'
import { araucaria, conifer, bush, horsetail, cycad, fern } from '../kit/plants.js'
import { shade, stone, furrow, track, streamBed, bone, frond, flowers } from '../kit/duel-ground.js'
import { duelRex } from '../kit/duel-rex.js'
import { duelTrike } from '../kit/duel-trike.js'
import { dustVeil, dustRim } from '../kit/duel-dust.js'
import { fight, blendState } from '../kit/duel-fight.js'
import { duelFx } from '../kit/duel-fx.js'
import { calf } from '../kit/duel-calf.js'
import { dragonfly } from '../kit/bugs.js'
import { runners } from '../kit/duel-runners.js'
import { watchers } from '../kit/duel-watchers.js'
import { herd } from '../kit/kings-herd.js'

const CENTER = [0, 0]
const MOM = [462, -78]
const TUFTS = [
  [-470, 30, 22],
  [-560, 90, 26],
  [-330, -20, 14],
  [460, 20, 20],
  [540, 96, 28],
  [380, -24, 13],
  [-120, -36, 10],
  [150, -40, 11],
  [-420, 200, 30],
  [430, 240, 30],
  [-150, 430, 50],
  [196, 470, 58],
  [-262, 516, 64],
  [30, 524, 46],
  [-560, 420, 40],
  [580, 470, 44]
]
const HERD = [
  { x: 330, y: -186, s: 0.6, flip: true },
  { x: 404, y: -201, s: 0.68, flip: true },
  { x: 486, y: -208, s: 0.62 },
  { x: 560, y: -206, s: 0.7, flip: true },
  { x: 640, y: -196, s: 0.58, flip: true },
  { x: 720, y: -186, s: 0.6 }
]
const AT = [0, 6]
const DR = 116
const G = 124
const R0 = rng('duel-hole')
const hole = ellipse(AT[0], AT[1], DR, DR, 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.7) + 0.006 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})

function sky(S) {
  const k = S.layer('sky', { rho: 0.2 })
  bands(k, -900, 900, [
    { y0: -940, y1: -560, color: C.dusk, p: 0.7, w: 60, len: 520 },
    { y0: -640, y1: -330, color: C.sky, p: 1.12, w: 56, len: 500 },
    { y0: -350, y1: -250, color: C.sky, p: 1.0, w: 46, len: 480 },
    { y0: -262, y1: -210, color: C.mist, p: 1.05, w: 36, len: 440 },
    { y0: -214, y1: 300, color: C.ivory, p: 1.0, w: 40, len: 440 }
  ])
  bands(k, -900, 900, [
    { y0: -900, y1: -620, color: C.dusk, p: 0.3, w: 40, n: 3, len: 520 },
    { y0: -600, y1: -360, color: C.mist, p: 0.3, w: 30, n: 3, len: 420 },
    { y0: -250, y1: -216, color: C.ivory, p: 0.7, w: 18, n: 2, len: 300 },
    { y0: -214, y1: -170, color: C.butter, p: 0.45, w: 16, n: 2, len: 300 }
  ])
  const R = rng('duel-sky')
  for (const [x, y, sz] of [[-470, -330, 46], [370, -400, 54], [60, -560, 70], [-520, -640, 60], [520, -700, 66], [-160, -760, 74]]) {
    cloud(k, x, y, sz, { n: 5, color: C.ivory, p: 1.05, shade: C.mist, line: 'light' })
    cloud(k, x + sz * 0.3, y - sz * 0.3, sz * 0.55, { n: 3, color: '#FFFDF5', p: 0.9 })
  }
  for (const [x, y, len] of [[-300, -276, 240], [260, -290, 210], [-640, -250, 170], [600, -262, 190]]) streak(k, x, y, len, { color: '#FFFDF5', under: C.mist, n: 4, h: 8, p: 1.0 })
  cloud(k, -520, -282, 26, { n: 4, color: '#FFFDF5', p: 1.05, shade: C.mist, line: 'light' })
  cloud(k, 470, -292, 30, { n: 4, color: '#FFFDF5', p: 1.05, shade: C.mist, line: 'light' })
  const SUN = [-210, -470]
  halo(k, SUN[0], SUN[1], [{ r: 74, color: C.mist, w: 30, p: 0.8 }, { r: 50, color: C.ivory, w: 22, p: 0.8 }])
  k.wax(spiral(SUN[0], SUN[1], 32, 2.6, { inward: true, core: 0.08, start: R() * 6 }), { color: '#FFFDF5', w: 17, p: 1.2, hand: 1.2 })
  k.wax(spiral(SUN[0], SUN[1], 22, 1.4, { inward: true, core: 0.1, start: R() * 6 }), { color: C.butter, w: 9, p: 0.55, hand: 1.2 })
  k.ellipse(SUN[0], SUN[1], 35, 35, { tool: 'wax', color: C.butter, w: 5, p: 0.85, n: 24 })
  return k
}

function hills(k, R) {
  const far = [
    [-920, -184],
    [-780, -204],
    [-660, -194],
    [-540, -216],
    [-420, -198],
    [-300, -208],
    [-180, -192],
    [-40, -202],
    [100, -214],
    [240, -198],
    [380, -208],
    [520, -222],
    [660, -206],
    [800, -214],
    [920, -196]
  ]
  ridge(k, far, -120, { colors: [C.mist, C.sky, C.ivory], w: 22, p: 1.0, ps: [1.08, 0.5, 0.4], angle: 4, turn: 10, line: false })
  const top = spline(far, false, 8)
  for (let i = 1; i < far.length - 1; i++) {
    const [x, y] = far[i]
    if (y > far[i - 1][1] || y > far[i + 1][1]) continue
    const rx = Math.min(far[i + 1][0] - x, x - far[i - 1][0])
    const slope = top.filter((q) => q[0] > x + 6 && q[0] < x + rx * 0.85)
    if (slope.length > 2) {
      k.wax(slope.map((q) => [q[0] - 4, q[1] + 10]), { color: C.sky, w: 14, p: 0.75, hand: 0.6 })
    }
    k.wax(top.filter((q) => q[0] > x - rx * 0.8 && q[0] < x + 4).map((q) => [q[0], q[1] + 4]), { color: '#FFFDF5', w: 6, p: 0.9, hand: 0.6 })
  }
  contour(k, far, { ink: 'light', p: 0.34, w: 2.1, run: 8, gap: 10 })
}

function treeLine(k, R) {
  const groves = [[-860, 5], [-700, 3], [-560, 4], [-380, 6], [-200, 3], [-60, 4], [130, 3], [290, 5], [600, 3], [780, 5]]
  const trees = []
  for (const [gx, n] of groves) for (let i = 0; i < n; i++) trees.push([gx + (i - n / 2) * 20 + (R() - 0.5) * 14, -152 + (R() - 0.5) * 5, 16 + R() * 22, R()])
  trees.sort((p, q) => p[1] - q[1])
  for (const [x, y, h, kind] of trees) {
    if (kind < 0.3) araucaria(k, x, y, h * 1.5, { colors: [C.teal, C.pine, C.dusk], amp: 1 })
    else if (kind < 0.5) conifer(k, x, y, h * 1.3, { needles: false, line: false, colors: [C.teal, C.pine], amp: 1 })
    else {
      k.wax([[x, y], [x + (R() - 0.5) * 3, y - h * 0.6]], { color: C.umber, w: 3, p: 0.9, hand: 0.3 })
      const b = dense(blob(x, y - h * 0.75, 8 + h * 0.3, 6 + h * 0.18, R, { n: 7, wob: 0.18 }), true, 4)
      k.scribble(b, { color: R.pick([C.teal, C.deep, C.lagoon]), w: 7, p: 1.0, angle: 10, register: 0.2 })
      k.wax(arc(x - 3, y - h * 0.82, 7 + h * 0.2, Math.PI * 1.05, Math.PI * 1.5, 4, 5 + h * 0.1), { color: C.butter, w: 3, p: 0.85, hand: 0.4 })
    }
  }
  k.wax(spline([[-900, -150], [-300, -148], [300, -152], [900, -149]], false, 20), { color: C.deep, w: 6, p: 0.6, hand: 0.8 })
}

function land(S) {
  const k = S.layer('land', { rho: 0.5 })
  const R = rng('duel-land')
  hills(k, R)
  const plain = [
    [-900, -152],
    [-600, -156],
    [-300, -154],
    [0, -158],
    [300, -155],
    [600, -157],
    [900, -154]
  ]
  ridge(k, plain, 600, { colors: [C.moss, C.butter, C.leaf], w: 32, p: 1.0, ps: [1.05, 0.6, 0.35], angle: 1, turn: 4, line: false })
  bands(k, -900, 900, [
    { y0: -150, y1: -136, color: C.deep, p: 0.55, w: 8, n: 2, len: 220 },
    { y0: -134, y1: -104, color: C.marigold, p: 0.4, w: 10, n: 2, len: 260 },
    { y0: -100, y1: -60, color: C.moss, p: 0.6, w: 14, n: 3, len: 280 },
    { y0: -60, y1: 300, color: C.sand, p: 0.6, w: 20, n: 6, len: 300 }
  ])
  treeLine(k, R)
  const rise = [
    [100, -154],
    [230, -170],
    [350, -196],
    [460, -212],
    [580, -208],
    [720, -188],
    [900, -174]
  ]
  const rr = ridge(k, rise, -90, { colors: [C.moss, C.leaf, C.butter], w: 24, p: 1.0, ps: [1.08, 0.55, 0.45], angle: -4, turn: 9, line: false })
  k.wax(rr.top.filter((q, i) => i % 2 === 0 && q[0] > 200).map((q) => [q[0], q[1] + 4]), { color: C.butter, w: 6, p: 0.9, hand: 0.6 })
  k.scribble([[470, -206], [580, -204], [720, -186], [900, -172], [900, -120], [470, -150]], { color: C.deep, w: 14, p: 0.45, angle: 30, register: 0.4 })
  k.hatch([[470, -206], [580, -204], [720, -186], [900, -172], [900, -130], [470, -156]], { angle: 62, gap: 6, p: 0.36, ink: 'blue', len: 16, w: 2.1, coverage: 0.7 })
  contour(k, rise, { ink: 'blue', p: 0.45, w: 2.3, run: 9 })
  for (const a of HERD) {
    const fy = a.y + 1
    k.scribble(dense(ellipse(a.x - 6 * a.s, fy, 34 * a.s, 3.4, 10), true, 4), { color: C.pine, w: 5, p: 0.7, angle: 0, register: 0.1 })
  }
  for (let i = 0; i < 70; i++) {
    const x = -880 + R() * 1760
    const y = -146 + R() * 100
    k.wax([[x - 10 - R() * 20, y], [x, y + (R() - 0.5) * 3], [x + 10 + R() * 20, y]], { color: R.pick([C.deep, C.moss, C.marigold, C.butter, C.leaf]), w: 3 + R() * 4, p: 0.5 + 0.3 * R(), hand: 0.5 })
  }
  for (const [x, y, h, lean] of [[-470, -126, 130, 0.08], [-424, -120, 96, -0.1], [-560, -130, 110, 0.05], [-640, -136, 84, 0.1], [640, -150, 80, -0.06]]) palm(k, x, y, h, { lean })
  for (const [x, y, r] of [[330, -110, 30], [-300, -116, 28], [-180, -132, 20], [230, -130, 20], [560, -128, 24], [-740, -120, 30]]) {
    k.scribble(dense(ellipse(x, y + 1, r * 0.9, 3.4, 10), true, 4), { color: C.pine, w: 5, p: 0.8, angle: 0, register: 0.1 })
    magnolia(k, x, y, r, { line: 'blue' })
  }
  for (let i = 0; i < 16; i++) {
    const x = -880 + R() * 1760
    if (Math.abs(x) < 260) continue
    const y = -120 + R() * 70
    k.scribble(dense(ellipse(x + 2, y + 1, 10, 2.4, 8), true, 3), { color: C.pine, w: 4, p: 0.7, angle: 0, register: 0.1 })
    bush(k, x, y, 8 + R() * 8, { colors: [C.deep, C.moss, C.teal], n: 3, p: 0.95 })
  }
  return k
}

function arena(S) {
  const k = S.layer('arena', { rho: 1 })
  const R = rng('duel-arena')
  const top = [
    [-900, -36],
    [-640, -48],
    [-400, -42],
    [-200, -54],
    [0, -50],
    [200, -56],
    [420, -44],
    [660, -50],
    [900, -40]
  ]
  const r = ridge(k, top, 800, { colors: [C.sand, C.butter, C.peach], w: 40, p: 1.0, ps: [1.12, 0.6, 0.4], angle: 2, turn: 5, line: false })
  bands(k, -900, 900, [
    { y0: -40, y1: 40, color: C.butter, p: 0.55, w: 22, n: 4, len: 260 },
    { y0: 20, y1: 110, color: C.marigold, p: 0.3, w: 22, n: 3, len: 280 },
    { y0: 140, y1: 230, color: C.peach, p: 0.5, w: 26, n: 4, len: 300 },
    { y0: 190, y1: 320, color: C.clay, p: 0.7, w: 30, n: 5, len: 320 },
    { y0: 300, y1: 800, color: C.clay, p: 0.8, w: 36, n: 12, len: 340 },
    { y0: 320, y1: 800, color: C.umber, p: 0.7, w: 34, n: 10, len: 260 },
    { y0: 250, y1: 800, color: C.sand, p: 0.45, w: 26, n: 10, len: 220 }
  ])
  lay(k, [[-900, 230], [900, 200], [900, 800], [-900, 800]], [C.umber, C.marigold, C.clay], { w: 34, p: 0.4, ps: [0.34, 0.3, 0.36], angle: -22, turn: 50, register: 0.6, cover: [0.8, 0.7, 0.8] })
  for (let i = 0; i < 40; i++) {
    const x = -880 + R() * 1760
    const y = 170 + R() * 620
    const rr = 40 + R() * 70 + Math.max(0, y) * 0.1
    const col = R.pick([C.umber, C.clay, C.marigold, C.sand, C.peach])
    k.scribble(dense(blob(x, y, rr, rr * 0.28, R, { n: 9, wob: 0.3 }), true, 8), { color: col, w: 10 + R() * 8, p: 0.3 + 0.3 * R(), angle: -14 + 28 * R(), register: 0.5, coverage: 0.8 })
  }
  for (let i = 0; i < 70; i++) {
    const x = -880 + R() * 1760
    const y = heightAt(r.top, x) + 10 + R() * 760
    const len = 10 + R() * 26 + Math.max(0, y) * 0.04
    k.wax([[x - len, y], [x, y + (R() - 0.5) * 4], [x + len, y]], { color: R.pick([C.ivory, C.butter, C.marigold, C.peach, C.moss]), w: 4 + R() * 6, p: 0.35 + 0.35 * R(), hand: 0.6 })
  }
  grassLine(k, top, { h: 12, density: 0.75, colors: [C.moss, C.marigold, C.butter, C.leaf, C.deep], pen: 'blue', w: 3.6 })
  for (let i = 0; i < 30; i++) {
    const x = -460 + R() * 920
    const y = G - 12 + R() * 44 * (1 - Math.abs(x) / 700)
    k.wax([[x - 14 - R() * 30, y], [x, y + (R() - 0.5) * 3], [x + 14 + R() * 30, y]], { color: R.pick([C.clay, C.peach, C.sand]), w: 8 + R() * 8, p: 0.35 + 0.25 * R(), hand: 0.6 })
  }
  for (const [x, y, len, dir] of [[-300, 148, 42, -1], [-244, 160, 34, -1], [-200, 144, 26, -1], [196, 148, 42, 1], [252, 162, 36, 1], [154, 156, 26, 1]]) furrow(k, x, y, len, dir, R)
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (0.35 + 1.0 * (i / 5))
    const x = -380 + Math.cos(a) * 96
    const y = 136 + Math.sin(a) * 30
    track(k, x + (i % 2 ? 8 : -8), y, 1.0 + (y - 100) * 0.003, a + Math.PI * 0.5 + 0.9, 'rex')
  }
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (-0.35 + 1.0 * (i / 5))
    const x = 376 + Math.cos(a) * 96
    const y = 136 + Math.sin(a) * 30
    track(k, x, y + (i % 2 ? 5 : -5), 0.56 + (y - 100) * 0.0025, 0, 'tri')
  }
  const bed = streamBed(k, [[-920, 300], [-660, 262], [-430, 240], [-200, 254], [20, 238], [240, 214], [460, 226], [680, 204], [920, 212]], R)
  for (const [x, y, sc, rot] of [[-330, 290, 1.25, 0.62], [-286, 252, 1.2, 0.42], [-250, 220, 1.12, 0.6], [-212, 192, 1.05, 0.44]]) track(k, x, y, sc, rot, 'rex')
  for (const [x, y, sc] of [[300, 250, 0.9], [340, 226, 0.86], [270, 206, 0.82], [306, 184, 0.78]]) track(k, x, y, sc, 0, 'tri')
  for (const [x, y, rr] of [[-500, 196, 13], [-140, 206, 8], [96, 296, 11], [430, 296, 15], [520, 176, 9], [-70, 306, 7], [-440, 330, 18], [250, 336, 11], [-232, 390, 20], [124, 430, 16], [-60, 500, 22], [290, 470, 13], [-380, 470, 15], [180, 252, 6], [-30, 262, 5], [60, 232, 6], [-560, 260, 9], [600, 280, 12]]) stone(k, x, y, rr, R)
  for (let i = 0; i < 12; i++) {
    const x = -520 + R() * 1040
    const y = 166 + R() * 30
    if (Math.abs(x) < 140) continue
    stone(k, x, y, 3 + R() * 3, R)
  }
  bone(k, -112, 284, 1.05, 0.12, 'femur')
  bone(k, -64, 284, 0.95, 0.3, 'vert')
  bone(k, -44, 290, 0.85, -0.2, 'vert')
  bone(k, 40, 470, 1.4, 0.1, 'rib')
  bone(k, 70, 476, 1.3, 0.16, 'rib')
  bone(k, 96, 480, 1.2, 0.2, 'rib')
  for (const [cx, cy, rx, ry] of [[90, 384, 120, 30], [-330, 452, 104, 28]]) {
    k.scribble(dense(blob(cx, cy, rx, ry, R, { n: 9, wob: 0.22 }), true, 8), { color: C.sand, w: 14, p: 0.6, angle: 4, register: 0.3 })
    const pts = []
    for (let i = 0; i < 60 && pts.length < 34; i++) {
      const a = R() * TAU
      const d = Math.sqrt(R()) * 0.9
      pts.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d])
    }
    const seen = new Set()
    for (let i = 0; i < pts.length; i++) {
      const near = pts.map((q, j) => [Math.hypot((q[0] - pts[i][0]) * 0.5, q[1] - pts[i][1]), j]).sort((p, q) => p[0] - q[0]).slice(1, 3)
      for (const [, j] of near) {
        const key = i < j ? i + ',' + j : j + ',' + i
        if (seen.has(key)) continue
        seen.add(key)
        const p0 = pts[i]
        const p1 = pts[j]
        const m = [(p0[0] + p1[0]) / 2 + (R() - 0.5) * 8, (p0[1] + p1[1]) / 2 + (R() - 0.5) * 3]
        const e = 1 - Math.max(((m[0] - cx) / rx) ** 2 + ((m[1] - cy) / ry) ** 2, 0)
        k.pen([p0, m, p1], { ink: 'sepia', w: 2.1, p: 0.3 + 0.35 * e, hand: 0.6 })
      }
    }
  }
  frond(k, 440, 270, 1.0, -0.12, R)
  frond(k, -200, 470, 1.25, 0.2, R)
  for (const [x, y, h] of TUFTS) {
    shade(k, x + h * 0.15, y, h * 0.75, h * 0.1 + 1.4, { pen: h > 20 })
    tussock(k, x, y, h, { colors: [C.moss, C.leaf, C.marigold, C.deep, C.pine], n: Math.round(6 + h * 0.15), amp: 2.4, pen: 'blue', seed: C.butter })
    if (h > 20) flowers(k, x + h * 0.4, y - 2, 3, R)
  }
  for (const [x, y, h] of [[-610, 258, 70], [-560, 248, 50], [624, 234, 64], [666, 244, 46], [-150, 232, 34], [520, 214, 40]]) {
    shade(k, x, y, h * 0.3, 2.4, { pen: false })
    horsetail(k, x, y, h, { amp: 2 })
  }
  cycad(k, -470, 268, 0.42)
  shade(k, -470, 268, 26, 4)
  cycad(k, 560, 330, 0.5)
  shade(k, 560, 330, 30, 4.4)
  return { k, r, bed }
}

function front(S) {
  const a = S.layer('front', { rho: 1.3 })
  const dark = [C.pine, C.deep, C.moss, C.teal]
  for (const side of [-1, 1]) {
    shade(a, side * 540, 302, 60, 6)
    tussock(a, side * 540, 300, 130, { colors: dark, n: 14, pen: 'blue', seed: C.marigold })
    tussock(a, side * 450, 372, 104, { colors: dark, n: 11, seed: C.sand })
    tussock(a, side * 330, 560, 150, { colors: dark, n: 13, pen: 'blue' })
    tussock(a, side * 640, 450, 190, { colors: dark, n: 15 })
    tussock(a, side * 210, 730, 170, { colors: dark, n: 13 })
    fern(a, side * 620, 330, 0.9, { amp: 5, colors: [C.pine, C.deep], lean: -side * 0.3 })
  }
  fern(a, -40, 760, 1.6, { amp: 6, colors: [C.pine, C.deep] })
}

export default {
  id: 'duel',
  ma: 68,
  ratio: 6,
  center: CENTER,
  alt: 'High noon, 68 million years ago. On a dusty plain a Tyrannosaurus and a bull Triceratops fight for the ground: they circle, lock head to head in a great round cloud of dust, break apart, and the Tyrannosaurus roars while the Triceratops paws the earth. Nobody is hurt.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    land(S)
    const crowd = herd(S, 'herd', HERD, { rho: 0.5, colors: { base: C.slate, light: C.mist, dark: C.navy, belly: C.ivory, rim: C.butter } })
    const watch = watchers(S, { into: crowd, tree: [330, -104, 30] })
    let baby = null
    const mom = duelTrike(S, 'mother', { s: 0.68, rho: 0.62, x: MOM[0], y: MOM[1], flip: true, colors: { back: C.clay, stripe: C.bark, frill: C.clay, spot: C.marigold }, before: (ink, rig) => (baby = calf(ink, rig, { at: [MOM[0] - 36, MOM[1] + 2], s: 0.38, flip: true, parent: null })) })
    arena(S)
    S.portal()
    const veil = S.puppet('dust', { rho: 1, veil: true })
    veil.rig.bone('swell', { at: [AT[0], AT[1] + DR * 0.9] })
    veil.ink.bind(veil.rig.rigid('swell'), () => dustVeil(veil.ink, AT, DR))
    const rim = S.puppet('rim', { rho: 1 })
    rim.rig.bone('swell', { at: [AT[0], AT[1] + DR * 0.9] })
    rim.ink.bind(rim.rig.rigid('swell'), () => dustRim(rim.ink, AT, DR))
    const rex = duelRex(S, 'rex', { s: 1.4, rho: 1, x: -300, y: G })
    const tri = duelTrike(S, 'trike', { s: 1.45, rho: 1, x: 300, y: G, flip: true })
    const F = fight(G)
    const rexRest = (tag, x, y, dx) => rex.rest(tag, x, y, F.depthK(y), dx)
    const triRest = (tag, x, y, dx) => tri.rest(tag, x, y, F.depthK(y), dx)
    const bellow = { rex: 0, rexU: 0, tri: 0, triU: 0, z: 0 }
    S.live('fx', { rho: 1 }, (k, t, env) => {
      const now = F.at(t, rexRest, triRest)
      duelFx(k, t, { now, past: (dt) => F.at(t - dt, rexRest, triRest), rex, tri, z: bellow.z, G, AT, bellow })
    })
    const bug = dragonfly(S, 'dragonfly', { rho: 1, s: 0.8 })
    const run = runners(S, {
      rho: 1.15,
      turtle: [168, 266],
      list: [
        { s: 1.15, from: -780, to: 800, t0: 4.45, dur: 2.3, y: 226, stride: 118, ph: 0, colors: { back: C.slate, stripe: C.navy, base: C.stone, far: C.navy } },
        { s: 1.05, from: -820, to: 780, t0: 4.8, dur: 2.5, y: 300, stride: 118, ph: 0.45, colors: { back: C.dusk, stripe: C.navy, base: C.stone, far: C.navy } }
      ]
    })
    const hush = (n) => {
      const v = Math.sin(n * 91.7) * 43758.5453
      return v - Math.floor(v)
    }
    const near = (p, c, d) => !!p && Math.hypot(p.x - c[0], p.y - c[1]) < d
    S.tick((t, env) => {
      const now = F.at(t, rexRest, triRest)
      const z = smooth(0.01, 0.12, env.f)
      bellow.z = z
      const so = z > 0 ? F.stand(rexRest, triRest) : null
      const r = so ? blendState(now.rex, so.rex, z, F.mixP) : now.rex
      const c = so ? blendState(now.tri, so.tri, z, F.mixP) : now.tri
      const poke = env.poke
      const rp = poke && poke.age < 1.8 && (near(poke, rex.state.eye, 130) || near(poke, [r.x, r.y - 90], 120))
      const tp = poke && poke.age < 1.8 && (near(poke, tri.state.eye, 120) || near(poke, [c.x, c.y - 80], 120))
      bellow.rex = rp ? Math.sin(Math.PI * clamp(poke.age / 1.8)) : 0
      bellow.rexU = rp ? poke.age / 1.8 : 0
      bellow.tri = tp && !rp ? Math.sin(Math.PI * clamp(poke.age / 1.8)) : 0
      bellow.triU = tp ? poke.age / 1.8 : 0
      const rq = { ...r.pose }
      if (bellow.rex > 0) {
        rq.neck -= 0.32 * bellow.rex
        rq.head -= 0.22 * bellow.rex
        rq.jaw = Math.max(rq.jaw, bellow.rex)
        rq.arms = Math.max(rq.arms, bellow.rex)
      }
      const cq = { ...c.pose }
      if (bellow.tri > 0) {
        cq.neck -= 0.36 * bellow.tri
        cq.head -= 0.2 * bellow.tri
        cq.jaw = Math.max(cq.jaw, bellow.tri * 1.2)
      }
      rex.pose(t, { x: r.x, y: r.y, k: r.k, ...rq, feetW: r.feet, look: tri.state.eye })
      tri.pose(t, { x: c.x, y: c.y, k: c.k, ...cq, feetW: c.feet, look: rex.state.eye })
      const tt = ((t % 16) + 16) % 16
      const sw = 1 + (0.1 * smooth(5.4, 5.9, tt) * (1 - smooth(8.4, 10.5, tt)) + 0.012 * Math.sin(t * 0.9)) * (1 - z)
      veil.rig.set('swell', { sx: sw, sy: sw })
      rim.rig.set('swell', { sx: sw, sy: sw })
      const startle = smooth(5.4, 5.8, tt) * (1 - smooth(9.5, 12, tt))
      const peek = smooth(0, 1, (Math.sin(t * 0.5) + 0.3) * 1.5) * (1 - 0.7 * startle)
      run.pose(t, { hide: smooth(5.2, 5.5, tt) * (1 - smooth(11.6, 13.2, tt)) })
      baby.pose(t, { peek: -6 + 14 * peek, tilt: -0.08 * peek + 0.04 * Math.sin(t * 1.3), blink: startle > 0.5 && tt < 5.9 ? 1 : 0 })
      mom.pose(t, { x: MOM[0], y: MOM[1], k: 1, neck: -0.3 - 0.12 * startle, head: -0.12 - 0.06 * startle, jaw: 0.02, breath: 0.3 + 0.4 * startle, wag: 0.3, look: [(r.x + c.x) / 2, G - 80], brow: 0.2 })
      watch.pose(t)
      crowd.pose(t, (a) => 0.3 + 0.12 * Math.sin(t * 0.4 + a.i) + 0.4 * startle)
      const nose = tri.state.nose
      const perch = [nose[0] + 3, nose[1] - 3]
      const loop = (u) => {
        const a = u * Math.PI * 2
        return [330 + Math.sin(a) * 96 + Math.sin(a * 2.3) * 14, -206 + Math.sin(a * 2) * 30 + Math.cos(a * 3.1) * 8]
      }
      let p = perch
      let flying = false
      let rot = -0.15
      if (z < 0.5 && tt > 3.0 && tt < 12.8) {
        flying = true
        const L = loop((tt - 3.0) / 4.1)
        if (tt < 3.9) {
          const u = smooth(3.0, 3.9, tt)
          p = [lerp(perch[0], L[0], u), lerp(perch[1], L[1], u) - 60 * Math.sin(Math.PI * u)]
        } else if (tt > 11.9) {
          const u = smooth(11.9, 12.8, tt)
          p = [lerp(L[0], perch[0], u), lerp(L[1], perch[1], u) - 40 * Math.sin(Math.PI * u)]
        } else p = L
        rot = 0.1 * Math.sin(tt * 3)
      }
      const L2 = loop((tt - 3.0 + 0.05) / 4.1)
      const flip = flying ? L2[0] < p[0] : true
      bug.rig.place({ x: p[0], y: p[1], flip, rot: flip ? -rot : rot })
      const beat = Math.floor(t * 12) % 2
      const rest = Math.max(0, Math.sin(t * 0.9) - 0.9) * 6
      bug.rig.set('wingA', flying ? { sy: beat ? 1 : 0.35, rot: beat ? 0.1 : -0.1 } : { sy: 1 - rest * 0.3, rot: 0.06 })
      bug.rig.set('wingB', flying ? { sy: beat ? 0.4 : 1, rot: beat ? -0.1 : 0.12 } : { sy: 1 - rest * 0.3, rot: -0.06 })
    })
    front(S)
  }
}
