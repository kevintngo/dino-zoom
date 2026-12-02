import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, spline, arc, blob } from '../engine/geom.js'
import { lay, glow, bands, ridge, heightAt, spiral, contour, streak } from '../kit/paint.js'
import { cometTail, cometHead, coma } from '../kit/star-comet.js'
import { starCalf } from '../kit/star-calf.js'
import { trex } from '../kit/trex.js'
import { triceratops } from '../kit/triceratops.js'
import { ducks } from '../kit/star-ducks.js'
import { dusk, rexGlow } from '../kit/star-dusk.js'
import { turtle, turtleTracks } from '../kit/star-turtle.js'
import { pterosaur } from '../kit/kings-pterosaur.js'
import { tussock } from '../kit/kings-flora.js'
import { dragonfly } from '../kit/bugs.js'

const CENTER = [0, 10]
const AT = [-90, -80]
const HR = 116
const HORIZON = 70
const AXIS = -0.3
const NIGHT = '#17203A'
const SHADE = '#121A2E'
const INK = '#0E1428'
const REX = [200, 40]
const MOM = [-214, 182]
const CALF = [-150, 214]
const R0 = rng('star-hole')
const hole = ellipse(AT[0], AT[1], HR, HR, 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.7) + 0.006 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})

const HEAD = [
  [124, 100],
  [132, 84],
  [146, 64],
  [168, 48],
  [200, 40],
  [250, 36],
  [310, 38],
  [380, 46],
  [470, 60],
  [600, 80],
  [760, 98],
  [900, 108]
]

const SHORE = [
  [-900, 168],
  [-600, 160],
  [-300, 154],
  [-60, 150],
  [60, 140],
  [126, 118],
  [200, 124],
  [900, 140]
]

const BEACH = [
  [-900, 250],
  [-500, 244],
  [-200, 240],
  [0, 238],
  [200, 234],
  [420, 230],
  [900, 236]
]

const DUNE = [
  [-900, 146],
  [-760, 136],
  [-620, 140],
  [-500, 150],
  [-400, 162],
  [-310, 170],
  [-240, 176],
  [-180, 184],
  [-120, 200],
  [-60, 216],
  [0, 224],
  [100, 228],
  [260, 224],
  [420, 218],
  [600, 222],
  [900, 216]
]

function rimLine(k, pts, o = {}) {
  const R = rng('star-rim', pts[0][0], pts[0][1], pts.length)
  let i = 0
  while (i < pts.length - 2) {
    const run = 4 + Math.floor(R() * 6)
    const seg = pts.slice(i, i + run + 1)
    const g = o.glow ? o.glow(seg[Math.floor(seg.length / 2)]) : 1
    if (g > 0.04 && R() > (o.gaps ?? 0.1)) {
      const c = R() < (o.hot ?? 0.3) ? C.scarlet : R() < 0.6 ? C.tangerine : C.marigold
      k.wax(seg.map((p) => [p[0] + (o.dx ?? 0), p[1] + (o.dy ?? 2.5)]), { color: c, w: (o.w ?? 3.4) * (0.75 + 0.5 * R()), p: (o.p ?? 0.9) * g * (0.7 + 0.35 * R()), hand: 0.6 })
    }
    i += run - 1
  }
}

function fill(k, top, bot, o = {}) {
  const R = rng('star-fill', top[0][0], top[0][1], bot[0][1], o.seed ?? 0)
  const x0 = Math.max(top[0][0], bot[0][0])
  const x1 = Math.min(top[top.length - 1][0], bot[bot.length - 1][0])
  const w = o.w ?? 14
  let thick = 0
  for (let x = x0; x <= x1; x += 40) thick = Math.max(thick, heightAt(bot, x) - heightAt(top, x))
  const rows = Math.max(2, Math.ceil(thick / (w * (o.pitch ?? 0.6))))
  const colors = o.colors ?? [C.navy]
  for (let i = 0; i < rows; i++) {
    const t = clamp((i + 0.2 + 0.6 * R()) / rows)
    let x = x0 - R() * 40
    while (x < x1) {
      const len = (o.len ?? 220) * (0.6 + 0.8 * R())
      const e = Math.min(x1 + 30, x + len)
      const pts = []
      const dy = (R() - 0.5) * w * 0.3
      for (let q = 0; q <= 4; q++) {
        const xx = lerp(x, e, q / 4)
        pts.push([xx, lerp(heightAt(top, xx), heightAt(bot, xx), t) + dy])
      }
      const c = typeof o.color === 'function' ? o.color(t, (x + e) / 2, R) : R.pick(colors)
      if (c) k.wax(pts, { color: c, w: w * (0.85 + 0.3 * R()), p: clamp((o.p ?? 0.9) * (0.85 + 0.25 * R()), 0.1, 1.2), hand: 0.6, boil: 0.1 })
      x = e - len * (o.lap ?? 0.12) * R()
    }
  }
}

