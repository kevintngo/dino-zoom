import { C } from './palette.js'
import { rng, TAU, clamp, lerp } from '../engine/rng.js'
import { arc, blob, dense } from '../engine/geom.js'

export function curl(cx, cy, r, a0, turns, o = {}) {
  const pts = []
  const n = Math.max(8, Math.round(turns * 14))
  const dir = o.dir ?? 1
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = a0 + dir * t * turns * TAU
    const rr = r * (1 - t * (o.tight ?? 0.72))
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * (o.squash ?? 1)])
  }
  return pts
}

export function billow(k, x, y, r, R, o = {}) {
  const lit = o.lit ?? -2.3
  const sh = dense(blob(x, y, r, r * (o.sq ?? 0.88), R, { n: 9, wob: 0.16 }), true, 6)
  k.scribble(sh, { color: o.base ?? C.ivory, w: Math.max(8, r * 0.44), p: o.p ?? 1.1, gap: Math.max(5, r * 0.24), angle: o.angle ?? -24 + 48 * R(), register: 0, inset: 0.35, rows: 30, boil: o.boil ?? 0.16 })
  if (o.low) k.scribble(dense(blob(x + r * 0.08, y + r * 0.34, r * 0.8, r * 0.44, R, { n: 8, wob: 0.14 }), true, 6), { color: o.low, w: Math.max(6, r * 0.3), p: 0.55, angle: 4, register: 0.15, coverage: 0.9, boil: o.boil ?? 0.16 })
  if (o.under !== false) k.wax(arc(x + r * 0.04, y + r * 0.05, r * 0.84, lit + Math.PI - 0.9, lit + Math.PI + 0.85, 8, r * 0.76), { color: o.under ?? C.peach, w: Math.max(4, r * 0.2), p: o.up ?? 0.5, hand: 0.8, boil: o.boil ?? 0.16 })
  if (o.top !== false) k.wax(arc(x - r * 0.04, y - r * 0.06, r * 0.72, lit - 0.75, lit + 0.65, 7, r * 0.66), { color: o.top ?? C.butter, w: Math.max(4, r * 0.22), p: 0.9, hand: 0.8, boil: o.boil ?? 0.16 })
}

const BILLOWS = [
  [-72, 66, 44, 0],
  [2, 76, 46, 0],
  [74, 62, 42, 0],
  [-64, 8, 48, 1],
  [8, 14, 52, 1],
  [70, 4, 46, 1],
  [-32, -50, 46, 2],
  [36, -48, 46, 2],
  [0, -84, 32, 3]
]

export function dustVeil(k, at, r) {
  const R = rng('duel-veil')
  const [cx, cy] = at
  const ring = (rad, turns, dir, start, amp) => {
    const pts = []
    const n = Math.round(turns * 40)
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const a = start + dir * t * turns * TAU
      const base = rad * (1 - t * 0.94)
      const bump = 1 + amp * Math.sin(a * 6 + start) * (1 - t * 0.6)
      pts.push([cx + Math.cos(a) * base * bump, cy + Math.sin(a) * base * bump])
    }
    return pts
  }
  k.wax(ring(r + 10, 5.4, 1, R() * 6, 0.04), { color: C.sand, w: 32, p: 1.18, hand: 1.2, boil: 0.2 })
  k.wax(ring(r + 2, 4.6, -1, R() * 6, 0.05), { color: C.ivory, w: 28, p: 1.1, hand: 1.3, boil: 0.2 })
  k.wax(arc(cx, cy + r * 0.12, r * 0.86, 0.25, Math.PI - 0.25, 14, r * 0.78), { color: C.peach, w: 20, p: 0.5, hand: 1, boil: 0.2 })
  k.wax(arc(cx, cy + r * 0.2, r * 0.6, 0.4, Math.PI - 0.4, 10, r * 0.5), { color: C.peach, w: 18, p: 0.7, hand: 1, boil: 0.2 })
  for (const [dx, dy, br, row] of BILLOWS) {
    const low = row === 0
    billow(k, cx + dx, cy + dy, br, R, {
      base: low ? (dx < 0 ? C.sand : C.ivory) : C.ivory,
      low: low ? C.peach : row === 1 ? C.sand : null,
      top: row >= 2 ? C.butter : C.ivory,
      under: low ? C.clay : row === 1 ? C.sand : C.peach,
      up: low ? 0.42 : 0.4
    })
  }
  for (const [dx, dy, br] of [[-32, -50, 46], [0, -84, 32], [70, 4, 46]]) {
    const a0 = Math.PI * (1.02 + 0.14 * R())
    k.pen(arc(cx + dx, cy + dy, br * 0.95, a0, a0 + 0.9 + 0.5 * R(), 8, br * 0.86), { ink: 'light', w: 2.3, p: 0.55, hand: 0.5, boil: 0.3 })
  }
  for (const [dx, dy, rr, a, dir] of [
    [-14, -20, 12, 3.6, 1],
    [46, 36, 10, 4.2, -1]
  ])
    k.pen(curl(cx + dx, cy + dy, rr, a, 1.1, { dir, tight: 0.7 }), { ink: 'light', w: 2.3, p: 0.55, hand: 0.3, boil: 0.35 })
}

