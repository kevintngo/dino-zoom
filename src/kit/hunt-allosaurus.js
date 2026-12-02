import { C } from './palette.js'
import { SHADE, LINE } from './hunt-land.js'
import { rng, clamp, TAU } from '../engine/rng.js'
import { dense, ellipse } from '../engine/geom.js'
import { tube, coat, tint, stripes, eye, blinkAt, spineRig, legRig, wave, scaleSpec } from './beast.js'

const SPINE = [
  [-220, -119, 1.5, 1.5],
  [-182, -111, 4, 4.5],
  [-143, -108, 7.5, 8.5],
  [-104, -110, 11.5, 13.5],
  [-66, -113, 16.5, 19.5],
  [-31, -115, 21.5, 26],
  [0, -114, 25, 32],
  [38, -113, 25, 35],
  [72, -118, 22, 29],
  [98, -132, 16, 19],
  [114, -152, 13, 14],
  [124, -171, 12, 12.5]
]
const HIP = 6
const HEAD = [124, -171]
const SKULL = [
  [112, -163],
  [110, -177],
  [117, -187],
  [129, -190],
  [136, -200],
  [143, -189],
  [158, -187],
  [174, -183],
  [186, -176],
  [190, -167],
  [187, -160],
  [172, -158.5],
  [154, -158],
  [136, -158],
  [122, -160]
]
const CROWN = [
  [110, -177],
  [117, -187],
  [129, -190],
  [136, -200],
  [143, -189],
  [158, -187],
  [174, -183],
  [186, -176],
  [176, -173],
  [156, -175],
  [136, -178],
  [120, -176]
]
const JAW = [
  [115, -163],
  [136, -159.5],
  [160, -160],
  [184, -161.5],
  [187.5, -156.5],
  [177, -151],
  [156, -148.5],
  [136, -148],
  [121, -149.5],
  [112, -156]
]
const HINGE = [119, -161]
const LEG = [
  [2, -106],
  [33, -65],
  [7, -31],
  [21, -6.5]
]
const LEG_R = [25, 15.5, 8.4, 7]
const ARM = [
  [84, -97],
  [72, -74],
  [93, -62]
]
const HK = 1.1

