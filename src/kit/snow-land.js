import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { spline, dense, blob, arc, ellipse } from '../engine/geom.js'

export const NIGHT = '#16203A'

export function keyhole(outer, inner) {
  let bi = 0
  let bd = Infinity
  for (let i = 0; i < inner.length; i++) {
    const d = Math.hypot(inner[i][0] - outer[0][0], inner[i][1] - outer[0][1])
    if (d < bd) {
      bd = d
      bi = i
    }
  }
  const ring = []
  for (let i = 0; i <= inner.length; i++) ring.push(inner[(bi + i) % inner.length])
  ring.reverse()
  return [...outer, outer[0], ...ring]
}

const quad = (a, m, b, u) => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * m[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * m[1] + u * u * b[1]]

export function fir(ink, x, y, h, o = {}) {
  const R = rng(ink.seed, 'fir', Math.round(x * 10), Math.round(y * 10), Math.round(h))
  const wide = (o.wide ?? 0.22) * (0.88 + 0.24 * R())
  const dark = o.dark ?? [C.black, NIGHT, C.pine]
  const snow = o.snow ?? [C.ivory, C.mist, C.sky]
  const load = o.load ?? 0.9
  const near = o.near ?? 0.5
  const lean = (o.lean ?? (R() - 0.5) * 0.05) * h
  const tw = clamp(h * 0.03, 2.4, 16)
  const n = o.tiers ?? clamp(Math.round(h / (12 + 10 * near)), 5, 20)
  const trunk = (t) => [x + lean * t * t, y - h * t]
  const t0 = o.bare ?? 0.08 + 0.08 * R()
  const out = []
  ink.sway({ root: [x, y], height: h, amp: o.amp ?? 0.5, phase: R() }, () => {
    ink.wax([[x, y + 5], trunk(0.4), trunk(0.8), trunk(1)], { color: o.trunk ?? C.black, w: tw, p: 1.05, hand: 0.5 })
    if (near > 0.6) ink.wax([[x + tw * 0.3, y + 3], trunk(0.35)].map((p) => [p[0] + tw * 0.25, p[1]]), { color: C.bark, w: tw * 0.35, p: 0.7, hand: 0.5 })
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1)
      const t = t0 + (0.95 - t0) * Math.pow(u, 0.9) + (R() - 0.5) * (0.5 / n)
      const [tx, ty] = trunk(t)
      const span = h * wide * Math.pow(1 - t, 1.0) + h * 0.022
      const sides = R() < 0.5 ? [-1, 1] : [1, -1]
      for (const side of sides) {
        if (i > 0 && i < n - 2 && R() < (o.gaps ?? 0.1)) continue
        const reach = span * (0.7 + 0.55 * R())
        const droop = reach * (0.28 + 0.3 * R()) * (1 - 0.35 * t)
        const b0 = [tx, ty - reach * 0.03]
        const tip = [tx + side * reach, ty + droop * 0.78]
        const mid = [tx + side * reach * 0.5, ty + droop * 1.22]
        const bw = clamp(reach * 0.3, 2.4, 26) * (o.thick ?? 1)
        const at = (q) => quad(b0, mid, tip, q)
        const line = []
        for (let k = 0; k <= 6; k++) line.push(at(k / 6))
        const col = dark[(i + (side > 0 ? 1 : 0)) % 2]
        if (near < 0.3 || bw < 6) ink.wax(line, { color: col, w: bw, p: 1.08, hand: 0.6 })
        else {
          ink.wax(line, { color: col, w: bw * 0.62, p: 1.08, hand: 0.6 })
          const m = Math.max(3, Math.round(reach / (6.5 + 9 * (1 - near))))
          for (let k = 0; k < m; k++) {
            const q = 0.08 + (0.92 * (k + R() * 0.6)) / m
            const p = at(q)
            const hang = bw * (0.55 + 0.5 * R()) * (1 - 0.35 * q)
            const a = Math.PI / 2 - side * (0.5 + 0.4 * R())
            const e = [p[0] + Math.cos(a) * hang, p[1] + Math.sin(a) * hang]
            ink.wax([[p[0], p[1] - bw * 0.15], [lerp(p[0], e[0], 0.5) + side * 1.5, lerp(p[1], e[1], 0.5)], e], { color: R() < 0.22 ? dark[2] : R() < 0.5 ? dark[0] : dark[1], w: clamp(bw * 0.24, 2.2, 7), p: 1.02, hand: 0.4 })
          }
        }
        if (R() < load) {
          const a = 0.02 + 0.1 * R()
          const b = 0.6 + 0.32 * R()
          const sw = bw * (0.62 + 0.25 * R()) * (o.heavy ?? 1)
          const lumps = near > 0.3 && reach > 20 ? 2 + Math.floor(R() * 2) : 1
          const pil = []
          for (let j = 0; j < lumps; j++) {
            const qa = lerp(a, b, j / lumps) + (R() - 0.5) * 0.03
            const qb = lerp(a, b, (j + 1) / lumps) + 0.02
            const pa = at(qa)
            const pb = at(qb)
            const pm = at((qa + qb) / 2)
            const up = sw * (0.25 + 0.25 * R())
            const lump = [[pa[0], pa[1] - bw * 0.36], [pm[0], pm[1] - bw * 0.36 - up], [pb[0], pb[1] - bw * 0.36]]
            ink.wax(lump.map((p) => [p[0], p[1] + sw * 0.18]), { color: snow[1], w: sw * (lumps > 1 ? 0.9 : 1), p: 1.08, hand: 0.7 })
            ink.wax(lump.slice(0, 2).concat([[lerp(lump[1][0], lump[2][0], 0.6), lerp(lump[1][1], lump[2][1], 0.6)]]).map((p) => [p[0], p[1] - sw * 0.12]), { color: snow[0], w: sw * 0.5, p: 1.1, hand: 0.6 })
            pil.push(...lump)
          }
          if (near > 0.3 && sw > 5) ink.wax(pil.slice(1).map((p) => [p[0] + side * 1.5, p[1] + sw * 0.6]), { color: snow[2], w: Math.max(2.2, sw * 0.22), p: 0.8, hand: 0.6 })
          out.push({ side, pil, sw })
        }
      }
    }
    const top = trunk(1)
    ink.wax([[top[0], top[1] + h * 0.06], [top[0] + lean * 0.02, top[1] - 3]], { color: dark[0], w: clamp(tw * 0.8, 2.4, 8), p: 1, hand: 0.3 })
    ink.wax([[top[0] - 1, top[1] + h * 0.035], [top[0], top[1] - 1]], { color: snow[0], w: clamp(tw * 0.6, 2.2, 7), p: 1.05, hand: 0.2 })
    if (o.pen) {
      for (const s of out) if (R() < o.pen && s.pil.length > 2) ink.pen(s.pil.slice(0, 3).map((p) => [p[0], p[1] + s.sw * 0.55]), { ink: 'night', w: 2.2, p: 0.45, hand: 0.6 })
    }
  })
  return out
}

