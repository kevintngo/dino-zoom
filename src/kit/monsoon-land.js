import { C } from './palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { dense, blob, arc, spline, ellipse, lerp2 } from '../engine/geom.js'
import { lay, ridge, heightAt, contour, grassLine } from './paint.js'
import { frond, horsetail, fern, fiddlehead } from './plants.js'
import { coat, tint, tube } from './beast.js'
import { GLOOM } from './monsoon-sky.js'

export const SILT = '#B58A5C'
export const MUD = '#7A5236'

export const FAR = [
  [-900, 110],
  [-660, 106],
  [-440, 110],
  [-220, 105],
  [0, 110],
  [220, 106],
  [430, 110],
  [640, 104],
  [900, 108]
]

export const NEAR = [
  [-900, 262],
  [-660, 258],
  [-500, 252],
  [-400, 244],
  [-320, 234],
  [-260, 226],
  [-200, 224],
  [-150, 231],
  [-112, 250],
  [-76, 276],
  [-20, 292],
  [120, 298],
  [280, 292],
  [420, 282],
  [560, 272],
  [720, 266],
  [900, 262]
]

export const nearTop = spline(NEAR, false, 6)
export const farTop = spline(FAR, false, 8)
export const groundAt = (x) => heightAt(nearTop, x)

function pointOn(pts, u) {
  const f = clamp(u) * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(f))
  const t = f - i
  return [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)]
}

export function galeConifer(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'galecon', x, y)
  const bend = o.bend ?? 0.22
  const colors = o.colors ?? [C.pine, C.teal]
  const tw = clamp(h * 0.035, 2.4, 8)
  const trunk = [[x, y], [x - h * bend * 0.08, y - h * 0.4], [x - h * bend * 0.45, y - h * 0.75], [x - h * bend, y - h * 0.97]]
  const sp = spline(trunk, false, 5)
  const tiers = clamp(Math.round(h / 14), 4, 12)
  const T = []
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1)
    const p = pointOn(sp, 0.2 + 0.78 * t)
    const span = h * (o.wide ?? 0.32) * (1 - 0.72 * t) + h * 0.04
    T.push({ t, p, lee: [p[0] - span * (1.05 + 0.4 * R()), p[1] + span * (0.2 + 0.2 * R())], wind: [p[0] + span * (0.28 + 0.2 * R()), p[1] - span * 0.04], span })
  }
  const body = [trunk[3], ...T.slice().reverse().map((q) => q.wind), [x + tw, y - h * 0.15], [x - tw, y - h * 0.15], ...T.map((q) => q.lee)]
  k.sway({ root: [x, y], height: h, amp: o.amp ?? 5, phase: R() }, () => {
    k.wax(trunk, { color: o.trunk ?? C.bark, w: tw * 1.6, p: 0.9, hand: 0.4 })
    k.scribble(dense(body, true, 6), { color: colors[0], w: clamp(h * 0.07, 5, 14), p: 1.0, angle: -24, register: 0.2, rows: 14 })
    for (const q of T) {
      const mid = [lerp(q.p[0], q.lee[0], 0.5), q.p[1] + q.span * 0.04]
      k.wax([q.wind, q.p, mid, q.lee], { color: colors[1 + (R() < 0.3 ? 1 : 0)] ?? colors[0], w: clamp(h * 0.06, 4, 14) * (1 - 0.4 * q.t), p: (o.p ?? 0.8) + (R() - 0.5) * 0.12, hand: 0.6 })
      if (o.lit && q.t > 0.2 && R() < 0.6) {
        const tip = o.litSide > 0 ? q.wind : q.lee
        k.wax([lerp2(q.p, tip, 0.25), lerp2(q.p, tip, 0.95)], { color: o.lit, w: clamp(h * 0.03, 3, 6), p: 0.55 + 0.2 * R(), hand: 0.4 })
      }
    }
  })
}

