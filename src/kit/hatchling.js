import { C } from './palette.js'
import { rng, clamp, lerp, ease } from '../engine/rng.js'
import { dense, ellipse } from '../engine/geom.js'
import { tube, coat, tint, stripes, eye, blinkAt, limb, toes, spineRig, legRig, wave, scaleSpec } from './beast.js'

const SPINE = [
  [-66, -26, 1.2, 1.2],
  [-46, -31, 3.5, 4],
  [-27, -35, 7, 8],
  [-6, -38, 12, 14],
  [15, -41, 13, 15],
  [31, -46, 11, 12.5],
  [41, -58, 8, 8.5],
  [47, -70, 7.5, 7.5]
]
const HIP = 3
const SKULL = [
  [43, -75],
  [44, -90],
  [52, -100],
  [64, -103],
  [76, -98],
  [86, -90],
  [93, -82],
  [89, -76],
  [74, -73],
  [57, -69]
]
const JAW = [
  [52, -74],
  [74, -73],
  [88, -76],
  [85, -70],
  [70, -66],
  [56, -66]
]
const CAP = [
  [46, -93],
  [50, -104],
  [57, -100],
  [62, -109],
  [68, -101],
  [74, -106],
  [78, -96],
  [70, -93],
  [60, -96],
  [52, -92]
]
const LEG = [
  [-5, -31],
  [9, -17],
  [-1, -7],
  [10, -1]
]