export function spires(ink, x0, x1, base, o = {}) {
  const R = rng(ink.seed, 'spires', Math.round(x0), Math.round(x1))
  const colors = o.colors ?? [C.navy, NIGHT]
  const snow = o.snow ?? [C.dusk, C.slate]
  let x = x0
  while (x < x1) {
    const y = base(x)
    const h = (o.h ?? 50) * (0.55 + 0.9 * R()) * (o.scale ? o.scale(x) : 1)
    const w = h * (o.wide ?? 0.2) * (0.8 + 0.4 * R())
    const pts = [[x - w, y + 3]]
    const k = clamp(Math.round(h / 4.5), 4, 22)
    for (let i = 1; i <= k; i++) {
      const t = i / k
      const hw = w * Math.pow(1 - t, 0.9) * (0.75 + 0.4 * R())
      pts.push([x + (i % 2 ? hw : -hw), y + 3 - h * t])
    }
    pts.push([x, y - h - 3])
    ink.wax(pts, { color: R.pick(colors), w: clamp(h * 0.09, 3, 6), p: 1.05, hand: 0.25 })
    if (R() < (o.load ?? 0.75)) {
      const m = 2 + Math.floor(R() * 3)
      for (let i = 0; i < m; i++) {
        const t = 0.12 + 0.75 * R()
        const hw = w * (1 - t) * 0.8
        const yy = y - h * t
        const sd = R() < 0.5 ? -1 : 1
        ink.wax([[x + sd * hw * 0.9, yy + hw * 0.3], [x, yy - 1]], { color: R.pick(snow), w: Math.max(2.4, h * 0.045), p: 0.9, hand: 0.3 })
      }
    }
    x += w * (o.step ?? 1.0) * (0.45 + 0.8 * R())
  }
}

