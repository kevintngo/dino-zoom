import { Ink } from '../engine/ink.js'
import { C } from './palette.js'
import { tube, scaleSpec } from './beast.js'

export function dusk(S, o = {}) {
  const inks = o.inks ?? {}
  const colors = o.colors ?? {}
  const S2 = Object.create(S)
  S2.puppet = (name, q) => {
    const r = S.puppet(name, q)
    const pen = Ink.prototype.pen
    const wax = Ink.prototype.wax
    r.ink.pen = function (pts, a = {}) {
      if (a.ink && inks[a.ink]) {
        const to = inks[a.ink]
        return pen.call(this, pts, typeof to === 'string' ? { ...a, ink: to } : { ...a, ink: undefined, ...to })
      }
      return pen.call(this, pts, a)
    }
    r.ink.wax = function (pts, a = {}) {
      if (a.color && colors[a.color]) return wax.call(this, pts, { ...a, color: colors[a.color] })
      return wax.call(this, pts, a)
    }
    return r
  }
  return S2
}

const REX_SPINE = [
  [-150, -84, 1.5, 1.5],
  [-118, -86, 5, 6],
  [-86, -87, 10, 12],
  [-52, -88, 16, 19],
  [-16, -88, 23, 30],
  [18, -90, 24, 31],
  [46, -96, 21, 27],
  [66, -108, 16, 19],
  [80, -124, 13, 14]
]

export function rexGlow(rex, o = {}) {
  const { ink, rig, s, P } = rex
  const PP = (pts) => pts.map(P)
  const hip = 4
  const J = scaleSpec(REX_SPINE, s)
  const seg = []
  for (let i = 0; i < J.length - 1; i++) seg.push(i < hip ? `tail${hip - 1 - i}` : `back${i - hip}`)
  const T = tube(J, { step: 5 * Math.max(0.6, s), capStart: false })
  const rim = o.rim ?? C.tangerine
  const glow = o.glow ?? C.marigold
  ink.bind(rig.along(J.map((j) => [j[0], j[1]]), seg, 0.4), () => {
    const band = T.cut(0.45, 1)
    ink.scribble(band.back, { color: o.hint ?? C.teal, w: 6 * s, p: 0.22, angle: -20, register: 0.2, coverage: 0.7 })
    const top = T.top.slice(Math.floor(T.top.length * 0.5))
    ink.wax(top.map((p) => [p[0] + 1 * s, p[1] + 1.6 * s]), { color: glow, w: 2.2 * s, p: 0.85, hand: 0.4 })
    const bot = T.bot.slice(Math.floor(T.bot.length * 0.74))
    ink.wax(bot.map((p) => [p[0] + 1.5 * s, p[1] - 2 * s]), { color: rim, w: 4 * s, p: 0.95, hand: 0.4 })
    ink.wax(bot.slice(Math.floor(bot.length * 0.4)).map((p) => [p[0] + 1 * s, p[1] - 1.2 * s]), { color: glow, w: 1.8 * s, p: 0.8, hand: 0.3 })
  })
  ink.bind(rig.rigid('head'), () => {
    ink.wax(PP([[100, -151], [116, -146], [136, -142], [152, -137], [159, -125], [156, -116]]).map((p) => [p[0] - 0.6 * s, p[1] + 1.4 * s]), { color: rim, w: 3.4 * s, p: 1, hand: 0.4 })
    ink.wax(PP([[120, -145], [140, -141], [154, -134]]).map((p) => [p[0], p[1] + 1.2 * s]), { color: glow, w: 1.8 * s, p: 0.9, hand: 0.3 })
  })
  ink.bind(rig.rigid('jaw'), () => {
    ink.wax(PP([[150, -113], [149, -104], [138, -99]]).map((p) => [p[0] - 1.4 * s, p[1] - 0.6 * s]), { color: rim, w: 3 * s, p: 0.9, hand: 0.3 })
  })
  ink.bind(rig.along(PP([[-14, -78], [10, -44], [-8, -16], [16, -1]]), ['thighN', 'shinN', 'footN'], 0.3), () => {
    ink.wax(PP([[8, -70], [14, -58], [18, -48]]), { color: rim, w: 3 * s, p: 0.85, hand: 0.4 })
    ink.wax(PP([[17, -40], [10, -28], [0, -16]]), { color: rim, w: 2.6 * s, p: 0.75, hand: 0.4 })
  })
}
