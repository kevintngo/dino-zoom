import { C } from './palette.js'
import { rng, clamp, lerp, ease } from '../engine/rng.js'
import { dense, ellipse } from '../engine/geom.js'
import { tube, coat, tint, eye, blinkAt, limb, spineRig, legRig, wave, scaleSpec } from './beast.js'

const SPINE = [
  [-252, -86, 1.5, 1.5],
  [-205, -95, 5, 5],
  [-160, -105, 9.5, 9.5],
  [-115, -116, 15, 16],
  [-70, -124, 23, 27],
  [-22, -125, 25, 33],
  [28, -123, 26, 35],
  [68, -126, 23, 29],
  [98, -134, 19, 21],
  [120, -142, 17, 18]
]
const HIP = 4
const NECK = [120, -142]
const HS = 1.14
const SKULL = [
  [-12, -15],
  [1, -28],
  [17, -34],
  [32, -30],
  [48, -22],
  [64, -21],
  [78, -20],
  [88, -12],
  [91, -2],
  [87, 7],
  [76, 10],
  [60, 11],
  [40, 12],
  [20, 13],
  [2, 15],
  [-12, 7]
]
const JAW = [
  [-10, 6],
  [4, 11],
  [30, 11],
  [56, 10],
  [78, 8],
  [85, 13],
  [81, 21],
  [64, 28],
  [36, 32],
  [10, 31],
  [-7, 23]
]
const HIND = [
  [-64, -114],
  [-36, -64],
  [-62, -16],
  [-32, -3]
]
const FORE = [
  [60, -108],
  [43, -60],
  [58, -14],
  [82, -3]
]
const FAR = [16, -5]
const TAGS = ['hindF', 'foreF', 'hindN', 'foreN']

const RUN = { duty: 0.4, half: 46, lift: 36, off: { hindN: 0, hindF: 0.09, foreN: 0.5, foreF: 0.6 } }
const WALK = { duty: 0.7, half: 44, lift: 18, off: { hindN: 0, foreN: 0.25, hindF: 0.5, foreF: 0.75 } }

function step(ph, G) {
  const u = ((ph % 1) + 1) % 1
  if (u < G.duty) return { fx: G.half * (1 - (2 * u) / G.duty), lift: 0, toe: 0 }
  const v = (u - G.duty) / (1 - G.duty)
  return { fx: -G.half + 2 * G.half * ease.sine(v), lift: Math.sin(Math.PI * v) * G.lift, toe: 0.6 * Math.sin(2 * Math.PI * v) }
}

export function gallop(ph) {
  const feet = {}
  for (const tag of TAGS) feet[tag] = step(ph + RUN.off[tag], RUN)
  const a = 2 * Math.PI * (ph - 0.22)
  return { feet, pitch: -0.075 * Math.cos(a), drop: 3 + 6 * Math.cos(2 * a), arch: 0.06 * Math.sin(a), stride: (2 * RUN.half) / RUN.duty }
}

export function amble(ph) {
  const feet = {}
  for (const tag of TAGS) feet[tag] = step(ph + WALK.off[tag], WALK)
  const a = 2 * Math.PI * ph
  return { feet, pitch: 0.012 * Math.sin(a * 2), drop: 2 + 2.4 * Math.cos(a * 2), arch: 0.02 * Math.sin(a), stride: (2 * WALK.half) / WALK.duty }
}

export const STAND = { hindN: { fx: 0, lift: 0, toe: 0 }, hindF: { fx: 0, lift: 0, toe: 0 }, foreN: { fx: 0, lift: 0, toe: 0 }, foreF: { fx: 0, lift: 0, toe: 0 } }

