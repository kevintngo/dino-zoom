import { C } from './palette.js'
import { SHADE, LINE } from './hunt-land.js'
import { rng, clamp, TAU } from '../engine/rng.js'
import { dense, ellipse, lerp2 } from '../engine/geom.js'
import { tube, coat, tint, eye, blinkAt, spineRig, legRig, scaleSpec } from './beast.js'

const SPINE = [
  [-214, -82, 4, 4],
  [-172, -85, 8, 8.4],
  [-129, -92, 12.5, 13.5],
  [-86, -104, 17, 20],
  [-43, -116, 22.5, 27],
  [0, -122, 28, 37],
  [42, -114, 27, 39],
  [80, -97, 21.5, 30],
  [110, -76, 13, 15],
  [134, -58, 9.5, 10]
]
const HIP = 5
const HEAD = [134, -58]
const SKULL = [
  [125, -63],
  [134, -69],
  [149, -67.5],
  [164, -60],
  [176, -50],
  [176, -43],
  [163, -40],
  [147, -42.5],
  [134, -47.5],
  [126, -54]
]
const HIND = [
  [-2, -102],
  [18, -58],
  [2, -18],
  [19, -4]
]
const HIND_R = [24, 14.5, 11, 9]
const FORE = [
  [78, -80],
  [64, -44],
  [74, -14],
  [87, -4]
]
const FORE_R = [14, 10, 8.6, 7.6]
const GAIT = { hindN: 0, foreN: 0.25, hindF: 0.5, foreF: 0.75 }
const DUTY = 0.74