function sky(S) {
  const k = S.layer('sky', { rho: 1 })
  const R = rng('star-sky')
  k.scribble([[-920, -980], [920, -980], [920, -260], [-920, -260]], { color: NIGHT, w: 70, p: 1.0, angle: 4, rows: 24, register: 0 })
  k.scribble([[-920, -320], [920, -320], [920, 900], [-920, 900]], { color: C.navy, w: 60, p: 0.9, angle: 3, rows: 24, register: 0 })
  bands(k, -920, 920, [
    { y0: -980, y1: -500, color: C.navy, p: 0.7, w: 70, len: 640, sag: 8 },
    { y0: -520, y1: -160, color: C.navy, p: 0.95, w: 64, len: 600, sag: 8 },
    { y0: -180, y1: 50, color: C.navy, p: 1.05, w: 52, len: 560, sag: 8 },
    { y0: 10, y1: HORIZON - 4, color: C.teal, p: 0.35, w: 22, len: 420 },
    { y0: 44, y1: HORIZON - 2, color: C.teal, p: 0.7, w: 14, len: 400 },
    { y0: 56, y1: HORIZON, color: C.lagoon, p: 0.5, w: 9, n: 2, len: 340 }
  ])
  bands(k, -920, 920, [

    { y0: 46, y1: HORIZON - 3, color: C.mist, p: 0.28, w: 7, n: 2, len: 260 }
  ])
  for (const [x, y, len, h] of [[-420, -150, 300, 6], [-640, -60, 360, 7], [-300, -20, 220, 5], [-760, -230, 260, 6], [420, 10, 260, 6]]) {
    streak(k, x, y, len, { color: C.dusk, n: 4, h, p: 0.3 })
  }
  bands(k, -920, 920, [
    { y0: HORIZON, y1: 120, color: C.navy, p: 1.05, w: 14, len: 360 },
    { y0: 110, y1: 260, color: C.navy, p: 1.0, w: 22, len: 400 },
    { y0: 240, y1: 900, color: C.navy, p: 0.9, w: 40, len: 480 }
  ])
  bands(k, -920, 920, [
    { y0: HORIZON + 2, y1: 110, color: C.teal, p: 0.5, w: 6, n: 5, len: 150, sag: 3 },
    { y0: 100, y1: 170, color: C.dusk, p: 0.35, w: 7, n: 5, len: 180, sag: 4 }
  ])
  for (let i = 0; i < 1300; i++) {
    const x = R.range(-880, 880)
    const y = R.range(-960, 20)
    const d = Math.hypot(x - AT[0], y - AT[1])
    if (d < 230) continue
    const a = Math.atan2(y - AT[1], x - AT[0])
    if (a - AXIS > -0.75 && a - AXIS < 0.4 && d < 1300) continue
    const low = smooth(-200, 20, y)
    if (R() < low * 0.6) continue
    const r = (1.4 + 2.4 * R() * R()) * (1 - 0.4 * low)
    if (R() < 0.92 || low > 0.2) k.dot(x, y, r, { tool: 'wax', color: R.pick([C.ivory, C.ivory, C.butter, C.mist]), p: 1.1 - 0.4 * low, boil: 0.9 })
    else k.dot(x, y, r + 0.4, { ink: 'white', p: 0.9, boil: 0.9 })
  }
  glow(
    k,
    AT[0],
    AT[1],
    [
      { r: 122, color: C.scarlet, p: 0.6 },
      { r: 150, color: C.scarlet, p: 0.35 },
      { r: 180, color: C.navy, p: 0.25 }
    ],
    { r0: 118, r1: 180, w: 14, mix: 20, len: 90 }
  )
  cometTail(k, AT, AXIS, { bend: 0.22, reach: 1250 })
  coma(k, AT, HR, AXIS, { n: 80, w: 10, p: 0.85 })
  for (let i = 0; i < 26; i++) {
    const t = i / 25
    const y = HORIZON + 3 + Math.pow(t, 1.5) * 90
    const half = 6 + t * 46 + R() * 10
    const x0 = AT[0] + (R() - 0.5) * (20 + t * 60)
    const c = R.pick([C.butter, C.marigold, C.scarlet, C.tangerine, C.tangerine, C.scarlet])
    k.wax([[x0 - half * (0.3 + 0.7 * R()), y], [x0 + (R() - 0.5) * 8, y + (R() - 0.5) * 1.5], [x0 + half * (0.3 + 0.7 * R()), y]], { color: c, w: 2.8 + t * 3, p: 0.75 + 0.3 * R(), hand: 0.6 })
  }
  k.wax([[-920, HORIZON], [0, HORIZON - 1], [920, HORIZON]], { color: C.lagoon, w: 3, p: 0.55, hand: 0.3 })
  return k
}

function shade(k, rig, name, foot, w, len, o = {}) {
  rig.bone(name, { at: foot, parent: null })
  const R = rng('star-shade', name)
  k.bind(rig.rigid(name), () => {
    const [x, y] = foot
    const rows = Math.max(3, Math.round(len / 4.2))
    for (let i = 0; i < rows; i++) {
      const t = (i + 0.3 + 0.4 * R()) / rows
      const half = w * (0.5 + 0.35 * t) * (1 - 0.55 * Math.pow(t, 3))
      const yy = y + t * len
      const cx = x + (R() - 0.5) * w * 0.08
      const a = cx - half * (0.85 + 0.25 * R())
      const b = cx + half * (0.85 + 0.25 * R())
      k.wax([[a, yy + (R() - 0.5) * 1.5], [(a + b) / 2, yy + (R() - 0.5) * 1.2], [b, yy + (R() - 0.5) * 1.5]], { color: INK, w: Math.max(3.4, len / rows * 1.9), p: (1.05 - 0.45 * t) * (0.85 + 0.2 * R()), hand: 0.5 })
    }
    const hatch = dense([[x - w * 0.5, y], [x + w * 0.5, y], [x + w * 0.78, y + len * 0.9], [x - w * 0.7, y + len * 0.9]], true, 4)
    k.hatch(hatch, { tool: 'wax', color: SHADE, angle: o.angle ?? 58, gap: 4.6, p: 0.9, w: 2, len: 12, coverage: 0.8 })
  })
}

