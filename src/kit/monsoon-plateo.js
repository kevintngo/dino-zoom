import { C } from './palette.js'
import { rng, clamp, ease } from '../engine/rng.js'
import { dense, ellipse, lerp2 } from '../engine/geom.js'
import { tube, coat, tint, stripes, blinkAt, toes, spineRig, legRig, wave, scaleSpec } from './beast.js'

export const SAGE = '#AEBE94'
export const SILT = '#B58A5C'
export const MUD = '#7A5236'

const KINDS = {
  adult: {
    spine: [
      [-138, -30, 1.4, 1.4],
      [-110, -41, 5, 5.5],
      [-80, -52, 10, 11.5],
      [-50, -60, 16, 18.5],
      [-18, -64, 22, 27],
      [10, -64, 24, 31],
      [34, -66, 21, 27],
      [50, -80, 15, 16.5],
      [60, -98, 12, 12.5],
      [67, -116, 10, 10],
      [73, -131, 8.6, 8.6]
    ],
    hip: 4,
    skull: [[68, -127], [71, -134], [80, -137.5], [92, -137], [103, -134], [111, -130], [113.5, -126.5], [110, -123.5], [100, -122.5], [88, -122], [76, -122.5], [69, -124]],
    crown: [[68, -127], [71, -134], [80, -137.5], [92, -137], [103, -134], [97, -131.5], [84, -131.5], [72, -129]],
    jaw: [[73, -123], [88, -122], [104, -123], [110, -122.4], [104, -119.4], [88, -118.6], [75, -120]],
    hinge: [73, -122.5],
    mouth: [[81, -123.2], [92, -122.7], [102, -123.2], [108, -124.2]],
    nostril: [107.5, -131],
    eye: [82, -131.4],
    eyeR: 1.5,
    snout: [113.5, -126],
    leg: [[-17, -58], [-1, -34], [-8, -11], [8, -1.5]],
    legR: [15, 9.4, 5.2, 4.2],
    farLeg: [10, -1],
    toe: 12,
    arm: [[36, -58], [33, -43], [43, -33], [50, -29]],
    armR: [7.4, 5.4, 3.8, 2.8],
    farArm: [7, -1],
    stride: 40,
    lift: 9,
    water: { x0: -128, x1: 66, deep: 16 },
    lw: 2.5
  },
  young: {
    spine: [
      [-62, -20, 1, 1],
      [-46, -25, 3.4, 3.8],
      [-30, -30, 6.8, 7.6],
      [-12, -33, 10.5, 12.5],
      [6, -34, 12, 15],
      [20, -38, 10, 12],
      [29, -48, 7.4, 7.8],
      [35, -58, 6.2, 6.3],
      [40, -66, 5.4, 5.4]
    ],
    hip: 3,
    skull: [[37, -63], [39, -69.5], [45, -73], [53, -72.6], [60, -70.2], [65, -66.8], [66.5, -63.8], [62, -61.8], [54, -61.4], [46, -61.4], [40, -62]],
    crown: [[39, -69.5], [45, -73], [53, -72.6], [60, -70.2], [54, -68.2], [45, -68.4]],
    jaw: [[41, -62.2], [52, -61.4], [62, -62.4], [64.5, -61.2], [58, -58.6], [48, -58.4], [42, -59.6]],
    hinge: [41, -61.8],
    mouth: [[47, -62.3], [54, -62], [60, -62.5], [63.5, -63.6]],
    nostril: [62, -68.2],
    eye: [48.5, -67.6],
    eyeR: 1.7,
    snout: [66.5, -65],
    freckles: [[45.6, -64.1], [48.4, -63.5], [51.2, -64.1]],
    leg: [[-10, -28], [-0.5, -16], [-4.5, -5.5], [5.5, -1.2]],
    legR: [8, 5.2, 3, 2.5],
    farLeg: [5.5, -0.8],
    toe: 7.5,
    arm: [[21, -33], [18.5, -24], [25, -19], [29.5, -17]],
    armR: [3.6, 2.8, 2.1, 1.7],
    farArm: [3.6, -0.6],
    stride: 26,
    lift: 6.5,
    water: { x0: -66, x1: 40, deep: 12 },
    lw: 2.4
  }
}

