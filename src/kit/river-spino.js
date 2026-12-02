import { C } from './palette.js'
import { rng, lerp } from '../engine/rng.js'
import { dense, ellipse, spline } from '../engine/geom.js'
import { tube, coat, tint, stripes, eye, spineRig, scaleSpec } from './beast.js'
import { clipY, limbShape } from './river-mangrove.js'

const SPINE = [
  [-340, 4, 2, 2],
  [-280, 0, 8, 7],
  [-214, -5, 14, 13],
  [-146, -10, 22, 21],
  [-74, -14, 31, 30],
  [0, -17, 39, 40],
  [64, -20, 42, 42],
  [124, -22, 37, 37],
  [162, -44, 26, 28],
  [190, -78, 21, 22],
  [206, -106, 17, 17]
]
const HIP = 5
const HEAD = [206, -106]
const TILT = 0.5
const SKULL = [
  [-6, -15],
  [6, -21],
  [18, -24],
  [30, -22],
  [42, -17],
  [54, -15],
  [66, -12],
  [84, -9],
  [100, -8],
  [110, -8],
  [118, -5],
  [123, 0],
  [120, 6],
  [111, 7],
  [104, 3],
  [92, 4],
  [72, 6],
  [50, 8],
  [28, 11],
  [8, 14],
  [-6, 8]
]
const JAW = [
  [6, 11],
  [28, 12],
  [52, 9],
  [78, 7],
  [100, 6],
  [110, 6],
  [118, 7],
  [121, 10],
  [116, 13],
  [100, 13],
  [76, 15],
  [50, 18],
  [26, 22],
  [8, 20]
]
const SAIL_X = [-48, 156]
const SAIL_H = [
  [0, 4],
  [0.04, 52],
  [0.14, 112],
  [0.28, 146],
  [0.44, 158],
  [0.6, 152],
  [0.74, 128],
  [0.87, 82],
  [0.96, 30],
  [1, 4]
]
const sailH = (u) => {
  for (let i = 1; i < SAIL_H.length; i++) {
    if (u <= SAIL_H[i][0]) {
      const a = SAIL_H[i - 1]
      const b = SAIL_H[i]
      const t = (u - a[0]) / (b[0] - a[0])
      const k = t * t * (3 - 2 * t)
      return a[1] + (b[1] - a[1]) * (0.5 * t + 0.5 * k)
    }
  }
  return 0
}
const backY = (x) => (x < 0 ? -50 + (x / -74) * 7 : x < 64 ? -50 - (x / 64) * 6 : -56 + ((x - 64) / 60) * 3) + 4
const FIN = [
  [-60, -40],
  [-96, -58],
  [-146, -76],
  [-204, -80],
  [-254, -68],
  [-296, -42],
  [-324, -16],
  [-338, 2]
]
const ARM = [[128, -6], [150, 14], [180, 0], [190, -2]]

