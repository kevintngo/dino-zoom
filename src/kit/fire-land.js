import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { dense, blob, arc } from '../engine/geom.js'
import { COAL, EMBER, SOOT } from './fire-lava.js'

export function haze(k, cx, cy, rx, ry, n, colors, o = {}) {
  const R = rng(k.seed, 'haze', cx, cy)
  for (let i = 0; i < n; i++) {
    const a = R() * TAU
    const d = Math.sqrt(R())
    const x = cx + Math.cos(a) * rx * d
    const y = cy + Math.sin(a) * ry * d
    const len = (o.len ?? 110) * (0.5 + R())
    const ang = (o.tilt ?? 0) + (R() - 0.5) * (o.spread ?? 0.6)
    const bow = (R() - 0.5) * len * 0.12
    const dx = Math.cos(ang) * len * 0.5
    const dy = Math.sin(ang) * len * 0.5
    k.wax([[x - dx, y - dy], [x - Math.sin(ang) * bow, y + Math.cos(ang) * bow], [x + dx, y + dy]], { color: R.pick(colors), w: (o.w ?? 26) * (0.7 + 0.6 * R()), p: clamp((o.p ?? 0.5) * (1 - d * d * 0.8) * (0.7 + 0.6 * R()), 0.08, 1.1), hand: 0.9, boil: 0.08 })
  }
}

export function cloudMass(k, cx, cy, w, h, lit, o = {}) {
  const R = rng(k.seed, 'cloud', cx, cy)
  const n = Math.max(3, Math.round(w / (h * 0.95)) + 1)
  const lumps = []
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const px = cx - w / 2 + w * t + (R() - 0.5) * h * 0.3
    const pr = h * (0.42 + 0.38 * Math.sin(Math.PI * t) + 0.2 * R())
    lumps.push([px, cy - pr * 0.25 + (R() - 0.5) * h * 0.15, pr])
  }
  const slab = dense(blob(cx, cy + h * 0.18, w * 0.52, h * 0.3, R, { n: 10, wob: 0.12 }), true, 10)
  k.scribble(slab, { color: C.navy, w: Math.max(12, h * 0.3), p: 1.05, angle: -4 + 8 * R(), register: 0.2, inset: 0.6, rows: 16, boil: 0.06 })
  k.scribble(slab, { color: COAL, w: Math.max(10, h * 0.24), p: 0.55, angle: 18, register: 0.4, coverage: 0.7, rows: 10, boil: 0.06 })
  for (const [px, py, pr] of lumps) {
    const b = dense(blob(px, py, pr * 1.1, pr * 0.82, R, { n: 9, wob: 0.14 }), true, 9)
    k.scribble(b, { color: C.navy, w: Math.max(10, pr * 0.4), p: 1.05, angle: -24 + 48 * R(), register: 0.2, inset: 0.6, rows: 14, boil: 0.06 })
    k.scribble(b, { color: o.dark ?? COAL, w: Math.max(9, pr * 0.34), p: 0.5 + 0.2 * (1 - lit), angle: 30 + 40 * R(), register: 0.4, coverage: 0.75, rows: 10, boil: 0.06 })
    if (R() < 0.6) {
      const rr = pr * 0.9
      k.wax(arc(px + (R() - 0.5) * pr * 0.2, py, rr, Math.PI * (1.15 + 0.1 * R()), Math.PI * (1.7 - 0.1 * R()), 7, rr * 0.72), { color: C.dusk, w: Math.max(5, pr * 0.1), p: 0.16, hand: 0.9, boil: 0.06 })
    }
  }
  if (lit > 0.05) {
    for (const [px, py, pr] of lumps) {
      const y0 = py + pr * 0.3
      k.wax(arc(px, y0 - pr * 0.12, pr * 1.0, Math.PI * 0.14, Math.PI * 0.86, 8, pr * 0.46), { color: EMBER, w: Math.max(7, pr * 0.3), p: clamp(lit * 0.7, 0.1, 1), hand: 0.8, boil: 0.08 })
      k.wax(arc(px, y0 - pr * 0.04, pr * 0.95, Math.PI * 0.18, Math.PI * 0.82, 7, pr * 0.42), { color: C.clay, w: Math.max(6, pr * 0.2), p: clamp(lit * 0.8, 0.1, 1), hand: 0.8, boil: 0.08 })
      k.wax(arc(px, y0, pr * 0.82, Math.PI * 0.26, Math.PI * 0.74, 6, pr * 0.36), { color: C.tangerine, w: Math.max(4, pr * 0.12), p: clamp(lit * 0.95, 0.1, 1.05), hand: 0.8, boil: 0.1 })
      if (lit > 0.45) k.wax(arc(px, y0 + pr * 0.03, pr * 0.6, Math.PI * 0.34, Math.PI * 0.66, 5, pr * 0.3), { color: C.peach, w: Math.max(3, pr * 0.07), p: clamp((lit - 0.3) * 1.2, 0.1, 1), hand: 0.7, boil: 0.12 })
    }
  }
  return lumps
}

