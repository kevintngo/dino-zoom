import { C } from './palette.js'
import { rng, TAU, lerp, clamp } from '../engine/rng.js'
import { dense, blob, arc, ellipse } from '../engine/geom.js'
import { coat, tint } from './beast.js'
import { frond } from './plants.js'

export function rock(k, x, y, rx, ry, o = {}) {
  const R = rng(k.seed, 'rock', x, y)
  const colors = o.colors ?? ['#235A6E', C.navy, C.teal]
  const pts = blob(x, y, rx, ry, R, { n: o.n ?? 9, wob: o.wob ?? 0.16 }).map((p) => [p[0], Math.min(p[1], y + ry * 0.5)])
  const shape = dense(pts, true, 10)
  coat(k, shape, { color: colors[0], w: clamp(rx * 0.22, 8, 30), angle: o.angle ?? 24, inset: 2 })
  tint(k, shape, colors[1], { w: clamp(rx * 0.18, 7, 26), p: o.p ?? 0.6, angle: -34, coverage: 0.85 })
  if (colors[2]) {
    const lit = blob(x - rx * 0.24, y - ry * 0.42, rx * 0.56, ry * 0.36, R, { n: 7, wob: 0.2 })
    tint(k, dense(lit, true, 8), colors[2], { w: clamp(rx * 0.14, 6, 20), p: 0.6, angle: 12, coverage: 0.9 })
  }
  if (o.line !== false) {
    const top = shape.filter((p) => p[1] < y + ry * 0.1)
    let i = 0
    while (i < top.length - 3) {
      const run = 4 + Math.floor(R() * 7)
      const seg = top.slice(i, i + run)
      if (seg.length > 2 && Math.hypot(seg[0][0] - seg[seg.length - 1][0], seg[0][1] - seg[seg.length - 1][1]) < rx * 1.2) k.pen(seg, { ink: o.ink ?? 'blue', w: 2.6, p: 0.5 })
      i += run + 1 + Math.floor(R() * 3)
    }
    k.hatch(dense(blob(x + rx * 0.3, y + ry * 0.05, rx * 0.5, ry * 0.4, R, { n: 7, wob: 0.2 }), true, 8), { angle: 56, gap: 8, p: 0.34, w: 2.2, ink: o.ink ?? 'blue', len: 40, coverage: 0.8 })
  }
  return shape
}

export function branchCoral(k, x, y, s = 1, o = {}) {
  const R = rng(k.seed, 'branch', x, y)
  const colors = o.colors ?? [C.rose, C.peach]
  const tip = o.tip ?? C.ivory
  const depth = o.depth ?? 4
  const tips = []
  const grow = (px, py, ang, len, w, d) => {
    const bend = (R() - 0.5) * 0.5
    const mx = px + Math.cos(ang + bend * 0.5) * len * 0.5
    const my = py + Math.sin(ang + bend * 0.5) * len * 0.5
    const ex = px + Math.cos(ang + bend) * len
    const ey = py + Math.sin(ang + bend) * len
    k.wax([[px, py], [mx, my], [ex, ey]], { color: colors[d % colors.length], w, p: 1.05, hand: 0.5 })
    if (o.pen !== false && w > 5) k.pen([[px + w * 0.36, py], [mx + w * 0.36, my], [ex + w * 0.3, ey]], { ink: o.ink ?? 'blue', w: 2.2, p: 0.42, hand: 0.5 })
    if (d >= depth) {
      tips.push([ex, ey, w])
      return
    }
    const n = d === 0 ? 3 : R() < 0.35 ? 3 : 2
    for (let i = 0; i < n; i++) {
      const sp = n === 3 ? (i - 1) * 0.62 : (i - 0.5) * 0.9
      grow(ex, ey, ang + bend + sp + (R() - 0.5) * 0.3, len * (0.66 + 0.2 * R()), Math.max(2.8, w * 0.74), d + 1)
    }
  }
  k.sway({ root: [x, y], height: 110 * s, amp: o.amp ?? 2.5, phase: R() }, () => {
    grow(x, y, -Math.PI / 2 + (o.lean ?? 0), 34 * s, Math.max(4, 11 * s), 0)
    for (const [tx, ty, w] of tips) k.dot(tx, ty, Math.max(1.8, w * 0.5), { tool: 'wax', color: tip, p: 1.05 })
  })
}

