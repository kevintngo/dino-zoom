import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { dense, arc, blob } from '../engine/geom.js'
import { coat, tint } from './beast.js'
import { spiral } from './paint.js'

export const BLUSH = '#F8D3C7'
export const SPRING = '#A9CD6C'
const DEG = 180 / Math.PI
const LIGHT = [-0.42, -0.9]
const LIGHT_A = Math.atan2(LIGHT[1], LIGHT[0])

export function petalShape(cx, cy, ang, r0, r1, hw, o = {}) {
  const n = o.n ?? 14
  const ca = Math.cos(ang)
  const sa = Math.sin(ang)
  const len = r1 - r0
  const pw = o.pow ?? 1.25
  const point = o.point ?? 0.72
  const base = o.base ?? 0.34
  const bend = o.bend ?? 0
  const at = (t, v = 0) => {
    const r = r0 + len * t
    const bulge = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(t), pw))), point)
    const w = hw * (bulge + base * (1 - t) * (1 - bulge))
    const side = bend * len * t * t + v * w
    return [cx + ca * r - sa * side, cy + sa * r + ca * side]
  }
  const left = []
  const right = []
  const axis = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    left.push(at(t, -1))
    right.push(at(t, 1))
    axis.push(at(t, 0))
  }
  const poly = [...left, ...right.slice(0, n).reverse()]
  const band = (t0, t1, v0, v1, m = 8) => {
    const a = []
    const b = []
    for (let i = 0; i <= m; i++) {
      const t = lerp(t0, t1, i / m)
      a.push(at(t, v0))
      b.push(at(t, v1))
    }
    return [...a, ...b.reverse()]
  }
  const line = (t0, t1, v, m = 8) => {
    const a = []
    for (let i = 0; i <= m; i++) a.push(at(lerp(t0, t1, i / m), v))
    return a
  }
  return { cx, cy, ang, r0, r1, hw, len, at, left, right, axis, poly, band, line }
}

export function petal(k, sh, o = {}) {
  const R = o.R ?? rng(k.seed, 'petal', Math.round(sh.cx + sh.ang * 100), Math.round(sh.r1 + sh.cy))
  const deg = sh.ang * DEG
  const w = o.w ?? clamp(sh.hw * 0.2, 3.6, 13)
  const sd = o.side ?? 1
  coat(k, sh.poly, { color: o.color ?? C.ivory, w, angle: deg + (o.grain ?? 7) })
  if (o.blushP !== 0) tint(k, sh.band(0, o.blushTo ?? 0.58, -0.74, 0.74), o.blush ?? BLUSH, { w: w * 0.85, p: o.blushP ?? 0.75, angle: deg + 3, register: 0.15 })
  if (o.roseP !== 0) tint(k, sh.band(0, o.roseTo ?? 0.36, -0.6, 0.6), o.rose ?? C.rose, { w: w * 0.7, p: o.roseP ?? 0.5, angle: deg - 4, register: 0.15, coverage: 0.9 })
  if (o.shade) tint(k, sh.band(0.04, 0.94, sd * 0.42, sd * 0.97), o.shade, { w: w * 0.62, p: o.shadeP ?? 0.55, angle: deg + 2, register: 0.1 })
  const n = o.streaks ?? 0
  for (let i = 0; i < n; i++) {
    const v = lerp(-0.62, 0.62, (i + 0.5) / n) + (R() - 0.5) * 0.12
    k.wax(sh.line(0.02, 0.34 + 0.34 * R(), v, 6), { color: R.pick([C.rose, C.rose, C.peach]), w: Math.max(2.4, w * 0.3), p: 0.42 + 0.3 * R(), hand: 0.5 })
  }
  if (o.lip) tint(k, sh.band(0.84, 0.99, -0.9, 0.9, 5), o.lip, { w: Math.max(3, w * 0.5), p: o.lipP ?? 0.55, angle: deg + 90, register: 0 })
  if (o.pen === false) return
  const lp = o.lp ?? 0.6
  const lw = o.lw ?? 2.4
  const from = o.from ?? 1
  k.pen(sh.left.slice(from), { ink: o.ink ?? 'blue', w: lw, p: lp, hand: 0.8 })
  k.pen(sh.right.slice(from), { ink: o.ink ?? 'blue', w: lw, p: lp * 0.95, hand: 0.8 })
  if (o.veins !== false && sh.len > 30) {
    const vp = o.vp ?? 0.42
    k.pen(sh.line(0.1, 0.7 + 0.12 * R(), 0.02, 6), { ink: 'light', w: 2.1, p: vp * 1.25, hand: 0.7 })
    const m = o.veins ?? 2
    for (let j = 0; j < m; j++) {
      for (const side of [-1, 1]) {
        const t0 = 0.16 + (0.44 * (j + R() * 0.5)) / m
        k.pen([sh.at(t0, side * 0.05), sh.at(t0 + 0.14, side * 0.4), sh.at(t0 + 0.26, side * 0.74)], { ink: 'light', w: 2, p: vp, hand: 0.6 })
      }
    }
  }
  if (o.hatch) k.hatch(sh.band(0.06, 0.52, sd * 0.5, sd * 0.96, 6), { angle: deg + 64, gap: o.hatchGap ?? 6, p: 0.34, w: 2, ink: 'blue', len: 22, coverage: 0.85 })
}