export function farLand(k, at) {
  const R = rng('monsoon-far')
  const hills = [
    [-900, 36],
    [-780, 20],
    [-660, 32],
    [-540, 12],
    [-430, 26],
    [-320, 42],
    [-200, 50],
    [-80, 58],
    [40, 57],
    [160, 50],
    [280, 40],
    [390, 22],
    [500, 30],
    [620, 10],
    [760, 24],
    [900, 32]
  ]
  ridge(k, hills, 170, { colors: [C.slate, C.dusk, C.stone], w: 26, p: 0.92, ps: [1.0, 0.4, 0.35], angle: -28, line: false })
  const ht = spline(hills, false, 8)
  for (let i = 0; i < 10; i++) {
    const x = -150 + i * 34 + (R() - 0.5) * 12
    const y = heightAt(ht, x) + 3
    k.wax([[x - 20, y + 1], [x, y - 1], [x + 22, y + 1]], { color: R() < 0.6 ? C.butter : C.ivory, w: 5, p: 0.8, hand: 0.5 })
  }
  contour(k, hills.slice(5, 12), { ink: 'light', p: 0.4, run: 6, gap: 6 })
  for (let i = 0; i < 40; i++) {
    const side = i % 2 ? 1 : -1
    const x = side * (170 + R() * 720)
    const y = 4 + R() * 40
    const len = 50 + R() * 70
    k.wax([[x, y], [x - len * 0.2, y + len * 0.55], [x - len * 0.36, y + len]], { color: R.pick([C.mist, C.stone, C.slate]), w: 8 + R() * 10, p: 0.2 + 0.25 * R(), hand: 0.4 })
  }
  const canopy = []
  for (let x = -900; x <= 900; x += 26) {
    const d = Math.abs(x - 10)
    const gap = smooth(70, 260, d)
    canopy.push([x, heightAt(farTop, x) - 10 - (8 + 30 * R()) * (0.25 + 0.75 * gap)])
  }
  const wall = [...canopy, ...farTop.map((p) => [p[0], p[1] + 8]).reverse()]
  k.scribble(wall, { color: C.pine, w: 16, p: 1.12, angle: 80, rows: 30, register: 0.05 })
  k.scribble(wall, { color: GLOOM, w: 14, p: 0.55, angle: -12, rows: 12, register: 0.3, coverage: 0.8 })
  k.scribble(wall, { color: C.teal, w: 10, p: 0.35, angle: 62, rows: 8, register: 0.4, coverage: 0.5 })
  const trees = []
  for (let i = 0; i < 40; i++) {
    const x = -880 + i * 44 + (R() - 0.5) * 26
    const d = Math.abs(x - 10)
    const gap = smooth(80, 280, d)
    const h = (50 + 80 * R()) * (0.3 + 0.7 * gap) * (0.9 + 0.3 * clamp((d - 300) / 400))
    if (h < 30) continue
    trees.push([x, heightAt(farTop, x) - 2 + R() * 6, h, R()])
  }
  trees.sort((a, b) => a[1] - b[1] || a[2] - b[2])
  for (const [x, y, h, r] of trees) {
    const lit = Math.abs(x) < 520 ? (Math.abs(x) < 280 ? C.moss : C.teal) : null
    galeConifer(k, x, y, h, { amp: 3 + h * 0.03, bend: 0.16 + 0.16 * r, colors: r < 0.5 ? [C.pine, GLOOM, C.teal] : [GLOOM, C.pine, C.teal], trunk: GLOOM, lit, litSide: x < 0 ? 1 : -1, wide: 0.3 + 0.1 * r, p: 0.85 })
  }
  for (let i = 0; i < 36; i++) {
    const side = i % 2 ? 1 : -1
    const x = side * (200 + R() * 700)
    const y = 20 + R() * 60
    const len = 40 + R() * 60
    k.wax([[x, y], [x - len * 0.2, y + len * 0.55], [x - len * 0.36, y + len]], { color: R.pick([C.mist, C.stone]), w: 6 + R() * 8, p: 0.14 + 0.18 * R(), hand: 0.4 })
  }
  for (let i = 0; i < 56; i++) {
    const x = -880 + i * 32 + (R() - 0.5) * 16
    const y = heightAt(farTop, x) - 4
    const r = 7 + 8 * R()
    k.scribble(dense(blob(x, y, r * 1.5, r * 0.7, R, { n: 7, wob: 0.2 }), true, 6), { color: R.pick([C.pine, C.deep, GLOOM, C.pine]), w: clamp(r * 0.6, 5, 10), p: 0.95, angle: -20 + 40 * R(), register: 0.3 })
  }
  for (let i = 0; i < 30; i++) {
    const x = -880 + i * 60 + (R() - 0.5) * 30
    const y = heightAt(farTop, x) + 4
    const lit = Math.abs(x) < 220
    k.wax([[x - 24, y + R() * 2], [x + 26, y + R() * 2]], { color: lit ? C.sand : R() < 0.5 ? C.bark : C.umber, w: 5, p: 0.9, hand: 0.5 })
  }
}

export function rays(k, at, br, y1, o = {}) {
  const R = rng('monsoon-rays', y1)
  const list = o.list ?? [
    [-0.46, 46, C.butter, 0.2],
    [-0.12, 30, C.ivory, 0.24],
    [0.22, 54, C.butter, 0.16],
    [0.5, 26, C.ivory, 0.2]
  ]
  for (const [lean, w, color, p] of list) {
    const x0 = at[0] + lean * br * 0.9
    const y0 = (o.from ?? at[1] + br * 0.82) + (R() - 0.5) * 10
    const x1 = x0 + lean * (y1 - y0) * 0.8
    k.wax([[x0, y0], [lerp(x0, x1, 0.5) + (R() - 0.5) * 6, lerp(y0, y1, 0.5)], [x1, y1]], { color, w, p: p * (o.p ?? 1), hand: 0.3, boil: 0.05 })
  }
}

