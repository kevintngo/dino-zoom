import { C } from './palette.js'
import { rng, clamp, lerp, smooth, ease } from '../engine/rng.js'
import { dense, spline, arc } from '../engine/geom.js'
import { tube, coat, tint, stripes, limb, toes, spineRig, legRig, wave, scaleSpec } from './beast.js'

const SPINE = [
  [-150, -84, 1.5, 1.5],
  [-118, -86, 5, 6],
  [-86, -87, 10, 12],
  [-52, -88, 16, 19],
  [-16, -88, 23, 30],
  [18, -90, 24, 31],
  [46, -96, 21, 27],
  [66, -108, 16, 19],
  [80, -124, 13, 14]
]
const HIP = 4
const SKULL = [
  [72, -136],
  [84, -148],
  [100, -153],
  [116, -147],
  [136, -143],
  [152, -137],
  [159, -125],
  [155, -114],
  [130, -112],
  [104, -114],
  [84, -116],
  [70, -123]
]
const JAW = [
  [76, -119],
  [104, -114],
  [130, -112],
  [151, -114],
  [149, -104],
  [128, -97],
  [100, -97],
  [80, -104]
]
const LEG = [
  [-14, -78],
  [10, -44],
  [-8, -16],
  [16, -1]
]

export const bendOf = (J) => {
  const dx = J[2][0] - J[0][0]
  const dy = J[2][1] - J[0][1]
  return (J[1][0] - J[0][0]) * -dy + (J[1][1] - J[0][1]) * dx < 0 ? -1 : 1
}