function far(S) {
  const { ink: k, rig } = S.puppet('far', { rho: 1.08 })
  const R = rng('star-far')
  const top = spline(HEAD, false, 8)
  const base = [[110, 126], [300, 150], [600, 170], [900, 180]]
  const bottom = spline(base, false, 10)
  fill(k, top, bottom, { colors: [SHADE], w: 18, p: 1.15, pitch: 0.45, len: 200 })
  fill(k, top, bottom, { colors: [C.navy, NIGHT, C.navy], w: 12, p: 0.5, pitch: 0.9, len: 140, seed: 1 })
  const edge = spline([[118, 124], [124, 100], [132, 84], [146, 64], [168, 48], [196, 40]], false, 4)
  for (let i = 0; i < 14; i++) {
    const u = (i + R() * 0.8) / 14
    const a = edge[Math.floor(u * (edge.length - 1))]
    const len = 10 + R() * 22 * (1 - u * 0.4)
    const dy = (R() - 0.3) * 4
    const lit = 1 - u * 0.45
    k.wax([[a[0] + 2, a[1] + 1], [a[0] + len * 0.5, a[1] + dy * 0.5 + 1.5], [a[0] + len, a[1] + dy + 3]], { color: R.pick([C.scarlet, C.tangerine, C.clay, C.tangerine]), w: 2.4 + R() * 2.2, p: (0.55 + 0.4 * R()) * lit, hand: 0.5 })
    if (R() < 0.5) k.wax([[a[0] + 4, a[1] + 4], [a[0] + len * 0.7, a[1] + dy + 7]], { color: C.umber, w: 2.4, p: 0.5, hand: 0.5 })
  }
  k.wax(edge.map((p) => [p[0] + 1.5, p[1] - 0.5]), { color: C.tangerine, w: 3, p: 0.85, hand: 0.6 })
  k.wax(edge.slice(3, -5).map((p) => [p[0] + 1, p[1] - 1]), { color: C.marigold, w: 1.6, p: 0.6, hand: 0.5 })
  const rocks = [[236, 34, 16, 9], [262, 32, 11, 7], [330, 36, 13, 7], [470, 56, 18, 9]]
  for (const [x, y, rx, ry] of rocks) {
    const b = dense(blob(x, y, rx, ry, R, { n: 7, wob: 0.2 }), true, 5)
    k.scribble(b, { color: SHADE, w: 6, p: 1.15, angle: 10, register: 0 })
    k.wax(arc(x, y, rx * 0.9, Math.PI * 1.05, Math.PI * 1.6, 5, ry * 0.85), { color: C.tangerine, w: 3, p: 0.8, hand: 0.4 })
  }
  for (let i = 0; i < 10; i++) {
    const x = 220 + i * 56 + R() * 30
    const y = heightAt(top, x) + 16 + R() * 40
    k.wax([[x - 20 - R() * 20, y], [x, y + 2], [x + 20 + R() * 30, y + 5]], { color: R.pick([C.navy, C.slate, NIGHT]), w: 4, p: 0.5, hand: 0.6 })
  }
  rimLine(k, top, { glow: (p) => 0.25 + 0.75 * (1 - smooth(180, 620, p[0])), dx: 1, dy: 2.4, w: 3.2 })
  const sh = spline(SHORE, false, 10)
  const be = spline(BEACH, false, 10)
  fill(k, sh, be, { colors: [NIGHT], w: 14, p: 1.1, pitch: 0.45, len: 260 })
  fill(k, sh, be, { color: (t, x, R) => (R() < 0.45 ? C.navy : null), w: 9, p: 0.45, pitch: 0.7, len: 180, seed: 2 })
  for (let j = 0; j < 40; j++) {
    const x = R.range(-880, 880)
    const y = heightAt(sh, x) + 3 + R() * 12
    const len = 30 + R() * 90
    k.wax([[x - len / 2, y], [x, y + 0.6], [x + len / 2, y]], { color: R.pick([C.teal, C.lagoon, C.dusk]), w: 3 + R() * 3, p: 0.3 + 0.25 * R(), hand: 0.5 })
  }
  for (let j = 0; j < 56; j++) {
    const near = R() < 0.6
    const x = near ? AT[0] + 30 + R.gauss() * 80 : R.range(-300, 520)
    const u = R()
    const y = lerp(heightAt(sh, x) + 6, heightAt(be, x) - 6, u)
    const g = 1 - 0.9 * smooth(0, 460, Math.abs(x - AT[0] - 30))
    const len = (40 + R() * 150) * (near ? 0.7 : 1)
    const pts = []
    for (let q = 0; q <= 4; q++) {
      const xx = x - len * 0.35 + (q / 4) * len
      pts.push([xx, y + (xx - x) * 0.035 + Math.sin(q * 1.3 + j) * 0.8])
    }
    const c = g > 0.75 && R() < 0.5 ? R.pick([C.marigold, C.butter]) : R.pick([C.scarlet, C.tangerine, C.scarlet])
    if (R() > 0.25 + 0.75 * g) continue
    k.wax(pts, { color: c, w: 3 + R() * 5, p: (0.15 + 0.6 * g) * (0.6 + 0.5 * R()), hand: 0.7 })
  }
  for (const [d, wf, pf, gaps] of [[2.5, 1, 1, 0.15], [9, 0.8, 0.8, 0.3], [20, 0.65, 0.6, 0.45], [34, 0.5, 0.45, 0.6]]) {
    let i = 0
    while (i < sh.length - 2) {
      const run = 3 + Math.floor(R() * 7)
      const seg = sh.slice(i, i + run + 1)
      if (R() > gaps && seg.length > 1) {
        const pts = []
        for (let q = 0; q < seg.length - 1; q++) {
          const a = seg[q]
          const b = seg[q + 1]
          for (let m = 0; m < 3; m++) {
            const u = m / 3
            const xx = a[0] + (b[0] - a[0]) * u
            pts.push([xx, a[1] + (b[1] - a[1]) * u + d + 2.2 * Math.abs(Math.sin(xx * 0.32 + d))])
          }
        }
        const g = 1 - smooth(20, 380, Math.abs(seg[0][0] - AT[0]))
        k.wax(pts, { color: g > 0.4 && R() < 0.5 ? C.peach : R.pick([C.ivory, C.mist, C.ivory]), w: 3 * wf, p: (0.55 + 0.35 * g) * pf, hand: 0.5 })
        if (R() < 0.35) k.wax(pts.map((p) => [p[0], p[1] + 2.4]), { color: g > 0.3 ? C.tangerine : C.dusk, w: 1.6, p: 0.5 * pf, hand: 0.4 })
      }
      i += run + 1
    }
  }
  for (let j = 0; j < 24; j++) {
    const x = R.range(-500, 500)
    const y = heightAt(sh, x) + 2 + R() * 4
    k.pen([[x, y], [x + 2 + R() * 5, y + (R() - 0.5)]], { ink: 'white', w: 2, p: 0.6 + 0.3 * R(), hand: 0 })
  }
  shade(k, rig, 'shRex', [REX[0] + 10, REX[1] + 1], 56, 34)
  DUCKS.forEach((d, i) => shade(k, rig, `shDuck${i}`, [d.x + 4 * d.s * (d.flip ? -1 : 1), d.y + 0.5], 54 * d.s, 90 * d.s))
  return { k, rig }
}