export function ropeLobe(k, x, y, s, o = {}) {
  const R = rng(k.seed, 'rope', x, y)
  const rx = 42 * s * (0.7 + 0.6 * R())
  const ry = rx * (o.flat ?? 0.32)
  const tilt = (o.dir ?? 0) * 0.5 + (R() - 0.5) * 0.2
  const lobe = dense(blob(x, y, rx, ry, R, { n: 8, wob: 0.22, rot: tilt }), true, 4)
  k.scribble(lobe, { color: C.bark, w: Math.max(5, ry * 0.7), p: 0.95, angle: (tilt * 180) / Math.PI + 8, register: 0.2, inset: 0.6, boil: 0.06 })
  k.scribble(lobe, { color: o.tone ?? C.umber, w: Math.max(4, ry * 0.5), p: 0.45, angle: -30, register: 0.4, coverage: 0.7, boil: 0.06 })
  const ropes = 4 + Math.floor(R() * 4)
  const c = Math.cos(tilt)
  const sn = Math.sin(tilt)
  for (let i = 0; i < ropes; i++) {
    const u = ((i + 0.5) / ropes - 0.5) * 1.5
    const cx = x + u * rx * c
    const cy = y + u * rx * sn
    const half = ry * (0.85 - 0.5 * u * u)
    const bow = ry * (0.35 + 0.2 * R())
    const pts = [
      [cx - sn * half, cy + c * half * -1],
      [cx + c * bow, cy + sn * bow],
      [cx + sn * half, cy + c * half]
    ]
    k.wax(pts, { color: R() < 0.6 ? SOOT : C.navy, w: Math.max(2.2, ry * 0.14), p: 0.6, hand: 0.5, boil: 0.06 })
    if (R() < 0.6) k.wax(pts.map((q) => [q[0] - 2 * c, q[1] - 2 * sn]), { color: R() < 0.5 ? C.umber : C.clay, w: 2.2, p: 0.35, hand: 0.5, boil: 0.06 })
  }
  const heat = o.heat ?? 0.5
  const cracks = Math.round(R() * 2 + heat * 2)
  for (let i = 0; i < cracks; i++) {
    const a0 = R() * TAU
    let px = x + Math.cos(a0) * rx * 0.5
    let py = y + Math.sin(a0) * ry * 0.5
    const pts = [[px, py]]
    const m = 3 + Math.floor(R() * 3)
    const ang = R() * TAU
    for (let j = 0; j < m; j++) {
      px += Math.cos(ang + (R() - 0.5) * 1.4) * rx * 0.22
      py += Math.sin(ang + (R() - 0.5) * 1.4) * ry * 0.3
      pts.push([px, py])
    }
    k.wax(pts, { color: EMBER, w: 5, p: 0.35 + 0.3 * heat, hand: 0.6, boil: 0.2 })
    k.wax(pts, { color: heat > 0.6 && R() < 0.6 ? C.marigold : C.tangerine, w: 2, p: 0.7 + 0.3 * heat, hand: 0.6, boil: 0.5 })
  }
  if (R() < heat) {
    const toe = arc(x, y, rx * 0.98, tilt + 0.2, tilt + 1.3, 5, ry * 1.02)
    k.wax(toe, { color: C.tangerine, w: 2.4, p: 0.8, hand: 0.5, boil: 0.5 })
  }
}

export function rock(k, x, y, r, light, heat, o = {}) {
  const R = rng(k.seed, 'rock', x, y)
  const m = 5 + Math.floor(R() * 3)
  const pts = []
  const a0 = R() * TAU
  for (let j = 0; j < m; j++) {
    const a = a0 + (j / m) * TAU + (R() - 0.5) * 0.4
    pts.push([x + Math.cos(a) * r * (0.75 + 0.4 * R()), y + Math.sin(a) * r * (o.flat ?? 0.62) * (0.75 + 0.4 * R()) - r * 0.2])
  }
  pts.push([x + r * 0.9, y + r * 0.1], [x - r * 0.9, y + r * 0.1])
  const poly = dense(pts.sort((p, q) => Math.atan2(p[1] - y, p[0] - x) - Math.atan2(q[1] - y, q[0] - x)), true, 3)
  k.scribble(poly, { color: COAL, w: Math.max(3.4, r * 0.5), p: 1.14, angle: 30 + 40 * R(), register: 0, inset: 0.6, boil: 0.06 })
  if (r > 6) k.scribble(poly, { color: o.tone ?? C.navy, w: Math.max(3, r * 0.3), p: 0.35, angle: -20, register: 0.4, coverage: 0.6, boil: 0.06 })
  const lx = Math.cos(light)
  const ly = Math.sin(light)
  const lit = poly.filter((q) => (q[0] - x) * lx + (q[1] - y) * ly > r * 0.25)
  lit.sort((p, q) => Math.atan2(p[1] - y, p[0] - x) - Math.atan2(q[1] - y, q[0] - x))
  if (lit.length > 2 && heat > 0.05) {
    const color = heat > 0.65 ? C.marigold : heat > 0.35 ? C.tangerine : heat > 0.15 ? C.clay : EMBER
    k.wax(lit, { color, w: Math.max(2.2, r * 0.12), p: 0.45 + 0.6 * heat, hand: 0.5, boil: 0.2 })
  }
  k.wax([[x - r * 1.2, y + r * 0.14], [x + r * 1.3, y + r * 0.18]], { color: COAL, w: Math.max(3, r * 0.22), p: 0.9, hand: 0.6, boil: 0.06 })
}

