import { C } from './palette.js'
import { rng, lerp, smooth, TAU } from '../engine/rng.js'
import { dense, spline, ellipse } from '../engine/geom.js'
import { tube, coat, tint, eye, blinkAt, spineRig, legRig, scaleSpec } from './beast.js'
import { SOOT, CHALK, ASHEN } from './night-land.js'

const SPINE = [
  [-46, -19, 2, 2],
  [-38, -24, 4.6, 5],
  [-28, -31, 8.5, 9.5],
  [-16, -38, 15, 16],
  [0, -41, 19, 18],
  [16, -40, 19, 18],
  [28, -37, 16, 16],
  [36, -34, 13, 14]
]
const HIP = 3
const FACE = [
  [44, -46],
  [52, -54],
  [64, -55],
  [74, -49],
  [80, -41],
  [84, -33],
  [85, -26],
  [81, -21],
  [70, -19],
  [58, -18],
  [48, -21],
  [42, -29]
]
const JAW = [
  [56, -20],
  [70, -19],
  [80, -20],
  [77, -14],
  [64, -12],
  [54, -15]
]
const FRILL = [
  [46, -28],
  [34, -34],
  [27, -46],
  [29, -60],
  [39, -69],
  [52, -69],
  [60, -61],
  [60, -52]
]
const HIND = [
  [-12, -32],
  [-7, -17],
  [-11, -6],
  [-7, 0]
]
const FORE = [
  [24, -30],
  [21, -15],
  [25, -6],
  [28, 0]
]

const bendOf = (J) => {
  const dx = J[2][0] - J[0][0]
  const dy = J[2][1] - J[0][1]
  return (J[1][0] - J[0][0]) * -dy + (J[1][1] - J[0][1]) * dx < 0 ? -1 : 1
}