function leg(ink, rig, names, joints, radii, o = {}) {
  const T = tube(joints.map((p, i) => [p[0], p[1], radii[i], radii[i]]), { step: o.step ?? 3.5, capStart: true, capEnd: true })
  const draw = () => {
    coat(ink, T.poly, { color: o.base, w: Math.max(4, radii[0] * 0.8), angle: 70 })
    if (o.tone) tint(ink, T.poly, o.tone, { w: Math.max(3.5, radii[0] * 0.6), p: o.tp ?? 0.6, angle: 58, coverage: o.cover ?? 0.85 })
    if (o.belly) tint(ink, T.cut(0.1, 0.6).belly, o.belly, { w: Math.max(3.2, radii[0] * 0.4), p: 0.5, angle: 80, coverage: 0.8 })
    ink.pen(T.cut(0.2, 1).top, { ink: 'blue', p: o.lp ?? 0.62, w: o.lw ?? 2.5 })
    ink.pen(T.cut(0.34, 1).bot, { ink: 'blue', p: o.lp ?? 0.62, w: o.lw ?? 2.5 })
  }
  if (names) ink.bind(rig.along(joints, names, 0.3), draw)
  else draw()
  return T
}

function hand(ink, tip, u, lw, pen) {
  const claw = [[tip[0] + u * 0.1, tip[1] - u * 0.3], [tip[0] + u * 0.9, tip[1] - u * 0.75], [tip[0] + u * 1.65, tip[1] - u * 0.35], [tip[0] + u * 1.85, tip[1] + u * 0.35]]
  ink.wax(claw, { color: C.ivory, w: Math.max(3, u * 0.62), p: 1.1, hand: 0.2 })
  pen(claw, { p: 0.55, w: Math.max(1.8, lw * 0.75), hand: 0.3 })
  pen([tip, [tip[0] + u * 0.8, tip[1] + u * 0.5], [tip[0] + u * 1.05, tip[1] + u * 0.95]], { p: 0.5, w: lw * 0.8, hand: 0.3 })
  pen([[tip[0] - u * 0.1, tip[1] + u * 0.2], [tip[0] + u * 0.45, tip[1] + u * 0.85], [tip[0] + u * 0.6, tip[1] + u * 1.25]], { p: 0.45, w: lw * 0.8, hand: 0.3 })
}

function headParts(ink, K, P, colors, lw, s) {
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
  const skull = dense(K.skull.map(P), true, 2.5)
  coat(ink, skull, { color: colors.base, w: Math.max(3, 5 * s), angle: 12 })
  tint(ink, dense(K.crown.map(P), true, 2.5), colors.back, { w: Math.max(3, 3.8 * s), p: 0.75, angle: -16, register: 0.1 })
  tint(ink, dense(K.skull.slice(7).concat([K.skull[0]]).map(P), true, 2.5), colors.belly, { w: Math.max(2.6, 2.6 * s), p: 0.45, angle: 4, register: 0.1, coverage: 0.8 })
  pen(skull, { closed: true, p: 0.64, hand: 0.5 })
  pen(K.mouth.map(P), { p: 0.38, w: lw * 0.8, hand: 0.4 })
  ink.dot(...P(K.nostril), 0.5 * s + 0.5, { ink: 'blue', p: 0.7 })
}

