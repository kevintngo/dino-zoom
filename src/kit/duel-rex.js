import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { dense, spline, arc, ellipse } from '../engine/geom.js'
import { tube, coat, tint, stripes, eye, blinkAt, spineRig, legRig, wave, scaleSpec } from './beast.js'

const SPINE = [
  [-160, -96, 1.5, 1.5],
  [-126, -94, 5, 6],
  [-92, -92, 10, 12.5],
  [-56, -90, 16.5, 20],
  [-18, -90, 24, 31],
  [18, -92, 25, 32],
  [46, -98, 21, 27],
  [66, -110, 16, 19],
  [80, -125, 13.5, 14.5]
]
const HIP = 4
const SKULL = [
  [70, -138],
  [80, -151],
  [96, -157],
  [112, -152],
  [132, -148],
  [150, -142],
  [160, -130],
  [157, -118],
  [132, -115],
  [104, -116],
  [84, -118],
  [70, -126]
]
const JAW = [
  [74, -121],
  [104, -116],
  [132, -115],
  [153, -117],
  [151, -107],
  [130, -100],
  [102, -99],
  [80, -106]
]
const MOUTH = [
  [78, -118],
  [104, -117],
  [132, -116],
  [150, -117],
  [148, -108],
  [128, -103],
  [102, -102],
  [82, -108]
]
const HINGE = [80, -119]
const LEG = [
  [-12, -82],
  [16, -46],
  [-6, -17],
  [18, -2]
]
const ARM = [
  [56, -84],
  [66, -70],
  [78, -68]
]

export const bendOf = (J) => {
  const dx = J[2][0] - J[0][0]
  const dy = J[2][1] - J[0][1]
  return (J[1][0] - J[0][0]) * -dy + (J[1][1] - J[0][1]) * dx < 0 ? -1 : 1
}

export function gait(cyc, half, liftH, duty = 0.6) {
  const ph = ((cyc % 1) + 1) % 1
  if (ph < duty) {
    const u = ph / duty
    return [half - u * 2 * half, 0, (0.4 * Math.max(0, u - 0.7)) / 0.3]
  }
  const u = (ph - duty) / (1 - duty)
  return [-half + (0.5 - 0.5 * Math.cos(Math.PI * u)) * 2 * half, Math.sin(Math.PI * u) * liftH, 0.4 * (1 - u) + 0.3 * Math.sin(Math.PI * u)]
}

