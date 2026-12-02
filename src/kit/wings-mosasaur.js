import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { dense } from '../engine/geom.js'
import { tube, coat, tint, eye, blinkAt, spineRig } from './beast.js'

const SPINE = [
  [-168, 3, 2.5, 2.5],
  [-140, 1, 6, 7],
  [-104, -1, 10.5, 12.5],
  [-62, -2, 15.5, 19],
  [-20, -3, 20, 24.5],
  [24, -3, 22, 27],
  [64, -2, 21, 25],
  [98, 0, 17, 19.5],
  [122, 2, 14, 15]
]
const HIP = 4
const SKULL = [
  [110, -12],
  [122, -17],
  [138, -18],
  [154, -15],
  [170, -10],
  [186, -5],
  [198, 0],
  [200, 4],
  [186, 5],
  [166, 5.5],
  [146, 6.5],
  [128, 8],
  [114, 9],
  [106, 4]
]
const JAW = [
  [112, 8],
  [130, 8.5],
  [150, 7.5],
  [170, 6.5],
  [190, 6],
  [194, 9],
  [180, 12],
  [160, 15],
  [140, 18],
  [124, 20],
  [112, 18]
]
const FORE = [[0, 0], [9, 2], [9, 14], [2, 28], [-8, 42], [-16, 52], [-18, 48], [-14, 32], [-8, 14]]
const HIND = [[0, 0], [9, 3], [6, 16], [-4, 28], [-14, 32], [-16, 26], [-10, 14], [-4, 6]]
const FLUKE = [[-160, 0], [-170, -8], [-184, -22], [-196, -34], [-192, -18], [-184, -2], [-188, 14], [-198, 34], [-210, 54], [-194, 46], [-178, 28], [-166, 12], [-160, 6]]

