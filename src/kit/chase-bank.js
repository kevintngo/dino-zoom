import { C } from './palette.js'
import { rng, clamp, lerp } from '../engine/rng.js'
import { ellipse, arc } from '../engine/geom.js'
import { tube, coat, tint } from './beast.js'
import { grassLine } from './paint.js'

export const LOG = { a: [-512, 198], b: [-286, 226], ra: 18, rb: 24 }

export function logTop(x) {
  const t = clamp((x - LOG.a[0]) / (LOG.b[0] - LOG.a[0]))
  return [lerp(LOG.a[1], LOG.b[1], t) - lerp(LOG.ra, LOG.rb, t) * 0.92, Math.atan2(LOG.b[1] - LOG.a[1], LOG.b[0] - LOG.a[0])]
}

export function fallenLog(k, R) {
  const { a, b, ra, rb } = LOG
  const th = Math.atan2(b[1] - a[1], b[0] - a[0])
  const m = [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5) + 2]
  const sh = ellipse(m[0] + 8, m[1] + rb * 0.9, 128, 12, 26, th)
  k.scribble(sh, { color: C.bark, w: 12, p: 0.7, angle: 4, register: 0.3 })
  k.scribble(sh, { color: C.pine, w: 9, p: 0.4, angle: -6, register: 0.4, coverage: 0.7 })
  k.hatch(ellipse(m[0] + 12, m[1] + rb * 0.95, 118, 9, 22, th), { angle: 20, gap: 4.5, p: 0.42, w: 2.1, ink: 'blue', len: 30 })
  const T = tube([[a[0], a[1], ra, ra], [m[0], m[1], (ra + rb) / 2, (ra + rb) / 2], [b[0], b[1], rb, rb]], { step: 6, capStart: true, capEnd: false })
  coat(k, T.poly, { color: C.umber, w: 12, angle: 6 })
  tint(k, T.belly, C.bark, { w: 9, p: 0.85, angle: -4, coverage: 0.9 })
  const lit = []
  for (let i = 0; i <= 20; i++) {
    const q = T.pointAt(0.04 + (i / 20) * 0.92, -0.55)
    lit.push([q[0], q[1]])
  }
  k.wax(lit, { color: C.clay, w: 9, p: 0.8, hand: 0.6 })
  k.wax(lit.slice(2, 15).map((p) => [p[0], p[1] - 4]), { color: C.sand, w: 4, p: 0.7, hand: 0.6 })
  for (let j = 0; j < 5; j++) {
    const v = -0.66 + j * 0.3 + (R() - 0.5) * 0.08
    let s = 0.04 + R() * 0.1
    while (s < 0.94) {
      const e = Math.min(0.95, s + 0.12 + R() * 0.22)
      const pts = []
      for (let i = 0; i <= 6; i++) {
        const q = T.pointAt(lerp(s, e, i / 6), v + Math.sin(i * 1.3 + j) * 0.04)
        pts.push([q[0], q[1]])
      }
      k.pen(pts, { ink: j < 3 ? 'sepia' : 'blue', w: 2.1, p: 0.28 + 0.1 * R(), hand: 0.5 })
      s = e + 0.04 + R() * 0.1
    }
  }
  for (const [t, v] of [[0.3, -0.1], [0.66, 0.3]]) {
    const q = T.pointAt(t, v)
    k.ellipse(q[0], q[1], 5, 3.4, { ink: 'sepia', p: 0.6, w: 2.2 })
    k.dot(q[0] + 1, q[1], 1.6, { ink: 'sepia' })
  }
  for (const [t0, t1] of [[0.12, 0.3], [0.52, 0.64]]) {
    const pts = []
    for (let i = 0; i <= 5; i++) {
      const q = T.pointAt(lerp(t0, t1, i / 5), -0.82)
      pts.push([q[0], q[1] - 1])
    }
    k.wax(pts, { color: C.moss, w: 7, p: 0.9, hand: 0.6 })
    k.wax(pts.slice(1, 5).map((p) => [p[0], p[1] - 2]), { color: C.leaf, w: 4, p: 0.8, hand: 0.6 })
  }
  const stub = T.pointAt(0.42, -0.85)
  const sTip = [stub[0] + 12, stub[1] - 22]
  k.wax([[stub[0] - 2, stub[1] + 4], sTip], { color: C.umber, w: 11, p: 1.1, hand: 0.3 })
  k.wax([[stub[0] + 3, stub[1] + 2], [sTip[0] + 3, sTip[1] + 2]], { color: C.bark, w: 4, p: 0.8, hand: 0.3 })
  k.ellipse(sTip[0], sTip[1], 5.6, 3.2, { tool: 'wax', color: C.sand, w: 5, p: 1.1, rot: -0.5 })
  k.pen([[stub[0] - 7, stub[1] + 2], [sTip[0] - 6, sTip[1] + 1]], { ink: 'blue', w: 2.2, p: 0.55, hand: 0.3 })
  k.pen([[stub[0] + 7, stub[1] + 3], [sTip[0] + 5, sTip[1] + 2]], { ink: 'blue', w: 2.2, p: 0.55, hand: 0.3 })
  k.ellipse(sTip[0], sTip[1], 6, 3.4, { ink: 'blue', p: 0.55, w: 2.1, rot: -0.5 })
  k.pen(T.top, { ink: 'blue', w: 2.5, p: 0.58 })
  k.pen(T.bot, { ink: 'blue', w: 2.5, p: 0.6 })
  if (T.capStart.length) k.pen([T.bot[0], ...T.capStart, T.top[0]], { ink: 'blue', w: 2.4, p: 0.5 })
  k.hatch(T.cut(0.08, 0.95).belly, { angle: 70, gap: 4.6, p: 0.4, w: 2.1, ink: 'blue', len: 18, coverage: 0.85 })
  const face = ellipse(b[0], b[1], rb * 0.5, rb, 22, th)
  coat(k, face, { color: C.sand, w: 7, angle: 80 })
  tint(k, ellipse(b[0] - 1, b[1] + 2, rb * 0.38, rb * 0.8, 16, th), C.peach, { w: 5, p: 0.5, angle: 70 })
  k.ellipse(b[0], b[1], rb * 0.5, rb, { tool: 'wax', color: C.bark, w: 4.5, p: 1, rot: th })
  for (const f of [0.68, 0.4]) k.ellipse(b[0] + 0.5, b[1] + 0.5, rb * 0.5 * f, rb * f, { ink: 'sepia', w: 2.1, p: 0.5, rot: th })
  k.dot(b[0] + 1, b[1] + 1, 1.6, { ink: 'sepia' })
  k.pen([[b[0] + 1, b[1] - 2], [b[0] + 4, b[1] - rb * 0.6], [b[0] + 3, b[1] - rb * 0.9]], { ink: 'sepia', w: 2.1, p: 0.5, hand: 0.3 })
  k.ellipse(b[0], b[1], rb * 0.52, rb * 1.02, { ink: 'blue', w: 2.5, p: 0.6, rot: th })
  const foot = []
  for (let i = 0; i <= 12; i++) {
    const q = T.pointAt(0.02 + (i / 12) * 0.98, 0.98)
    foot.push([q[0] + (R() - 0.5) * 4, q[1] + 3])
  }
  grassLine(k, foot, { h: 15, density: 0.95, colors: [C.leaf, C.deep, C.moss], w: 4, pen: 'blue', step: 7 })
}

