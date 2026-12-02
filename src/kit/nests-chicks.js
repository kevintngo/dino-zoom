import { C } from './palette.js'
import { rng, clamp, lerp } from '../engine/rng.js'
import { dense, ellipse, arc } from '../engine/geom.js'
import { tube, coat, tint, eye, blinkAt } from './beast.js'
import { frond } from './plants.js'
import { SAGE } from './nests-land.js'

const NECK = [
  [0, 10, 11, 11],
  [3, -10, 10, 10],
  [9, -26, 9, 9],
  [13, -34, 8.5, 8.5]
]
const SKULL = [
  [-6, -46],
  [-2, -59],
  [9, -68],
  [24, -70],
  [37, -64],
  [45, -56],
  [52, -50],
  [58, -47],
  [61, -42],
  [57, -38],
  [45, -38],
  [31, -39],
  [17, -37],
  [5, -37],
  [-3, -40]
]
const CAP = [
  [-4, -50],
  [-1, -60],
  [9, -68],
  [24, -70],
  [37, -64],
  [44, -56],
  [32, -58],
  [18, -60],
  [4, -56]
]
const JAW = [
  [8, -38],
  [31, -39],
  [46, -38],
  [57, -37],
  [56, -31],
  [45, -28],
  [29, -29],
  [15, -31],
  [7, -34]
]
const MOUTH = [
  [9, -38],
  [58, -39],
  [55, -22],
  [44, -6],
  [24, -16]
]
const JAWAT = [9, -37]
const EYE = [21, -53]

