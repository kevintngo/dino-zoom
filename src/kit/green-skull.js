import { C } from './palette.js'
import { rng, TAU, lerp, clamp } from '../engine/rng.js'
import { dense, arc } from '../engine/geom.js'
import { coat, tint } from './beast.js'
import { clump, FRESH } from './green-ferns.js'

const OUT = [
  [0.01, 0.1],
  [-0.01, -0.12],
  [0.02, -0.36],
  [0.07, -0.46],
  [0.15, -0.5],
  [0.235, -0.485],
  [0.3, -0.45],
  [0.42, -0.415],
  [0.55, -0.385],
  [0.68, -0.355],
  [0.8, -0.325],
  [0.9, -0.29],
  [0.96, -0.245],
  [0.995, -0.17],
  [1.0, -0.08],
  [0.985, 0.0],
  [0.86, 0.022],
  [0.72, 0.038],
  [0.56, 0.052],
  [0.42, 0.066],
  [0.32, 0.085],
  [0.22, 0.13],
  [0.12, 0.165]
]
const TEMPORAL = [
  [0.045, -0.28],
  [0.09, -0.335],
  [0.127, -0.285],
  [0.127, -0.15],
  [0.1, -0.05],
  [0.062, -0.05],
  [0.04, -0.15]
]
const ORBIT = [
  [0.17, -0.41],
  [0.212, -0.432],
  [0.252, -0.4],
  [0.248, -0.33],
  [0.224, -0.255],
  [0.207, -0.19],
  [0.192, -0.255],
  [0.174, -0.33]
]
const ANTORB = [
  [0.335, -0.28],
  [0.42, -0.31],
  [0.505, -0.27],
  [0.56, -0.195],
  [0.548, -0.12],
  [0.46, -0.1],
  [0.37, -0.12],
  [0.33, -0.19]
]
const MAXF = [
  [0.62, -0.2],
  [0.66, -0.205],
  [0.668, -0.162],
  [0.628, -0.156]
]
const NARIS = [
  [0.9, -0.175],
  [0.948, -0.16],
  [0.952, -0.122],
  [0.91, -0.128]
]