function flowField(obst) {
  return (x, y) => {
    let vx = -1
    let vy = (0.13 * Math.cos(x * 0.0052 + 0.7) + 0.06 * Math.cos(x * 0.0135 + 1.9)) * (0.25 + 0.75 * clamp((y - 120) / 80))
    for (const [ox, oy, rx, ry, k] of obst) {
      const dx = (x - ox) / rx
      const dy = (y - oy) / ry
      const r2 = dx * dx + dy * dy
      if (r2 < 0.05) continue
      const r4 = r2 * r2
      vx += (k * (dx * dx - dy * dy)) / r4
      vy += ((k * 2 * dx * dy) / r4) * (ry / rx)
    }
    return [vx, vy]
  }
}

function hits(obst, x, y) {
  for (const [ox, oy, rx, ry] of obst) {
    const dx = (x - ox) / rx
    const dy = (y - oy) / ry
    if (dx * dx + dy * dy < 1) return true
  }
  return false
}

export const ROCKS = [[-430, 206, 34, 7], [196, 292, 40, 8], [-690, 276, 40, 8], [640, 170, 30, 6], [-260, 150, 26, 5], [470, 260, 34, 7]]

export function traceStreams(obst, n = 58) {
  obst = [...obst, ...ROCKS.map(([x, y, rx, ry]) => [x, y, rx, ry, 1])]
  const F = flowField(obst)
  const R = rng('monsoon-streams')
  const out = []
  for (let i = 0; i < n; i++) {
    const u = (i + 0.2 + R() * 0.6) / n
    let y = 114 + Math.pow(u, 1.2) * 230
    let x = 980
    const pts = [[x, y]]
    for (let k = 0; k < 600 && x > -980; k++) {
      const [vx, vy] = F(x, y)
      const l = Math.hypot(vx, vy) || 1
      x += (vx / l) * 8
      y = clamp(y + (vy / l) * 8, heightAt(farTop, x) + 3, 350)
      if (hits(obst, x, y)) break
      pts.push([x, y])
    }
    const cum = [0]
    for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]))
    out.push({ pts, cum, u, len: cum[cum.length - 1] })
  }
  return out
}

export function streamSlice(st, s0, s1) {
  const out = []
  const { pts, cum } = st
  if (s1 <= 0 || s0 >= st.len) return out
  const a = Math.max(0, s0)
  const b = Math.min(st.len, s1)
  let j = 1
  while (j < cum.length - 1 && cum[j] < a) j++
  const lerpAt = (sv) => {
    while (j < cum.length - 1 && cum[j] < sv) j++
    const t = (sv - cum[j - 1]) / (cum[j] - cum[j - 1] || 1)
    return [lerp(pts[j - 1][0], pts[j][0], t), lerp(pts[j - 1][1], pts[j][1], t)]
  }
  out.push(lerpAt(a))
  for (let k = j; k < cum.length && cum[k] < b; k++) out.push(pts[k])
  out.push(lerpAt(b))
  return out
}

