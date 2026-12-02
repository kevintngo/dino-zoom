import { rng, clamp, TAU, lerp } from '../engine/rng.js'
import { blob, dense, arc } from '../engine/geom.js'
import { C } from './palette.js'

function rib(x, y, len, ang, curl, n = 10) {
  const pts = [[x, y]]
  let a = ang
  let px = x
  let py = y
  const step = len / n
  for (let i = 1; i <= n; i++) {
    const t = i / n
    a = ang + curl * t * t
    px += Math.cos(a) * step
    py += Math.sin(a) * step
    pts.push([px, py, a])
  }
  pts[0][2] = ang
  return pts
}

export function frond(ink, x, y, len, ang, o = {}) {
  const R = o.R ?? rng(ink.seed, 'frond', x, y, len)
  const curl = o.curl ?? 0.6
  const mid = rib(x, y, len, ang, curl, 12)
  const colors = o.colors ?? [C.leaf, C.deep]
  const wide = (o.wide ?? 0.24) * len
  const w = o.w ?? clamp(len * 0.045, 3.5, 9)
  const pairs = o.pairs ?? clamp(Math.round(len / 9), 6, 22)
  if (o.zig) {
    const pts = []
    for (let i = 0; i <= pairs * 2; i++) {
      const t = 0.08 + (0.9 * i) / (pairs * 2)
      const k = t * 12
      const i0 = Math.min(11, Math.floor(k))
      const fr = k - i0
      const a = mid[i0]
      const b = mid[i0 + 1]
      const px = a[0] + (b[0] - a[0]) * fr
      const py = a[1] + (b[1] - a[1]) * fr
      const h = wide * Math.sin(Math.PI * Math.pow(t, 0.7)) * (0.8 + 0.4 * R()) * (i % 2 ? 1 : -1)
      const an = (b[2] ?? ang) + Math.PI / 2
      pts.push([px + Math.cos(an) * h + Math.cos(b[2] ?? ang) * Math.abs(h) * 0.35, py + Math.sin(an) * h + Math.sin(b[2] ?? ang) * Math.abs(h) * 0.35])
    }
    ink.wax(pts, { color: R.pick(colors), w: w * 1.1, p: o.p ?? 0.7, hand: 0.6 })
  } else {
    for (let i = 0; i < pairs; i++) {
      const t = 0.1 + (0.88 * i) / (pairs - 1)
      const k = t * 12
      const i0 = Math.min(11, Math.floor(k))
      const fr = k - i0
      const a = mid[i0]
      const b = mid[i0 + 1]
      const px = a[0] + (b[0] - a[0]) * fr
      const py = a[1] + (b[1] - a[1]) * fr
      const head = b[2] ?? ang
      const h = wide * Math.sin(Math.PI * Math.pow(t, 0.62)) * (0.82 + 0.36 * R())
      for (const side of [-1, 1]) {
        const an = head + side * (1.25 - 0.45 * t) + (R() - 0.5) * 0.16
        const tip = [px + Math.cos(an) * h, py + Math.sin(an) * h]
        const bend = [px + Math.cos(an) * h * 0.55 + Math.cos(head) * h * 0.12, py + Math.sin(an) * h * 0.55 + Math.sin(head) * h * 0.12]
        ink.wax([[px, py], bend, tip], { color: colors[(i + (side > 0 ? 1 : 0) + (R() < 0.25 ? 1 : 0)) % colors.length], w: w * (0.8 + 0.4 * R()) * (1 - 0.45 * t), p: (o.p ?? 0.72) + (R() - 0.5) * 0.2, hand: 0.5 })
      }
    }
  }
  const stem = mid.map((p) => [p[0], p[1]])
  if (o.ink) ink.pen(stem, { ink: o.ink, w: o.lw ?? 2.4, p: 0.5, hand: 0.6 })
  else if (o.line !== false) ink.wax(stem, { color: o.stem ?? C.pine, w: clamp(w * 0.5, 2.2, 4), p: 0.95, hand: 0.6 })
  return mid
}

export function fern(ink, x, y, s = 1, o = {}) {
  const R = rng(ink.seed, 'fern', x, y)
  const n = o.n ?? 7 + Math.floor(R() * 4)
  const spread = o.spread ?? 2.3
  const lean = o.lean ?? 0
  ink.sway({ root: [x, y], height: 130 * s, amp: o.amp ?? 5, phase: R() }, () => {
    const order = []
    for (let i = 0; i < n; i++) order.push(i)
    order.sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2))
    order.reverse()
    for (const i of order) {
      const t = n > 1 ? i / (n - 1) : 0.5
      const ang = -Math.PI / 2 + lean + (t - 0.5) * spread + (R() - 0.5) * 0.2
      const len = (90 + 60 * R()) * s * (1 - 0.35 * Math.abs(t - 0.5) * 2 * (o.round ?? 0.4))
      const curl = (t - 0.5) * 2 * (0.9 + 0.5 * R()) + (R() - 0.5) * 0.3
      frond(ink, x + (t - 0.5) * 10 * s, y, len, ang, { curl, R, colors: o.colors, zig: o.zig, line: o.line, ink: o.ink, wide: o.wide, p: o.p, stem: o.stem })
    }
  })
}