export function leaf(k, x, y, ang, len, wid, o = {}) {
  const sh = petalShape(x, y, ang, 0, len, wid, { pow: 0.92, point: 0.85, base: 0.04, bend: o.bend ?? 0, n: 12 })
  const deg = ang * DEG
  const nx = -Math.sin(ang)
  const ny = Math.cos(ang)
  const lit = nx * LIGHT[0] + ny * LIGHT[1] > 0 ? 1 : -1
  const w = clamp(wid * 0.36, 3.6, 12)
  coat(k, sh.poly, { color: o.color ?? C.deep, w, angle: deg + 9 })
  tint(k, sh.band(0.02, 0.98, -lit * 0.02, -lit * 0.98), o.dark ?? C.pine, { w: w * 0.8, p: 0.9, angle: deg - 5, register: 0.1 })
  if (o.light !== null && wid > 5) k.wax(sh.line(0.14, 0.84, lit * 0.5, 6), { color: o.light ?? C.leaf, w: clamp(wid * 0.3, 2.6, 9), p: 0.75, hand: 0.5 })
  if (o.glint && wid > 9) k.wax(sh.line(0.24, 0.6, lit * 0.62, 5), { color: SPRING, w: clamp(wid * 0.12, 2.4, 4.5), p: 0.8, hand: 0.5 })
  if (o.pen === false) return sh
  k.wax(sh.line(0, 0.94, 0, 6), { color: o.rib ?? C.moss, w: clamp(wid * 0.1, 2, 3.4), p: 0.9, hand: 0.5 })
  k.pen(sh.line(0.02, 0.9, 0.03, 6), { ink: 'blue', w: 2.2, p: 0.5, hand: 0.6 })
  if (len > 60) {
    const m = len > 130 ? 5 : 3
    for (let j = 1; j <= m; j++) {
      const t = (j / (m + 1.5)) * 0.9
      for (const side of [-1, 1]) k.pen([sh.at(t, 0), sh.at(t + 0.1, side * 0.5), sh.at(t + 0.16, side * 0.82)], { ink: 'blue', w: 2, p: 0.34, hand: 0.4 })
    }
  }
  k.pen((lit > 0 ? sh.left : sh.right).slice(1), { ink: 'blue', w: 2.3, p: 0.5, hand: 0.7 })
  return sh
}

export function bud(k, x, y, ang, len, o = {}) {
  const wid = len * 0.3
  const a = petalShape(x, y, ang - 0.12, 0, len, wid, { pow: 1.05, point: 0.8, base: 0.5, n: 10 })
  const b = petalShape(x, y, ang + 0.16, 0, len * 0.9, wid * 0.8, { pow: 1.0, point: 0.8, base: 0.5, n: 10, bend: 0.1 })
  petal(k, a, { blushTo: 0.9, roseTo: 0.6, roseP: 0.6, veins: false, lw: 2.3, from: 0, w: clamp(wid * 0.4, 3.4, 9) })
  petal(k, b, { blushTo: 0.95, roseTo: 0.7, roseP: 0.7, veins: false, lw: 2.3, from: 0, shade: C.peach, shadeP: 0.5, w: clamp(wid * 0.4, 3.4, 9) })
  const c0 = petalShape(x, y, ang - 0.5, -len * 0.04, len * 0.42, wid * 0.62, { pow: 0.9, point: 0.9, base: 0.6, n: 8 })
  const c1 = petalShape(x, y, ang + 0.55, -len * 0.04, len * 0.36, wid * 0.56, { pow: 0.9, point: 0.9, base: 0.6, n: 8 })
  for (const c of [c0, c1]) {
    coat(k, c.poly, { color: o.calyx ?? C.moss, w: clamp(wid * 0.3, 3.2, 7), angle: ang * DEG })
    tint(k, c.band(0, 0.9, 0, 0.9), C.deep, { w: clamp(wid * 0.24, 3, 6), p: 0.7, angle: ang * DEG + 8, register: 0 })
    k.pen(c.left, { ink: 'blue', w: 2.2, p: 0.5 })
    k.pen(c.right, { ink: 'blue', w: 2.2, p: 0.5 })
  }
}

