import { C } from './palette.js'
import { rng, clamp } from '../engine/rng.js'
import { dense, spline, ellipse } from '../engine/geom.js'
import { tube, coat, tint, stripes, eye, blinkAt, limb, toes, spineRig, legRig, wave, scaleSpec } from './beast.js'
import { shag } from './snow-yutyrannus.js'

const COL = { base: C.sand, back: C.umber, ring: C.bark, belly: C.ivory, beak: C.bark, rim: C.lagoon }

const SPINE = [
  [-170, -84, 0.8, 0.8],
  [-148, -79, 1.6, 1.6],
  [-124, -75, 2.4, 2.4],
  [-100, -71, 3.3, 3.3],
  [-76, -68, 4.4, 4.4],
  [-54, -66, 5.8, 6],
  [-32, -65, 8, 8.6],
  [-10, -64, 11.5, 13.5],
  [10, -65, 13.5, 15.5],
  [26, -70, 12, 13],
  [35, -80, 8, 8.4],
  [39, -92, 6.2, 6.2],
  [42, -104, 5.6, 5.6]
]
const HIP = 7
const SKULL = [[-5.5, -2.5], [-4, -8.5], [1.5, -12.5], [9, -13], [14.5, -10], [18.5, -6], [23, -2.2], [25, 0.6], [21, 3], [13, 4.2], [4.5, 4.6], [-3, 3.2]]
const BEAK = [[17, -6.4], [23.4, -2], [25.6, 0.8], [22, 3.4], [18, 2.6], [19, -1]]
const LEG = [[-4, -60], [11, -35], [-1, -13], [10, 0]]

function face(ink, rig, o) {
  const s = o.s
  const d = o.dir ?? 1
  const H = o.at
  const P = (p) => [H[0] + p[0] * s * d, H[1] + p[1] * s]
  const PP = (pts) => pts.map(P)
  const lw = o.lw
  ink.bind(rig.rigid(o.bone), () => {
    const skull = dense(PP(SKULL), true, 3)
    coat(ink, skull, { color: COL.base, w: 5 * s, angle: 12 })
    tint(ink, dense(PP([[-5.5, -2.5], [-4, -8.5], [1.5, -12.5], [9, -13], [14.5, -10], [17, -7], [10, -8.5], [2, -8], [-4, -2]]), true, 3), COL.back, { w: 3.6 * s, p: 0.85, angle: -10 })
    tint(ink, dense(PP([[-3, 1.2], [6, 2.4], [16, 2.2], [14, 4.3], [4.5, 4.6], [-3, 3.2]]), true, 3), COL.belly, { w: 3 * s, p: 0.95, angle: 6 })
    const beak = dense(PP(BEAK), true, 2)
    coat(ink, beak, { color: COL.beak, w: 2.6 * s, angle: 60 })
    ink.wax(PP([[-2, -10], [4, -13.2], [11, -13]]), { color: o.rim ?? COL.rim, w: 2 * s, p: 0.85, hand: 0.3 })
    ink.pen(spline(PP([[-4, -8.5], [1.5, -12.5], [9, -13], [14.5, -10], [18.5, -6], [23, -2.2], [25, 0.6], [21, 3], [13, 4.2]]), false, 2), { ink: 'night', w: lw, p: 0.42 })
    ink.pen(PP([[22, 1.4], [16, 1.6], [11, 1]]), { ink: 'night', w: 1.7, p: 0.45, hand: 0.2 })
    ink.dot(...P([20.5, -3]), 0.5 * s + 0.4, { ink: 'night' })
    for (const f of [[-6, -6], [-7.5, -2], [-6.5, 2]]) ink.wax([P(f), P([f[0] - 5, f[1] + 1.4])], { color: COL.back, w: 2.2 * s, p: 1, hand: 0.3 })
  })
  const EYE = P([7, -4.5])
  const look = eye(ink, rig, { at: EYE, r: 5.1 * s, bone: o.bone, pupil: `${o.bone}p`, lid: `${o.bone}l`, skin: COL.back, iris: C.umber, white: C.bark, pupilR: 0.66, lw: 1.6, ink: 'sepia', travel: 0.18, range: 160 })
  ink.bind(rig.rigid(`${o.bone}p`), () => {
    ink.wax([[EYE[0] - 2.6 * s * d, EYE[1] + 2.2 * s], [EYE[0] + 1.8 * s * d, EYE[1] + 3 * s]], { color: C.marigold, w: 1.6 * s, p: 0.8, hand: 0 })
  })
  return { P, EYE, look }
}