const FL = [
  [-920, 270],
  [-780, 258],
  [-640, 262],
  [-520, 276],
  [-420, 296],
  [-340, 322],
  [-280, 352],
  [-232, 392],
  [-200, 450],
  [-176, 580],
  [-160, 1000]
]

const FR = [
  [176, 1000],
  [186, 560],
  [204, 430],
  [240, 364],
  [300, 324],
  [400, 300],
  [520, 288],
  [660, 286],
  [800, 294],
  [920, 288]
]

function ridgeForm(k, line, R, o = {}) {
  const top = spline(line, false, 8)
  const bot = top.map(([x]) => [x, 1000])
  const flat = (x) => 1 - smooth(0.25, 0.6, Math.abs(heightAt(top, x + 6) - heightAt(top, x - 6)) / 12)
  fill(k, top, bot, { colors: [SHADE], w: 22, p: 1.15, pitch: 0.42, len: 160, seed: o.seed })
  fill(k, top, top.map(([x, y]) => [x, y + 260]), { color: (t, x, R) => (t < 0.08 && R() < flat(x) ? R.pick([C.navy, C.dusk]) : R() < 0.6 ? INK : C.navy), w: 12, p: 0.55, pitch: 0.6, len: 60, seed: (o.seed ?? 0) + 1 })
  rimLine(k, top, { glow: (p) => (o.glow ? o.glow(p) : 1) * (0.25 + 0.75 * flat(p[0])), dy: 2.6, w: 3.2, gaps: 0.2, hot: 0.25 })
  for (let j = 0; j < 40; j++) {
    const i = 2 + Math.floor(R() * (top.length - 6))
    const [x, y] = top[i]
    if (Math.abs(top[i + 2][1] - top[i - 2][1]) > Math.abs(top[i + 2][0] - top[i - 2][0]) * 0.35) continue
    const d = 14 + Math.pow(R(), 1.3) * 160
    const len = 26 + R() * 50
    const pts = [-1, 0, 1].map((u) => {
      const xx = x + u * len * 0.5
      return [xx, heightAt(top, xx) + d + (u === 0 ? -3 : 0)]
    })
    k.wax(pts, { color: R.pick([C.navy, NIGHT]), w: 3 + R() * 3, p: 0.6, hand: 0.6 })
    k.wax(pts.map((p) => [p[0], p[1] - 2.4]), { color: R.pick([C.dusk, C.umber, C.clay]), w: 1.4, p: 0.4 * (o.glow ? o.glow([x, y]) : 1), hand: 0.5 })
  }
  for (const [x, h, side] of o.grass ?? []) grass(k, x, heightAt(top, x) + 3, h, side, R)
  return top
}

