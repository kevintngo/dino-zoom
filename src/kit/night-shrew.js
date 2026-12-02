import { C } from './palette.js'
import { rng } from '../engine/rng.js'
import { dense, spline, ellipse, arc } from '../engine/geom.js'
import { coat, tint } from './beast.js'
import { SOOT, CHALK, ASHEN } from './night-land.js'

const BODY = [
  [-5, -33],
  [5, -32],
  [12, -25],
  [15, -13],
  [14, -3],
  [4, 1],
  [-9, 0],
  [-14, -9],
  [-13, -21],
  [-9, -29]
]
const HEAD = [
  [-3, -51],
  [5, -48],
  [8, -40],
  [5, -32],
  [-5, -29],
  [-13, -31],
  [-21, -34],
  [-27, -37],
  [-24, -40],
  [-16, -45],
  [-10, -50]
]

export function shrew(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.4
  ink.boilWax = 0.18
  const at = o.at ?? [0, 0]
  const line = (pts, q = {}) => ink.pen(pts, { ink: 'white', w: 2, p: 0.55, hand: 0.4, ...q })
  rig.bone('still', { parent: null })
  rig.bone('body', { at: P([0, -2]) })
  rig.bone('head', { parent: 'body', at: P([0, -31]) })
  rig.bone('ear', { parent: 'head', at: P([2, -49]) })
  rig.bone('whisk', { parent: 'head', at: P([-25, -37]) })
  rig.bone('arms', { parent: 'body', at: P([-8, -26]) })
  rig.bone('tail', { parent: 'body', at: P([12, -3]) })

  ink.bind(rig.rigid('tail'), () => {
    const tail = spline(PP([[12, -3], [22, -1], [31, -4], [36, -10], [34, -15]]), false, 2)
    ink.wax(tail, { color: C.stone, w: 2.6 * s, p: 1, hand: 0.3 })
  })
  ink.bind(rig.rigid('body'), () => {
    const b = dense(PP(BODY), true, 2)
    coat(ink, b, { color: C.ash, w: 4 * s, angle: 60 })
    tint(ink, dense(PP([[-9, -29], [-13, -21], [-14, -9], [-9, 0], [-3, -4], [-4, -18], [-4, -27]]), true, 2), CHALK, { w: 3 * s, p: 0.95, angle: 80, register: 0.1 })
    tint(ink, dense(PP([[5, -32], [12, -25], [15, -13], [14, -3], [8, -2], [8, -16], [6, -28]]), true, 2), ASHEN, { w: 3 * s, p: 0.9, angle: 70, register: 0.1 })
    ink.wax(spline(PP([[8, -30], [13, -22], [15, -12], [14, -4]]), false, 2), { color: C.peach, w: 2.6, p: 1, hand: 0.3 })
    ink.wax(spline(PP([[10, -27], [13, -18]]), false, 2), { color: C.butter, w: 1.6, p: 0.9, hand: 0.3 })
    line(spline(PP([[-9, -29], [-13, -21], [-14, -9], [-9, 0]]), false, 2), { p: 0.6 })
    for (const [x, y] of [[-6, 0], [-2, 1]]) ink.wax([P([x - 2, y]), P([x + 2, y + 0.5])], { color: CHALK, w: 2.2, p: 1, hand: 0 })
  })
  ink.bind(rig.rigid('ear'), () => {
    const e = ellipse(...P([2, -50]), 4.6 * s, 5.2 * s, 12, 0.3)
    coat(ink, e, { color: C.ash, w: 2.6, inset: 0 })
    ink.wax(ellipse(...P([2.6, -49.4]), 2.4 * s, 3 * s, 8, 0.3), { closed: true, color: C.clay, w: 2, p: 0.9, hand: 0.2 })
    line(arc(...P([2, -50]), 4.8 * s, Math.PI * 0.85, Math.PI * 2.15, 8, 5.4 * s), { p: 0.38 })
  })
  ink.bind(rig.rigid('head'), () => {
    const h = dense(PP(HEAD), true, 2)
    coat(ink, h, { color: C.ash, w: 3.6 * s, angle: 10 })
    tint(ink, dense(PP([[-5, -29], [-13, -31], [-21, -34], [-27, -37], [-18, -37], [-8, -35], [2, -33]]), true, 2), CHALK, { w: 2.6 * s, p: 0.95, angle: 0, register: 0.1 })
    tint(ink, dense(PP([[-3, -51], [5, -48], [8, -40], [3, -42], [-4, -47]]), true, 2), ASHEN, { w: 2.4 * s, p: 0.8, angle: 30, register: 0.1 })
    ink.wax(spline(PP([[5, -47], [8, -40], [5, -33]]), false, 2), { color: C.peach, w: 2.4, p: 0.95, hand: 0.3 })
    line(spline(PP([[-27, -37], [-24, -40], [-16, -45], [-10, -50], [-3, -51], [5, -48]]), false, 2), { p: 0.42 })
    line(spline(PP([[-27, -37], [-21, -34], [-13, -31]]), false, 2), { p: 0.35, w: 1.8 })
    ink.wax(ellipse(...P([-27, -37.5]), 1.8 * s, 1.5 * s, 8), { closed: true, color: C.rose, w: 2.4, p: 1.1, hand: 0.1 })
    const eye = ellipse(...P([-11, -41]), 4.6 * s, 4.4 * s, 14)
    coat(ink, eye, { color: C.black, w: 2.4, inset: 0 })
    ink.wax(eye, { closed: true, color: C.black, w: 2.4, p: 1.15, hand: 0.15 })
    ink.wax(arc(...P([-11, -41]), 4.4 * s, 0.1, 1.2, 5), { color: C.clay, w: 1.6, p: 0.8, hand: 0.1 })
    ink.dot(...P([-12.6, -42.8]), 1.3 * s, { ink: 'white', p: 1 })
    ink.dot(...P([-9.4, -39.2]), 0.6 * s, { ink: 'white', p: 0.85 })
    line(arc(...P([-11, -41]), 5.6 * s, Math.PI * 1.1, Math.PI * 1.7, 5), { p: 0.35, w: 1.6 })
  })
  ink.bind(rig.rigid('whisk'), () => {
    for (const [dx, dy] of [[-11, -5], [-12, 0], [-10, 5]]) line([P([-25, -37]), P([-25 + dx, -37 + dy])], { p: 0.3, w: 1.3, hand: 0.2 })
    for (const [dx, dy] of [[-9, -2.5], [-9, 3]]) line([P([-23, -36]), P([-23 + dx, -36 + dy])], { p: 0.2, w: 1.2, hand: 0.2 })
  })
  ink.bind(rig.rigid('arms'), () => {
    ink.wax(spline(PP([[-6, -27], [-12, -25], [-16, -27]]), false, 2), { color: C.ash, w: 3.4 * s, p: 1.1, hand: 0.2 })
    const seed = ellipse(...P([-19, -29]), 3.8 * s, 2.8 * s, 12, 0.6)
    coat(ink, seed, { color: C.sand, w: 2.4, inset: 0 })
    ink.wax([P([-20.5, -30.5]), P([-18.5, -29.5])], { color: C.butter, w: 1.8, p: 1, hand: 0 })
    ink.pen(seed, { closed: true, ink: 'sepia', w: 1.6, p: 0.75, hand: 0.2 })
    ink.wax(spline(PP([[-5, -22], [-11, -21], [-16, -24]]), false, 2), { color: CHALK, w: 3 * s, p: 1.1, hand: 0.2 })
    for (const [x, y] of [[-16, -27.5], [-16.5, -24.5]]) ink.wax([P([x, y]), P([x - 1.6, y - 0.4])], { color: C.rose, w: 1.6, p: 0.9, hand: 0 })
  })
  ink.bind(rig.rigid('still'), () => {
    const [x, y] = at
    const lump = dense([[x - 30 * s, y + 24 * s], [x - 26 * s, y - 1 * s], [x - 14 * s, y - 9 * s], [x + 2 * s, y - 11 * s], [x + 16 * s, y - 8 * s], [x + 28 * s, y - 1 * s], [x + 32 * s, y + 24 * s]], true, 3)
    coat(ink, lump, { color: SOOT, w: 6 * s, angle: 20 })
    tint(ink, lump, C.black, { w: 5 * s, p: 0.85, angle: -30, register: 0.2 })
    ink.wax(spline([[x - 25 * s, y - 2 * s], [x - 13 * s, y - 8 * s], [x + 2 * s, y - 10 * s], [x + 12 * s, y - 8.5 * s]], false, 2), { color: C.ash, w: 3.6, p: 1, hand: 0.4 })
    ink.wax(spline([[x - 20 * s, y - 5 * s], [x - 8 * s, y - 9 * s]], false, 2), { color: CHALK, w: 2.2, p: 0.85, hand: 0.4 })
    ink.wax(spline([[x + 12 * s, y - 8 * s], [x + 23 * s, y - 3 * s], [x + 30 * s, y + 8 * s]], false, 2), { color: C.clay, w: 2.8, p: 1, hand: 0.4 })
    ink.wax(spline([[x + 16 * s, y - 6 * s], [x + 25 * s, y - 1 * s]], false, 2), { color: C.peach, w: 2, p: 0.95, hand: 0.4 })
  })

  const R = rng(name)
  const phase = R() * 10
  function pose(t, q = {}) {
    const tt = t + phase
    const duck = q.duck ?? 0
    rig.place({ x: at[0], y: at[1] })
    const nib = Math.max(0, Math.sin(tt * 1.3)) > 0.6 ? Math.abs(Math.sin(tt * 14)) : 0
    const br = Math.sin(tt * 3.4)
    rig.set('body', { ty: duck * 64 * s, sy: 1 + 0.025 * br, rot: -duck * 0.12 })
    rig.set('head', { rot: (q.tilt ?? 0) * (1 - duck) + nib * 0.06 + 0.05 * Math.sin(tt * 0.7) - duck * 0.25 })
    rig.set('arms', { rot: -nib * 0.1, ty: -nib * 1.4 * s })
    rig.set('ear', { rot: 0.25 * Math.max(0, Math.sin(tt * 2.3 + 1) - 0.8) * 5 - duck * 0.4 })
    rig.set('whisk', { rot: 0.12 * Math.sin(tt * 11) * (0.4 + 0.6 * Math.max(0, Math.sin(tt * 0.9))), sx: 1 - duck * 0.9, sy: 1 - duck * 0.9 })
    rig.set('tail', { rot: 0.06 * Math.sin(tt * 0.8) })
  }
  return { ink, rig, layer, pose, at }
}
