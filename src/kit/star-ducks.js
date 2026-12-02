import { C } from './palette.js'
import { rng, clamp } from '../engine/rng.js'
import { dense, spline } from '../engine/geom.js'
import { tube, coat, tint } from './beast.js'

const BODY = [
  [-100, -30, 1.5, 1.5],
  [-80, -37, 5, 6],
  [-58, -45, 10, 12],
  [-32, -53, 17, 20],
  [-6, -60, 23, 27],
  [16, -67, 22, 24],
  [32, -78, 17, 17],
  [40, -88, 13, 13]
]
const NECK = [
  [36, -84, 13.5, 13.5],
  [43, -100, 11, 11],
  [48, -114, 9.5, 9.5],
  [50, -126, 8.5, 8.5]
]
const HEAD = [
  [42, -124],
  [44, -134],
  [52, -140],
  [62, -140],
  [72, -136],
  [82, -131],
  [90, -130],
  [96, -129],
  [100, -125],
  [98, -119],
  [88, -118],
  [76, -118],
  [64, -118],
  [54, -118],
  [46, -120]
]
const BILL = [
  [84, -130],
  [94, -132],
  [101, -130],
  [104, -125],
  [102, -118],
  [94, -116],
  [84, -118]
]
const CREST = [
  [52, -139],
  [44, -147],
  [32, -154],
  [20, -159],
  [12, -160],
  [12, -155],
  [22, -151],
  [36, -144],
  [47, -135]
]
const HIND = [
  [-6, -58, 18],
  [8, -32, 11],
  [-2, -12, 7],
  [2, -4, 5.5],
  [14, -1, 3.6]
]
const FORE = [
  [34, -72, 7],
  [40, -54, 5],
  [37, -38, 4],
  [42, -33, 2.8]
]