function smallEye(ink, rig, at, r, skin, lw) {
  const [x, y] = at
  ink.bind(rig.rigid('head'), () => {
    ink.dot(x, y, r + 0.5, { ink: 'night', p: 0.95 })
    ink.pen([[x + r * 0.05, y - r * 0.45], [x + r * 0.45, y - r * 0.6]], { ink: 'white', w: Math.max(1.8, r * 0.55), p: 1, hand: 0, boil: 0.1 })
    ink.pen([[x - r * 2.1, y - r * 1.2], [x - r * 0.2, y - r * 1.9], [x + r * 1.8, y - r * 1.4]], { ink: 'blue', w: Math.max(2, lw * 0.85), p: 0.5, hand: 0.4 })
  })
  rig.bone('lid', { parent: 'head', at: [x, y - r * 1.3] })
  ink.bind(rig.rigid('lid'), () => {
    coat(ink, ellipse(x, y - r * 0.2, r * 1.9, r * 1.4, 10), { color: skin, w: Math.max(2.4, r * 0.9), angle: 0, inset: 0 })
    ink.pen([[x - r * 1.8, y + r * 0.5], [x, y + r * 0.9], [x + r * 1.8, y + r * 0.5]], { ink: 'blue', w: Math.max(2, lw * 0.85), p: 0.6, hand: 0.3 })
  })
  rig.set('lid', { sy: 0.01 })
  return {
    look() {},
    blink(v) {
      rig.set('lid', { sy: 0.01 + 0.99 * clamp(v) })
    }
  }
}

function anatomy(ink, T, tHip, tSh, nJ, lw) {
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw * 0.9, p: 0.36, hand: 0.5, ...q })
  const at = (t, v) => {
    const q = T.pointAt(t, v)
    return [q[0], q[1]]
  }
  pen([at(tSh - 0.005, -0.75), at(tSh - 0.05, -0.1), at(tSh - 0.03, 0.5)])
  pen([at(tHip + 0.035, -0.6), at(tHip - 0.02, 0.05), at(tHip + 0.01, 0.6)], { p: 0.32 })
  const step = 1 / nJ
  for (let i = 0; i < 4; i++) {
    const t = tSh + step * (0.35 + i * 0.32)
    pen([at(t, 0.92), at(t + 0.006, 0.55)], { p: 0.4, w: lw * 0.8 })
  }
}

function waterPatch(ink, x0, x1, deep, R, o = {}) {
  const cx = (x0 + x1) / 2
  const hw = (x1 - x0) / 2
  const tones = o.tones ?? [C.umber, SILT, C.clay, SILT]
  const w = clamp(deep * 0.34, 5, 10)
  const rows = Math.max(3, Math.ceil(deep / (w * 0.42)))
  for (let i = 0; i <= rows; i++) {
    const v = i / rows
    const y = 1.5 + v * (deep - 1.5)
    const half = hw * Math.sqrt(Math.max(0.04, 1 - v * v)) * (1.0 + 0.1 * R())
    const off = (R() - 0.5) * hw * 0.06
    ink.wax([[cx - half + off, y + (R() - 0.5) * 1.5], [cx + off, y + (R() - 0.5) * 2], [cx + half + off, y + (R() - 0.5) * 1.5]], { color: tones[i % tones.length], w: w * (0.9 + 0.25 * R()), p: 1.15, hand: 0.4, boil: 0.15 })
  }
  ink.wax([[x0 - hw * 0.05, 1.2], [cx, -0.6], [x1 + hw * 0.05, 1.2]], { color: tones[0], w: w * 0.8, p: 1.15, hand: 0.5, boil: 0.2 })
  const n = o.n ?? 3
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const x = x0 + (x1 - x0) * (0.04 + 0.92 * t) + (R() - 0.5) * hw * 0.16
    const len = hw * (0.08 + 0.1 * R())
    ink.wax([[x - len, 0.5 + R() * 1.5], [x, -1 + R() * 1.5], [x + len, 0.5 + R() * 1.5]], { color: i % 3 === 1 ? C.mist : C.ivory, w: clamp(deep * 0.16, 3, 4.6), p: 0.95, hand: 0.6, boil: 0.5 })
  }
}

function gait(phase, off, half, lift) {
  const duty = 0.58
  const ph = (((phase + off) % 1) + 1) % 1
  if (ph < duty) return { fx: half - (ph / duty) * 2 * half, lift: 0 }
  const u = (ph - duty) / (1 - duty)
  return { fx: -half + ease.sine(u) * 2 * half, lift: Math.sin(Math.PI * u) * lift }
}