export function fanCoral(k, x, y, s = 1, o = {}) {
  const R = rng(k.seed, 'fan', x, y)
  const color = o.color ?? C.tangerine
  const second = o.second ?? C.clay
  const r = 78 * s
  const lean = o.lean ?? 0
  const a0 = -Math.PI / 2 + lean - 1.05
  const a1 = -Math.PI / 2 + lean + 1.05
  k.sway({ root: [x, y], height: r * 1.2, amp: o.amp ?? 4, phase: R() }, () => {
    const n = o.n ?? 11
    const ribs = []
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const a = lerp(a0, a1, t) + (R() - 0.5) * 0.08
      const len = r * (0.72 + 0.28 * Math.sin(Math.PI * t)) * (0.9 + 0.2 * R())
      const mid = [x + Math.cos(a - 0.1 * (t - 0.5)) * len * 0.5, y + Math.sin(a - 0.1 * (t - 0.5)) * len * 0.5]
      const end = [x + Math.cos(a) * len, y + Math.sin(a) * len]
      k.wax([[x, y], mid, end], { color: i % 3 === 1 ? second : color, w: Math.max(3, 5.5 * s * (1 - 0.3 * Math.abs(t - 0.5))), p: 1.0, hand: 0.5 })
      ribs.push({ a, len })
      const m = 2 + Math.floor(R() * 2)
      for (let j = 0; j < m; j++) {
        const u = 0.4 + 0.5 * ((j + R() * 0.6) / m)
        const b = [x + Math.cos(a) * len * u, y + Math.sin(a) * len * u]
        const side = R.sign()
        const ba = a + side * (0.5 + 0.3 * R())
        const bl = len * (0.22 + 0.12 * R())
        k.wax([b, [b[0] + Math.cos(ba) * bl * 0.6, b[1] + Math.sin(ba) * bl * 0.6], [b[0] + Math.cos(a + side * 0.2) * bl, b[1] + Math.sin(a + side * 0.2) * bl]], { color: j % 2 ? color : second, w: Math.max(2.6, 3.2 * s), p: 0.9, hand: 0.5 })
      }
    }
    for (const q of [0.45, 0.72]) k.wax(arc(x, y, r * q, a0 + 0.1, a1 - 0.1, 10), { color: second, w: Math.max(2.4, 2.6 * s), p: 0.5, hand: 0.8 })
    if (o.pen !== false) {
      k.pen(ribs.map((rb, i) => [x + Math.cos(rb.a) * rb.len * 1.04, y + Math.sin(rb.a) * rb.len * 1.04]).slice(0, Math.ceil(n * 0.7)), { ink: o.ink ?? 'blue', w: 2.3, p: 0.42, hand: 1 })
      k.pen([[x - 3 * s, y + 6 * s], [x - 1 * s, y - 14 * s]], { ink: o.ink ?? 'blue', w: 2.4, p: 0.5 })
    }
    k.wax([[x, y + 8 * s], [x, y - 10 * s]], { color: second, w: Math.max(4, 8 * s), p: 1.05, hand: 0.3 })
  })
}

export function brainCoral(k, x, y, r, o = {}) {
  const R = rng(k.seed, 'brain', x, y)
  const colors = o.colors ?? [C.peach, C.rose, C.clay]
  const ry = r * (o.squash ?? 0.66)
  const dome = []
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI + (i / 18) * Math.PI
    dome.push([x + Math.cos(a) * r, y + Math.sin(a) * ry])
  }
  const shape = dense([...dome, [x + r * 0.9, y + ry * 0.16], [x - r * 0.9, y + ry * 0.16]], true, 6)
  coat(k, shape, { color: colors[0], w: clamp(r * 0.26, 5, 16), angle: 16 })
  tint(k, dense([[x - r * 0.1, y - ry * 0.2], [x + r * 0.5, y - ry * 0.6], [x + r * 0.96, y - ry * 0.1], [x + r * 0.86, y + ry * 0.12], [x, y + ry * 0.14]], true, 6), colors[1], { w: clamp(r * 0.2, 4, 12), p: 0.75, angle: -30 })
  const rows = Math.max(3, Math.round(r / 9))
  for (let j = 1; j <= rows; j++) {
    const q = j / (rows + 0.6)
    const pts = []
    const n = 14
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * (1.06 + 0.88 * (i / n))
      const wig = Math.sin(i * 2.4 + j * 1.7) * r * 0.05
      pts.push([x + Math.cos(a) * r * q + wig, y + Math.sin(a) * ry * q + Math.cos(i * 2 + j) * r * 0.03])
    }
    if (j % 2) k.wax(pts, { color: colors[2], w: clamp(r * 0.07, 2.6, 5), p: 0.8, hand: 0.8 })
    else if (o.pen !== false) k.pen(pts, { ink: o.ink ?? 'blue', w: 2.2, p: 0.42, hand: 0.8 })
  }
  k.wax(arc(x - r * 0.2, y - ry * 0.1, r * 0.62, Math.PI * 1.1, Math.PI * 1.55, 6, ry * 0.7), { color: C.ivory, w: clamp(r * 0.1, 3, 7), p: 0.75, hand: 0.6 })
  if (o.pen !== false) k.pen(dome, { ink: o.ink ?? 'blue', w: 2.6, p: 0.55 })
}