export function postosuchus(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const J = scaleSpec(SPINE, s)
  const col = { base: C.sand, back: C.umber, dark: C.bark, light: C.ivory, ...(o.colors ?? {}) }
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.45
  ink.boilWax = 0.22
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const neckEnd = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [neckEnd[0], neckEnd[1]] })
  const H = (p) => [(NECK[0] + p[0] * HS) * s, (NECK[1] + p[1] * HS) * s]
  const hs = s * HS
  rig.bone('jaw', { parent: 'head', at: H([-4, 9]) })
  rig.bone('brow', { parent: 'head', at: H([14, -28]) })
  const lw = clamp(2.5 * Math.sqrt(s), 2.2, 3.1)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
  const R = rng(name)

  const legs = {}
  const mk = (tag, spec, radii, far, parent) => {
    const joints = spec.map((p) => P([p[0] + (far ? FAR[0] : 0), p[1] + (far ? FAR[1] : 0)]))
    legs[tag] = { joints, radii: radii.map((r) => r * s * (far ? 0.94 : 1)), names: legRig(rig, tag, joints, parent), far, fore: tag.startsWith('fore') }
  }
  mk('hindF', HIND, [20, 13, 8, 5.5], true, 'body')
  mk('foreF', FORE, [14, 9.5, 7, 5], true, sp.back[2])
  mk('hindN', HIND, [21, 13.5, 8.5, 6], false, 'body')
  mk('foreN', FORE, [15, 10, 7.5, 5.5], false, sp.back[2])

  ink.bind(rig.rigid('root'), () => {
    const sh = ellipse(26 * s, 3 * s, 132 * s, 8 * s, 24)
    ink.scribble(sh, { color: C.clay, w: 7 * s, p: 0.55, angle: 2, register: 0.2 })
    ink.scribble(sh, { color: C.umber, w: 5 * s, p: 0.3, angle: -3, register: 0.3, coverage: 0.7 })
    ink.hatch(sh, { angle: 16, gap: 6, p: 0.32, w: 2.1, ink: 'blue', len: 26, coverage: 0.8 })
  })

  const drawLeg = (tag) => {
    const L = legs[tag]
    const Tl = limb(ink, rig, L.names, L.joints, L.radii, {
      base: L.far ? col.back : col.base,
      tone: L.far ? col.dark : col.back,
      tp: L.far ? 0.8 : 0.8,
      cover: L.far ? 1 : 0.92,
      lw,
      lp: L.far ? 0.45 : 0.62,
      shade: false,
      gap: 5.5,
      step: 3.5,
      bw: Math.max(4, L.radii[0] * 0.8)
    })
    ink.bind(rig.along(L.joints, L.names, 0.3), () => {
      if (!L.far) {
        const Rb = rng(name, tag, 'band')
        for (let i = 0; i < 4; i++) {
          const t = 0.12 + i * 0.17 + (Rb() - 0.5) * 0.04
          const a = Tl.pointAt(t, -0.95)
          const b = Tl.pointAt(t + 0.02, 0.5 + 0.3 * Rb())
          ink.wax([[a[0], a[1]], [b[0], b[1]]], { color: col.dark, w: 5 * s * (0.8 + 0.4 * Rb()), p: 0.6, hand: 0.5, boil: 0.14 })
        }
        ink.hatch(Tl.cut(0.1, 0.8).belly, { angle: 66, gap: 6.5, p: 0.3, w: 2.1, ink: 'blue', len: 12, coverage: 0.7 })
      }
    })
    ink.bind(rig.rigid(L.names[2]), () => {
      const tip = L.joints[3]
      const r = L.radii[3]
      for (let i = 0; i < 3; i++) {
        const bx = tip[0] - r * 0.9 + i * r * 0.95
        const by = tip[1] + r * 0.2 - i * r * 0.2
        const claw = [[bx, by - r * 0.5], [bx + r * 1.5, by + r * 0.95], [bx - r * 0.2, by + r * 0.6]]
        ink.wax([[bx, by], [bx + r * 1.1, by + r * 0.7]], { color: L.far ? C.stone : col.light, w: Math.max(3.2, r * 0.8), p: 1.15, hand: 0 })
        pen(claw, { w: 2.1, p: L.far ? 0.45 : 0.62, hand: 0.2 })
      }
    })
  }
  drawLeg('hindF')
  drawLeg('foreF')

  const T = tube(J, { step: 4 * Math.max(0.6, s), capStart: false, capEnd: false })
  const flank = []
  const ridgeLine = []
  for (let i = 0; i <= 40; i++) {
    const t = i / 40
    const a = T.pointAt(t, 0.3)
    flank.push([a[0], a[1]])
    const b = T.pointAt(t, -0.5)
    ridgeLine.push([b[0], b[1]])
  }
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: col.base, w: 11 * s, angle: 14 })
    tint(ink, [...T.top, ...flank.slice().reverse()], col.back, { w: 10 * s, p: 0.95, angle: -20, rows: 20 })
    tint(ink, [...T.top, ...ridgeLine.slice().reverse()], col.dark, { w: 7 * s, p: 0.5, angle: 8, coverage: 0.8, rows: 20 })
    const n = 15
    for (let i = 0; i < n; i++) {
      const t = lerp(0.07, 0.95, (i + 0.5) / n) + (R() - 0.5) * 0.02
      const a = T.pointAt(t, -0.9)
      const m = T.pointAt(t + 0.008, -0.2)
      const b = T.pointAt(t + 0.014, 0.25 + 0.3 * R())
      ink.wax([[a[0], a[1]], [m[0], m[1]], [b[0], b[1]]], { color: col.dark, w: 8 * s * (0.75 + 0.5 * R()) * (0.5 + 0.5 * Math.min(1, t * 4)), p: 0.7, hand: 0.6, boil: 0.14 })
    }
    for (let i = 0; i < 9; i++) {
      const t = 0.3 + i * 0.058 + (R() - 0.5) * 0.02
      const a = T.pointAt(t, 0.55 + 0.2 * R())
      const b = T.pointAt(t + 0.03, 0.6 + 0.2 * R())
      ink.wax([[a[0], a[1]], [b[0], b[1]]], { color: col.light, w: 4.5 * s, p: 0.6, hand: 0.5 })
    }
    pen(T.top, { p: 0.64 })
    pen(T.bot, { p: 0.62 })
    ink.hatch(T.cut(0.34, 0.84).belly, { angle: 60, gap: 5.2, p: 0.36, w: 2.1, ink: 'blue', len: 26, coverage: 0.85 })
    for (const [x0, y0, x1, y1, x2, y2] of [[-96, -136, -92, -110, -70, -94], [44, -140, 38, -116, 54, -98]]) pen([P([x0, y0]), P([x1, y1]), P([x2, y2])], { p: 0.42, w: lw * 0.9 })
    for (let i = 0; i < 4; i++) {
      const t = 0.83 + i * 0.035
      const a = T.pointAt(t, 0.95)
      const b = T.pointAt(t + 0.012, 0.25)
      pen([[a[0], a[1]], [b[0], b[1]]], { p: 0.4, w: lw * 0.85, hand: 0.5 })
    }
    const m = 30
    for (let i = 0; i < m; i++) {
      const t = lerp(0.1, 0.96, i / (m - 1))
      const q = T.pointAt(t, -1)
      const a = q[2]
      const u = Math.sin(Math.PI * Math.pow(clamp((t - 0.05) / 0.92), 0.8))
      const h = (3.4 + 6 * u) * s
      const b = (3 + 3.4 * u) * s
      const tx = Math.cos(a)
      const ty = Math.sin(a)
      const nx = Math.sin(a)
      const ny = -Math.cos(a)
      const p0 = [q[0] - tx * b - nx * 1.5, q[1] - ty * b - ny * 1.5]
      const p1 = [q[0] + tx * b - nx * 1.5, q[1] + ty * b - ny * 1.5]
      const ap = [q[0] - tx * b * 0.3 + nx * h, q[1] - ty * b * 0.3 + ny * h]
      ink.wax([p0, ap, p1], { color: col.dark, w: Math.max(3.4, h * 0.75), p: 1.1, hand: 0.2, boil: 0.1 })
      ink.wax([[p0[0] + nx * h * 0.3, p0[1] + ny * h * 0.3], [ap[0] - nx * 1, ap[1] - ny * 1]], { color: col.base, w: 2.4, p: 0.8, hand: 0 })
      pen([p0, ap, p1], { w: 2.1, p: 0.5, hand: 0.25 })
    }
  })

  const hi = rig.index.head
  const ji = rig.index.jaw
  const mawTop = H([0, 3])[1]
  const mawBot = H([0, 24])[1]
  ink.bind(
    (x, y) => [hi, ji, clamp((y - mawTop) / (mawBot - mawTop))],
    () => {
      const band = [H([-2, 2]), H([30, 2]), H([70, 1]), H([72, 25]), H([30, 26]), H([-2, 24])]
      ink.scribble(band, { color: col.dark, w: 7 * hs, p: 1.15, gap: 3.4 * hs, angle: 88, register: 0, inset: 0.5, rows: 60, boil: 0.1 })
      ink.scribble(band, { color: C.clay, w: 5 * hs, p: 0.7, gap: 6 * hs, angle: 94, register: 0, inset: 0.5, rows: 60, boil: 0.1 })
    }
  )
  const tooth = (x, y, len, q = {}) => {
    const b = (q.b ?? 3) * hs
    const base = H([x, y])
    const tip = [base[0] + (q.lean ?? 0.6) * hs, base[1] + len * hs]
    ink.wax([[base[0], base[1] + Math.sign(len) * 1.2 * hs], [tip[0], tip[1] - Math.sign(len) * 2 * hs]], { color: col.light, w: Math.max(3.4, b * 1.6), p: 1.2, hand: 0, boil: 0.08 })
    pen([[base[0] - b, base[1]], tip, [base[0] + b, base[1]]], { w: 2, p: 0.62, hand: 0.15 })
  }
  ink.bind(rig.rigid('jaw'), () => {
    ink.wax([H([10, 13]), H([36, 9]), H([62, 10])], { color: C.rose, w: 7 * hs, p: 1.15, hand: 0.4 })
    for (const [x, len] of [[30, -7], [40, -8.5], [50, -7], [59, -8], [68, -7], [76, -6]]) tooth(x, 11, len, { lean: -0.6 })
    const jaw = dense(JAW.map(H), true, 4)
    coat(ink, jaw, { color: col.base, w: 6 * hs, angle: 6 })
    tint(ink, dense([[-10, 6], [4, 11], [26, 11], [22, 31], [10, 31], [-7, 23]].map(H), true, 4), col.back, { w: 5 * hs, p: 0.8, angle: 30 })
    tint(ink, dense([[26, 11], [78, 8], [85, 13], [81, 19], [30, 21]].map(H), true, 4), col.back, { w: 4 * hs, p: 0.45, angle: 4, coverage: 0.8 })
    pen(dense(JAW.slice(4).map(H), false, 4), { p: 0.62 })
    ink.hatch(dense([[10, 25], [36, 26], [64, 23], [64, 28], [36, 32], [10, 31]].map(H), true, 4), { angle: 60, gap: 4.6, p: 0.36, w: 2.1, ink: 'blue', len: 14 })
  })
  ink.bind(rig.rigid('head'), () => {
    const skull = dense(SKULL.map(H), true, 4)
    coat(ink, skull, { color: col.base, w: 9 * hs, angle: 12 })
    tint(ink, dense([[-12, -15], [1, -28], [17, -34], [32, -30], [48, -22], [64, -21], [78, -20], [88, -12], [89, -5], [66, -5], [40, -1], [16, 3], [-8, 1]].map(H), true, 4), col.back, { w: 7 * hs, p: 0.95, angle: -14 })
    tint(ink, dense([[1, -28], [17, -34], [32, -30], [46, -23], [40, -14], [20, -11], [4, -17]].map(H), true, 4), col.dark, { w: 6 * hs, p: 0.7, angle: 20 })
    ink.wax([H([50, -18]), H([66, -17]), H([80, -15])], { color: col.dark, w: 4.5 * hs, p: 0.55, hand: 0.5 })
    ink.wax([H([-4, 7]), H([30, 7]), H([70, 5])], { color: col.light, w: 4 * hs, p: 0.5, hand: 0.5 })
    pen(skull, { closed: true, p: 0.66 })
    pen([H([-10, 5]), H([8, 11]), H([40, 10.5]), H([76, 8.5])], { p: 0.5, w: lw * 0.9 })
    for (const [x, len] of [[25, 6], [34, 8], [43, 10], [52, 8.5], [61, 10.5], [70, 8], [78, 7], [84, 5.5]]) tooth(x, 10.6 - (x - 20) * 0.045, len)
    pen([H([76, -13]), H([80, -16]), H([84, -13]), H([81, -10])], { p: 0.7, w: 2.2, hand: 0.2 })
    ink.dot(...H([80, -12.6]), 1.3 * hs + 0.4, { ink: 'night' })
    for (const [x0, y0, x1, y1] of [[-6, -11], [54, -9], [66, -9]].map(([x, y]) => [x, y, x + 4, y + 9])) pen([H([x0, y0]), H([x1, y1])], { p: 0.36, w: 2, hand: 0.4 })
  })
  const eyeAt = H([26, -18])
  const look = eye(ink, rig, { at: eyeAt, r: 7.8 * hs, skin: col.dark, iris: C.marigold, pupilR: 0.5, lw: lw * 0.92, travel: 0.42, range: 160 })
  ink.bind(rig.rigid('brow'), () => {
    ink.wax([H([13, -27]), H([26, -31.5]), H([40, -26])], { color: col.dark, w: 6.5 * hs, p: 1.15, hand: 0.3 })
    pen([H([12, -26]), H([26, -30]), H([41, -24.5])], { p: 0.75, w: lw })
  })

  drawLeg('hindN')
  drawLeg('foreN')

  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip, snout: [0, 0], nose: [0, 0], back: [0, 0], eye: [0, 0], feet: {} }
  for (const tag of TAGS) st.feet[tag] = [0, 0]

  function pose(t, q = {}) {
    const tt = t + phase
    const pitch = q.pitch ?? 0
    rig.place({ x: st.x, y: st.y, flip: st.flip, sx: q.sx ?? 1 })
    rig.set('body', { rot: pitch, ty: (q.drop ?? 0) * s, tx: (q.shift ?? 0) * s })
    const arch = q.arch ?? 0
    rig.set('back0', { rot: arch, sy: 1 + 0.02 * Math.sin(tt * 2.3) + (q.heave ?? 0) })
    rig.set('back1', { rot: -arch * 0.6, sy: 1 + (q.heave ?? 0) * 0.6 })
    rig.set('back2', { rot: -arch * 0.6 })
    const neck = q.neck ?? 0
    rig.set('back3', { rot: neck * 0.5 - pitch * 0.4 })
    rig.set('back4', { rot: neck * 0.5 - pitch * 0.3 })
    rig.set('head', { rot: (q.head ?? 0) - pitch * 0.2 + 0.015 * Math.sin(tt * 1.1) })
    rig.set('jaw', { rot: Math.max(0, q.jaw ?? 0) })
    rig.set('brow', { rot: q.brow ?? 0, ty: -(q.browUp ?? 0) * 3 * s })
    wave(rig, sp.tail, tt, { amp: q.tailAmp ?? 0.05, speed: q.tailSpeed ?? 1.4, lag: 0.8, grow: 1.3, bias: (q.tailUp ?? 0) - arch })
    look.blink(Math.max(q.blink ?? 0, q.noBlink ? 0 : blinkAt(tt, 4.1, phase)))
    rig.solve()
    if (q.look) {
      const e = rig.point('head', eyeAt)
      look.look((q.look[0] - e[0]) * (st.flip ? -1 : 1), q.look[1] - e[1])
    } else look.look(q.gaze?.[0] ?? 0, q.gaze?.[1] ?? 0)
    const feet = q.feet ?? STAND
    for (const tag of TAGS) {
      const L = legs[tag]
      const f = feet[tag] ?? STAND[tag]
      const a = L.joints[2]
      const target = rig.point('root', [a[0] + f.fx * s, a[1] - f.lift * s])
      rig.ik(L.names[0], L.names[1], target, L.fore ? 1 : -1)
      const th = rig.get(L.names[0])
      const sh = rig.get(L.names[1])
      const par = L.fore ? rig.get(sp.back[0]).rot + rig.get(sp.back[1]).rot + rig.get(sp.back[2]).rot : 0
      rig.set(L.names[2], { rot: -(th.rot + sh.rot) - pitch - par + (f.toe ?? 0) })
      st.feet[tag][0] = target[0]
      st.feet[tag][1] = target[1]
    }
    rig.solve()
    const sn = rig.point('head', H([90, 2]))
    st.snout[0] = sn[0]
    st.snout[1] = sn[1]
    const no = rig.point('head', H([86, -16]))
    st.nose[0] = no[0]
    st.nose[1] = no[1]
    const bk = rig.point(sp.back[0], P([-40, -152]))
    st.back[0] = bk[0]
    st.back[1] = bk[1]
    const ey = rig.point('head', eyeAt)
    st.eye[0] = ey[0]
    st.eye[1] = ey[1]
  }

  return { ink, rig, layer, pose, state: st, P, s }
}