export function spray(ink, a, b, o = {}) {
  const R = o.R ?? rng(ink.seed, 'spray', Math.round(a[0] * 10), Math.round(a[1] * 10))
  const dark = o.dark ?? [C.black, NIGHT, C.pine]
  const snow = o.snow ?? [C.ivory, C.mist, C.sky]
  const L = Math.hypot(b[0] - a[0], b[1] - a[1])
  const nx = -(b[1] - a[1]) / L
  const ny = (b[0] - a[0]) / L
  const down = ny > 0 ? 1 : -1
  const sag = (o.sag ?? 0.12) * L
  const m = [(a[0] + b[0]) / 2 + nx * sag * down, (a[1] + b[1]) / 2 + ny * sag * down]
  const at = (u) => quad(a, m, b, u)
  const tw = o.tw ?? clamp(L * 0.05, 2.4, 6)
  const line = []
  for (let k = 0; k <= 8; k++) line.push(at(k / 8))
  const nd = Math.max(5, Math.round(L / (o.step ?? 5)))
  const hang = o.hang ?? clamp(L * 0.22, 8, 26)
  for (let k = 0; k < nd; k++) {
    const u = 0.04 + (0.96 * (k + R() * 0.7)) / nd
    const p = at(u)
    const h = hang * (0.6 + 0.55 * R()) * (1 - 0.45 * u)
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
    const side = R() < 0.62 ? 1 : -1
    const sa = ang + side * (0.9 + 0.5 * R()) * (b[0] > a[0] ? 1 : -1)
    const e = [p[0] + Math.cos(sa) * h, p[1] + Math.abs(Math.sin(sa)) * h * (side > 0 ? 1 : -0.35)]
    ink.wax([p, [lerp(p[0], e[0], 0.55), lerp(p[1], e[1], 0.55) + 1.5], e], { color: R() < 0.2 ? dark[2] : R() < 0.55 ? dark[0] : dark[1], w: clamp(h * 0.26, 2.4, 7), p: 1.04, hand: 0.4 })
  }
  ink.wax(line, { color: o.stem ?? C.black, w: tw, p: 1.08, hand: 0.5 })
  const pil = []
  if (R() < (o.load ?? 1)) {
    const lumps = Math.max(1, Math.round(L / 46))
    const sw = o.sw ?? clamp(L * 0.11, 6, 22)
    for (let j = 0; j < lumps; j++) {
      const qa = 0.04 + (0.84 * j) / lumps + (R() - 0.5) * 0.04
      const qb = 0.04 + (0.84 * (j + 1)) / lumps + 0.03
      if (R() < 0.12 && lumps > 1) continue
      const pa = at(qa)
      const pb = at(qb)
      const pm = at((qa + qb) / 2)
      const up = sw * (0.3 + 0.25 * R()) * (1 - 0.4 * qa)
      const w = sw * (1 - 0.4 * qa)
      const lump = [[pa[0], pa[1] - w * 0.3], [pm[0], pm[1] - w * 0.3 - up], [pb[0], pb[1] - w * 0.25]]
      ink.wax(lump.map((p) => [p[0], p[1] + w * 0.15]), { color: snow[1], w, p: 1.1, hand: 0.7 })
      ink.wax([lump[0], lump[1], [lerp(lump[1][0], lump[2][0], 0.6), lerp(lump[1][1], lump[2][1], 0.6)]].map((p) => [p[0], p[1] - w * 0.14]), { color: snow[0], w: w * 0.52, p: 1.1, hand: 0.6 })
      ink.wax([lump[1], lump[2]].map((p) => [p[0], p[1] + w * 0.62]), { color: snow[2], w: Math.max(2.2, w * 0.22), p: 0.8, hand: 0.5 })
      pil.push(lump)
    }
  }
  if (o.pen) ink.pen(line.slice(1).map((p) => [p[0], p[1] + tw * 0.6]), { ink: 'night', w: 2.2, p: 0.4, hand: 0.7 })
  return { line, pil, at }
}

