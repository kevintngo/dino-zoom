import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { dense, ellipse, arc } from '../engine/geom.js'
import { tube, coat, tint, eye, blinkAt, limb, spineRig, legRig, wave } from './beast.js'
import { egg } from './nests-land.js'

const SPINE = [
  [-128, -88, 2, 2],
  [-96, -82, 5, 6],
  [-64, -76, 9, 10],
  [-34, -72, 14, 16],
  [-6, -70, 20, 24],
  [20, -70, 21, 25],
  [40, -74, 16, 17],
  [52, -86, 10, 10],
  [58, -100, 8, 8],
  [64, -110, 7, 7]
]
const HIP = 4
const SKULL = [
  [56, -112],
  [60, -122],
  [70, -128],
  [82, -126],
  [91, -119],
  [99, -111],
  [105, -106],
  [103, -102],
  [92, -102],
  [78, -104],
  [66, -105],
  [58, -108]
]
const JAW = [
  [66, -105],
  [80, -104],
  [92, -102],
  [103, -102],
  [101, -98],
  [88, -97],
  [72, -99]
]
const MASK = [
  [60, -116],
  [68, -121],
  [82, -121],
  [96, -113],
  [92, -110],
  [80, -112],
  [68, -111],
  [60, -110]
]
const EYE = [76, -117]
const LEG = [
  [-2, -64],
  [14, -40],
  [-6, -15],
  [10, 0]
]
const ARM = [[44, -74], [40, -60], [54, -54]]