export function drinker(k, x, y, s, o = {}) {
  const R = rng(k.seed, 'drinker', x, y)
  k.at({ x, y, s, flip: !!o.flip }, () => {
    const leg = (a, b, c, color, w, p) => {
      k.wax([a, b, c], { color, w, p: 1, hand: 0.3 })
      k.pen([[a[0] - w * 0.5, a[1]], [b[0] - w * 0.45, b[1]], [c[0] - w * 0.4, c[1]]], { ink: 'light', w: 2.1, p, hand: 0.3 })
    }
    leg([-16, -22], [-14, -11], [-15, 0], C.slate, 6, 0.4)
    leg([12, -22], [15, -11], [14, 0], C.slate, 5, 0.4)
    const T = tube([[-62, -18, 0.8, 0.8], [-44, -23, 3, 3], [-24, -28, 8, 9], [-4, -31, 11, 12], [12, -28, 9, 10], [18, -24, 6, 6]], { step: 3, capEnd: false })
    coat(k, T.poly, { color: C.stone, w: 5, angle: 10 })
    tint(k, T.back, C.slate, { w: 4.5, p: 0.8, angle: -20 })
    tint(k, T.belly, C.sand, { w: 4, p: 0.5, angle: 14, coverage: 0.8 })
    k.pen(T.top, { ink: 'light', w: 2.1, p: 0.55, hand: 0.4 })
    k.pen(T.bot.slice(Math.floor(T.bot.length * 0.3)), { ink: 'light', w: 2.1, p: 0.45, hand: 0.4 })
    k.sway({ root: [14, -26], height: 40, amp: 1.6, phase: R() }, () => {
      const N = tube([[14, -27, 6, 6], [24, -22, 4, 4], [31, -12, 3.2, 3.2], [36, -2, 2.8, 2.8], [39, 5, 2.6, 2.6]], { step: 2.5, capStart: false })
      coat(k, N.poly, { color: C.stone, w: 3.5, angle: 60 })
      tint(k, N.back, C.slate, { w: 3, p: 0.7, angle: 40 })
      k.wax([[37, 2], [41, 7], [43, 10]], { color: C.slate, w: 5.5, p: 1.05, hand: 0.2 })
      k.pen(N.top, { ink: 'light', w: 2.1, p: 0.55, hand: 0.4 })
      k.pen([[34, 0], [41, 4], [44, 10]], { ink: 'light', w: 2.1, p: 0.5, hand: 0.3 })
    })
    leg([-22, -22], [-20, -10], [-23, 0], C.stone, 6.5, 0.5)
    leg([6, -22], [9, -11], [7, 0], C.stone, 5.5, 0.5)
    k.pen(arc(44, 11, 7, 0.2, 2.9, 6, 2.2), { ink: 'light', w: 2, p: 0.45 })
    k.pen(arc(44, 11, 13, 0.3, 2.8, 7, 3.6), { ink: 'light', w: 2, p: 0.35 })
  })
}