export function bigBough(ink, root, tip, o = {}) {
  const R = rng(ink.seed, 'bigbough', Math.round(root[0]), Math.round(root[1]))
  const L = Math.hypot(tip[0] - root[0], tip[1] - root[1])
  const m = [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2 + (o.sag ?? 0.1) * L]
  const at = (u) => quad(root, m, tip, u)
  const dir = tip[0] > root[0] ? 1 : -1
  const n = Math.max(3, Math.round(L / (o.gap ?? 44)))
  const sprays = []
  for (let i = 0; i < n; i++) {
    const u = 0.1 + (0.86 * i) / n + R() * 0.03
    const p = at(u)
    const q = at(Math.min(1, u + 0.02))
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0])
    const len = (o.len ?? 90) * (1 - 0.55 * u) * (0.75 + 0.5 * R())
    for (const side of [1, -1]) {
      if (R() < 0.2) continue
      const a = ang + dir * side * (0.55 + 0.3 * R())
      sprays.push([p, [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len * 0.55 + len * 0.18], side])
    }
  }
  for (const [a, b, side] of sprays) if (side < 0) spray(ink, a, b, { R, dark: o.dark, snow: o.snow, load: 0.7 })
  const line = []
  for (let k = 0; k <= 12; k++) line.push(at(k / 12))
  ink.wax(line, { color: C.black, w: o.w ?? 12, p: 1.08, hand: 0.5 })
  ink.wax(line.slice(0, 7), { color: C.bark, w: (o.w ?? 12) * 0.45, p: 0.7, hand: 0.5 })
  const main = spray(ink, at(0.55), tip, { R, dark: o.dark, snow: o.snow, sw: 14, hang: 24 })
  for (const [a, b, side] of sprays) if (side > 0) spray(ink, a, b, { R, dark: o.dark, snow: o.snow, pen: o.pen && R() < 0.4 })
  const lumps = []
  for (let k = 0; k < 6; k++) {
    const u0 = 0.05 + k * 0.15
    const pa = at(u0)
    const pb = at(u0 + 0.12)
    const pm = at(u0 + 0.06)
    const w = (o.sw ?? 18) * (1 - 0.5 * u0) * (0.8 + 0.4 * R())
    if (R() < 0.15 || w < 2) continue
    const lump = [[pa[0], pa[1] - w * 0.35], [pm[0], pm[1] - w * 0.7], [pb[0], pb[1] - w * 0.35]]
    ink.wax(lump.map((p) => [p[0], p[1] + w * 0.15]), { color: C.mist, w, p: 1.1, hand: 0.7 })
    ink.wax(lump.slice(0, 2).map((p) => [p[0], p[1] - w * 0.15]), { color: C.ivory, w: w * 0.5, p: 1.1, hand: 0.6 })
    lumps.push(lump)
  }
  if (o.pen) ink.pen(line.slice(2).map((p) => [p[0], p[1] + (o.w ?? 12) * 0.5]), { ink: 'night', w: 2.4, p: 0.45, hand: 0.7 })
  return { line, at, main, lumps }
}

export function mound(ink, pts, floor, o = {}) {
  const top = spline(pts, false, 8)
  const poly = [...top, [top[top.length - 1][0], floor], [top[0][0], floor]]
  const colors = o.colors ?? [C.mist, C.sky, C.ivory]
  const ps = o.ps ?? [1.02, 0.5, 0.4]
  colors.forEach((c, i) => {
    ink.scribble(poly, { color: c, w: (o.w ?? 34) * (1 - i * 0.14), p: ps[i] ?? 0.4, angle: (o.angle ?? 4) + (o.turn ?? 9) * i * (i % 2 ? 1 : -1), register: 0.4, coverage: i === 0 ? 1 : o.cover ?? 0.8, rows: o.rows })
  })
  return { top, poly }
}