export function allosaurus(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const H = (p) => [(HEAD[0] + (p[0] - HEAD[0]) * HK) * s, (HEAD[1] + (p[1] - HEAD[1]) * HK) * s]
  const J = scaleSpec(SPINE, s)
  const colors = { base: C.bark, back: C.umber, warm: C.clay, belly: SHADE, stripe: SHADE, far: SHADE, rim: C.ivory, iris: C.marigold, ...(o.colors ?? {}) }
  const ground = o.ground ?? (() => 0)
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw, hold: o.hold })
  ink.boilPen = 0.4
  ink.boilWax = 0.2
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const HB = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [HB[0], HB[1]] })
  rig.bone('jaw', { parent: 'head', at: H(HINGE) })
  const mkLeg = (tag, dx, dy, k) => {
    const joints = LEG.map((p) => P([p[0] + dx, p[1] + dy]))
    return { tag, joints, radii: LEG_R.map((r) => r * s * k), names: legRig(rig, tag, joints) }
  }
  const legF = mkLeg('F', 13, -2, 0.92)
  const legN = mkLeg('N', 0, 0, 1)
  const mkArm = (tag, dx, dy) => {
    const pts = ARM.map((p) => P([p[0] + dx, p[1] + dy]))
    rig.bone(`arm${tag}`, { parent: 'back1', at: pts[0], tip: pts[1] })
    rig.bone(`hand${tag}`, { parent: `arm${tag}`, at: pts[1], tip: pts[2] })
    return { tag, pts }
  }
  const armF = mkArm('F', 9, -3)
  const armN = mkArm('N', 0, 0)
  const lw = clamp(2.5 * Math.sqrt(s), 2.1, 3)
  const R = rng(name)
  const pen = (pts, q = {}) => ink.pen(pts, { color: LINE, body: 0.95, w: lw, p: 0.8, ...q })
  const rim = (pts, q = {}) => {
    let i = 0
    while (i < pts.length - 2) {
      const run = 3 + Math.floor(R() * 9)
      const seg = pts.slice(i, Math.min(pts.length, i + run + 1))
      if (seg.length > 2) ink.wax(seg, { color: R() < 0.7 ? colors.rim : C.mist, w: Math.max(2.2, (q.w ?? 3.2) * s) * (0.8 + 0.4 * R()), p: 0.6 + 0.4 * R(), hand: 0.5 })
      i += run + (R() < (q.gap ?? 0.45) ? 1 + Math.floor(R() * 3) : 0)
    }
  }

  const drawLeg = (L, far) => {
    const Jl = L.joints.map((p, i) => [p[0], p[1], L.radii[i], L.radii[i]])
    const Tl = tube(Jl, { step: Math.max(2.4, 4 * s), capStart: true, capEnd: true })
    const col = far ? colors.far : colors.base
    ink.bind(rig.along(L.joints, L.names, 0.3), () => {
      coat(ink, Tl.poly, { color: col, w: Math.max(4, L.radii[1] * 0.9), angle: 72, inset: 1 })
      ink.wax(Tl.cut(0.42, 1).mid, { color: col, w: L.radii[2] * 2, p: 1.15, hand: 0.2 })
      if (!far) {
        tint(ink, Tl.cut(0, 0.48).poly, colors.back, { w: Math.max(3.6, L.radii[0] * 0.5), p: 0.7, angle: 60, coverage: 0.9 })
        for (let i = 0; i < 4; i++) {
          const a = Tl.pointAt(0.07 + i * 0.1, -0.95)
          const b = Tl.pointAt(0.1 + i * 0.1, 0.1 + 0.5 * R())
          ink.wax([[a[0], a[1]], [b[0], b[1]]], { color: colors.stripe, w: Math.max(3, 5 * s), p: 0.75, hand: 0.5 })
        }
        tint(ink, Tl.cut(0.45, 1).poly, SHADE, { w: Math.max(3.4, L.radii[2] * 0.7), p: 0.5, angle: 70, coverage: 0.8 })
        pen(Tl.cut(0.3, 1).top, { p: 0.75 })
        pen(Tl.cut(0.14, 1).bot, { p: 0.8 })
        ink.hatch(Tl.cut(0.05, 0.5).belly, { tool: 'wax', angle: 62, gap: 5.5, p: 0.8, w: 2.6, color: SHADE, len: 22, coverage: 0.85 })
        ink.wax(Tl.cut(0.5, 0.8).top.map((p) => [p[0] - 2 * s, p[1]]), { color: C.dusk, w: 2.4, p: 0.7, hand: 0.4 })
      }
    })
    ink.bind(rig.rigid(L.names[2]), () => {
      const tb = L.joints[3]
      const an = L.joints[2]
      const toe = (len, up, w) => {
        const tip = [tb[0] + len * s, tb[1] + (5 - up) * s]
        const mid = [tb[0] + len * 0.55 * s, tb[1] - (1 + up) * s]
        ink.wax([[tb[0] - 3 * s, tb[1]], mid, tip], { color: col, w: w * s + 1.4, p: 1.15, hand: 0.3 })
        if (!far) pen([[tb[0], tb[1] - 5 * s], [mid[0], mid[1] - 3.4 * s], [tip[0], tip[1] - 2 * s]], { p: 0.7, w: lw * 0.9, hand: 0.3 })
        ink.pen([[tip[0] - 1 * s, tip[1] - 1.5 * s], [tip[0] + 4.5 * s, tip[1] + 1 * s]], { ink: 'white', w: 2, p: far ? 0.35 : 0.7, hand: 0.2 })
      }
      toe(22, 6, 6)
      toe(29, 0, 7)
      ink.wax([[an[0] - 1 * s, an[1] + 4 * s], [an[0] - 8 * s, an[1] + 12 * s]], { color: col, w: 3 * s + 1.2, p: 1.1, hand: 0.2 })
    })
  }

  const drawArm = (A, far) => {
    const [sh, el, wr] = A.pts
    const col = far ? colors.far : colors.base
    ink.bind(rig.rigid(`arm${A.tag}`), () => {
      ink.wax([sh, el], { color: col, w: 10 * s + 1.5, p: 1.15, hand: 0.3 })
      if (!far) pen([[sh[0] - 6 * s, sh[1] + 2 * s], [el[0] - 5.5 * s, el[1] + 1 * s]], { p: 0.7, hand: 0.4 })
    })
    ink.bind(rig.rigid(`hand${A.tag}`), () => {
      ink.wax([el, wr], { color: col, w: 7.5 * s + 1.4, p: 1.15, hand: 0.3 })
      if (!far) ink.wax([[el[0] + 2 * s, el[1] - 1 * s], [wr[0], wr[1] - 1 * s]], { color: colors.back, w: 3.4 * s + 1, p: 0.7, hand: 0.3 })
      for (const [dx, dy] of [[14, 0], [15, 7], [10, 13]]) {
        const tip = [wr[0] + dx * s, wr[1] + dy * s]
        ink.wax([wr, tip], { color: col, w: 2.8 * s + 1.2, p: 1.15, hand: 0.2 })
        ink.pen([[tip[0] - 1.5 * s, tip[1] - 1 * s], [tip[0] + 1.5 * s, tip[1] + 4.5 * s]], { ink: 'white', w: 2, p: far ? 0.35 : 0.75, hand: 0.2 })
      }
      if (!far) pen([[el[0] + 1 * s, el[1] + 5.5 * s], [wr[0], wr[1] + 4.5 * s]], { p: 0.7, hand: 0.4 })
    })
  }

  const teeth = (x0, x1, y, len, n, lean) => {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      const x = x0 + (x1 - x0) * u + (R() - 0.5) * 1.2
      const l = len * (0.7 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.6)))
      const a = H([x, y])
      const b = H([x + lean, y + l])
      ink.wax([a, b], { color: C.ivory, w: 2.3, p: 1.15, hand: 0 })
    }
  }

  if (o.shadow !== false) {
    ink.bind(rig.rigid('root'), () => {
      const sh = ellipse(28 * s, 3 * s, 120 * s, 9 * s + 2, 22)
      ink.scribble(sh, { color: SHADE, w: 8 * s + 3, p: 1.05, angle: 2, register: 0.15 })
      ink.hatch(ellipse(36 * s, 5 * s, 96 * s, 6 * s + 2, 18), { angle: 8, gap: 5, p: 0.6, w: 2.2, color: LINE, body: 0.9, len: 30, coverage: 0.8 })
    })
  }
  drawLeg(legF, true)
  drawArm(armF, true)

  const T = tube(J, { step: 4 * Math.max(0.6, s), capStart: false })
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: 12 * s, angle: 16 })
    tint(ink, T.back, colors.back, { w: 9 * s, p: 0.75, angle: -22 })
    tint(ink, T.cut(0.12, 0.96).back, colors.warm, { w: 6 * s, p: 0.32, angle: 14, coverage: 0.5 })
    tint(ink, T.cut(0.16, 0.92).belly, colors.belly, { w: 8 * s, p: 0.72, angle: 8, coverage: 0.95 })
    stripes(ink, T, { color: colors.stripe, n: 13, from: 0.06, to: 0.9, w: 4.6 * s, p: 0.72, reach: 0.05 })
    pen(T.bot, { p: 0.8 })
    pen(T.cut(0.03, 0.97).top, { p: 0.55 })
    ink.hatch(T.cut(0.38, 0.84).belly, { tool: 'wax', angle: 58, gap: 5.5, p: 0.8, w: 2.6, color: SHADE, len: 24, coverage: 0.9 })
    rim(T.cut(0.02, 0.985).top.map((p) => [p[0], p[1] + 1.2 * s]))
  })

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(JAW.map(H), true, 3)
    coat(ink, jaw, { color: colors.base, w: Math.max(3.6, 6 * s), angle: 4, inset: 1 })
    teeth(146, 183, -161, -6, 6, 1)
    pen(dense(JAW.slice(4).map(H), false, 3), { p: 0.8 })
  })

  ink.bind(rig.rigid('head'), () => {
    const skull = dense(SKULL.map(H), true, 3)
    coat(ink, skull, { color: colors.base, w: Math.max(4, 9 * s), angle: 12, inset: 1 })
    tint(ink, dense(CROWN.map(H), true, 3), colors.back, { w: Math.max(3.4, 6 * s), p: 0.9, angle: -14, register: 0.1 })
    tint(ink, dense([[143, -189], [158, -187], [174, -183], [186, -176], [170, -178], [150, -182]].map(H), true, 3), colors.warm, { w: Math.max(3, 4 * s), p: 0.5, angle: 10, register: 0.1 })
    pen(dense(SKULL.slice(8).concat([SKULL[0], SKULL[1]]).map(H), false, 3), { p: 0.8 })
    teeth(141, 186, -158.5, 7, 7, -1)
    rim(dense(SKULL.slice(1, 10).map(H), false, 3).map((p) => [p[0], p[1] + 0.8 * s]), { gap: 0.25 })
    ink.dot(...H([181, -171]), 0.9 * s + 0.6, { color: LINE, body: 0.95 })
  })
  const eyeAt = H([139, -179])
  const look = eye(ink, rig, { at: eyeAt, r: 5 * s * HK, skin: colors.back, iris: colors.iris, white: C.sand, pupilR: 0.5, lw: 2.1, ink: 'night', slit: true, squash: 0.86 })
  ink.bind(rig.rigid('head'), () => {
    pen(dense([[128, -183.5], [136, -187], [146, -186], [152, -182]].map(H), false, 2), { p: 0.9, w: lw * 1.1 })
  })

  drawLeg(legN, false)
  drawArm(armN, false)

  const phase = o.phase ?? R() * 10
  const st = { x: o.x ?? 0, y: 0, flip: !!o.flip, mouth: [0, 0], snout: [0, 0], feet: { F: [0, 0], N: [0, 0] }, eye: [0, 0] }
  const stride = (o.stride ?? 108) * s
  const DUTY = 0.62
  const half = (DUTY * stride) / 2
  const neck = sp.back.slice(2)

  function pose(t, q = {}) {
    const tt = t + phase
    const x = q.x ?? st.x
    st.x = x
    const dir = st.flip ? -1 : 1
    const gy = ground(x)
    st.y = gy
    const cyc = (x * dir) / stride + (o.gait ?? 0)
    const crouch = q.crouch ?? 0
    const pitch = q.pitch ?? 0
    const pant = q.pant ?? 0
    const bob = Math.sin(cyc * TAU * 2) * 2 * s
    rig.place({ x, y: gy, flip: st.flip })
    rig.set('body', { ty: bob + crouch * 18 * s + (q.dy ?? 0), rot: pitch })
    const breath = 0.022 * Math.sin(tt * 1.9) + pant * 0.05 * Math.sin(tt * 13)
    rig.set('back0', { sy: 1 + breath })
    rig.set('back1', { sy: 1 + breath * 0.8 })
    wave(rig, sp.tail, tt, { amp: 0.035 + (q.wag ?? 0) * 0.08, speed: 1.3 + (q.wag ?? 0) * 3, lag: 0.7, grow: 1.22, bias: (q.tail ?? 0) - pitch * 0.75 })
    const reach = q.reach ?? 0
    const raise = q.raise ?? 0
    const sway = 0.02 * Math.sin(tt * 0.9)
    const n0 = 0.16 * reach - 0.16 * raise + sway
    const n1 = 0.34 * reach - 0.22 * raise + sway
    const n2 = 0.16 * reach - 0.1 * raise
    rig.set(neck[0], { rot: n0 })
    rig.set(neck[1], { rot: n1 })
    rig.set(neck[2], { rot: n2 })
    rig.set('head', { rot: -(n0 + n1 + n2) * 0.95 - pitch * 0.9 + (q.nod ?? 0) + 0.03 * Math.sin(tt * 1.1 + 1) })
    rig.set('jaw', { rot: (q.jaw ?? 0) + pant * (0.2 + 0.07 * Math.sin(tt * 13)) })
    const arms = q.arms ?? 0
    rig.set('armN', { rot: 0.08 * Math.sin(tt * 1.7) - arms * 0.7 })
    rig.set('handN', { rot: 0.1 * Math.sin(tt * 2.3) - arms * 0.5 })
    rig.set('armF', { rot: 0.08 * Math.sin(tt * 1.7 + 1.2) - arms * 0.6 })
    rig.set('handF', { rot: 0.1 * Math.sin(tt * 2.3 + 1.2) - arms * 0.5 })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 4.1, phase)))
    rig.solve()
    const e = rig.point('head', eyeAt)
    st.eye[0] = e[0]
    st.eye[1] = e[1]
    if (q.look) look.look((q.look[0] - e[0]) * dir, q.look[1] - e[1])
    const m = rig.point('jaw', H([176, -160]))
    st.mouth[0] = m[0]
    st.mouth[1] = m[1]
    const sn = rig.point('head', H([190, -167]))
    st.snout[0] = sn[0]
    st.snout[1] = sn[1]
    const bodyRot = rig.get('body').rot
    for (const L of [legF, legN]) {
      const ph = (((cyc + (L.tag === 'F' ? 0.5 : 0)) % 1) + 1) % 1
      let fx
      let lift = 0
      let phi = 0
      if (ph < DUTY) {
        const u = ph / DUTY
        fx = half - u * 2 * half
        phi = (0.5 * Math.max(0, u - 0.7)) / 0.3
      } else {
        const u = (ph - DUTY) / (1 - DUTY)
        fx = -half + (0.5 - 0.5 * Math.cos(Math.PI * u)) * 2 * half
        lift = Math.sin(Math.PI * u) * 16 * s * (q.liftK ?? 1)
        phi = 0.5 * (1 - u) + 0.5 * Math.sin(Math.PI * u)
      }
      fx += (q.stance?.[L.tag] ?? 0) * s
      lift += (q.step?.[L.tag] ?? 0) * s
      const tb = L.joints[3]
      const an = L.joints[2]
      const wx = x + dir * (tb[0] + fx)
      const ty = ground(wx) - gy + tb[1] - lift
      const ox = tb[0] - an[0]
      const oy = tb[1] - an[1]
      const c = Math.cos(phi)
      const sn2 = Math.sin(phi)
      const ankle = [tb[0] + fx - (ox * c - oy * sn2), ty - (ox * sn2 + oy * c)]
      rig.ik(L.names[0], L.names[1], rig.point('root', ankle), -1)
      const th = rig.get(L.names[0])
      const sh = rig.get(L.names[1])
      rig.set(L.names[2], { rot: phi - th.rot - sh.rot - bodyRot })
      st.feet[L.tag][0] = wx
      st.feet[L.tag][1] = ground(wx)
    }
  }

  return { ink, rig, layer, pose, state: st, P, phase }
}