function dunes(S) {
  const { ink: k, rig } = S.puppet('dunes', { rho: 1.2 })
  const R = rng('star-dunes')
  const top = spline(DUNE, false, 8)
  const deep = top.map(([x, y]) => [x, y + 340])
  fill(k, top, spline([[-920, 1000], [920, 1000]], false, 40), { colors: [SHADE], w: 22, p: 1.15, pitch: 0.42, len: 260 })
  fill(k, top, deep, { color: (t, x, R) => (x < -80 ? (t < 0.06 ? C.navy : R() < 0.6 ? INK : NIGHT) : t < 0.1 ? R.pick([C.navy, C.dusk, C.navy]) : R() < 0.75 ? C.navy : NIGHT), w: 12, p: 0.6, pitch: 0.5, len: 120, seed: 4 })
  fill(k, top, deep, { color: (t, x, R) => (x > -100 && x < 560 && R() < 0.5 * (1 - smooth(0.0, 0.35, t)) * (1 - smooth(100, 560, x)) ? R.pick([C.bark, C.umber, C.bark]) : null), w: 9, p: 0.28, pitch: 0.7, len: 70, seed: 6 })
  for (let j = 0; j < 22; j++) {
    const x = R.range(-60, 640)
    const y = heightAt(top, x) + 18 + Math.pow(R(), 1.3) * 140
    if (TURTLES.some(([tx, ty]) => Math.hypot(tx - x, ty - y) < 60)) continue
    const len = 26 + R() * 46
    const sag = 2 + R() * 3
    const pts = [[x - len / 2, y + (x - len / 2 > 0 ? 0 : 0)], [x, y - sag], [x + len / 2, y + 1]]
    k.wax(pts, { color: R.pick([C.navy, C.dusk]), w: 3 + R() * 2.4, p: 0.5, hand: 0.5 })
    k.wax(pts.map((p) => [p[0] - 1, p[1] - 2]), { color: R.pick([C.clay, C.tangerine, C.umber]), w: 1.4, p: 0.45, hand: 0.4 })
  }
  rimLine(k, top, { glow: (p) => 0.45 + 0.55 * (1 - smooth(0, 420, Math.abs(p[0] - AT[0]))), dy: 3, w: 3.6, gaps: 0.12, hot: 0.3 })
  for (const [x, h, side] of [[-640, 42, 1], [-560, 56, -1], [-470, 40, 1], [-380, 34, -1], [320, 26, 1], [470, 32, -1], [600, 24, 1]]) grass(k, x, heightAt(top, x) + 4, h, side, R)
  for (let j = 0; j < 30; j++) {
    const x = R.range(-880, -200)
    const y = heightAt(top, x) + 10 + Math.pow(R(), 1.2) * 120
    const len = 30 + R() * 60
    const pts = [[x - len / 2, y + len * 0.06], [x, y - 3], [x + len / 2, y + len * 0.1]]
    k.wax(pts, { color: R.pick([C.navy, NIGHT]), w: 3 + R() * 3, p: 0.6, hand: 0.6 })
    k.wax(pts.map((p) => [p[0] + 1, p[1] - 2.2]), { color: R.pick([C.dusk, C.umber, C.clay]), w: 1.4, p: 0.35, hand: 0.5 })
  }
  for (const [x, y, sc, len, wig] of TURTLES) turtleTracks(k, x, y + 2 * sc, sc, len, { wiggle: wig })
  const steps = (from, to, n, r, gap) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const x = lerp(from[0], to[0], t) + Math.sin(t * 5 + from[0]) * 6
      const y = lerp(from[1], to[1], Math.pow(t, 0.8))
      const sc = lerp(1.5, 0.55, t)
      for (const side of [-1, 1]) {
        const px = x + side * gap * sc + (i % 2 ? 4 : -4) * sc
        const py = y + (side > 0 ? 3 : 0) * sc
        const pr = r * sc
        const e = ellipse(px, py, pr, pr * 0.42, 10, (R() - 0.5) * 0.3)
        k.scribble(e, { color: INK, w: Math.max(3, pr * 0.5), p: 0.85, angle: 4, register: 0.1 })
        k.wax(arc(px, py, pr * 0.8, 0.4, Math.PI - 0.4, 5, pr * 0.34), { color: R() < 0.5 ? C.clay : C.tangerine, w: Math.max(1.4, 1.4 * sc), p: 0.5 * (1 - t * 0.4), hand: 0.3 })
      }
    }
  }
  steps([-120, 470], [-150, 232], 9, 5, 9)
  shade(k, rig, 'shMom', [MOM[0] - 10, MOM[1] + 1], 130, 110)
  shade(k, rig, 'shCalf', [CALF[0] - 10, CALF[1] + 1], 62, 70)
  TURTLES.forEach(([x, y, sc], i) => shade(k, rig, `shTurtle${i}`, [x, y + 1], 40 * sc, 16 * sc))
  ridgeForm(k, FL, R, { seed: 11, glow: (p) => 0.35 + 0.4 * (1 - smooth(-400, -150, -p[0])), grass: [[-760, 80, 1], [-660, 110, -1], [-560, 70, 1], [-470, 96, -1], [-390, 60, 1], [-310, 74, -1]] })
  ridgeForm(k, FR, R, { seed: 13, glow: (p) => 0.3 + 0.4 * (1 - smooth(260, 700, p[0])), grass: [[330, 70, -1], [430, 96, 1], [540, 64, -1], [660, 110, 1], [790, 84, -1]] })
  steps([-330, 640], [-232, 206], 12, 9, 16)
  const log = [[-40, 392], [20, 384], [90, 388], [150, 400]]
  k.wax(log, { color: INK, w: 18, p: 1.15, hand: 0.5 })
  k.wax(log.map((p) => [p[0], p[1] - 6]), { color: C.umber, w: 4, p: 0.8, hand: 0.5 })
  k.wax(log.slice(0, 3).map((p) => [p[0] + 4, p[1] - 8]), { color: C.tangerine, w: 2.4, p: 0.9, hand: 0.5 })
  k.wax([[90, 388], [114, 366], [130, 354]], { color: INK, w: 6, p: 1.1, hand: 0.4 })
  k.wax([[92, 382], [114, 362], [128, 352]], { color: C.clay, w: 1.8, p: 0.7, hand: 0.4 })
  for (const [x, y, r] of [[-60, 300, 6], [20, 336, 8], [140, 360, 7], [-120, 420, 10], [60, 450, 7]]) {
    const b = dense(blob(x, y, r * 1.3, r * 0.7, R, { n: 7, wob: 0.2 }), true, 3)
    k.scribble(b, { color: SHADE, w: Math.max(3, r * 0.6), p: 1.1, angle: 10, register: 0 })
    k.wax(arc(x, y, r * 1.1, Math.PI * 1.1, Math.PI * 1.7, 5, r * 0.6), { color: R.pick([C.tangerine, C.peach, C.scarlet]), w: 1.8, p: 0.8, hand: 0.3 })
  }
  return { k, rig, top }
}