export function cupBloom(k, x, y, r, o = {}) {
  const R = rng(k.seed, 'cup', Math.round(x), Math.round(y))
  const a = o.ang ?? -Math.PI / 2
  const open = o.open ?? 0.55
  const col = o.color ?? C.ivory
  const blush = o.blush ?? BLUSH
  const rose = o.rose ?? C.rose
  if (r < 9) {
    for (const u of [-1, 1, 0]) {
      const aa = a + u * open * 0.8
      k.wax([[x, y], [x + Math.cos(aa) * r * 0.9, y + Math.sin(aa) * r * 0.9], [x + Math.cos(aa + u * 0.2) * r * 1.6, y + Math.sin(aa + u * 0.2) * r * 1.6]], { color: col, w: r * 0.85, p: 1.15, hand: 0.3 })
    }
    k.wax([[x - r * 0.3, y - r * 0.1], [x + r * 0.3, y - r * 0.25]], { color: rose, w: r * 0.7, p: 0.7, hand: 0.2 })
    if (r > 5 && o.pen !== false) k.pen([[x + Math.cos(a - open) * r * 1.5, y + Math.sin(a - open) * r * 1.5], [x - r * 0.2, y + r * 0.2], [x + r * 0.3, y + r * 0.15], [x + Math.cos(a + open) * r * 1.5, y + Math.sin(a + open) * r * 1.5]], { ink: 'blue', w: 2.1, p: 0.45, hand: 0.5 })
    return
  }
  const big = r > 24
  const P = (ang, len, hw, q = {}) => petalShape(x, y, ang, 0, len, hw, { pow: 1.3, base: 0.3, n: big ? 12 : 8, ...q })
  const st = { color: col, blush, rose, pen: o.pen !== false, ink: o.ink, veins: big ? 1 : false, lw: big ? 2.3 : 2.1, lp: o.lp ?? (big ? 0.58 : 0.5), w: clamp(r * 0.17, 3.4, 9), streaks: big ? 3 : 0, from: 0, R }
  const cool = big ? C.mist : C.peach
  petal(k, P(a - open * 0.95, r * 1.5, r * 0.42, { bend: -0.1 }), { ...st, shade: cool, shadeP: 0.5, side: 1 })
  petal(k, P(a + open * 0.95, r * 1.5, r * 0.42, { bend: 0.1 }), { ...st, shade: cool, shadeP: 0.45, side: -1 })
  petal(k, P(a + 0.03, r * 1.74, r * 0.5), { ...st, roseP: 0.3 })
  if (r > 12) {
    for (let i = 0; i < 6; i++) {
      const aa = a + (i - 2.5) * 0.15
      k.wax([[x + Math.cos(aa) * r * 0.7, y + Math.sin(aa) * r * 0.7], [x + Math.cos(aa) * r * (1.02 + 0.1 * R()), y + Math.sin(aa) * r * (1.02 + 0.1 * R())]], { color: i % 2 ? C.marigold : C.butter, w: clamp(r * 0.09, 2.6, 5), p: 1.1, hand: 0.3 })
    }
  }
  petal(k, P(a - open * 0.56, r * 1.3, r * 0.46, { bend: -0.14 }), { ...st, roseTo: 0.5, roseP: 0.6, blushTo: 0.8 })
  petal(k, P(a + open * 0.56, r * 1.3, r * 0.46, { bend: 0.14 }), { ...st, roseTo: 0.5, roseP: 0.6, blushTo: 0.8, shade: cool, shadeP: 0.5, side: 1 })
  petal(k, P(a + 0.05, r * 1.1, r * 0.52), { ...st, roseTo: 0.62, roseP: 0.7, blushTo: 0.92, hatch: big, side: 1 })
  for (const u of [-1, 0, 1]) {
    const aa = a + u * 0.7
    const c = petalShape(x - Math.cos(a) * r * 0.08, y - Math.sin(a) * r * 0.08, aa, 0, r * 0.42, r * 0.17, { pow: 0.9, point: 0.9, base: 0.6, n: 6 })
    coat(k, c.poly, { color: C.moss, w: clamp(r * 0.1, 3, 6), angle: aa * DEG })
    if (st.pen) k.pen([...c.left, ...c.right.slice().reverse()], { ink: o.ink === 'sepia' ? 'sepia' : 'blue', w: 2.1, p: o.ink === 'sepia' ? 0.4 : 0.45 })
  }
}