export function snowLip(ink, pts, o = {}) {
  const R = rng(ink.seed, 'lip', Math.round(pts[0][0]), Math.round(pts[0][1]))
  const path = o.raw ? pts : spline(pts, false, 12)
  let i = 0
  while (i < path.length - 3) {
    const run = 3 + Math.floor(R() * 6)
    const seg = path.slice(i, Math.min(path.length, i + run + 1)).map((p) => [p[0], p[1] + (o.dy ?? 3)])
    if (seg.length > 2 && R() < (o.density ?? 0.75)) ink.wax(seg, { color: o.color ?? C.ivory, w: (o.w ?? 6) * (0.7 + 0.6 * R()), p: o.p ?? 0.95, hand: 0.6 })
    i += run + Math.floor(R() * 3)
  }
}

export function drift(ink, x, y, w, o = {}) {
  const R = rng(ink.seed, 'drift', Math.round(x), Math.round(y))
  const h = o.h ?? w * 0.06
  const dir = o.dir ?? 1
  const peak = 0.18 * dir
  const crest = []
  for (let k = 0; k <= 8; k++) {
    const u = k / 8 - 0.5
    const up = u * dir < peak * dir ? 1 - Math.pow(Math.abs(u - peak) / (0.5 + Math.abs(peak)), 1.6) : 1 - Math.pow(Math.abs(u - peak) / (0.5 - Math.abs(peak)), 0.9)
    crest.push([x + u * w, y - h * clamp(up) + (R() - 0.5) * 1.5])
  }
  const depth = o.depth ?? h * 2.2 + 10
  const lee = []
  for (let k = 0; k <= 8; k++) {
    const p = crest[k]
    const u = k / 8
    const d = depth * Math.sin(Math.PI * clamp(u * 1.05)) * (0.7 + 0.3 * R())
    lee.push([p[0] + dir * d * 0.25, p[1] + d])
  }
  const shadow = [...crest, ...lee.slice().reverse()]
  ink.scribble(shadow, { color: o.shade ?? C.sky, w: clamp(depth * 0.5, 6, 22), p: o.sp ?? 0.75, angle: o.angle ?? 2, register: 0.2, coverage: 0.95, rows: 8 })
  const core = crest.map((p, k) => [p[0] + dir * 2, p[1] + depth * 0.32 * Math.sin(Math.PI * (k / 8))])
  ink.wax(core.slice(1, -1), { color: o.deep ?? C.dusk, w: clamp(depth * 0.3, 4, 12), p: o.dp ?? 0.55, hand: 0.8 })
  ink.wax(crest.slice(1, -1), { color: o.color ?? C.ivory, w: o.cw ?? 4 + 3 * R(), p: o.p ?? 1, hand: 0.7 })
  if (o.pen) ink.pen(crest.slice(2, -2).map((p) => [p[0], p[1] + 1]), { ink: o.pen, w: 2, p: 0.45, hand: 0.6 })
  return crest
}

export function blueShadow(ink, poly, o = {}) {
  ink.scribble(poly, { color: o.color ?? C.dusk, w: o.w ?? 12, p: o.p ?? 0.6, angle: o.angle ?? 6, register: 0.3, coverage: o.coverage ?? 0.9 })
  if (o.hatch !== false) ink.hatch(poly, { tool: 'wax', color: o.deep ?? C.navy, w: o.hw ?? 3.4, gap: o.gap ?? 7, angle: o.ha ?? 18, p: o.hp ?? 0.7, len: 50, coverage: 0.8 })
}

export function stars(ink, box, n, o = {}) {
  const R = rng(ink.seed, 'stars', n)
  for (let i = 0; i < n; i++) {
    const x = lerp(box[0], box[2], R())
    const y = lerp(box[1], box[3], Math.pow(R(), o.bias ?? 1.3))
    const big = R() < 0.14
    if (R() < 0.4) ink.dot(x, y, big ? 2.2 : 1.3, { ink: 'white', p: 0.9, boil: 0.1 })
    else ink.dot(x, y, big ? 2.6 : 1.4 + R(), { tool: 'wax', color: R() < 0.75 ? C.ivory : R() < 0.5 ? C.mist : C.butter, p: 1.1, boil: 0.1 })
  }
}