function skein(S) {
  const { ink, rig } = S.puppet('skein', { rho: 1 })
  ink.boilPen = 0.5
  const n = 9
  const birds = []
  for (let i = 0; i < n; i++) birds.push({ tag: `p${i}`, f: pterosaur(ink, rig, `p${i}`, { s: 1, color: C.navy, dark: SHADE, rim: C.tangerine, crest: C.clay, speed: 0 }) })
  return (t) => {
    birds.forEach((b, i) => {
      b.f.fly(t)
      const u = (t / 60 + i / n) % 1
      const e = Math.pow(u, 0.8)
      const x = lerp(-250, -860, e) + (i % 3) * 6
      const sc = lerp(0.95, 0.24, e)
      const y = lerp(-56, 44, Math.pow(e, 1.25)) + (i % 2 ? 6 : -4) * sc + Math.sin(t * 0.5 + i * 1.7) * 3 * sc
      const fade = smooth(0, 0.06, u) * (1 - smooth(0.94, 1, u))
      rig.set(`body${b.tag}`, { tx: x, ty: y, sx: -sc * fade, sy: sc * fade, rot: -0.12 + 0.04 * Math.sin(t * 0.4 + i) })
    })
  }
}

function reed(k, x, y, h, lean, R) {
  const tip = [x + Math.sin(lean) * h, y - Math.cos(lean) * h]
  const mid = [x + Math.sin(lean) * h * 0.5 + (R() - 0.5) * 4, y - Math.cos(lean) * h * 0.5]
  k.sway({ root: [x, y], height: h, amp: 2.5, phase: R() }, () => {
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1
      const bh = h * (0.4 + 0.3 * R())
      const b0 = [x + Math.sin(lean) * h * 0.1, y - h * 0.1]
      k.wax([b0, [b0[0] + side * bh * 0.16, b0[1] - bh * 0.6], [b0[0] + side * bh * 0.42, b0[1] - bh]], { color: SHADE, w: 3.4, p: 1, hand: 0.4 })
    }
    k.wax([[x, y], mid, tip], { color: SHADE, w: 3.6, p: 1.1, hand: 0.4 })
    k.wax([mid, tip].map((p) => [p[0] - 1.4, p[1]]), { color: C.tangerine, w: 1.4, p: 0.25, hand: 0.4 })
    k.wax([[tip[0] - Math.sin(lean) * 22, tip[1] + 22], [tip[0] - Math.sin(lean) * 4, tip[1] + 4]], { color: C.bark, w: 5.4, p: 1.1, hand: 0.2 })
    k.wax([[tip[0] - Math.sin(lean) * 20 - 1.4, tip[1] + 20], [tip[0] - Math.sin(lean) * 6 - 1.4, tip[1] + 6]], { color: C.clay, w: 1.6, p: 0.7, hand: 0.2 })
  })
  return tip
}

function grass(k, x, y, h, side, R) {
  const n = 5 + Math.floor(R() * 5)
  k.sway({ root: [x, y], height: h, amp: 3, phase: R() }, () => {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1)
      const lean = side * (0.08 + 0.5 * Math.pow(u, 1.4)) + (R() - 0.5) * 0.24
      const len = h * (0.45 + 0.6 * R()) * (1 - 0.35 * u)
      const bx = x + (R() - 0.5) * h * 0.16
      const tip = [bx + Math.sin(lean) * len, y - Math.cos(lean) * len]
      const mid = [bx + Math.sin(lean) * len * 0.35, y - Math.cos(lean) * len * 0.55]
      k.wax([[bx, y], mid, tip], { color: R.pick([SHADE, INK, SHADE]), w: 3 + R() * 3.4, p: 1.15, hand: 0.5 })
      if (R() < 0.55) k.wax([mid, tip].map((p) => [p[0] - 1.6, p[1] + 1]), { color: R.pick([C.tangerine, C.clay, C.dusk, C.tangerine]), w: 1.6, p: 0.6, hand: 0.4 })
    }
    if (R() < 0.6) {
      const a = side * (0.15 + 0.2 * R())
      const top = [x + Math.sin(a) * h * 1.05, y - Math.cos(a) * h * 1.05]
      k.wax([[x, y], [x + Math.sin(a) * h * 0.5, y - h * 0.52], top], { color: SHADE, w: 2.2, p: 1, hand: 0.4 })
      for (let j = 0; j < 4; j++) k.wax([[top[0] - side * j * 1.4, top[1] + j * 5], [top[0] - side * (j * 1.4 + 3), top[1] + j * 5 + 4]], { color: C.bark, w: 2.4, p: 0.9, hand: 0.2 })
    }
  })
}

function front(S) {
  const k = S.layer('front', { rho: 1.45 })
  const R = rng('star-front')
  const dark = [NIGHT, SHADE, C.navy, SHADE]
  const crest = spline([[-920, 430], [-700, 410], [-520, 424], [-340, 446], [-160, 440], [0, 452], [180, 436], [360, 442], [560, 420], [740, 404], [920, 416]], false, 10)
  fill(k, crest, spline([[-920, 1000], [920, 1000]], false, 40), { colors: [SHADE], w: 30, p: 1.15, pitch: 0.45, len: 320 })
  fill(k, crest, spline([[-920, 1000], [920, 1000]], false, 40), { colors: [NIGHT, C.navy, SHADE], w: 20, p: 0.5, pitch: 0.9, len: 220, seed: 5 })
  rimLine(k, crest, { glow: (p) => 0.15 + 0.6 * (1 - smooth(0, 500, Math.abs(p[0] - AT[0]))), dy: 2.5, w: 3, gaps: 0.35, hot: 0.2 })
  const clumps = [
    [-660, 404, 160, 1],
    [-560, 420, 110, -1],
    [-440, 436, 140, 1],
    [-300, 446, 90, -1],
    [-160, 440, 110, 1],
    [-60, 452, 70, -1],
    [60, 448, 90, 1],
    [380, 440, 120, -1],
    [500, 424, 160, 1],
    [640, 410, 190, -1],
    [760, 404, 130, 1],
    [-760, 414, 200, -1],
    [-500, 520, 150, 1],
    [-260, 560, 120, -1],
    [300, 540, 140, 1],
    [560, 520, 170, -1]
  ]
  for (const [x, y, h, side] of clumps) grass(k, x, y, h * 1.7, side, R)
  const tips = []
  for (let i = 0; i < 4; i++) tips.push(reed(k, 172 + i * 12 + (R() - 0.5) * 5, 410, [190, 214, 180, 160][i] + R() * 10, -0.08 + i * 0.05, R))
  return { perch: tips[1] }
}

