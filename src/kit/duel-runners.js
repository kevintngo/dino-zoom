import { C } from './palette.js'
import { rng, clamp, lerp, smooth, TAU } from '../engine/rng.js'
import { dense, ellipse, arc, spline } from '../engine/geom.js'
import { tube, coat, tint, stripes, legRig } from './beast.js'
import { bendOf } from './duel-rex.js'

const BODY = [
  [-104, -68, 1, 1],
  [-74, -71, 5, 5.5],
  [-44, -74, 10, 11],
  [-10, -78, 20, 23],
  [16, -80, 21, 23],
  [36, -86, 13, 14]
]
const NECK = [
  [30, -88, 10, 10],
  [42, -102, 7, 7],
  [48, -118, 5.4, 5.4],
  [54, -133, 5, 5],
  [62, -142, 5.2, 4.6]
]
const HEAD = [
  [55, -144],
  [60, -153],
  [70, -155],
  [77, -150],
  [92, -144],
  [78, -140],
  [64, -138]
]
const LEG = [
  [-4, -74],
  [12, -48],
  [-4, -20],
  [10, -1]
]

function runner(ink, rig, tag, o) {
  const s = o.s
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const colors = { base: C.sand, back: C.dusk, stripe: C.navy, belly: C.ivory, rim: C.butter, far: C.slate, ...(o.colors ?? {}) }
  const body = `b${tag}`
  rig.bone(body, { at: P([-6, -72]) })
  rig.bone(`n${tag}`, { parent: body, at: P([28, -80]) })
  rig.bone(`t${tag}`, { parent: body, at: P([-30, -70]) })
  const far = LEG.map((p) => P([p[0] + 8, p[1] - 1]))
  const near = LEG.map(P)
  const lf = legRig(rig, `F${tag}`, far, body)
  const ln = legRig(rig, `N${tag}`, near, body)
  const lw = 2.3
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
  const leg = (names, J, isFar) => {
    const r = [12 * s, 6.5 * s, 3.6 * s, 3 * s]
    const Tl = tube(J.map((p, i) => [p[0], p[1], r[i], r[i]]), { step: 3, capStart: true, capEnd: true })
    ink.bind(rig.along(J, names, 0.3), () => {
      coat(ink, Tl.poly, { color: isFar ? colors.far : colors.base, w: 4, angle: 70 })
      if (!isFar) tint(ink, Tl.cut(0, 0.45).poly, colors.back, { w: 4, p: 0.95, angle: 60 })
      if (!isFar) pen(Tl.cut(0.1, 1).bot, { p: 0.6 })
    })
    ink.bind(rig.rigid(names[2]), () => {
      const tb = J[3]
      for (const [dx, dy] of [[12, 1], [9, -3]]) pen([[tb[0] - 2, tb[1] - 1], [tb[0] + dx * s, tb[1] + dy * s * 0.5]], { p: isFar ? 0.45 : 0.66 })
    })
  }
  leg(lf, far, true)
  ink.bind(rig.rigid(`t${tag}`), () => {
    const T = tube(BODY.slice(0, 4).map((p) => [p[0] * s, p[1] * s, p[2] * s, p[3] * s]), { step: 3, capStart: false })
    for (let i = 0; i < 6; i++) ink.wax([P([-96 + i * 6, -68]), P([-112 + i * 4, -60 - i * 3.2 + (i % 2) * 3])], { color: i % 2 ? colors.stripe : colors.back, w: 4.4, p: 1, hand: 0.3 })
    coat(ink, T.poly, { color: colors.base, w: 6, angle: 10 })
    tint(ink, T.poly, colors.back, { w: 5, p: 0.9, angle: -20 })
    stripes(ink, T, { color: colors.stripe, n: 5, from: 0.2, to: 0.9, w: 3.6, p: 0.85 })
    pen(T.top, { p: 0.6 })
  })
  ink.bind(rig.rigid(body), () => {
    const T = tube(BODY.slice(3).map((p) => [p[0] * s, p[1] * s, p[2] * s, p[3] * s]), { step: 3, capStart: false })
    coat(ink, T.poly, { color: colors.base, w: 7, angle: 10 })
    tint(ink, T.poly, colors.back, { w: 6, p: 0.9, angle: -20 })
    tint(ink, T.cut(0.2, 1).belly, colors.belly, { w: 5, p: 0.9, angle: 10 })
    ink.hatch(T.belly, { angle: 60, gap: 4, p: 0.4, w: 2, ink: 'blue', len: 12, coverage: 0.7 })
    ink.wax(T.top.filter((p, i) => i % 2 === 0).map((p) => [p[0], p[1] + 2.4]), { color: colors.rim, w: 3, p: 0.9, hand: 0.3 })
    pen(T.top, { p: 0.62 })
    pen(T.cut(0.3, 1).bot, { p: 0.5 })
    for (let i = 0; i < 5; i++) ink.wax([P([24 - i * 4, -80 + i]), P([30 - i * 6, -56 + i * 1.5])], { color: i % 2 ? colors.stripe : colors.back, w: 4.6, p: 1.05, hand: 0.3 })
    for (let i = 0; i < 3; i++) ink.wax([P([30 - i * 6, -58 + i * 1.5]), P([28 - i * 6, -52 + i])], { color: C.ivory, w: 3.4, p: 1, hand: 0.2 })
    pen([P([26, -80]), P([34, -66]), P([28, -54])], { p: 0.55 })
  })
  ink.bind(rig.rigid(`n${tag}`), () => {
    const N = tube(NECK.map((p) => [p[0] * s, p[1] * s, p[2] * s, p[3] * s]), { step: 3, capStart: false, capEnd: false })
    coat(ink, N.poly, { color: colors.belly, w: 4.4, angle: 50 })
    tint(ink, N.back, colors.back, { w: 3.6, p: 0.95, angle: 40 })
    pen(N.top, { p: 0.6 })
    const h = dense(PP(HEAD), true, 2.5)
    coat(ink, h, { color: colors.base, w: 4, angle: 10 })
    tint(ink, dense(PP([[54, -138], [58, -146], [68, -148], [72, -143], [62, -140]]), true, 3), colors.back, { w: 3.4, p: 0.9 })
    ink.wax(PP([[74, -141], [86, -139]]), { color: C.stone, w: 3 * s + 0.6, p: 0.9, hand: 0.2 })
    pen(h, { closed: true, p: 0.66 })
    ink.dot(...P([66, -142]), 1.8, { tool: 'wax', color: C.butter, p: 1.15 })
    ink.dot(...P([66.4, -141.8]), 1.1, { ink: 'night' })
  })
  leg(ln, near, false)
  const bend = bendOf(near)
  return { body, tag, far, near, bend, s }
}

