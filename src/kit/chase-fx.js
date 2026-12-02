import { C } from './palette.js'
import { rng, clamp, lerp, smooth, TAU } from '../engine/rng.js'
import { arc, lerp2 } from '../engine/geom.js'

const smooth01 = (u, a, b) => smooth(a, b, u)

export function collar(k, x, y, s, seed) {
  k.wax([[x - 16 * s, y + 1], [x, y + 3], [x + 16 * s, y + 1]], { color: C.ivory, w: 4.5, p: 1, hand: 0.4, seed: seed * 4, boil: 0.3 })
  k.pen([[x - 18 * s, y + 3], [x, y + 5.5], [x + 18 * s, y + 3]], { ink: 'light', w: 2, p: 0.6, hand: 0.4, seed: seed * 4 + 1, boil: 0.3 })
}

export function whipStem(k, x, y, h, lean, whip, o) {
  const nodes = o.nodes ?? 9
  const R = rng('whip', x, y)
  const pts = [[x, y]]
  const angs = [lean]
  let px = x
  let py = y
  const step = h / nodes
  for (let i = 1; i <= nodes; i++) {
    const t = i / nodes
    const a = lean + whip * Math.pow(t, 1.5) + Math.sin(t * 3 + x) * 0.02
    px += Math.sin(a) * step
    py -= Math.cos(a) * step
    pts.push([px, py])
    angs.push(a)
  }
  let n = o.seed * 40
  const sd = () => n++
  const from = o.from ?? 0.5
  for (let i = Math.max(1, Math.round(nodes * from)); i < nodes; i++) {
    const p = pts[i]
    const t = i / nodes
    const a0 = angs[i]
    const len = h * (o.wide ?? 0.12) * Math.sin(Math.PI * Math.pow(t, 0.75)) + 4
    const sp = 1.05 + (R() - 0.5) * 0.2
    const l = len * (0.85 + 0.3 * R())
    const tipL = [p[0] - Math.sin(sp - a0) * l, p[1] - Math.cos(sp - a0) * l * 0.8 + l * 0.2]
    const tipR = [p[0] + Math.sin(sp + a0) * l, p[1] - Math.cos(sp + a0) * l * 0.8 + l * 0.2]
    k.wax([tipL, [p[0], p[1] + 1], tipR], { color: i % 2 ? C.leaf : C.moss, w: 3.2, p: 0.9, hand: 0.3, seed: sd(), boil: 0.2 })
  }
  k.wax(pts, { color: o.stem ?? C.leaf, w: o.w ?? 5.5, p: 1.05, hand: 0.3, seed: sd(), boil: 0.2 })
  k.wax(pts.slice(2).map((q) => [q[0] - 1.6, q[1]]), { color: C.moss, w: 2.2, p: 0.8, hand: 0.3, seed: sd(), boil: 0.2 })
  if (o.pen) k.pen(pts.slice(Math.round(nodes * 0.35)).map((q) => [q[0] + 3, q[1]]), { ink: 'blue', w: 2.1, p: 0.32, hand: 0.3, seed: sd() })
  if (o.cone) {
    const tip = pts[nodes]
    const a = angs[nodes]
    k.wax([[tip[0], tip[1]], [tip[0] + Math.sin(a) * 13, tip[1] - Math.cos(a) * 13]], { color: C.umber, w: 7, p: 1, hand: 0.2, seed: sd() })
  }
  return pts
}

export function ring(k, x, y, r, p, seed, o = {}) {
  const a0 = (seed * 1.7) % TAU
  k.pen(arc(x, y, r, a0, a0 + 2.4, 10, r * (o.sq ?? 0.32)), { ink: o.ink ?? 'light', w: 2.1, p, hand: 0.4, seed: seed * 4, boil: 0.3 })
  k.pen(arc(x, y, r, a0 + 2.9, a0 + 5.2, 10, r * (o.sq ?? 0.32)), { ink: o.ink ?? 'light', w: 2.1, p: p * 0.8, hand: 0.4, seed: seed * 4 + 1, boil: 0.3 })
}

export function spray(k, x, y, age, seed, o = {}) {
  const n = o.n ?? 4
  const R = rng('spray', seed)
  const g = 700
  for (let j = 0; j < n; j++) {
    const vx = (o.vx ?? -70) * (0.5 + R()) + (R() - 0.5) * 60
    const vy = -(o.vy ?? 150) * (0.6 + 0.6 * R())
    const px = x + vx * age
    const py = y + vy * age + 0.5 * g * age * age
    if (py > y + 2) continue
    const dx = vx
    const dy = vy + g * age
    const l = Math.hypot(dx, dy) || 1
    const len = 4 + 6 * R()
    k.wax([[px - (dx / l) * len, py - (dy / l) * len], [px, py]], { color: j % 3 === 2 ? o.alt ?? C.teal : o.color ?? C.lagoon, w: 4.4 + 1.8 * R(), p: 1.1, hand: 0, seed: seed * 8 + j, boil: 0.2 })
    if (o.pen && j % 2 === 0) k.pen([[px - (dx / l) * len * 0.6 + 2, py - (dy / l) * len * 0.6], [px + 2, py]], { ink: o.pen, w: 2, p: 0.55, hand: 0, seed: seed * 8 + 5 + j })
  }
}