function shimmer(S, F) {
  const stars = []
  const R = rng('star-near')
  for (let i = 0; i < 46; i++) {
    const a = R.range(-Math.PI, Math.PI)
    if (a - AXIS > -0.75 && a - AXIS < 0.4) continue
    const d = R.range(200, 430)
    stars.push([AT[0] + Math.cos(a) * d, AT[1] + Math.sin(a) * d * 0.9, d, R()])
  }
  S.live('shimmer', { rho: 1 }, (k, t, env) => {
    const f = env.f ?? 0
    const reach = 230 + 40 * (0.5 + 0.5 * Math.sin(t * 0.11)) + 260 * smooth(0.02, 0.5, f)
    stars.forEach(([x, y, d, r], i) => {
      const on = clamp((d - reach) / 50) * (0.75 + 0.25 * Math.sin(t * (1.3 + r) + i))
      if (on > 0.05) k.dot(x, y, 1 + r * 1.4, { tool: 'wax', color: r < 0.3 ? C.butter : C.ivory, p: 1.1 * on, seed: i, boil: 0.6 })
    })
    for (let i = 0; i < 24; i++) {
      const Rr = rng('shim', i)
      const q = lerp(-1, 0.5, Rr())
      const drift = (t * (16 + Rr() * 12) + Rr() * 700) % 800
      const s0 = 140 + drift
      const s1 = s0 + 120 + Rr() * 220
      const pulse = 0.5 + 0.5 * Math.sin(t * (0.5 + Rr() * 0.5) + i)
      const p = 0.85 * pulse * (1 - smooth(560, 940, s0)) * smooth(140, 220, s0)
      if (p < 0.08) continue
      const outer = Math.abs(q) > 0.55
      k.wax(F.along(q, 150, 46, s0, s1, 6), { color: outer ? Rr.pick([C.butter, C.ivory, C.marigold]) : Rr.pick([C.scarlet, C.tangerine, C.scarlet]), w: 3 + Rr() * 4, p, hand: 0.7, seed: 100 + i, boil: 0.3 })
    }
    const g = smooth(0.0, 0.45, f)
    if (g > 0.02) {
      for (let i = 0; i < 8; i++) {
        const Rg = rng('glowf', i)
        const a0 = Rg() * TAU
        const r = HR + 14 + g * (40 + i * 9)
        k.wax(arc(AT[0], AT[1], r, a0, a0 + 1.4 + Rg(), 10), { color: i % 3 === 0 ? C.marigold : i % 3 === 1 ? C.tangerine : C.scarlet, w: 10 + i, p: 0.55 * g, hand: 0.8, seed: 200 + i, boil: 0.3 })
      }
    }
    for (let i = 0; i < 16; i++) {
      const Rw = rng('wave', i)
      const y = HORIZON + 4 + Math.pow(i / 15, 1.3) * 66
      const sway = Math.sin(t * 0.5 + i * 0.9) * (3 + i * 0.6)
      const half = 8 + i * 3.6 + Rw() * 10
      const x0 = AT[0] + (Rw() - 0.5) * 24 + sway
      k.wax([[x0 - half, y + Math.sin(t * 0.7 + i) * 0.8], [x0 + half * (0.5 + Rw() * 0.6), y]], { color: Rw.pick([C.scarlet, C.tangerine, C.marigold, C.butter]), w: 2.4 + i * 0.12, p: 0.85 - i * 0.02, hand: 0.5, seed: 300 + i, boil: 0.2 })
    }
  })
}

const TURTLES = [
  [-24, 268, 0.95, 130, 0.4],
  [80, 252, 0.82, 110, 2.1],
  [126, 300, 1.02, 150, 4.3]
]
const DUCKS = [
  { x: 380, y: 48, s: 0.34, flip: true },
  { x: 436, y: 55, s: 0.3, flip: true },
  { x: -24, y: 182, s: 0.6, flip: true },
  { x: 44, y: 174, s: 0.52, flip: true },
  { x: 98, y: 166, s: 0.4, flip: true },
  { x: -350, y: 168, s: 0.5 }
]