export function mossySkull(k, x, y, L, o = {}) {
  const R = rng('green-skull')
  const P = (q) => [x + q[0] * L, y + q[1] * L]
  const PP = (pts) => pts.map(P)
  const lw = 2.5
  const jaw = dense(PP([[0.06, 0.12], [0.2, 0.1], [0.36, 0.075], [0.55, 0.05], [0.75, 0.03], [0.95, 0.01], [0.97, 0.06], [0.9, 0.11], [0.7, 0.16], [0.45, 0.2], [0.22, 0.22], [0.04, 0.2], [-0.04, 0.16]]), true, 5)
  coat(k, jaw, { color: C.sand, w: 12, angle: 10, inset: 3 })
  tint(k, jaw, C.stone, { w: 9, p: 0.6, angle: -10 })
  k.pen(dense(PP([[0.97, 0.06], [0.9, 0.11], [0.7, 0.16], [0.45, 0.2], [0.22, 0.22]]), false, 6), { ink: 'blue', w: lw, p: 0.6 })
  for (let i = 0; i < 7; i++) {
    const u = 0.5 + i * 0.065
    const base = P([u, lerp(0.07, 0.03, (u - 0.5) / 0.45)])
    const len = L * 0.045
    const tooth = [[base[0] - 4, base[1]], [base[0] - 1, base[1] - len], [base[0] + 4, base[1]]]
    coat(k, tooth, { color: C.ivory, w: 3, angle: 80, inset: 0 })
    k.pen(tooth, { ink: 'sepia', w: 2, p: 0.45, hand: 0.2 })
  }
  const out = dense(PP(OUT), true, 6)
  coat(k, out, { color: C.ivory, w: 16, angle: 20, inset: 4 })
  coat(k, out, { color: C.ivory, w: 12, angle: -40, inset: 3 })
  tint(k, dense(PP([[0.02, -0.06], [0.04, -0.22], [0.3, -0.06], [0.6, -0.05], [0.98, -0.03], [0.97, 0], [0.56, 0.05], [0.2, 0.15], [0.03, 0.12]]), true, 6), C.stone, { w: 12, p: 0.6, angle: -14, coverage: 0.9 })
  tint(k, dense(PP([[0.06, -0.45], [0.3, -0.44], [0.6, -0.37], [0.97, -0.24], [0.98, -0.1], [0.7, -0.27], [0.4, -0.36], [0.1, -0.38]]), true, 6), C.sand, { w: 10, p: 0.7, angle: 10, coverage: 0.9 })
  tint(k, dense(PP([[0.6, -0.1], [0.9, -0.14], [0.98, -0.04], [0.86, 0.01], [0.6, 0.03]]), true, 6), C.sand, { w: 8, p: 0.5, angle: -10, coverage: 0.8 })
  tint(k, dense(PP([[0.0, -0.06], [0.02, -0.3], [0.04, 0.12], [0.0, 0.08]]), true, 5), C.stone, { w: 8, p: 0.7, angle: 80 })
  const hole = (pts, kind) => {
    const poly = dense(PP(pts), true, 4)
    if (kind === 'green') {
      coat(k, poly, { color: C.pine, w: 8, angle: 70 })
      tint(k, poly, C.deep, { w: 6, p: 0.6, angle: 20, register: 0.2, coverage: 0.7 })
      k.wax(poly.slice(0, Math.floor(poly.length * 0.5)).map((q) => [q[0], q[1] + 4]), { color: C.bark, w: 7, p: 0.75, hand: 0.4 })
    } else {
      coat(k, poly, { color: kind === 'deep' ? C.bark : C.umber, w: 8, angle: 70 })
      tint(k, poly, C.bark, { w: 6, p: 0.6, angle: 30, coverage: 0.8, register: 0.2 })
    }
    k.pen(poly, { closed: true, ink: 'blue', w: lw, p: 0.62 })
    k.wax(poly.slice(Math.floor(poly.length * 0.5)).map((q) => [q[0], q[1] - 3]), { color: C.sand, w: 4, p: 0.8, hand: 0.4 })
    return poly
  }
  hole(TEMPORAL, 'deep')
  const orbit = hole(ORBIT, 'deep')
  hole(ANTORB, 'green')
  hole(MAXF, 'dark')
  hole(NARIS, 'deep')
  const ag = P([0.45, -0.12])
  clump(k, ag[0], ag[1], 0.17, { colors: [C.leaf, FRESH], back: [C.deep, C.deep], n: 5, amp: 2, curls: 1 })
  const gap = dense(PP([[0.36, 0.06], [0.56, 0.045], [0.76, 0.03], [0.97, 0.008], [0.96, 0.04], [0.74, 0.062], [0.54, 0.078], [0.36, 0.094]]), true, 5)
  coat(k, gap, { color: C.bark, w: 6, angle: 4, inset: 0.5 })
  tint(k, gap, C.black, { w: 5, p: 0.6, angle: 0 })
  for (let i = 0; i < 10; i++) {
    const u = 0.4 + i * 0.062
    if (i === 3 || i === 7) continue
    const base = P([u, lerp(0.068, 0.0, (u - 0.4) / 0.58) - 0.008])
    const len = L * (0.055 + 0.03 * Math.abs(Math.sin(i * 1.7)) + (i > 1 && i < 6 ? 0.02 : 0))
    const tw = L * 0.024
    const tooth = [[base[0] - tw, base[1]], [base[0] - tw * 0.6, base[1] + len * 0.6], [base[0] - tw * 0.1, base[1] + len], [base[0] + tw * 0.8, base[1] + len * 0.45], [base[0] + tw, base[1]]]
    coat(k, tooth, { color: C.ivory, w: 4, angle: 80, inset: 0.5 })
    tint(k, tooth.slice(2), C.sand, { w: 3, p: 0.55 })
    k.pen(tooth.slice(0, 4), { ink: 'sepia', w: 2.1, p: 0.55, hand: 0.3 })
  }
  k.pen(dense(PP(OUT.slice(0, 4)), false, 6), { ink: 'blue', w: lw, p: 0.6 })
  k.pen(dense(PP(OUT.slice(9, 16)), false, 6), { ink: 'blue', w: lw, p: 0.66 })
  k.pen(dense(PP([[0.985, 0.0], [0.86, 0.022], [0.72, 0.038], [0.56, 0.052], [0.42, 0.066]]), false, 6), { ink: 'blue', w: lw, p: 0.6 })
  k.pen(dense(PP([[0.36, -0.36], [0.5, -0.33], [0.64, -0.3], [0.78, -0.27], [0.9, -0.235]]), false, 6), { ink: 'sepia', w: 2.1, p: 0.45, hand: 0.6 })
  for (const c of [[[0.3, -0.45], [0.34, -0.38], [0.33, -0.32]], [[0.62, -0.32], [0.6, -0.25], [0.63, -0.2]], [[0.78, -0.27], [0.8, -0.16], [0.77, -0.08]], [[0.14, -0.06], [0.2, 0.0], [0.28, 0.05]], [[0.36, -0.06], [0.42, -0.02], [0.5, 0.0]]]) k.pen(PP(c), { ink: 'sepia', w: 2.1, p: 0.55, hand: 0.6 })
  k.hatch(dense(PP([[0.02, -0.02], [0.2, -0.06], [0.3, 0.0], [0.3, 0.09], [0.12, 0.16], [0.03, 0.1]]), true, 6), { angle: 60, gap: 6, p: 0.36, w: 2.1, ink: 'light', len: 14 })
  k.pen(PP([[0.23, -0.49], [0.26, -0.515], [0.29, -0.47]]), { ink: 'blue', w: lw, p: 0.6 })
  const ridge = PP([[0.0, -0.3], [0.03, -0.38], [0.07, -0.47], [0.15, -0.51], [0.235, -0.495], [0.3, -0.46], [0.42, -0.425], [0.55, -0.395], [0.68, -0.365], [0.78, -0.338]])
  const cap = []
  for (let i = 0; i < ridge.length; i++) cap.push([ridge[i][0], ridge[i][1] - 8 - 5 * Math.sin(i * 2.1)])
  for (let i = ridge.length - 1; i >= 0; i--) cap.push([ridge[i][0] + 4, ridge[i][1] + 14 + 10 * Math.abs(Math.sin(i * 1.3)) * (i < 8 ? 1 : 0.3)])
  const capPoly = dense(cap, true, 6)
  coat(k, capPoly, { color: C.moss, w: 9, angle: 10 })
  tint(k, capPoly, FRESH, { w: 7, p: 0.8, angle: -20 })
  tint(k, capPoly, C.deep, { w: 6, p: 0.5, angle: 60, coverage: 0.6 })
  for (let i = 0; i < 26; i++) {
    const t = R()
    const q = ridge[Math.floor(t * (ridge.length - 1))]
    k.wax([[q[0] + (R() - 0.5) * 20, q[1] - 4], [q[0] + (R() - 0.5) * 24, q[1] - 10 - R() * 8]], { color: R.pick([FRESH, C.leaf, C.moss, C.butter]), w: 3.5 + R() * 2.5, p: 0.9, hand: 0.4 })
  }
  for (let i = 0; i < 10; i++) {
    const q = P([0.08 + R() * 0.8, lerp(-0.32, -0.05, R())])
    k.dot(q[0], q[1], 2 + R() * 2.5, { tool: 'wax', color: R.pick([C.butter, C.peach, C.sand]), p: 0.8 })
  }
  for (let i = 0; i < ridge.length - 2; i += 3) k.pen(ridge.slice(i, i + 3).map((q) => [q[0], q[1] - 10]), { ink: 'deep', w: 2.2, p: 0.42, hand: 0.7 })
  const sprouts = o.sprouts ?? [[0.08, -0.47, 0.24], [0.42, -0.42, 0.15], [0.7, -0.31, 0.12], [0.09, -0.12, 0.12]]
  for (const [u, v, s] of sprouts) {
    const q = P([u, v])
    clump(k, q[0], q[1], s, { colors: [C.leaf, FRESH], back: [C.deep, C.leaf], n: 5, amp: 2, zig: s < 0.15, curls: 1 })
  }
  for (const [u, v, c] of [[0.34, -0.45, C.ivory], [0.56, -0.4, C.butter], [0.74, -0.36, C.ivory], [0.26, -0.5, C.peach]]) {
    const q = P([u, v])
    const h = 14 + R() * 10
    k.wax([q, [q[0] + 2, q[1] - h * 0.5], [q[0] + 1, q[1] - h]], { color: C.deep, w: 2.6, p: 0.9, hand: 0.3 })
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU
      k.dot(q[0] + 1 + Math.cos(a) * 3.4, q[1] - h + Math.sin(a) * 2.8, 2.6, { tool: 'wax', color: c, p: 1.1 })
    }
    k.dot(q[0] + 1, q[1] - h, 1.6, { tool: 'wax', color: C.marigold, p: 1.1 })
  }
  return { orbit: P([0.212, -0.33]), top: (u) => P([u, lerp(-0.5, -0.3, clamp((u - 0.2) / 0.75))]), P }
}

