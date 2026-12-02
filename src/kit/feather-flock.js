import { C } from './palette.js'
import { rng, lerp, clamp } from '../engine/rng.js'
import { dense, spline } from '../engine/geom.js'
import { coat, tint } from './beast.js'

export const GRIP = 58
export const FEET = 34

const BODY = [
  [32, -12],
  [20, -20],
  [0, -21],
  [-18, -16],
  [-30, -6],
  [-28, 6],
  [-14, 12],
  [6, 13],
  [22, 8],
  [33, -2]
]
const HEAD = [
  [34, -31],
  [37, -40],
  [46, -42],
  [53, -38],
  [55, -30],
  [48, -24],
  [38, -23]
]
const SNOUT = [
  [50, -38],
  [76, -29],
  [50, -26]
]
const WINGP = [
  [10, -12],
  [18, -34],
  [22, -56],
  [20, -78],
  [14, -100],
  [6, -110],
  [-2, -104],
  [-8, -96],
  [-12, -86],
  [-16, -74],
  [-18, -60],
  [-18, -44],
  [-14, -28],
  [-6, -16]
]

export function flock(S, name, o = {}) {
  const s = o.s ?? 1
  const n = o.n ?? 3
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.45
  ink.boilWax = 0.25
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const D = (pts, step = 4) => dense(PP(pts), true, step)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'night', w: 2.1, p: 0.6, hand: 0.4, ...q })

  const feather = (base, tip, w, q = {}) => {
    const dx = tip[0] - base[0]
    const dy = tip[1] - base[1]
    const L = Math.hypot(dx, dy) || 1
    const nx = -dy / L
    const ny = dx / L
    const at = (t, k) => [base[0] + dx * t + nx * w * 0.5 * k, base[1] + dy * t + ny * w * 0.5 * k]
    const poly = [at(0, 0.5), at(0.3, 1), at(0.7, 0.9), at(0.92, 0.5), at(1, 0), at(0.92, -0.5), at(0.7, -0.9), at(0.3, -1), at(0, -0.5)]
    const sp = spline(poly, true, 3)
    sp.pop()
    coat(ink, sp, { color: q.color ?? C.navy, w: clamp(w * 0.5, 2.6, 6), angle: (Math.atan2(dy, dx) * 180) / Math.PI + 70, inset: 0.3 })
    if (q.bar) ink.wax([at(q.bt ?? 0.72, 0.85), at((q.bt ?? 0.72) + 0.04, 0), at(q.bt ?? 0.72, -0.85)], { color: q.bar, w: q.bw ?? clamp(w * 0.34, 2, 4), p: 1.1, hand: 0.2 })
    if (q.line !== false) pen([at(0.3, 1), at(0.7, 0.9), at(0.92, 0.5), at(1, 0), at(0.92, -0.5)], { p: q.lp ?? 0.5, w: 1.9 })
  }

  const wing = (bone, far) => {
    ink.bind(rig.rigid(bone), () => {
      const shape = D(WINGP, 4)
      coat(ink, shape, { color: far ? C.dusk : C.navy, w: 7 * s, angle: 80 })
      const hand = P([16, -64])
      const tips = [[14, -104], [6, -112], [-2, -106], [-8, -98], [-13, -88]]
      tips.forEach((t, i) => feather(hand, P(t), 9 * s, { color: far ? (i % 2 ? C.dusk : C.slate) : i % 2 ? C.navy : C.black, bar: C.ivory, bt: 0.78, lp: far ? 0.35 : 0.55 }))
      const elbow = P([6, -32])
      const sec = [[-15, -78], [-18, -64], [-19, -50], [-16, -36], [-10, -24]]
      sec.forEach((t, i) => feather(elbow, P(t), 11 * s, { color: far ? (i % 2 ? C.slate : C.dusk) : i % 2 ? C.black : C.navy, bar: C.ivory, bt: 0.74, lp: far ? 0.32 : 0.5 }))
      ink.wax(PP([[18, -42], [6, -46], [-6, -48], [-14, -46]]), { color: far ? C.mist : C.ivory, w: 3.4 * s, p: 1.05, hand: 0.3 })
      ink.wax(PP([[20, -30], [10, -24], [0, -20]]), { color: far ? C.slate : C.dusk, w: 4 * s, p: 0.9, hand: 0.3 })
      if (!far) ink.wax(PP([[12, -14], [19, -34], [23, -54], [21, -76]]), { color: C.peach, w: 2.8 * s, p: 0.9, hand: 0.3 })
      pen(spline(PP([[10, -12], [18, -34], [22, -56], [20, -78], [14, -100]]), false, 4), { p: far ? 0.4 : 0.65 })
      if (!far) {
        for (const [dx, dy] of [[9, -2], [10, 3], [8, 8]]) {
          const b = P([22, -56])
          ink.wax([b, [b[0] + dx * s * 0.7, b[1] + dy * s * 0.5 - 2 * s], [b[0] + dx * s, b[1] + dy * s]], { color: C.black, w: 2.6 * s, p: 1.15, hand: 0.1 })
        }
      }
    })
  }

  const birds = []
  for (let i = 0; i < n; i++) {
    const R = rng(name, i)
    const b = `b${i}`
    rig.bone(b, { at: [0, 0] })
    rig.bone(`wf${i}`, { parent: b, at: P([8, -16]) })
    rig.bone(`t${i}`, { parent: b, at: P([-26, -3]) })
    rig.bone(`la${i}`, { parent: b, at: P([-2, 6]) })
    rig.bone(`lb${i}`, { parent: b, at: P([4, 6]) })
    rig.bone(`h${i}`, { parent: b, at: P([26, -12]) })
    rig.bone(`r${i}`, { parent: b, at: P([0, -4]) })
    rig.bone(`wn${i}`, { parent: b, at: P([14, -14]) })

    wing(`wf${i}`, true)

    const leg = (bone, far) => {
      ink.bind(rig.rigid(bone), () => {
        const x = far ? 4 : -2
        ink.wax(PP([[x, 4], [x + 5, 14]]), { color: far ? C.black : C.navy, w: 7 * s, p: 1.15, hand: 0.2 })
        ink.wax(PP([[x + 5, 14], [x + 2, 24], [x, 31]]), { color: far ? C.clay : C.sand, w: 2.8 * s, p: 1.15, hand: 0.2 })
        for (const [dx, dy] of [[9, 2], [7, 4], [-5, 2]]) pen(PP([[x, 31], [x + dx, 31 + dy]]), { ink: far ? 'sepia' : 'blue', w: 1.9, p: 0.7, hand: 0.1 })
      })
    }
    leg(`lb${i}`, true)

    ink.bind(rig.rigid(`t${i}`), () => {
      const axis = PP([[-26, -3], [-60, -1], [-94, 2], [-124, 6]])
      const m = 8
      for (let k = m - 1; k >= 0; k--) {
        const u = (k + 0.6) / m
        const p = [lerp(axis[0][0], axis[3][0], u), lerp(axis[0][1], axis[3][1], u)]
        const len = (20 + 10 * u) * s
        for (const side of [-1, 1]) {
          const a = Math.PI + side * (0.52 - 0.12 * u)
          feather(p, [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len], 9 * s, { color: (k + (side > 0 ? 1 : 0)) % 2 ? C.navy : C.black, bar: C.ivory, bt: 0.7, lp: 0.45 })
        }
      }
      ink.wax(spline(axis, false, 4), { color: C.black, w: 3.4 * s, p: 1.1, hand: 0.3 })
    })

    ink.bind(rig.rigid(b), () => {
      const body = D(BODY)
      coat(ink, body, { color: C.navy, w: 7 * s, angle: 14 })
      tint(ink, D([[-28, 4], [-14, 12], [6, 13], [22, 8], [33, -2], [20, 2], [0, 4], [-16, 2]]), C.dusk, { w: 5 * s, p: 0.7, angle: 6 })
      for (const [x, y] of [[24, -2], [14, 4], [4, 7], [-8, 6], [-18, 2]]) ink.wax(PP([[x - 3, y - 3], [x, y + 1], [x + 3, y - 3]]), { color: C.ivory, w: 2.4 * s, p: 1, hand: 0.2 })
      pen(spline(PP([[32, -12], [20, -20], [0, -21], [-18, -16], [-30, -6]]), false, 4), { p: 0.55 })
      pen(spline(PP([[-28, 6], [-14, 12], [6, 13], [22, 8], [33, -2]]), false, 4), { p: 0.5 })
    })

    leg(`la${i}`, false)

    ink.bind(rig.rigid(`h${i}`), () => {
      const neck = D([[20, -14], [30, -26], [38, -32], [44, -26], [36, -14], [28, -4]])
      coat(ink, neck, { color: C.navy, w: 6 * s, angle: 60 })
      ink.wax(PP([[30, -8], [36, -18], [40, -26]]), { color: C.ivory, w: 3 * s, p: 0.9, hand: 0.3 })
      const head = D(HEAD, 3)
      coat(ink, head, { color: C.navy, w: 5 * s, angle: 20 })
      const sn = D(SNOUT, 3)
      coat(ink, sn, { color: C.sand, w: 3.4 * s, angle: 10, inset: 0.4 })
      ink.wax(PP([[36, -38], [42, -42], [50, -40]]), { color: C.clay, w: 4 * s, p: 1.12, hand: 0.3 })
      ink.wax(PP([[38, -26], [46, -25], [52, -28]]), { color: C.ivory, w: 2.6 * s, p: 1, hand: 0.2 })
      pen(PP([[50, -38], [76, -29], [50, -26]]), { ink: 'blue', p: 0.7, w: 1.9 })
      pen(PP([[74, -29], [56, -30]]), { ink: 'blue', p: 0.5, w: 1.8 })
      for (const x of [58, 63, 68]) pen(PP([[x, -29], [x + 0.6, -26.6]]), { ink: 'blue', p: 0.5, w: 1.7, hand: 0 })
      pen(spline(PP([[34, -31], [37, -40], [46, -42.5], [53, -38]]), false, 3), { ink: 'blue', p: 0.55, w: 1.9 })
      ink.dot(...P([46, -34]), 2.6 * s, { tool: 'wax', color: C.marigold, p: 1.2 })
      ink.dot(...P([46.4, -34]), 1.2 * s + 0.3, { ink: 'night', p: 1 })
    })

    ink.bind(rig.rigid(`r${i}`), () => {
      for (let k = 0; k < 13; k++) {
        const a = -3.0 + k * 0.48 + (R() - 0.5) * 0.3
        const r0 = 10
        const r1 = 22 + R() * 8
        feather(P([Math.cos(a) * r0 * 1.4, Math.sin(a) * r0 - 2]), P([Math.cos(a) * r1 * 1.3, Math.sin(a) * r1 - 2]), 7 * s, { color: k % 3 ? C.navy : C.dusk, bar: k % 2 ? C.ivory : null, lp: 0.45 })
      }
    })

    wing(`wn${i}`, false)

    const set = (q) => {
      if (q.hide) {
        rig.set(b, { tx: 0, ty: 9000 })
        return
      }
      const f = q.flip ? -1 : 1
      rig.set(b, { tx: q.x, ty: q.y, rot: (q.rot ?? 0) * f, sx: f * (q.sx ?? 1), sy: q.sy ?? 1 })
      const spread = q.spread ?? 0
      const beat = q.beat ?? 1
      const reach = q.reach ?? 0
      const fold = 1 - spread
      const flapN = 0.5 * (1 - beat) * spread
      const nRot = lerp(lerp(0.3, -Math.PI / 2 - 0.25, fold) + flapN, Math.PI / 2 - 0.1, reach)
      const fRot = lerp(lerp(-0.62, -Math.PI / 2 - 0.2, fold) + flapN * 0.8, Math.PI / 2 - 0.25, reach)
      const len = lerp(lerp(1, 0.6, fold) * (0.75 + 0.25 * beat), 0.78, reach)
      rig.set(`wn${i}`, { rot: nRot, sy: len, sx: lerp(1, 0.9, fold) })
      rig.set(`wf${i}`, { rot: fRot, sy: len * lerp(0.94, 0.9, fold), sx: lerp(0.9, 0.8, fold) })
      rig.set(`t${i}`, { rot: q.tail ?? 0 })
      rig.set(`h${i}`, { rot: q.head ?? 0 })
      rig.set(`la${i}`, { rot: q.legA ?? 0 })
      rig.set(`lb${i}`, { rot: q.legB ?? 0 })
      const ruff = q.ruff ?? 0
      rig.set(`r${i}`, { sx: 0.04 + 0.96 * ruff, sy: 0.04 + 0.96 * ruff, rot: q.ruffRot ?? 0, ty: ruff < 0.05 ? 9000 : 0 })
    }
    birds.push({ set })
  }
  return { ink, rig, layer, birds, s }
}