export function smallFlower(k, x, y, r, col, R, o = {}) {
  if (r < 3.6) {
    k.wax([[x - r * 0.6, y + (R() - 0.5) * r], [x + r * 0.6, y + (R() - 0.5) * r]], { color: col, w: r * 1.5, p: 1.1, hand: 0 })
    return
  }
  const n = o.n ?? 5
  const a0 = R() * TAU
  const sq = o.squash ?? 0.7
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU + (R() - 0.5) * 0.3
    k.wax([[x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25 * sq], [x + Math.cos(a) * r, y + Math.sin(a) * r * sq]], { color: col, w: r * 0.72, p: 1.12, hand: 0.2 })
  }
  k.dot(x, y, Math.max(1.6, r * 0.3), { tool: 'wax', color: o.heart ?? C.marigold, p: 1.1 })
  if (r > 5.5 && o.pen !== false) k.dot(x + 0.4, y + 0.3, Math.max(1, r * 0.12), { ink: 'sepia' })
  if (r > 8 && o.pen !== false) {
    const pts = []
    for (let i = 0; i <= n * 4; i++) {
      const a = a0 + (i / (n * 4)) * TAU
      const rr = r * (1.06 - 0.3 * Math.abs(Math.sin((a - a0) * n * 0.5 + Math.PI / 2)))
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * sq])
    }
    k.pen(pts.slice(0, Math.round(pts.length * (0.5 + 0.4 * R()))), { ink: col === C.ivory || col === '#FFFDF5' ? 'blue' : 'sepia', w: 2, p: 0.4, hand: 0.6 })
  }
}

export function stemFlower(k, x, y, h, r, col, R, o = {}) {
  const lean = (o.lean ?? 0) + (R() - 0.5) * 0.3
  const top = [x + Math.sin(lean) * h, y - Math.cos(lean) * h]
  const mid = [x + Math.sin(lean * 0.4) * h * 0.5, y - h * 0.52]
  k.wax([[x, y], mid, top], { color: o.stem ?? C.deep, w: clamp(h * 0.05, 2.2, 3.6), p: 0.95, hand: 0.5 })
  if (h > 16) {
    const s = R.sign()
    k.wax([mid, [mid[0] + s * h * 0.16, mid[1] - h * 0.1], [mid[0] + s * h * 0.26, mid[1] - h * 0.02]], { color: o.leaf ?? C.leaf, w: clamp(h * 0.08, 2.6, 5), p: 0.9, hand: 0.4 })
  }
  if (o.cup) cupBloom(k, top[0], top[1] + r * 0.3, r, { ang: -Math.PI / 2 + lean, color: col, pen: o.pen, blush: o.blush, rose: o.rose })
  else smallFlower(k, top[0], top[1], r, col, R, o)
  return top
}

export function clump(k, x, y, o = {}) {
  const R = rng(k.seed, 'clump', Math.round(x), Math.round(y))
  const n = o.n ?? 6
  const h = o.h ?? 26
  const r = o.r ?? 7
  const spread = o.spread ?? h * 0.9
  const colors = o.colors ?? [C.ivory]
  k.sway({ root: [x, y], height: h * 1.3, amp: o.amp ?? 3, phase: R() }, () => {
    for (let i = 0; i < (o.blades ?? n + 2); i++) {
      const bx = x + (R() - 0.5) * spread * 1.3
      const bh = h * (0.4 + 0.5 * R())
      const l = (R() - 0.5) * 0.8
      k.wax([[bx, y + R() * 3], [bx + Math.sin(l) * bh * 0.5, y - bh * 0.6], [bx + Math.sin(l) * bh, y - bh]], { color: R.pick(o.grass ?? [C.deep, C.leaf, C.deep]), w: 2.6 + R() * 2, p: 0.75 + 0.25 * R(), hand: 0.5 })
    }
    const order = []
    for (let i = 0; i < n; i++) order.push([x + (i / Math.max(1, n - 1) - 0.5) * spread + (R() - 0.5) * spread * 0.3, y + (R() - 0.5) * 6, h * (0.6 + 0.5 * R())])
    order.sort((a, b) => b[2] - a[2])
    const tops = []
    for (const [fx, fy, fh] of order) tops.push(stemFlower(k, fx, fy, fh, r * (0.8 + 0.4 * R()), R.pick(colors), R, { lean: ((fx - x) / spread) * 0.5, heart: o.heart, cup: o.cup, pen: o.pen, n: o.petals, squash: o.squash }))
    if (o.after) o.after(tops)
  })
}

export function drift(k, cx, cy, rx, ry, n, o = {}) {
  const R = rng(k.seed, 'drift', Math.round(cx), Math.round(cy), n)
  const colors = o.colors ?? [C.ivory]
  const size = o.size ?? 4
  for (let i = 0; i < n; i++) {
    const a = R() * TAU
    const d = (R() + R()) * 0.62
    const x = cx + Math.cos(a) * rx * d
    const y = cy + Math.sin(a) * ry * d
    const s = size * (0.7 + 0.6 * R()) * (o.grow ? 1 + (y - cy) * o.grow : 1)
    const col = R.pick(colors)
    if (o.stems && R() < o.stems) k.wax([[x, y], [x + (R() - 0.5) * 2, y + s * 1.6 + R() * 3]], { color: C.deep, w: 2, p: 0.7, hand: 0.2 })
    if (s < 3.6 || o.dabs) k.wax([[x - s * 0.8, y], [x + s * 0.8, y + (R() - 0.5) * s * 0.4]], { color: col, w: s * 1.1, p: 1.05 + 0.1 * R(), hand: 0.1 })
    else smallFlower(k, x, y, s, col, R, { heart: o.heart, pen: s > 6.5, squash: 0.6 })
  }
}