export function plate(ink, pts, o = {}) {
  const R = rng(ink.seed, 'plate', Math.round(pts[0][0] * 10), Math.round(pts[0][1] * 10))
  const th = o.thick ?? 5
  const low = pts.map((p) => [p[0], p[1] + th])
  if (o.side !== false) ink.scribble([...pts, ...low.slice().reverse()], { color: o.sideColor ?? C.lagoon, w: 4, p: 1.05, gap: 2.4, angle: 84, register: 0, rows: 60 })
  ink.scribble(pts, { color: o.color ?? C.ivory, w: o.w ?? 6, p: 1.12, gap: (o.w ?? 6) * 0.5, angle: o.angle ?? R() * 60 - 30, register: 0, inset: 0.55, rows: 30 })
  if (o.tone) ink.scribble(pts, { color: o.tone, w: (o.w ?? 6) * 0.8, p: 0.5, angle: (o.angle ?? 0) + 70, register: 0.2, coverage: 0.7 })
  let ymin = Infinity
  let ymax = -Infinity
  for (const p of pts) {
    ymin = Math.min(ymin, p[1])
    ymax = Math.max(ymax, p[1])
  }
  const ym = (ymin + ymax) / 2
  const n = pts.length
  for (let i = 0; i < n; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % n]
    const lowEdge = (a[1] + b[1]) / 2 > ym
    if (lowEdge) ink.pen([a, b], { ink: 'night', w: 2, p: 0.5, hand: 0.5 })
    else if (R() < 0.7) ink.pen([a, b], { ink: 'white', w: 2, p: 0.6, hand: 0.5 })
  }
}

export function crack(ink, from, ang, len, o = {}) {
  const R = rng(ink.seed, 'crack', Math.round(from[0] * 10), Math.round(from[1] * 10), Math.round(len))
  const pts = [from]
  let a = ang
  let p = from
  const n = Math.max(2, Math.round(len / 13))
  const forks = []
  for (let i = 0; i < n; i++) {
    a += (R() - 0.5) * 0.8
    p = [p[0] + (Math.cos(a) * len) / n, p[1] + ((Math.sin(a) * len) / n) * (o.squash ?? 0.7)]
    pts.push(p)
    if (R() < 0.2 && i < n - 1 && i > 0) forks.push([p, a + R.sign() * (0.5 + 0.5 * R()), ((len * (n - i)) / n) * 0.45])
  }
  ink.pen(pts, { ink: o.ink ?? 'white', w: o.w ?? 1.9, p: o.p ?? 0.5, hand: 0.3 })
  if (o.shadow) ink.pen(pts.map((q) => [q[0] + 1, q[1] + 1.5]), { ink: 'night', w: 1.8, p: 0.4, hand: 0.3 })
  if ((o.depth ?? 0) < 1) for (const [fp, fa, fl] of forks) crack(ink, fp, fa, fl, { ...o, depth: (o.depth ?? 0) + 1, p: (o.p ?? 0.5) * 0.8 })
}