export function drinker(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const J = scaleSpec(SPINE, s)
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1 })
  ink.boilPen = 0.4
  ink.boilWax = 0.24
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const HB = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [HB[0], HB[1]] })
  rig.bone('tongue', { parent: 'head', at: [HB[0] + 22 * s, HB[1] + 2 * s] })
  const far = LEG.map((p) => P([p[0] + 6, p[1]]))
  const near = LEG.map(P)
  const legF = legRig(rig, 'F', far)
  const legN = legRig(rig, 'N', near)
  rig.bone('armF', { parent: 'back1', at: P([28, -62]) })
  rig.bone('armN', { parent: 'back1', at: P([24, -61]) })
  const lw = clamp(2.2 * Math.sqrt(s), 2, 2.6)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'night', w: lw, p: 0.5, ...q })

  limb(ink, rig, legF, far, [7.4 * s, 4.4 * s, 2.6 * s, 2.1 * s], { base: COL.back, tone: COL.ring, tp: 0.6, lw, ink: 'night', lp: 0.42 })
  toes(ink, rig, 'footF', far[3], 0.1, 7 * s, { lw: 1.9, ink: 'night' })
  ink.bind(rig.rigid('armF'), () => pen([P([28, -62]), P([33, -54]), P([38, -52])], { p: 0.4 }))

  const T = tube(J, { step: 3.4 * Math.max(0.7, s), capStart: false })
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: COL.base, w: 8 * s, angle: 16 })
    tint(ink, T.cut(0.5, 1).back, COL.back, { w: 6 * s, p: 0.85, angle: -20 })
    tint(ink, T.cut(0, 0.5).back, COL.back, { w: 5 * s, p: 0.6, angle: -10 })
    tint(ink, T.cut(0.55, 0.97).belly, COL.belly, { w: 5 * s, p: 0.95, angle: 10, coverage: 0.95 })
    stripes(ink, T, { color: COL.ring, n: 13, from: 0.03, to: 0.52, w: 4.4 * s, p: 0.95, reach: 1, lean: 0.004 })
    shag(ink, T, 0.5, 0.95, { len: 6 * s, lay: 0.7, w: 2.8, density: 1.1, colors: [COL.back, COL.ring, COL.base] })
    shag(ink, T, 0.55, 0.9, { side: 1, len: 5 * s, lay: 0.6, w: 2.6, density: 0.7, colors: [COL.belly, COL.base] })
    shag(ink, T, 0.04, 0.5, { len: 4 * s, lay: 0.78, w: 2.4, density: 0.5, colors: [COL.ring, COL.back] })
    ink.wax(T.cut(0.52, 0.92).top.map((p) => [p[0], p[1] + 2]), { color: COL.rim, w: 2.6 * s, p: 0.8, hand: 0.6 })
    pen(T.cut(0, 0.98).top, { p: 0.42 })
    pen(T.cut(0, 0.5).bot, { p: 0.38 })
    pen(T.cut(0.5, 1).bot, { p: 0.48 })
    ink.hatch(T.cut(0.58, 0.82).belly, { angle: 62, gap: 4, p: 0.3, w: 1.8, ink: 'sepia', len: 12, coverage: 0.7 })
  })

  limb(ink, rig, legN, near, [8.6 * s, 5 * s, 2.8 * s, 2.3 * s], { base: COL.base, tone: COL.back, tp: 0.75, lw, ink: 'night', lp: 0.5 })
  toes(ink, rig, 'footN', near[3], 0.1, 8 * s, { lw: 2, ink: 'night' })
  ink.bind(rig.rigid('armN'), () => {
    pen([P([24, -61]), P([29, -52]), P([35, -49.5])], { p: 0.55 })
    pen([P([35, -49.5]), P([38, -47.5])], { w: 1.8, p: 0.5 })
    pen([P([35, -49.5]), P([38.5, -50])], { w: 1.8, p: 0.5 })
  })
  ink.bind(rig.rigid('tongue'), () => {
    ink.wax([[HB[0] + 21 * s, HB[1] + 1.6 * s], [HB[0] + 28 * s, HB[1] + 4 * s]], { color: C.rose, w: 2.4 * s, p: 1.1, hand: 0 })
  })
  const fc = face(ink, rig, { s, at: [HB[0], HB[1]], bone: 'head', lw })

  const R = rng(name)
  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip }
  const feet = { F: [far[2][0], far[2][1]], N: [near[2][0], near[2][1]] }

  function pose(t, q = {}) {
    const tt = t + phase
    const dip = q.dip ?? 0
    const br = Math.sin(tt * 2.4)
    rig.place({ x: st.x, y: st.y, flip: st.flip })
    rig.set('body', { rot: dip * 0.26 + (q.lean ?? 0), ty: dip * 12 * s })
    rig.set('back0', { rot: dip * 0.06, sy: 1 + 0.03 * br })
    rig.set('back1', { rot: dip * 0.14 })
    rig.set('back2', { rot: dip * 0.46 + (q.nod ?? 0) * 0.5 })
    rig.set('back3', { rot: dip * 0.4 + (q.nod ?? 0) * 0.5 })
    rig.set('head', { rot: dip * 0.22 + (q.tilt ?? 0) })
    wave(rig, sp.tail, tt, { amp: 0.025 + (q.wag ?? 0) * 0.06, speed: 1 + (q.wag ?? 0) * 3, lag: 0.6, grow: 1.18, bias: -dip * 0.3 + (q.tailUp ?? 0) })
    const tg = clamp(q.tongue ?? 0)
    rig.set('tongue', { tx: (-7 + 7 * tg) * s, ty: (-2 + 2 * tg) * s })
    rig.set('armN', { rot: 0.1 * Math.sin(tt * 1.3) + dip * 0.3 })
    rig.set('armF', { rot: 0.1 * Math.sin(tt * 1.3 + 1) + dip * 0.3 })
    fc.look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 4.1, phase)))
    if (q.look) {
      const h = rig.point('head', fc.EYE)
      fc.look.look((q.look[0] - h[0]) * (st.flip ? -1 : 1), q.look[1] - h[1])
    }
    rig.solve()
    for (const tag of ['F', 'N']) {
      const base = feet[tag]
      const target = rig.point('root', [base[0], base[1]])
      rig.ik(`thigh${tag}`, `shin${tag}`, target, 1)
      const shin = rig.get(`shin${tag}`)
      const thigh = rig.get(`thigh${tag}`)
      rig.set(`foot${tag}`, { rot: -(shin.rot + thigh.rot) - dip * 0.26 })
    }
  }
  const beak = () => rig.point('head', fc.P([25, 1]))
  const eyeAt = () => rig.point('head', fc.EYE)
  return { ink, rig, layer, pose, state: st, beak, eyeAt, phase }
}