export function hatchling(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const J = scaleSpec(SPINE, s)
  const colors = { base: C.butter, back: C.leaf, stripe: C.deep, belly: C.marigold, ...(o.colors ?? {}) }
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw, hold: o.hold })
  ink.boilPen = 0.5
  ink.boilWax = 0.3
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const HB = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [HB[0], HB[1]] })
  rig.bone('jaw', { parent: 'head', at: P([55, -72]) })
  rig.bone('cap', { parent: 'head', at: P([62, -98]) })
  const far = LEG.map((p) => P([p[0] + 8, p[1]]))
  const near = LEG.map(P)
  const legF = legRig(rig, 'F', far)
  const legN = legRig(rig, 'N', near)
  rig.bone('armF', { parent: 'back1', at: P([33, -41]) })
  rig.bone('armN', { parent: 'back1', at: P([29, -40]) })
  const lw = clamp(2.3 * Math.sqrt(s), 2, 3)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })

  if (!o.headOnly) {
    limb(ink, rig, legF, far, [7 * s, 4.5 * s, 2.6 * s, 2.2 * s], { base: colors.base, tone: C.moss, tp: 0.7, lw })
    toes(ink, rig, 'footF', far[3], 0.1, 8 * s, { lw })
    ink.bind(rig.rigid('armF'), () => pen([P([33, -41]), P([39, -33]), P([46, -31])], { w: lw }))
  }
  const T = tube(J, { step: 4 * Math.max(0.6, s), capStart: false })
  ink.bind(sp.bind, () => {
    const body = o.headOnly ? T.cut(0.8, 1) : T
    coat(ink, body.poly, { color: colors.base, w: 10 * s, angle: 18 })
    tint(ink, body.back, colors.back, { w: 8 * s, p: 0.75, angle: -24 })
    tint(ink, body.belly, colors.belly, { w: 8 * s, p: 0.6, angle: 12, coverage: 0.85 })
    if (!o.headOnly) stripes(ink, T, { color: colors.stripe, n: 9, from: 0.08, to: 0.86, w: 4.5 * s, p: 0.85 })
    pen(body.top, { p: 0.66 })
    pen(body.bot, { p: 0.6 })
    if (!o.headOnly) ink.hatch(T.cut(0.3, 0.7).belly, { angle: 62, gap: 4.5, p: 0.38, w: 2.1, ink: 'blue', len: 22, coverage: 0.8 })
  })
  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(JAW.map(P), true, 4)
    coat(ink, jaw, { color: colors.base, w: 5 * s, angle: 4 })
    tint(ink, jaw, C.rose, { w: 4 * s, p: 0.45, coverage: 0.7 })
    pen(dense(JAW.slice(2).map(P), false, 4), { p: 0.6 })
  })
  ink.bind(rig.rigid('head'), () => {
    const skull = dense(SKULL.map(P), true, 4)
    coat(ink, skull, { color: colors.base, w: 9 * s, angle: 14 })
    tint(ink, dense([P([44, -90]), P([52, -100]), P([64, -103]), P([76, -98]), P([84, -91]), P([70, -90]), P([52, -86])], true, 4), colors.back, { w: 6 * s, p: 0.72, angle: -20 })
    tint(ink, ellipse(...P([52, -78]), 5 * s, 3.6 * s, 10), C.rose, { w: 4 * s, p: 0.55 })
    pen(skull, { closed: true, p: 0.66 })
    pen([P([58, -70]), P([74, -73.5]), P([88, -76.5])], { p: 0.55 })
    ink.dot(...P([87, -84]), 1.2 * s + 0.6, { ink: 'deep' })
    for (const f of [[55, -76], [60, -74], [65, -75.6]]) ink.dot(...P(f), 0.9 * s + 0.5, { ink: 'blue' })
  })
  const look = eye(ink, rig, { at: P([64, -87]), r: 7.4 * s, skin: colors.back, iris: C.tangerine, pupilR: 0.6, lw })
  if (o.cap !== false) {
    ink.bind(rig.rigid('cap'), () => {
      const cap = CAP.map(P)
      coat(ink, cap, { color: C.ivory, w: 5 * s, angle: 30 })
      tint(ink, cap, C.sand, { w: 4 * s, p: 0.35, coverage: 0.6 })
      pen(cap, { closed: true, p: 0.6 })
      ink.dot(...P([58, -98]), 0.9 * s + 0.4, { ink: 'sepia' })
      ink.dot(...P([70, -99]), 0.8 * s + 0.4, { ink: 'sepia' })
    })
  }
  if (!o.headOnly) {
    limb(ink, rig, legN, near, [7.5 * s, 5 * s, 2.8 * s, 2.3 * s], { base: colors.base, tone: colors.back, tp: 0.7, lw, shade: true })
    toes(ink, rig, 'footN', near[3], 0.1, 9 * s, { lw })
    ink.bind(rig.rigid('armN'), () => {
      pen([P([29, -40]), P([35, -31]), P([43, -29])], { w: lw, p: 0.66 })
      pen([P([43, -29]), P([47, -27])], { w: lw * 0.9, p: 0.6 })
      pen([P([43, -29]), P([46, -31])], { w: lw * 0.9, p: 0.6 })
    })
  }

  const R = rng(name)
  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip }
  const feet = { F: [far[2][0], far[2][1]], N: [near[2][0], near[2][1]] }

  function pose(t, q = {}) {
    const tt = t + phase
    const breathe = Math.sin(tt * 2.1)
    const bob = q.bob ?? 0
    const lean = q.lean ?? 0
    rig.place({ x: st.x + (q.dx ?? 0), y: st.y + (q.dy ?? 0), flip: st.flip, rot: q.rot ?? 0 })
    rig.set('body', { ty: -bob * s + (q.crouch ?? 0) * 6 * s, rot: lean, sy: q.squash ?? 1, sx: 1 / Math.sqrt(q.squash ?? 1) })
    rig.set('back0', { sy: 1 + 0.025 * breathe })
    wave(rig, sp.tail, tt, { amp: 0.09 + (q.wag ?? 0) * 0.3, speed: 2.2 + (q.wag ?? 0) * 9, lag: 0.8, bias: q.tailUp ?? 0 })
    const nod = q.nod ?? 0
    rig.set('back2', { rot: -lean * 0.5 + nod * 0.4 + 0.03 * Math.sin(tt * 1.3) })
    rig.set('back3', { rot: nod * 0.4 })
    rig.set('head', { rot: (q.tilt ?? 0) + nod * 0.5 + 0.04 * Math.sin(tt * 0.9 + 1) })
    rig.set('jaw', { rot: (q.jaw ?? 0) * 0.5 })
    rig.set('cap', { ty: -(q.capUp ?? 0) * 26 * s, rot: (q.capSpin ?? 0) * 6.283 })
    rig.set('armN', { rot: 0.2 * Math.sin(tt * 3.1) + (q.arms ?? 0) })
    rig.set('armF', { rot: 0.2 * Math.sin(tt * 3.1 + 1.4) + (q.arms ?? 0) })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 3.7, phase)))
    if (q.look) {
      const h = rig.point('head', P([64, -87]))
      look.look((q.look[0] - h[0]) * (st.flip ? -1 : 1), q.look[1] - h[1])
    }
    if (!o.headOnly) {
      rig.solve()
      for (const tag of ['F', 'N']) {
        const lift = q.step?.[tag] ?? 0
        const fwd = q.stride?.[tag] ?? 0
        const base = feet[tag]
        const target = rig.point('root', [base[0] + fwd * s, base[1] - lift * s])
        rig.ik(`thigh${tag}`, `shin${tag}`, target, 1)
        const shin = rig.get(`shin${tag}`)
        const thigh = rig.get(`thigh${tag}`)
        rig.set(`foot${tag}`, { rot: -(shin.rot + thigh.rot) - lean + lift * 0.05 })
      }
    }
  }

  return { ink, rig, layer, pose, state: st, look, P, phase }
}

export function sneeze(u) {
  if (u < 0 || u > 1) return null
  if (u < 0.45) {
    const k = ease.sine(u / 0.45)
    return { nod: -0.5 * k, jaw: 0.5 * k, blink: k, crouch: 0.3 * k, squash: 1 + 0.06 * k }
  }
  if (u < 0.58) {
    const k = (u - 0.45) / 0.13
    return { nod: lerp(-0.5, 0.7, ease.out(k)), jaw: lerp(0.5, 1.2, k), blink: 1, crouch: lerp(0.3, 1, k), squash: lerp(1.06, 0.82, k), capUp: k * 0.5 }
  }
  const k = (u - 0.58) / 0.42
  const hop = Math.sin(Math.PI * Math.min(1, k * 1.5))
  return { nod: lerp(0.7, 0, ease.sine(k)), jaw: lerp(1.2, 0, ease.out(k)), blink: 1 - k, crouch: lerp(1, 0, ease.out(k)), squash: lerp(0.82, 1, ease.outBack(clamp(k * 1.4))), capUp: 0.5 + hop * 0.5 - k * 0.5 - (k > 0.67 ? 0 : 0), capSpin: clamp(k * 1.5) }
}