export function dustRim(k, at, r) {
  const R = rng('duel-rim')
  const [cx, cy] = at
  k.ellipse(cx, cy, r + 3, r + 3, { tool: 'wax', color: C.sand, w: 9, p: 1.0, n: 44 })
  k.ellipse(cx, cy, r + 1, r + 1, { tool: 'wax', color: C.ivory, w: 6, p: 0.95, n: 44 })
  const n = 15
  const tips = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (R() - 0.5) * 0.22
    const low = Math.sin(a) > 0.3
    const pr = (low ? 19 : 15) + 12 * R()
    const d = r + pr * 0.8
    tips.push([cx + Math.cos(a) * d * 1.02, cy + Math.sin(a) * d * (low ? 0.94 : 1), pr, a, low])
  }
  tips.sort((p, q) => (p[4] ? 1 : 0) - (q[4] ? 1 : 0))
  for (const [x, y, pr, a, low] of tips) {
    billow(k, x, y, pr, R, { base: low ? C.sand : C.ivory, low: low ? C.peach : null, under: low ? C.clay : C.sand, top: low ? C.ivory : C.butter, up: low ? 0.4 : 0.5 })
  }
  for (const [x, y, pr, a, low] of tips) {
    if (low) {
      if (R() < 0.5) k.pen(arc(x, y, pr * 0.9, a - 0.6, a + 0.5, 6, pr * 0.8), { ink: 'light', w: 2.2, p: 0.5, hand: 0.5, boil: 0.3 })
      continue
    }
    const a0 = a - 0.95 - 0.3 * R()
    k.pen(arc(x, y, pr * 0.98, a0, a0 + 1.4 + 0.5 * R(), 8, pr * 0.9), { ink: 'blue', w: 2.3, p: 0.55, hand: 0.5, boil: 0.3 })
    if (R() < 0.45) k.pen(curl(x + Math.cos(a) * pr * 0.15, y + Math.sin(a) * pr * 0.15, pr * 0.42, a + Math.PI + R(), 1.1, { dir: R() < 0.5 ? 1 : -1, tight: 0.7 }), { ink: 'light', w: 2.2, p: 0.55, hand: 0.3, boil: 0.35 })
  }
  for (let i = 0; i < 4; i++) {
    const a = -0.5 - i * 0.32 + (R() - 0.5) * 0.1
    const d0 = r + 26
    const pts = []
    for (let j = 0; j <= 6; j++) {
      const t = j / 6
      const d = d0 + t * (40 + 20 * R())
      const aa = a + t * 0.35
      pts.push([cx + Math.cos(aa) * d, cy + Math.sin(aa) * d - t * 10])
    }
    k.wax(pts, { color: i % 2 ? C.ivory : C.sand, w: 9 - i, p: 0.6, hand: 0.6, boil: 0.25 })
  }
  for (let i = 0; i < 22; i++) {
    const a = Math.PI * (0.92 + 1.16 * R())
    const d = r + 36 + R() * 34
    const x = cx + Math.cos(a) * d
    const y = cy + Math.sin(a) * d
    if (R() < 0.55) k.dot(x, y, 1.3 + R() * 1.6, { ink: R() < 0.6 ? 'sepia' : 'blue' })
    else {
      const ta = a + (R() - 0.5) * 0.6
      k.pen([[x, y], [x + Math.cos(ta) * (5 + 5 * R()), y + Math.sin(ta) * (5 + 5 * R())]], { ink: 'light', w: 2.1, p: 0.55, hand: 0.2 })
    }
  }
}