export function duelRex(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const J = scaleSpec(SPINE, s)
  const colors = { base: C.sand, back: C.teal, stripe: C.pine, belly: C.peach, rim: C.butter, far: C.pine, ...(o.colors ?? {}) }
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.42
  ink.boilWax = 0.24
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const HB = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [HB[0], HB[1]] })
  rig.bone('jaw', { parent: 'head', at: P(HINGE) })
  const far = LEG.map((p) => P([p[0] + 16, p[1] - 2]))
  const near = LEG.map(P)
  const legF = legRig(rig, 'F', far)
  const legN = legRig(rig, 'N', near)
  rig.bone('armF', { parent: 'back1', at: P([ARM[0][0] + 6, ARM[0][1] - 2]) })
  rig.bone('armN', { parent: 'back1', at: P(ARM[0]) })
  const lw = clamp(2.6 * Math.sqrt(s), 2.3, 3.2)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.66, ...q })
  const R = rng(name)

  const shadow = dense(ellipse(4 * s, 0, 92 * s, 9 * s, 16), true, 8)
  ink.scribble(shadow, { color: C.bark, w: 12 * s * 0.6, p: 1.0, angle: 2, register: 0.2, rows: 20 })
  ink.scribble(dense(ellipse(8 * s, 1 * s, 64 * s, 6 * s, 14), true, 8), { color: C.bark, w: 8, p: 0.55, angle: -3, register: 0.2 })
  ink.hatch(shadow, { angle: 14, gap: 5, p: 0.38, w: 2.1, ink: 'blue', len: 22, coverage: 0.6 })

  const legRadii = [20 * s, 12.5 * s, 7.6 * s, 6 * s]
  const drawLeg = (L, joints, isFar) => {
    const Jl = joints.map((p, i) => [p[0], p[1], legRadii[i] * (isFar ? 0.92 : 1), legRadii[i] * (isFar ? 0.92 : 1)])
    const Tl = tube(Jl, { step: Math.max(3, 4 * s), capStart: true, capEnd: true })
    ink.bind(rig.along(joints, L, 0.3), () => {
      coat(ink, Tl.poly, { color: isFar ? colors.back : colors.base, w: Math.max(5, legRadii[1] * 0.9), angle: 70 })
      if (isFar) tint(ink, Tl.poly, colors.far, { w: Math.max(4, legRadii[1] * 0.7), p: 0.85, angle: 60 })
      else {
        tint(ink, Tl.cut(0, 0.55).poly, colors.back, { w: Math.max(4, legRadii[0] * 0.55), p: 0.85, angle: 60, coverage: 0.95 })
        for (let i = 0; i < 4; i++) {
          const a = Tl.pointAt(0.06 + i * 0.09, -0.95)
          const b = Tl.pointAt(0.09 + i * 0.09, 0.2 + 0.4 * R())
          ink.wax([[a[0], a[1]], [b[0], b[1]]], { color: colors.stripe, w: 5 * s, p: 0.8, hand: 0.5 })
        }
        ink.hatch(Tl.cut(0.05, 0.55).belly, { angle: 58, gap: 5, p: 0.38, w: 2.1, ink: 'blue', len: 22, coverage: 0.7 })
      }
      pen(Tl.cut(0.04, 1).top, { p: isFar ? 0.5 : 0.7 })
      pen(Tl.cut(0.1, 1).bot, { p: isFar ? 0.5 : 0.72 })
    })
    ink.bind(rig.rigid(L[2]), () => {
      const tb = joints[3]
      const an = joints[2]
      for (const [len, up, w] of [[17, 7, 5.5], [24, 1, 6.5], [21, -4, 5.5]]) {
        const tip = [tb[0] + len * s, tb[1] + (4 - up) * s * 0.4]
        const mid = [tb[0] + len * 0.55 * s, tb[1] - (2 + up * 0.3) * s]
        ink.wax([[tb[0] - 4 * s, tb[1] - 1 * s], mid, tip], { color: isFar ? colors.far : colors.base, w: w * s, p: 1.15, hand: 0.3 })
        if (!isFar) pen([[tb[0], tb[1] - 4.5 * s], [mid[0], mid[1] - 2.8 * s], [tip[0], tip[1] - 2 * s]], { p: 0.66, w: lw * 0.9, hand: 0.3 })
        ink.pen([[tip[0] - 1 * s, tip[1] - 2 * s], [tip[0] + 3.4 * s, tip[1] + 0.4 * s]], { ink: isFar ? 'light' : 'blue', w: 2.4, p: 0.8, hand: 0.2 })
      }
      ink.wax([[an[0] - 1 * s, an[1] + 4 * s], [an[0] - 7 * s, an[1] + 11 * s]], { color: isFar ? colors.far : colors.base, w: 3.4 * s, p: 1.1, hand: 0.2 })
    })
  }

  const drawArm = (bone, isFar) => {
    const d = isFar ? [6, -2] : [0, 0]
    const A = ARM.map((p) => P([p[0] + d[0], p[1] + d[1]]))
    ink.bind(rig.rigid(bone), () => {
      ink.wax(A, { color: isFar ? colors.far : colors.base, w: 6.4 * s, p: 1.15, hand: 0.3 })
      if (!isFar) ink.wax(A.slice(0, 2), { color: colors.back, w: 3.4 * s, p: 0.8, hand: 0.3 })
      pen(A.map((p) => [p[0], p[1] + 2.6 * s]), { p: isFar ? 0.45 : 0.7 })
      const h = A[2]
      for (const [dx, dy] of [[7, -2], [7, 4]]) {
        const tip = [h[0] + dx * s, h[1] + dy * s]
        ink.wax([h, tip], { color: isFar ? colors.far : colors.base, w: 2.6 * s, p: 1.1, hand: 0.2 })
        pen([h, tip, [tip[0] + 1.4 * s, tip[1] + 2.2 * s]], { p: isFar ? 0.45 : 0.7, w: lw * 0.85 })
      }
    })
  }

  drawLeg(legF, far, true)
  drawArm('armF', true)

  const T = tube(J, { step: 5 * Math.max(0.6, s), capStart: false })
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: 14 * s, angle: 14 })
    tint(ink, T.belly, colors.belly, { w: 11 * s, p: 0.72, angle: 8, coverage: 0.9 })
    const flank = [...T.top, ...T.top.map((q, i) => T.pointAt(i / (T.top.length - 1), 0.4)).reverse().map((q) => [q[0], q[1]])]
    tint(ink, flank, colors.back, { w: 11 * s, p: 1.05, angle: -20, register: 0.3 })
    tint(ink, T.back, colors.stripe, { w: 9 * s, p: 0.5, angle: 30, coverage: 0.8 })
    stripes(ink, T, { color: colors.stripe, n: 15, from: 0.06, to: 0.9, w: 6.5 * s, p: 0.9, reach: 0.12 })
    const rimPts = T.top.filter((p, i) => i % 3 === 0).map((p) => [p[0] + 1.5 * s, p[1] + 4 * s])
    ink.wax(rimPts.slice(2), { color: colors.rim, w: 4.6 * s, p: 0.95, hand: 0.5 })
    pen(T.top, { p: 0.72 })
    pen(T.cut(0, 0.9).bot, { p: 0.64 })
    const under = T.cut(0.3, 0.84)
    tint(ink, [...under.bot, ...under.bot.map((q, i) => { const m = under.mid[i]; return [lerp(m[0], q[0], 0.45), lerp(m[1], q[1], 0.45)] }).reverse()], C.clay, { w: 7 * s, p: 0.7, angle: 6, coverage: 0.95 })
    ink.hatch(T.cut(0.34, 0.8).belly, { angle: 62, gap: 4.2, p: 0.46, w: 2.2, ink: 'blue', len: 16, coverage: 0.85 })
  })

  const hI = rig.index.head
  const jI = rig.index.jaw
  ink.bind(
    (x, y) => [hI, jI, clamp((y - -117 * s) / (14 * s))],
    () => {
      const m = dense(PP(MOUTH), true, 3)
      coat(ink, m, { color: C.rose, w: 6 * s, angle: 80, inset: 0 })
      ink.scribble(m, { color: C.clay, w: 4 * s, p: 0.7, angle: 86, gap: 3 * s, register: 0, rows: 30 })
      ink.wax(PP([[84, -112], [96, -110], [108, -109]]), { color: C.bark, w: 6 * s, p: 0.9, hand: 0.3 })
    }
  )

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(PP(JAW), true, 4)
    coat(ink, jaw, { color: colors.base, w: 7 * s, angle: 4 })
    tint(ink, jaw, colors.belly, { w: 6 * s, p: 0.6, angle: 20, coverage: 0.8 })
    ink.wax(PP([[92, -113], [116, -112], [136, -112]]), { color: C.rose, w: 5 * s, p: 0.95, hand: 0.3 })
    pen(spline(PP([[153, -117], [151, -107], [130, -100], [102, -99], [80, -106]]), false, 4), { p: 0.7 })
    for (let i = 0; i < 5; i++) ink.wax(PP([[110 + i * 8.5, -115.5], [111 + i * 8.5, -120.5 - (i % 2)]]), { color: '#FFFDF5', w: 2.6 * s * 0.75, p: 1.15, hand: 0 })
    ink.hatch(dense(PP([[84, -106], [130, -101], [148, -108], [100, -103]]), true, 4), { angle: 70, gap: 4, p: 0.4, w: 2, ink: 'blue', len: 10, coverage: 0.8 })
  })

  ink.bind(rig.rigid('head'), () => {
    const skull = dense(PP(SKULL), true, 4)
    coat(ink, skull, { color: colors.base, w: 10 * s, angle: 10 })
    tint(ink, dense(PP([[70, -138], [80, -151], [96, -157], [112, -152], [132, -148], [150, -142], [146, -134], [120, -137], [96, -140], [76, -130]]), true, 4), colors.back, { w: 7 * s, p: 0.9, angle: -16 })
    tint(ink, dense(PP([[84, -120], [104, -119], [132, -118], [156, -120], [158, -127], [130, -125], [100, -127]]), true, 4), colors.belly, { w: 6 * s, p: 0.6, angle: 6 })
    for (const xx of [118, 130, 142]) ink.wax(PP([[xx, -147 + (xx - 118) * 0.2], [xx - 4, -139 + (xx - 118) * 0.15]]), { color: colors.stripe, w: 3.6 * s, p: 0.85, hand: 0.3 })
    ink.wax(PP([[86, -149], [100, -155], [116, -150], [136, -146]]), { color: colors.rim, w: 3.6 * s, p: 0.95, hand: 0.4 })
    pen(skull, { closed: true, p: 0.72 })
    for (let i = 0; i < 6; i++) ink.wax(PP([[106 + i * 8, -117], [107 + i * 8, -110.5 - (i % 2) * 1.5]]), { color: '#FFFDF5', w: 2.8 * s * 0.75, p: 1.15, hand: 0 })
    pen(PP([[86, -118], [104, -116.5], [132, -115.5], [156, -117]]), { p: 0.5, w: lw * 0.85 })
    ink.dot(...P([153, -133]), 1.5 * s + 0.4, { ink: 'deep' })
    pen(PP([[124, -141], [132, -143], [140, -140]]), { p: 0.4, w: lw * 0.8 })
    pen(PP([[86, -126], [92, -122], [100, -121]]), { p: 0.4, w: lw * 0.8 })
  })
  const eyeAt = P([103, -137])
  const look = eye(ink, rig, { at: eyeAt, r: 5.2 * s, skin: colors.back, white: C.butter, iris: C.marigold, pupilR: 0.56, lw: 2.3, range: 300, travel: 0.3, squash: 0.86 })
  rig.bone('brow', { parent: 'head', at: P([104, -144]) })
  ink.bind(rig.rigid('brow'), () => {
    const brow = dense(PP([[90, -143], [102, -148], [116, -145], [118, -141], [104, -142], [92, -139]]), true, 3)
    coat(ink, brow, { color: colors.stripe, w: 4 * s, angle: 0 })
    pen(PP([[90, -142], [103, -147.5], [117, -143]]), { ink: 'deep', p: 0.8 })
  })

  drawLeg(legN, near, false)
  ink.bind(rig.rigid('body'), () => {
    pen(arc(...P([-8, -84]), 22 * s, 2.4, 5.2, 8, 26 * s), { p: 0.42, w: lw * 0.9 })
  })
  drawArm('armN', false)

  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip, mouth: [0, 0], snout: [0, 0], eye: [0, 0], feet: { N: [0, 0], F: [0, 0] } }
  const feet = { F: far, N: near }
  const bend = bendOf(near)

  function pose(t, q = {}) {
    const tt = t + phase
    const breath = q.breath ?? 0.3
    const heave = Math.sin(tt * (1.3 + breath * 2.2))
    const k = q.k ?? 1
    const x = q.x ?? st.x
    const y = q.y ?? st.y
    st.x = x
    st.y = y
    rig.place({ x, y, flip: st.flip, s: k })
    const lean = q.lean ?? 0
    rig.set('body', { rot: lean, ty: (q.drop ?? 0) * s + 0.8 * heave * s * (0.4 + breath) })
    rig.set('back0', { sy: 1 + (0.015 + 0.04 * breath) * heave })
    rig.set('back1', { sy: 1 + (0.01 + 0.025 * breath) * heave })
    wave(rig, sp.tail, tt, { amp: 0.03 + (q.wag ?? 0) * 0.06, speed: 1 + (q.wag ?? 0) * 2.5, lag: 0.7, grow: 1.3, bias: (q.tail ?? 0) - lean * 0.9 })
    const neck = q.neck ?? 0
    rig.set('back2', { rot: neck * 0.3 + 0.012 * Math.sin(tt * 0.7) })
    rig.set('back3', { rot: neck * 0.4 })
    rig.set('head', { rot: neck * 0.3 + (q.head ?? 0) + 0.02 * Math.sin(tt * 0.6 + 1) })
    rig.set('jaw', { rot: 0.02 + (q.jaw ?? 0) * 0.78 + 0.02 * Math.max(0, heave) * breath })
    rig.set('brow', { ty: (q.brow ?? 0) * 2.4 * s, rot: (q.brow ?? 0) * 0.12 })
    const arms = q.arms ?? 0
    rig.set('armN', { rot: 0.1 * Math.sin(tt * 1.1) - arms * 0.7 })
    rig.set('armF', { rot: 0.1 * Math.sin(tt * 1.1 + 1.4) - arms * 0.6 })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 4.4, phase)))
    rig.solve()
    const e = rig.point('head', eyeAt)
    st.eye[0] = e[0]
    st.eye[1] = e[1]
    if (q.look) look.look((q.look[0] - e[0]) * (st.flip ? -1 : 1), q.look[1] - e[1])
    const m = rig.point('jaw', P([150, -112]))
    st.mouth[0] = m[0]
    st.mouth[1] = m[1]
    const sn = rig.point('head', P([158, -126]))
    st.snout[0] = sn[0]
    st.snout[1] = sn[1]
    const bodyRot = rig.get('body').rot
    const fs = st.flip ? -1 : 1
    for (const tag of ['F', 'N']) {
      const L = feet[tag]
      const tb = L[3]
      const an = L[2]
      let f = q.feet?.[tag] ?? [0, 0, 0]
      if (q.feetW?.[tag]) {
        const w = q.feetW[tag]
        const lx = (w[0] - x) / (k * fs)
        const ly = (w[1] - (w[2] ?? 0) - y) / k
        f = [(lx - tb[0]) / s, -(ly - tb[1]) / s, clamp((w[2] ?? 0) / 18) * 0.4]
      }
      const phi = f[2] ?? 0
      const ox = tb[0] - an[0]
      const oy = tb[1] - an[1]
      const c = Math.cos(phi)
      const sn2 = Math.sin(phi)
      const ankle = [tb[0] + f[0] * s - (ox * c - oy * sn2), tb[1] - f[1] * s - (ox * sn2 + oy * c)]
      rig.ik(`thigh${tag}`, `shin${tag}`, rig.point('root', ankle), bend)
      const th = rig.get(`thigh${tag}`)
      const sh = rig.get(`shin${tag}`)
      rig.set(`foot${tag}`, { rot: phi - th.rot - sh.rot - bodyRot })
      const w = rig.point('root', [tb[0] + f[0] * s, tb[1] - f[1] * s])
      st.feet[tag][0] = w[0]
      st.feet[tag][1] = w[1]
    }
  }

  const rest = (tag, x, y, k = 1, dx = 0) => [x + k * (st.flip ? -1 : 1) * (feet[tag][3][0] + dx), y + k * feet[tag][3][1]]
  return { ink, rig, layer, pose, rest, state: st, P, phase, s }
}