export function chicks(S, name, list, o = {}) {
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.5
  ink.boilWax = 0.24
  if (o.under) {
    rig.bone('still', { parent: null })
    ink.bind(rig.rigid('still'), () => o.under(ink))
  }
  const extra = o.extra ? o.extra(ink, rig) : null
  const out = list.map((c, i) => {
    const s = c.s ?? 1
    const dir = c.flip ? -1 : 1
    const P = (p) => [c.x + p[0] * s * dir, c.y + p[1] * s]
    const PP = (pts) => pts.map(P)
    const colors = { base: C.sand, cap: SAGE, spot: C.moss, cheek: C.peach, beak: C.ivory, iris: C.marigold, ...(c.colors ?? {}) }
    const neck = `n${i}`
    const head = `h${i}`
    const jaw = `j${i}`
    rig.bone(neck, { at: P([0, 10]) })
    rig.bone(head, { parent: neck, at: P([13, -36]) })
    rig.bone(jaw, { parent: head, at: P(JAWAT) })
    const inside = `i${i}`
    rig.bone(inside, { parent: head, at: P([9, -38]) })
    const lw = 2.3
    const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
    const R = rng(name, i)
    ink.bind(rig.rigid(neck), () => {
      const J = NECK.map((p) => [...P(p), p[2] * s, p[3] * s])
      const T = tube(J, { step: 3, capStart: false, capEnd: false })
      coat(ink, T.poly, { color: colors.base, w: 6 * s, angle: 70 })
      tint(ink, dir > 0 ? T.back : T.belly, colors.cap, { w: 5 * s, p: 0.7, angle: 60, register: 0.1 })
      tint(ink, dir > 0 ? T.belly : T.back, colors.cheek, { w: 5 * s, p: 0.6, angle: 60, register: 0.1, coverage: 0.8 })
      pen(T.top, { p: 0.55 })
      pen(T.bot, { p: 0.55 })
      for (let k = 0; k < 3; k++) ink.dot(...P([2 + k * 3, -6 - k * 8]), 1.6 * s, { tool: 'wax', color: colors.spot, p: 0.9 })
    })
    ink.bind(rig.rigid(inside), () => {
      const m = dense(PP(MOUTH), true, 3)
      coat(ink, m, { color: C.rose, w: 4 * s, angle: 20, inset: 0 })
      tint(ink, dense(PP([[12, -34], [30, -32], [28, -18], [16, -26]]), true, 3), C.bark, { w: 4 * s, p: 0.85, register: 0 })
      ink.wax(PP([[26, -24], [36, -20], [42, -22]]), { color: C.peach, w: 4.4 * s, p: 1, hand: 0.2 })
    })
    ink.bind(rig.rigid(jaw), () => {
      const j = dense(PP(JAW), true, 3)
      coat(ink, j, { color: colors.base, w: 4 * s, angle: 4 })
      tint(ink, j, colors.cheek, { w: 3.6 * s, p: 0.7, register: 0, coverage: 0.9 })
      tint(ink, dense(PP([[46, -38], [57, -37], [56, -31], [47, -31]]), true, 3), colors.beak, { w: 3 * s, p: 0.9, register: 0 })
      pen(dense(PP(JAW.slice(2, 8)), false, 3), { p: 0.6 })
      pen(PP([[46, -37], [47, -30]]), { p: 0.4, w: 2 })
    })
    ink.bind(rig.rigid(head), () => {
      const sk = dense(PP(SKULL), true, 3)
      coat(ink, sk, { color: colors.base, w: 6 * s, angle: 14 })
      tint(ink, dense(PP(CAP), true, 3), colors.cap, { w: 5 * s, p: 0.85, angle: -20, register: 0.1 })
      tint(ink, dense(PP([[2, -42], [20, -44], [40, -44], [52, -42], [44, -39], [20, -38], [4, -38]]), true, 3), colors.cheek, { w: 4 * s, p: 0.6, angle: 8, register: 0.1 })
      tint(ink, dense(PP([[48, -50], [58, -47], [61, -42], [57, -38], [47, -39]]), true, 3), colors.beak, { w: 3.4 * s, p: 0.9, angle: 60, register: 0 })
      for (const [x, y] of [[4, -62], [12, -66], [28, -66], [-1, -54]]) ink.dot(...P([x, y]), 2 * s, { tool: 'wax', color: colors.spot, p: 0.9 })
      pen(sk, { closed: true, p: 0.64 })
      pen(PP([[46, -38], [31, -39], [17, -37], [8, -38]]), { p: 0.6, hand: 0.4 })
      pen(PP([[48, -50], [50, -44], [48, -39]]), { p: 0.4, w: 2, hand: 0.3 })
      ink.dot(...P([53, -47]), 0.9 * s + 0.4, { ink: 'deep' })
      for (const f of [[13, -42.5], [19.5, -40.8], [26, -42.5]]) ink.dot(...P(f), 1.3 * s, { ink: 'blue', p: 0.95 })
      pen(arc(...P([21, -54]), 12 * s, dir > 0 ? Math.PI * 1.15 : Math.PI * 1.35, dir > 0 ? Math.PI * 1.65 : Math.PI * 1.85, 6, 10 * s), { p: 0.45, w: 2 })
    })
    const look = eye(ink, rig, { at: P(EYE), r: 8.6 * s, bone: head, pupil: `p${i}`, lid: `l${i}`, skin: colors.cap, iris: colors.iris, pupilR: 0.62, lw: 2.2, range: 160, travel: 0.32 })
    return { ...c, i, s, dir, neck, head, jaw, inside, look, P, phase: R() * 10, mouth: [0, 0], tip: [0, 0] }
  })

  let food = null
  if (o.food) {
    rig.bone('frond', { at: o.food })
    ink.bind(rig.rigid('frond'), () => {
      const Rf = rng(name, 'frond')
      frond(ink, o.food[0] - 36, o.food[1] + 2, 72, -0.06, { curl: 0.3, R: Rf, colors: [C.leaf, C.deep], wide: 0.36, line: true, stem: C.pine, w: 6 })
      ink.dot(o.food[0] + 10, o.food[1] + 8, 3.6, { tool: 'wax', color: C.rose, p: 1.1 })
      ink.dot(o.food[0] + 8.6, o.food[1] + 6.6, 0.9, { ink: 'white' })
    })
    food = 'frond'
  }

  function pose(t, qs) {
    rig.place({})
    for (const c of out) {
      const q = qs[c.i] ?? {}
      const tt = t + c.phase
      const bob = Math.sin(tt * 2.4) * 1.2
      rig.set(c.neck, { ty: (q.duck ?? 0) * 50 * c.s + bob - (q.up ?? 0) * 8 * c.s, tx: ((q.lean ?? 0) * c.dir + (q.shove ?? 0)) * 8 * c.s, rot: c.dir * ((q.reach ?? 0) * 0.25 + 0.03 * Math.sin(tt * 1.3)) })
      rig.set(c.head, { rot: c.dir * ((q.tilt ?? 0) + 0.05 * Math.sin(tt * 1.7 + 1)) })
      rig.set(c.jaw, { rot: c.dir * (q.gape ?? 0) * 0.75 })
      rig.set(c.inside, { sy: 0.02 + 0.98 * clamp(q.gape ?? 0) })
      c.look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 3.3, c.phase)))
      rig.solve()
      if (q.look) {
        const h = rig.point(c.head, c.P(EYE))
        c.look.look((q.look[0] - h[0]) * c.dir, q.look[1] - h[1])
      }
      const m = rig.point(c.jaw, c.P([50, -34]))
      c.mouth[0] = m[0]
      c.mouth[1] = m[1]
      const tp = rig.point(c.head, c.P([60, -44]))
      c.tip[0] = tp[0]
      c.tip[1] = tp[1]
    }
    rig.solve()
  }

  function frondAt(q) {
    if (!food) return
    rig.set(food, { tx: q.x - o.food[0], ty: q.y - o.food[1], rot: q.rot ?? 0, sx: q.sx ?? 1, sy: q.sy ?? q.sx ?? 1 })
  }

  return { ink, rig, layer, pose, chicks: out, frondAt, extra }
}
