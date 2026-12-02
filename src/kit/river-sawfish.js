import { C } from './palette.js'
import { rng, lerp, TAU } from '../engine/rng.js'
import { dense, ellipse } from '../engine/geom.js'
import { tube, coat, tint, scaleSpec } from './beast.js'

const BODY = [
  [-84, -1, 1.5, 1.5],
  [-66, 0, 4.5, 4],
  [-44, 0, 9, 7],
  [-14, 0, 13, 9],
  [16, 1, 14, 9],
  [40, 2, 11, 7],
  [56, 3, 6, 4]
]
const DORSAL1 = [[-2, -12], [8, -30], [14, -31], [20, -12]]
const DORSAL2 = [[-46, -8], [-40, -24], [-35, -25], [-30, -8]]
const TAIL = [[-64, -2], [-82, -24], [-92, -24], [-86, -4], [-90, 12], [-84, 13], [-64, 3]]
const PECT = [[30, 6], [18, 24], [4, 28], [0, 22], [12, 8]]
const PELV = [[-22, 7], [-30, 17], [-38, 17], [-34, 7]]

export function sawfish(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const J = scaleSpec(BODY, s)
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1.1 })
  ink.boilPen = 0.4
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: 2.4, p: 0.62, ...q })
  rig.bone('body', { at: [0, 0] })
  rig.bone('tail', { parent: 'body', at: P([-20, 0]) })
  rig.bone('tail2', { parent: 'tail', at: P([-56, 0]) })
  rig.bone('pect', { parent: 'body', at: P([24, 6]) })
  const bind = rig.along([P([-90, 0]), P([-56, 0]), P([-20, 0]), P([120, 0])], ['tail2', 'tail', 'body'], 0.3)
  const T = tube(J, { step: 3 * s })
  const R = rng(name, 'saw')
  ink.bind(bind, () => {
    for (const [poly, c] of [[PP(DORSAL1), C.slate], [PP(DORSAL2), C.slate], [PP(TAIL), C.slate]]) {
      const d = dense(poly, true, 3)
      coat(ink, d, { color: C.mist, w: 5 * s, angle: 70 })
      tint(ink, d, c, { w: 5 * s, p: 0.95, angle: 60, register: 0.1 })
      pen(d, { closed: true, p: 0.6 })
    }
    tint(ink, dense(PP(PELV), true, 3), C.slate, { w: 4 * s, p: 0.9, register: 0.1 })
    pen(dense(PP(PELV), true, 3), { closed: true, p: 0.5 })
    coat(ink, T.poly, { color: C.ivory, w: 8 * s, angle: 10 })
    tint(ink, T.back, C.slate, { w: 7 * s, p: 1, angle: -20 })
    tint(ink, T.cut(0.2, 0.9).back, C.dusk, { w: 6 * s, p: 0.6, angle: 20, coverage: 0.8 })
    ink.wax(T.cut(0.15, 0.95).mid.map((p) => [p[0], p[1] + 2 * s]), { color: C.mist, w: 3.4 * s, p: 0.8, hand: 0.4 })
    pen(T.top, { p: 0.66 })
    pen(T.bot, { p: 0.56 })
    ink.hatch(T.cut(0.25, 0.85).belly, { angle: 60, gap: 4, p: 0.32, w: 2, ink: 'blue', len: 12, coverage: 0.6 })
    const blade = []
    const top = []
    const bot = []
    const n = 12
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const x = lerp(52, 122, t) * s
      const y = lerp(2, 4, t) * s
      const h = lerp(3.4, 2.4, t) * s
      top.push([x, y - h])
      bot.push([x, y + h])
    }
    blade.push(...top, ...bot.slice().reverse())
    coat(ink, blade, { color: C.sand, w: 4 * s, angle: 0 })
    tint(ink, top.map((p) => [p[0], p[1] + 1.5 * s]).concat(bot.map((p) => [p[0], p[1] - 1.5 * s]).reverse()), C.clay, { w: 3 * s, p: 0.5, register: 0 })
    pen([...top, [123 * s, 4 * s], ...bot.slice().reverse()], { p: 0.66, w: 2.2 })
    for (let i = 1; i < n; i++) {
      const a = top[i]
      const b = bot[i]
      ink.wax([[a[0] - 1.5 * s, a[1]], [a[0], a[1] - 3.6 * s], [a[0] + 1.5 * s, a[1]]], { color: C.ivory, w: 2.4 * s, p: 1, hand: 0 })
      pen([[a[0] - 1.4 * s, a[1]], [a[0], a[1] - 3.6 * s], [a[0] + 1.4 * s, a[1]]], { w: 1.8, p: 0.6, hand: 0 })
      ink.wax([[b[0] - 1.5 * s, b[1]], [b[0], b[1] + 3.6 * s], [b[0] + 1.5 * s, b[1]]], { color: C.ivory, w: 2.4 * s, p: 1, hand: 0 })
      pen([[b[0] - 1.4 * s, b[1]], [b[0], b[1] + 3.6 * s], [b[0] + 1.4 * s, b[1]]], { w: 1.8, p: 0.6, hand: 0 })
    }
    coat(ink, ellipse(...P([44, -3]), 3.4 * s, 3 * s, 10), { color: '#FFFDF5', w: 2.6 * s })
    ink.dot(...P([45, -3]), 1.6 * s, { ink: 'night' })
    pen(ellipse(...P([44, -3]), 3.4 * s, 3 * s, 10), { closed: true, w: 2, p: 0.6 })
  })
  ink.bind(rig.rigid('pect'), () => {
    const d = dense(PP(PECT), true, 3)
    coat(ink, d, { color: C.mist, w: 5 * s, angle: 40 })
    tint(ink, d, C.dusk, { w: 5 * s, p: 0.9, angle: 50, register: 0.1 })
    pen(d, { closed: true, p: 0.6 })
  })
  const R2 = rng(name, 'ph')
  const ph = R2() * TAU
  function pose(t, q = {}) {
    rig.place({ x: q.x ?? 0, y: q.y ?? 0, rot: q.rot ?? 0, flip: !!q.flip })
    const k = q.thrash ?? 0.3
    rig.set('tail', { rot: k * 0.5 * Math.sin(t * 9 + ph) })
    rig.set('tail2', { rot: k * 0.8 * Math.sin(t * 9 + ph - 1) })
    rig.set('pect', { rot: 0.3 * Math.sin(t * 6 + ph) * k })
  }
  return { ink, rig, layer, pose }
}

