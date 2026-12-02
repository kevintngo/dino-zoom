import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { dense, arc } from '../engine/geom.js'
import { tube, coat, tint, eye, blinkAt, spineRig } from './beast.js'

const SPINE = [
  [-150, 3, 4.5, 4.5],
  [-128, 1.5, 8, 8.5],
  [-102, -0.5, 14, 15.5],
  [-70, -2.5, 23, 25.5],
  [-34, -4, 32, 35],
  [4, -5, 38.5, 41.5],
  [44, -5.5, 40, 43],
  [82, -5, 36, 38],
  [114, -3, 28, 29],
  [136, -1, 20, 21]
]
const HIP = 4
const SKULL = [
  [108, -31],
  [122, -30.5],
  [136, -28.5],
  [148, -24.5],
  [157, -18],
  [164, -11],
  [172, -6.4],
  [184, -3.6],
  [196, -1.2],
  [206, 1.6],
  [213, 4.2],
  [207, 6.8],
  [194, 7.4],
  [180, 8],
  [166, 9],
  [152, 10.4],
  [136, 12],
  [120, 13.4],
  [108, 14]
]
const BROW = [
  [108, -31],
  [122, -30.5],
  [136, -28.5],
  [148, -24.5],
  [157, -18],
  [164, -11],
  [172, -6.4],
  [184, -3.6],
  [196, -1.2],
  [206, 1.6],
  [213, 4.2],
  [200, 2.6],
  [184, 0.4],
  [168, -2.4],
  [154, -8],
  [134, -12],
  [118, -13],
  [108, -13]
]
const JAW = [
  [114, 14],
  [130, 14],
  [146, 12.8],
  [162, 11.2],
  [178, 9.8],
  [194, 9.2],
  [206, 9.4],
  [200, 12],
  [186, 13.8],
  [170, 16],
  [154, 19.4],
  [138, 23.4],
  [122, 27.4],
  [110, 30],
  [104, 30]
]
const FLUKE = [
  [-142, -2],
  [-154, -14],
  [-168, -31],
  [-182, -48],
  [-195, -61],
  [-204, -68],
  [-209, -70],
  [-205, -60],
  [-197, -43],
  [-189, -25],
  [-183, -8],
  [-181, 4],
  [-184, 17],
  [-191, 36],
  [-200, 56],
  [-209, 73],
  [-214, 78],
  [-207, 76],
  [-195, 64],
  [-180, 47],
  [-165, 30],
  [-153, 15],
  [-142, 7]
]
const DORSAL = [
  [52, -42],
  [38, -50],
  [24, -59],
  [12, -67],
  [2, -73],
  [-7, -76],
  [-13, -75],
  [-11, -68],
  [-12, -59],
  [-17, -50],
  [-27, -41]
]
const FORE = [
  [80, 26],
  [104, 24],
  [111, 32],
  [110, 46],
  [103, 64],
  [91, 82],
  [78, 97],
  [68, 105],
  [62, 103],
  [63, 93],
  [67, 76],
  [70, 58],
  [72, 42],
  [72, 32]
]
const HIND = [
  [-38, 28],
  [-18, 27],
  [-14, 35],
  [-17, 46],
  [-24, 57],
  [-32, 64],
  [-38, 66],
  [-41, 61],
  [-40, 50],
  [-39, 38]
]