export function trex(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const J = scaleSpec(SPINE, s)
  const colors = { base: C.sand, back: C.teal, stripe: C.pine, belly: C.peach, rim: C.butter, ...(o.colors ?? {}) }
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.45
  ink.boilWax = 0.26
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const HB = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [HB[0], HB[1]] })
  rig.bone('jaw', { parent: 'head', at: P([80, -117]) })
  const far = LEG.map((p) => P([p[0] + 15, p[1]]))
  const near = LEG.map(P)
  const legF = legRig(rig, 'F', far)
  const legN = legRig(rig, 'N', near)
  rig.bone('armF', { parent: 'back1', at: P([58, -80]) })
  rig.bone('armN', { parent: 'back1', at: P([52, -78]) })
  const lw = clamp(2.8 * Math.sqrt(s), 2.3, 3.4)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.64, ...q })
  const radii = [17 * s, 10 * s, 6 * s, 4.6 * s]

  limb(ink, rig, legF, far, radii.map((v) => v * 0.94), { base: colors.base, tone: colors.stripe, tp: 0.75, lw })
  toes(ink, rig, 'footF', far[3], 0.1, 15 * s, { lw })
  ink.bind(rig.rigid('armF'), () => pen(PP([[58, -80], [66, -68], [75, -67]]), { p: 0.5 }))

  const T = tube(J, { step: 5 * Math.max(0.6, s), capStart: false })
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: 14 * s, angle: 14 })
    tint(ink, T.belly, colors.belly, { w: 11 * s, p: 0.72, angle: 8, coverage: 0.9 })
    const flank = [...T.top, ...T.top.map((q, i) => T.pointAt(i / (T.top.length - 1), 0.42)).reverse().map((q) => [q[0], q[1]])]
    tint(ink, flank, colors.back, { w: 11 * s, p: 1.0, angle: -20, register: 0.3 })
    tint(ink, T.back, colors.stripe, { w: 9 * s, p: 0.5, angle: 30, coverage: 0.8 })
    stripes(ink, T, { color: colors.stripe, n: 13, from: 0.06, to: 0.9, w: 6.5 * s, p: 0.85, reach: 0.1 })
    const rimPts = T.top.filter((p, i) => i % 3 === 0).map((p) => [p[0] + 1.5 * s, p[1] + 4 * s])
    ink.wax(rimPts.slice(2), { color: colors.rim, w: 4.6 * s, p: 0.95, hand: 0.5 })
    pen(T.top, { p: 0.7 })
    pen(T.bot, { p: 0.62 })
    ink.hatch(T.cut(0.34, 0.74).belly, { angle: 62, gap: 4.6, p: 0.38, w: 2.1, ink: 'blue', len: 16, coverage: 0.85 })
  })

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(PP(JAW), true, 4)
    coat(ink, jaw, { color: colors.base, w: 7 * s, angle: 4 })
    tint(ink, jaw, colors.belly, { w: 6 * s, p: 0.6, angle: 20, coverage: 0.8 })
    tint(ink, dense(PP([[84, -112], [128, -108], [146, -110], [140, -104], [104, -104]]), true, 4), C.rose, { w: 4 * s, p: 0.7, angle: 0 })
    pen(spline(PP([[151, -114], [149, -104], [128, -97], [100, -97], [80, -104]]), false, 4), { p: 0.66 })
    for (let i = 0; i < 4; i++) ink.pen(PP([[112 + i * 9, -112], [113 + i * 9, -117]]), { ink: 'white', w: 2.4, p: 1, hand: 0 })
  })

  ink.bind(rig.rigid('head'), () => {
    const skull = dense(PP(SKULL), true, 4)
    coat(ink, skull, { color: colors.base, w: 10 * s, angle: 10 })
    tint(ink, dense(PP([[72, -136], [84, -148], [100, -153], [116, -147], [136, -143], [152, -137], [146, -130], [120, -134], [96, -138], [76, -128]]), true, 4), colors.back, { w: 7 * s, p: 0.85, angle: -16 })
    tint(ink, dense(PP([[84, -118], [104, -116], [130, -114], [154, -116], [156, -124], [130, -122], [100, -124]]), true, 4), colors.belly, { w: 6 * s, p: 0.6, angle: 6 })
    ink.wax(PP([[86, -146], [100, -151], [116, -146], [136, -142]]), { color: colors.rim, w: 3.6 * s, p: 0.95, hand: 0.4 })
    pen(skull, { closed: true, p: 0.7 })
    for (let i = 0; i < 6; i++) ink.pen(PP([[106 + i * 8, -113], [107 + i * 8, -107.5 - (i % 2)]]), { ink: 'white', w: 2.6, p: 1, hand: 0 })
    pen(PP([[86, -116], [104, -114], [130, -112], [154, -114]]), { p: 0.5, w: lw * 0.9 })
    ink.dot(...P([152, -131]), 1.4 * s + 0.4, { ink: 'deep' })
    const e = P([103, -137])
    ink.dot(e[0], e[1], 3.4 * s, { tool: 'wax', color: C.butter, p: 1.15 })
    ink.dot(e[0] + 0.6 * s, e[1] + 0.3 * s, 1.5 * s + 0.6, { ink: 'night', p: 0.95 })
    ink.wax(PP([[93, -145], [104, -146], [115, -141]]), { color: colors.stripe, w: 4.4 * s, p: 1.05, hand: 0.3 })
    pen(PP([[93, -144], [104, -145], [116, -140]]), { ink: 'deep', p: 0.8 })
    pen(PP([[122, -139], [130, -141], [138, -138]]), { p: 0.4, w: lw * 0.85 })
  })

  limb(ink, rig, legN, near, radii, { base: colors.base, tone: colors.back, tp: 0.6, lw, shade: true, gap: 4.6 })
  toes(ink, rig, 'footN', near[3], 0.1, 16 * s, { lw })
  ink.bind(rig.rigid('body'), () => {
    pen(arc(...P([-10, -80]), 20 * s, 2.4, 5.2, 8, 24 * s), { p: 0.42, w: lw * 0.9 })
  })
  ink.bind(rig.rigid('armN'), () => {
    ink.wax(PP([[52, -78], [60, -66], [70, -65]]), { color: colors.base, w: 4.6 * s, p: 1.1, hand: 0.3 })
    pen(PP([[52, -78], [60, -66], [70, -65]]), { p: 0.7 })
    pen(PP([[70, -65], [75, -62]]), { p: 0.64, w: lw * 0.9 })
    pen(PP([[70, -65], [75, -67]]), { p: 0.64, w: lw * 0.9 })
  })

  const R = rng(name)
  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip }
  const feet = { F: [far[2][0], far[2][1]], N: [near[2][0], near[2][1]] }
  const bend = bendOf(near)
  const mouthAt = P([150, -112])

  function pose(t, q = {}) {
    const tt = t + phase
    const breathe = Math.sin(tt * 1.3)
    const roar = q.roar ?? 0
    const lift = q.lift ?? 0
    const lean = (q.lean ?? 0) - lift * 0.05
    rig.place({ x: st.x, y: st.y, flip: st.flip })
    rig.set('body', { rot: lean, ty: (q.bob ?? 0) * s + 0.6 * breathe * s })
    rig.set('back0', { sy: 1 + 0.022 * breathe })
    wave(rig, sp.tail, tt, { amp: 0.03 + (q.wag ?? 0) * 0.05, speed: 0.9, lag: 0.7, grow: 1.35, bias: lift * 0.22 })
    rig.set('back2', { rot: -lift * 0.16 + 0.012 * Math.sin(tt * 0.7) })
    rig.set('back3', { rot: -lift * 0.2 })
    rig.set('head', { rot: -lift * 0.3 + (q.nod ?? 0) + 0.025 * Math.sin(tt * 0.6 + 1) })
    rig.set('jaw', { rot: 0.03 + roar * 0.62 + 0.02 * Math.max(0, breathe) })
    const tw = Math.max(0, Math.sin(tt * 2.3) - 0.6) * 2.5
    rig.set('armN', { rot: 0.1 * Math.sin(tt * 1.1) + tw * 0.5 * Math.sin(tt * 19) - roar * 0.5 })
    rig.set('armF', { rot: 0.1 * Math.sin(tt * 1.1 + 1.4) + tw * 0.4 * Math.sin(tt * 17 + 1) - roar * 0.5 })
    rig.solve()
    for (const tag of ['F', 'N']) {
      const base = feet[tag]
      const target = rig.point('root', [base[0], base[1] - (q.step?.[tag] ?? 0) * s])
      rig.ik(`thigh${tag}`, `shin${tag}`, target, bend)
      const shin = rig.get(`shin${tag}`)
      const thigh = rig.get(`thigh${tag}`)
      rig.set(`foot${tag}`, { rot: -(shin.rot + thigh.rot) - lean })
    }
  }

  const mouth = () => rig.point('head', mouthAt)
  const aim = () => {
    const a = rig.point('head', P([110, -112]))
    const b = rig.point('head', P([170, -110]))
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  }
  return { ink, rig, layer, pose, state: st, mouth, aim, P, phase, s }
}

export function roarCurve(u) {
  if (!(u >= 0 && u <= 1)) return { lift: 0, roar: 0, u: -1 }
  const lift = u < 0.12 ? -0.25 * ease.sine(u / 0.12) : u < 0.3 ? lerp(-0.25, 1, ease.out((u - 0.12) / 0.18)) : u < 0.78 ? 1 : 1 - ease.sine((u - 0.78) / 0.22)
  const roar = smooth(0.18, 0.32, u) * (1 - smooth(0.7, 0.86, u))
  return { lift, roar, u }
}

export const roarAt = (t, period = 13, at = 5.5, len = 3.4) => roarCurve(((t % period) - at) / len)