export function tuft(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'tuft', Math.round(x), Math.round(y))
  const n = o.n ?? 7
  const colors = o.colors ?? [C.deep, C.leaf, SPRING]
  k.sway({ root: [x, y], height: h, amp: o.amp ?? 4, phase: R() }, () => {
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) - 0.5 : 0
      const lean = u * (o.spread ?? 1.3) + (R() - 0.5) * 0.3
      const len = h * (0.55 + 0.5 * R()) * (1 - 0.3 * Math.abs(u))
      const base = [x + u * h * 0.3, y]
      const tip = [base[0] + Math.sin(lean) * len + Math.sign(lean) * len * 0.1, y - Math.cos(lean) * len]
      const mid = [base[0] + Math.sin(lean * 0.45) * len * 0.55, y - len * 0.6]
      k.wax([base, mid, tip], { color: R.pick(colors), w: clamp(h * 0.07, 2.6, 9) * (0.7 + 0.6 * R()), p: 0.82 + 0.2 * R(), hand: 0.5 })
      if (o.pen && R() < 0.2) k.pen([base, mid, tip], { ink: o.pen, w: 2.2, p: 0.45, hand: 0.5 })
    }
  })
}

export function lily(k, x, y, s, R, o = {}) {
  const rx = 9 * s * (0.8 + 0.4 * R())
  const ry = rx * 0.34
  const pad = []
  const a0 = R() * TAU
  for (let i = 0; i <= 12; i++) {
    const a = a0 + 0.35 + (i / 12) * (TAU - 0.7)
    pad.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry])
  }
  k.scribble([[x, y], ...pad], { color: R() < 0.6 ? C.deep : C.leaf, w: Math.max(3, ry * 1.1), p: 1.1, angle: 2, register: 0, gap: 2.6, inset: 0.4 })
  k.wax([[x - rx * 0.6, y - ry * 0.3], [x + rx * 0.2, y - ry * 0.45]], { color: SPRING, w: Math.max(2, ry * 0.5), p: 0.8, hand: 0.2 })
  if (s > 1.1) k.pen(pad, { ink: 'blue', w: 2, p: 0.4, hand: 0.4 })
  if (!o.bloom) return
  const r = 5.4 * s
  const bx = x + (R() - 0.5) * rx * 0.6
  const by = y - ry * 0.4
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.5
    k.wax([[bx, by], [bx + Math.cos(a) * r, by + Math.sin(a) * r * 0.8]], { color: i % 2 ? o.color ?? C.ivory : BLUSH, w: Math.max(2.4, r * 0.5), p: 1.15, hand: 0.1 })
  }
  k.dot(bx, by - r * 0.2, Math.max(1.4, r * 0.24), { tool: 'wax', color: C.butter, p: 1.1 })
}

export function blossomTree(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'btree', Math.round(x), Math.round(y))
  const colors = o.colors ?? [C.deep, C.pine, C.leaf]
  const tw = clamp(h * 0.05, 2.6, 12)
  const lean = (R() - 0.5) * h * 0.1
  const cx = x + lean
  const cy = y - h * 0.66
  k.sway({ root: [x, y], height: h, amp: o.amp ?? 2, phase: R() }, () => {
    k.wax([[x, y], [x + lean * 0.3, y - h * 0.3], [cx, y - h * 0.56]], { color: o.trunk ?? C.bark, w: tw * 1.5, p: 0.95, hand: 0.5 })
    for (const s of [-1, 1]) k.wax([[x + lean * 0.3, y - h * 0.32], [cx + s * h * 0.14, y - h * 0.5], [cx + s * h * 0.24, y - h * 0.66]], { color: o.trunk ?? C.bark, w: tw * 0.8, p: 0.9, hand: 0.5 })
    const n = o.n ?? 7
    const lobes = []
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R() * 0.5
      const d = i === 0 ? 0 : 0.55 + 0.3 * R()
      lobes.push([cx + Math.cos(a) * h * 0.26 * d, cy + Math.sin(a) * h * 0.2 * d, h * (0.15 + 0.07 * R())])
    }
    lobes.sort((a, b) => b[1] - a[1])
    lobes.forEach(([px, py, pr], i) => {
      k.scribble(dense(blob(px, py, pr, pr * 0.84, R, { n: 8, wob: 0.16 }), true, 8), { color: colors[i % colors.length], w: clamp(pr * 0.44, 5, 20), p: o.p ?? 0.95, angle: -30 + 60 * R(), register: 0.4 })
    })
    for (const [px, py, pr] of lobes) {
      k.wax(arc(px, py, pr * 0.86, Math.PI * 1.08, Math.PI * 1.55, 5, pr * 0.74), { color: o.rim ?? SPRING, w: clamp(h * 0.035, 2.4, 6), p: 0.7, hand: 0.6 })
      if (o.line && R() < 0.6) k.pen(arc(px, py, pr * 0.98, Math.PI * (1.5 + 0.1 * R()), Math.PI * (2.1 + 0.2 * R()), 6, pr * 0.84), { ink: o.line, w: 2.3, p: 0.42 })
    }
    const f = o.flowers ?? Math.round(8 + h / 6)
    const bl = o.blossom ?? [C.ivory, C.ivory, BLUSH]
    const fs = clamp(h * 0.03, 2.6, 8)
    for (let i = 0; i < f; i++) {
      const [px, py, pr] = lobes[i % lobes.length]
      const a = R() * TAU
      const d = Math.sqrt(R()) * 0.95
      const fx = px + Math.cos(a) * pr * d
      const fy = py + Math.sin(a) * pr * d * 0.84
      if (fs < 4.5) k.wax([[fx - fs * 0.6, fy], [fx + fs * 0.6, fy - fs * 0.2]], { color: R.pick(bl), w: fs * 1.3, p: 1.12, hand: 0.1 })
      else cupBloom(k, fx, fy + fs * 0.4, fs, { color: R.pick(bl), ang: -Math.PI / 2 + (R() - 0.5) * 0.9, pen: false })
    }
  })
}