export function ichthyosaur(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const J = SPINE.map((j) => j.map((v) => v * s))
  const colors = { base: C.ivory, back: C.dusk, dark: C.navy, belly: C.mist, fin: C.dusk, iris: C.butter, ring: C.mist, light: C.ivory, ...(o.colors ?? {}) }
  const penInk = o.ink ?? 'blue'
  const detail = o.detail ?? 1
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.35
  ink.boilWax = 0.16
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const last = J[J.length - 1]
  const neck = sp.back[sp.back.length - 1]
  rig.bone('head', { parent: neck, at: [last[0] - 18 * s, last[1]] })
  rig.bone('jaw', { parent: 'head', at: P([118, 15]) })
  rig.bone('fluke', { parent: sp.tail[sp.tail.length - 1], at: P([-148, 3]) })
  rig.bone('foreF', { parent: 'back2', at: P([98, 26]) })
  rig.bone('hindF', { parent: 'back0', at: P([-22, 30]) })
  rig.bone('foreN', { parent: 'back2', at: P([90, 28]) })
  rig.bone('hindN', { parent: 'back0', at: P([-28, 30]) })
  const lw = clamp(2.5 * Math.sqrt(s), 2.1, 2.9)
  const lp = o.lp ?? 0.62
  const pen = (pts, q = {}) => ink.pen(pts, { ink: penInk, w: lw, p: lp, ...q })
  const cw = (v, lo, hi) => clamp(v * s, lo, hi)
  const R = rng(name)

  const paddle = (bone, shape, dx, dy, far) => {
    ink.bind(rig.rigid(bone), () => {
      const pts = shape.map((p) => [p[0] + dx, p[1] + dy])
      const poly = dense(PP(pts), true, Math.max(2.5, 4 * s))
      coat(ink, poly, { color: far ? colors.dark : colors.fin, w: cw(7, 3.4, 10), angle: 64 })
      if (far) {
        tint(ink, poly, colors.back, { w: cw(5, 3, 8), p: 0.4, angle: -40, coverage: 0.8, register: 0.1 })
        pen(dense(PP(pts.slice(1, Math.ceil(pts.length * 0.6))), false, 3), { p: lp * 0.55, w: lw * 0.9 })
        return
      }
      const n = pts.length
      const lead = pts.slice(1, Math.ceil(n * 0.55))
      tint(ink, dense(PP([...lead, ...lead.slice().reverse().map((q) => [q[0] - 7, q[1] - 2])]), true, 3), colors.dark, { w: cw(4, 2.8, 6), p: 0.55, angle: 50, register: 0.1 })
      ink.wax(PP(pts.slice(Math.ceil(n * 0.6), n - 1).map((q) => [q[0] + 3, q[1]])), { color: colors.light, w: cw(4, 2.6, 6), p: 0.75, hand: 0.4 })
      pen(poly, { closed: true })
      if (detail > 0) {
        const root = [lerp(pts[0][0], pts[n - 1][0], 0.5) + 4, lerp(pts[0][1], pts[n - 1][1], 0.5) + 6]
        const tip = pts[Math.floor(n * 0.55)]
        for (const q of [-0.22, 0.22]) {
          const a = [root[0] + q * 26, root[1]]
          const b = [lerp(root[0], tip[0], 0.82) + q * 8, lerp(root[1], tip[1], 0.82)]
          pen(PP([a, [lerp(a[0], b[0], 0.5) + 1.5, lerp(a[1], b[1], 0.5)], b]), { p: lp * 0.5, w: 1.9, hand: 0.4 })
        }
      }
    })
  }

  paddle('foreF', FORE, 17, -4, true)
  paddle('hindF', HIND, 14, -4, true)

  ink.bind(rig.rigid('fluke'), () => {
    const fl = dense(PP(FLUKE), true, Math.max(2.5, 4 * s))
    coat(ink, fl, { color: colors.fin, w: cw(8, 3.6, 11), angle: 76 })
    tint(ink, dense(PP(FLUKE.slice(1, 11)), true, 4), colors.dark, { w: cw(6, 3.2, 9), p: 0.62, angle: 58, register: 0.1 })
    tint(ink, dense(PP(FLUKE.slice(11, 21)), true, 4), colors.dark, { w: cw(6, 3.2, 9), p: 0.4, angle: -58, register: 0.1 })
    ink.wax(PP([[-154, -10], [-172, -30], [-190, -50]]), { color: colors.light, w: cw(3.4, 2.4, 5), p: 0.6, hand: 0.4 })
    pen(dense(PP(FLUKE.slice(0, 18)), false, 3))
    pen(dense(PP(FLUKE.slice(17)), false, 3), { p: lp * 0.8 })
    if (detail > 0) for (const [a, b] of [[[-164, -6], [-196, -50]], [[-166, 8], [-198, 58]]]) pen(PP([a, [(a[0] + b[0]) / 2 - 2, (a[1] + b[1]) / 2], b]), { p: lp * 0.45, w: 1.9, hand: 0.4 })
  })

  const T = tube(J, { step: 4 * Math.max(0.6, s), capStart: true, capEnd: true })
  ink.bind(sp.bind, () => {
    const fin = dense(PP(DORSAL), true, Math.max(2.5, 4 * s))
    coat(ink, fin, { color: colors.back, w: cw(7, 3.4, 11), angle: 70 })
    tint(ink, fin, colors.dark, { w: cw(5, 3, 9), p: 0.65, angle: 50, register: 0.1 })
    pen(dense(PP(DORSAL.slice(0, 8)), false, 3))
    pen(dense(PP(DORSAL.slice(7)), false, 3), { p: lp * 0.8 })
    coat(ink, T.poly, { color: colors.base, w: cw(13, 5, 20), angle: 12 })
    tint(ink, T.back, colors.back, { w: cw(11, 4.5, 17), p: 0.95, angle: -16, register: 0.12 })
    const top = T.top.map((p, i) => [lerp(p[0], T.mid[i][0], 0.28), lerp(p[1], T.mid[i][1], 0.28)])
    ink.wax(top.slice(3), { color: colors.dark, w: cw(10, 4, 15), p: 0.78, hand: 0.6 })
    tint(ink, T.cut(0.14, 0.95).belly, colors.belly, { w: cw(8, 3.6, 12), p: 0.42, angle: 6, coverage: 0.7 })
    const spots = o.spots ?? 9
    for (let i = 0; i < spots; i++) {
      const t = lerp(0.2, 0.92, (i + R() * 0.7) / spots)
      const a = T.pointAt(t, -0.6 - 0.25 * R())
      const r = cw(2.6 + 1.6 * R(), 1.6, 4.4)
      ink.wax([[a[0] - r, a[1] + r * 0.2], [a[0] + r, a[1] - r * 0.2]], { color: colors.dark, w: r * 1.6, p: 0.7, hand: 0.3 })
    }
    if (detail > 0) {
      for (let i = 0; i < 4; i++) {
        const t = lerp(0.36, 0.86, (i + R() * 0.5) / 4)
        const a = T.pointAt(t, -0.74)
        const b = T.pointAt(t + 0.03, -0.66)
        const c = T.pointAt(t + 0.06, -0.76)
        ink.wax([[a[0], a[1]], [b[0], b[1]], [c[0], c[1]]], { color: colors.light, w: cw(3, 2.2, 4.4), p: 0.62, hand: 0.5 })
      }
    }
    const cutX = 116 * s
    pen(T.top.filter((p) => p[0] < cutX), { p: lp * 1.05 })
    pen([...T.capStart.slice().reverse(), ...T.bot.filter((p) => p[0] < cutX + 4 * s)], { p: lp })
    const under = T.bot.map((p, i) => [lerp(p[0], T.mid[i][0], 0.16), lerp(p[1], T.mid[i][1], 0.16)])
    ink.wax(under.slice(Math.round(under.length * 0.2), Math.round(under.length * 0.9)), { color: colors.belly, w: cw(7, 3.4, 10), p: 0.8, hand: 0.6 })
  })

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(PP(JAW), true, Math.max(2.5, 3.5 * s))
    coat(ink, jaw, { color: colors.base, w: cw(5, 3, 8), angle: 4 })
    tint(ink, dense(PP(JAW.slice(9)), true, 3), colors.belly, { w: cw(4, 2.8, 6), p: 0.45, angle: 8, register: 0.1 })
    pen(dense(PP(JAW.slice(8)), false, 3), { p: lp * 0.9 })
  })
  ink.bind(rig.rigid('head'), () => {
    const skull = dense(PP(SKULL), true, Math.max(2.5, 3.5 * s))
    coat(ink, skull, { color: colors.base, w: cw(7, 3.4, 11), angle: 8 })
    tint(ink, dense(PP(BROW), true, 3), colors.back, { w: cw(6, 3, 9), p: 0.95, angle: 12, register: 0.08 })
    ink.wax(PP([[110, -27], [130, -26.5], [146, -22], [157, -14.5], [168, -6.6], [186, -1.6], [204, 2]]), { color: colors.dark, w: cw(5, 2.8, 8), p: 0.72, hand: 0.5 })
    tint(ink, dense(PP([[112, 4], [136, 5], [160, 6], [184, 6], [200, 6], [184, 7.6], [160, 9], [136, 11.4], [112, 13]]), true, 3), colors.light, { w: cw(4, 2.6, 6), p: 0.6, angle: 4, register: 0.05 })
    pen(dense(PP(SKULL.slice(0, 12)), false, 3), { p: lp * 1.05 })
    const mouth = PP([[208, 7.6], [194, 8.4], [178, 9.4], [162, 10.6], [146, 12], [134, 13], [126, 12.8], [120, 12]])
    pen(dense(mouth, false, 3), { p: lp * 0.95, w: lw * 0.95 })
    if (detail > 0) {
      for (let i = 0; i < 11; i++) {
        const x = 156 + i * 4.8
        const y = lerp(11.2, 8.2, clamp((x - 156) / 50))
        pen([P([x, y - 0.6]), P([x + 0.8, y + 2.6])], { p: lp * 0.6, w: 1.8, hand: 0 })
      }
      ink.dot(...P([170, -7]), 0.9 * s + 0.6, { ink: penInk, p: 0.7 })
      pen(PP([[165, -8], [170, -8.4], [175, -7.2]]), { p: lp * 0.6, w: 1.9, hand: 0.2 })
    }
  })
  const eyeAt = P([145, -8.5])
  const er = 13.8 * s
  ink.bind(rig.rigid('head'), () => {
    const ring = []
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * TAU
      ring.push([eyeAt[0] + Math.cos(a) * er * 1.24, eyeAt[1] + Math.sin(a) * er * 1.18])
    }
    ink.wax(ring, { color: colors.ring, w: cw(5.6, 3.2, 7.4), p: 1.05, hand: 0.3, closed: true })
    ink.wax(arc(eyeAt[0], eyeAt[1], er * 1.36, Math.PI * 0.95, Math.PI * 1.85, 10, er * 1.28), { color: colors.dark, w: cw(3, 2.2, 4.4), p: 0.6, hand: 0.4 })
  })
  const look = eye(ink, rig, { at: eyeAt, r: er, skin: colors.back, iris: colors.iris, pupilR: 0.58, lw: clamp(lw, 2.1, 2.7), travel: 0.24, ink: penInk })
  if (detail > 0) {
    ink.bind(rig.rigid('head'), () => {
      const n = s > 0.7 ? 16 : 11
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + 0.2
        const r0 = er * 1.12
        const r1 = er * 1.32
        ink.pen([[eyeAt[0] + Math.cos(a) * r0, eyeAt[1] + Math.sin(a) * r0 * 0.95], [eyeAt[0] + Math.cos(a) * r1, eyeAt[1] + Math.sin(a) * r1 * 0.95]], { ink: 'light', w: 1.8, p: 0.5, hand: 0 })
      }
      ink.pen(arc(eyeAt[0], eyeAt[1], er * 1.4, Math.PI * 0.98, Math.PI * 1.9, 10, er * 1.32), { ink: penInk, w: 2.1, p: lp * 0.75, hand: 0.4 })
    })
  }

  paddle('hindN', HIND, 0, 0, false)
  paddle('foreN', FORE, 0, 0, false)

  const phase = R() * TAU
  const st = { x: 0, y: 0, rot: 0, eye: [0, 0], head: [0, 0] }
  const tailN = sp.tail.length

  function swim(t, q = {}) {
    const beat = (q.beat ?? 1) * (o.beat ?? 2.4)
    const w = t * beat + phase
    const amp = q.amp ?? 1
    const bend = q.bend ?? 0
    st.x = q.x ?? st.x
    st.y = q.y ?? st.y
    st.rot = q.rot ?? 0
    rig.place({ x: st.x, y: st.y, rot: st.rot, flip: !!q.flip })
    rig.set('body', { rot: 0.012 * amp * Math.sin(w + 1.2), ty: 1.2 * s * amp * Math.sin(w + 0.4) })
    for (let i = 0; i < tailN; i++) {
      const k = (i + 1) / tailN
      rig.set(sp.tail[i], { rot: -bend * 0.07 + amp * 0.045 * k * k * Math.sin(w - i * 0.75), sx: 1 - 0.03 * amp * k * (0.5 + 0.5 * Math.cos(2 * (w - i * 0.75))) })
    }
    const yaw = Math.cos(w - tailN * 0.75)
    rig.set('fluke', { sx: 0.62 + 0.38 * Math.abs(yaw), rot: amp * 0.08 * Math.sin(w - tailN * 0.75 + 0.5), sy: 1 + 0.03 * yaw })
    for (let i = 0; i < sp.back.length; i++) rig.set(sp.back[i], { rot: bend * 0.07 - amp * 0.012 * Math.sin(w + 0.6 + i * 0.5) })
    rig.set('head', { rot: bend * 0.04 + amp * 0.014 * Math.sin(w + 2.2) + (q.nod ?? 0) })
    rig.set('jaw', { rot: (q.jaw ?? 0) * 0.14 })
    const scull = Math.sin(w * 0.5)
    rig.set('foreN', { rot: 0.1 + 0.18 * scull + bend * 0.2 + (q.fins ?? 0), sx: 1 - 0.08 * Math.cos(w * 0.5) })
    rig.set('foreF', { rot: -0.04 + 0.2 * Math.sin(w * 0.5 + 1.9) + bend * 0.2 + (q.fins ?? 0) })
    rig.set('hindN', { rot: 0.08 + 0.14 * Math.sin(w * 0.5 + 1.6) })
    rig.set('hindF', { rot: 0.04 + 0.14 * Math.sin(w * 0.5 + 2.2) })
    look.blink(Math.max(q.blink ?? 0, blinkAt(t + phase, 6.1, phase)))
    rig.solve()
    const e = rig.point('head', eyeAt)
    st.eye[0] = e[0]
    st.eye[1] = e[1]
    const hp = rig.point('head', P([206, 5]))
    st.head[0] = hp[0]
    st.head[1] = hp[1]
    if (q.look) {
      const c = Math.cos(-st.rot)
      const sn = Math.sin(-st.rot)
      const dx = q.look[0] - e[0]
      const dy = q.look[1] - e[1]
      look.look((dx * c - dy * sn) * (q.flip ? -1 : 1), dx * sn + dy * c)
    }
  }

  return { ink, rig, layer, swim, state: st, P, length: 420 * s }
}
