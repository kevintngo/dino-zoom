import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { dense, ellipse, arc } from '../engine/geom.js'
import { tube, coat, tint, stripes, eye, blinkAt, limb, toes, spineRig, legRig, wave } from './beast.js'
import { frond } from './plants.js'

const SPINE = [
  [-360, -112, 2, 2],
  [-250, -132, 12, 16],
  [-170, -148, 20, 28],
  [-104, -160, 28, 40],
  [-40, -166, 36, 58],
  [24, -158, 38, 70],
  [84, -142, 34, 62],
  [132, -128, 29, 44],
  [170, -130, 27, 30],
  [198, -142, 23, 23],
  [222, -147, 19.5, 19],
  [240, -142, 17, 17]
]
const HIP = 4
const NECK = 3
const SKULL = [
  [220, -94],
  [232, -104],
  [246, -108],
  [255, -112],
  [261, -124],
  [268, -113],
  [282, -106],
  [300, -102],
  [318, -97],
  [332, -95],
  [344, -96],
  [356, -94],
  [365, -88],
  [369, -79],
  [366, -70],
  [358, -65],
  [340, -65],
  [318, -66],
  [296, -67],
  [272, -68],
  [250, -67],
  [234, -70],
  [222, -78]
]
const CREST = [
  [251, -108],
  [256, -114],
  [261, -125],
  [267, -114],
  [276, -107],
  [262, -105]
]
const BEAK = [
  [333, -95],
  [344, -96],
  [356, -94],
  [365, -88],
  [369, -79],
  [366, -70],
  [358, -65],
  [340, -65],
  [335, -73],
  [332, -85]
]
const JAW = [
  [236, -70],
  [272, -68],
  [300, -67],
  [330, -66],
  [358, -65],
  [363, -62],
  [360, -57],
  [348, -55],
  [328, -56],
  [302, -56],
  [278, -57],
  [256, -59],
  [240, -63]
]
const LOWBILL = [
  [336, -66],
  [358, -65],
  [363, -62],
  [360, -57],
  [348, -55],
  [336, -57]
]
const JAWAT = [240, -66]
const EYE = [247, -92]
const TIP = [368, -76]
const MOUTH = [340, -62]
const HS = 1.22
const HJ = [240, -142]
const hp = (p) => [HJ[0] + (p[0] - 230) * HS, HJ[1] + (p[1] + 76) * HS]
const HIND = { joints: [[-34, -130], [16, -84], [4, -30], [28, -4]], radii: [44, 30, 20, 17] }
const FORE = { joints: [[120, -112], [108, -66], [114, -22], [130, -4]], radii: [24, 17, 14, 12] }
const FAR = [16, -4]
const TAGS = ['hindF', 'foreF', 'hindN', 'foreN']

export function strip(T, t0, t1, v0, v1, n = 24) {
  const a = []
  const b = []
  for (let i = 0; i <= n; i++) {
    const t = lerp(t0, t1, i / n)
    const p = T.pointAt(t, v0)
    const q = T.pointAt(t, v1)
    a.push([p[0], p[1]])
    b.push([q[0], q[1]])
  }
  return [...a, ...b.reverse()]
}