export function heroPetals(k, at, R) {
  const Rn = rng('flowers-hero')
  const [cx, cy] = at
  const whorl = (n, off, r0, r1, hw) => {
    const out = []
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + off + (i / n) * TAU + (Rn() - 0.5) * 0.16
      const up = -Math.sin(a)
      out.push(petalShape(cx, cy, a, R * r0, R * (r1 + 0.1 * up) * (0.95 + 0.1 * Rn()), R * hw * (0.92 + 0.16 * Rn()), { bend: (Rn() - 0.5) * 0.18, pow: 1.14 + 0.16 * Rn(), point: 0.66 + 0.1 * Rn(), n: 22 }))
    }
    return out
  }
  const outer = whorl(6, 0.4, 0.7, 2.0, 0.72)
  const inner = whorl(6, 0.4 + TAU / 12, 0.76, 1.6, 0.56)
  const facing = (sh) => Math.cos(sh.ang) * LIGHT[0] + Math.sin(sh.ang) * LIGHT[1]
  const cast = (sh, t0, t1, p) => {
    for (const side of [-1, 1]) {
      const nx = -Math.sin(sh.ang) * side
      const ny = Math.cos(sh.ang) * side
      const d = -(nx * LIGHT[0] + ny * LIGHT[1])
      if (d < 0.1) continue
      k.scribble(sh.band(t0, t1, side * 0.9, side * (1.06 + 0.14 * d), 8), { color: C.peach, w: 6, p: p * (0.5 + 0.5 * d), angle: sh.ang * DEG + 4, register: 0, gap: 4 })
      k.scribble(sh.band(t0, t1 * 0.9, side * 0.94, side * (1.03 + 0.08 * d), 8), { color: C.mist, w: 4.5, p: p * (0.4 + 0.5 * d), angle: sh.ang * DEG - 4, register: 0, gap: 3.6 })
    }
  }
  const paint = (sh, i, o) => {
    const f = facing(sh)
    const dark = clamp(f * 0.8 + 0.2)
    petal(k, sh, {
      R: Rn,
      w: o.w,
      blushTo: o.blushTo,
      blushP: 0.62 + 0.25 * dark,
      roseTo: o.roseTo,
      roseP: 0.3 + 0.25 * dark,
      shade: C.peach,
      shadeP: 0.22 + 0.3 * dark,
      side: 1,
      streaks: o.streaks,
      veins: 2,
      vp: 0.34,
      lw: 2.6,
      lp: 0.66,
      hatch: true,
      hatchGap: 7
    })
    if (f < 0.1) k.pen(sh.line(0.5, 0.84, -0.5, 5), { ink: 'white', w: 4.5, p: 0.9, hand: 0.6 })
  }
  outer.forEach((sh, i) => {
    if (i > 0) cast(sh, 0.12, 0.6, 0.7)
    paint(sh, i, { w: 13, blushTo: 0.5, roseTo: 0.28, streaks: 6 })
  })
  cast(outer[0], 0.12, 0.4, 0.7)
  inner.forEach((sh, i) => {
    cast(sh, 0.1, 0.84, 0.9)
    paint(sh, i + 1, { w: 12, blushTo: 0.64, roseTo: 0.4, streaks: 7 })
  })
  k.wax(arc(cx, cy, R + 9, LIGHT_A - 1.5, LIGHT_A + 1.5, 20), { color: C.rose, w: 13, p: 0.5, hand: 0.8 })
  k.wax(arc(cx, cy, R + 22, LIGHT_A - 1.2, LIGHT_A + 1.2, 16), { color: C.peach, w: 9, p: 0.42, hand: 0.8 })
  k.wax(arc(cx, cy, R + 8, LIGHT_A + Math.PI - 1.1, LIGHT_A + Math.PI + 1.1, 16), { color: C.butter, w: 10, p: 0.55, hand: 0.8 })
  for (let i = 0; i < 30; i++) {
    const a = LIGHT_A - 1.4 + (2.8 * (i + Rn() * 0.6)) / 30
    const l = 8 + 14 * Rn() * (1 - Math.abs(a - LIGHT_A) / 1.6)
    k.pen([[cx + Math.cos(a) * (R + 14), cy + Math.sin(a) * (R + 14)], [cx + Math.cos(a + 0.02) * (R + 14 + l), cy + Math.sin(a + 0.02) * (R + 14 + l)]], { ink: 'blue', w: 2, p: 0.34, hand: 0.3 })
  }
  return { outer, inner }
}

