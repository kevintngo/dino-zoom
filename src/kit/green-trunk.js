import { C } from './palette.js'
import { rng, TAU, lerp, clamp } from '../engine/rng.js'
import { spline, ellipse, arc } from '../engine/geom.js'
import { coat, tint } from './beast.js'
import { contour } from './paint.js'

export function edgeAt(edge, y) {
  for (let i = 1; i < edge.length; i++) {
    if (edge[i][1] >= y) {
      const a = edge[i - 1]
      const b = edge[i]
      const t = (y - a[1]) / (b[1] - a[1] || 1)
      return lerp(a[0], b[0], clamp(t))
    }
  }
  return edge[edge.length - 1][0]
}

export function bark(L, Rr) {
  const l = spline(L, false, 10)
  const r = spline(Rr, false, 10)
  const top = L[0][1]
  const bot = L[L.length - 1][1]
  const at = (u, y) => lerp(edgeAt(l, y), edgeAt(r, y), u)
  const uOf = (th) => (1 + Math.sin(th)) / 2
  return { l, r, top, bot, at, uOf, poly: [...l, ...r.slice().reverse()] }
}

function band(B, u0, u1, y0, y1, R) {
  const out = []
  for (let y = y0; y <= y1; y += 30) out.push([B.at(u0, y) + (R() - 0.5) * 6, y])
  for (let y = y1; y >= y0; y -= 30) out.push([B.at(u1, y) + (R() - 0.5) * 6, y])
  return out
}

export function trunk(k, L, Rr, o = {}) {
  const R = rng('green-trunk')
  const B = bark(L, Rr)
  const y0 = B.top
  const y1 = o.floor ?? B.bot
  const light = (u) => Math.cos(Math.asin(clamp(2 * u - 1, -1, 1)) + 0.75)
  coat(k, B.poly, { color: C.clay, w: 34, angle: 86, p: 1.0 })
  tint(k, band(B, -0.02, 0.4, y0, y1, R), C.peach, { w: 20, p: 0.8, angle: 82, register: 0.3 })
  tint(k, band(B, 0.56, 1.02, y0, y1, R), C.umber, { w: 22, p: 0.9, angle: 84, register: 0.3 })
  tint(k, band(B, 0.74, 1.02, y0, y1, R), C.bark, { w: 18, p: 0.7, angle: 80, register: 0.2 })
  const N = o.ridges ?? 26
  const furrowsAt = []
  for (let i = 0; i < N; i++) {
    const u0 = (i + 0.5) / N
    const th = Math.asin(2 * u0 - 1)
    const lit = light(u0)
    const scale = Math.cos(th)
    const ph = R() * TAU
    let y = y0 - R() * 80
    while (y < y1) {
      const len = 90 + R() * 200
      const e = Math.min(y1, y + len)
      const pts = []
      for (let yy = y; yy <= e; yy += 18) {
        const u = clamp(u0 + 0.018 * Math.sin(yy * 0.005 + ph), 0, 1)
        pts.push([B.at(u, yy) + Math.sin(yy * 0.04 + ph) * 1.5, yy])
      }
      if (pts.length > 1) {
        const col = lit > 0.8 ? R.pick([C.peach, C.sand, C.peach, C.butter]) : lit > 0.45 ? R.pick([C.peach, C.clay, C.clay]) : lit > 0.05 ? R.pick([C.clay, C.umber, C.umber]) : R.pick([C.umber, C.bark, C.bark])
        k.wax(pts, { color: col, w: 4 + 9 * scale, p: 0.75 + 0.3 * R(), hand: 0.5 })
        if (lit > 0.35 && R() < 0.75) k.wax(pts.map((q) => [q[0] - 2.5 * scale, q[1]]).slice(0, Math.max(2, Math.floor(pts.length * (0.4 + 0.6 * R())))), { color: lit > 0.75 ? C.butter : C.peach, w: 1.6 + 2.2 * scale, p: 0.9, hand: 0.4 })
        const fur = pts.map((q) => [q[0] + (2 + 4 * scale), q[1]])
        k.wax(fur, { color: lit > 0.4 ? C.umber : C.bark, w: 1.6 + 2.4 * scale, p: 0.95, hand: 0.5 })
        furrowsAt.push({ pts: fur, lit })
      }
      if (e >= y1) break
      y = e + 6 + R() * 40
    }
  }
  tint(k, band(B, 0.82, 1.02, y0, y1, R), C.navy, { w: 14, p: 0.3, angle: 78, coverage: 0.8, register: 0.2 })
  for (let y = y0; y < y1; y += 70 + R() * 80) {
    const e = Math.min(y1, y + 80 + R() * 140)
    const pts = []
    for (let yy = y; yy <= e; yy += 20) pts.push([B.at(0.95, yy), yy])
    if (pts.length > 1) k.wax(pts, { color: C.dusk, w: 5, p: 0.55, hand: 0.4 })
  }
  for (const { pts, lit } of furrowsAt) {
    if (R() < (lit > 0.2 ? 0.45 : 0.75)) continue
    const n = Math.max(3, Math.floor(pts.length * (0.3 + 0.5 * R())))
    const a = Math.floor(R() * Math.max(1, pts.length - n))
    k.pen(pts.slice(a, a + n), { ink: lit > 0.2 ? 'sepia' : 'blue', w: 2.1, p: lit > 0.2 ? 0.5 : 0.38, hand: 0.5 })
  }
  for (let i = 0; i < 40; i++) {
    const y = lerp(y0 + 200, y1 - 20, R())
    const u = 0.72 + 0.26 * R()
    const x = B.at(u, y)
    k.pen([[x - 4, y + 5], [x + 4, y - 5]], { ink: 'blue', w: 2, p: 0.35, hand: 0.2 })
  }
  const lit = []
  for (let y = y0; y <= y1; y += 20) lit.push([B.at(0.03, y) + 2, y])
  k.wax(lit, { color: C.butter, w: 6, p: 0.9, hand: 0.5 })
  contour(k, L, { ink: 'sepia', p: 0.6, w: 2.6 })
  contour(k, Rr, { ink: 'blue', p: 0.62, w: 2.8 })
  return B
}

