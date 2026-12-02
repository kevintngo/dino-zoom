import { rng, clamp, TAU } from '../engine/rng.js'
import { blob, dense, arc } from '../engine/geom.js'
import { C } from './palette.js'

function flower(ink, x, y, s, R, o) {
  const tilt = (R() - 0.5) * 0.7
  const petals = s > 5 ? 4 : 3
  for (let i = 0; i < petals; i++) {
    const u = i / (petals - 1) - 0.5
    const a = -Math.PI / 2 + tilt + u * 1.5
    const tip = [x + Math.cos(a) * s * 1.5, y + Math.sin(a) * s * 1.5]
    const mid = [x + Math.cos(a + u * 0.5) * s * 0.8, y + Math.sin(a + u * 0.5) * s * 0.8]
    ink.wax([[x, y], mid, tip], { color: o.petal ?? C.ivory, w: s * 0.8, p: 1.15, hand: 0.3 })
  }
  ink.wax([[x - s * 0.35, y + s * 0.05], [x + s * 0.35, y - s * 0.05]], { color: o.blush ?? C.peach, w: s * 0.7, p: 0.85, hand: 0.2 })
  if (s > 6 && o.ink !== false) {
    const a0 = -Math.PI / 2 + tilt
    ink.pen([[x + Math.cos(a0 - 0.8) * s * 1.5, y + Math.sin(a0 - 0.8) * s * 1.5], [x - s * 0.2, y + s * 0.2], [x + s * 0.3, y + s * 0.15], [x + Math.cos(a0 + 0.8) * s * 1.5, y + Math.sin(a0 + 0.8) * s * 1.5]], { ink: o.ink ?? 'blue', w: 2.2, p: 0.5, hand: 0.5 })
  }
}

export function magnolia(ink, x, y, r, o = {}) {
  const R = rng(ink.seed, 'magnolia', x, y)
  const leaves = o.colors ?? [C.pine, C.deep, C.teal]
  const side = o.light ?? -1
  ink.sway({ root: [x, y], height: r * 2, amp: o.amp ?? 2.5, phase: R() }, () => {
    for (let i = -1; i <= 1; i++) {
      ink.wax([[x + i * r * 0.1, y], [x + i * r * 0.32, y - r * 0.5], [x + i * r * 0.5, y - r * 0.95]], { color: C.bark, w: clamp(r * 0.07, 2.5, 6), p: 0.9, hand: 0.6 })
    }
    const n = o.n ?? 6
    const lobes = []
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const a = Math.PI + t * Math.PI
      lobes.push([x + Math.cos(a) * r * 0.66 * (0.85 + 0.25 * R()), y - r * 0.6 + Math.sin(a) * r * 0.5 * (0.7 + 0.4 * R()), r * (0.34 + 0.14 * R())])
    }
    lobes.push([x, y - r * 0.55, r * 0.5])
    lobes.forEach(([px, py, pr], i) => {
      ink.scribble(dense(blob(px, py, pr, pr * 0.82, R, { n: 8, wob: 0.18 }), true, 8), { color: leaves[i % leaves.length], w: clamp(pr * 0.42, 5, 18), p: o.p ?? 0.92, angle: -30 + 60 * R(), register: 0.4 })
    })
    const m = o.leaves ?? n * 5
    for (let i = 0; i < m; i++) {
      const [px, py, pr] = lobes[i % lobes.length]
      const a = R() * TAU
      const p0 = [px + Math.cos(a) * pr * 0.35, py + Math.sin(a) * pr * 0.3]
      const p1 = [px + Math.cos(a) * pr * 1.08, py + Math.sin(a) * pr * 0.9]
      const mid = [(p0[0] + p1[0]) / 2 - Math.sin(a) * pr * 0.1, (p0[1] + p1[1]) / 2 + Math.cos(a) * pr * 0.1]
      ink.wax([p0, mid, p1], { color: R.pick([C.pine, C.deep, C.teal, C.pine]), w: clamp(r * 0.09, 3, 7.5), p: 0.9, hand: 0.5 })
    }
    for (const [px, py, pr] of lobes) {
      if ((px - x) * side < -r * 0.1) continue
      const a0 = side < 0 ? Math.PI * 1.08 : Math.PI * 1.5
      ink.wax(arc(px, py, pr * 0.92, a0, a0 + Math.PI * 0.42, 5, pr * 0.78), { color: o.rim ?? C.butter, w: clamp(r * 0.06, 2.5, 5), p: 0.75, hand: 0.6 })
    }
    if (o.line) for (const [px, py, pr] of lobes) if (R() < 0.6) ink.pen(arc(px, py, pr * 0.98, Math.PI * (1.05 + 0.2 * R()), Math.PI * (1.7 + 0.25 * R()), 6, pr * 0.84), { ink: o.line, w: 2.4, p: 0.45 })
    const f = o.flowers ?? Math.round(4 + r / 11)
    for (let i = 0; i < f; i++) {
      const a = Math.PI * (1.04 + 0.92 * ((i + R() * 0.8) / f))
      const rr = r * (0.35 + 0.6 * R())
      flower(ink, x + Math.cos(a) * rr * 0.86, y - r * 0.56 + Math.sin(a) * rr * 0.6, clamp(r * 0.13, 3.4, 11) * (0.8 + 0.4 * R()), R, { ...o, ink: o.line ?? false })
    }
  })
}