export function tubeSponge(k, x, y, s = 1, o = {}) {
  const R = rng(k.seed, 'sponge', x, y)
  const colors = o.colors ?? [C.marigold, C.tangerine]
  const n = o.n ?? 4
  const tubes = []
  for (let i = 0; i < n; i++) tubes.push({ dx: (i - (n - 1) / 2) * 15 * s + (R() - 0.5) * 6 * s, h: (38 + 34 * R()) * s, w: (10 + 4 * R()) * s, lean: (i - (n - 1) / 2) * 0.12 + (R() - 0.5) * 0.1 })
  tubes.sort((a, b) => b.h - a.h)
  for (const t of tubes) {
    const bx = x + t.dx
    const tx = bx + Math.sin(t.lean) * t.h
    const ty = y - Math.cos(t.lean) * t.h
    const hw = t.w / 2
    const shape = dense([[bx - hw * 0.8, y], [(bx + tx) / 2 - hw * 1.05, (y + ty) / 2], [tx - hw * 1.1, ty], [tx + hw * 1.1, ty], [(bx + tx) / 2 + hw * 1.05, (y + ty) / 2], [bx + hw * 0.8, y]], true, 5)
    coat(k, shape, { color: colors[0], w: clamp(t.w * 0.6, 4, 9), angle: 80 })
    k.wax([[bx + hw * 0.4, y - 2], [(bx + tx) / 2 + hw * 0.5, (y + ty) / 2], [tx + hw * 0.6, ty + 3]], { color: colors[1], w: Math.max(3, t.w * 0.4), p: 0.75, hand: 0.5 })
    const mouth = ellipse(tx, ty, hw * 1.12, hw * 0.5, 10)
    coat(k, mouth, { color: o.dark ?? C.bark, w: Math.max(3, hw * 0.6), angle: 0, inset: 0.6 })
    if (o.pen !== false) {
      k.pen([[bx - hw * 0.8, y], [(bx + tx) / 2 - hw * 1.05, (y + ty) / 2], [tx - hw * 1.1, ty]], { ink: o.ink ?? 'blue', w: 2.4, p: 0.5 })
      k.pen([[bx + hw * 0.8, y], [(bx + tx) / 2 + hw * 1.05, (y + ty) / 2], [tx + hw * 1.1, ty]], { ink: o.ink ?? 'blue', w: 2.4, p: 0.55 })
      k.ellipse(tx, ty, hw * 1.12, hw * 0.5, { ink: o.ink ?? 'blue', w: 2.3, p: 0.55 })
    }
  }
}