export function river(k, at, br, streams, obst) {
  const R = rng('monsoon-river')
  const top = farTop.map((p) => [p[0], p[1] - 2])
  const poly = [...top, [900, 360], [-900, 360]]
  coat(k, poly, { color: SILT, w: 34, angle: -3, inset: 0 })
  k.wax(farTop.map((p) => [p[0], p[1] - 9]), { color: C.pine, w: 20, p: 1.15, hand: 0.6 })
  k.wax(farTop.map((p) => [p[0], p[1] - 3]), { color: GLOOM, w: 6, p: 0.7, hand: 0.8 })
  for (const st of streams) {
    const u = st.u
    let pos = R() * 200
    while (pos < st.len) {
      const len = (220 + 400 * R()) * (0.6 + 0.6 * u)
      const seg = streamSlice(st, pos, pos + len)
      if (seg.length > 2) {
        const c = R()
        const color = u < 0.22 ? R.pick([C.stone, C.slate, C.sand, C.mist]) : c < 0.45 ? R.pick([C.umber, MUD]) : c < 0.75 ? C.clay : C.sand
        k.wax(seg, { color, w: (10 + 10 * R()) * (0.5 + 0.8 * u), p: (u < 0.22 ? 0.42 : 0.34) + 0.2 * R(), hand: 0.5 })
      }
      pos += len * (0.9 + 0.6 * R())
    }
  }
  for (const st of streams) {
    const u = st.u
    let pos = R() * 160
    while (pos < st.len) {
      const len = (50 + 170 * R()) * (0.6 + 0.8 * u)
      const seg = streamSlice(st, pos, pos + len)
      if (seg.length > 2) {
        const mid = seg[seg.length >> 1]
        const lit = Math.abs(mid[0] - at[0]) < 190 && mid[1] < 200
        const calm = u < 0.2
        const trough = R() < 0.5
        let color
        if (lit) color = R.pick([C.butter, C.ivory, C.sand])
        else if (calm) color = R.pick([C.stone, C.mist, C.ivory, C.slate])
        else if (trough) color = R.pick([MUD, C.bark, C.umber])
        else color = R.pick([C.sand, C.sand, C.ivory, C.clay])
        const w = (2.4 + 3.6 * R()) * (0.6 + 0.7 * u)
        k.wax(trough ? seg.map((q) => [q[0], q[1] + w * 0.6]) : seg, { color, w, p: calm ? 0.5 + 0.2 * R() : 0.5 + 0.3 * R(), hand: 0.5 })
      }
      pos += len + (40 + 160 * R()) * (u < 0.2 ? 1.3 : 1)
    }
  }
  for (let i = 0; i < 46; i++) {
    const st = streams[Math.floor((0.28 + 0.7 * R()) * streams.length)]
    const pos = R() * st.len
    const seg = streamSlice(st, pos, pos + 30)
    if (seg.length < 2) continue
    const a = seg[0]
    const b = seg[seg.length - 1]
    const ang = Math.atan2(a[1] - b[1], a[0] - b[0])
    const u = st.u
    const w = (12 + 20 * R()) * (0.5 + 0.8 * u)
    k.at({ x: a[0], y: a[1], rot: ang + Math.PI }, () => {
      k.wax(arc(0, w * 0.42, w, -2.8, -0.35, 7, w * 0.36), { color: C.bark, w: 2.2 + 2.6 * u, p: 0.55, hand: 0.5 })
      k.wax(arc(w * 0.1, w * 0.3, w * 0.95, -2.7, -0.45, 7, w * 0.34), { color: C.sand, w: 2.6 + 2.6 * u, p: 0.6, hand: 0.5 })
      k.wax(arc(w * 0.18, w * 0.28, w * 0.7, -2.4, -0.75, 6, w * 0.3), { color: C.ivory, w: 2.4 + 2.4 * u, p: 0.95, hand: 0.5 })
    })
  }
  for (const [x, y, rx, ry] of ROCKS) {
    const u = clamp((y - 114) / 230)
    k.wax(arc(x + rx * 0.2, y + ry * 0.4, rx * 1.05, -3.0, -0.2, 9, ry * 1.6), { color: C.ivory, w: 3 + 3 * u, p: 0.95, hand: 0.5 })
    k.wax(arc(x + rx * 0.5, y + ry * 0.9, rx * 0.8, -2.6, -0.3, 7, ry * 1.1), { color: C.mist, w: 2.6 + 2 * u, p: 0.8, hand: 0.5 })
    k.wax([[x - rx * 0.7, y + ry * 0.4], [x - rx * 0.1, y - ry * 0.6], [x + rx * 0.5, y + ry * 0.3]], { color: MUD, w: 3 + 3 * u, p: 0.7, hand: 0.5 })
  }
  const zones = [...(obst ?? []).map(([ox, oy, rx]) => [ox - rx * 1.3, oy + 4, rx * 0.9, 5]), ...ROCKS.map(([x, y, rx]) => [x - rx * 2.6, y + 2, rx * 1.4, 4]), [130, 160, 90, 2]]
  const eddies = [...(obst ?? []).map(([ox, oy, rx]) => [ox - rx * 1.15, oy + 8, 20]), ...ROCKS.map(([x, y, rx]) => [x - rx * 1.6, y + 4, rx * 0.5])]
  for (const [x, y, r] of eddies) {
    const pts = []
    for (let i = 0; i <= 18; i++) {
      const t = i / 18
      const a = t * TAU * 1.3
      const rr = r * (1 - 0.75 * t)
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.34])
    }
    k.wax(pts, { color: C.sand, w: 3, p: 0.75, hand: 0.5 })
    k.wax(pts.slice(4, 14).map((q) => [q[0] + 2, q[1] + 2]), { color: MUD, w: 3, p: 0.5, hand: 0.5 })
    k.pen(pts.slice(0, 10), { ink: 'light', w: 2, p: 0.4, hand: 0.4 })
  }
  for (let i = 0; i < 30; i++) {
    const y = 110 + Math.pow(R(), 1.6) * 50
    const len = 120 + 260 * R()
    const x = -880 + R() * 1760
    const lit = Math.abs(x - at[0]) < 180
    k.wax([[x - len / 2, y + 1], [x, y + (R() - 0.5) * 2], [x + len / 2, y]], { color: lit ? R.pick([C.butter, C.ivory]) : R.pick([C.stone, C.slate, C.mist, C.stone]), w: 4 + 6 * R(), p: lit ? 0.7 : 0.38 + 0.2 * R(), hand: 0.6 })
  }
  for (let i = 0; i < 16; i++) {
    const u = Math.pow(R(), 1.4)
    const y = 114 + u * 100
    const half = (14 + 50 * R()) * (1 - u * 0.4)
    const x = at[0] - 10 + (R() - 0.5) * (90 + 220 * u)
    k.wax([[x - half, y], [x, y + (R() - 0.5) * 2], [x + half, y - 1]], { color: R.pick([C.butter, C.ivory, C.sand]), w: 3.4 + 2.6 * R(), p: 0.75 + 0.2 * R(), hand: 0.5 })
  }
}


