import { C } from './palette.js'
import { rng, clamp } from '../engine/rng.js'
import { dense, ellipse } from '../engine/geom.js'
import { tube, coat, tint, limb, spineRig, legRig, wave, blinkAt } from './beast.js'

const SPINE = [
  [-128, -60, 1.5, 1.5],
  [-100, -63, 5, 5],
  [-72, -70, 10, 11],
  [-45, -82, 17, 20],
  [-16, -94, 24, 34],
  [22, -90, 23, 36],
  [54, -74, 17, 25],
  [76, -56, 10.5, 12],
  [94, -40, 7.5, 8],
  [108, -28, 6.5, 6.5]
]
const HIP = 4
const SKULL = [
  [102, -33],
  [111, -38],
  [124, -34],
  [136, -25],
  [140, -17],
  [135, -12],
  [121, -14],
  [108, -19]
]
const HIND = [
  [-14, -66],
  [-3, -35],
  [-12, -9],
  [-1, -3]
]
const FORE = [
  [52, -50],
  [44, -27],
  [50, -9],
  [59, -3]
]

export function stego(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const J = SPINE.map((j) => j.map((v) => v * s))
  const colors = { base: C.moss, back: C.pine, belly: C.butter, dark: C.pine, plate: C.ivory, blush: C.peach, plateFar: C.sand, shadow: C.pine, ...(o.colors ?? {}) }
  const { ink, rig, layer } = o.into ?? S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.4
  ink.boilWax = 0.2
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const last = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [last[0], last[1]] })
  const lw = clamp(2.5 * Math.sqrt(s), 2.2, 3.2)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.6, ...q })
  const T = tube(J, { step: 4 * Math.max(0.6, s), capStart: false })
  const R = rng(name)

  ink.bind(rig.rigid('root'), () => {
    const sh = ellipse(22 * s, 1 * s, 96 * s, 8 * s, 18)
    ink.scribble(sh, { color: colors.shadow, w: 7 * s, p: 0.5, angle: 2, register: 0.2 })
    ink.hatch(sh, { angle: 12, gap: 6, p: 0.3, w: 2.1, ink: 'blue', len: 30, coverage: 0.8 })
  })

  const plate = (t, h, b, far) => {
    const q = T.pointAt(t, -0.82)
    const a = q[2]
    const tx = Math.cos(a)
    const ty = Math.sin(a)
    const nx = Math.sin(a)
    const ny = -Math.cos(a)
    const at = (u, v) => [q[0] + tx * u + nx * v, q[1] + ty * u + ny * v]
    const shape = dense([at(-b, 0), at(-b * 1.2, h * 0.42), at(-b * 0.5, h * 0.84), at(b * 0.1, h), at(b * 0.7, h * 0.8), at(b * 1.22, h * 0.4), at(b, 0)], true, 3)
    coat(ink, shape, { color: far ? colors.plateFar : colors.plate, w: clamp(h * 0.3, 3.6, 9), angle: -70 })
    if (!far) tint(ink, dense([at(-b * 1.1, h * 0.5), at(-b * 0.5, h * 0.84), at(b * 0.1, h), at(b * 0.7, h * 0.8), at(b * 1.1, h * 0.5)], true, 3), colors.blush, { w: clamp(h * 0.22, 3.2, 7), p: 0.8, angle: 20, register: 0.1 })
    else tint(ink, shape, colors.dark, { w: clamp(h * 0.25, 3.2, 7), p: 0.3, angle: 30, register: 0.1 })
    pen(shape.slice(0, shape.length - Math.round(shape.length * 0.16)), { p: far ? 0.45 : 0.6, w: lw * 0.92 })
    if (!far && h > 14 * s) {
      pen([at(-b * 0.3, h * 0.12), at(-b * 0.36, h * 0.55)], { p: 0.36, w: 2, hand: 0.3 })
      pen([at(b * 0.3, h * 0.12), at(b * 0.42, h * 0.5)], { p: 0.36, w: 2, hand: 0.3 })
    }
  }
  const row = (far) => {
    const n = far ? 8 : 9
    for (let i = 0; i < n; i++) {
      const t = (far ? 0.245 : 0.2) + i * 0.083
      const u = clamp((t - 0.12) / 0.82)
      const h = (9 + 34 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.9)), 1.2)) * s * (far ? 0.9 : 1) * (0.94 + 0.12 * R())
      plate(t, h, h * 0.36, far)
    }
  }
  const spike = (t, len, lean, far) => {
    const q = T.pointAt(t, -0.6)
    const a = q[2] - Math.PI / 2 - lean
    const tip = [q[0] + Math.cos(a) * len, q[1] + Math.sin(a) * len]
    const b = 2.6 * s + 0.6
    const nx = Math.sin(a)
    const ny = -Math.cos(a)
    const shape = [[q[0] + nx * b, q[1] + ny * b], tip, [q[0] - nx * b, q[1] - ny * b]]
    coat(ink, shape, { color: far ? colors.plateFar : colors.plate, w: 3.6, angle: (a * 180) / Math.PI })
    pen([shape[0], tip, shape[2]], { p: far ? 0.45 : 0.62, w: lw * 0.9, hand: 0.3 })
  }

  const legs = {}
  const mk = (tag, spec, radii, dx, dy) => {
    const joints = spec.map((p) => P([p[0] + dx, p[1] + dy]))
    legs[tag] = { joints, radii: radii.map((r) => r * s), names: legRig(rig, tag, joints) }
  }
  mk('hindF', HIND, [15, 10.5, 8, 4.2], 10, -3)
  mk('foreF', FORE, [10, 7.6, 6.6, 3.8], 9, -3)
  mk('hindN', HIND, [16.5, 11.5, 8.6, 4.6], 0, 0)
  mk('foreN', FORE, [11, 8.2, 7, 4], 0, 0)
  const drawLeg = (tag, far) => {
    const L = legs[tag]
    limb(ink, rig, L.names, L.joints, L.radii, { base: far ? colors.dark : colors.base, tone: far ? null : colors.back, tp: 0.5, cover: 0.6, lw, lp: far ? 0.48 : 0.6, shade: !far, gap: 5.5, step: 3, bw: Math.max(4, L.radii[0] * 0.8) })
  }
  drawLeg('hindF', true)
  drawLeg('foreF', true)

  ink.bind(sp.bind, () => {
    row(true)
    spike(0.035, 25 * s, 0.75, true)
    spike(0.1, 23 * s, 0.5, true)
    coat(ink, T.poly, { color: colors.base, w: 10 * s, angle: 16 })
    tint(ink, T.back, colors.back, { w: 8.5 * s, p: 0.72, angle: -22 })
    tint(ink, T.cut(0.26, 0.74).belly, colors.belly, { w: 8 * s, p: 0.6, angle: 8, coverage: 0.85 })
    for (let i = 0; i < 9; i++) {
      const t = 0.16 + i * 0.076 + (R() - 0.5) * 0.02
      const a = T.pointAt(t, -0.2)
      const b = T.pointAt(t + 0.01, 0.3 + 0.2 * R())
      ink.wax([[a[0], a[1]], [b[0], b[1]]], { color: colors.dark, w: 4 * s * (0.7 + 0.6 * R()), p: 0.5, hand: 0.5, boil: 0.14 })
    }
    pen(T.top, { p: 0.6 })
    pen(T.bot, { p: 0.58 })
    ink.hatch(T.cut(0.3, 0.72).belly, { angle: 58, gap: 4.8, p: 0.36, w: 2.1, ink: 'blue', len: 24, coverage: 0.8 })
    row(false)
    spike(0.02, 27 * s, 0.9, false)
    spike(0.085, 25 * s, 0.6, false)
  })

  ink.bind(rig.rigid('head'), () => {
    const skull = dense(SKULL.map(P), true, 3)
    coat(ink, skull, { color: colors.base, w: 5.5 * s, angle: 30 })
    tint(ink, dense(SKULL.slice(0, 4).concat([[120, -27], [108, -27]]).map(P), true, 3), colors.back, { w: 4 * s, p: 0.7, angle: 20, register: 0.1 })
    pen(skull, { closed: true, p: 0.6 })
    pen([P([139, -16]), P([130, -17.5]), P([123, -17])], { p: 0.5, w: 2.1, hand: 0.3 })
    const e = P([118, -28])
    ink.dot(e[0], e[1], 2.2 * s + 0.5, { ink: 'night', p: 0.95 })
    ink.pen([[e[0] + 0.3, e[1] - 1.2 * s], [e[0] + 1.4 * s, e[1] - 0.5 * s]], { ink: 'white', w: 2.2, p: 1, hand: 0 })
  })
  const e = P([118, -28])
  const er = 2.2 * s + 2
  rig.bone('lid', { parent: 'head', at: [e[0], e[1] - er] })
  ink.bind(rig.rigid('lid'), () => {
    ink.scribble(ellipse(e[0], e[1], er, er, 10), { color: colors.back, w: Math.max(3, er * 0.9), p: 1.15, gap: 2.4, angle: 0, register: 0, inset: 0.3 })
  })
  rig.set('lid', { sy: 0.02 })

  drawLeg('hindN', false)
  drawLeg('foreN', false)

  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip, mouth: [0, 0] }
  const neck = sp.back.slice(2)

  function pose(t, q = {}) {
    const tt = t + phase
    const up = q.up ?? 0
    rig.place({ x: st.x, y: st.y, flip: st.flip })
    rig.set('body', { rot: -up * 0.02 })
    rig.set('back0', { sy: 1 + 0.02 * Math.sin(tt * 1.6) })
    wave(rig, sp.tail, tt, { amp: 0.04 + (q.wag ?? 0) * 0.1, speed: 1.1 + (q.wag ?? 0) * 3, lag: 0.8, grow: 1.3, bias: q.tailUp ?? 0 })
    const gulp = (1 - up) * 0.012 * Math.sin(tt * 5.2)
    neck.forEach((b, i) => rig.set(b, { rot: -up * [0.2, 0.34, 0.3][i] + gulp }))
    rig.set('head', { rot: up * 0.5 + (q.tilt ?? 0) })
    rig.set('lid', { sy: 0.02 + 0.98 * Math.max(q.blink ?? 0, blinkAt(tt, 3.9, phase)) })
    rig.solve()
    const m = rig.point('head', P([138, -13]))
    st.mouth[0] = m[0]
    st.mouth[1] = m[1]
  }

  return { ink, rig, layer, pose, state: st, P }
}
