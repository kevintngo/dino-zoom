import { C } from './palette.js'
import { rng, lerp, clamp } from '../engine/rng.js'
import { frond } from './plants.js'
import { blob, arc, dense } from '../engine/geom.js'

export const FRESH = '#A6C95C'

export function clump(k, x, y, s, o = {}) {
  const R = rng(k.seed, 'clump', x, y)
  const n = o.n ?? 6 + Math.floor(R() * 3)
  const spread = o.spread ?? 2.5
  const lean = o.lean ?? 0
  const colors = o.colors ?? [C.deep, C.leaf]
  k.sway({ root: [x, y], height: 120 * s, amp: o.amp ?? 4, phase: R() }, () => {
    const order = []
    for (let i = 0; i < n; i++) order.push(i)
    order.sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2))
    for (const i of order) {
      const t = n > 1 ? i / (n - 1) : 0.5
      const ang = -Math.PI / 2 + lean + (t - 0.5) * spread + (R() - 0.5) * 0.24
      const len = (80 + 50 * R()) * s * (1 - 0.3 * Math.abs(t - 0.5) * 2)
      const curl = (t - 0.5) * 2 * (0.8 + 0.5 * R()) + (R() - 0.5) * 0.3
      const pairs = o.pairs ?? clamp(Math.round(len / (o.pitch ?? 11)), 5, 16)
      const zig = o.zig ?? (len < 34)
      const back = Math.abs(t - 0.5) > 0.3
      const mid = frond(k, x + (t - 0.5) * 8 * s, y, len, ang, { curl, R, colors: back && o.back ? o.back : colors, zig, pairs, wide: o.wide ?? 0.26, p: o.p ?? 0.8, w: o.w, stem: o.stem ?? C.pine, ink: o.ink, line: o.line })
      if (o.rim && !back) k.wax(mid.slice(1).map((q) => [q[0] - 1.5, q[1] - 2]), { color: o.rim, w: clamp(len * 0.025, 2.5, 5), p: 0.95, hand: 0.4 })
    }
    if (o.curls) {
      for (let i = 0; i < o.curls; i++) {
        const side = i % 2 ? 1 : -1
        crozier(k, x + side * 6 * s, y, (40 + 30 * R()) * s, { dir: -side, color: o.curlColor ?? FRESH, w: clamp(6 * s, 3, 9), ink: o.curlInk ?? 'light' })
      }
    }
  })
}

export function crozier(k, x, y, h, o = {}) {
  const pts = curlPath(x, y, h, o.dir ?? 1, o.open ?? 0, o.lean ?? 0)
  k.wax(pts, { color: o.color ?? FRESH, w: o.w ?? 6, p: 0.95, hand: 0.4 })
  k.wax(pts.slice(0, Math.floor(pts.length * 0.6)).map((p) => [p[0] - (o.w ?? 6) * 0.2, p[1]]), { color: C.butter, w: (o.w ?? 6) * 0.3, p: 0.7, hand: 0.3 })
  if (o.ink !== false) k.pen(pts.map((p) => [p[0] + (o.w ?? 6) * 0.3, p[1]]), { ink: o.ink ?? 'light', w: 2, p: 0.45, hand: 0.4 })
  return pts
}

export function curlPath(x, y, h, dir, open, lean = 0, n = 36) {
  const L = h * lerp(1.9, 1.15, open)
  const Th = lerp(3.6 * Math.PI, 0.8, open)
  const q = lerp(7, 1.7, open) + 1
  const ds = L / n
  const pts = [[x, y, -Math.PI / 2 + lean]]
  let px = x
  let py = y
  for (let i = 1; i <= n; i++) {
    const t = (i - 0.5) / n
    const a = -Math.PI / 2 + lean + dir * Th * Math.pow(t, q)
    px += Math.cos(a) * ds
    py += Math.sin(a) * ds
    pts.push([px, py, a])
  }
  return pts
}