function frog(k, x, y, s, flip, R) {
  k.at({ x, y, s, flip }, () => {
    const body = dense([[-9, 0], [-11, -5], [-6, -10], [2, -11], [8, -9], [11, -5], [9, -1], [2, 1]], true, 3)
    coat(k, body, { color: C.moss, w: 4, angle: 30 })
    tint(k, dense([[-9, -2], [-6, -9], [2, -10], [8, -8], [4, -5], [-4, -4]], true, 3), C.deep, { w: 3, p: 0.6 })
    const leg = dense([[-10, -1], [-14, -5], [-8, -7], [-3, -2]], true, 3)
    coat(k, leg, { color: C.moss, w: 3, angle: 60 })
    k.pen([[-3, -1], [-9, -7], [-14, -4], [-10, 0], [-16, 1]], { ink: 'deep', w: 2, p: 0.6, hand: 0.3 })
    k.pen(body, { closed: true, ink: 'deep', w: 2.2, p: 0.62, hand: 0.4 })
    k.pen([[7, -3], [8, 1], [11, 1]], { ink: 'deep', w: 2, p: 0.6, hand: 0.3 })
    coat(k, ellipse(5, -11, 3.4, 3, 8), { color: C.butter, w: 2.6 })
    k.dot(5.6, -11, 1.3, { ink: 'night' })
    k.pen(arc(5, -11, 3.6, Math.PI, TAU, 5, 3.2), { ink: 'deep', w: 2, p: 0.6 })
    k.pen([[10, -6], [6, -5.4]], { ink: 'deep', w: 1.8, p: 0.5, hand: 0.2 })
    for (let i = 0; i < 3; i++) k.dot(-5 + i * 4 + R() * 2, -7 + R() * 2, 0.7, { ink: 'deep' })
  })
}

export const FROGS = [
  [348, 290, 1.15, false],
  [376, 286, 0.95, true]
]