export function nest(k, cx, cy, r, o = {}) {
  const R = rng('green-nest', cx, cy)
  const cup = dense([[cx - r, cy - r * 0.3], [cx - r * 0.7, cy + r * 0.45], [cx, cy + r * 0.62], [cx + r * 0.7, cy + r * 0.45], [cx + r, cy - r * 0.3], [cx, cy - r * 0.1]], true, 4)
  coat(k, cup, { color: C.umber, w: 6, angle: 10 })
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (0.02 + 0.96 * R())
    const rr = r * (0.75 + 0.35 * R())
    const px = cx + Math.cos(a) * rr * (R() < 0.5 ? 1 : -1)
    const py = cy + Math.sin(a) * rr * 0.5 - r * 0.15
    const ta = (R() - 0.5) * 1.2
    const len = r * (0.4 + 0.6 * R())
    const p0 = [px - Math.cos(ta) * len * 0.5, py - Math.sin(ta) * len * 0.5]
    const p1 = [px + Math.cos(ta) * len * 0.5, py + Math.sin(ta) * len * 0.5]
    if (R() < 0.75) k.wax([p0, [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 1], p1], { color: R.pick([C.sand, C.bark, C.umber, C.butter, C.moss]), w: 2.4 + R() * 2, p: 0.9, hand: 0.4 })
    else k.pen([p0, p1], { ink: 'sepia', w: 2, p: 0.6, hand: 0.4 })
  }
  k.pen(arc(cx, cy - r * 0.2, r * 1.02, 0.1, Math.PI - 0.1, 10, r * 0.75), { ink: 'blue', w: 2.2, p: 0.5 })
}