function stamen(k, cx, cy, a, r0, r1, Rn, o = {}) {
  const sw = o.swirl ?? 0.1
  const a1 = a + sw * (0.5 + Rn())
  const am = a + sw * 0.3
  const rm = lerp(r0, r1, 0.5)
  const lit = 0.5 + 0.5 * Math.cos(a - LIGHT_A)
  const col = o.color ?? (Rn() < lit * 0.7 + 0.12 ? (Rn() < 0.16 ? C.ivory : C.butter) : Rn() < 0.74 ? C.marigold : C.tangerine)
  k.wax([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(am) * rm, cy + Math.sin(am) * rm], [cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1]], { color: col, w: o.w ?? 4.6, p: 1.0 + 0.15 * Rn(), hand: 0.5, boil: o.boil ?? 0.3 })
  return [cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1, a1, lit]
}

export function heroVeil(k, at, R) {
  const Rn = rng('flowers-veil')
  const [cx, cy] = at
  const b = { boil: 0.26 }
  k.wax(spiral(cx, cy, R + 3, 5.4, { inward: true, core: 0.05, start: 1.1 }), { color: C.butter, w: 32, p: 1.12, hand: 1.3, ...b })
  k.wax(spiral(cx, cy, R - 8, 3.6, { inward: true, core: 0.2, start: 3.6, dir: -1 }), { color: C.marigold, w: 20, p: 0.9, hand: 1.4, ...b })
  k.wax(arc(cx, cy, R - 14, LIGHT_A + Math.PI - 1.0, LIGHT_A + Math.PI + 1.0, 14), { color: C.tangerine, w: 16, p: 0.6, ...b })
  k.wax(arc(cx, cy, R - 36, LIGHT_A + Math.PI - 0.8, LIGHT_A + Math.PI + 0.8, 10), { color: C.tangerine, w: 11, p: 0.42, ...b })
  k.wax(arc(cx, cy, 40, LIGHT_A + Math.PI - 2.6, LIGHT_A + Math.PI + 2.6, 16), { color: C.clay, w: 10, p: 0.5, ...b })
  const rings = [
    [R - 30, R + 1, 58, 5.2],
    [R - 52, R - 16, 46, 5],
    [36, R - 38, 34, 4.6]
  ]
  for (const [r0, r1, n, w] of rings) {
    const tips = []
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU + (Rn() - 0.5) * 0.09 + r0
      tips.push(stamen(k, cx, cy, a, r0 + Rn() * 5, r1 - Rn() * 7, Rn, { w: w * (0.85 + 0.3 * Rn()) }))
    }
    for (const [x, y, a, lit] of tips) {
      const c = Math.cos(a + 1.1)
      const s = Math.sin(a + 1.1)
      const l = 3.6 + 2 * Rn()
      k.wax([[x - c * l, y - s * l], [x + c * 0.5, y + s * 0.5 - 1], [x + c * l, y + s * l]], { color: Rn() < lit * 0.6 + 0.2 ? C.butter : Rn() < 0.6 ? C.marigold : C.tangerine, w: 5.4 + 1.4 * Rn(), p: 1.12, hand: 0.4, boil: 0.3 })
      if (Rn() < 0.36) k.dot(x + c * 1.5, y + s * 1.5, 1.2 + 0.8 * Rn(), { ink: Rn() < 0.7 ? 'sepia' : 'blue', boil: 0.3 })
    }
    for (let j = 0; j < n / 3; j++) {
      const a = Rn() * TAU
      k.pen([[cx + Math.cos(a) * (r0 + 3), cy + Math.sin(a) * (r0 + 3)], [cx + Math.cos(a + 0.08) * (r1 - 6), cy + Math.sin(a + 0.08) * (r1 - 6)]], { ink: Rn() < 0.5 ? 'sepia' : 'blue', w: 2, p: 0.36, hand: 0.4, boil: 0.3 })
    }
  }
  k.wax(spiral(cx, cy, 34, 3.6, { inward: true, core: 0.08, start: 2 }), { color: C.moss, w: 11, p: 1.12, hand: 1, ...b })
  k.wax(spiral(cx - 3, cy - 4, 22, 2.4, { inward: true, core: 0.1, start: 0.4 }), { color: SPRING, w: 7, p: 0.95, hand: 1, ...b })
  k.wax(arc(cx, cy, 28, LIGHT_A + Math.PI - 0.9, LIGHT_A + Math.PI + 0.9, 8), { color: C.deep, w: 6, p: 0.6, ...b })
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4
    const r = 4 + i * 1.12
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r
    k.pen(arc(x, y, 3 + r * 0.03, a - 1.5, a + 1.5, 4), { ink: 'blue', w: 2, p: 0.5, hand: 0.2, boil: 0.3 })
    if (i % 3 === 0) k.dot(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 1.3, { tool: 'wax', color: C.butter, p: 1.1, boil: 0.3 })
  }
  k.pen([[cx - 11, cy - 13], [cx - 5, cy - 17]], { ink: 'white', w: 4, p: 1, hand: 0, boil: 0.2 })
}