export function deadTree(k, x, y, h, lean, o = {}) {
  const R = rng(k.seed, 'dead', x, y)
  const top = [x + lean * h, y - h]
  const tw = Math.max(3, h * 0.07)
  k.wax([[x - tw * 0.6, y + 2], [x + lean * h * 0.45, y - h * 0.5], top], { color: COAL, w: tw * 1.5, p: 1.15, hand: 0.4 })
  k.wax([[x - tw * 1.6, y + 3], [x, y - tw], [x + tw * 1.6, y + 3]], { color: COAL, w: tw, p: 1.15, hand: 0.4 })
  const n = 4 + Math.floor(R() * 4)
  const rims = []
  for (let i = 0; i < n; i++) {
    const u = 0.32 + 0.62 * (i / n) + R() * 0.05
    const bx = x + lean * h * u
    const by = y - h * u
    const side = i % 2 ? 1 : -1
    const len = h * (0.16 + 0.22 * R()) * (1 - u * 0.45)
    const up = 0.2 + 0.7 * R()
    const tip = [bx + side * len, by - len * up]
    const pts = [[bx, by], [bx + side * len * 0.55, by - len * up * 0.35 + (R() - 0.5) * 3], tip]
    k.wax(pts, { color: COAL, w: Math.max(2.2, tw * 0.5), p: 1.12, hand: 0.5 })
    if (R() < 0.5) k.wax([pts[1], [pts[1][0] + side * len * 0.25, pts[1][1] - len * 0.35]], { color: COAL, w: 2.2, p: 1.1, hand: 0.5 })
    if (side === (o.litSide ?? 1)) rims.push(pts)
  }
  const rim = o.rim ?? C.tangerine
  if (o.heat ?? 0.6) {
    const side = o.litSide ?? 1
    k.wax([[x + side * tw * 0.5, y], [x + lean * h * 0.45 + side * tw * 0.45, y - h * 0.5], [top[0] + side * tw * 0.2, top[1] + h * 0.06]], { color: rim, w: 2.2, p: 0.5 + 0.5 * (o.heat ?? 0.6), hand: 0.4, boil: 0.25 })
    for (const pts of rims.slice(0, 3)) k.wax(pts.map((q) => [q[0], q[1] + 1.4]), { color: rim, w: 2, p: 0.4 + 0.4 * (o.heat ?? 0.6), hand: 0.4, boil: 0.25 })
  }
}

export function ashDrift(k, x, y, len, o = {}) {
  const R = rng(k.seed, 'ash', x, y)
  const h = len * (o.h ?? 0.08)
  const mound = [[x - len / 2, y + 2], [x - len * 0.2, y - h * 0.8], [x + len * 0.1, y - h], [x + len / 2, y + 1]]
  k.wax(mound, { color: C.ash, w: Math.max(6, h * 1.4), p: 0.32 + 0.12 * R(), hand: 0.9, boil: 0.05 })
  k.wax(mound.map((q) => [q[0] + len * 0.04, q[1] - h * 0.35]), { color: C.stone, w: Math.max(4, h * 0.6), p: 0.28 + 0.12 * R(), hand: 0.9, boil: 0.05 })
  if (R() < 0.6) k.wax(mound.slice(1, 3).map((q) => [q[0], q[1] - h * 0.5]), { color: C.ivory, w: 2.2, p: 0.3, hand: 0.8, boil: 0.05 })
  k.wax([[x - len * 0.45, y + h * 0.5 + 2], [x + len * 0.1, y + h * 0.7 + 3], [x + len * 0.5, y + h * 0.4 + 2]], { color: C.navy, w: Math.max(3, h * 0.6), p: 0.5, hand: 0.9, boil: 0.05 })
}

export function wisp(k, x, y, t, o = {}) {
  const R = rng('wisp', x, y)
  const T = o.period ?? 4 + R() * 3
  const ph = R()
  for (let j = 0; j < 2; j++) {
    const u = (t / T + ph + j * 0.5) % 1
    const life = Math.sin(Math.PI * u)
    if (life < 0.08) continue
    const rise = (o.rise ?? 90) * u
    const n = 6
    const pts = []
    for (let i = 0; i <= n; i++) {
      const q = i / n
      const yy = y - rise - q * (o.len ?? 50)
      pts.push([x + Math.sin(q * 3 + u * 5 + j * 2 + ph * 6) * (6 + 10 * q) + (o.drift ?? 20) * u, yy])
    }
    k.wax(pts, { color: j ? C.ash : C.stone, w: (o.w ?? 10) * (0.8 + 0.5 * u), p: clamp((o.p ?? 0.32) * life, 0.05, 0.6), hand: 0.6, boil: 0.3, seed: `w${x}:${y}:${j}` })
  }
}