export function nestFront(k, cx, cy, r) {
  const R = rng('green-nest-front', cx, cy)
  const lip = dense([[cx - r * 1.05, cy - r * 0.3], [cx - r * 0.6, cy - r * 0.05], [cx, cy + r * 0.02], [cx + r * 0.6, cy - r * 0.05], [cx + r * 1.05, cy - r * 0.3], [cx + r * 0.8, cy + r * 0.35], [cx, cy + r * 0.5], [cx - r * 0.8, cy + r * 0.35]], true, 4)
  coat(k, lip, { color: C.umber, w: 5, angle: 0 })
  for (let i = 0; i < 18; i++) {
    const a = Math.PI * (0.05 + 0.9 * R())
    const px = cx + Math.cos(a) * r * (0.9 + 0.2 * R())
    const py = cy + Math.sin(a) * r * 0.32 - r * 0.12
    const ta = (R() - 0.5) * 0.9
    const len = r * (0.5 + 0.5 * R())
    k.wax([[px - Math.cos(ta) * len * 0.5, py - Math.sin(ta) * len * 0.5], [px + Math.cos(ta) * len * 0.5, py + Math.sin(ta) * len * 0.5]], { color: R.pick([C.sand, C.bark, C.butter, C.umber]), w: 2.2 + R() * 1.6, p: 0.95, hand: 0.3 })
  }
  k.pen(arc(cx, cy - r * 0.15, r * 1.04, 0.15, Math.PI - 0.15, 10, r * 0.62), { ink: 'blue', w: 2.2, p: 0.55 })
}