export function nearBank(k, at) {
  const R = rng('monsoon-bank')
  const poly = [...nearTop, [900, 900], [-900, 900]]
  coat(k, poly, { color: C.bark, w: 36, angle: 3, inset: 0 })
  lay(k, poly, [MUD, GLOOM, C.umber], { w: 30, p: 1.0, ps: [0.6, 0.35, 0.35], angle: 4, turn: 9, register: 0.4, cover: [0.8, 0.6, 0.5], rows: 6 })
  const turfTop = nearTop.filter((p) => p[0] < -150)
  const turf = [...turfTop, ...turfTop.slice().reverse().map((p) => [p[0], p[1] + 26 + 10 * Math.sin(p[0] * 0.03)])]
  k.scribble(turf, { color: C.pine, w: 12, p: 1.05, angle: 6, register: 0.1, rows: 12 })
  k.scribble(turf, { color: C.deep, w: 10, p: 0.7, angle: -12, register: 0.3, rows: 8, coverage: 0.8 })
  k.scribble(turf, { color: C.moss, w: 8, p: 0.45, angle: 30, register: 0.4, rows: 6, coverage: 0.6 })
  const slope = dense([[-150, 232], [-118, 248], [-88, 274], [-70, 290], [-110, 300], [-160, 280], [-190, 250]], true, 6)
  k.scribble(slope, { color: C.umber, w: 10, p: 0.9, angle: -40, register: 0.2, rows: 10 })
  k.scribble(slope, { color: MUD, w: 8, p: 0.6, angle: 20, register: 0.3, rows: 6, coverage: 0.7 })
  for (let i = 0; i < 7; i++) {
    const x = -150 + i * 11 + (R() - 0.5) * 6
    const y = groundAt(x) + 4 + R() * 8
    k.wax([[x - 8, y], [x + 8, y + 5]], { color: R() < 0.5 ? C.sand : C.ivory, w: 3, p: 0.75, hand: 0.4 })
  }
  for (let i = 0; i < 18; i++) {
    const x = -470 + i * 18 + (R() - 0.5) * 8
    if (x > -150) continue
    const y = groundAt(x) + 1
    k.wax([[x - 10, y + 1], [x + 10, y]], { color: R() < 0.5 ? C.moss : C.leaf, w: 3.6, p: 0.8, hand: 0.4 })
  }
  k.hatch(dense([[-460, 280], [-150, 262], [-80, 300], [-120, 330], [-440, 330]], true, 6), { angle: 62, gap: 6, p: 0.38, w: 2.2, ink: 'sepia', len: 34, coverage: 0.7 })
  for (const [x, y, len, a] of [[-300, 268, 26, 0.6], [-230, 262, 20, 0.4], [-380, 276, 22, 0.8]]) {
    k.pen([[x, y], [x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5 + 3], [x + Math.cos(a) * len, y + Math.sin(a) * len]], { ink: 'sepia', w: 2.4, p: 0.6, hand: 0.6 })
  }
  const mossy = [[-760, 330, 160, 40], [-560, 300, 120, 26], [-640, 420, 200, 50], [560, 330, 160, 36], [700, 300, 150, 28], [640, 430, 220, 50], [-300, 480, 160, 40], [260, 470, 180, 40], [-20, 560, 220, 50]]
  for (const [x, y, rx, ry] of mossy) {
    const b = dense(blob(x, y, rx, ry, R, { n: 9, wob: 0.2 }), true, 8)
    k.scribble(b, { color: C.pine, w: 14, p: 0.9, angle: 8, register: 0.4, rows: 10 })
    k.scribble(b, { color: C.moss, w: 10, p: 0.45, angle: -20, register: 0.4, rows: 6, coverage: 0.6 })
  }
  for (let i = 0; i < 60; i++) {
    const x = -880 + R() * 1760
    const y = groundAt(x) + 14 + Math.pow(R(), 0.8) * 560
    const len = 20 + R() * 60
    k.wax([[x - len, y], [x, y + (R() - 0.5) * 5], [x + len, y + (R() - 0.5) * 3]], { color: R.pick([C.bark, C.umber, MUD, GLOOM]), w: 6 + R() * 10, p: 0.35 + 0.35 * R() })
  }
  for (let i = 0; i < 46; i++) {
    const x = -880 + R() * 1760
    const y = groundAt(x) + 16 + R() * 320
    const len = 10 + R() * 30
    k.wax([[x - len, y], [x + len, y + (R() - 0.5) * 2]], { color: R.pick([C.mist, C.stone, C.sky]), w: 2.6 + R() * 2, p: 0.45 + 0.3 * R(), hand: 0.4 })
  }
  for (let i = 0; i < nearTop.length - 3; i += 2) {
    if (nearTop[i][0] < -150 && nearTop[i][0] > -480) continue
    if (R() < 0.35) continue
    const seg = nearTop.slice(i, i + 3 + Math.floor(R() * 3)).map((p) => [p[0], p[1] + 1 + R() * 2])
    k.wax(seg, { color: R() < 0.6 ? C.ivory : C.mist, w: 3 + 3 * R(), p: 0.7 + 0.25 * R(), hand: 0.8 })
  }
  contour(k, nearTop.filter((p) => p[0] > -480 && p[0] < -80), { ink: 'sepia', p: 0.55, run: 8, gap: 5 })
  contour(k, nearTop.filter((p) => p[0] > 300), { ink: 'sepia', p: 0.45, run: 8, gap: 6 })
  for (const [px, py, s, ang] of [[-30, 334, 1, -0.2], [0, 366, 1.05, -0.1], [-52, 400, 1.1, -0.25], [-14, 436, 1.15, -0.15], [-60, 476, 1.2, -0.3]]) {
    const c = Math.cos(ang)
    const sn = Math.sin(ang)
    k.wax(ellipse(px, py - 4, 7 * s, 4 * s, 8), { color: C.black, w: 5, p: 0.45 })
    for (const a of [-0.55, 0, 0.55]) {
      const dx = Math.sin(a) * 12 * s
      const dy = -Math.cos(a) * 12 * s
      k.pen([[px, py], [px + dx * c - dy * sn, py + dx * sn + dy * c]], { ink: 'sepia', w: 2.6, p: 0.65, hand: 0.2 })
    }
  }
  const pools = [[150, 356, 46, 9], [-320, 392, 60, 11], [430, 430, 70, 12], [-130, 480, 50, 9]]
  for (const [x, y, rx, ry] of pools) {
    const e = dense(blob(x, y, rx, ry, R, { n: 9, wob: 0.15 }), true, 6)
    k.scribble(e, { color: C.slate, w: 8, p: 0.95, angle: 0, register: 0.1, rows: 8 })
    k.scribble(e, { color: C.mist, w: 6, p: 0.6, angle: 2, register: 0.3, rows: 4, coverage: 0.7 })
    k.wax([[x - rx * 0.5, y - ry * 0.2], [x + rx * 0.3, y - ry * 0.3]], { color: C.ivory, w: 3, p: 0.8, hand: 0.3 })
    k.pen(arc(x, y, rx, Math.PI * 1.05, Math.PI * 1.95, 7, ry), { ink: 'sepia', w: 2.2, p: 0.5 })
  }
  const rock = dense([[300, 302], [312, 278], [340, 268], [376, 266], [404, 274], [418, 294], [410, 312], [360, 318], [318, 316]], true, 6)
  coat(k, rock, { color: C.stone, w: 12, angle: 30 })
  tint(k, dense([[312, 278], [340, 268], [376, 266], [404, 274], [380, 278], [340, 280]], true, 5), C.mist, { w: 8, p: 0.7, angle: -10 })
  tint(k, dense([[318, 302], [360, 306], [410, 300], [410, 312], [360, 318], [318, 316]], true, 5), C.slate, { w: 8, p: 0.7, angle: 10 })
  k.hatch(dense([[320, 302], [410, 298], [408, 314], [320, 316]], true, 6), { angle: 55, gap: 5, p: 0.45, w: 2.2, ink: 'blue', len: 20 })
  k.pen(rock, { closed: true, ink: 'blue', w: 2.5, p: 0.6 })
  k.wax([[322, 274], [350, 268], [380, 268]], { color: C.ivory, w: 4, p: 0.8, hand: 0.4 })
  k.wax([[296, 314], [340, 322], [420, 314]], { color: C.ivory, w: 3.4, p: 0.8, hand: 0.6 })
  k.at({ x: -62, y: 30 }, () => {
    const stem = [[246, 322], [250, 290], [258, 258], [268, 238]]
    k.wax(stem, { color: C.pine, w: 5, p: 1, hand: 0.4 })
    k.pen(stem, { ink: 'deep', w: 2.2, p: 0.5, hand: 0.4 })
    const leaf = dense([[268, 238], [292, 226], [322, 230], [344, 246], [352, 268], [340, 262], [318, 250], [292, 246]], true, 4)
    coat(k, leaf, { color: C.deep, w: 7, angle: -30 })
    tint(k, dense([[268, 238], [292, 226], [322, 230], [344, 246], [318, 240], [292, 238]], true, 4), C.moss, { w: 5, p: 0.7, angle: 20 })
    k.pen(leaf, { closed: true, ink: 'deep', w: 2.3, p: 0.62, hand: 0.4 })
    k.pen([[268, 238], [300, 236], [330, 246], [352, 268]], { ink: 'deep', w: 2.1, p: 0.5, hand: 0.4 })
    for (const t of [0.25, 0.45, 0.65]) {
      const x = 268 + 84 * t
      const y = 238 + 30 * t * t
      k.pen([[x, y - 1], [x + 8, y - 10 + 10 * t]], { ink: 'deep', w: 2, p: 0.45, hand: 0.3 })
      k.pen([[x, y], [x + 7, y + 7]], { ink: 'deep', w: 2, p: 0.4, hand: 0.3 })
    }
    k.wax([[350, 268], [352, 274]], { color: C.ivory, w: 3, p: 0.9, hand: 0 })
  })
  for (const [x, y, s, f] of FROGS) frog(k, x, y - 2, s, f, R)
  const rock2 = dense([[-470, 300], [-460, 282], [-432, 274], [-404, 280], [-394, 298], [-420, 308]], true, 5)
  coat(k, rock2, { color: C.stone, w: 9, angle: 20 })
  tint(k, rock2, C.slate, { w: 7, p: 0.5, angle: -20, coverage: 0.6 })
  k.pen(rock2, { closed: true, ink: 'blue', w: 2.4, p: 0.55 })
  for (let i = 0; i < 30; i++) {
    const x = -880 + i * 60 + (R() - 0.5) * 40
    if (x > -500 && x < 280) continue
    const y = groundAt(x) + 16 + R() * 50
    if (R() < 0.5) horsetail(k, x, y, 40 + 60 * R(), { amp: 7, lean: -0.3 - 0.2 * R(), ink: 'deep', color: C.moss, stem: C.deep })
    else fern(k, x, y, 0.5 + 0.3 * R(), { amp: 8, lean: -0.6, spread: 1.8, colors: [C.deep, C.pine], zig: R() < 0.3 })
  }
  for (const [x, y, h] of [[-350, 236, 44], [-318, 240, 60], [-290, 238, 36]]) horsetail(k, x, y + 6, h, { amp: 7, lean: -0.32, ink: 'deep', color: C.moss, stem: C.deep })
  grassLine(k, nearTop.filter((p) => p[0] < -470 || p[0] > 420).map((p) => [p[0], p[1] + 12]), { h: 14, density: 0.7, colors: [C.deep, C.pine, C.moss], pen: 'blue' })
}