export function fiddlehead(ink, x, y, h, o = {}) {
  const R = rng(ink.seed, 'fiddle', x, y)
  const dir = o.dir ?? R.sign()
  const pts = [[x, y]]
  const top = [x + dir * h * 0.08, y - h]
  pts.push([x + dir * h * 0.04, y - h * 0.5], top)
  const r = h * 0.2
  const cx = top[0] + dir * r
  const cy = top[1]
  for (let i = 1; i <= 16; i++) {
    const t = i / 16
    const a = Math.PI + dir * t * TAU * 1.5
    const rr = r * (1 - 0.82 * t)
    pts.push([cx + Math.cos(dir > 0 ? a : Math.PI - a + Math.PI) * rr * 1, cy + Math.sin(a) * rr * -1])
  }
  ink.sway({ root: [x, y], height: h, amp: 3, phase: R() }, () => {
    ink.wax(pts, { color: o.color ?? C.leaf, w: o.w ?? 7, p: 0.85, hand: 0.4 })
    ink.pen(pts, { ink: o.ink ?? 'light', w: 2, p: 0.4, hand: 0.5 })
  })
}

export function horsetail(ink, x, y, h, o = {}) {
  const R = rng(ink.seed, 'horsetail', x, y)
  const lean = o.lean ?? (R() - 0.5) * 0.16
  const nodes = o.nodes ?? clamp(Math.round(h / 20), 4, 12)
  const color = o.color ?? C.moss
  ink.sway({ root: [x, y], height: h, amp: o.amp ?? 4, phase: R() }, () => {
    const stem = []
    for (let i = 0; i <= nodes; i++) {
      const t = i / nodes
      stem.push([x + Math.sin(lean) * h * t + Math.sin(t * 3 + R() * 6) * 1.5, y - Math.cos(lean) * h * t])
    }
    for (let i = 1; i < nodes; i++) {
      const p = stem[i]
      const t = i / nodes
      const len = h * 0.2 * Math.sin(Math.PI * Math.pow(t, 0.8)) + h * 0.03
      const k = 5 + Math.floor(R() * 3)
      for (let j = 0; j < k; j++) {
        const u = (j / (k - 1) - 0.5) * 2
        const a = -Math.PI / 2 + lean + u * 1.2
        ink.wax(
          [p, [p[0] + Math.cos(a) * len * 0.6, p[1] + Math.sin(a) * len * 0.5 + len * 0.04], [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len * 0.8]],
          { color: R() < 0.3 ? C.leaf : color, w: 3 + R() * 1.6, p: 0.6 + 0.3 * R(), hand: 0.4 }
        )
      }
    }
    ink.wax(stem, { color: o.stem ?? C.leaf, w: clamp(h * 0.04, 4, 8), p: 0.9, hand: 0.4 })
    ink.pen(stem, { ink: o.ink ?? 'blue', w: 2.6, p: 0.5, hand: 0.4 })
    for (let i = 1; i < nodes; i++) ink.pen([[stem[i][0] - 4, stem[i][1] + 1], [stem[i][0] + 4, stem[i][1] - 1]], { ink: o.ink ?? 'blue', w: 2.4, p: 0.5, hand: 0 })
    const tip = stem[nodes]
    ink.wax([[tip[0], tip[1] + 4], [tip[0] + Math.sin(lean) * 12, tip[1] - 12]], { color: C.umber, w: 7, p: 0.9, hand: 0.2 })
  })
}