export function lichen(k, x, y, r, o = {}) {
  const R = rng('green-lichen', x, y)
  const c = o.color ?? '#A9C0A0'
  for (let i = 0; i < 9; i++) {
    const a = R() * TAU
    const d = r * Math.sqrt(R()) * 0.8
    k.dot(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r * (0.2 + 0.18 * R()), { tool: 'wax', color: R() < 0.7 ? c : C.ivory, p: 1.05 })
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + R()
    k.pen([[x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.25], [x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.6]], { ink: 'sepia', w: 2, p: 0.4, hand: 0.3 })
  }
}

export function resin(k, x, y, len, o = {}) {
  const R = rng('green-resin', x, y)
  const w = o.w ?? 7
  const pts = [[x, y]]
  for (let i = 1; i <= 6; i++) pts.push([x + (R() - 0.5) * 3 + (o.lean ?? 0) * i, y + (len * i) / 6])
  const p = spline(pts, false, 4)
  k.wax(p, { color: C.tangerine, w: w + 2, p: 0.9, hand: 0.4 })
  k.wax(p, { color: C.marigold, w, p: 1.05, hand: 0.4 })
  k.wax(p.slice(0, -3).map((q) => [q[0] - w * 0.2, q[1]]), { color: C.butter, w: w * 0.45, p: 0.9, hand: 0.3 })
  const end = p[p.length - 1]
  const br = w * 0.9
  coat(k, ellipse(end[0], end[1] + br * 0.5, br, br * 1.15, 12), { color: C.marigold, w: br * 0.8 })
  k.wax(arc(end[0], end[1] + br * 0.5, br * 0.7, 0.2, 2.2, 5), { color: C.tangerine, w: 3, p: 0.9 })
  k.pen([...p.map((q) => [q[0] + w * 0.55, q[1]]), ...arc(end[0], end[1] + br * 0.5, br + 1, 0, Math.PI, 6).map((q) => q)], { ink: 'sepia', w: 2, p: 0.6, hand: 0.4 })
  k.pen([[end[0] - br * 0.35, end[1] + br * 0.1], [end[0] - br * 0.1, end[1] - br * 0.25]], { ink: 'white', w: 2.6, p: 1, hand: 0 })
}