export function ducks(ink, rig, list, o = {}) {
  const NIGHT = '#17203A'
  const SHADE = '#121A2E'
  const colors = { base: NIGHT, back: SHADE, belly: C.navy, hint: C.dusk, rim: C.tangerine, hot: C.scarlet, glow: C.marigold, ...(o.colors ?? {}) }
  const line = o.ink ?? 'night'
  const all = list.map((a, i) => {
    const s = a.s ?? 1
    const dir = a.flip ? -1 : 1
    const P = (p) => [a.x + p[0] * s * dir, a.y + p[1] * s]
    const PP = (pts) => pts.map(P)
    const J = (spec) => spec.map((p) => (dir > 0 ? [...P(p), p[2] * s, p[3] * s] : [...P(p), p[3] * s, p[2] * s]))
    const tag = `d${i}`
    const body = tag
    const neck = `${tag}n`
    const head = `${tag}h`
    const tail = `${tag}t`
    rig.bone(body, { at: P([0, -58]) })
    rig.bone(tail, { parent: body, at: P([-32, -53]) })
    rig.bone(neck, { parent: body, at: P([36, -84]) })
    rig.bone(head, { parent: neck, at: P([50, -126]) })
    const lw = clamp(2.3 * Math.sqrt(s), 2, 2.6)
    const pen = (pts, q = {}) => ink.pen(pts, { ink: line, w: lw, ...q, p: (q.p ?? 0.55) * 0.62 })
    const path = (pts) => spline(pts, false, 3)
    const front = (T) => (dir > 0 ? T.top : T.bot)
    const behind = (T) => (dir > 0 ? T.bot : T.top)
    const limb = (spec, dark, lit) => {
      const T = tube(spec.map(([x, y, r]) => [...P([x, y]), r * s, r * s]), { step: 3, capStart: false, capEnd: true, capK: 0.5 })
      coat(ink, T.poly, { color: dark ? colors.back : colors.base, w: 5 * s, angle: 80 })
      if (lit) {
        const edge = dir > 0 ? T.bot : T.top
        ink.wax(edge.slice(1, -3).map((p) => [p[0] + 1.2 * s * dir, p[1]]), { color: colors.rim, w: 2 * s, p: 0.75, hand: 0.4 })
        pen(dir > 0 ? T.top : T.bot, { p: 0.4 })
      }
      return T
    }
    ink.bind(rig.rigid(body), () => {
      limb(HIND.map(([x, y, r]) => [x + 9, y + (y > -20 ? 0 : 1), r * 0.92]), true, false)
      limb(FORE.map(([x, y, r]) => [x + 6, y + 1, r]), true, false)
    })
    const T = tube(J(BODY), { step: 3, capStart: false, capEnd: true })
    const ti = rig.index[tail]
    const bi = rig.index[body]
    ink.bind(
      (x) => [bi, ti, clamp((((a.x - x) * dir) / s - 26) / 30)],
      () => {
        coat(ink, T.poly, { color: colors.base, w: 7 * s, angle: 22 })
        tint(ink, dir > 0 ? T.belly : T.back, colors.back, { w: 6 * s, p: 0.7, angle: -10, register: 0.1 })
        tint(ink, dir > 0 ? T.cut(0.35, 1).back : T.cut(0.35, 1).belly, colors.hint, { w: 5 * s, p: 0.22, angle: 30, register: 0.15, coverage: 0.7 })
        const top = front(T)
        ink.wax(top.filter((p, k) => k % 2 === 0).slice(4).map((p) => [p[0], p[1] + 2 * s]), { color: colors.rim, w: 2.8 * s, p: 0.95, hand: 0.4 })
        ink.wax(top.filter((p, k) => k % 2 === 0).slice(Math.floor(top.length * 0.55)).map((p) => [p[0] + 0.6 * s * dir, p[1] + 1 * s]), { color: colors.glow, w: 1.6 * s, p: 0.7, hand: 0.3 })
        pen(top, { p: 0.5 })
        pen(behind(T), { p: 0.38 })
      }
    )
    ink.bind(rig.rigid(body), () => {
      limb(HIND, false, true)
      pen(path(PP([[-24, -62], [-8, -70], [8, -64]])), { p: 0.32, w: lw * 0.85 })
      limb(FORE, false, true)
    })
    const N = tube(J(NECK), { step: 2.5, capStart: false, capEnd: false })
    ink.bind(rig.rigid(neck), () => {
      coat(ink, N.poly, { color: colors.base, w: 5 * s, angle: 70 })
      tint(ink, dir > 0 ? N.bot.concat(N.mid.slice().reverse()) : N.top.concat(N.mid.slice().reverse()), colors.hint, { w: 4 * s, p: 0.25, angle: 50, register: 0.1 })
      const fr = dir > 0 ? N.bot : N.top
      ink.wax(fr.map((p) => [p[0] - 1.4 * s * dir, p[1]]), { color: colors.rim, w: 2.8 * s, p: 0.95, hand: 0.3 })
      ink.wax(fr.slice(Math.floor(fr.length * 0.3)).map((p) => [p[0] - 0.6 * s * dir, p[1]]), { color: colors.glow, w: 1.4 * s, p: 0.7, hand: 0.3 })
      pen(fr, { p: 0.5 })
      pen(dir > 0 ? N.top : N.bot, { p: 0.38 })
    })
    ink.bind(rig.rigid(head), () => {
      const crest = dense(PP(CREST), true, 2)
      coat(ink, crest, { color: colors.base, w: 3.6 * s, angle: 30 })
      ink.wax(PP([[50, -140], [42, -148], [30, -155], [18, -160], [12, -160]]).map((p) => [p[0], p[1] + 1.2 * s]), { color: colors.rim, w: 2.4 * s, p: 0.95, hand: 0.3 })
      pen(path(PP(CREST.slice(0, 6))), { p: 0.5 })
      const hd = dense(PP(HEAD), true, 2)
      coat(ink, hd, { color: colors.base, w: 4 * s, angle: 50 })
      tint(ink, dense(PP([[52, -138], [64, -139], [80, -132], [94, -130], [86, -126], [66, -128], [54, -130]]), true, 2), colors.hint, { w: 3 * s, p: 0.3, angle: -20, register: 0.05 })
      const bill = dense(PP(BILL), true, 2)
      coat(ink, bill, { color: C.navy, w: 3 * s, angle: 30 })
      ink.wax(PP([[62, -140], [74, -136], [84, -131], [94, -132], [101, -130], [104, -125]]).map((p) => [p[0], p[1] + 1.2 * s]), { color: colors.rim, w: 2.6 * s, p: 1, hand: 0.3 })
      ink.wax(PP([[92, -131], [101, -130], [104, -125]]).map((p) => [p[0] - 0.4 * s * dir, p[1] + 1 * s]), { color: colors.hot, w: 1.8 * s, p: 0.9, hand: 0.2 })
      pen(path(PP([[44, -134], [52, -140], [62, -140], [72, -136], [82, -131], [94, -132], [101, -130], [104, -125], [102, -118], [94, -116], [84, -118], [64, -118], [46, -120]])), { p: 0.55 })
      pen(path(PP([[86, -122], [100, -122]])), { p: 0.38, w: lw * 0.8 })
      const e = P([62, -131])
      ink.dot(e[0], e[1], 1.3 * s + 0.6, { ink: 'night', p: 1 })
      ink.wax([[e[0] + 0.4 * s * dir, e[1] - 0.6 * s], [e[0] + 1 * s * dir, e[1] - 1 * s]], { color: C.scarlet, w: 1.4 * s + 0.6, p: 1.2, hand: 0 })
    })
    return { ...a, s, dir, body, neck, head, tail, ph: rng('star-duck', i)() * 10 }
  })
  function pose(t, q = () => ({})) {
    for (const a of all) {
      const tt = t + a.ph
      const k = q(a)
      const br = Math.sin(tt * 1.2)
      rig.set(a.body, { sy: 1 + 0.01 * br, rot: a.dir * (k.lean ?? 0) })
      rig.set(a.tail, { rot: a.dir * (0.03 * Math.sin(tt * 0.6) + (k.tail ?? 0)) })
      rig.set(a.neck, { rot: a.dir * ((k.neck ?? 0) + 0.02 * Math.sin(tt * 0.31)) })
      rig.set(a.head, { rot: a.dir * ((k.head ?? -0.45) + 0.03 * Math.sin(tt * 0.23 + 1)) })
    }
  }
  return { pose, all }
}