export function lizard(k, x, y, s, q, seed) {
  const f = q.flip ? -1 : 1
  const rot = q.rot ?? 0
  const push = q.push ?? 0
  const c = Math.cos(rot)
  const sn = Math.sin(rot)
  const at = (px, py) => {
    const lx = px * s * f
    const ly = py * s
    return [x + lx * c - ly * sn, y + lx * sn + ly * c]
  }
  const lift = push * 4
  const sw = q.sway ?? 0
  const step = q.step ?? 0
  const head = q.head ?? 0
  let n = seed * 32
  const sd = () => n++
  const tail = [at(-9, -3), at(-20, -2 + sw * 2), at(-32, -1 + sw * 5), at(-44, sw * 9)]
  k.wax(tail.slice(0, 3), { color: q.color ?? C.teal, w: 5 * s, p: 1.05, hand: 0.3, seed: sd(), boil: 0.2 })
  k.wax(tail.slice(1), { color: q.color ?? C.teal, w: 2.6 * s, p: 1, hand: 0.3, seed: sd(), boil: 0.2 })
  const legs = [[8, 1], [-6, -1]]
  for (let i = 0; i < 2; i++) {
    const [lx, ph] = legs[i]
    const up = i === 0 ? lift : 0
    const kick = Math.sin(step * 6.28 + ph * 1.6) * 3
    k.pen([at(lx, -3 - up * 0.5), at(lx + 2 + kick, 1 - up * 0.2), at(lx + 6 + kick, 1.5)], { ink: 'blue', w: 2.1, p: 0.6, hand: 0.2, seed: sd() })
  }
  const body = [at(-11, -3.5), at(0, -5.5 - lift * 0.5), at(11, -5 - lift)]
  k.wax(body, { color: q.color ?? C.teal, w: 8.5 * s, p: 1.15, hand: 0.3, seed: sd(), boil: 0.2 })
  k.wax([at(-8, -2.4), at(10, -3 - lift)], { color: C.butter, w: 3.4 * s, p: 0.9, hand: 0.3, seed: sd(), boil: 0.2 })
  const hx = 11
  const hy = -5.5 - lift
  k.wax([at(hx - 1, hy + 0.5), at(hx + 7, hy - 1 + head), at(hx + 12, hy + 0.8 + head)], { color: q.color ?? C.teal, w: 6.5 * s, p: 1.15, hand: 0.2, seed: sd(), boil: 0.2 })
  k.wax([at(hx + 2, hy + 2), at(hx + 8, hy + 2.6 + head)], { color: q.throat ?? C.marigold, w: 2.8 * s, p: 0.9, hand: 0.2, seed: sd() })
  k.pen([at(-40, -1 + sw * 8), at(-20, -4.5 + sw * 2), at(-6, -8.6 - lift * 0.3), at(8, -9.4 - lift), at(hx + 6, hy - 3.6 + head), at(hx + 12.5, hy + 0.2 + head)], { ink: 'blue', w: 2.1, p: 0.58, hand: 0.25, seed: sd(), boil: 0.3 })
  k.dot(...at(hx + 6, hy - 1.2 + head), 1.3, { ink: 'night', seed: sd() })
}