export function prints(ink, path, o = {}) {
  const R = rng(ink.seed, 'prints', Math.round(path[0][0]), Math.round(path[0][1]))
  const line = spline(path, false, 2)
  const L = []
  let acc = 0
  L.push(0)
  for (let i = 1; i < line.length; i++) {
    acc += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
    L.push(acc)
  }
  const at = (s) => {
    let i = 1
    while (i < L.length - 1 && L[i] < s) i++
    const u = (s - L[i - 1]) / (L[i] - L[i - 1] || 1)
    const a = line[i - 1]
    const b = line[i]
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])]
  }
  let s = o.start ?? 0
  let k = 0
  while (s < acc) {
    const [px, py, ang] = at(s)
    const sc = o.size ? o.size(px, py) : 1
    const side = k % 2 ? 1 : -1
    const off = (o.gauge ?? 4) * sc
    const cx = px - Math.sin(ang) * off * side
    const cy = py + Math.cos(ang) * off * side * (o.squash ?? 0.6)
    const len = (o.len ?? 6) * sc
    const fa = ang + (R() - 0.5) * 0.2
    const sq = o.squash ?? 0.6
    if (o.hollow) {
      const hb = [cx + Math.cos(fa) * len * 0.15, cy + Math.sin(fa) * len * 0.15 * sq]
      ink.scribble(dense(ellipse(hb[0], hb[1], len * 0.55, len * 0.55 * sq, 10, fa), true, 3), { color: o.hollow, w: Math.max(3, len * 0.3), p: 0.75, angle: (fa * 180) / Math.PI, register: 0.1, rows: 4 })
    }
    for (const d of [-0.55, 0, 0.55]) {
      const a = fa + d
      const l = len * (d === 0 ? 1 : 0.78)
      const tip = [cx + Math.cos(a) * l, cy + Math.sin(a) * l * sq]
      if (o.pen) ink.pen([[cx, cy], tip], { ink: o.pen, w: o.pw ?? 2, p: o.pp ?? 0.6, hand: 0.2 })
      else ink.wax([[cx, cy], tip], { color: o.color ?? C.dusk, w: o.w ?? Math.max(2.2, 1.8 * sc), p: o.p ?? 0.9, hand: 0.2 })
    }
    if (o.lip) ink.wax([[cx - Math.cos(fa) * len * 0.3 - Math.sin(fa) * len * 0.4, cy + 2], [cx - Math.cos(fa) * len * 0.3 + Math.sin(fa) * len * 0.4, cy + 2]], { color: o.lip, w: Math.max(2, 1.6 * sc), p: 0.8, hand: 0.3 })
    s += (o.stride ?? 14) * sc * (0.9 + 0.2 * R())
    k++
  }
}

export function frozenFly(ink, x, y, s, rot = 0) {
  ink.at({ x, y, rot, s: 1 }, () => {
    const wing = (cx, len, tilt, side) => {
      const pts = ellipse(cx, side * len * 0.5, len * 0.17, len * 0.5, 12, tilt * side)
      ink.scribble(pts, { color: C.mist, w: 3 * s, p: 0.42, angle: 80, register: 0.1 })
      ink.wax(pts.slice(2, 10), { color: C.sky, w: 2.2, p: 0.7, hand: 0.4 })
      ink.wax([[cx, side * 2 * s], [cx, side * len * 0.88]], { color: C.mist, w: 1.8, p: 0.5, hand: 0.2 })
    }
    for (const side of [-1, 1]) {
      wing(-4 * s, 22 * s, -0.35, side)
      wing(3 * s, 25 * s, 0.25, side)
    }
    ink.wax([[-30 * s, 0], [-10 * s, 0.6 * s], [6 * s, 0]], { color: C.tangerine, w: 4.2 * s, p: 1.05, hand: 0.3 })
    ink.wax([[4 * s, 0], [10 * s, 0]], { color: C.clay, w: 6.5 * s, p: 1.05, hand: 0 })
    for (let i = 0; i < 5; i++) ink.pen([[-26 * s + i * 5 * s, -1.8 * s], [-26 * s + i * 5 * s, 1.8 * s]], { ink: 'night', w: 1.6, p: 0.55, hand: 0 })
    ink.dot(12 * s, -1 * s, 2.2 * s, { ink: 'night' })
  })
}

export function puff(ink, x, y, r, o = {}) {
  const R = rng('puff', o.seed ?? 0)
  const b = dense(blob(x, y, r, r * 0.78, R, { n: 8, wob: 0.18 }), true, 5)
  ink.scribble(b, { color: o.color ?? C.ivory, w: Math.max(4, r * 0.55), p: o.p ?? 0.8, angle: o.angle ?? -10, register: 0, seed: o.seed, boil: 0.3, rows: 6 })
  if (o.under && r > 6) ink.wax(arc(x, y + r * 0.15, r * 0.8, 0.4, 2.7, 6, r * 0.4), { color: o.under, w: Math.max(3, r * 0.3), p: (o.p ?? 0.8) * 0.6, seed: (o.seed ?? 0) + 7, boil: 0.3 })
}

export { TAU, blob, dense, arc, spline, ellipse }