export function spray(k, x, y, len, ang, o = {}) {
  const R = o.R ?? rng('green-spray', x, y)
  const twig = []
  const curl = o.curl ?? 0.3
  let a = ang
  let px = x
  let py = y
  twig.push([px, py])
  const n = 10
  for (let i = 1; i <= n; i++) {
    a = ang + curl * (i / n) * (i / n)
    px += (Math.cos(a) * len) / n
    py += (Math.sin(a) * len) / n
    twig.push([px, py, a])
  }
  const colors = o.colors ?? ['#A6C95C', C.leaf]
  const pairs = o.pairs ?? Math.round(len / 7)
  for (let i = 1; i < pairs; i++) {
    const t = i / pairs
    const f = t * n
    const i0 = Math.min(n - 1, Math.floor(f))
    const fr = f - i0
    const q0 = twig[i0]
    const q1 = twig[i0 + 1]
    const qx = lerp(q0[0], q1[0], fr)
    const qy = lerp(q0[1], q1[1], fr)
    const head = q1[2] ?? ang
    const h = (o.leaf ?? 14) * Math.sin(Math.PI * Math.pow(t, 0.6)) * (0.85 + 0.3 * R()) + 3
    for (const side of [-1, 1]) {
      const an = head + side * (1.1 + 0.25 * R()) + 0.35
      k.wax([[qx, qy], [qx + Math.cos(an) * h, qy + Math.sin(an) * h + h * 0.18]], { color: colors[(i + (side > 0 ? 1 : 0)) % colors.length], w: o.w ?? 4.4, p: 0.85 + 0.2 * R(), hand: 0.3 })
    }
  }
  k.wax(twig.map((p) => [p[0], p[1]]), { color: o.stem ?? C.umber, w: 2.8, p: 0.9, hand: 0.4 })
  if (o.ink !== false) k.pen(twig.map((p) => [p[0], p[1] + 1]), { ink: o.ink ?? 'blue', w: 2, p: 0.4, hand: 0.4 })
}

export function fineBark(k, B, x0, x1, y0, y1, o = {}) {
  const R = rng('green-finebark')
  const n = o.n ?? 160
  for (let i = 0; i < n; i++) {
    const y = lerp(y0, y1, R())
    const xl = B.at(0, y)
    const xr = B.at(1, y)
    const x = lerp(Math.max(x0, xl + 6), Math.min(x1, xr - 6), R())
    if (o.skip && o.skip(x, y)) continue
    const u = (x - xl) / (xr - xl)
    const len = 22 + R() * 40
    const pts = [[x, y], [x + (R() - 0.5) * 2, y + len * 0.5], [x + (R() - 0.5) * 3, y + len]]
    k.pen(pts, { ink: u < 0.5 ? 'sepia' : 'light', w: 2, p: 0.22 + 0.18 * R(), hand: 0.4 })
  }
  for (let i = 0; i < (o.flecks ?? 70); i++) {
    const y = lerp(y0, y1, R())
    const x = lerp(Math.max(x0, B.at(0, y) + 6), Math.min(x1, B.at(1, y) - 6), R())
    if (o.skip && o.skip(x, y)) continue
    const u = (x - B.at(0, y)) / (B.at(1, y) - B.at(0, y))
    k.wax([[x, y], [x + (R() - 0.5) * 2, y + 6 + R() * 10]], { color: u < 0.45 ? R.pick([C.peach, C.butter, C.sand]) : R.pick([C.bark, C.umber]), w: 2.4 + R() * 2, p: 0.9, hand: 0.2 })
  }
  for (let i = 0; i < (o.lichen ?? 9); i++) {
    const y = lerp(y0, y1, R())
    const x = lerp(Math.max(x0, B.at(0, y) + 10), Math.min(x1, B.at(0.5, y)), R())
    if (o.skip && o.skip(x, y)) continue
    const c = R.pick(['#A9C0A0', C.butter, C.ivory])
    for (let j = 0; j < 4; j++) k.dot(x + (R() - 0.5) * 9, y + (R() - 0.5) * 7, 1.6 + R() * 1.6, { tool: 'wax', color: c, p: 0.95 })
  }
}