export function cycad(ink, x, y, s = 1, o = {}) {
  const R = rng(ink.seed, 'cycad', x, y)
  const h = (o.h ?? 90) * s
  const tw = (o.tw ?? 30) * s
  const trunk = dense(
    [
      [x - tw * 0.55, y],
      [x - tw * 0.62, y - h * 0.5],
      [x - tw * 0.4, y - h],
      [x + tw * 0.4, y - h],
      [x + tw * 0.62, y - h * 0.5],
      [x + tw * 0.55, y]
    ],
    true,
    6
  )
  const top = [x, y - h * 0.96]
  ink.sway({ root: top, height: 170 * s, amp: 5, phase: R() }, () => {
    const n = o.n ?? 11
    const back = []
    const front = []
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const ang = -Math.PI / 2 + (t - 0.5) * 3.3 + (R() - 0.5) * 0.15
      const len = (120 + 50 * R()) * s
      const curl = (t - 0.5) * 2.6 + (R() - 0.5) * 0.2
      ;(i % 2 ? front : back).push({ ang, len, curl })
    }
    for (const f of back) frond(ink, top[0], top[1], f.len, f.ang, { curl: f.curl, R, colors: [C.pine, C.deep], wide: 0.2, pairs: clamp(Math.round(f.len / 8), 8, 20), ink: o.ink })
    ink.scribble(trunk, { color: C.umber, w: 12 * s, p: 0.85, angle: 80, register: 0.4 })
    ink.scribble(trunk, { color: C.bark, w: 8 * s, p: 0.5, angle: -70, register: 0.4, coverage: 0.7 })
    ink.pen(trunk, { closed: true, ink: o.ink ?? 'blue', p: 0.6 })
    ink.cross(trunk, { angle: -38, cross: 76, gap: 9 * s, p: 0.45, w: 2.4, ink: o.ink ?? 'blue' })
    for (const f of front) frond(ink, top[0], top[1], f.len, f.ang, { curl: f.curl, R, colors: [C.deep, C.leaf], wide: 0.2, pairs: clamp(Math.round(f.len / 8), 8, 20), ink: o.ink })
  })
}

export function conifer(ink, x, y, h, o = {}) {
  const R = rng(ink.seed, 'conifer', x, y)
  const tiers = o.tiers ?? clamp(Math.round(h / 26), 4, 9)
  const colors = o.colors ?? [C.pine, C.deep]
  const tw = clamp(h * 0.035, 3, 9)
  ink.sway({ root: [x, y], height: h, amp: o.amp ?? 3, phase: R() }, () => {
    ink.wax([[x, y], [x + (R() - 0.5) * 4, y - h * 0.5], [x, y - h]], { color: o.trunk ?? C.bark, w: tw * 1.6, p: 0.9, hand: 0.4 })
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1)
      const ty = y - h * (0.24 + 0.74 * t)
      const span = h * (o.wide ?? 0.3) * (1 - 0.8 * t) + h * 0.03
      for (const side of [-1, 1]) {
        const droop = span * (0.34 + 0.2 * R())
        const tip = [x + side * span * (0.85 + 0.3 * R()), ty + droop]
        const mid = [x + side * span * 0.5, ty + droop * 0.2 - span * 0.06]
        ink.wax([[x, ty], mid, tip], { color: colors[(i + (side > 0 ? 1 : 0)) % colors.length], w: clamp(h * 0.07, 6, 20) * (1 - 0.5 * t), p: 0.8 + 0.2 * R(), hand: 0.6 })
        if (o.needles !== false && h > 110) {
          const m = Math.round(span / 9)
          for (let k = 1; k <= m; k++) {
            const u = k / (m + 1)
            const bx = lerp(x, tip[0], u)
            const by = lerp(ty, tip[1], u * u * 0.6 + u * 0.4)
            ink.pen([[bx, by - 2], [bx + side * 3, by + 7 + 5 * R()]], { ink: o.ink ?? 'blue', w: 2.2, p: 0.45, hand: 0 })
          }
        }
      }
    }
    if (o.line !== false) ink.pen([[x - tw * 0.5, y], [x - tw * 0.3, y - h * 0.5]], { ink: o.ink ?? 'blue', w: 2.4, p: 0.5 })
  })
}