export function plateo(S, name, o = {}) {
  const K = KINDS[o.kind ?? 'adult']
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const J = scaleSpec(K.spine, s)
  const colors = { base: SAGE, back: C.moss, stripe: C.deep, belly: C.peach, light: C.butter, shade: C.pine, ...(o.colors ?? {}) }
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw, hold: o.hold })
  ink.boilPen = 0.45
  ink.boilWax = 0.24
  const hip = K.hip
  rig.bone('body', { at: [J[hip][0], J[hip][1]] })
  const sp = spineRig(rig, J, hip)
  const HB = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [HB[0], HB[1]] })
  rig.bone('jaw', { parent: 'head', at: P(K.hinge) })
  const far = K.leg.map((p) => P([p[0] + K.farLeg[0], p[1] + K.farLeg[1]]))
  const near = K.leg.map(P)
  const legF = legRig(rig, 'F', far)
  const legN = legRig(rig, 'N', near)
  const armFar = K.arm.map((p) => P([p[0] + K.farArm[0], p[1] + K.farArm[1]]))
  const armNear = K.arm.map(P)
  const shoulder = sp.back[1]
  rig.bone('armF', { parent: shoulder, at: armFar[0] })
  rig.bone('armN', { parent: shoulder, at: armNear[0] })
  rig.bone('water', { at: [0, 0] })
  const lw = K.lw
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
  const legRad = K.legR.map((r) => r * s)
  const armRad = K.armR.map((r) => r * s)

  if (o.legs !== false) {
    leg(ink, rig, legF, far, legRad.map((r) => r * 0.94), { base: colors.back, tone: colors.shade, tp: 0.42, lw, lp: 0.5 })
    toes(ink, rig, 'footF', far[3], 0.1, K.toe * s * 0.9, { lw })
  }
  const arm = (bone, pts, farSide) => {
    ink.bind(rig.rigid(bone), () => {
      const T = tube(pts.map((p, i) => [p[0], p[1], armRad[i], armRad[i]]), { step: 3 })
      coat(ink, T.poly, { color: farSide ? colors.back : colors.base, w: Math.max(3.4, armRad[0] * 0.9), angle: 70 })
      tint(ink, T.poly, farSide ? colors.shade : colors.back, { w: 3.4, p: farSide ? 0.5 : 0.45, angle: 60, coverage: 0.7 })
      pen(T.top, { p: farSide ? 0.45 : 0.6 })
      pen(T.bot, { p: farSide ? 0.45 : 0.6 })
      hand(ink, pts[3], 4.2 * s, lw, pen)
    })
  }
  if (o.arms !== false) arm('armF', armFar, true)

  const T = tube(J, { step: 4 * Math.max(0.7, s), capStart: false })
  const nJ = J.length - 1
  const tHip = hip / nJ
  const tSh = (hip + 2) / nJ
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: 11 * s + 2, angle: 18 })
    tint(ink, T.back, colors.back, { w: 8 * s + 2, p: 0.78, angle: -24 })
    tint(ink, T.cut(tHip - 0.12, tSh + 0.04).belly, colors.belly, { w: 8 * s + 1, p: 0.62, angle: 10, coverage: 0.9 })
    if (o.detail !== 0) stripes(ink, T, { color: colors.stripe, n: hip === 4 ? 12 : 9, from: 0.12, to: 0.88, w: 4 * s + 1, p: 0.4, reach: -0.4 })
    const lit = []
    const i0 = Math.round(T.top.length * 0.18)
    const i1 = Math.round(T.top.length * 0.97)
    for (let i = i0; i < i1; i++) lit.push(lerp2(T.top[i], T.mid[i], 0.2))
    ink.wax(lit.slice(0, Math.round(lit.length * 0.58)), { color: colors.light, w: 3.6 * s + 0.8, p: 0.8, hand: 0.5 })
    ink.wax(lit.slice(Math.round(lit.length * 0.62)), { color: colors.light, w: 3 * s + 0.8, p: 0.7, hand: 0.5 })
    pen(T.top, { p: 0.62 })
    pen(T.cut(0.08, 1).bot, { p: 0.56 })
    if (o.detail !== 0) {
      anatomy(ink, T, tHip, tSh, nJ, lw)
      ink.hatch(T.cut(tHip - 0.06, tSh).belly, { angle: 40, gap: 7, p: 0.3, w: 2, ink: 'light', len: 10 * s + 6, coverage: 0.7 })
    }
  })
  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(K.jaw.map(P), true, 2)
    coat(ink, jaw, { color: colors.base, w: Math.max(2.6, 3 * s), angle: 4, inset: 0 })
    tint(ink, jaw, colors.belly, { w: Math.max(2.4, 2.4 * s), p: 0.5, coverage: 0.8 })
    pen(dense(K.jaw.slice(2).map(P), false, 2), { p: 0.55, w: lw * 0.9 })
  })
  ink.bind(rig.rigid('head'), () => {
    headParts(ink, K, P, colors, lw, s)
    if (K.freckles) for (const f of K.freckles) ink.dot(...P(f), 0.45 * s + 0.4, { ink: 'blue', p: 0.8 })
  })
  const look = smallEye(ink, rig, P(K.eye), K.eyeR * s, colors.base, lw)
  if (o.legs !== false) {
    leg(ink, rig, legN, near, legRad, { base: colors.base, tone: colors.back, tp: 0.66, lw, belly: colors.belly })
    toes(ink, rig, 'footN', near[3], 0.1, K.toe * s, { lw })
  }
  if (o.arms !== false) arm('armN', armNear, false)
  const R = rng(name)
  ink.bind(rig.rigid('water'), () => waterPatch(ink, K.water.x0 * s, K.water.x1 * s, (o.deep ?? K.water.deep) * s, R, { tones: o.tones }))
  rig.set('water', { sx: 0, sy: 0 })

  const phase = R() * 10
  const feet = { F: [far[2][0], far[2][1]], N: [near[2][0], near[2][1]] }
  const neck = sp.back.slice(2)
  const weights = neck.map((_, i) => 1 - 0.18 * i)
  const wsum = weights.reduce((a, b) => a + b, 0)
  const state = { x: 0, y: 0, flip: false, s: 1 }

  function pose(t, q = {}) {
    const tt = t + phase
    const sc = q.s ?? 1
    state.x = q.x ?? 0
    state.y = q.y ?? 0
    state.flip = !!q.flip
    state.s = sc
    rig.place({ x: state.x, y: state.y, flip: state.flip, rot: q.rot ?? 0, s: sc, sx: q.sx ?? 1 })
    const lean = q.lean ?? 0
    const squash = q.squash ?? 1
    rig.set('body', { ty: -(q.bob ?? 0) * s, rot: lean, sy: squash, sx: 1 / Math.sqrt(squash) })
    rig.set('back0', { sy: 1 + 0.022 * Math.sin(tt * 1.9) })
    wave(rig, sp.tail, tt, { amp: 0.04 + (q.wag ?? 0) * 0.2, speed: 1.5 + (q.wag ?? 0) * 7, lag: 0.8, bias: (q.tailUp ?? 0) - lean * 0.6 })
    const reach = q.neck ?? 0
    let sum = 0
    for (let i = 0; i < neck.length; i++) {
      const r = (reach * weights[i]) / wsum + (q.curl ?? 0) * (i < neck.length / 2 ? 1 : -1) + 0.02 * Math.sin(tt * 0.9 - i * 0.6) + (q.sway ?? 0) * Math.sin(tt * 2.4 - i * 0.7)
      rig.set(neck[i], { rot: r })
      sum += r
    }
    rig.set('back1', { rot: -lean * 0.4 })
    rig.set('head', { rot: -sum * (q.level ?? 0.8) - lean * 0.6 + (q.tilt ?? 0) + 0.03 * Math.sin(tt * 0.8 + 1) })
    rig.set('jaw', { rot: (q.jaw ?? 0) * 0.5 })
    rig.set('armN', { rot: (q.arms ?? 0) + (q.paddle ?? 0) * Math.sin(tt * 9) + 0.08 * Math.sin(tt * 1.3) })
    rig.set('armF', { rot: (q.arms ?? 0) + (q.paddle ?? 0) * Math.sin(tt * 9 + 2.2) + 0.08 * Math.sin(tt * 1.3 + 1.2) })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 4.1, phase)))
    const depth = q.depth ?? 0
    const show = clamp(depth / 12)
    rig.set('water', { ty: -depth * s, sx: show * (q.wide ?? 1), sy: show })
    rig.solve()
    const half = ((q.stride ?? K.stride) * s) / 2
    for (const tag of ['F', 'N']) {
      const g = q.feet?.[tag] ?? gait(q.walk ?? 0, tag === 'F' ? 0.5 : 0, half, (q.lift ?? K.lift) * s)
      const base = feet[tag]
      const target = rig.point('root', [base[0] + g.fx, base[1] - g.lift])
      rig.ik(`thigh${tag}`, `shin${tag}`, target, 1)
      const shin = rig.get(`shin${tag}`)
      const thigh = rig.get(`thigh${tag}`)
      rig.set(`foot${tag}`, { rot: -(shin.rot + thigh.rot) - lean + g.lift * 0.04 })
      const fold = 1 - (q.fold ?? 0) * 0.97
      rig.set(`thigh${tag}`, { sx: fold, sy: fold })
    }
    rig.solve()
  }

  const at = (bone, p) => rig.point(bone, P(p))
  return { ink, rig, layer, pose, state, look, P, K, s, phase, at, snout: () => at('head', K.snout), eyeAt: () => at('head', K.eye) }
}