export function mosasaur(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const J = SPINE.map((j) => j.map((v) => v * s))
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.4
  ink.boilWax = 0.18
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const neck = sp.back[sp.back.length - 1]
  rig.bone('head', { parent: neck, at: P([112, 2]) })
  rig.bone('jaw', { parent: 'head', at: P([112, 9]) })
  rig.bone('fluke', { parent: sp.tail[sp.tail.length - 1], at: P([-160, 3]) })
  rig.bone('foreF', { parent: 'back1', at: P([70, 16]) })
  rig.bone('hindF', { parent: 'tail0', at: P([-40, 18]) })
  rig.bone('foreN', { parent: 'back1', at: P([62, 20]) })
  rig.bone('hindN', { parent: 'tail0', at: P([-46, 20]) })
  const lw = clamp(2.6 * Math.sqrt(s), 2.2, 3)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'night', w: lw, p: 0.62, ...q })
  const R = rng(name)

  const paddle = (bone, shape, at, sc, far) => {
    ink.bind(rig.rigid(bone), () => {
      const poly = dense(shape.map((p) => P([at[0] + p[0] * sc, at[1] + p[1] * sc])), true, 3)
      coat(ink, poly, { color: far ? C.navy : C.dusk, w: clamp(6 * s, 3.4, 8), angle: 62 })
      tint(ink, poly, far ? C.dusk : C.slate, { w: clamp(4 * s, 3, 6), p: 0.55, angle: -50, coverage: 0.85, register: 0.1 })
      if (!far) ink.wax(shape.slice(0, 5).map((p) => P([at[0] + p[0] * sc + 1.5, at[1] + p[1] * sc])), { color: C.mist, w: 2.6, p: 0.8, hand: 0.3 })
      pen(poly, { closed: true, p: far ? 0.45 : 0.6 })
      if (!far) for (const q of [0.35, 0.65]) pen([P([at[0] + 4 * sc, at[1] + 6 * sc]), P([at[0] + lerp(-2, -18, q) * sc, at[1] + lerp(30, 46, q) * sc])], { p: 0.4, w: 2, hand: 0.4 })
    })
  }
  paddle('foreF', FORE, [74, 14], 0.9, true)
  paddle('hindF', HIND, [-36, 16], 0.9, true)

  ink.bind(rig.rigid('fluke'), () => {
    const fl = dense(PP(FLUKE), true, 3)
    coat(ink, fl, { color: C.slate, w: clamp(8 * s, 3.6, 10), angle: 78 })
    tint(ink, dense(PP(FLUKE.slice(0, 7)), true, 3), C.navy, { w: clamp(6 * s, 3, 8), p: 0.75, angle: 60, register: 0.1 })
    tint(ink, dense(PP(FLUKE.slice(6)), true, 3), C.navy, { w: clamp(6 * s, 3, 8), p: 0.55, angle: -60, register: 0.1 })
    pen(fl, { closed: true })
    for (const [a, b] of [[[-166, 2], [-186, -20]], [[-168, 8], [-194, 36]], [[-170, 4], [-190, 18]]]) pen([P(a), P(b)], { p: 0.4, w: 2, hand: 0.4 })
  })

  const T = tube(J, { step: 4 * Math.max(0.6, s), capStart: true, capEnd: false })
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: C.slate, w: clamp(14 * s, 5, 20), angle: 14 })
    tint(ink, T.back, C.navy, { w: clamp(12 * s, 4.5, 18), p: 1.0, angle: -16, register: 0.12 })
    const belly = T.cut(0.1, 1).bot.map((p, i, arr) => p)
    const strip = [...T.cut(0.12, 1).bot, ...T.cut(0.12, 1).mid.map((p, i) => {
      const b = T.cut(0.12, 1).bot[i]
      return [lerp(b[0], p[0], 0.55), lerp(b[1], p[1], 0.55)]
    }).reverse()]
    coat(ink, strip, { color: C.ivory, w: clamp(9 * s, 4, 12), angle: 8, inset: 0 })
    tint(ink, strip, C.sand, { w: clamp(6 * s, 3, 8), p: 0.4, angle: -4, coverage: 0.6 })
    const n = 9
    for (let i = 0; i < n; i++) {
      const t = lerp(0.12, 0.92, (i + 0.5) / n) + (R() - 0.5) * 0.03
      const a = T.pointAt(t, -0.85)
      const b = T.pointAt(t - 0.02, -0.25 + 0.2 * R())
      ink.wax([[a[0], a[1]], [b[0], b[1]]], { color: C.dusk, w: clamp(6 * s, 3, 8) * (0.7 + 0.6 * R()), p: 0.5, hand: 0.6 })
    }
    const sheen = T.top.map((p, i) => {
      const q = T.mid[i]
      return [lerp(p[0], q[0], 0.28), lerp(p[1], q[1], 0.28)]
    })
    ink.pen(sheen.slice(Math.floor(sheen.length * 0.3), Math.floor(sheen.length * 0.55)), { ink: 'white', w: 3, p: 0.85, hand: 0.6 })
    ink.pen(sheen.slice(Math.floor(sheen.length * 0.62), Math.floor(sheen.length * 0.8)), { ink: 'white', w: 2.6, p: 0.75, hand: 0.6 })
    pen(T.top, { p: 0.66 })
    pen([...T.capStart.slice().reverse(), ...T.bot], { p: 0.6 })
    ink.hatch(T.cut(0.25, 0.9).belly, { angle: 14, gap: clamp(5 * s, 4.5, 7), p: 0.3, w: 2, ink: 'blue', len: 30, coverage: 0.55 })
  })

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(PP(JAW), true, 3)
    coat(ink, jaw, { color: C.ivory, w: clamp(5 * s, 3, 7), angle: 4 })
    tint(ink, dense(PP([[112, 8], [150, 7.5], [190, 6], [180, 10], [140, 11], [114, 12]]), true, 3), C.slate, { w: clamp(4 * s, 2.6, 6), p: 0.7, angle: 4, register: 0 })
    tint(ink, dense(PP([[118, 9], [160, 8], [186, 7.5], [160, 10], [120, 11]]), true, 3), C.rose, { w: 3, p: 0.6, angle: 2, register: 0 })
    pen(jaw, { closed: true, p: 0.62 })
    for (let i = 0; i < 9; i++) {
      const x = 126 + i * 7.6
      const y = lerp(8.4, 6.2, (x - 124) / 66)
      const tooth = [P([x - 2, y]), P([x, y - 6.5]), P([x + 2, y])]
      ink.wax(tooth, { color: C.ivory, w: 2.6, p: 1.1, hand: 0 })
      pen(tooth, { ink: 'blue', w: 2, p: 0.55, hand: 0 })
    }
  })
  ink.bind(rig.rigid('head'), () => {
    const sk = dense(PP(SKULL), true, 3)
    coat(ink, sk, { color: C.slate, w: clamp(7 * s, 3.4, 10), angle: 10 })
    tint(ink, dense(PP([[110, -12], [122, -17], [138, -18], [154, -15], [170, -10], [186, -5], [198, 0], [170, -3], [140, -6], [114, -4]]), true, 3), C.navy, { w: clamp(6 * s, 3, 8), p: 0.95, angle: 12, register: 0.05 })
    tint(ink, dense(PP([[114, 4], [146, 2], [186, 2], [198, 3], [186, 5], [146, 6.5], [114, 8]]), true, 3), C.ivory, { w: 3, p: 0.9, angle: 4, register: 0 })
    pen(sk, { closed: true, p: 0.66 })
    for (let i = 0; i < 10; i++) {
      const x = 124 + i * 7.4
      const y = lerp(7.5, 5, (x - 126) / 66)
      const tooth = [P([x - 2, y]), P([x, y + 7]), P([x + 2, y])]
      ink.wax(tooth, { color: C.ivory, w: 2.6, p: 1.1, hand: 0 })
      pen(tooth, { ink: 'blue', w: 2, p: 0.55, hand: 0 })
    }
    ink.dot(...P([192, -1]), 1.2 * s + 0.4, { ink: 'night' })
    pen(PP([[150, -15], [166, -11]]), { p: 0.4, w: 2 })
  })
  const eyeAt = P([136, -8])
  const look = eye(ink, rig, { at: eyeAt, r: 6 * s, skin: C.navy, iris: C.marigold, pupilR: 0.55, lw: 2.2, ink: 'night', travel: 0.3 })
  ink.bind(rig.rigid('head'), () => {
    pen([P([128, -14]), P([136, -16.5]), P([145, -13])], { p: 0.6, w: 2.4 })
  })
  paddle('hindN', HIND, [-44, 20], 1, false)
  paddle('foreN', FORE, [64, 18], 1, false)

  const phase = R() * TAU
  const st = { x: 0, y: 0, rot: 0 }
  const tailN = sp.tail.length
  function pose(t, q = {}) {
    st.x = q.x ?? st.x
    st.y = q.y ?? st.y
    st.rot = q.rot ?? 0
    rig.place({ x: st.x, y: st.y, rot: st.rot, flip: !!q.flip })
    const w = t * (q.beat ?? 3) + phase
    const amp = q.amp ?? 1
    const arch = q.arch ?? 0
    rig.set('body', { rot: 0 })
    for (let i = 0; i < tailN; i++) {
      const k = (i + 1) / tailN
      rig.set(sp.tail[i], { rot: -arch * 0.12 + amp * 0.07 * k * k * Math.sin(w - i * 0.8) })
    }
    for (let i = 0; i < sp.back.length; i++) rig.set(sp.back[i], { rot: arch * 0.08 + amp * 0.012 * Math.sin(w + 0.6 + i * 0.5) })
    rig.set('fluke', { rot: amp * 0.14 * Math.sin(w - tailN * 0.8 + 0.5) + (q.fluke ?? 0) })
    rig.set('head', { rot: (q.nod ?? 0) - (q.jaw ?? 0) * 0.34 })
    rig.set('jaw', { rot: (q.jaw ?? 0) * 0.72 })
    const fin = q.fins ?? 0
    rig.set('foreN', { rot: 0.1 * Math.sin(w * 0.5) + fin * 0.75 })
    rig.set('foreF', { rot: 0.1 * Math.sin(w * 0.5 + 0.7) + fin * 0.95 })
    rig.set('hindN', { rot: 0.1 * Math.sin(w * 0.5 + 1.6) - fin * 0.5 })
    rig.set('hindF', { rot: 0.08 * Math.sin(w * 0.5 + 2.2) - fin * 0.4 })
    look.blink(Math.max(q.blink ?? 0, blinkAt(t + phase, 5.3, phase)))
    if (q.look) {
      rig.solve()
      const e = rig.point('head', eyeAt)
      const c = Math.cos(-st.rot)
      const sn = Math.sin(-st.rot)
      const dx = q.look[0] - e[0]
      const dy = q.look[1] - e[1]
      look.look((dx * c - dy * sn) * (q.flip ? -1 : 1), dx * sn + dy * c)
    }
  }
  return { ink, rig, layer, pose, state: st, P, snout: P([196, 8]) }
}