export function troodon(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const J = SPINE.map((j) => j.map((v) => v * s))
  const colors = { base: C.stone, back: C.slate, dark: C.dusk, belly: C.ivory, bar: C.navy, iris: C.marigold, ...(o.colors ?? {}) }
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.5
  ink.boilWax = 0.26
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const last = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [last[0], last[1]] })
  rig.bone('jaw', { parent: 'head', at: P([68, -104]) })
  rig.bone('crest', { parent: 'head', at: P([60, -118]) })
  const far = LEG.map((p) => P([p[0] + 6, p[1] - 2]))
  const near = LEG.map(P)
  const legF = legRig(rig, 'F', far)
  const legN = legRig(rig, 'N', near)
  rig.bone('armF', { parent: sp.back[1], at: P([ARM[0][0] + 4, ARM[0][1]]) })
  rig.bone('armN', { parent: sp.back[1], at: P(ARM[0]) })
  rig.bone('handN', { parent: 'armN', at: P(ARM[1]) })
  rig.bone('egg', { parent: null, at: [0, 0] })
  const lw = 2.3
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
  const R = rng(name, 'feathers')

  rig.bone('shade', { parent: null, at: [0, 0] })
  ink.bind(rig.rigid('shade'), () => {
    const sh = ellipse(40 * s, 2, 80 * s, 6 * s, 16)
    ink.scribble(sh, { color: C.umber, w: 6 * s, p: 0.45, angle: 2, register: 0.2 })
  })

  const foot = (tag, pts, farSide) => {
    ink.bind(rig.rigid(`foot${tag}`), () => {
      const a = pts[2]
      const b = pts[3]
      for (const [dx, dy] of [[12, 1], [9, 2]]) {
        const tip = [b[0] + dx * s, b[1] + dy * s]
        ink.wax([b, tip], { color: farSide ? colors.dark : colors.back, w: 3 * s, p: 1, hand: 0.2 })
        pen([b, [lerp(b[0], tip[0], 0.6), b[1] - 1], tip], { p: farSide ? 0.45 : 0.6, w: 2.1, hand: 0.2 })
      }
      const k0 = [b[0] + 1 * s, b[1] - 3 * s]
      const k1 = [b[0] + 6 * s, b[1] - 9 * s]
      const k2 = [b[0] + 10 * s, b[1] - 6 * s]
      ink.wax([k0, k1, k2], { color: C.ivory, w: 2.6 * s, p: 1.1, hand: 0 })
      pen([k0, k1, k2], { p: farSide ? 0.5 : 0.75, w: 2.1, hand: 0 })
    })
  }

  limb(ink, rig, legF, far, [9 * s, 5 * s, 3 * s, 2.6 * s], { base: colors.dark, tone: colors.back, tp: 0.6, lw: 2.1, lp: 0.45, cap: false })
  foot('F', far, true)
  ink.bind(rig.rigid('armF'), () => {
    const a = PP(ARM).map((p) => [p[0] + 4 * s, p[1]])
    ink.wax(a, { color: colors.dark, w: 5 * s, p: 1, hand: 0.3 })
    pen(a, { p: 0.4, w: 2 })
  })

  const tailFeathers = (T, side) => {
    const n = 14
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1)
      const t = 0.02 + u * 0.4
      const q = T.pointAt(t, side * 0.6)
      const len = (16 + 12 * Math.sin(Math.PI * Math.min(1, u * 1.3))) * s * (u < 0.15 ? 1.2 : 1)
      const ang = q[2] + Math.PI - side * 0.55
      const tip = [q[0] + Math.cos(ang) * len, q[1] + Math.sin(ang) * len]
      const mid = [lerp(q[0], tip[0], 0.5) + side * 0 , lerp(q[1], tip[1], 0.5) + side * 2 * s]
      ink.wax([[q[0], q[1]], mid, tip], { color: i % 3 === 1 ? colors.bar : side < 0 ? colors.back : colors.base, w: 6 * s, p: 1.1, hand: 0.4 })
      if (i % 3 === 0) pen([[q[0], q[1]], mid, tip], { p: 0.42, w: 2, hand: 0.4 })
    }
  }

  const T = tube(J, { step: 3, capStart: false })
  ink.bind(sp.bind, () => {
    tailFeathers(T, 1)
    tailFeathers(T, -1)
    coat(ink, T.poly, { color: colors.base, w: 7 * s, angle: 16 })
    tint(ink, T.back, colors.back, { w: 6 * s, p: 0.85, angle: -22 })
    tint(ink, T.cut(0.4, 0.86).belly, colors.belly, { w: 5 * s, p: 0.8, angle: 8, coverage: 0.9 })
    for (let i = 0; i < 7; i++) {
      const t = 0.06 + i * 0.065
      const a = T.pointAt(t, -1)
      const b = T.pointAt(t + 0.01, 0.7)
      ink.wax([[a[0], a[1]], [b[0], b[1]]], { color: colors.bar, w: 4 * s, p: 0.85, hand: 0.4 })
    }
    for (let i = 0; i < 22; i++) {
      const t = 0.42 + R() * 0.42
      const q = T.pointAt(t, -0.8 + R() * 1.2)
      const a = q[2] + Math.PI + (R() - 0.5) * 0.5
      pen([[q[0], q[1]], [q[0] + Math.cos(a) * 6 * s, q[1] + Math.sin(a) * 6 * s + 2]], { p: 0.38, w: 2, hand: 0.4 })
    }
    pen(T.cut(0.45, 1).top, { p: 0.62 })
    pen(T.cut(0.45, 1).bot, { p: 0.55 })
  })

  ink.bind(rig.rigid('crest'), () => {
    for (let i = 0; i < 5; i++) {
      const b = P([58 + i * 3, -120 - i * 1.4])
      const tip = [b[0] - (14 - i * 1.5) * s, b[1] - (8 + i * 1.2) * s]
      ink.wax([b, [lerp(b[0], tip[0], 0.5), lerp(b[1], tip[1], 0.5) - 2], tip], { color: i % 2 ? colors.back : colors.bar, w: 3.4 * s, p: 1.05, hand: 0.3 })
    }
    pen(PP([[60, -121], [48, -132], [44, -134]]), { p: 0.45, w: 2 })
  })
  ink.bind(rig.rigid('jaw'), () => {
    const j = dense(PP(JAW), true, 3)
    coat(ink, j, { color: colors.base, w: 3.4 * s, angle: 4 })
    tint(ink, j, colors.belly, { w: 3 * s, p: 0.7, register: 0 })
    pen(dense(PP(JAW.slice(2, 7)), false, 3), { p: 0.6 })
  })
  ink.bind(rig.rigid('head'), () => {
    const sk = dense(PP(SKULL), true, 3)
    coat(ink, sk, { color: colors.base, w: 5 * s, angle: 14 })
    tint(ink, dense(PP([[58, -112], [62, -122], [72, -128], [84, -125], [92, -118], [80, -120], [66, -118]]), true, 3), colors.back, { w: 4 * s, p: 0.8, register: 0.1 })
    tint(ink, dense(PP(MASK), true, 3), colors.bar, { w: 3.6 * s, p: 1, angle: -10, register: 0 })
    pen(sk, { closed: true, p: 0.64 })
    pen(PP([[103, -102], [90, -102], [76, -103.5], [66, -105]]), { p: 0.55 })
    for (let i = 0; i < 5; i++) {
      const x = 74 + i * 5.6
      pen(PP([[x, -103.4], [x + 1.2, -100.6]]), { ink: 'blue', p: 0.5, w: 2, hand: 0 })
    }
    ink.dot(...P([100, -108]), 1, { ink: 'deep' })
  })
  const look = eye(ink, rig, { at: P(EYE), r: 7 * s, skin: colors.bar, iris: colors.iris, pupilR: 0.5, lw: 2.2, range: 160, travel: 0.32 })

  ink.bind(rig.rigid('egg'), () => egg(ink, 0, 0, 30 * s, 37 * s, { tilt: 0.2 }))

  limb(ink, rig, legN, near, [10 * s, 5.6 * s, 3.4 * s, 2.8 * s], { base: colors.base, tone: colors.back, tp: 0.55, lw: 2.3, lp: 0.62, cap: false, shade: false })
  foot('N', near, false)
  ink.bind(rig.rigid('armN'), () => {
    const a = PP(ARM.slice(0, 2))
    ink.wax(a, { color: colors.back, w: 6 * s, p: 1.1, hand: 0.3 })
    for (let i = 0; i < 4; i++) {
      const p = [lerp(a[0][0], a[1][0], 0.2 + i * 0.25), lerp(a[0][1], a[1][1], 0.2 + i * 0.25)]
      const tip = [p[0] - (12 + i * 2) * s, p[1] + (6 + i * 3) * s]
      ink.wax([p, tip], { color: i % 2 ? colors.bar : colors.back, w: 3.6 * s, p: 1.05, hand: 0.3 })
    }
    pen(a, { p: 0.6 })
  })
  ink.bind(rig.rigid('handN'), () => {
    const a = PP(ARM.slice(1))
    ink.wax(a, { color: colors.back, w: 4.4 * s, p: 1.1, hand: 0.3 })
    pen(a, { p: 0.6 })
    const h = a[1]
    for (const [dx, dy] of [[9, -3], [10, 1], [8, 4]]) pen([h, [h[0] + dx * 0.6 * s, h[1] + dy * 0.4 * s - 1], [h[0] + dx * s, h[1] + dy * s]], { p: 0.62, w: 2, hand: 0.2 })
  })

  const phase = rng(name)() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip, hand: [0, 0], eye: [0, 0], snout: [0, 0] }
  const feet = { F: far[2], N: near[2] }

  function pose(t, q = {}) {
    const tt = t + phase
    const flip = q.flip ?? st.flip
    rig.place({ x: q.x ?? st.x, y: q.y ?? st.y, flip })
    rig.set('shade', { tx: q.x ?? st.x, ty: (q.y ?? st.y), sx: 1 - clamp((q.bob ?? 0) / 60) * 0.4, sy: 1 })
    const puff = q.puff ?? 0
    rig.set('body', { ty: -(q.bob ?? 0) * s + (q.crouch ?? 0) * 10 * s, rot: q.pitch ?? 0, sy: 1 + puff * 0.25, sx: 1 + puff * 0.06 })
    wave(rig, sp.tail, tt, { amp: 0.05 + (q.wag ?? 0) * 0.12, speed: 2.6 + (q.wag ?? 0) * 8, lag: 0.7, bias: q.tailUp ?? 0 })
    const neck = q.neck ?? 0
    rig.set('back1', { rot: neck * 0.4 - (q.pitch ?? 0) * 0.2 })
    rig.set('back2', { rot: neck * 0.5 })
    rig.set('back3', { rot: neck * 0.4 })
    rig.set('head', { rot: (q.tilt ?? 0) + 0.04 * Math.sin(tt * 1.9) })
    rig.set('jaw', { rot: (q.jaw ?? 0) * 0.6 })
    rig.set('crest', { rot: -puff * 0.5, sx: 1 + puff * 0.3, sy: 1 + puff * 0.3 })
    rig.set('armN', { rot: (q.arms ?? 0) + 0.06 * Math.sin(tt * 2.3) })
    rig.set('armF', { rot: (q.arms ?? 0) * 0.8 + 0.06 * Math.sin(tt * 2.3 + 1) })
    rig.set('handN', { rot: (q.hand ?? 0) })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 3.1, phase)))
    rig.set('pupil', { sx: q.wide ?? 1, sy: q.wide ?? 1 })
    rig.solve()
    for (const tag of ['F', 'N']) {
      const lift = q.lift?.[tag] ?? 0
      const fwd = q.stride?.[tag] ?? 0
      const base = feet[tag]
      const target = rig.point('root', [base[0] + fwd * s, base[1] - lift * s])
      rig.ik(`thigh${tag}`, `shin${tag}`, target, -1)
      const shin = rig.get(`shin${tag}`)
      const thigh = rig.get(`thigh${tag}`)
      rig.set(`foot${tag}`, { rot: -(shin.rot + thigh.rot) - (q.pitch ?? 0) + lift * 0.02 })
    }
    rig.solve()
    if (q.look) {
      const h = rig.point('head', P(EYE))
      look.look((q.look[0] - h[0]) * (flip ? -1 : 1), q.look[1] - h[1])
    }
    const hp = rig.point('handN', P([60, -52]))
    st.hand[0] = hp[0]
    st.hand[1] = hp[1]
    const e = rig.point('head', P(EYE))
    st.eye[0] = e[0]
    st.eye[1] = e[1]
    const sn = rig.point('head', P([104, -104]))
    st.snout[0] = sn[0]
    st.snout[1] = sn[1]
  }

  function eggAt(x, y, rot = 0, show = 1) {
    rig.set('egg', { tx: x, ty: y, rot, sx: show, sy: show })
  }

  return { ink, rig, layer, pose, eggAt, state: st, look, P, s }
}