export function nightCalf(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const J = scaleSpec(SPINE, s)
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.36
  ink.boilWax = 0.2
  const col = { base: C.stone, back: C.ash, mark: ASHEN, belly: CHALK, far: ASHEN, ...(o.colors ?? {}) }
  const lw = 1.7
  const RC = rng(name, 'chalk')
  const chalk = (pts, q = {}) => {
    const opt = { color: '#C9C2B5', body: 0.5, w: lw, hand: 0.6, ...q, p: (q.p ?? 0.6) * 0.8 }
    if (pts.length < 7) {
      ink.pen(pts, opt)
      return
    }
    let i = 0
    while (i < pts.length - 2) {
      const run = 3 + Math.floor(RC() * 6)
      const seg = pts.slice(i, Math.min(pts.length, i + run + 1))
      if (seg.length > 1) ink.pen(seg, opt)
      i += run + 1 + (RC() < 0.5 ? 1 : 0)
    }
  }
  const dark = (pts, q = {}) => ink.pen(pts, { ink: 'graphite', w: 2.2, p: 0.7, ...q })

  ink.scribble(ellipse(8 * s, -1 * s, 50 * s, 5.5 * s, 16), { color: C.black, w: 6, p: 0.85, angle: 2, register: 0.1 })
  ink.scribble(ellipse(4 * s, -1 * s, 36 * s, 3.5 * s, 12), { color: SOOT, w: 5, p: 0.9, angle: -3, register: 0.1 })
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const HB = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [HB[0], HB[1]] })
  rig.bone('jaw', { parent: 'head', at: P([56, -20]) })
  const shift = (pts, dx) => pts.map((p) => P([p[0] + dx, p[1] - 1]))
  const hindF = shift(HIND, 7)
  const foreF = shift(FORE, 7)
  const hindN = PP(HIND)
  const foreN = PP(FORE)
  const legs = {
    HF: { J: hindF, names: legRig(rig, 'HF', hindF, 'body') },
    FF: { J: foreF, names: legRig(rig, 'FF', foreF, sp.back[1]) },
    HN: { J: hindN, names: legRig(rig, 'HN', hindN, 'body') },
    FN: { J: foreN, names: legRig(rig, 'FN', foreN, sp.back[1]) }
  }
  const hr = [10 * s, 7.6 * s, 6 * s, 6.4 * s]
  const fr = [8.6 * s, 6.8 * s, 5.6 * s, 6 * s]
  const leg = (tag, radii, base, tone, shade) => {
    const L = legs[tag]
    const T = tube(L.J.map((p, i) => [p[0], p[1], radii[i], radii[i]]), { step: 3, capStart: true, capEnd: true, capK: 0.5 })
    ink.bind(rig.along(L.J, L.names, 0.3), () => {
      coat(ink, T.poly, { color: base, w: Math.max(4, radii[0] * 0.8), angle: 74 })
      tint(ink, T.back, tone, { w: 4, p: 0.7, angle: 64, coverage: 0.9, register: 0.1 })
      if (shade) ink.hatch(T.belly, { angle: 60, gap: 3.6, p: 0.5, w: 2, ink: 'graphite', len: 12 })
      chalk(T.top.slice(Math.floor(T.top.length * 0.35)), { p: shade ? 0.5 : 0.26 })
      const f = L.J[3]
      for (let i = -1; i <= 1; i++) ink.wax([[f[0] + i * 3.2 * s + 1, f[1] - 1], [f[0] + i * 3.2 * s + 2.5, f[1] + 0.5]], { color: CHALK, w: 2.6, p: 1, hand: 0 })
    })
    return T
  }

  leg('HF', hr.map((v) => v * 0.92), col.far, SOOT, false)
  leg('FF', fr.map((v) => v * 0.92), col.far, SOOT, false)

  const T = tube(J, { step: 3, capStart: false })
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: col.base, w: 9, angle: 16 })
    const low = [...T.mid.map((p, i) => [lerp(p[0], T.bot[i][0], 0.25), lerp(p[1], T.bot[i][1], 0.25)]), ...T.bot.slice().reverse()]
    tint(ink, low, col.belly, { w: 6, p: 0.9, angle: 8, coverage: 1, register: 0.1 })
    const high = [...T.top, ...T.mid.map((p, i) => [lerp(p[0], T.top[i][0], 0.2), lerp(p[1], T.top[i][1], 0.2)]).reverse()]
    tint(ink, high, col.back, { w: 6, p: 1.05, angle: -22, register: 0.1 })
    const R2 = rng(name, 'marks')
    for (let i = 0; i < 6; i++) {
      const a = T.pointAt(0.36 + 0.5 * (i / 5), -0.82)
      const b = T.pointAt(0.36 + 0.5 * (i / 5) + 0.01, -0.5 - 0.12 * R2())
      ink.wax([[a[0], a[1]], [b[0], b[1]]], { color: col.mark, w: 4 + R2() * 2, p: 0.8, hand: 0.3 })
    }
    ink.wax(T.top.slice(4, -3).filter((p, i) => i % 2 === 0).map((p) => [p[0] + 0.5, p[1] + 2.4]), { color: C.stone, w: 2.6, p: 0.7, hand: 0.4 })
    chalk(T.top, { p: 0.7 })
    chalk(T.bot.slice(6), { p: 0.35 })
    ink.hatch(T.cut(0.45, 0.88).belly, { angle: 58, gap: 3.6, p: 0.5, w: 2, ink: 'graphite', len: 12, coverage: 0.85 })
    for (let i = 0; i < 6; i++) {
      const a = T.pointAt(0.45 + R2() * 0.45, -0.95)
      ink.dot(a[0], a[1] - 1, 1 + R2() * 0.8, { tool: 'wax', color: R2() < 0.5 ? CHALK : C.ivory, p: 1.1 })
    }
  })

  leg('HN', hr, col.base, col.back, true)
  leg('FN', fr, col.base, col.back, true)

  ink.bind(rig.rigid('head'), () => {
    const frill = dense(PP(FRILL), true, 3)
    coat(ink, frill, { color: col.base, w: 5, angle: 30 })
    tint(ink, dense(PP([[34, -34], [27, -46], [29, -60], [39, -69], [52, -69], [50, -56], [42, -46], [44, -34]]), true, 3), col.back, { w: 4, p: 0.95, angle: -40, register: 0.1 })
    ink.wax(spline(PP([[58, -50], [52, -40], [46, -30]]), false, 2), { color: col.mark, w: 3.4, p: 0.95, hand: 0.3 })
    const rimPts = spline(PP(FRILL.slice(1, 7)), false, 2)
    const n = 6
    const c = P([46, -46])
    for (let i = 0; i < n; i++) {
      const a = rimPts[Math.round(((i + 0.08) / n) * (rimPts.length - 1))]
      const b = rimPts[Math.round(((i + 0.92) / n) * (rimPts.length - 1))]
      const mx = (a[0] + b[0]) / 2
      const my = (a[1] + b[1]) / 2
      const d = Math.hypot(mx - c[0], my - c[1]) || 1
      const bump = spline([a, [mx + ((mx - c[0]) / d) * 3.4 * s, my + ((my - c[1]) / d) * 3.4 * s], b], false, 2)
      ink.wax(bump, { color: C.stone, w: 3.2, p: 1, hand: 0.2 })
      chalk(bump, { p: 0.55, w: 1.5 })
    }
    const spot = dense(PP([[37, -58], [42, -62], [47, -59], [46, -53], [40, -52]]), true, 2)
    coat(ink, spot, { color: C.ivory, w: 3, angle: 20, inset: 0 })
    ink.wax(PP([[40, -58], [43, -60]]), { color: '#FFFDF5', w: 2.4, p: 1, hand: 0 })
    dark(spline(PP([[60, -53], [54, -42], [47, -30]]), false, 3), { p: 0.6, w: 2 })
  })

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(PP(JAW), true, 3)
    coat(ink, jaw, { color: col.base, w: 4, angle: 4 })
    tint(ink, jaw, col.belly, { w: 3, p: 0.8, angle: 20 })
    ink.wax(PP([[72, -19], [79, -19], [76, -15]]), { color: CHALK, w: 3, p: 1, hand: 0.2 })
    chalk(spline(PP([[80, -19], [76, -15], [64, -13], [55, -14]]), false, 3), { p: 0.28, w: 1.8 })
  })

  ink.bind(rig.rigid('head'), () => {
    const face = dense(PP(FACE), true, 3)
    coat(ink, face, { color: col.base, w: 5, angle: 12 })
    tint(ink, dense(PP([[46, -47], [53, -54], [64, -55], [74, -49], [79, -42], [70, -44], [58, -47], [48, -42]]), true, 3), col.back, { w: 4, p: 1, angle: -16, register: 0.1 })
    tint(ink, dense(PP([[46, -24], [60, -19], [74, -20], [82, -24], [76, -30], [60, -30], [48, -31]]), true, 3), col.belly, { w: 3.4, p: 0.9, angle: 6, register: 0.1 })
    const beak = dense(PP([[78, -41], [83, -35], [86, -27], [84, -21], [79, -22], [77, -31]]), true, 2)
    coat(ink, beak, { color: CHALK, w: 3, angle: 60, inset: 0 })
    const nub = PP([[70, -50], [73, -57], [77, -48]])
    coat(ink, nub, { color: CHALK, w: 2.6, inset: 0 })
    chalk(nub, { p: 0.5, w: 1.5 })
    const brow = PP([[57, -53], [59, -60], [63, -54]])
    coat(ink, brow, { color: CHALK, w: 2.6, inset: 0 })
    chalk(brow, { p: 0.5, w: 1.5 })
    chalk(spline(PP([[52, -54], [64, -55], [74, -49], [80, -41], [84, -33], [85, -26], [81, -21]]), false, 3), { p: 0.78 })
    chalk(spline(PP([[81, -21], [70, -19], [58, -18]]), false, 3), { p: 0.35, w: 1.5 })
    dark(PP([[78, -34], [80.5, -35]]), { p: 0.8, w: 2.2 })
    const spike = PP([[48, -23], [44, -16], [51, -19]])
    coat(ink, spike, { color: CHALK, w: 2.4, inset: 0 })
    for (const f of [[57.5, -31.5], [62.5, -30], [67.5, -31.5]]) ink.dot(...P(f), 0.6 * s + 0.3, { ink: 'night', p: 0.9, boil: 0.1, w: 2 })
  })
  const look = eye(ink, rig, { at: P([63, -41]), r: 4.8 * s, skin: col.base, white: CHALK, iris: C.ash, dark: C.black, ink: 'graphite', lw: 2, pupilR: 0.64, travel: 0.3 })

  const R = rng(name)
  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip }
  const bends = {}
  for (const tag of Object.keys(legs)) bends[tag] = bendOf(legs[tag].J)

  function pose(t, q = {}) {
    const tt = t + phase
    const breathe = Math.sin(tt * (q.lie ? 1.2 : 1.8))
    const lie = q.lie ?? 0
    const curl = q.curl ?? 0
    const walk = q.walk ?? 0
    const ph = q.stride ?? 0
    const bob = walk * Math.abs(Math.sin(ph * TAU)) * 1.6
    const sq = q.squash ?? 1
    const turn = q.turn ?? 0
    const sx = Math.max(0.12, Math.abs(Math.cos(turn * Math.PI)))
    const flip = (turn > 0.5) !== st.flip
    rig.place({ x: q.x ?? st.x, y: q.y ?? st.y, flip, sx })
    const drop = lie * 18 * s + (q.crouch ?? 0) * 3 * s
    rig.set('body', { ty: drop - bob, rot: (q.lean ?? 0) + curl * 0.04, sy: sq * (1 + curl * 0.08), sx: (1 / Math.sqrt(sq)) * (1 - curl * 0.03) })
    rig.set('back0', { sy: 1 + (0.03 + lie * 0.015) * breathe })
    for (let i = 0; i < sp.tail.length; i++) {
      const sway = (0.05 + walk * 0.04) * Math.sin(tt * 2 - i * 0.8) * (1 - curl)
      rig.set(sp.tail[i], { rot: sway - smooth(0.05, 0.7, curl) * (q.tailCurl ?? 0.75) * (1 + 0.3 * i) + lie * 0.1 })
    }
    const h = smooth(0.12, 0.8, curl)
    const nod = (q.nod ?? 0) * (1 - h)
    const ct = Math.cos(Math.PI * h)
    const hsx = (ct < 0 ? -1 : 1) * Math.max(0.16, Math.abs(ct))
    rig.set(sp.back[0], { rot: 0.015 * breathe - h * 0.06 })
    rig.set(sp.back[1], { rot: nod * 0.25 - lie * 0.06 - h * (q.curlNeck ?? 0.06) })
    rig.set(sp.back[2], { rot: nod * 0.35 - lie * 0.1 - h * (q.curlNeck2 ?? 0.08) + 0.02 * Math.sin(tt * 0.9) * (1 - h) })
    rig.set('head', { rot: nod * 0.5 + (q.tilt ?? 0) * (1 - h) + walk * 0.03 * Math.sin(ph * TAU * 2) + lie * 0.08 * (1 - h) + h * (q.curlRot ?? 0.24), sx: hsx, tx: h * (q.curlTx ?? -4) * s, ty: h * (q.curlTy ?? -1) * s })
    rig.set('jaw', { rot: (q.jaw ?? 0) * 0.45 })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 4.1, phase), smooth(0.45, 0.8, curl)))
    look.look(q.lookX ?? 40, q.lookY ?? 0)
    rig.solve()
    for (const tag of Object.keys(legs)) {
      const L = legs[tag]
      const hind = tag[0] === 'H'
      const off = { HN: 0, FN: 0.5, HF: 0.5, FF: 0 }[tag] + (hind ? 0 : 0.25)
      const u = (((ph + off) % 1) + 1) % 1
      const swing = u < 0.4
      const k = swing ? u / 0.4 : (u - 0.4) / 0.6
      const reach = 6 * s * walk
      const fx = swing ? lerp(-reach, reach, 0.5 - 0.5 * Math.cos(Math.PI * k)) : lerp(reach, -reach, k)
      const lift = swing ? Math.sin(Math.PI * k) * 4 * s * walk : 0
      const base = L.J[2]
      const fold = lie
      const tx = base[0] + fx + fold * (hind ? 9 : -6) * s
      const ty = base[1] - lift - fold * 4 * s
      const target = rig.point('root', [tx, ty])
      rig.ik(L.names[0], L.names[1], target, bends[tag])
      const shin = rig.get(L.names[1])
      const thigh = rig.get(L.names[0])
      const body = rig.get('body')
      rig.set(L.names[2], { rot: -(shin.rot + thigh.rot) - (hind ? body.rot : 0) + fold * (hind ? 0.9 : -0.7) })
    }
  }

  const nose = () => rig.point('head', P([86, -26]))
  const point = (p) => rig.point('body', P(p))
  return { ink, rig, layer, pose, state: st, nose, point, P, s }
}