export function peeker(pup, tag, o = {}) {
  const s = o.s ?? 1
  const { ink, rig } = pup
  const NECK = scaleSpec(
    [
      [2, 10, 10, 10],
      [4, -8, 8, 8],
      [7, -22, 6.6, 6.6],
      [11, -32, 5.6, 5.6]
    ],
    s
  )
  rig.bone(tag, { at: [o.x ?? 0, o.y ?? 0] })
  const ox = o.x ?? 0
  const oy = o.y ?? 0
  const dir = o.flip ? -1 : 1
  const W = (p) => [ox + dir * p[0], oy + p[1]]
  const Nw = NECK.map((j) => [...W(j), j[2], j[3]])
  const HB = W(NECK[3])
  rig.bone(`${tag}h`, { parent: tag, at: HB })
  const lw = clamp(2.1 * Math.sqrt(s), 1.9, 2.5)
  const T = tube(Nw, { step: 3, capStart: false })
  ink.bind(rig.rigid(tag), () => {
    coat(ink, T.poly, { color: COL.base, w: 6 * s, angle: 70 })
    tint(ink, dir > 0 ? T.back : T.belly, COL.back, { w: 5 * s, p: 0.85, angle: 80 })
    tint(ink, dir > 0 ? T.cut(0.2, 1).belly : T.cut(0.2, 1).back, COL.belly, { w: 4 * s, p: 0.9, angle: 76 })
    shag(ink, T, 0.1, 0.94, { side: dir > 0 ? -1 : 1, len: 5 * s, lay: 0.6, w: 2.6, density: 0.9, colors: [COL.back, COL.ring, COL.base] })
  })
  const fc = face(ink, rig, { s, dir, at: HB, bone: `${tag}h`, lw })
  const R = rng('peeker', tag)
  const phase = R() * 10
  const st = { x: ox, y: oy, flip: !!o.flip, up: 0 }
  function pose(t, q = {}) {
    const tt = t + phase
    const up = q.up ?? 1
    st.up = up
    rig.set(tag, { ty: (1 - up) * (o.drop ?? 30) * Math.abs(s), rot: (q.lean ?? 0) * dir })
    rig.set(`${tag}h`, { rot: ((q.tilt ?? 0) + 0.05 * Math.sin(tt * 1.1)) * dir })
    fc.look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 3.3, phase)))
    if (q.look) {
      const h = rig.point(`${tag}h`, fc.EYE)
      fc.look.look(q.look[0] - h[0], q.look[1] - h[1])
    }
  }
  const eyeAt = () => rig.point(`${tag}h`, fc.EYE)
  return { pose, state: st, eyeAt, phase }
}

export { ellipse }