function fan(ink, top, f, colors, R) {
  const droop = f.len * 0.1 * Math.abs(Math.cos(f.ang))
  const sx = top[0] + Math.cos(f.ang) * f.len * 0.42
  const sy = top[1] + Math.sin(f.ang) * f.len * 0.42 + droop
  ink.wax([top, [(top[0] + sx) / 2, (top[1] + sy) / 2 - f.len * 0.05], [sx, sy]], { color: C.pine, w: clamp(f.len * 0.05, 2, 4), p: 0.9, hand: 0.4 })
  const m = 7 + Math.floor(R() * 3)
  for (let j = 0; j < m; j++) {
    const u = j / (m - 1) - 0.5
    const a = f.ang + u * 2.3
    const l = f.len * 0.62 * (1 - 0.4 * Math.abs(u)) * (0.85 + 0.3 * R())
    const tip = [sx + Math.cos(a) * l, sy + Math.sin(a) * l + l * 0.22]
    const mid = [sx + Math.cos(a) * l * 0.55, sy + Math.sin(a) * l * 0.55]
    ink.wax([[sx, sy], mid, tip], { color: colors[(j + (R() < 0.3 ? 1 : 0)) % colors.length], w: clamp(f.len * 0.075, 2.6, 7) * (0.8 + 0.4 * R()), p: 0.82 + 0.2 * R(), hand: 0.5 })
  }
  return [sx, sy]
}

export function palm(ink, x, y, h, o = {}) {
  const R = rng(ink.seed, 'palm', x, y)
  const lean = o.lean ?? (R() - 0.5) * 0.24
  const tw = clamp(h * 0.05, 3.5, 12)
  const top = [x + Math.sin(lean) * h, y - Math.cos(lean) * h]
  const trunk = [[x, y], [x + Math.sin(lean) * h * 0.4, y - Math.cos(lean) * h * 0.5], top]
  const side = o.light ?? -1
  ink.sway({ root: [x, y], height: h * 1.4, amp: o.amp ?? 4, phase: R() }, () => {
    const n = o.n ?? 11
    const fans = []
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      fans.push({ ang: -Math.PI / 2 + lean + (t - 0.5) * 4.3 + (R() - 0.5) * 0.2, len: h * (o.crown ?? 0.36) * (0.75 + 0.4 * R()) })
    }
    for (let i = 0; i < n; i += 2) fan(ink, top, fans[i], [C.pine, C.teal], R)
    ink.wax(trunk, { color: C.bark, w: tw * 1.6, p: 0.95, hand: 0.4 })
    ink.wax(trunk.map((p) => [p[0] + side * tw * 0.35, p[1]]), { color: o.rim ?? C.clay, w: tw * 0.6, p: 0.7, hand: 0.4 })
    if (h > 90) {
      const m = Math.round(h / 11)
      for (let i = 1; i < m; i++) {
        const t = i / m
        const px = trunk[0][0] + (top[0] - trunk[0][0]) * t
        const py = trunk[0][1] + (top[1] - trunk[0][1]) * t
        ink.pen([[px - tw * 0.8, py + 2], [px + tw * 0.8, py - 2]], { ink: o.ink ?? 'blue', w: 2.2, p: 0.42, hand: 0.2 })
      }
      ink.pen(trunk.map((p) => [p[0] + tw * 0.85, p[1]]), { ink: o.ink ?? 'blue', w: 2.6, p: 0.5 })
    }
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * 0.5 + (i - 2) * 0.5
      ink.wax([top, [top[0] + Math.cos(a) * tw * 2.2, top[1] + Math.sin(a) * tw * 2.4]], { color: i % 2 ? C.umber : C.sand, w: clamp(tw * 0.5, 2.4, 5), p: 0.85, hand: 0.3 })
    }
    const tips = []
    for (let i = 1; i < n; i += 2) tips.push([fan(ink, top, fans[i], [C.deep, C.pine, C.teal], R), fans[i]])
    for (const [[sx, sy], f] of tips) {
      if (Math.cos(f.ang) * side < -0.1) continue
      const a = f.ang - side * 0.5
      ink.wax([[sx, sy], [sx + Math.cos(a) * f.len * 0.3, sy + Math.sin(a) * f.len * 0.3], [sx + Math.cos(a) * f.len * 0.55, sy + Math.sin(a) * f.len * 0.55 + f.len * 0.08]], { color: o.glint ?? C.butter, w: clamp(f.len * 0.05, 2.4, 4.5), p: 0.7, hand: 0.5 })
    }
  })
  return top
}

export function tussock(ink, x, y, h, o = {}) {
  const R = rng(ink.seed, 'tussock', x, y)
  const n = o.n ?? 9
  const colors = o.colors ?? [C.pine, C.deep, C.teal]
  ink.sway({ root: [x, y], height: h, amp: o.amp ?? 6, phase: R() }, () => {
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) - 0.5 : 0
      const lean = u * (o.spread ?? 1.5) + (R() - 0.5) * 0.3 + (o.lean ?? 0)
      const len = h * (0.6 + 0.5 * R()) * (1 - 0.3 * Math.abs(u))
      const base = [x + u * h * 0.3, y]
      const tip = [base[0] + Math.sin(lean) * len + Math.sign(lean) * len * 0.12, y - Math.cos(lean) * len]
      const mid = [base[0] + Math.sin(lean * 0.45) * len * 0.55, y - len * 0.62]
      ink.wax([base, mid, tip], { color: R.pick(colors), w: clamp(h * 0.06, 3, 9) * (0.7 + 0.6 * R()), p: 0.85 + 0.2 * R(), hand: 0.5 })
      if (o.pen && R() < 0.22) ink.pen([base, mid, tip], { ink: o.pen, w: 2.4, p: 0.5, hand: 0.5 })
      if (o.seed && R() < 0.4) ink.wax([tip, [tip[0] + Math.sin(lean) * h * 0.1, tip[1] - h * 0.08]], { color: o.seed, w: clamp(h * 0.05, 3, 6), p: 0.95, hand: 0.2 })
    }
  })
}