export function mass(k, x, y, r, o = {}) {
  const R = rng(k.seed, 'mass', x, y)
  const dark = o.dark ?? C.deep
  const lit = o.lit ?? [C.leaf, FRESH]
  k.sway({ root: [x, y], height: r * 1.6, amp: o.amp ?? 2, phase: R() }, () => {
    const b = blob(x, y - r * 0.22, r * 0.9, r * 0.3, R, { n: 8, wob: 0.22 })
    k.scribble(b, { color: dark, w: clamp(r * 0.3, 5, 16), p: 0.9, angle: -10 + 20 * R(), register: 0.3 })
    const n = o.n ?? 6 + Math.floor(R() * 3)
    const order = []
    for (let i = 0; i < n; i++) order.push(i)
    order.sort((a, b2) => Math.abs(b2 - (n - 1) / 2) - Math.abs(a - (n - 1) / 2))
    for (const i of order) {
      const t = n > 1 ? i / (n - 1) : 0.5
      const ang = -Math.PI / 2 + (t - 0.5) * 2.9 + (R() - 0.5) * 0.3
      const len = r * (1.1 + 0.5 * R()) * (1 - 0.3 * Math.abs(t - 0.5))
      const curl = (t - 0.5) * 2.4 + (R() - 0.5) * 0.4
      const edge = Math.abs(t - 0.5) > 0.3
      frond(k, x + (t - 0.5) * r * 0.4, y - r * 0.05, len, ang, { curl, R, colors: edge ? [dark] : [lit[i % lit.length]], zig: true, pairs: clamp(Math.round(len / 6), 5, 14), wide: 0.32, p: 0.9, w: clamp(r * 0.11, 3, 7), line: false })
    }
    if (o.curl) crozier(k, x + (R() - 0.5) * r * 0.6, y - r * 0.2, r * (0.6 + 0.3 * R()), { dir: R() < 0.5 ? -1 : 1, w: clamp(r * 0.1, 3, 6), ink: r > 30 ? 'light' : false })
  })
}

export function masses(k, x0, x1, y0, y1, o = {}) {
  const R = rng(k.seed, 'masses', x0, y0)
  const items = []
  const n = o.n ?? 60
  for (let i = 0; i < n; i++) items.push([lerp(x0, x1, R()), lerp(y0, y1, Math.pow(R(), o.pow ?? 1)), R()])
  items.sort((a, b) => a[1] - b[1])
  for (const [x, y, u] of items) {
    if (o.skip && o.skip(x, y)) continue
    const t = (y - y0) / (y1 - y0 || 1)
    const r = lerp(o.r0 ?? 12, o.r1 ?? 30, t) * (0.75 + 0.5 * R())
    const pal = u < 0.35 ? { dark: C.deep, lit: [C.leaf, FRESH] } : u < 0.7 ? { dark: C.pine, lit: [C.deep, C.leaf] } : { dark: C.moss, lit: [FRESH, C.leaf] }
    mass(k, x, y, r, { ...pal, amp: 1.5 + r * 0.06, curl: R() < (o.curls ?? 0.2) })
  }
}

export function youngRedwood(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'redwood', x, y)
  const tiers = o.tiers ?? Math.max(6, Math.round(h / 13))
  const wide = o.wide ?? 0.3
  k.sway({ root: [x, y], height: h, amp: o.amp ?? 2.5, phase: R() }, () => {
    k.wax([[x, y], [x + (R() - 0.5) * 3, y - h * 0.5], [x, y - h]], { color: C.umber, w: clamp(h * 0.045, 3, 7), p: 1, hand: 0.3 })
    const cone = [[x, y - h * 1.02], [x + h * wide * 0.55, y - h * 0.45], [x + h * wide, y - h * 0.16], [x, y - h * 0.1], [x - h * wide, y - h * 0.16], [x - h * wide * 0.55, y - h * 0.45]]
    k.scribble(dense(cone, true, 6), { color: o.dark ?? C.deep, w: clamp(h * 0.07, 4, 12), p: 0.85, angle: -60, register: 0.2 })
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1)
      const ty = y - h * (0.18 + 0.8 * t)
      const span = h * wide * (1 - 0.88 * t) + 3
      for (const side of [-1, 1]) {
        const tip = [x + side * span * (0.9 + 0.2 * R()), ty + span * (0.32 + 0.15 * R())]
        const mid = [x + side * span * 0.5, ty + span * 0.05]
        k.wax([[x, ty], mid, tip], { color: side < 0 ? (o.lit ?? '#A6C95C') : (i % 2 ? C.leaf : C.deep), w: clamp(h * 0.05, 3, 8) * (1 - 0.4 * t), p: 0.9 + 0.15 * R(), hand: 0.5 })
      }
    }
    if (h > 70) k.pen(arc(x, y - h * 0.5, h * wide * 0.7, Math.PI * 0.15, Math.PI * 0.75, 6, h * 0.42), { ink: 'light', w: 2, p: 0.45 })
  })
}