export function runners(S, o = {}) {
  const { ink, rig, layer } = S.puppet('runners', { rho: o.rho ?? 1.12 })
  ink.boilPen = 0.4
  ink.boilWax = 0.22
  rig.bone('shell', { at: o.turtle })
  rig.bone('thead', { parent: 'shell', at: o.turtle })
  rig.bone('tlegs', { parent: 'shell', at: o.turtle })
  const [tx, ty] = o.turtle
  const R = rng('duel-turtle')
  ink.bind(rig.rigid('tlegs'), () => {
    for (const dx of [-16, 14]) {
      const leg = dense([[tx + dx - 5, ty - 6], [tx + dx + 5, ty - 6], [tx + dx + 6, ty + 1], [tx + dx - 6, ty + 1]], true, 2)
      coat(ink, leg, { color: C.moss, w: 4, angle: 60 })
      ink.pen(leg, { closed: true, ink: 'blue', w: 2.2, p: 0.55 })
    }
  })
  ink.bind(rig.rigid('thead'), () => {
    const neck = dense([[tx + 16, ty - 12], [tx + 30, ty - 16], [tx + 38, ty - 15], [tx + 40, ty - 9], [tx + 30, ty - 6], [tx + 16, ty - 5]], true, 2)
    coat(ink, neck, { color: C.moss, w: 4, angle: 10 })
    tint(ink, neck, C.leaf, { w: 3, p: 0.5 })
    ink.pen(neck, { closed: true, ink: 'blue', w: 2.2, p: 0.6 })
    ink.dot(tx + 33, ty - 12.6, 1.3, { ink: 'night' })
    ink.pen([[tx + 35, ty - 8.6], [tx + 39.5, ty - 9.4]], { ink: 'blue', w: 2, p: 0.5, hand: 0 })
  })
  ink.bind(rig.rigid('shell'), () => {
    ink.scribble(dense(ellipse(tx + 2, ty + 2, 30, 4, 12), true, 4), { color: C.umber, w: 5, p: 0.7, angle: 0, register: 0.2 })
    const dome = dense([[tx - 26, ty - 2], [tx - 20, ty - 16], [tx - 4, ty - 24], [tx + 12, ty - 22], [tx + 24, ty - 12], [tx + 26, ty - 2]], true, 3)
    coat(ink, dome, { color: C.sand, w: 6, angle: 20 })
    tint(ink, dome, C.umber, { w: 5, p: 0.8, angle: -30 })
    tint(ink, dense([[tx - 18, ty - 14], [tx - 4, ty - 22], [tx + 10, ty - 20], [tx + 2, ty - 14]], true, 3), C.butter, { w: 3.4, p: 0.7, angle: 10 })
    ink.pen(dome, { closed: true, ink: 'blue', w: 2.4, p: 0.66 })
    for (const [a, b] of [[[tx - 12, ty - 4], [tx - 8, ty - 19]], [[tx + 4, ty - 3], [tx + 4, ty - 22]], [[tx + 16, ty - 4], [tx + 14, ty - 18]]]) ink.pen([a, b], { ink: 'blue', w: 2.1, p: 0.5, hand: 0.4 })
    ink.pen([[tx - 22, ty - 9], [tx - 4, ty - 12], [tx + 22, ty - 9]], { ink: 'blue', w: 2.1, p: 0.45, hand: 0.4 })
    ink.wax([[tx - 26, ty - 1], [tx + 26, ty - 1]], { color: C.bark, w: 3.4, p: 0.9, hand: 0.3 })
  })
  const list = (o.list ?? []).map((a, i) => ({ ...a, ...runner(ink, rig, i, { s: a.s, colors: a.colors }), home: 0, homeY: 0 }))

  function pose(t, q = {}) {
    rig.place({})
    for (const a of list) {
      const s = a.s
      const span = a.to - a.from
      const u = (t - a.t0) / a.dur
      const x = a.from + span * clamp(u)
      const vis = u > -0.05 && u < 1.05
      const dir = span > 0 ? 1 : -1
      const cyc = (x - a.from) * dir / (a.stride * s) + a.ph
      const ph = ((cyc % 1) + 1) % 1
      const bob = Math.abs(Math.cos(cyc * TAU)) * 5 * s
      rig.set(a.body, { tx: vis ? x - a.home : 4000, ty: (a.y - a.homeY) - bob + 4 * s, rot: dir * 0.06 })
      rig.set(`n${a.tag}`, { rot: dir * (0.32 + 0.08 * Math.sin(cyc * TAU * 2)) })
      rig.set(`t${a.tag}`, { rot: dir * (0.04 * Math.sin(cyc * TAU * 2 + 1)) })
      rig.solve()
      for (const [lt, J, off] of [[`F${a.tag}`, a.far, 0.5], [`N${a.tag}`, a.near, 0]]) {
        const p2 = (ph + off) % 1
        const half = a.stride * s * 0.42
        let fx
        let lift = 0
        if (p2 < 0.42) {
          const v = p2 / 0.42
          fx = half - v * 2 * half
        } else {
          const v = (p2 - 0.42) / 0.58
          fx = -half + (0.5 - 0.5 * Math.cos(Math.PI * v)) * 2 * half
          lift = Math.sin(Math.PI * v) * 26 * s
        }
        const tb = J[3]
        const target = [a.home + (tb[0] + fx), a.homeY + tb[1] - lift]
        const wx = vis ? x + (target[0] - a.home) : target[0] + 4000
        rig.ik(`thigh${lt}`, `shin${lt}`, [wx, a.y + (target[1] - a.homeY)], a.bend)
        const th = rig.get(`thigh${lt}`)
        const sh = rig.get(`shin${lt}`)
        rig.set(`foot${lt}`, { rot: -th.rot - sh.rot - dir * 0.06 + (lift > 0 ? 0.5 : 0) })
      }
    }
    const hide = q.hide ?? 0
    rig.set('thead', { tx: -22 * hide, sx: 1 - 0.5 * hide, sy: 1 - 0.3 * hide })
    rig.set('tlegs', { ty: -5 * hide, sy: 1 - 0.6 * hide })
    rig.set('shell', { ty: 0 })
  }

  return { ink, rig, layer, pose, list }
}
