import { C } from './palette.js'
import { rng, clamp, lerp, smooth } from '../engine/rng.js'
import { dense, spline, arc } from '../engine/geom.js'
import { tube, coat, tint, limb, spineRig, legRig, wave, scaleSpec } from './beast.js'
import { bendOf } from './trex.js'

const SPINE = [
  [-122, -44, 1.5, 1.5],
  [-100, -58, 6, 7],
  [-76, -71, 13, 15],
  [-44, -80, 23, 27],
  [-8, -82, 27, 33],
  [26, -78, 25, 31],
  [48, -70, 18, 21]
]
const HIP = 3
const FRILL = [
  [44, -48],
  [26, -74],
  [18, -104],
  [24, -130],
  [44, -144],
  [66, -140],
  [80, -120],
  [84, -98],
  [74, -74],
  [62, -54]
]
const FACE = [
  [58, -100],
  [80, -98],
  [100, -84],
  [116, -72],
  [128, -60],
  [136, -46],
  [129, -38],
  [112, -42],
  [94, -40],
  [74, -42],
  [60, -50],
  [53, -66]
]
const HORN = [
  [70, -95],
  [84, -114],
  [102, -128],
  [124, -135],
  [108, -119],
  [94, -104],
  [86, -93]
]
const FRONT = [
  [30, -52],
  [25, -28],
  [31, -8],
  [38, -1]
]
const HIND = [
  [-40, -58],
  [-27, -32],
  [-38, -10],
  [-30, -1]
]