export function maiasaura(S, name, o = {}) {
  const s = o.s ?? 1
  const P0 = (p) => [p[0] * s, p[1] * s]
  const P = (p) => P0(hp(p))
  const PP = (pts) => pts.map(P)
  const J = SPINE.map((j) => j.map((v) => v * s))
  const colors = { base: C.peach, back: C.moss, stripe: C.umber, belly: C.peach, far: C.moss, beak: C.sand, iris: C.marigold, shadow: C.umber, ...(o.colors ?? {}) }
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw, hold: o.hold })
  ink.boilPen = 0.42
  ink.boilWax = 0.2
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const last = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [last[0], last[1]] })
  rig.bone('jaw', { parent: 'head', at: P(JAWAT) })
  rig.bone('food', { parent: 'jaw', at: P(MOUTH) })
  rig.bone('inside', { parent: 'head', at: P(JAWAT) })
  rig.bone('throat', { parent: 'head', at: P([248, -62]) })
  const legs = {}
  const mk = (tag, spec, dx, dy, k) => {
    const joints = spec.joints.map((p) => P0([p[0] + dx, p[1] + dy]))
    const radii = spec.radii.map((r) => r * s * k)
    legs[tag] = { joints, radii, names: legRig(rig, tag, joints) }
  }
  mk('hindF', HIND, FAR[0], FAR[1], 0.92)
  mk('foreF', FORE, FAR[0] + 6, FAR[1], 0.92)
  mk('hindN', HIND, 0, 0, 1)
  mk('foreN', FORE, 0, 0, 1)
  const lw = clamp(2.5 * Math.sqrt(s), 2.2, 2.8)
  const lp = 0.62
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: lp, ...q })
  const R = rng(name, 'skin')

  ink.bind(rig.rigid('root'), () => {
    const sh = ellipse(...P0([140, 3]), 300 * s, 14 * s, 26)
    ink.scribble(sh, { color: colors.shadow, w: 11 * s, p: 0.42, angle: 2, register: 0.2 })
    ink.hatch(ellipse(...P0([170, 4]), 170 * s, 8 * s, 18), { angle: 10, gap: 7, p: 0.26, w: 2.1, ink: 'blue', len: 16, coverage: 0.45 })
  })

  if (o.pile) {
    ink.bind(rig.rigid('root'), () => {
      const [px, py] = [o.pile[0] - (o.x ?? 0), o.pile[1] - (o.y ?? 0)]
      const Rp = rng(name, 'pile')
      ink.scribble(ellipse(px + 4, py + 2, 30, 7, 12), { color: C.umber, w: 7, p: 0.5, register: 0.2 })
      for (const [dx, ang, len, curl] of [[-22, -0.2, 46, 0.3], [12, -2.9, 44, -0.3], [-6, -0.5, 38, 0.5], [6, -2.5, 34, 0.2]]) {
        frond(ink, px + dx, py, len, ang, { curl, R: Rp, colors: [C.leaf, C.deep], wide: 0.3, line: true, stem: C.pine })
      }
      for (const [dx, dy, c] of [[-4, -4, C.rose], [6, -2, C.clay], [0, -8, C.marigold]]) ink.dot(px + dx, py + dy, 3.6, { tool: 'wax', color: c, p: 1.1 })
    })
  }

  const drawLeg = (tag, far) => {
    const L = legs[tag]
    const fore = tag.startsWith('fore')
    limb(ink, rig, L.names, L.joints, L.radii, {
      base: far ? colors.far : colors.back,
      tone: far ? C.pine : C.deep,
      tp: far ? 0.8 : 0.32,
      cover: far ? 0.9 : 0.7,
      lw,
      lp: far ? lp * 0.8 : lp,
      shade: false,
      gap: 8,
      step: 4,
      cap: false,
      bw: Math.max(5, L.radii[0] * 0.6)
    })
    ink.bind(rig.rigid(L.names[2]), () => {
      const [ax, ay] = L.joints[2]
      const k = fore ? 0.72 : 1
      const F = (p) => [ax + p[0] * k * s, ay + 30 * s + p[1] * k * s]
      const pad = [[-12, -26], [6, -22], [24, -12], [42, -8], [50, -2], [48, 2], [-6, 2], [-16, -8]].map(F)
      coat(ink, pad, { color: far ? colors.far : colors.back, w: 7 * s, angle: 10, inset: 0 })
      tint(ink, pad, far ? C.pine : C.deep, { w: 6 * s, p: far ? 0.55 : 0.4, angle: -30, coverage: 0.8, register: 0 })
      ink.pen([F([-16, -8]), F([-6, 2]), F([30, 2])], { ink: 'blue', w: lw, p: far ? lp * 0.7 : lp, hand: 0.3 })
      ink.pen([F([-12, -26]), F([8, -21]), F([26, -11]), F([36, -9])], { ink: 'blue', w: lw * 0.9, p: far ? lp * 0.6 : lp * 0.85, hand: 0.3 })
      const hooves = fore ? [[36, -5, 12], [50, -4, 10]] : [[24, -6, 12], [40, -7, 14], [56, -4, 12]]
      hooves.forEach(([hx, hy, r], i) => {
        const c = F([hx, hy])
        const rx = r * k * s
        const ry = r * 0.62 * k * s
        const h = [...arc(c[0], c[1], rx, -Math.PI * 0.5, Math.PI * 0.5, 7, ry), [c[0] - rx * 0.5, c[1] + ry], [c[0] - rx * 0.6, c[1] - ry]]
        coat(ink, h, { color: far ? C.stone : C.ivory, w: 3.6 * s, angle: 60, inset: 0 })
        tint(ink, h.slice(3, 9), far ? C.slate : C.sand, { w: 3 * s, p: 0.8, register: 0, angle: 10 })
        ink.pen(arc(c[0], c[1], rx, -Math.PI * 0.6, Math.PI * 0.5, 7, ry), { ink: 'blue', w: lw * 0.9, p: far ? lp * 0.6 : lp * 0.95, hand: 0.3 })
        ink.pen([[c[0] - rx * 0.5, c[1] + ry], [c[0] + rx * 0.1, c[1] + ry * 1.02]], { ink: 'blue', w: lw * 0.9, p: far ? lp * 0.6 : lp * 0.9, hand: 0.2 })
      })
    })
  }

  drawLeg('hindF', true)
  drawLeg('foreF', true)

  const T = tube(J, { step: 4, capStart: false })
  const tAt = (x) => {
    let best = 0
    let bd = Infinity
    for (let i = 0; i < T.mid.length; i++) {
      const d = Math.abs(T.mid[i][0] - x * s)
      if (d < bd) {
        bd = d
        best = i
      }
    }
    return best / (T.mid.length - 1)
  }
  const tHip = tAt(-40)
  const tSh = tAt(132)
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: 16 * s, angle: 16 })
    const flank = strip(T, 0, 1, -1, 0.4, 40)
    tint(ink, flank, colors.back, { w: 14 * s, p: 1.0, angle: -22, coverage: 1, gap: 7 * s, rows: 24, register: 0.1 })
    tint(ink, flank, colors.back, { w: 12 * s, p: 0.75, angle: 38, coverage: 0.9, gap: 8 * s, rows: 24, register: 0.1 })
    tint(ink, strip(T, 0.04, 0.96, -1, -0.55, 40), C.deep, { w: 9 * s, p: 0.45, angle: 20, coverage: 0.8, register: 0.1 })
    const under = strip(T, tHip - 0.07, tSh + 0.03, 0.62, 1, 20)
    tint(ink, under, C.clay, { w: 10 * s, p: 0.8, angle: -8, coverage: 0.95, register: 0.1 })
    tint(ink, strip(T, 0.08, tHip - 0.07, 0.55, 1, 16), C.clay, { w: 8 * s, p: 0.55, angle: -8, coverage: 0.8, register: 0.1 })
    const Rs = rng(name, 'stripes')
    for (let i = 0; i < 13; i++) {
      const t = lerp(0.05, 0.8, (i + 0.5) / 13) + (Rs() - 0.5) * 0.015
      const a = T.pointAt(t, -0.98)
      const m = T.pointAt(t + 0.006, -0.45)
      const b = T.pointAt(t + 0.014, -0.05 + 0.2 * Rs())
      ink.wax([[a[0], a[1]], [m[0], m[1]]], { color: colors.stripe, w: 10 * s, p: 0.75, hand: 0.5 })
      ink.wax([[m[0], m[1]], [b[0], b[1]]], { color: colors.stripe, w: 5.5 * s, p: 0.6, hand: 0.6 })
    }
    const top = T.top
    ink.wax(top.filter((p, i) => i % 2 === 0 && i > top.length * 0.15 && i < top.length * 0.78).map((p) => [p[0] + 1, p[1] + 5 * s]), { color: C.butter, w: 5 * s, p: 0.8, hand: 0.4 })
    pen(T.top, { p: lp })
    pen(T.bot, { p: lp * 0.95 })
    ink.hatch(strip(T, tHip + 0.02, tSh - 0.02, 0.7, 1, 12), { angle: 64, gap: 6, p: 0.36, w: 2.1, ink: 'blue', len: 22, coverage: 0.75 })
    for (let i = 0; i < 3; i++) {
      const t = tSh + 0.03 + i * 0.035
      const a = T.pointAt(t, 0.9)
      const b = T.pointAt(t + 0.006, 0.35)
      pen([[a[0], a[1]], [b[0], b[1]]], { p: lp * 0.5, w: lw * 0.85, hand: 0.5 })
    }
  })

  ink.bind(rig.rigid('throat'), () => {
    const th = dense(PP([[242, -60], [272, -58], [302, -52], [300, -36], [278, -24], [252, -26], [236, -42]]), true, 4)
    coat(ink, th, { color: C.peach, w: 6 * s, angle: 20, inset: 0 })
    tint(ink, th, C.sand, { w: 5 * s, p: 0.7, angle: -20, register: 0 })
    pen(dense(PP([[302, -52], [300, -36], [278, -24], [252, -26], [236, -42]]), false, 4), { p: lp * 0.85 })
    ink.hatch(dense(PP([[256, -36], [290, -40], [284, -28], [262, -28]]), true, 4), { angle: 60, gap: 4.5, p: 0.3, w: 2, ink: 'blue', len: 10, coverage: 0.7 })
    ink.pen(dense(PP([[262, -50], [276, -44], [288, -46]]), false, 3), { ink: 'light', w: 2, p: 0.5 })
  })
  ink.bind(rig.rigid('inside'), () => {
    const m = dense(PP([[244, -66], [300, -65], [356, -64], [346, -56], [300, -56], [262, -60]]), true, 4)
    coat(ink, m, { color: C.clay, w: 5 * s, angle: 20, inset: 0 })
    tint(ink, m, C.rose, { w: 4 * s, p: 0.8, register: 0 })
  })
  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(PP(JAW), true, 4)
    coat(ink, jaw, { color: colors.base, w: 6 * s, angle: 6 })
    tint(ink, jaw, C.sand, { w: 5 * s, p: 0.45, coverage: 0.8, register: 0.1 })
    coat(ink, dense(PP(LOWBILL), true, 3), { color: C.ivory, w: 4 * s, angle: 70, inset: 0 })
    tint(ink, dense(PP(LOWBILL), true, 3), C.sand, { w: 3.6 * s, p: 0.7, register: 0, angle: 20 })
    pen(dense(PP(JAW.slice(4, 13)), false, 4), { p: lp })
    pen(PP([[336, -65], [334, -60], [336, -56]]), { p: lp * 0.55, w: lw * 0.8, hand: 0.3 })
  })
  ink.bind(rig.rigid('head'), () => {
    const skull = dense(PP(SKULL), true, 4)
    coat(ink, skull, { color: colors.base, w: 9 * s, angle: 14 })
    tint(ink, dense(PP([[220, -94], [232, -104], [262, -114], [300, -102], [332, -95], [318, -88], [290, -90], [262, -94], [240, -86]]), true, 4), colors.back, { w: 7 * s, p: 0.9, angle: -18, register: 0.1 })
    tint(ink, dense(PP([[240, -82], [262, -80], [282, -74], [276, -66], [252, -66], [238, -72]]), true, 4), C.peach, { w: 6 * s, p: 0.75, angle: 10, register: 0.1 })
    coat(ink, dense(PP(CREST), true, 3), { color: C.sand, w: 4 * s, angle: 70, inset: 0 })
    tint(ink, dense(PP(CREST), true, 3), C.umber, { w: 3.4 * s, p: 0.7, angle: 40, register: 0 })
    const bill = dense(PP(BEAK), true, 3)
    coat(ink, bill, { color: C.ivory, w: 5 * s, angle: 60, inset: 0 })
    tint(ink, dense(PP([[336, -76], [366, -74], [366, -70], [358, -65], [340, -65]]), true, 3), C.sand, { w: 4 * s, p: 0.8, angle: 10, register: 0 })
    tint(ink, dense(PP([[338, -93], [356, -93], [362, -86], [344, -86]]), true, 3), C.butter, { w: 4 * s, p: 0.7, angle: -10, register: 0 })
    pen(skull, { closed: true, p: lp })
    pen(dense(PP([[333, -95], [331, -84], [335, -72], [340, -65]]), false, 3), { p: lp * 0.7, w: lw * 0.85, hand: 0.3 })
    pen(dense(PP(CREST.slice(0, 5)), false, 3), { p: lp, w: lw * 0.9 })
    pen(dense(PP([[244, -70], [262, -68], [296, -67], [336, -65], [358, -65]]), false, 4), { p: lp * 0.85, w: lw * 0.9, hand: 0.4 })
    const nos = ellipse(...P([322, -86]), 9 * s * HS, 3.4 * s * HS, 12, -0.12)
    coat(ink, nos, { color: C.bark, w: 3 * s, angle: 0, inset: 0 })
    ink.pen(nos, { closed: true, ink: 'blue', w: lw * 0.85, p: lp * 0.8 })
    pen(dense(PP([[236, -82], [242, -72], [256, -68], [272, -69]]), false, 3), { p: lp * 0.5, w: lw * 0.8, hand: 0.4 })
    ink.hatch(dense(PP([[244, -74], [262, -71], [270, -69], [252, -69]]), true, 3), { angle: 70, gap: 4.5, p: 0.28, w: 2, ink: 'light', len: 8, coverage: 0.7 })
  })
  ink.bind(rig.rigid('food'), () => {
    const m = P(MOUTH)
    const Rf = rng(name, 'food')
    for (const [ang, len, curl] of [[1.9, 70, 0.5], [2.4, 60, -0.3], [0.9, 66, -0.5], [1.4, 74, 0.2], [0.4, 50, 0.4], [2.9, 44, -0.4]]) {
      frond(ink, m[0], m[1], len * s, ang, { curl, R: Rf, colors: [C.leaf, C.deep], wide: 0.3, line: true, stem: C.pine })
    }
    for (const [dx, dy, c] of [[-10, 8, C.rose], [8, 10, C.clay], [0, 16, C.rose], [16, 4, C.marigold], [-4, 26, C.clay]]) {
      ink.dot(m[0] + dx * s, m[1] + dy * s, 4.2 * s, { tool: 'wax', color: c, p: 1.1 })
      ink.dot(m[0] + dx * s - 1.5, m[1] + dy * s - 1.5, 1, { ink: 'white' })
    }
  })

  const look = eye(ink, rig, { at: P(EYE), r: 6.8 * s * HS, skin: colors.back, iris: C.umber, pupilR: 0.6, lw: Math.min(lw, 2.4) })
  ink.bind(rig.rigid('head'), () => {
    pen(arc(...P(EYE), 10 * s * HS, Math.PI * 1.08, Math.PI * 1.85, 8, 8.6 * s * HS), { p: lp * 0.75, w: lw * 0.9 })
    pen(arc(...P([EYE[0] + 1, EYE[1] + 1]), 9 * s * HS, Math.PI * 0.2, Math.PI * 0.75, 5, 7.6 * s * HS), { p: lp * 0.45, w: lw * 0.8 })
  })

  drawLeg('hindN', false)
  ink.bind(rig.along(legs.hindN.joints.slice(0, 3), legs.hindN.names.slice(0, 2), 0.3), () => {
    const [h, k, a] = legs.hindN.joints
    const back = [[h[0] - 30 * s, h[1] + 10 * s], [k[0] - 6 * s, k[1] - 14 * s], [k[0] - 12 * s, k[1] + 2 * s], [h[0] - 36 * s, h[1] + 24 * s]]
    ink.hatch(back, { angle: 70, gap: 6, p: 0.36, w: 2.1, ink: 'blue', len: 20, coverage: 0.8 })
    ink.wax([[h[0] - 4 * s, h[1] - 30 * s], [h[0] + 18 * s, h[1] - 20 * s], [k[0] + 10 * s, k[1] - 16 * s]], { color: C.butter, w: 5 * s, p: 0.55, hand: 0.5 })
    ink.wax([[k[0] + 4 * s, k[1] + 4 * s], [a[0] + 8 * s, a[1] - 6 * s]], { color: C.peach, w: 5 * s, p: 0.5, hand: 0.5 })
  })
  drawLeg('foreN', false)

  const phase = rng(name)() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip, nose: [0, 0], eye: [0, 0], feet: {} }
  const neck = sp.back.slice(NECK)

  function pose(t, q = {}) {
    const tt = t + phase
    const g = q.graze ?? 0
    const nod = q.nod ?? 0
    const pitch = q.pitch ?? 0
    rig.place({ x: st.x + (q.dx ?? 0), y: st.y + (q.dy ?? 0), flip: st.flip })
    const breathe = Math.sin(tt * 1.6)
    rig.set('body', { tx: (q.shift ?? 0) * s, ty: ((q.crouch ?? 0) * 10 - (q.bob ?? 0)) * s, rot: pitch, sy: 1 + 0.012 * breathe, sx: 1 })
    wave(rig, sp.tail, tt, { amp: 0.025 + (q.wag ?? 0) * 0.08, speed: 1 + (q.wag ?? 0) * 5, lag: 0.6, grow: 1.18, bias: (q.tailUp ?? 0) - pitch * 0.8 })
    const ga = [0.18, 0.28, 0.32, 0.22]
    for (let i = 0; i < neck.length; i++) rig.set(neck[i], { rot: g * ga[i] - pitch * 0.25 + nod * 0.18 + 0.012 * Math.sin(tt * 0.7 - i * 0.6) })
    rig.set('head', { rot: g * 0.3 + (q.tilt ?? 0) + nod * 0.3 + 0.02 * Math.sin(tt * 0.9 + 1) })
    rig.set('jaw', { rot: (q.jaw ?? 0) * 0.2 + (q.chew ?? 0) * 0.03 * (1 + Math.sin(tt * 14)) })
    rig.set('inside', { sy: 0.02 + 0.98 * clamp((q.jaw ?? 0) * 1.1) })
    const sw = clamp(q.throat ?? 0)
    rig.set('throat', { sy: 0.04 + 0.96 * sw, sx: 0.7 + 0.3 * sw })
    const fs = q.food ?? 1
    rig.set('food', { sx: fs, sy: fs })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 4.4, phase), 0.22 * (q.calm ?? 1)))
    rig.set('pupil', { sx: q.wide ?? 1, sy: q.wide ?? 1 })
    rig.solve()
    if (q.look) {
      const h = rig.point('head', P(EYE))
      look.look((q.look[0] - h[0]) * (st.flip ? -1 : 1), q.look[1] - h[1])
    } else look.look(1, 0.3)
    const br = rig.get('body').rot
    for (const tag of TAGS) {
      const L = legs[tag]
      const lift = q.lift?.[tag] ?? 0
      const fwd = q.stride?.[tag] ?? 0
      const a = L.joints[3]
      const target = rig.point('root', [a[0] + fwd * s, a[1] - lift * s])
      const k = L.joints[2]
      rig.ik(L.names[0], L.names[1], rig.point('root', [k[0] + fwd * s, k[1] - lift * s]), tag.startsWith('fore') ? 1 : -1)
      const th = rig.get(L.names[0])
      const sh = rig.get(L.names[1])
      rig.set(L.names[2], { rot: -(th.rot + sh.rot) - br + lift * 0.004 })
      st.feet[tag] = target
    }
    rig.solve()
    const n = rig.point('head', P(TIP))
    st.nose[0] = n[0]
    st.nose[1] = n[1]
    const e = rig.point('head', P(EYE))
    st.eye[0] = e[0]
    st.eye[1] = e[1]
    const m = rig.point('jaw', P(MOUTH))
    st.mouth = m
  }

  return { ink, rig, layer, pose, state: st, look, P, s }
}