export function sawShadow(k, x, y, rot, s, o = {}) {
  const seed = o.seed ?? 900
  const p = o.p ?? 0.6
  const wig = o.wig ?? 0
  k.at({ x, y, rot, s, flip: o.flip }, () => {
    const body = []
    for (let i = 0; i <= 10; i++) {
      const t = i / 10
      const xx = lerp(-84, 56, t)
      const h = Math.sin(Math.PI * Math.pow(t, 0.75)) * 12 + 1
      body.push([xx, -h * 0.7 + Math.sin(t * 4 + wig) * (1 - t) * 4])
    }
    for (let i = 10; i >= 0; i--) {
      const t = i / 10
      const xx = lerp(-84, 56, t)
      const h = Math.sin(Math.PI * Math.pow(t, 0.75)) * 12 + 1
      body.push([xx, h * 0.7 + Math.sin(t * 4 + wig) * (1 - t) * 4])
    }
    k.scribble(body, { color: C.navy, w: 7, p: p * 0.75, angle: 4, register: 0, seed, boil: 0.3 })
    k.scribble(body, { color: C.teal, w: 6, p: p * 0.6, angle: -10, register: 0.3, seed: seed + 1, boil: 0.3 })
    k.wax([[56, 3], [90, 4], [122, 4]], { color: C.dusk, w: 5, p: p * 0.85, hand: 0.3, seed: seed + 2, boil: 0.3 })
    k.wax([[16, 6], [2, 24], [26, 8]], { color: C.navy, w: 6, p: p * 0.55, hand: 0.4, seed: seed + 3, boil: 0.3 })
    k.wax([[16, -6], [2, -24], [26, -8]], { color: C.navy, w: 6, p: p * 0.55, hand: 0.4, seed: seed + 4, boil: 0.3 })
    k.wax([[-80, 0], [-92, -12 + Math.sin(wig) * 6], [-92, 12 + Math.sin(wig) * 6]], { color: C.navy, w: 5, p: p * 0.6, hand: 0.4, seed: seed + 5, boil: 0.3 })
  })
}
