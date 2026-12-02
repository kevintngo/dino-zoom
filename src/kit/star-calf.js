import { C } from './palette.js'
import { rng, TAU, lerp, clamp } from '../engine/rng.js'
import { dense, spline, ellipse, arc } from '../engine/geom.js'
import { tube, coat, tint, blinkAt } from './beast.js'

const BODY = [
  [-30, -5],
  [-38, -16],
  [-40, -28],
  [-34, -40],
  [-20, -49],
  [-2, -52],
  [14, -50],
  [24, -44],
  [29, -32],
  [26, -18],
  [16, -9],
  [0, -6],
  [-16, -4]
]

const FACE = [
  [21, -56],
  [24, -66],
  [29, -75],
  [35, -82],
  [41, -87],
  [46, -88],
  [49, -84],
  [48, -77],
  [45, -69],
  [39, -61],
  [31, -55]
]

const FRILL_C = [18, -62]

export function starCalf(ink, rig, o = {}) {
  const s = o.s ?? 1
  const tag = o.tag ?? 'calf'
  const X = o.x ?? 0
  const Y = o.y ?? 0
  const P = (p) => [X + p[0] * s, Y + p[1] * s]
  const PP = (pts) => pts.map(P)
  const hs = o.head ?? 1.32
  const H = (p) => P([18 + (p[0] - 18) * hs, -48 + (p[1] + 48) * hs])
  const HH = (pts) => pts.map(H)
  const R = rng('star-calf', tag)
  const skin = { base: C.clay, light: C.sand, warm: C.peach, shade: C.umber, deep: C.bark, frill: C.sand, frillMark: C.clay, spot: C.marigold, rim: C.tangerine, hot: C.scarlet, horn: C.ivory, hornTint: C.peach, hi: C.butter, scallop: C.marigold, eye: '#FFFDF5', ...(o.colors ?? {}) }
  const line = o.ink ?? 'night'
  const body = `${tag}`
  const head = `${tag}Head`
  const tail = `${tag}Tail`
  const lid = `${tag}Lid`
  const pupil = `${tag}Pupil`
  const EYE = [33, -70]
  rig.bone(body, { at: P([0, 0]) })
  rig.bone(head, { parent: body, at: P([18, -48]) })
  rig.bone(tail, { parent: body, at: P([-34, -12]) })
  rig.bone(pupil, { parent: head, at: H(EYE) })
  rig.bone(lid, { parent: head, at: H([EYE[0], EYE[1] - 4]) })
  const lw = clamp(2.4 * Math.sqrt(s), 2.2, 2.8)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: line, w: lw, p: 0.7, ...q })
  const path = (pts, step = 3) => spline(pts, false, step)
  const legTube = (J) => tube(J.map(([x, y, r]) => [...P([x, y]), r * s, r * s]), { step: 3, capStart: false, capEnd: true, capK: 0.5 })
  const leg = (J, dark) => {
    const T = legTube(J)
    ink.bind(rig.rigid(body), () => {
      coat(ink, T.poly, { color: dark ? skin.shade : skin.base, w: 5 * s, angle: 80 })
      tint(ink, T.poly, dark ? skin.deep : skin.shade, { w: 4 * s, p: dark ? 0.5 : 0.45, angle: 60, register: 0.1 })
      pen(T.top, { p: 0.55, w: lw * 0.9 })
      pen(T.bot, { p: 0.55, w: lw * 0.9 })
      const f = J[J.length - 1]
      for (let i = -1; i <= 1; i++) pen(arc(...P([f[0] + i * f[2] * 0.55, f[1] + 0.5]), f[2] * 0.28 * s, Math.PI, TAU, 4, 2.4 * s), { w: 2, p: 0.55 })
    })
    return T
  }

  leg([[6, -12, 7], [8, -5, 6.4], [8, -1, 6.6]], true)
  leg([[20, -14, 7], [23, -6, 6.4], [24, -1, 6.6]], true)

  ink.bind(rig.rigid(head), () => {
    const face = dense(HH(FACE), true, 2.5)
    coat(ink, face, { color: skin.base, w: 5 * s, angle: 50 })
    tint(ink, dense(HH([[24, -64], [29, -74], [35, -81], [41, -86], [45, -84], [38, -76], [31, -66], [27, -60]]), true, 2.5), skin.light, { w: 4 * s, p: 0.6, angle: -30, register: 0.15 })
    tint(ink, dense(HH([[30, -56], [38, -60], [44, -67], [47, -74], [43, -74], [37, -66], [31, -61]]), true, 2.5), skin.shade, { w: 3.6 * s, p: 0.65, angle: 40, register: 0.15 })
    const beak = dense(HH([[43, -84], [47, -90], [52, -90], [52, -84], [49, -79], [46, -79]]), true, 2)
    coat(ink, beak, { color: skin.horn, w: 3 * s, angle: 60 })
    tint(ink, beak, skin.hornTint, { w: 2.6 * s, p: 0.5, angle: -10, coverage: 0.7 })
    const nub = HH([[39, -84], [40, -90], [43, -86]])
    coat(ink, nub, { color: skin.horn, w: 2.4 * s, angle: 70 })
    const brow = HH([[28, -73], [28, -79], [32, -75]])
    coat(ink, brow, { color: skin.horn, w: 2.4 * s, angle: 70 })
    pen(path(HH([[22, -62], [26, -71], [32, -78], [38, -84], [44, -89], [49, -91], [53, -89], [52, -83], [48, -78]])), { p: 0.72 })
    pen(path(HH([[48, -78], [46, -71], [41, -63], [34, -57]])), { p: 0.6 })
    pen(path(HH([[48, -80], [45, -80]])), { p: 0.5, w: lw * 0.8 })
    pen(nub, { p: 0.6, w: lw * 0.85 })
    pen(brow, { p: 0.6, w: lw * 0.85 })
    ink.wax(path(HH([[24, -66], [29, -75], [35, -82], [42, -88]])).map((p) => [p[0] - 1.4 * s, p[1] - 0.6 * s]), { color: skin.rim, w: 2.4 * s, p: 1, hand: 0.3 })
    ink.wax(path(HH([[42, -89], [47, -91], [51, -91]])).map((p) => [p[0], p[1] - 0.6 * s]), { color: skin.hot, w: 2 * s, p: 0.9, hand: 0.3 })
    for (const f of [[33, -63.5], [36.2, -64.2], [39.2, -65.8]]) ink.dot(...H(f), 0.5 * s + 0.45, { ink: 'night', p: 0.95 })
    const e = H(EYE)
    coat(ink, ellipse(e[0], e[1], 3.8 * s * hs, 4.2 * s * hs, 12), { color: skin.eye, w: 2.6 * s, angle: 20 })
    ink.ellipse(e[0], e[1], 3.8 * s * hs, 4.2 * s * hs, { ink: line, p: 0.8, w: 2.2, n: 14 })
  })
  ink.bind(rig.rigid(pupil), () => {
    const e = H(EYE)
    coat(ink, ellipse(e[0], e[1], 2.5 * s * hs, 2.7 * s * hs, 10), { color: '#1C2450', w: 2.4 * s, angle: 30 })
    ink.dot(e[0] + 0.9 * s, e[1] - 1.2 * s, 0.6 * s + 0.4, { ink: 'white', p: 1, boil: 0.1 })
    ink.wax([[e[0] - 1.1 * s, e[1] + 0.9 * s], [e[0] - 0.4 * s, e[1] + 0.4 * s]], { color: C.scarlet, w: 1.8 * s, p: 1.2, hand: 0 })
  })
  ink.bind(rig.rigid(lid), () => {
    const e = H(EYE)
    const lidPts = [...arc(e[0], e[1], 5 * s * hs, Math.PI, TAU, 8, 5.4 * s * hs), [e[0] + 5 * s * hs, e[1] + 5.2 * s * hs], [e[0] - 5 * s * hs, e[1] + 5.2 * s * hs]]
    coat(ink, lidPts, { color: skin.base, w: 3 * s, angle: 0 })
    ink.pen([[e[0] - 5 * s * hs, e[1] + 5 * s * hs], [e[0], e[1] + 5.6 * s * hs], [e[0] + 5 * s * hs, e[1] + 5 * s * hs]], { ink: line, w: 2.2, p: 0.75 })
  })
  rig.set(lid, { sy: 0.02 })

  ink.bind(rig.rigid(head), () => {
    const rx = 20
    const ry = 25
    const rot = -0.42
    const E = (a, k = 1) => {
      const cx = Math.cos(a) * rx * k
      const cy = Math.sin(a) * ry * k
      return [FRILL_C[0] + cx * Math.cos(rot) - cy * Math.sin(rot), FRILL_C[1] + cx * Math.sin(rot) + cy * Math.cos(rot)]
    }
    const rimPts = []
    for (let i = 0; i <= 24; i++) rimPts.push(E(Math.PI * 0.55 + (i / 24) * Math.PI * 1.3))
    const frill = dense(HH([...rimPts, E(Math.PI * 1.85, 0.4), [26, -50], [14, -46], E(Math.PI * 0.55, 0.6)]), true, 2.5)
    coat(ink, frill, { color: skin.frill, w: 5 * s, angle: 30 })
    tint(ink, frill, skin.frillMark, { w: 4.4 * s * hs, p: 0.7, angle: -30, register: 0.15 })
    tint(ink, dense(HH([E(Math.PI * 0.6, 0.85), E(Math.PI * 0.9, 0.7), E(Math.PI * 1.2, 0.5), [20, -52], [12, -48]]), true, 2.5), skin.shade, { w: 3.6 * s, p: 0.7, angle: 10, register: 0.1 })
    const spot = dense(HH([E(Math.PI * 1.1, 0.72), E(Math.PI * 1.3, 0.8), E(Math.PI * 1.45, 0.62), E(Math.PI * 1.3, 0.38), E(Math.PI * 1.12, 0.45)]), true, 2)
    tint(ink, spot, skin.spot, { w: 3.6 * s, p: 1.15, angle: 20, register: 0.05 })
    ink.wax(HH([E(Math.PI * 1.25, 0.66), E(Math.PI * 1.34, 0.66)]), { color: skin.hi, w: 2.4 * s, p: 1, hand: 0.2 })
    const sc = 6
    for (let i = 0; i < sc; i++) {
      const a0 = Math.PI * 0.62 + (i / sc) * Math.PI * 1.18
      const a1 = Math.PI * 0.62 + ((i + 1) / sc) * Math.PI * 1.18
      const am = (a0 + a1) / 2
      const bump = path(HH([E(a0, 0.98), E(am, 1.2), E(a1, 0.98)]), 1.5)
      const inner = HH([E(a1, 0.84), E(a0, 0.84)])
      const lit = clamp((am - Math.PI * 1.0) / (Math.PI * 0.8))
      coat(ink, [...bump, ...inner], { color: skin.horn, w: 2.8 * s, angle: (am * 180) / Math.PI })
      tint(ink, [...bump, ...inner], lit > 0.5 ? skin.rim : skin.scallop, { w: 2.6 * s, p: 0.7 + 0.4 * lit, angle: (am * 180) / Math.PI + 50, register: 0.05 })
      pen(bump, { p: 0.62, w: lw * 0.85 })
    }
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * (0.8 + i * 0.26)
      pen(HH([E(a, 0.25), E(a, 0.7)]), { ink: 'sepia', w: 2, p: 0.45 })
    }
  })

  leg([[22, -12, 6.6], [26, -4, 6], [27, -1, 6.2]], false)

  ink.bind(rig.rigid(body), () => {
    const b = dense(PP(BODY), true, 3)
    coat(ink, b, { color: skin.base, w: 8 * s, angle: 14 })
    tint(ink, dense(PP([[-36, -34], [-24, -46], [-4, -51], [14, -49], [22, -42], [4, -40], [-18, -36]]), true, 3), skin.light, { w: 5 * s, p: 0.45, angle: -20, register: 0.15 })
    tint(ink, dense(PP([[-38, -22], [-30, -6], [16, -8], [26, -18], [10, -20], [-20, -18]]), true, 3), skin.shade, { w: 5 * s, p: 0.8, angle: 6, register: 0.15 })
    for (let i = 0; i < 8; i++) {
      const t = i / 7
      const x = lerp(-30, 16, t)
      const y0 = lerp(-44, -48, Math.sin(t * Math.PI)) + 2
      ink.wax(PP([[x, y0], [x - 1.5, y0 + 6], [x - 0.5, y0 + 11]]), { color: R() < 0.7 ? skin.shade : skin.deep, w: 3.2 * s, p: 0.8, hand: 0.4 })
    }
    ink.wax(path(PP([[-38, -26], [-34, -40], [-20, -49], [-2, -52], [14, -50], [22, -45]])).map((p) => [p[0] + 0.4 * s, p[1] + 1.5 * s]), { color: skin.rim, w: 2.8 * s, p: 1, hand: 0.5 })
    ink.wax(path(PP([[-6, -51.5], [6, -51.5], [16, -49]])).map((p) => [p[0], p[1] + 1 * s]), { color: skin.hot, w: 2 * s, p: 0.9, hand: 0.4 })
    pen(path(PP([[-30, -5], [-38, -16], [-40, -28], [-34, -40], [-20, -49], [-2, -52], [14, -50], [24, -44], [29, -32], [26, -20]])), { p: 0.72 })
    pen(path(PP([[24, -12], [16, -8], [4, -6]])), { p: 0.55 })
    ink.hatch(dense(PP([[-38, -22], [-30, -6], [10, -7], [22, -16], [4, -18], [-20, -16]]), true, 3), { angle: 60, gap: 3.4, p: 0.45, w: 2, ink: line, len: 10, coverage: 0.8 })
  })

  const haunch = legTube([[-22, -24, 13], [-25, -10, 9], [-24, -1, 7.6]])
  ink.bind(rig.rigid(body), () => {
    coat(ink, haunch.poly, { color: skin.base, w: 6 * s, angle: 70 })
    tint(ink, haunch.poly, skin.shade, { w: 5 * s, p: 0.55, angle: 50, register: 0.1 })
    ink.wax(haunch.top.slice(0, -2).map((p) => [p[0] + 1.6 * s, p[1]]), { color: skin.light, w: 2.6 * s, p: 0.6, hand: 0.4 })
    pen(haunch.top.slice(Math.floor(haunch.top.length * 0.3)), { p: 0.6 })
    pen(haunch.bot, { p: 0.62 })
    pen(path(PP([[-34, -30], [-30, -36], [-22, -38], [-12, -32]])), { p: 0.5, w: lw * 0.9 })
    for (let i = -1; i <= 1; i++) pen(arc(...P([-24 + i * 4.2, -0.5]), 2.1 * s, Math.PI, TAU, 4, 2.4 * s), { w: 2, p: 0.6 })
  })

  const T = tube([[...P([-34, -12]), 7.5 * s, 7.5 * s], [...P([-44, -6]), 6 * s, 6 * s], [...P([-54, -2]), 4.4 * s, 4.4 * s], [...P([-64, 0]), 2.8 * s, 2.8 * s], [...P([-72, 0]), 1.2 * s, 1.2 * s]], { step: 3, capStart: false })
  ink.bind(rig.along(PP([[-34, -12], [-72, 0]]), [tail, tail]), () => {
    coat(ink, T.poly, { color: skin.base, w: 4 * s, angle: 20 })
    tint(ink, T.bot, skin.shade, { w: 3.4 * s, p: 0.6, angle: 40 })
    ink.wax(T.top.filter((p, i) => i % 2 === 0).map((p) => [p[0], p[1] + 1.2 * s]), { color: skin.rim, w: 2 * s, p: 0.75, hand: 0.3 })
    pen(T.top, { p: 0.62, w: lw * 0.9 })
    pen(T.bot, { p: 0.55, w: lw * 0.9 })
  })

  const phase = R() * 10
  function pose(t, q = {}) {
    const tt = t + phase
    const br = Math.sin(tt * 1.6)
    rig.set(body, { sy: 1 + 0.012 * br, sx: 1 - 0.004 * br })
    rig.set(head, { rot: (q.turn ?? 0) + 0.02 * Math.sin(tt * 0.5) })
    rig.set(tail, { rot: 0.05 * Math.sin(tt * 0.9) + (q.flick ?? 0) * 0.25 })
    rig.set(pupil, { tx: (q.lookX ?? 0.8) * s * hs, ty: (q.lookY ?? -1) * s * hs })
    rig.set(lid, { sy: 0.02 + 0.98 * clamp(Math.max(q.blink ?? 0, blinkAt(tt, 5.1, phase))) })
  }
  return { pose, P, s, at: P([0, 0]), eye: () => rig.point(head, H(EYE)) }
}