export function seaLily(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'lily', x, y)
  const lean = o.lean ?? (R() - 0.5) * 0.3
  const colors = o.colors ?? [C.rose, C.peach]
  const stemColor = o.stem ?? C.sand
  const n = 9
  k.sway({ root: [x, y], height: h * 1.3, amp: o.amp ?? 9, phase: o.phase ?? R(), pow: 1.8 }, () => {
    const stem = []
    for (let i = 0; i <= n; i++) {
      const t = i / n
      stem.push([x + Math.sin(lean * t) * h * t + Math.sin(t * 2.6 + R() * 0.4) * h * 0.03, y - h * t * Math.cos(lean * t * 0.5)])
    }
    const top = stem[n]
    const sw = clamp(h * 0.035, 3.4, 7)
    k.wax(stem, { color: stemColor, w: sw, p: 1.1, hand: 0.4 })
    k.wax(stem.map((p) => [p[0] + sw * 0.3, p[1]]), { color: o.shade ?? C.clay, w: sw * 0.4, p: 0.6, hand: 0.4 })
    if (o.pen !== false) {
      k.pen(stem.map((p) => [p[0] - sw * 0.55, p[1]]), { ink: o.ink ?? 'blue', w: 2.2, p: 0.45, hand: 0.4 })
      const m = Math.round(h / 11)
      for (let i = 1; i < m; i++) {
        const t = i / m
        const f = t * n
        const i0 = Math.min(n - 1, Math.floor(f))
        const px = lerp(stem[i0][0], stem[i0 + 1][0], f - i0)
        const py = lerp(stem[i0][1], stem[i0 + 1][1], f - i0)
        k.pen([[px - sw * 0.6, py + 0.6], [px + sw * 0.6, py - 0.6]], { ink: o.ink ?? 'blue', w: 2, p: 0.42, hand: 0 })
      }
    }
    const arms = o.arms ?? 9
    const len = (o.crown ?? h * 0.42) * 1
    const order = []
    for (let i = 0; i < arms; i++) order.push(i)
    order.sort((a, b) => Math.abs(b - (arms - 1) / 2) - Math.abs(a - (arms - 1) / 2))
    for (const i of order) {
      const t = arms > 1 ? i / (arms - 1) : 0.5
      const ang = -Math.PI / 2 + lean + (t - 0.5) * 2.5 + (R() - 0.5) * 0.14
      const curl = (t - 0.5) * -2.2 + (R() - 0.5) * 0.3
      frond(k, top[0], top[1] - sw, len * (0.8 + 0.3 * R()), ang, { curl, R, colors, wide: 0.2, pairs: clamp(Math.round(len / 7), 6, 14), w: clamp(len * 0.05, 2.8, 5), p: o.p ?? 0.95, stem: o.rib ?? colors[0], ink: o.pen === false ? undefined : i % 3 === 0 ? o.ink ?? 'blue' : undefined, lw: 2 })
    }
    const cup = dense([[top[0] - sw * 1.3, top[1] - sw * 1.6], [top[0] - sw * 1.1, top[1] + sw * 0.6], [top[0], top[1] + sw * 1.4], [top[0] + sw * 1.1, top[1] + sw * 0.6], [top[0] + sw * 1.3, top[1] - sw * 1.6]], true, 3)
    coat(k, cup, { color: stemColor, w: Math.max(3, sw * 0.9), angle: 0, inset: 0.4 })
    if (o.pen !== false) k.pen(cup.slice(1, cup.length - 2), { ink: o.ink ?? 'blue', w: 2.2, p: 0.5 })
  })
}

export function seaweed(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'weed', x, y)
  const colors = o.colors ?? [C.pine, C.deep, C.teal]
  const n = o.n ?? 4
  k.sway({ root: [x, y], height: h, amp: o.amp ?? 10, phase: R(), pow: 1.5 }, () => {
    for (let i = 0; i < n; i++) {
      const hh = h * (0.55 + 0.45 * R())
      const dx = (i - (n - 1) / 2) * (o.spread ?? 8)
      const lean = (o.lean ?? 0) + (R() - 0.5) * 0.3
      const ph = R() * 6
      const pts = []
      for (let j = 0; j <= 8; j++) {
        const t = j / 8
        pts.push([x + dx + Math.sin(lean) * hh * t + Math.sin(t * 5 + ph) * hh * 0.06 * t, y - hh * t])
      }
      k.wax(pts, { color: colors[i % colors.length], w: (o.w ?? 8) * (0.7 + 0.5 * R()), p: 1.0, hand: 0.5 })
      if (o.pen && i % 2 === 0) k.pen(pts.slice(1), { ink: o.pen, w: 2.2, p: 0.4, hand: 0.5 })
    }
  })
}

export function starfish(k, x, y, r, rot = 0, o = {}) {
  const color = o.color ?? C.tangerine
  const pts = []
  for (let i = 0; i < 10; i++) {
    const a = rot + (i / 10) * TAU
    const rr = i % 2 ? r * 0.36 : r
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * (o.squash ?? 0.62)])
  }
  const shape = dense(pts, true, 3)
  coat(k, shape, { color, w: Math.max(3.2, r * 0.3), angle: 20, inset: 0.6 })
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * TAU
    k.wax([[x, y], [x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74 * (o.squash ?? 0.62)]], { color: o.second ?? C.marigold, w: Math.max(2.4, r * 0.12), p: 0.8, hand: 0.3 })
  }
  k.pen(shape, { closed: true, ink: o.ink ?? 'blue', w: 2.3, p: 0.55 })
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * TAU
    k.dot(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5 * (o.squash ?? 0.62), 1, { ink: 'white' })
  }
}