const HERD_SPINE = [
  [-138, -30, 1.4, 1.4],
  [-80, -52, 10, 11.5],
  [-18, -64, 22, 27],
  [16, -64, 24, 31],
  [50, -80, 15, 16.5],
  [62, -104, 11.5, 12],
  [73, -131, 8.6, 8.6]
]

export function herd(S, name, list, o = {}) {
  const K = KINDS.adult
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.4
  ink.boilWax = 0.22
  const lw = 2.4
  const animals = []
  list.forEach((A, a) => {
    const s = A.s
    const P = (p) => [p[0] * s, p[1] * s]
    const J = scaleSpec(HERD_SPINE, s)
    const hip = 2
    const colors = { base: SAGE, back: C.moss, belly: C.peach, light: C.butter, stripe: C.deep, shade: C.pine, ...(A.colors ?? {}) }
    const R = rng(name, a)
    const b = `a${a}`
    rig.bone(b, { at: [0, 0] })
    rig.bone(`${b}body`, { parent: b, at: [J[hip][0], J[hip][1]] })
    const tail = []
    for (let i = hip; i > 0; i--) {
      const nm = `${b}t${hip - i}`
      rig.bone(nm, { parent: i === hip ? `${b}body` : `${b}t${hip - i - 1}`, at: [J[i][0], J[i][1]], tip: [J[i - 1][0], J[i - 1][1]] })
      tail.push(nm)
    }
    const back = []
    for (let i = hip; i < J.length - 1; i++) {
      const nm = `${b}b${i - hip}`
      rig.bone(nm, { parent: i === hip ? `${b}body` : `${b}b${i - hip - 1}`, at: [J[i][0], J[i][1]], tip: [J[i + 1][0], J[i + 1][1]] })
      back.push(nm)
    }
    const seg = []
    for (let i = 0; i < J.length - 1; i++) seg.push(i < hip ? tail[hip - 1 - i] : back[i - hip])
    const HB = J[J.length - 1]
    rig.bone(`${b}head`, { parent: back[back.length - 1], at: [HB[0], HB[1]] })
    const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.6, ...q })
    const standing = A.depth === 0
    if (standing) {
      ink.bind(rig.rigid(`${b}body`), () => {
        leg(ink, rig, null, K.leg.map((p) => P([p[0] + K.farLeg[0], p[1] + K.farLeg[1]])), K.legR.map((r) => r * s * 0.94), { base: colors.back, tone: colors.shade, tp: 0.45, lw, lp: 0.5 })
      })
    }
    const T = tube(J, { step: 4, capStart: false })
    ink.bind(rig.along(J.map((j) => [j[0], j[1]]), seg, 0.4), () => {
      coat(ink, T.poly, { color: colors.base, w: 11 * s + 2, angle: 18 })
      tint(ink, T.back, colors.back, { w: 8 * s + 2, p: 0.75, angle: -24 })
      tint(ink, T.cut(0.26, 0.62).belly, colors.belly, { w: 8 * s + 1, p: 0.6, angle: 10, coverage: 0.9 })
      stripes(ink, T, { color: colors.stripe, n: 9, from: 0.12, to: 0.88, w: 4 * s + 1, p: 0.4, reach: -0.4 })
      const lit = []
      for (let i = Math.round(T.top.length * 0.18); i < Math.round(T.top.length * 0.95); i++) lit.push(lerp2(T.top[i], T.mid[i], 0.22))
      ink.wax(lit, { color: colors.light, w: 3.4 * s + 0.8, p: 0.7, hand: 0.5 })
      pen(T.top, { p: 0.62 })
      pen(T.cut(0.1, 1).bot, { p: 0.55 })
      anatomy(ink, T, hip / (J.length - 1), (hip + 1.4) / (J.length - 1), J.length - 1, lw)
    })
    ink.bind(rig.rigid(`${b}head`), () => {
      headParts(ink, K, P, colors, lw, s)
      const e = P(K.eye)
      const r = K.eyeR * s
      ink.dot(e[0], e[1], r + 0.5, { ink: 'night', p: 0.95 })
      ink.pen([[e[0] - r * 2.1, e[1] - r * 1.2], [e[0] - r * 0.2, e[1] - r * 1.9], [e[0] + r * 1.8, e[1] - r * 1.4]], { ink: 'blue', w: 2, p: 0.45, hand: 0.4 })
    })
    if (standing) {
      ink.bind(rig.rigid(`${b}body`), () => {
        leg(ink, rig, null, K.leg.map(P), K.legR.map((r) => r * s), { base: colors.base, tone: colors.back, tp: 0.6, lw, belly: colors.belly })
        const f = P(K.leg[3])
        for (let i = 0; i < 3; i++) pen([[f[0] - 2 * s, f[1]], [f[0] + (4 + i * 3) * s, f[1] + (i - 1) * 1.5 * s]], { p: 0.6, w: 2.2, hand: 0.3 })
        const arm = K.arm.map(P)
        const T2 = tube(arm.map((p, i) => [p[0], p[1], K.armR[i] * s, K.armR[i] * s]), { step: 3 })
        coat(ink, T2.poly, { color: colors.base, w: 3.4, angle: 70 })
        pen(T2.top, { p: 0.55 })
        pen(T2.bot, { p: 0.55 })
        hand(ink, arm[3], 4.2 * s, lw, pen)
      })
    } else ink.bind(rig.rigid(b), () => ink.at({ y: -(A.depth ?? 44) * s }, () => waterPatch(ink, K.water.x0 * s, K.water.x1 * s, K.water.deep * s, R, { n: 3 })))
    animals.push({ base: b, body: `${b}body`, tail, back, head: `${b}head`, phase: R() * 10, s })
  })

  function pose(i, t, q = {}) {
    const A = animals[i]
    const tt = t + A.phase
    rig.set(A.base, { tx: q.x ?? 0, ty: q.y ?? 0, sx: q.flip ? -1 : 1 })
    const step = tt * (q.pace ?? 0.5) * Math.PI * 2
    const surge = Math.max(0, Math.sin(step)) * (q.effort ?? 1)
    rig.set(A.body, { ty: -(1.2 + 2.2 * surge) * A.s, rot: 0.03 * surge - 0.015 + (q.lean ?? 0) })
    for (let j = 0; j < A.tail.length; j++) rig.set(A.tail[j], { rot: -0.06 + 0.05 * Math.sin(tt * 1.3 - j * 0.9) })
    let sum = 0
    for (let j = 1; j < A.back.length; j++) {
      const r = (q.neck ?? 0) / 3 + 0.04 * Math.sin(step + 1.2 - j * 0.7) * (q.effort ?? 1) + 0.025 * Math.sin(tt * 0.7 - j)
      rig.set(A.back[j], { rot: r })
      sum += r
    }
    rig.set(A.head, { rot: -sum * 0.85 + (q.tilt ?? 0) + 0.04 * Math.sin(tt * 0.9) })
  }

  return { ink, rig, layer, pose, animals }
}
