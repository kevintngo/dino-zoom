import { C } from './palette.js'
import { clamp } from '../engine/rng.js'
import { dense, spline, ellipse, arc } from '../engine/geom.js'
import { tube, coat, tint, blinkAt } from './beast.js'

const SPINE = [
  [-92, -36, 1.5, 1.5],
  [-74, -46, 5, 6],
  [-54, -56, 11, 13],
  [-26, -62, 19, 22],
  [4, -63, 21, 25],
  [28, -58, 17, 20]
]
const FRILL = [
  [26, -48],
  [16, -70],
  [18, -92],
  [32, -106],
  [50, -106],
  [62, -92],
  [62, -72],
  [52, -54]
]
const FACE = [
  [44, -86],
  [62, -86],
  [80, -76],
  [94, -64],
  [102, -50],
  [97, -42],
  [84, -44],
  [64, -40],
  [48, -46],
  [40, -64]
]
const LEGS = [
  [[24, -40], [22, -20], [24, -1]],
  [[-30, -44], [-22, -22], [-28, -1]]
]

export function calf(ink, rig, o) {
  const s = o.s
  const [x0, y0] = o.at
  const d = o.flip ? -1 : 1
  const M = (q) => [x0 + d * (q[0] - x0), q[1]]
  const MM = (pts) => pts.map(M)
  const P = (p) => [x0 + d * p[0] * s, y0 + p[1] * s]
  const PP = (pts) => pts.map(P)
  const A = (cx, cy, r, a0, a1, n, ry) => MM(arc(x0 + cx * s, y0 + cy * s, r * s, a0, a1, n, ry * s))
  const lw = 2.3
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
  const par = o.parent === undefined ? 'root' : o.parent
  rig.bone('calf', { at: P([0, -50]), parent: par })
  rig.bone('calfHead', { parent: 'calf', at: P([30, -60]) })
  rig.bone('calfLid', { parent: 'calfHead', at: P([66, -70 - 6.8 - 1 / s]) })
  ink.bind(rig.rigid('calf'), () => {
    for (const L of LEGS) ink.wax(PP(L.map((p) => [p[0] + 8, p[1] - 1])), { color: C.umber, w: 13 * s, p: 1.1, hand: 0.3 })
    const T = tube(SPINE.map((p) => [x0 + p[0] * s, y0 + p[1] * s, p[2] * s, p[3] * s]), { step: 3, capStart: false })
    coat(ink, MM(T.poly), { color: C.sand, w: Math.max(5, 10 * s), angle: 14 })
    tint(ink, MM(T.back), C.clay, { w: Math.max(4, 8 * s), p: 0.85, angle: -20 })
    tint(ink, MM(T.belly), C.peach, { w: Math.max(4, 7 * s), p: 0.6, angle: 8 })
    for (let i = 0; i < 5; i++) {
      const a = M(T.pointAt(0.2 + i * 0.14, -0.6))
      ink.wax([[a[0] - 2, a[1]], [a[0] + 2, a[1] + 1]], { color: C.umber, w: 5 * s + 1, p: 0.85, hand: 0.2 })
    }
    pen(MM(T.top), { p: 0.6 })
    pen(MM(T.bot), { p: 0.5 })
    for (const L of LEGS) {
      const J = L.map((p) => [x0 + p[0] * s, y0 + p[1] * s])
      const Tl = tube(J.map((p, i) => [p[0], p[1], (9 - i * 1.4) * s, (9 - i * 1.4) * s]), { step: 3, capStart: true, capEnd: true })
      coat(ink, MM(Tl.poly), { color: C.sand, w: Math.max(4, 7 * s), angle: 70 })
      tint(ink, MM(Tl.cut(0, 0.5).poly), C.clay, { w: Math.max(3, 5 * s), p: 0.6, angle: 60 })
      pen(MM(Tl.cut(0.15, 1).bot), { p: 0.55 })
      for (let i = -1; i <= 1; i++) pen(A(L[2][0] + i * 3.6, L[2][1] + 0.4 / s, 2, Math.PI, TAU2, 4, 2.4), { w: 2, p: 0.5 })
    }
  })
  ink.bind(rig.rigid('calfHead'), () => {
    const frill = dense(PP(FRILL), true, 3)
    coat(ink, frill, { color: C.sand, w: Math.max(4, 8 * s), angle: 30 })
    tint(ink, dense(PP([[22, -70], [26, -90], [40, -100], [54, -92], [52, -72], [36, -60]]), true, 3), C.clay, { w: Math.max(3, 6 * s), p: 0.7, angle: -30 })
    ink.wax(PP([[34, -88], [42, -92]]), { color: C.marigold, w: 13 * s, p: 1.15, hand: 0.2 })
    for (let i = 0; i < 5; i++) {
      const a = (i / 4) * 1.9 - 2.5
      pen(A(40 + Math.cos(a) * 30, -76 + Math.sin(a) * 30, 4, a - 1.2, a + 1.2, 4, 3.4), { w: 2, p: 0.55 })
    }
    pen(spline(PP(FRILL.slice(1, 7)), false, 3), { p: 0.55 })
    const face = dense(PP(FACE), true, 3)
    coat(ink, face, { color: C.sand, w: Math.max(4, 8 * s), angle: 10 })
    tint(ink, dense(PP([[44, -86], [62, -86], [80, -76], [92, -64], [78, -64], [56, -70], [42, -72]]), true, 3), C.clay, { w: Math.max(3, 6 * s), p: 0.8, angle: -14 })
    tint(ink, dense(PP([[52, -48], [66, -42], [84, -44], [94, -50], [80, -54], [60, -56]]), true, 3), C.peach, { w: Math.max(3, 5 * s), p: 0.7 })
    ink.wax(PP([[94, -60], [101, -50], [97, -43]]), { color: C.ivory, w: 7 * s + 1, p: 1.1, hand: 0.2 })
    ink.wax(PP([[62, -84], [65, -91]]), { color: C.ivory, w: 6 * s + 1, p: 1.1, hand: 0.2 })
    ink.wax(PP([[84, -70], [87, -76]]), { color: C.ivory, w: 6 * s + 1, p: 1.1, hand: 0.2 })
    pen(spline(PP([[44, -86], [62, -86], [80, -76], [94, -64], [102, -50], [97, -42], [84, -44], [64, -40], [48, -46]]), false, 3), { p: 0.62 })
    pen(PP([[86, -46], [96, -47]]), { w: 2, p: 0.45 })
    const e = P([66, -70])
    ink.dot(e[0], e[1], 5.6 * s + 1, { tool: 'wax', color: C.marigold, p: 1.15 })
    ink.dot(e[0] + d * 0.6, e[1], 3 * s + 0.8, { ink: 'night', p: 0.95 })
    ink.pen([[e[0] + d * 1.2 * s, e[1] - 2.6 * s], [e[0] + d * 2.6 * s, e[1] - 3.6 * s]], { ink: 'white', w: 2.2, p: 1, hand: 0 })
    ink.ellipse(e[0], e[1], 6.6 * s + 1, 6 * s + 1, { ink: 'blue', w: 2, p: 0.6, n: 12 })
    for (const [fx, fy] of [[60, -58], [66, -56], [72, -58]]) ink.dot(...P([fx, fy]), 1.2, { ink: 'blue', p: 0.9, boil: 0.1 })
  })
  ink.bind(rig.rigid('calfLid'), () => {
    const e = P([66, -70])
    const r = 6.6 * s + 1
    const lid = [...arc(e[0], e[1], r * 1.1, Math.PI, Math.PI * 2, 8, r), [e[0] + r * 1.1, e[1] + 1], [e[0] - r * 1.1, e[1] + 1]]
    coat(ink, lid, { color: C.clay, w: Math.max(3, r * 0.6), angle: 0 })
    pen([[e[0] - r, e[1] + 1], [e[0], e[1] + 2], [e[0] + r, e[1] + 1]], { w: 2, p: 0.6 })
  })
  rig.set('calfLid', { sy: 0.02 })
  return {
    pose(t, q = {}) {
      rig.set('calf', { tx: d * (q.peek ?? 0) })
      rig.set('calfHead', { rot: d * (q.tilt ?? 0) })
      rig.set('calfLid', { sy: 0.02 + 0.98 * clamp(Math.max(q.blink ?? 0, blinkAt(t, 3.3, 2.1))) })
    }
  }
}

const TAU2 = Math.PI * 2