export function triceratops(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const J = scaleSpec(SPINE, s)
  const colors = { base: C.sand, back: C.clay, stripe: C.umber, belly: C.peach, rim: C.butter, frill: C.tangerine, spot: C.marigold, pupil: C.umber, ...(o.colors ?? {}) }
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.45
  ink.boilWax = 0.26
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const HB = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [HB[0], HB[1]] })
  rig.bone('jaw', { parent: 'head', at: P([64, -44]) })
  const lw = clamp(2.8 * Math.sqrt(s), 2.3, 3.4)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.64, ...q })
  const fixed = ['body', 'body', 'body']
  const frontF = FRONT.map((p) => P([p[0] + 11, p[1] - 1]))
  const hindF = HIND.map((p) => P([p[0] + 12, p[1] - 1]))
  const frontN = FRONT.map(P)
  const hindN = HIND.map(P)
  const paw = legRig(rig, 'P', frontN, 'back1')
  const fr = [12 * s, 10 * s, 9 * s, 8.4 * s]
  const hr = [16 * s, 11.5 * s, 9.5 * s, 9 * s]
  const nails = (bone, at) => {
    ink.bind(rig.rigid(bone), () => {
      for (let i = -1; i <= 1; i++) pen(arc(at[0] + i * 4.4 * s + 2 * s, at[1] + 1.5 * s, 2.6 * s, Math.PI, Math.PI * 2, 4, 4 * s), { w: lw * 0.85, p: 0.6 })
    })
  }

  limb(ink, rig, fixed, hindF, hr.map((v) => v * 0.92), { base: colors.base, tone: colors.stripe, tp: 0.7, lw })
  limb(ink, rig, fixed, frontF, fr.map((v) => v * 0.92), { base: colors.base, tone: colors.stripe, tp: 0.7, lw })

  const T = tube(J, { step: 5 * Math.max(0.6, s), capStart: false })
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: 14 * s, angle: 14 })
    tint(ink, T.belly, colors.belly, { w: 11 * s, p: 0.7, angle: 8, coverage: 0.9 })
    tint(ink, T.back, colors.back, { w: 11 * s, p: 0.9, angle: -20 })
    const R2 = rng(name, 'spots')
    for (let i = 0; i < 12; i++) {
      const a = T.pointAt(0.1 + 0.8 * (i / 11), -0.75 + R2() * 0.5)
      ink.wax([[a[0] - 3 * s, a[1]], [a[0] + 3 * s, a[1] + 2 * s * (R2() - 0.5)]], { color: colors.stripe, w: (6 + R2() * 4) * s, p: 0.85, hand: 0.3 })
    }
    const rimPts = T.top.filter((p, i) => i % 3 === 0).map((p) => [p[0] + 1.5 * s, p[1] + 4 * s])
    ink.wax(rimPts.slice(2, -2), { color: colors.rim, w: 4.6 * s, p: 0.95, hand: 0.5 })
    pen(T.top, { p: 0.7 })
    pen(T.bot, { p: 0.62 })
    ink.hatch(T.cut(0.4, 0.86).belly, { angle: 62, gap: 4.6, p: 0.38, w: 2.1, ink: 'blue', len: 16, coverage: 0.85 })
  })

  limb(ink, rig, fixed, hindN, hr, { base: colors.base, tone: colors.back, tp: 0.55, lw, shade: true, gap: 4.6 })
  nails('body', hindN[3])
  ink.bind(rig.rigid('body'), () => pen(arc(...P([-36, -62]), 19 * s, 2.5, 5.4, 8, 22 * s), { p: 0.42, w: lw * 0.9 }))
  limb(ink, rig, paw, frontN, fr, { base: colors.base, tone: colors.back, tp: 0.5, lw, shade: true, gap: 4.6 })
  nails('footP', frontN[3])

  ink.bind(rig.rigid('head'), () => {
    const farHorn = dense(PP(HORN.map((p) => [p[0] + 9, p[1] - 1])), true, 4)
    coat(ink, farHorn, { color: C.sand, w: 5 * s, angle: 50 })
    pen(farHorn, { closed: true, p: 0.5, w: lw * 0.9 })
    const frill = dense(PP(FRILL), true, 5)
    coat(ink, frill, { color: colors.base, w: 9 * s, angle: 30 })
    const inner = FRILL.map((p) => [52 + (p[0] - 52) * 0.8, -96 + (p[1] + 96) * 0.8])
    coat(ink, dense(PP(inner), true, 5), { color: colors.frill, w: 8 * s, angle: -30 })
    tint(ink, dense(PP([[38, -120], [52, -132], [64, -118], [56, -100], [40, -102]]), true, 4), colors.spot, { w: 5 * s, p: 1.1, angle: 20, register: 0.2 })
    ink.wax(PP([[46, -112], [53, -117]]), { color: colors.pupil, w: 5 * s, p: 1, hand: 0.2 })
    tint(ink, dense(PP([[46, -90], [62, -92], [66, -74], [52, -66]]), true, 4), colors.stripe, { w: 5 * s, p: 0.7, angle: 60, register: 0.2 })
    const rimPts = spline(PP(FRILL.slice(1, 8)), false, 3)
    const n = 8
    for (let i = 0; i < n; i++) {
      const a = rimPts[Math.round(((i + 0.1) / n) * (rimPts.length - 1))]
      const b = rimPts[Math.round(((i + 0.9) / n) * (rimPts.length - 1))]
      const mx = (a[0] + b[0]) / 2
      const my = (a[1] + b[1]) / 2
      const c = P([52, -96])
      const d = Math.hypot(mx - c[0], my - c[1]) || 1
      const bump = spline([a, [mx + ((mx - c[0]) / d) * 4.6 * s, my + ((my - c[1]) / d) * 4.6 * s], b], false, 3)
      ink.wax(bump, { color: C.butter, w: 4.4 * s, p: 1.1, hand: 0.2 })
      pen(bump, { p: 0.66, w: lw * 0.9 })
    }
    ink.wax(spline(PP(FRILL.slice(2, 5)), false, 4).map((p) => [p[0] + 3 * s, p[1] + 3 * s]), { color: C.ivory, w: 3 * s, p: 0.9, hand: 0.4 })
  })

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(PP([[62, -46], [92, -42], [112, -43], [125, -41], [119, -34], [100, -32], [76, -34]]), true, 4)
    coat(ink, jaw, { color: colors.base, w: 6 * s, angle: 4 })
    tint(ink, jaw, colors.belly, { w: 5 * s, p: 0.7, angle: 20 })
    pen(spline(PP([[125, -41], [119, -34], [100, -32], [76, -34], [62, -42]]), false, 4), { p: 0.64 })
  })

  ink.bind(rig.rigid('head'), () => {
    const face = dense(PP(FACE), true, 4)
    coat(ink, face, { color: colors.base, w: 10 * s, angle: 10 })
    tint(ink, dense(PP([[58, -100], [80, -98], [100, -84], [116, -72], [126, -60], [116, -58], [98, -68], [78, -78], [56, -76]]), true, 4), colors.back, { w: 7 * s, p: 0.9, angle: -16 })
    tint(ink, dense(PP([[60, -50], [72, -41], [92, -39], [110, -42], [112, -52], [90, -52], [66, -60]]), true, 4), colors.belly, { w: 6 * s, p: 0.7, angle: 6 })
    const beak = dense(PP([[118, -70], [128, -60], [136, -46], [129, -38], [115, -42], [112, -56]]), true, 3)
    coat(ink, beak, { color: C.ivory, w: 6 * s, angle: 60 })
    pen(PP([[118, -70], [113, -56], [115, -42]]), { p: 0.5, w: lw * 0.85 })
    pen(spline(PP([[58, -100], [80, -98], [100, -84], [116, -72], [128, -60], [136, -46], [129, -38], [112, -42], [94, -43], [70, -45]]), false, 4), { p: 0.7 })
    pen(spline(PP([[58, -50], [52, -66], [56, -84]]), false, 4), { p: 0.5, w: lw * 0.9 })
    const nose = PP([[107, -79], [115, -95], [121, -70]])
    coat(ink, nose, { color: C.ivory, w: 4 * s, angle: 70 })
    pen(nose, { p: 0.7 })
    const horn = dense(PP(HORN), true, 4)
    coat(ink, horn, { color: C.ivory, w: 5.4 * s, angle: 50 })
    ink.wax(PP([[75, -99], [87, -115], [103, -127]]), { color: C.butter, w: 3 * s, p: 1, hand: 0.3 })
    pen(horn, { closed: true, p: 0.72 })
    pen(PP([[74, -94], [80, -92], [86, -93]]), { p: 0.5, w: lw * 0.85 })
    const e = P([82, -83])
    ink.dot(e[0], e[1], 3.2 * s, { tool: 'wax', color: C.butter, p: 1.15 })
    ink.dot(e[0] + 0.5 * s, e[1], 1.5 * s + 0.6, { ink: 'night', p: 0.95 })
    pen(PP([[76, -88], [83, -89], [89, -85]]), { ink: 'deep', p: 0.75, w: lw * 0.9 })
    ink.dot(...P([125, -58]), 1.2 * s + 0.4, { ink: 'deep' })
    const spike = PP([[58, -52], [55, -41], [65, -46]])
    coat(ink, spike, { color: C.ivory, w: 3.4 * s, angle: 60 })
    pen(spike, { p: 0.6, w: lw * 0.85 })
  })

  const R = rng(name)
  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip }
  const foot = [frontN[2][0], frontN[2][1]]
  const bend = bendOf(frontN)

  function pose(t, q = {}) {
    const tt = t + phase
    const breathe = Math.sin(tt * 1.1)
    const low = q.low ?? 0
    rig.place({ x: st.x, y: st.y, flip: st.flip })
    rig.set('body', { rot: low * 0.035 })
    rig.set('back0', { sy: 1 + 0.02 * breathe })
    wave(rig, sp.tail, tt, { amp: 0.05 + (q.wag ?? 0) * 0.08, speed: 1.2, lag: 0.8, grow: 1.3, bias: -low * 0.1 })
    rig.set('back2', { rot: low * 0.1 })
    rig.set('head', { rot: low * 0.34 + (q.nod ?? 0) + 0.02 * Math.sin(tt * 0.7 + 2) })
    rig.set('jaw', { rot: 0.02 + (q.jaw ?? 0) * 0.3 })
    rig.solve()
    const sw = q.paw ?? 0
    const lift = q.lift ?? 0
    const target = rig.point('root', [foot[0] + sw * 11 * s, foot[1] - lift * 8 * s])
    rig.ik('thighP', 'shinP', target, bend)
    const shin = rig.get('shinP')
    const thigh = rig.get('thighP')
    rig.set('footP', { rot: -(shin.rot + thigh.rot) - low * 0.035 - low * 0.05 + lift * 0.3 })
  }

  const hoof = () => rig.point('root', [foot[0] + 8 * s, -1 * s])
  return { ink, rig, layer, pose, state: st, hoof, P, phase, s }
}

export function pawCurve(u) {
  if (!(u >= 0 && u <= 1)) return { low: 0, paw: 0, lift: 0, u: -1, scrape: -1 }
  const low = smooth(0, 0.18, u) * (1 - smooth(0.82, 1, u))
  const k = clamp((u - 0.2) / 0.56)
  const c = (k * 3) % 1
  const on = k > 0 && k < 1 ? 1 : 0
  const paw = on * (c < 0.35 ? lerp(-0.6, 1, c / 0.35) : lerp(1, -0.6, (c - 0.35) / 0.65))
  const lift = on * (c < 0.35 ? Math.sin((c / 0.35) * Math.PI) : 0)
  return { low, paw, lift, u, scrape: on && c >= 0.35 ? (c - 0.35) / 0.65 : -1 }
}

export const pawAt = (t, period = 9, at = 2, len = 4.2) => pawCurve(((t % period) - at) / len)