export function crown(k, x, y, age, dur, seed, s = 1) {
  const u = clamp(age / dur)
  if (u <= 0 || u >= 1) return
  const rise = Math.sin(Math.PI * Math.min(1, u * 1.3))
  const R = rng('crown', seed)
  const spikes = 6
  const fade = 1 - smooth01(u, 0.55, 1)
  for (let j = 0; j < spikes; j++) {
    const t = j / (spikes - 1) - 0.5
    const bx = x + t * 46 * s * (0.8 + 0.4 * u)
    const h = (30 + 22 * Math.cos(t * 2.4)) * s * rise * (0.75 + 0.5 * R())
    const lean = t * (0.9 + 0.6 * u)
    const tip = [bx + Math.sin(lean) * h * 0.8, y - Math.cos(lean) * h]
    const mid = [bx + Math.sin(lean) * h * 0.3, y - h * 0.55]
    const base = [bx, y - 1]
    k.wax([base, mid, tip], { color: C.lagoon, w: (6.5 - Math.abs(t) * 3.5) * s + 1.5, p: 1.1 * fade, hand: 0.3, seed: seed * 16 + j, boil: 0.3 })
    if (j % 2 === 1 || j === 2) k.wax([mid, lerp2(mid, tip, 0.85)], { color: C.ivory, w: 2.6, p: 0.95 * fade, hand: 0.2, seed: seed * 16 + 8 + j })
    if (j % 2 === 0) k.pen([[base[0] + 3, base[1]], [mid[0] + 3, mid[1]], tip], { ink: 'light', w: 2.1, p: 0.75 * fade, hand: 0.3, seed: seed * 16 + 24 + j })
    if (u > 0.25 && j % 2 === 1) {
      const d = 10 * s * u
      k.wax([[tip[0] + Math.sin(lean) * d, tip[1] - d], [tip[0] + Math.sin(lean) * (d + 4), tip[1] - d - 4]], { color: C.lagoon, w: 4.4, p: fade, hand: 0, seed: seed * 16 + 32 + j })
    }
  }
  k.wax(arc(x, y - 1, 26 * s * (0.8 + 0.4 * u), 0.2, 2.94, 8, 6 * s), { color: C.ivory, w: 5, p: 0.95 * fade, hand: 0.4, seed: seed * 16 + 14 })
  k.pen(arc(x, y, 28 * s * (0.8 + 0.4 * u), 0.25, 2.9, 8, 7 * s), { ink: 'light', w: 2.1, p: 0.7 * fade, hand: 0.4, seed: seed * 16 + 15 })
}

export function puff(k, x, y, r, p, seed, o = {}) {
  if (p < 0.04) return
  const R = rng('puff', seed)
  const a0 = Math.PI * (0.7 + 0.5 * R())
  k.wax(arc(x, y, r, a0, a0 + 3.4, 8, r * 0.66), { color: o.color ?? C.sand, w: Math.max(4, r * 0.38), p, hand: 0.7, seed: seed * 4, boil: 0.4 })
  k.wax(arc(x + r * 0.18, y - r * 0.12, r * 0.58, a0 + 2.2, a0 + 5.4, 6, r * 0.42), { color: o.top ?? C.ivory, w: Math.max(3.5, r * 0.3), p: p * 0.85, hand: 0.7, seed: seed * 4 + 1, boil: 0.4 })
  if (o.line && r > (o.minLine ?? 10)) k.pen(arc(x, y, r * 1.02, Math.PI * 1.1, Math.PI * 1.75, 5, r * 0.7), { ink: o.line, w: 2.1, p: p * 0.55, hand: 0.4, seed: seed * 4 + 2 })
}

export function snapMarks(k, x, y, dir, u, seed) {
  if (u <= 0 || u >= 1) return
  const p = 0.8 * Math.sin(Math.PI * u)
  const d = 10 + 16 * u
  for (let j = 0; j < 3; j++) {
    const a = (j - 1) * 0.6
    const ca = Math.cos(a) * dir
    const sa = Math.sin(a)
    k.pen([[x + ca * d, y + sa * d], [x + ca * (d + 12), y + sa * (d + 12)]], { ink: 'blue', w: 2.4, p, hand: 0, seed: seed * 4 + j })
  }
}