export function ripples(k, poly, o = {}) {
  const R = rng(k.seed, 'ripples', poly[0][0], poly[0][1])
  let x0 = Infinity
  let x1 = -Infinity
  let y0 = Infinity
  let y1 = -Infinity
  for (const p of poly) {
    x0 = Math.min(x0, p[0])
    x1 = Math.max(x1, p[0])
    y0 = Math.min(y0, p[1])
    y1 = Math.max(y1, p[1])
  }
  const n = o.n ?? 30
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, R())
    const t = R()
    const y = lerp(y0, y1, t * t)
    const len = (o.len ?? 60) * (0.5 + R()) * (0.6 + 0.8 * t)
    const pts = [[x - len, y + 2], [x - len * 0.4, y - 2 - 2 * t], [x + len * 0.2, y + 2], [x + len, y - 1]]
    k.wax(pts, { color: R.pick(o.colors ?? [C.ivory, C.lagoon, C.teal]), w: (o.w ?? 5) * (0.6 + 0.8 * t) * (0.7 + 0.6 * R()), p: (o.p ?? 0.5) + 0.3 * R(), hand: 0.7 })
  }
}

export function shellBit(k, x, y, s = 1, o = {}) {
  const pts = []
  for (let i = 0; i <= 22; i++) {
    const t = i / 22
    const a = t * TAU * 2.1 + (o.rot ?? 0)
    const r = 9 * s * (1 - 0.8 * t)
    pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7])
  }
  coat(k, ellipse(x, y, 9 * s, 6.4 * s, 12), { color: o.color ?? C.ivory, w: Math.max(3, 4 * s), angle: 10, inset: 0.4 })
  k.wax(pts.slice(0, 14), { color: o.band ?? C.peach, w: Math.max(2.4, 2.6 * s), p: 0.8, hand: 0.4 })
  k.pen(pts, { ink: o.ink ?? 'blue', w: 2.1, p: 0.55, hand: 0.4 })
}

export function scallop(k, x, y, s = 1, o = {}) {
  const R = rng(k.seed, 'scallop', x, y)
  const rot = o.rot ?? 0
  const sq = o.squash ?? 0.7
  const P = (u, v) => {
    const c = Math.cos(rot)
    const n = Math.sin(rot)
    return [x + (u * c - v * n) * s, y + (u * n + v * c) * s * sq]
  }
  const rim = []
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (1.08 + 0.84 * (i / 14))
    const r = 15 + (i % 2 ? 0.8 : 0)
    rim.push(P(Math.cos(a) * r, Math.sin(a) * r + 4))
  }
  const shape = dense([...rim, P(5, 4), P(9, 7), P(-9, 7), P(-5, 4)], true, 3)
  coat(k, shape, { color: o.color ?? C.ivory, w: Math.max(3, 5 * s), angle: 70, inset: 0.4 })
  tint(k, shape, o.band ?? C.peach, { w: Math.max(2.6, 3.4 * s), p: 0.55, angle: 10, coverage: 0.8, register: 0.1 })
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.16 + 0.68 * (i / 6))
    k.wax([P(0, 4), P(Math.cos(a) * 13, Math.sin(a) * 13 + 4)], { color: i % 2 ? (o.rib ?? C.clay) : (o.band ?? C.peach), w: Math.max(2.2, 2.2 * s), p: 0.7 + 0.2 * R(), hand: 0.3 })
  }
  k.pen(rim, { ink: o.ink ?? 'blue', w: 2.1, p: 0.55, hand: 0.5 })
  k.pen([P(-9, 7), P(9, 7)], { ink: o.ink ?? 'blue', w: 2, p: 0.45, hand: 0.4 })
}