export function galeFern(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'galefern', x, y)
  const bend = o.bend ?? 0.26
  const N = 8
  const path = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    path.push([x - h * bend * Math.pow(t, 2.1) + Math.sin(t * 5 + R() * 6) * 2, y - h * t])
  }
  const tw = o.tw ?? clamp(h * 0.045, 7, 22)
  const J = path.map((p, i) => [p[0], p[1], tw * (1.25 - 0.45 * (i / N)), tw * (1.25 - 0.45 * (i / N))])
  const T = tube(J, { step: 5, capStart: false, capEnd: false })
  const top = path[N]
  const litRight = (o.light ?? 1) > 0
  const n = o.n ?? 13
  const fr = []
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const ang = lerp(-1.55, -3.95, u) + (R() - 0.5) * 0.22
    const len = h * (o.reach ?? 0.6) * (0.78 + 0.32 * R()) * (1 - 0.3 * Math.abs(u - 0.45))
    const curl = -(0.35 + 0.9 * (1 - u)) + (R() - 0.5) * 0.25
    fr.push({ ang, len, curl, u })
  }
  const leaf = (f, colors, lit) => {
    const mid = frond(k, top[0], top[1], f.len, f.ang, { curl: f.curl, R, colors, wide: o.wide ?? 0.19, pairs: clamp(Math.round(f.len / 10), 10, 22), stem: C.pine })
    if (lit) k.wax(mid.slice(2, 10).map((p) => [p[0], p[1] - 2]), { color: lit, w: 3, p: 0.75, hand: 0.4 })
    if (o.pen && R() < 0.45) k.pen(mid.slice(1, 11).map((p) => [p[0], p[1]]), { ink: 'deep', w: 2.2, p: 0.42, hand: 0.5 })
  }
  k.sway({ root: [x, y], height: h * 1.3, amp: o.amp ?? 16, phase: R() }, () => {
    for (let i = 1; i < n; i += 2) leaf(fr[i], [C.pine, GLOOM], null)
    coat(k, T.poly, { color: C.bark, w: tw * 0.7, angle: 75 })
    tint(k, litRight ? T.back : T.belly, GLOOM, { w: tw * 0.5, p: 0.75, angle: 70, coverage: 0.9 })
    tint(k, litRight ? T.cut(0.1, 0.95).belly : T.cut(0.1, 0.95).back, C.umber, { w: tw * 0.35, p: 0.55, angle: 80, coverage: 0.7 })
    k.hatch(litRight ? T.back : T.belly, { angle: 70, gap: 6, p: 0.4, w: 2.2, ink: 'blue', len: 30, coverage: 0.7 })
    const m = Math.round(h / 16)
    for (let i = 1; i < m; i++) {
      const p = T.pointAt(i / m + (R() - 0.5) * 0.02, 0)
      const w = tw * (1.1 - 0.4 * i / m)
      const c = [p[0] + (R() - 0.5) * w * 0.5, p[1]]
      k.wax([[c[0] - w * 0.4, c[1] + 2], [c[0], c[1] - 3], [c[0] + w * 0.4, c[1] + 2]], { color: GLOOM, w: 4, p: 0.55, hand: 0.4 })
      if (R() < 0.3) k.pen([[c[0] - w * 0.35, c[1] + 3], [c[0], c[1] - 2], [c[0] + w * 0.35, c[1] + 3]], { ink: 'blue', w: 2.1, p: 0.4, hand: 0.3 })
    }
    contour(k, T.top, { ink: 'blue', p: 0.55, run: 10, gap: 4 })
    contour(k, T.bot, { ink: 'blue', p: 0.5, run: 10, gap: 4 })
    for (let i = 0; i < n; i += 2) leaf(fr[i], fr[i].u < 0.45 ? [C.deep, C.moss] : [C.pine, C.deep], fr[i].u < 0.5 ? C.moss : null)
  })
  return top
}

export function front(k) {
  galeFern(k, -350, 380, 430, { bend: 0.24, amp: 18, light: 1, reach: 0.52, n: 13, pen: true, tw: 15 })
  galeFern(k, -640, 560, 380, { bend: 0.3, amp: 22, light: 1, reach: 0.56, n: 11 })
  galeFern(k, 660, 540, 800, { bend: 0.14, amp: 20, light: -1, reach: 0.3, n: 11, pen: true, tw: 22 })
  for (const [x, y, s] of [[-520, 600, 1.6], [-250, 590, 1.6], [440, 600, 1.7], [230, 610, 1.7], [-30, 680, 2.0], [700, 660, 2.2], [-700, 660, 2.2]]) {
    fern(k, x, y, s, { amp: 12, lean: -0.6, spread: 1.8, colors: [C.pine, GLOOM], n: 7 })
  }
  for (const [x, y, h] of [[-300, 600, 80], [320, 640, 90], [130, 720, 70]]) fiddlehead(k, x, y, h, { dir: -1, color: C.deep })
}