export function spinosaurus(S, name, o = {}) {
  const s = o.s ?? 1
  const wl = o.wl ?? 14
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const J = scaleSpec(SPINE, s)
  const hb = P(HEAD)
  const H = (p) => {
    const c = Math.cos(TILT)
    const n = Math.sin(TILT)
    return [hb[0] + (p[0] * c - p[1] * n) * s, hb[1] + (p[0] * n + p[1] * c) * s]
  }
  const HH = (pts) => pts.map(H)
  const W = wl * s
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1.1 })
  ink.boilPen = 0.35
  ink.boilWax = 0.18
  const lw = o.lw ?? 2.6
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: hb })
  rig.bone('jaw', { parent: 'head', at: H([8, 10]) })
  rig.bone('armF', { parent: 'back1', at: P([ARM[0][0] + 8, ARM[0][1] - 3]) })
  rig.bone('foreF', { parent: 'armF', at: P([ARM[1][0] + 8, ARM[1][1] - 3]) })
  rig.bone('armN', { parent: 'back1', at: P(ARM[0]) })
  rig.bone('foreN', { parent: 'armN', at: P(ARM[1]) })
  const T = tube(J, { step: 5 * s, capStart: false })
  const sailBind = rig.along([J[HIP - 2], J[HIP - 1], J[HIP], J[HIP + 1], J[HIP + 2]].map((j) => [j[0], j[1]]), ['tail1', 'tail0', 'back0', 'back1'], 0.4)
  const sailT = []
  for (let i = 0; i <= 40; i++) {
    const u = i / 40
    const x = lerp(SAIL_X[0], SAIL_X[1], u)
    sailT.push(P([x - sailH(u) * 0.08, backY(x) - sailH(u)]))
  }
  const sailBase = []
  for (let i = 10; i >= 0; i--) {
    const x = lerp(SAIL_X[0], SAIL_X[1], i / 10)
    sailBase.push(P([x, backY(x) + 14]))
  }
  const sailPoly = [...sailT, ...sailBase]
  const finT = dense(PP(FIN), false, 6)
  const finBase = PP([[-330, 4], [-280, 0], [-214, -10], [-146, -22], [-74, -34], [-60, -30]])
  const finPoly = [...finT, ...finBase]
  const col = { base: C.sand, back: C.umber, flank: C.clay, belly: C.ivory, dark: C.bark, ...(o.colors ?? {}) }
  const R = rng(name, 'spino')

  for (let i = 0; i < 7; i++) {
    const y = W + (4 + i * 7) * s
    let x = (-330 + R() * 30) * s
    while (x < 180 * s) {
      const len = (50 + R() * 110) * s
      const e = Math.min(180 * s, x + len)
      ink.wax([[x, y], [(x + e) / 2, y + (R() - 0.5) * 3 * s], [e, y + (R() - 0.5) * 2 * s]], { color: i < 3 ? C.bark : C.umber, w: (5 + R() * 4) * s, p: (0.62 - i * 0.07) * (0.8 + 0.3 * R()), hand: 1.2 })
      x = e + (10 + R() * 30) * s
    }
  }
  const base = W - (-46)
  for (let i = 0; i < 16; i++) {
    const hh = i * 10 + 4
    const y = W + (base + hh) * s
    const fade = 1 - i / 17
    let xa = Infinity
    let xb = -Infinity
    for (let j = 0; j <= 40; j++) {
      const u = j / 40
      if (sailH(u) >= hh) {
        const x = lerp(SAIL_X[0], SAIL_X[1], u) - hh * 0.08
        xa = Math.min(xa, x)
        xb = Math.max(xb, x)
      }
    }
    if (xa > xb) continue
    let x = xa - 10 + R() * 10
    while (x < xb + 10) {
      const len = 40 + R() * 90
      const e = Math.min(xb + 10, x + len)
      const c = R() < 0.12 ? C.navy : hh > 70 ? (R() < 0.7 ? C.tangerine : C.marigold) : R() < 0.5 ? C.marigold : C.tangerine
      const m = (x + e) / 2
      ink.wax([[x * s, y], [lerp(x, m, 0.5) * s, y - 1.5 * s], [m * s, y + (R() - 0.5) * 3 * s], [lerp(m, e, 0.5) * s, y + 1.5 * s], [e * s, y + (R() - 0.5) * 2 * s]], { color: c, w: (6 + R() * 4) * s, p: 0.5 * fade * (0.8 + 0.3 * R()), hand: 1.3 })
      x = e + 4 + R() * 16
    }
  }

  ink.bind(sp.bind, () => {
    coat(ink, finPoly, { color: C.sand, w: 10 * s, angle: 80 })
    tint(ink, finPoly, C.umber, { w: 9 * s, p: 0.9, angle: 76, register: 0.1 })
    tint(ink, dense(PP([[-84, -46], [-146, -68], [-204, -72], [-252, -60], [-292, -36], [-250, -34], [-180, -38], [-110, -40]]), true, 6), C.clay, { w: 8 * s, p: 0.85, angle: 70, register: 0.1 })
    ink.wax(finT.slice(1, -1).map((p) => [p[0], p[1] + 3 * s]), { color: C.tangerine, w: 4 * s, p: 0.8, hand: 0.4 })
    for (let i = 0; i < 12; i++) {
      const u = (i + 0.5) / 12
      const a = finT[Math.round(u * (finT.length - 1))]
      const bx = lerp(-70, -332, u) * s
      const by = lerp(-34, 2, u) * s
      ink.wax([[bx, by], [lerp(bx, a[0], 0.5) - 3 * s, lerp(by, a[1], 0.5)], a], { color: C.bark, w: 3.4 * s, p: 0.85, hand: 0.4 })
    }
    const edge = [finT[0]]
    for (let i = 2; i < finT.length; i += 2) edge.push([finT[i - 1][0], finT[i - 1][1] + 2.5 * s], finT[i])
    pen(edge, { p: 0.6 })
  })

  ink.bind(rig.rigid('armF'), () => {
    const sh = limbShape(spline(PP(ARM.slice(0, 2)).map((p) => [p[0] + 8 * s, p[1] - 3 * s]), false, 4), 16 * s, 12 * s)
    coat(ink, sh.poly, { color: C.umber, w: 8 * s, angle: 60 })
    pen(sh.L, { p: 0.5 })
  })
  ink.bind(rig.rigid('foreF'), () => {
    const pts = PP(ARM.slice(1)).map((p) => [p[0] + 8 * s, p[1] - 3 * s])
    const sh = limbShape(spline(pts, false, 4), 12 * s, 8 * s)
    coat(ink, sh.poly, { color: C.umber, w: 7 * s, angle: 0 })
    pen(sh.L, { p: 0.5 })
    claws(ink, pts[2], s, pen, 0.5)
  })

  ink.bind(sailBind, () => {
    coat(ink, sailPoly, { color: C.butter, w: 14 * s, angle: 84 })
    tint(ink, sailPoly, C.marigold, { w: 12 * s, p: 0.95, angle: 86, register: 0.1 })
    const ragged = []
    for (let i = 0; i <= 20; i++) {
      const u = i / 20
      const x = lerp(SAIL_X[0], SAIL_X[1], u)
      ragged.push(P([x - sailH(u) * 0.03, backY(x) - sailH(u) * (0.42 + 0.08 * Math.sin(i * 1.7))]))
    }
    tint(ink, [...sailT, ...ragged.slice().reverse()], C.tangerine, { w: 11 * s, p: 1, angle: 82, register: 0.12 })
    tint(ink, [...sailT.slice(6, 34), ...ragged.slice(3, 17).reverse().map((p) => [p[0], p[1] - 40 * s])], C.tangerine, { w: 9 * s, p: 0.8, angle: -76, register: 0.12, coverage: 0.8 })
    tint(ink, [...ragged.map((p) => [p[0], p[1] + 30 * s]), ...sailBase.slice().reverse()].reverse(), C.clay, { w: 9 * s, p: 0.45, angle: 80, register: 0.12, coverage: 0.7 })
    const nb = 11
    const tips = []
    for (let i = 0; i < nb; i++) {
      const u = (i + 0.5 + (R() - 0.5) * 0.3) / nb
      const x = lerp(SAIL_X[0], SAIL_X[1], u)
      const h = sailH(u)
      const base = P([x, backY(x) + 6])
      const tip = P([x - h * 0.08, backY(x) - h - 5])
      tips.push(tip)
      ink.wax([base, [lerp(base[0], tip[0], 0.5) + (R() - 0.5) * 2 * s, lerp(base[1], tip[1], 0.5)], tip], { color: C.navy, w: (4 - 1.2 * Math.abs(u - 0.45)) * s, p: 0.75 + 0.2 * R(), hand: 0.5 })
    }
    ink.wax(sailT.map((p) => [p[0], p[1] + 5 * s]), { color: C.butter, w: 6 * s, p: 0.95, hand: 0.4 })
    const edge = [sailT[0]]
    for (let i = 0; i < tips.length; i++) {
      const a = edge[edge.length - 1]
      const b = tips[i]
      edge.push([lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5) + 4 * s], b)
    }
    const L = sailT.length - 1
    edge.push([lerp(tips[tips.length - 1][0], sailT[L][0], 0.5), lerp(tips[tips.length - 1][1], sailT[L][1], 0.5) + 3 * s], sailT[L])
    pen(edge, { p: 0.66 })

  })

  ink.bind(sp.bind, () => {
    const above = clipY(T.poly, W, 'above')
    const below = clipY(T.poly, W, 'below')
    ink.scribble(below, { color: C.teal, w: 12 * s, p: 0.5, angle: 6, register: 0.2 })
    ink.scribble(below, { color: C.umber, w: 10 * s, p: 0.3, angle: -6, register: 0.2, coverage: 0.7 })
    coat(ink, above, { color: col.base, w: 12 * s, angle: 18 })
    tint(ink, clipY(T.back, W, 'above'), col.back, { w: 10 * s, p: 0.95, angle: -24 })
    tint(ink, clipY(T.cut(0.18, 0.86).poly, W, 'above'), col.flank, { w: 9 * s, p: 0.55, angle: 30, coverage: 0.8 })
    tint(ink, clipY(T.cut(0.74, 1).belly, W, 'above'), C.sand, { w: 7 * s, p: 0.8, angle: 10 })
    tint(ink, clipY(T.cut(0.8, 1).belly, W, 'above'), C.clay, { w: 6 * s, p: 0.45, angle: -20, coverage: 0.7 })
    stripes(ink, T, { color: col.dark, n: 14, from: 0.06, to: 0.74, w: 6 * s, p: 0.9, reach: -0.35 })
    const topLine = T.top.filter((p) => p[1] < W)
    ink.wax(topLine.slice(Math.round(topLine.length * 0.72)).map((p) => [p[0] - 1 * s, p[1] + 3 * s]), { color: C.butter, w: 4.4 * s, p: 0.85, hand: 0.4 })
    pen(T.top.slice(Math.round(T.top.length * 0.73)), { p: 0.66 })
    const neck = T.bot.slice(Math.round(T.bot.length * 0.8)).filter((p) => p[1] < W - 2)
    if (neck.length > 2) pen(neck, { p: 0.6 })
    for (let i = 0; i < 18; i++) {
      const t = 0.1 + R() * 0.6
      const p = T.pointAt(t, -0.4 - R() * 0.4)
      if (p[1] < W - 3) ink.dot(p[0], p[1], 0.8 + R() * 0.6, { ink: 'sepia' })
    }
  })

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(HH(JAW), true, 4)
    coat(ink, jaw, { color: C.sand, w: 6 * s, angle: 4 })
    tint(ink, HH([[10, 16], [60, 14], [116, 10], [100, 14], [50, 18], [12, 20]]), C.clay, { w: 5 * s, p: 0.6, angle: 2 })
    pen(dense(HH(JAW.slice(7)), false, 4).concat(dense(HH([[116, 13], [100, 13], [76, 15], [50, 18], [26, 22], [8, 20]]), false, 4)), { p: 0.6 })
    for (let i = 0; i < 7; i++) {
      const x = 40 + i * 11
      const a = H([x - 2, 9])
      const b = H([x, 4.5])
      const c = H([x + 2, 9])
      ink.wax([a, b, c], { color: C.ivory, w: 2.6 * s, p: 1, hand: 0 })
      pen([a, b, c], { w: 2, p: 0.5, hand: 0 })
    }
  })

  ink.bind(rig.rigid('head'), () => {
    const sk = dense(HH(SKULL), true, 4)
    coat(ink, sk, { color: col.base, w: 9 * s, angle: 14 })
    tint(ink, HH([[-4, -14], [8, -20], [30, -22], [56, -14], [100, -8], [118, -4], [100, -2], [60, -4], [24, -6], [0, -4]]), col.back, { w: 7 * s, p: 0.9, angle: -10 })
    tint(ink, HH([[50, -2], [100, -1], [119, 2], [112, 6], [90, 4], [60, 5]]), C.clay, { w: 5 * s, p: 0.6, angle: 4 })
    ink.wax(HH([[-4, -16], [8, -22], [20, -25], [32, -22], [44, -17], [66, -13], [96, -9], [114, -7]]), { color: C.butter, w: 3.6 * s, p: 0.8, hand: 0.3 })
    pen(sk, { closed: true, p: 0.66 })
    pen(HH([[30, 10], [52, 7.5], [74, 5.5], [94, 4], [104, 3]]), { p: 0.5 })
    ink.wax(HH([[56, -12], [62, -13]]), { color: C.bark, w: 3 * s, p: 1, hand: 0 })
    pen(HH([[55, -12], [63, -13.5]]), { w: 2.2, p: 0.7, hand: 0 })
    for (let i = 0; i < 8; i++) {
      const x = 34 + i * 10.5
      const y = 6 - x * 0.025
      const a = H([x - 2.4, y])
      const b = H([x, y + 6])
      const c = H([x + 2.4, y])
      ink.wax([a, b, c], { color: C.ivory, w: 2.8 * s, p: 1, hand: 0 })
      pen([a, b, c], { w: 2, p: 0.5, hand: 0 })
    }
    for (const [x, y] of [[113, 6], [119, 5]]) {
      ink.wax([H([x - 2.5, y]), H([x, y + 8]), H([x + 2.5, y])], { color: C.ivory, w: 3 * s, p: 1, hand: 0 })
      pen([H([x - 2.5, y]), H([x, y + 8]), H([x + 2.5, y])], { w: 2.1, p: 0.55, hand: 0 })
    }
    ink.hatch(HH([[0, 2], [30, 4], [30, 11], [6, 13]]), { angle: 50, gap: 4, p: 0.4, w: 2, ink: 'blue', len: 14 })
    pen(HH([[14, -22], [24, -27], [36, -22]]), { w: 2.4, p: 0.6 })
  })
  const look = eye(ink, rig, { at: H([24, -12]), r: 5.8 * s, skin: col.back, iris: C.marigold, slit: true, pupilR: 0.7, lw: 2.4 })

  ink.bind(rig.rigid('armN'), () => {
    const sh = limbShape(spline(PP(ARM.slice(0, 2)), false, 4), 22 * s, 15 * s)
    coat(ink, sh.poly, { color: col.base, w: 8 * s, angle: 60 })
    tint(ink, sh.poly, col.back, { w: 7 * s, p: 0.7, angle: 50 })
    pen(sh.L, { p: 0.6 })
    pen(sh.R, { p: 0.6 })
  })
  ink.bind(rig.rigid('foreN'), () => {
    const pts = PP(ARM.slice(1))
    const sh = limbShape(spline(pts, false, 4), 15 * s, 10 * s)
    coat(ink, sh.poly, { color: col.base, w: 7 * s, angle: 0 })
    tint(ink, sh.poly, col.back, { w: 6 * s, p: 0.6, angle: 10 })
    pen(sh.L, { p: 0.6 })
    pen(sh.R, { p: 0.55 })
    claws(ink, pts[2], s, pen, 0.66)
  })

  ink.bind(sp.bind, () => {
    const x0 = -330 * s
    const x1 = 170 * s
    for (let i = 0; i < 34; i++) {
      const a = lerp(x0, x1, (i + R()) / 34)
      const len = (16 + R() * 34) * s
      const y = W + 2 * s + (R() - 0.7) * 10 * s
      ink.wax([[a, y], [a + len * 0.5, y - (1 + R() * 2) * s], [a + len, y + (R() - 0.5) * 2]], { color: R.pick([C.lagoon, C.teal, C.lagoon, C.mist, C.teal]), w: (6 + R() * 4) * s, p: 1, hand: 1 })
    }
    for (let i = 0; i < 9; i++) {
      const a = lerp(x0, x1, R())
      const len = (14 + R() * 26) * s
      ink.wax([[a, W - 1.5 * s], [a + len, W - 1.5 * s + (R() - 0.5) * 1.5]], { color: R() < 0.6 ? C.ivory : C.butter, w: 3.4 * s, p: 0.9, hand: 0.3 })
    }
    for (let i = 0; i < 6; i++) {
      const a = lerp(x0 + 40 * s, x1, R())
      const len = (20 + R() * 30) * s
      ink.pen([[a, W + 3 * s], [a + len * 0.5, W + 3.6 * s], [a + len, W + 3 * s]], { ink: 'light', w: 2, p: 0.38, hand: 0.6 })
    }
  })

  const st = { x: o.x ?? 0, y: o.y ?? 0, s, wl: W }
  const tipLocal = H([121, 2])
  const jawLocal = H([110, 10])
  return {
    ink,
    rig,
    layer,
    look,
    state: st,
    tip: () => rig.point('head', tipLocal),
    nose: () => rig.point('head', H([100, -8])),
    mouth: () => rig.point('jaw', jawLocal),
    headAt: (p) => rig.point('head', H(p)),
    jawAt: (p) => rig.point('jaw', H(p)),
    tail: sp.tail,
    back: sp.back
  }
}

function claws(ink, at, s, pen, p) {
  const pad = ellipse(at[0] + 3 * s, at[1] + 1 * s, 7 * s, 5 * s, 10)
  coat(ink, pad, { color: C.umber, w: 4 * s })
  for (let i = 0; i < 3; i++) {
    const a = [at[0] + (4 + i * 3) * s, at[1] + (i - 1) * 3 * s]
    const L = (i === 0 ? 20 : 13) * s
    const pts = [a, [a[0] + L * 0.55, a[1] - L * 0.05], [a[0] + L * 0.85, a[1] + L * 0.4], [a[0] + L * 0.6, a[1] + L * 0.85]]
    ink.wax(pts, { color: C.ivory, w: (i === 0 ? 4.6 : 3.6) * s, p: 1.05, hand: 0.2 })
    pen(pts, { w: 2.3, p, hand: 0.2 })
  }
}