export default {
  id: 'star',
  ma: 66,
  ratio: 6,
  center: CENTER,
  paper: '#1F2A44',
  alt: 'Blue dusk by the sea, 66 million years ago. A red comet fills the sky. On the beach and the dunes every animal has stopped to look up at it: duck-bills at the water, a Triceratops and her calf on a dune, a Tyrannosaurus on the headland, turtles on the sand. Pterosaurs fly away over the water.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    const fly = skein(dusk(S, { inks: { blue: 'night' } }))
    const F = cometTail(null, AT, AXIS, { frame: true, bend: 0.22 })
    shimmer(S, F)
    S.portal()
    cometHead(S, AT, HR, { axis: AXIS })
    const land = far(S)
    const night = dusk(S, { inks: { blue: 'night', deep: 'night', light: 'night', white: { color: '#F4B98E', body: 0.85 } }, colors: { [C.ivory]: C.peach, [C.sand]: C.navy, [C.butter]: C.marigold, [C.rose]: C.umber, [C.peach]: C.navy } })
    const trike = dusk(S, { inks: { blue: 'night', deep: 'night', light: 'night', white: { color: '#F4B98E', body: 0.85 } }, colors: { [C.ivory]: C.umber, [C.sand]: C.bark, [C.butter]: C.tangerine, [C.peach]: C.navy } })
    const flock = S.puppet('herd', { rho: 1.08 })
    flock.ink.boilPen = 0.4
    const herd = ducks(flock.ink, flock.rig, DUCKS)
    const rex = trex(night, 'rex', { s: 0.76, rho: 1.08, x: REX[0], y: REX[1], flip: true, colors: { base: NIGHT, back: SHADE, stripe: INK, belly: C.navy, rim: C.tangerine } })
    rexGlow(rex)
    const sand = dunes(S)
    const mom = triceratops(trike, 'mom', { s: 0.74, rho: 1.2, x: MOM[0], y: MOM[1], colors: { base: NIGHT, back: SHADE, stripe: INK, belly: C.navy, rim: C.tangerine, frill: C.bark, spot: C.umber, pupil: INK } })
    const kin = S.puppet('kin', { rho: 1.2 })
    const shells = TURTLES.map(([x, y, sc], i) => turtle(kin.ink, kin.rig, `t${i}`, { x, y, s: sc }))
    const calf = starCalf(kin.ink, kin.rig, { s: 0.8, x: CALF[0], y: CALF[1], colors: { base: NIGHT, light: C.umber, warm: C.bark, shade: SHADE, deep: INK, frill: NIGHT, frillMark: C.bark, spot: C.umber, rim: C.tangerine, hot: C.scarlet, horn: C.bark, hornTint: C.umber, hi: C.tangerine, scallop: C.bark, eye: C.ivory } })
    const fr = front(S)
    const bk = 1.5
    const bug = dragonfly(S, 'dragonfly', { rho: 1.45, s: bk })
    bug.ink.bind(bug.rig.rigid('body'), () => {
      for (const [dy, len, tilt] of [[-4.6, 26, -0.1], [-2.8, 23, -0.04]]) {
        const cx = 6 - len * 0.5 * bk
        const wing = ellipse(cx, dy * bk - 1, len * 0.5 * bk, 2 * bk, 14, tilt)
        bug.ink.scribble(wing, { color: C.mist, w: 2.8, p: 0.5, angle: 4, register: 0.05 })
        bug.ink.pen(wing, { closed: true, color: C.dusk, body: 0.6, w: 1.6, p: 0.4 })
        bug.ink.wax(arc(cx, dy * bk - 1, len * 0.5 * bk, Math.PI * 1.1, Math.PI * 1.9, 10, 2 * bk).map(([px, py]) => [px, py + (px - cx) * Math.sin(tilt)]), { color: C.tangerine, w: 2.2, p: 1, hand: 0.3 })
      }
      bug.ink.wax([[-30 * bk, -1.8], [-10 * bk, -1.6], [6 * bk, -2.4]], { color: C.marigold, w: 1.8, p: 0.95, hand: 0.3 })
      bug.ink.pen([[4 * bk, 1.5], [3 * bk, 5 * bk]], { ink: 'night', w: 1.8, p: 0.8, hand: 0 })
      bug.ink.pen([[7 * bk, 1.5], [8 * bk, 5 * bk]], { ink: 'night', w: 1.8, p: 0.8, hand: 0 })
    })
    S.tick((t, env) => {
      const f = env.f ?? 0
      fly(t)
      const up = smooth(0.0, 0.6, f)
      const drift = (k) => 0.5 + 0.5 * Math.sin(t * 0.13 + k)
      herd.pose(t, (a) => ({ neck: -0.05 * up - 0.04 * drift(a.x * 0.01), head: -0.42 - 0.08 * up - 0.05 * drift(a.x * 0.013 + 2) }))
      rex.pose(t, { lift: 0.82 + 0.18 * up + 0.05 * drift(1) })
      const nudge = env.poke && env.poke.age < 4 && Math.hypot(env.poke.x - (CALF[0] - 30), env.poke.y - (CALF[1] - 50)) < 110 ? Math.sin((env.poke.age / 4) * Math.PI) : 0
      const n2 = smooth(0, 1, nudge)
      mom.pose(t, { nod: -0.5 - 0.15 * up - 0.04 * drift(2) + 0.42 * n2 })
      calf.pose(t, { turn: -0.06 * up - 0.03 * drift(3) - 0.32 * n2, flick: nudge, blink: n2 > 0.55 ? 1 : 0 })
      shells.forEach((sh, i) => sh.pose(t, { lift: up, turn: -0.04 * drift(4 + i) }))
      const long = 1 + 1.3 * smooth(0.02, 0.7, f)
      const lean = (x) => -Math.atan2(x - AT[0], 420) * 0.9
      land.rig.set('shRex', { sy: long, rot: lean(REX[0]) })
      DUCKS.forEach((d, i) => land.rig.set(`shDuck${i}`, { sy: long, rot: lean(d.x) }))
      sand.rig.set('shMom', { sy: long, rot: lean(MOM[0]) })
      sand.rig.set('shCalf', { sy: long, rot: lean(CALF[0]) })
      TURTLES.forEach(([x], i) => sand.rig.set(`shTurtle${i}`, { sy: long, rot: lean(x) }))
      bug.rig.place({ x: fr.perch[0] + 5.5 * bk, y: fr.perch[1] - 5 * bk, flip: true, rot: 0.06 })
      bug.rig.set('wingA', { sy: 0.02 })
      bug.rig.set('wingB', { sy: 0.02 })
    })
  }
}
