import { C } from './palette.js'
import { rng, clamp, lerp } from '../engine/rng.js'
import { dense, spline, arc, ellipse } from '../engine/geom.js'
import { tube, coat, tint, eye, blinkAt, spineRig, legRig, wave, scaleSpec } from './beast.js'
import { bendOf } from './duel-rex.js'

const SPINE = [
  [-126, -46, 1.5, 1.5],
  [-102, -60, 6, 7],
  [-76, -72, 13, 15],
  [-44, -81, 23, 28],
  [-8, -83, 27, 34],
  [26, -79, 25, 31],
  [48, -71, 18, 21]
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
  [84, -115],
  [104, -130],
  [128, -138],
  [110, -120],
  [95, -104],
  [86, -93]
]
const NOSE = [
  [106, -79],
  [111, -90],
  [117, -99],
  [121, -86],
  [121, -72]
]
const FRONT = [
  [30, -54],
  [24, -29],
  [31, -9],
  [38, -1]
]
const HIND = [
  [-42, -60],
  [-26, -33],
  [-38, -10],
  [-30, -1]
]

export function duelTrike(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const J = scaleSpec(SPINE, s)
  const colors = { base: C.sand, back: C.clay, stripe: C.umber, belly: C.peach, rim: C.butter, frill: C.tangerine, spot: C.marigold, far: C.umber, ...(o.colors ?? {}) }
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.42
  ink.boilWax = 0.24
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const HB = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [HB[0], HB[1]] })
  rig.bone('jaw', { parent: 'head', at: P([64, -46]) })
  const lw = clamp(2.6 * Math.sqrt(s), 2.3, 3.2)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.66, ...q })
  const R = rng(name)
  const L = {
    FF: FRONT.map((p) => P([p[0] + 12, p[1] - 2])),
    HF: HIND.map((p) => P([p[0] + 13, p[1] - 2])),
    FN: FRONT.map(P),
    HN: HIND.map(P)
  }
  const names = {
    FF: legRig(rig, 'FF', L.FF, 'back1'),
    HF: legRig(rig, 'HF', L.HF, 'body'),
    FN: legRig(rig, 'FN', L.FN, 'back1'),
    HN: legRig(rig, 'HN', L.HN, 'body')
  }
  const radii = { F: [15 * s, 12.5 * s, 11 * s, 10.5 * s], H: [21 * s, 15 * s, 12.5 * s, 12 * s] }

  const shadow = dense(ellipse(-4 * s, 0, 88 * s, 9 * s, 16), true, 8)
  ink.scribble(shadow, { color: C.bark, w: 7 * s, p: 1.0, angle: 2, register: 0.2, rows: 20 })
  ink.scribble(dense(ellipse(-6 * s, 1 * s, 60 * s, 6 * s, 14), true, 8), { color: C.bark, w: 8, p: 0.55, angle: -3, register: 0.2 })
  ink.hatch(shadow, { angle: 14, gap: 5, p: 0.38, w: 2.1, ink: 'blue', len: 22, coverage: 0.6 })
  if (o.before) o.before(ink, rig)

  const drawLeg = (tag, isFar) => {
    const joints = L[tag]
    const r = radii[tag[0]].map((v) => v * (isFar ? 0.92 : 1))
    const Jl = joints.map((p, i) => [p[0], p[1], r[i], r[i]])
    const Tl = tube(Jl, { step: Math.max(3, 4 * s), capStart: true, capEnd: true })
    ink.bind(rig.along(joints, names[tag], 0.3), () => {
      coat(ink, Tl.poly, { color: isFar ? colors.back : colors.base, w: Math.max(5, r[1] * 0.9), angle: 70 })
      if (isFar) tint(ink, Tl.poly, colors.far, { w: Math.max(4, r[1] * 0.7), p: 0.8, angle: 60 })
      else {
        tint(ink, Tl.cut(0, 0.6).poly, colors.back, { w: Math.max(4, r[0] * 0.55), p: 0.6, angle: 60, coverage: 0.9 })
        tint(ink, Tl.cut(0.1, 0.9).belly, colors.stripe, { w: Math.max(4, r[1] * 0.5), p: 0.5, angle: 70, coverage: 0.8 })
        ink.hatch(Tl.cut(0.1, 0.6).belly, { angle: 58, gap: 5, p: 0.36, w: 2.1, ink: 'blue', len: 20, coverage: 0.6 })
      }
      if (!isFar) pen(Tl.cut(0.08, 1).top, { p: 0.66 })
      pen(Tl.cut(0.12, 1).bot, { p: isFar ? 0.42 : 0.68 })
    })
    ink.bind(rig.rigid(names[tag][2]), () => {
      const at = joints[3]
      const foot = dense(PP([[at[0] / s - 9, at[1] / s - 7], [at[0] / s + 8, at[1] / s - 7], [at[0] / s + 11, at[1] / s + 1], [at[0] / s - 10, at[1] / s + 1]]), true, 3)
      coat(ink, foot, { color: isFar ? colors.far : colors.base, w: 5 * s, angle: 0 })
      for (let i = -1; i <= 1; i++) pen(arc(at[0] + i * 5.4 * s + 2.4 * s, at[1] + 0.5 * s, 2.8 * s, Math.PI, Math.PI * 2, 4, 3.6 * s), { w: lw * 0.85, p: isFar ? 0.45 : 0.66 })
    })
  }

  drawLeg('HF', true)
  drawLeg('FF', true)

  const T = tube(J, { step: 5 * Math.max(0.6, s), capStart: false })
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: 14 * s, angle: 14 })
    tint(ink, T.belly, colors.belly, { w: 11 * s, p: 0.7, angle: 8, coverage: 0.9 })
    tint(ink, T.back, colors.back, { w: 11 * s, p: 0.95, angle: -20 })
    const R2 = rng(name, 'spots')
    for (let i = 0; i < 14; i++) {
      const a = T.pointAt(0.1 + 0.8 * (i / 13), -0.78 + R2() * 0.5)
      ink.wax([[a[0] - 3 * s, a[1]], [a[0] + 3 * s, a[1] + 2 * s * (R2() - 0.5)]], { color: colors.stripe, w: (6 + R2() * 4) * s, p: 0.85, hand: 0.3 })
    }
    const rimPts = T.top.filter((p, i) => i % 3 === 0).map((p) => [p[0] + 1.5 * s, p[1] + 4 * s])
    ink.wax(rimPts.slice(2, -2), { color: colors.rim, w: 4.6 * s, p: 0.95, hand: 0.5 })
    pen(T.top, { p: 0.72 })
    pen(T.bot, { p: 0.64 })
    const under = T.cut(0.3, 0.9)
    tint(ink, [...under.bot, ...under.bot.map((q, i) => { const m = under.mid[i]; return [lerp(m[0], q[0], 0.5), lerp(m[1], q[1], 0.5)] }).reverse()], C.umber, { w: 7 * s, p: 0.6, angle: 6, coverage: 0.95 })
    ink.hatch(T.cut(0.38, 0.86).belly, { angle: 62, gap: 4.2, p: 0.46, w: 2.2, ink: 'blue', len: 16, coverage: 0.85 })
  })

  drawLeg('HN', false)
  ink.bind(rig.rigid('body'), () => pen(arc(...P([-38, -64]), 20 * s, 2.5, 5.4, 8, 23 * s), { p: 0.42, w: lw * 0.9 }))

  ink.bind(rig.rigid('head'), () => {
    const farHorn = dense(PP(HORN.map((p) => [p[0] + 9, p[1] - 2])), true, 4)
    coat(ink, farHorn, { color: C.sand, w: 5 * s, angle: 50 })
    pen(farHorn, { closed: true, p: 0.5, w: lw * 0.9 })
    const frill = dense(PP(FRILL), true, 5)
    coat(ink, frill, { color: colors.base, w: 9 * s, angle: 30 })
    const inner = FRILL.map((p) => [52 + (p[0] - 52) * 0.8, -96 + (p[1] + 96) * 0.8])
    coat(ink, dense(PP(inner), true, 5), { color: colors.frill, w: 8 * s, angle: -30 })
    tint(ink, dense(PP([[38, -120], [52, -132], [64, -118], [56, -100], [40, -102]]), true, 4), colors.spot, { w: 5 * s, p: 1.1, angle: 20, register: 0.2 })
    ink.wax(PP([[46, -112], [53, -117]]), { color: colors.stripe, w: 5 * s, p: 1, hand: 0.2 })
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
    ink.hatch(dense(PP([[30, -70], [44, -50], [62, -54], [70, -74], [50, -80]]), true, 4), { angle: 50, gap: 4.4, p: 0.4, w: 2.1, ink: 'blue', len: 14, coverage: 0.8 })
  })

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(PP([[62, -46], [92, -42], [112, -43], [125, -41], [119, -34], [100, -32], [76, -34]]), true, 4)
    coat(ink, jaw, { color: colors.base, w: 6 * s, angle: 4 })
    tint(ink, jaw, colors.belly, { w: 5 * s, p: 0.7, angle: 20 })
    ink.wax(PP([[80, -43], [104, -42], [118, -41]]), { color: C.rose, w: 4 * s, p: 0.9, hand: 0.3 })
    pen(spline(PP([[125, -41], [119, -34], [100, -32], [76, -34], [62, -42]]), false, 4), { p: 0.66 })
  })

  ink.bind(rig.rigid('head'), () => {
    const face = dense(PP(FACE), true, 4)
    coat(ink, face, { color: colors.base, w: 10 * s, angle: 10 })
    tint(ink, dense(PP([[58, -100], [80, -98], [100, -84], [116, -72], [126, -60], [116, -58], [98, -68], [78, -78], [56, -76]]), true, 4), colors.back, { w: 7 * s, p: 0.9, angle: -16 })
    tint(ink, dense(PP([[60, -50], [72, -41], [92, -39], [110, -42], [112, -52], [90, -52], [66, -60]]), true, 4), colors.belly, { w: 6 * s, p: 0.7, angle: 6 })
    const beak = dense(PP([[118, -70], [128, -60], [136, -46], [129, -38], [115, -42], [112, -56]]), true, 3)
    coat(ink, beak, { color: C.ivory, w: 6 * s, angle: 60 })
    tint(ink, dense(PP([[124, -52], [134, -46], [129, -39], [118, -42]]), true, 3), C.stone, { w: 4 * s, p: 0.5, angle: 30 })
    pen(PP([[118, -70], [113, -56], [115, -42]]), { p: 0.5, w: lw * 0.85 })
    pen(spline(PP([[58, -100], [80, -98], [100, -84], [116, -72], [128, -60], [136, -46], [129, -38], [112, -42], [94, -43], [70, -45]]), false, 4), { p: 0.72 })
    pen(spline(PP([[58, -50], [52, -66], [56, -84]]), false, 4), { p: 0.5, w: lw * 0.9 })
    const nose = dense(PP(NOSE), true, 3)
    coat(ink, nose, { color: C.ivory, w: 4 * s, angle: 70 })
    ink.wax(PP([[108, -82], [112, -91], [116, -97]]), { color: C.butter, w: 2.6 * s, p: 1, hand: 0.3 })
    pen(PP(NOSE), { p: 0.72 })
    const horn = dense(PP(HORN), true, 4)
    coat(ink, horn, { color: C.ivory, w: 5.4 * s, angle: 50 })
    ink.wax(PP([[75, -100], [88, -116], [106, -128]]), { color: C.butter, w: 3 * s, p: 1, hand: 0.3 })
    tint(ink, dense(PP([[86, -93], [95, -104], [110, -120], [100, -108], [90, -98]]), true, 3), C.stone, { w: 3 * s, p: 0.45, angle: 40 })
    pen(horn, { closed: true, p: 0.74 })
    for (let i = 0; i < 3; i++) pen(PP([[80 + i * 7, -101 - i * 7], [86 + i * 7, -97 - i * 7.5]]), { p: 0.45, w: lw * 0.8 })
    ink.dot(...P([126, -58]), 1.3 * s + 0.4, { ink: 'deep' })
    const spike = PP([[58, -52], [55, -41], [65, -46]])
    coat(ink, spike, { color: C.ivory, w: 3.4 * s, angle: 60 })
    pen(spike, { p: 0.6, w: lw * 0.85 })
  })
  const eyeAt = P([84, -84])
  const look = eye(ink, rig, { at: eyeAt, r: 4.6 * s, skin: colors.back, white: C.butter, iris: C.marigold, pupilR: 0.58, lw: 2.3, range: 300, travel: 0.3, squash: 0.84 })
  rig.bone('brow', { parent: 'head', at: P([84, -90]) })
  ink.bind(rig.rigid('brow'), () => {
    const brow = dense(PP([[74, -89], [84, -93], [95, -88], [93, -85], [84, -88], [75, -86]]), true, 3)
    coat(ink, brow, { color: colors.back, w: 3.4 * s, angle: 0 })
    pen(PP([[74, -88], [84, -92.5], [95, -87]]), { ink: 'deep', p: 0.8 })
  })

  drawLeg('FN', false)

  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip, nose: [0, 0], horn: [0, 0], beak: [0, 0], mouth: [0, 0], eye: [0, 0], feet: { FN: [0, 0], FF: [0, 0], HN: [0, 0], HF: [0, 0] } }
  const bendF = bendOf(L.FN)
  const bendH = bendOf(L.HN)

  function pose(t, q = {}) {
    const tt = t + phase
    const breath = q.breath ?? 0.3
    const heave = Math.sin(tt * (1.1 + breath * 2.2))
    const k = q.k ?? 1
    const x = q.x ?? st.x
    const y = q.y ?? st.y
    st.x = x
    st.y = y
    rig.place({ x, y, flip: st.flip, s: k })
    const lean = q.lean ?? 0
    rig.set('body', { rot: lean, ty: (q.drop ?? 0) * s + 0.8 * heave * s * (0.4 + breath) })
    rig.set('back0', { sy: 1 + (0.015 + 0.045 * breath) * heave })
    rig.set('back1', { rot: q.chest ?? 0 })
    wave(rig, sp.tail, tt, { amp: 0.05 + (q.wag ?? 0) * 0.08, speed: 1.2 + (q.wag ?? 0) * 3, lag: 0.8, grow: 1.3, bias: (q.tail ?? 0) - lean * 0.8 })
    const neck = q.neck ?? 0
    rig.set('back2', { rot: neck * 0.4 })
    rig.set('head', { rot: neck * 0.6 + (q.head ?? 0) + 0.02 * Math.sin(tt * 0.7 + 2) })
    rig.set('jaw', { rot: 0.02 + (q.jaw ?? 0) * 0.4 })
    rig.set('brow', { ty: (q.brow ?? 0) * 2 * s, rot: (q.brow ?? 0) * 0.14 })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 3.9, phase)))
    rig.solve()
    const e = rig.point('head', eyeAt)
    st.eye[0] = e[0]
    st.eye[1] = e[1]
    if (q.look) look.look((q.look[0] - e[0]) * (st.flip ? -1 : 1), q.look[1] - e[1])
    const nz = rig.point('head', P([117, -99]))
    st.nose[0] = nz[0]
    st.nose[1] = nz[1]
    const hz = rig.point('head', P([128, -138]))
    st.horn[0] = hz[0]
    st.horn[1] = hz[1]
    const bk = rig.point('head', P([136, -46]))
    st.beak[0] = bk[0]
    st.beak[1] = bk[1]
    const mo = rig.point('jaw', P([120, -40]))
    st.mouth[0] = mo[0]
    st.mouth[1] = mo[1]
    const fs = st.flip ? -1 : 1
    for (const tag of ['FF', 'HF', 'FN', 'HN']) {
      const J4 = L[tag]
      const tb = J4[3]
      const an = J4[2]
      let f = q.feet?.[tag] ?? [0, 0, 0]
      if (q.feetW?.[tag]) {
        const w = q.feetW[tag]
        const lx = (w[0] - x) / (k * fs)
        const ly = (w[1] - (w[2] ?? 0) - y) / k
        f = [(lx - tb[0]) / s, -(ly - tb[1]) / s, clamp((w[2] ?? 0) / 18) * 0.3]
      }
      const phi = f[2] ?? 0
      const ox = tb[0] - an[0]
      const oy = tb[1] - an[1]
      const c = Math.cos(phi)
      const sn2 = Math.sin(phi)
      const ankle = [tb[0] + f[0] * s - (ox * c - oy * sn2), tb[1] - f[1] * s - (ox * sn2 + oy * c)]
      const nm = names[tag]
      rig.ik(nm[0], nm[1], rig.point('root', ankle), tag[0] === 'F' ? bendF : bendH)
      const parentRot = tag[0] === 'F' ? rig.get('body').rot + (q.chest ?? 0) : rig.get('body').rot
      const th = rig.get(nm[0])
      const sh = rig.get(nm[1])
      rig.set(nm[2], { rot: phi - th.rot - sh.rot - parentRot })
      const w = rig.point('root', [tb[0] + f[0] * s, tb[1] - f[1] * s])
      st.feet[tag][0] = w[0]
      st.feet[tag][1] = w[1]
    }
  }

  const rest = (tag, x, y, k = 1, dx = 0) => [x + k * (st.flip ? -1 : 1) * (L[tag][3][0] + dx), y + k * L[tag][3][1]]
  return { ink, rig, layer, pose, rest, state: st, P, phase, s }
}