export function heroRim(k, at, R) {
  const Rn = rng('flowers-rim')
  const [cx, cy] = at
  k.ellipse(cx, cy, R + 3, R + 3, { tool: 'wax', color: C.marigold, w: 7, p: 0.85, n: 44 })
  const N = 76
  for (let j = 0; j < N; j++) {
    const a = (j / N) * TAU + (Rn() - 0.5) * 0.06
    const [ax, ay, a1, lit] = stamen(k, cx, cy, a, R - 6, R + 6 + 13 * Rn(), Rn, { w: 3.6 + 1.6 * Rn(), swirl: 0.05, boil: 0.22 })
    const c = Math.cos(a1 + 1.2)
    const s = Math.sin(a1 + 1.2)
    k.wax([[ax - c * 3.4, ay - s * 3.4], [ax + c * 3.4, ay + s * 3.4]], { color: Rn() < 0.5 * lit + 0.15 ? C.butter : Rn() < 0.7 ? C.marigold : C.tangerine, w: 5 + Rn(), p: 1.1, hand: 0.3 })
    if (j % 4 === 0) k.pen([[cx + Math.cos(a) * (R - 3), cy + Math.sin(a) * (R - 3)], [ax, ay]], { ink: 'sepia', w: 2, p: 0.4, hand: 0.2 })
    if (Rn() < 0.3) k.dot(ax, ay, 1.2 + 0.6 * Rn(), { ink: 'sepia' })
  }
  const lips = []
  for (const [a, len, hw] of [[0.42, 54, 50], [1.5, 48, 54], [2.6, 56, 50]]) {
    const sh = petalShape(cx, cy, a, R - 6, R + len, hw, { pow: 0.9, point: 0.8, base: 0.94, n: 14, bend: (Rn() - 0.5) * 0.2 })
    k.scribble(sh.band(0.02, 0.5, 0.92, 1.1, 6), { color: C.peach, w: 6, p: 0.6, angle: a * DEG, register: 0, gap: 4 })
    petal(k, sh, { R: Rn, w: 9, blushTo: 0.9, blushP: 0.7, roseTo: 0.6, roseP: 0.32, streaks: 6, veins: 1, vp: 0.3, lw: 2.5, lp: 0.62, from: 0, shade: C.peach, shadeP: 0.3, side: 1 })
    k.pen([sh.at(0, -1), sh.at(0, -0.5), sh.at(0, 0), sh.at(0, 0.5), sh.at(0, 1)], { ink: 'blue', w: 2.5, p: 0.62, hand: 0.7 })
    k.pen([sh.at(0.07, -0.86), sh.at(0.08, 0), sh.at(0.07, 0.86)], { ink: 'light', w: 2.1, p: 0.5, hand: 0.7 })
    k.pen([sh.at(0.03, -0.7), sh.at(0.035, -0.1)], { ink: 'white', w: 3.4, p: 0.95, hand: 0.4 })
    lips.push(sh)
  }
  return lips
}

export function dewdrop(k, x, y, r) {
  const pts = []
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU
    pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9])
  }
  coat(k, pts, { color: '#FFFDF5', w: Math.max(3, r * 0.8), angle: 20, inset: 0 })
  k.wax(arc(x, y + r * 0.1, r * 0.55, 0.4, 2.6, 5), { color: C.mist, w: Math.max(2.4, r * 0.4), p: 0.8, hand: 0.3 })
  k.pen(pts, { closed: true, ink: 'blue', w: 2.1, p: 0.55 })
  k.pen([[x - r * 0.4, y - r * 0.25], [x - r * 0.1, y - r * 0.5]], { ink: 'white', w: Math.max(2.4, r * 0.4), p: 1, hand: 0 })
}