export function araucaria(ink, x, y, h, o = {}) {
  const R = rng(ink.seed, 'araucaria', x, y)
  const tw = clamp(h * 0.045, 4, 14)
  const colors = o.colors ?? [C.pine, C.deep, C.teal]
  ink.sway({ root: [x, y], height: h, amp: o.amp ?? 3, phase: R() }, () => {
    const lean = (R() - 0.5) * h * 0.05
    const trunk = [[x, y], [x + lean * 0.4, y - h * 0.5], [x + lean, y - h * 0.86]]
    ink.wax(trunk, { color: o.trunk ?? C.bark, w: tw * 1.7, p: 0.95, hand: 0.4 })
    if (h > 120) ink.pen(trunk.map((p) => [p[0] - tw * 0.7, p[1]]), { ink: o.ink ?? 'blue', w: 2.6, p: 0.5 })
    const cx = x + lean
    const cy = y - h * 0.86
    const n = o.n ?? 9
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const a = Math.PI + t * Math.PI
      const len = h * (o.wide ?? 0.3) * (0.75 + 0.4 * R())
      const tip = [cx + Math.cos(a) * len, cy + Math.sin(a) * len * 0.55 + len * 0.2 * Math.abs(Math.cos(a))]
      const mid = [cx + Math.cos(a) * len * 0.55, cy + Math.sin(a) * len * 0.5 - len * 0.05]
      ink.wax([[cx, cy], mid, tip], { color: C.bark, w: tw * 0.6, p: 0.8, hand: 0.5 })
      const r = len * (0.26 + 0.1 * R())
      ink.scribble(dense(blob(tip[0], tip[1], r * 1.25, r * 0.8, R, { n: 7, wob: 0.2 }), true, 8), { color: colors[i % colors.length], w: clamp(r * 0.5, 6, 18), p: 0.85, angle: -20 + 40 * R(), register: 0.4 })
      if (h > 120) ink.pen(arc(tip[0], tip[1], r * 1.1, Math.PI * (1 + 0.1 * R()), Math.PI * 2, 6, r * 0.75), { ink: o.ink ?? 'blue', w: 2.4, p: 0.45 })
    }
  })
}

export function bush(ink, x, y, r, o = {}) {
  const R = rng(ink.seed, 'bush', x, y)
  const colors = o.colors ?? [C.deep, C.leaf]
  const n = o.n ?? 5
  ink.sway({ root: [x, y], height: r * 1.6, amp: o.amp ?? 2.5, phase: R() }, () => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5
      const px = x + (t - 0.5) * r * 1.7
      const pr = r * (0.45 + 0.3 * Math.sin(t * Math.PI) + 0.12 * R())
      const py = y - pr * 0.75
      const b = dense(blob(px, py, pr, pr * 0.85, R, { n: 8, wob: 0.16 }), true, 8)
      ink.scribble(b, { color: colors[i % colors.length], w: clamp(pr * 0.4, 6, 22), p: o.p ?? 0.8, angle: -30 + 60 * R(), register: 0.4 })
      if (o.line) ink.pen(arc(px, py, pr * 0.96, Math.PI * 1.05, Math.PI * 1.95, 6, pr * 0.85), { ink: o.line, w: 2.4, p: 0.45 })
    }
  })
}

export function treeFern(ink, x, y, h, o = {}) {
  const R = rng(ink.seed, 'treefern', x, y)
  const tw = clamp(h * 0.06, 6, 18)
  const lean = o.lean ?? (R() - 0.5) * 0.2
  const top = [x + Math.sin(lean) * h, y - Math.cos(lean) * h]
  const trunk = [[x, y], [x + Math.sin(lean) * h * 0.5 + (R() - 0.5) * 6, y - Math.cos(lean) * h * 0.5], top]
  ink.sway({ root: [x, y], height: h * 1.5, amp: o.amp ?? 4, phase: R() }, () => {
    const n = o.n ?? 10
    const fr = []
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      fr.push({ ang: -Math.PI / 2 + lean + (t - 0.5) * 3.6 + (R() - 0.5) * 0.14, len: h * (0.55 + 0.25 * R()), curl: (t - 0.5) * 3.0 })
    }
    for (let i = 0; i < n; i += 2) frond(ink, top[0], top[1], fr[i].len, fr[i].ang, { curl: fr[i].curl, R, colors: [C.pine, C.deep], wide: 0.2, ink: o.ink })
    ink.wax(trunk, { color: C.bark, w: tw * 1.6, p: 0.95, hand: 0.4 })
    ink.wax(trunk.map((p) => [p[0] + tw * 0.3, p[1]]), { color: C.umber, w: tw * 0.7, p: 0.6, hand: 0.4 })
    const m = Math.round(h / 12)
    for (let i = 1; i < m; i++) {
      const t = i / m
      const px = lerp(x, top[0], t)
      const py = lerp(y, top[1], t)
      ink.pen([[px - tw * 0.8, py + 3], [px + tw * 0.8, py - 3]], { ink: o.ink ?? 'blue', w: 2.2, p: 0.45, hand: 0.2 })
    }
    ink.pen(trunk.map((p) => [p[0] - tw * 0.85, p[1]]), { ink: o.ink ?? 'blue', w: 2.8, p: 0.55 })
    ink.pen(trunk.map((p) => [p[0] + tw * 0.85, p[1]]), { ink: o.ink ?? 'blue', w: 2.8, p: 0.5 })
    for (let i = 1; i < n; i += 2) frond(ink, top[0], top[1], fr[i].len, fr[i].ang, { curl: fr[i].curl, R, colors: [C.deep, C.leaf], wide: 0.2, ink: o.ink })
  })
}
