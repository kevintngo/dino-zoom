import { C } from './palette.js'
import { rng, clamp, smooth } from '../engine/rng.js'
import { tube, coat, tint } from './beast.js'

const BODY = [
  [-44, -25, 0.8, 0.8],
  [-30, -26, 2.4, 2.8],
  [-16, -27, 4.6, 5.4],
  [-2, -27, 7.5, 9.5],
  [12, -25, 8.4, 10.5],
  [24, -21, 6.4, 7.4]
]
const NECK = [
  [22, -21, 5.2, 5.4],
  [30, -15, 3.8, 3.8],
  [36, -9, 3.4, 3.2],
  [42, -5, 3.2, 2.6],
  [48, -3, 2.2, 1.6]
]

export function herd(S, name, list, o = {}) {
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.45
  ink.boilWax = 0.24
  const colors = { base: C.dusk, light: C.sky, dark: C.slate, belly: C.mist, rim: C.butter, ...(o.colors ?? {}) }
  const animals = list.map((a, i) => {
    const s = a.s ?? 1
    const dir = a.flip ? -1 : 1
    const P = (p) => [a.x + p[0] * s * dir, a.y + p[1] * s]
    const PP = (pts) => pts.map(P)
    const J = (spec) => spec.map((p) => (dir > 0 ? [...P(p), p[2] * s, p[3] * s] : [...P(p), p[3] * s, p[2] * s]))
    const body = `b${i}`
    const neck = `n${i}`
    const tail = `t${i}`
    rig.bone(body, { at: P([0, -27]) })
    rig.bone(neck, { parent: body, at: P([22, -21]) })
    rig.bone(tail, { parent: body, at: P([-6, -27]) })
    const lw = clamp(2.4 * Math.sqrt(s), 2, 2.8)
    const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.5, ...q })
    const legs = (dx, shade) => {
      const col = shade ? colors.dark : colors.base
      ink.wax(PP([[2 + dx, -20], [8 + dx, -10], [3 + dx, -1], [7 + dx, 0]]), { color: col, w: 5.6 * s, p: 1.05, hand: 0.3 })
      ink.wax(PP([[19 + dx, -16], [21 + dx, -8], [20 + dx, 0]]), { color: col, w: 3.6 * s, p: 1.05, hand: 0.3 })
    }
    ink.bind(rig.rigid(body), () => legs(5, true))
    const ord = dir > 0 ? (pts) => pts : (pts) => pts.slice().reverse()
    const T = tube(J(BODY), { step: 4, capStart: false, capEnd: true })
    const bi = rig.index[body]
    const ti = rig.index[tail]
    const up = dir > 0 ? T.top : T.bot
    ink.bind(
      (x) => [bi, ti, clamp(((a.x - x) * dir - 2 * s) / (10 * s))],
      () => {
        coat(ink, T.poly, { color: colors.base, w: 6 * s, angle: 10 })
        tint(ink, dir > 0 ? T.belly : T.back, colors.belly, { w: 4.6 * s, p: 0.7, angle: 4 })
        tint(ink, dir > 0 ? T.back : T.belly, colors.dark, { w: 4 * s, p: 0.5, angle: -10, coverage: 0.8 })
        ink.wax(ord(up.filter((p, k) => k % 2 === 0)).map((p) => [p[0], p[1] + 2.2 * s]), { color: colors.rim, w: 2.8 * s, p: 0.95, hand: 0.3 })
        pen(up, { p: 0.55 })
        pen(dir > 0 ? T.bot : T.top, { p: 0.42 })
      }
    )
    ink.bind(rig.rigid(body), () => {
      legs(0, false)
      pen(PP([[1, -18], [7, -10], [2, -1]]), { p: 0.4 })
    })
    const N = tube(J(NECK), { step: 3, capStart: false, capEnd: true, capK: 1.4 })
    ink.bind(rig.rigid(neck), () => {
      coat(ink, N.poly, { color: colors.base, w: 4.4 * s, angle: 40 })
      ink.wax(PP([[42, -4], [49, -2.4]]), { color: colors.belly, w: 3 * s, p: 1, hand: 0 })
      ink.wax(PP([[26, -22], [34, -15], [40, -9.5]]), { color: colors.rim, w: 2.2 * s, p: 0.9, hand: 0.3 })
      pen(dir > 0 ? N.top : N.bot, { p: 0.55 })
      pen(dir > 0 ? N.bot : N.top, { p: 0.42 })
      ink.dot(...P([40, -8.6]), 0.8 * s + 0.5, { ink: 'night' })
    })
    return { ...a, i, s, dir, body, neck, tail, phase: rng(name, i)() * 10 }
  })

  function pose(t, lookUp = () => 0) {
    for (const a of animals) {
      const tt = t + a.phase
      const up = smooth(0, 1, clamp(lookUp(a)))
      const cyc = (tt % 6.5) / 6.5
      const chew = cyc < 0.55 ? Math.sin(tt * 9) * 0.035 : 0
      const graze = 0.05 * Math.sin(tt * 0.5)
      rig.set(a.neck, { rot: a.dir * ((chew + graze) * (1 - up) - up * (1.62 + 0.05 * Math.sin(tt * 0.9))) })
      rig.set(a.tail, { rot: a.dir * (0.07 * Math.sin(tt * 1.4) + 0.03 * Math.sin(tt * 3.1) + up * 0.06) })
      rig.set(a.body, { rot: a.dir * (-up * 0.05 + 0.008 * Math.sin(tt * 1.2)) })
    }
  }

  return { ink, rig, layer, pose, animals }
}