export function stegosaurus(S, name, o = {}) {
  const s = o.s ?? 1
  const young = !!o.young
  const part = o.part ?? 'all'
  const showBody = part !== 'legs'
  const showNear = part !== 'body'
  const HK = o.headK ?? (young ? 1.5 : 1.08)
  const P = (p) => [p[0] * s, p[1] * s]
  const H = (p) => [(HEAD[0] + (p[0] - HEAD[0]) * HK) * s, (HEAD[1] + (p[1] - HEAD[1]) * HK) * s]
  const J = scaleSpec(SPINE, s)
  const colors = { base: C.pine, back: C.moss, belly: SHADE, far: SHADE, plate: C.umber, blush: C.rose, plateFar: C.bark, spike: C.umber, rim: C.ivory, ...(o.colors ?? {}) }
  const ground = o.ground ?? (() => 0)
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw, hold: o.hold })
  ink.boilPen = 0.4
  ink.boilWax = 0.2
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const HB = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [HB[0], HB[1]] })
  const lw = clamp(2.5 * Math.sqrt(s), 2, 3)
  const R = rng(name)
  const pen = (pts, q = {}) => ink.pen(pts, { color: LINE, body: 0.95, w: lw, p: 0.8, ...q })
  const rim = (pts, q = {}) => {
    let i = 0
    while (i < pts.length - 2) {
      const run = 3 + Math.floor(R() * 8)
      const seg = pts.slice(i, Math.min(pts.length, i + run + 1))
      if (seg.length > 2) ink.wax(seg, { color: R() < 0.7 ? colors.rim : C.mist, w: Math.max(2.2, (q.w ?? 3.2) * s) * (0.8 + 0.4 * R()), p: 0.6 + 0.4 * R(), hand: 0.5 })
      i += run + (R() < (q.gap ?? 0.45) ? 1 + Math.floor(R() * 3) : 0)
    }
  }
  const T = tube(J, { step: 4 * Math.max(0.5, s), capStart: false })
  const rigidAt = (x, y) => {
    const r = sp.bind(x, y)
    const i = r[2] > 0.5 ? r[1] : r[0]
    const b = [i, i, 0]
    return { fn: () => b, bone: rig.bones[i].name }
  }

  const legs = {}
  const mk = (tag, spec, radii, dx, dy, k) => {
    const joints = spec.map((p) => P([p[0] + dx, p[1] + dy]))
    legs[tag] = { tag, joints, radii: radii.map((r) => r * s * k), names: legRig(rig, tag, joints) }
  }
  mk('hindF', HIND, HIND_R, 24, -5, 0.92)
  mk('foreF', FORE, FORE_R, 20, -4, 0.92)
  mk('hindN', HIND, HIND_R, 0, 0, 1)
  mk('foreN', FORE, FORE_R, 0, 0, 1)

  const drawLeg = (tag, far) => {
    const L = legs[tag]
    const Jl = L.joints.map((p, i) => [p[0], p[1], L.radii[i], L.radii[i]])
    const Tl = tube(Jl, { step: Math.max(2.4, 4 * s), capStart: true, capEnd: true })
    const col = far ? colors.far : colors.base
    ink.bind(rig.along(L.joints, L.names, 0.3), () => {
      coat(ink, Tl.poly, { color: col, w: Math.max(4, L.radii[1] * 0.9), angle: 74, inset: 1 })
      ink.wax(Tl.cut(0.4, 0.96).mid, { color: col, w: L.radii[2] * 1.9, p: 1.15, hand: 0.2 })
      if (!far) {
        tint(ink, Tl.cut(0, 0.9).back, colors.back, { w: Math.max(3.4, L.radii[0] * 0.45), p: young ? 0.6 : 0.5, angle: 62, coverage: 0.85 })
        pen(Tl.cut(0.3, 1).top, { p: 0.75 })
        pen(Tl.cut(0.22, 1).bot, { p: 0.8 })
        if (!young) ink.hatch(Tl.cut(0.05, 0.86).belly, { tool: 'wax', angle: 64, gap: 5.5, p: 0.75, w: 2.6, color: SHADE, len: 22, coverage: 0.8 })
        ink.wax(Tl.cut(0.45, 0.85).top.map((p) => [p[0] - 1.6 * s, p[1]]), { color: C.mist, w: 2.4, p: 0.7, hand: 0.4 })
      } else {
        tint(ink, Tl.poly, colors.base, { w: Math.max(3.4, L.radii[0] * 0.45), p: 0.35, angle: 62, coverage: 0.7 })
        ink.wax(Tl.cut(0.5, 0.8).top.map((p) => [p[0] - 1.6 * s, p[1]]), { color: C.dusk, w: 2.2, p: 0.6, hand: 0.4 })
      }
    })
    ink.bind(rig.rigid(L.names[2]), () => {
      const a = L.joints[2]
      const b = L.joints[3]
      const r = L.radii[3]
      ink.wax([[a[0] - r * 0.2, a[1] + r * 0.6], [b[0] - r * 0.2, b[1] - r * 0.1]], { color: col, w: r * 2.3, p: 1.15, hand: 0.2 })
      if (!young || !far) {
        for (let i = 0; i < 3; i++) {
          const x = b[0] - r * 0.9 + i * r * 0.75
          ink.pen([[x, b[1] + r * 0.9], [x + r * 0.2, b[1] + r * 0.2]], { ink: 'white', w: 2, p: far ? 0.3 : 0.6, hand: 0.2 })
        }
      }
    })
  }

  const plates = []
  const plate = (t, h, far) => {
    const q = T.pointAt(t, -0.8)
    const a = q[2]
    const tx = Math.cos(a)
    const ty = Math.sin(a)
    const nx = Math.sin(a)
    const ny = -Math.cos(a)
    const b = h * 0.37
    const lean = (t - 0.6) * 0.5
    const at = (u, v) => [q[0] + tx * (u + lean * v) + nx * v, q[1] + ty * (u + lean * v) + ny * v]
    const shape = [at(-b, -h * 0.12), at(-b * 1.22, h * 0.4), at(-b * 0.56, h * 0.82), at(b * 0.04, h), at(b * 0.64, h * 0.8), at(b * 1.24, h * 0.38), at(b, -h * 0.12)]
    const upper = [at(-b * 1.05, h * 0.36), at(-b * 0.56, h * 0.82), at(b * 0.04, h), at(b * 0.64, h * 0.8), at(b * 1.08, h * 0.34), at(0, h * 0.22)]
    const B = rigidAt(q[0], q[1])
    ink.bind(B.fn, () => {
      coat(ink, shape, { color: far ? colors.plateFar : colors.plate, w: clamp(h * 0.3, 3.4, 9), angle: -70, inset: 0.8 })
      if (!far) {
        tint(ink, upper, colors.blush, { w: clamp(h * 0.2, 3, 7), p: 0.62, angle: 24, register: 0.1 })
        if (h > 12 * s) {
          ink.wax([at(-b * 0.3, h * 0.04), at(-b * 0.36, h * 0.5)], { color: colors.plateFar, w: 2.4, p: 0.8, hand: 0.3 })
          ink.wax([at(b * 0.3, h * 0.04), at(b * 0.42, h * 0.48)], { color: colors.plateFar, w: 2.4, p: 0.8, hand: 0.3 })
        }
        pen([lerp2(shape[0], shape[1], 0.45), shape[1], lerp2(shape[1], shape[2], 0.6)], { p: 0.45, w: lw * 0.8, hand: 0.4 })
        const edge = dense([shape[1], shape[2], shape[3], shape[4], shape[5]], false, 2.5)
        ink.wax(edge, { color: colors.rim, w: Math.max(2.2, 2.8 * s), p: 0.95, hand: 0.4 })
      } else {
        const edge = dense([shape[2], shape[3], shape[4]], false, 2.5)
        ink.wax(edge, { color: C.mist, w: 2.2, p: 0.6, hand: 0.4 })
      }
    })
    plates.push({ bone: B.bone, tip: at(b * 0.04, h), base: [q[0], q[1]], upper, far, h })
  }
  const row = (far) => {
    const n = far ? 8 : 9
    for (let i = 0; i < n; i++) {
      const t = (far ? 0.285 : 0.24) + i * 0.086
      const u = clamp((t - 0.16) / 0.81)
      const h = (9 + 47 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.25)) * s * (far ? 0.92 : 1) * (0.95 + 0.1 * R())
      if (young && far) continue
      plate(t, young ? h * 0.8 : h, far)
    }
  }
  const spike = (t, len, lean, far) => {
    const q = T.pointAt(t, -0.5)
    const a = q[2] - Math.PI / 2 - lean
    const tip = [q[0] + Math.cos(a) * len, q[1] + Math.sin(a) * len]
    const b = 4.6 * s + 0.5
    const nx = Math.sin(a)
    const ny = -Math.cos(a)
    const shape = [[q[0] + nx * b, q[1] + ny * b], tip, [q[0] - nx * b, q[1] - ny * b]]
    const mid = [(q[0] + tip[0]) / 2, (q[1] + tip[1]) / 2]
    ink.bind(rig.rigid(sp.tail[sp.tail.length - 1]), () => {
      coat(ink, shape, { color: far ? colors.plateFar : colors.spike, w: 3.4, angle: (a * 180) / Math.PI, inset: 0.4 })
      ink.wax([[q[0], q[1]], mid], { color: far ? colors.plateFar : colors.spike, w: b * 1.5, p: 1.15, hand: 0.2 })
      ink.wax([mid, tip], { color: far ? colors.plateFar : colors.spike, w: b * 0.8 + 1, p: 1.15, hand: 0.2 })
      if (!far) ink.wax([shape[2], tip], { color: colors.rim, w: 2.4, p: 1.0, hand: 0.3 })
    })
  }

  if (o.scenery) {
    rig.bone('still', { parent: null })
    ink.bind(rig.rigid('still'), () => o.scenery(ink))
  }

  const eyeAt = H([151, -59])
  let look = null
  if (showBody) {
  if (o.shadow !== false) {
    ink.bind(rig.rigid('root'), () => {
      const sh = ellipse(40 * s, 3 * s, 140 * s, 8 * s + 2, 22)
      ink.scribble(sh, { color: SHADE, w: 6 * s + 3, p: 0.4, angle: 2, register: 0.3, coverage: 0.6 })
      ink.hatch(ellipse(48 * s, 5 * s, 110 * s, 5 * s + 2, 18), { tool: 'wax', angle: 6, gap: 5, p: 0.7, w: 2.6, color: SHADE, len: 30, coverage: 0.7 })
    })
  }
  drawLeg('hindF', true)
  drawLeg('foreF', true)

  row(true)
  spike(0.045, 38 * s, 1.0, true)
  spike(0.11, 35 * s, 0.5, true)
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: Math.max(4, 12 * s), angle: 16 })
    tint(ink, T.back, colors.back, { w: Math.max(3.4, 9 * s), p: young ? 0.8 : 0.36, angle: -22 })
    if (!young) tint(ink, T.cut(0.2, 0.9).back, C.deep, { w: 8 * s, p: 0.4, angle: 30, coverage: 0.7 })
    tint(ink, T.cut(0.3, 0.86).belly, colors.belly, { w: Math.max(3.4, 9 * s), p: 0.55, angle: 8, coverage: 0.9 })
    for (let i = 0; i < 11; i++) {
      const t = 0.14 + i * 0.07 + (R() - 0.5) * 0.02
      const a = T.pointAt(t, -0.25)
      const b = T.pointAt(t + 0.012, 0.25 + 0.3 * R())
      ink.wax([[a[0], a[1]], [b[0], b[1]]], { color: young ? C.pine : SHADE, w: Math.max(2.6, 4.4 * s) * (0.7 + 0.6 * R()), p: 0.6, hand: 0.5 })
    }
    pen(T.bot, { p: 0.8 })
    if (!young) ink.hatch(T.cut(0.4, 0.84).belly, { tool: 'wax', angle: 58, gap: 5.5, p: 0.75, w: 2.6, color: SHADE, len: 24, coverage: 0.85 })
    rim(T.cut(0.02, 0.24).top.map((p) => [p[0], p[1] + 0.8 * s]), { gap: 0.2 })
    rim(T.cut(0.86, 0.99).top.map((p) => [p[0], p[1] + 0.8 * s]), { gap: 0.2 })
  })
  row(false)
  spike(0.018, 43 * s, 1.15, false)
  spike(0.085, 40 * s, 0.7, false)

  ink.bind(rig.rigid('head'), () => {
    const skull = dense(SKULL.map(H), true, 3)
    coat(ink, skull, { color: colors.base, w: Math.max(3.4, 6 * s * HK), angle: 30, inset: 0.8 })
    tint(ink, dense(SKULL.slice(0, 5).concat([[156, -53], [136, -58]]).map(H), true, 3), colors.back, { w: Math.max(3, 4 * s * HK), p: 0.75, angle: 20, register: 0.1 })
    pen(dense(SKULL.slice(3).concat([SKULL[0]]).map(H), false, 3), { p: 0.8 })
    pen([H([175, -46]), H([165, -47.5]), H([156, -47])], { p: 0.6, w: 2, hand: 0.3 })
    rim(dense(SKULL.slice(0, 5).map(H), false, 2.5).map((p) => [p[0], p[1] + 0.6 * s]), { gap: 0.2, w: 2.6 })
    if (!young) {
      ink.dot(eyeAt[0], eyeAt[1], 2 * s + 1.2, { color: LINE, body: 0.95, p: 0.95 })
      ink.pen([[eyeAt[0] + 0.2, eyeAt[1] - 1.4 * s], [eyeAt[0] + 1.6 * s, eyeAt[1] - 0.6 * s]], { ink: 'white', w: 2.1, p: 1, hand: 0 })
    }
  })
  if (young) look = eye(ink, rig, { at: eyeAt, r: 5.2 * s * HK, skin: colors.back, iris: C.marigold, pupilR: 0.62, lw: 2, ink: 'night' })
  else {
    const er = 2 * s + 2.2
    rig.bone('lid', { parent: 'head', at: [eyeAt[0], eyeAt[1] - er] })
    ink.bind(rig.rigid('lid'), () => {
      ink.scribble(ellipse(eyeAt[0], eyeAt[1], er, er, 10), { color: colors.back, w: Math.max(3, er * 0.9), p: 1.15, gap: 2.4, angle: 0, register: 0, inset: 0.3 })
    })
    rig.set('lid', { sy: 0.02 })
  }
  }

  if (showNear) {
    drawLeg('hindN', false)
    drawLeg('foreN', false)
  }

  const phase = o.phase ?? R() * 10
  const st = { x: o.x ?? 0, y: 0, flip: !!o.flip, head: [0, 0], tip: [0, 0], feet: {} }
  for (const tag in legs) st.feet[tag] = [0, 0]
  const stride = (o.stride ?? 48) * s
  const half = (DUTY * stride) / 2
  const neck = sp.back.slice(2)
  const tipAt = [J[0][0], J[0][1]]
  const lastTail = sp.tail[sp.tail.length - 1]

  function pose(t, q = {}) {
    const tt = t + phase
    const x = q.x ?? st.x
    st.x = x
    const dir = st.flip ? -1 : 1
    const gy = ground(x) + (o.dy ?? 0)
    st.y = gy
    const cyc = (x * dir) / stride
    const pitch = q.pitch ?? 0
    rig.place({ x, y: gy, flip: st.flip })
    rig.set('body', { ty: (q.crouch ?? 0) * 12 * s + Math.sin(cyc * TAU * 2) * 1.2 * s, rot: pitch })
    const breath = 0.02 * Math.sin(tt * 1.5) + (q.pant ?? 0) * 0.035 * Math.sin(tt * 9)
    rig.set('back0', { sy: 1 + breath })
    rig.set('back1', { sy: 1 + breath * 0.7 })
    for (let i = 0; i < sp.tail.length; i++) {
      const idle = (0.02 + (q.wag ?? 0) * 0.06) * Math.pow(1.25, i) * Math.sin(tt * (1.1 + (q.wag ?? 0) * 3) - i * 0.8)
      rig.set(sp.tail[i], { rot: idle + (q.tail?.[i] ?? 0) - (i === 0 ? pitch * 0.6 : 0) })
    }
    const up = q.up ?? 0
    const n0 = -up * 0.34 + 0.015 * Math.sin(tt * 0.8)
    const n1 = -up * 0.3
    rig.set(neck[0], { rot: n0 })
    rig.set(neck[1], { rot: n1 })
    rig.set('head', { rot: -(n0 + n1) * 0.7 - pitch * 0.6 + (q.nod ?? 0) + 0.03 * Math.sin(tt * 1.3 + 1) })
    const blink = Math.max(q.blink ?? 0, blinkAt(tt, 3.9, phase))
    if (look) look.blink(blink)
    else rig.set('lid', { sy: 0.02 + 0.98 * blink })
    rig.solve()
    const h = rig.point('head', eyeAt)
    st.head[0] = h[0]
    st.head[1] = h[1]
    if (look && q.look) look.look((q.look[0] - h[0]) * dir, q.look[1] - h[1])
    const tp = rig.point(lastTail, tipAt)
    st.tip[0] = tp[0]
    st.tip[1] = tp[1]
    const bodyRot = rig.get('body').rot
    for (const tag in legs) {
      const L = legs[tag]
      const ph = (((cyc + GAIT[tag]) % 1) + 1) % 1
      let fx
      let lift = 0
      if (ph < DUTY) fx = half - (ph / DUTY) * 2 * half
      else {
        const u = (ph - DUTY) / (1 - DUTY)
        fx = -half + (0.5 - 0.5 * Math.cos(Math.PI * u)) * 2 * half
        lift = Math.sin(Math.PI * u) * 9 * s
      }
      fx += (q.stance?.[tag] ?? 0) * s
      lift += (q.step?.[tag] ?? 0) * s
      const a = L.joints[2]
      const wx = x + dir * (a[0] + fx)
      const fy = ground(wx) + (o.dy ?? 0)
      rig.ik(L.names[0], L.names[1], rig.point('root', [a[0] + fx, fy - gy + a[1] - lift]), tag.startsWith('fore') ? 1 : -1)
      const th = rig.get(L.names[0])
      const sh = rig.get(L.names[1])
      rig.set(L.names[2], { rot: -(th.rot + sh.rot) - bodyRot + (lift > 0 ? 0.25 : 0) * Math.min(1, lift / (6 * s)) })
      st.feet[tag][0] = wx
      st.feet[tag][1] = fy
    }
  }

  function tailTip(x, rots, pitch = 0) {
    const dir = st.flip ? -1 : 1
    let px = J[HIP][0]
    let py = J[HIP][1]
    let cum = pitch
    for (let i = 0; i < sp.tail.length; i++) {
      cum += (rots[i] ?? 0) - (i === 0 ? pitch * 0.6 : 0)
      const a = J[HIP - i]
      const b = J[HIP - i - 1]
      const dx = b[0] - a[0]
      const dy = b[1] - a[1]
      px += dx * Math.cos(cum) - dy * Math.sin(cum)
      py += dx * Math.sin(cum) + dy * Math.cos(cum)
    }
    return [x + dir * px, ground(x) + (o.dy ?? 0) + py]
  }

  function plateAt(i) {
    const pl = plates[i]
    return { far: pl.far, h: pl.h, tip: rig.point(pl.bone, pl.tip), base: rig.point(pl.bone, pl.base), upper: pl.upper.map((p) => rig.point(pl.bone, p)) }
  }

  return { ink, rig, layer, pose, state: st, P, plates, plateAt, tailTip, phase }
}