export function urchin(k, x, y, r, o = {}) {
  const R = rng(k.seed, 'urchin', x, y)
  const n = o.spines ?? 9
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1.02 + 0.96 * (i / (n - 1))) + (R() - 0.5) * 0.12
    const len = r * (1.7 + 0.7 * R())
    const b = [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.55]
    const e = [x + Math.cos(a) * len, y + Math.sin(a) * len * 0.8]
    k.wax([b, [(b[0] + e[0]) / 2, (b[1] + e[1]) / 2], e], { color: o.spine ?? C.umber, w: Math.max(2.6, r * 0.22), p: 1, hand: 0.4 })
    k.dot(e[0], e[1], Math.max(1.6, r * 0.16), { tool: 'wax', color: o.tip ?? C.sand, p: 1.05 })
    if (i % 2 === 0) k.pen([b, e], { ink: o.ink ?? 'blue', w: 1.9, p: 0.42, hand: 0.4 })
  }
  const dome = []
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI + (i / 14) * Math.PI
    dome.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.72])
  }
  const shape = dense([...dome, [x + r * 0.8, y + r * 0.16], [x - r * 0.8, y + r * 0.16]], true, 3)
  coat(k, shape, { color: o.color ?? C.rose, w: Math.max(3, r * 0.4), angle: 20, inset: 0.4 })
  tint(k, shape, o.second ?? C.clay, { w: Math.max(2.6, r * 0.26), p: 0.5, angle: -40, coverage: 0.7 })
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (1.2 + 0.6 * (i / 4))
    k.dot(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.42, 1, { ink: 'white' })
  }
  k.pen(dome, { ink: o.ink ?? 'blue', w: 2.2, p: 0.55, hand: 0.5 })
}

export function shellDisc(k, x, y, r, o = {}) {
  const R = rng(k.seed, 'disc', x, y)
  const sq = o.squash ?? 0.5
  const tilt = o.tilt ?? 0
  const W = 1.6
  const pt = (phi) => {
    const rr = r * Math.pow(W, -phi / TAU)
    const a = phi + (o.start ?? R() * TAU)
    const px = Math.cos(a) * rr
    const py = Math.sin(a) * rr * sq
    return [x + px * Math.cos(tilt) - py * Math.sin(tilt), y + px * Math.sin(tilt) + py * Math.cos(tilt)]
  }
  const outer = []
  for (let i = 0; i <= 28; i++) outer.push(pt((i / 28) * TAU))
  coat(k, outer, { color: o.color ?? C.sand, w: Math.max(3, r * 0.3), angle: 10, inset: 0.6 })
  const sp = []
  for (let i = 0; i <= 60; i++) sp.push(pt((i / 60) * TAU * 3.4))
  k.wax(sp.slice(6), { color: o.band ?? C.peach, w: Math.max(2.4, r * 0.12), p: 0.8, hand: 0.4 })
  for (let i = 0; i < 14; i++) {
    const phi = (i / 14) * TAU
    const a = pt(phi)
    const b = pt(phi + TAU * 0.98)
    k.wax([a, [(a[0] * 2 + b[0]) / 3, (a[1] * 2 + b[1]) / 3]], { color: o.rib ?? C.clay, w: 2.2, p: 0.7, hand: 0.2 })
  }
  k.pen(outer, { ink: o.ink ?? 'blue', w: 2.2, p: 0.55, hand: 0.5 })
  k.pen(sp.slice(20, 50), { ink: o.ink ?? 'blue', w: 2, p: 0.45, hand: 0.5 })
  if (o.shadow !== false) k.hatch(dense([[x - r * 0.9, y + r * sq * 0.6], [x + r * 1.1, y + r * sq * 0.5], [x + r * 1.2, y + r * sq * 0.9], [x - r * 0.6, y + r * sq * 1.0]], true, 4), { angle: 12, gap: 4.5, p: 0.36, w: 2, ink: o.ink ?? 'blue', len: 30 })
}

export function caustics(k, x0, x1, y0, y1, o = {}) {
  const R = rng(k.seed, 'caustics', x0, y0)
  const n = o.n ?? 20
  for (let i = 0; i < n; i++) {
    const t = R()
    const y = lerp(y0, y1, t)
    const x = lerp(x0, x1, R())
    const len = (o.len ?? 60) * (0.6 + 0.7 * R()) * (0.7 + 0.6 * t)
    const amp = len * 0.12
    const pts = []
    for (let j = 0; j <= 6; j++) {
      const u = j / 6
      pts.push([x - len / 2 + len * u, y + Math.sin(u * TAU * 1.2 + R() * 6) * amp * (0.6 + 0.4 * t)])
    }
    k.wax(pts, { color: o.color ?? C.ivory, w: (o.w ?? 4) * (0.7 + 0.6 * t), p: (o.p ?? 0.7) * (0.7 + 0.5 * R()), hand: 0.6, boil: 0.3 })
  }
}
