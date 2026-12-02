import { C } from './palette.js'
import { rng, lerp, clamp } from '../engine/rng.js'
import { spline, offset } from '../engine/geom.js'
import { coat, tint } from './beast.js'

const DEG = 180 / Math.PI

export function leafShape(x, y, size, ang, o = {}) {
  const stem = size * (o.stem ?? 0.42)
  const R = size * 0.62
  const half = o.half ?? 0.98
  const notch = o.notch ?? 0.26
  const ph = o.ph ?? 0
  const px = x + Math.cos(ang) * stem
  const py = y + Math.sin(ang) * stem
  const edge = []
  const n = 12
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const a = ang - half + u * 2 * half
    const mid = Math.abs(u - 0.5) * 2
    const dip = Math.max(0, 1 - mid / 0.2)
    const wav = 1 + 0.05 * Math.sin(u * 19 + ph) + 0.03 * Math.sin(u * 41 + ph * 2)
    const r = R * wav * (1 - notch * dip * dip) * (0.92 + 0.08 * (1 - mid))
    edge.push([px + Math.cos(a) * r, py + Math.sin(a) * r])
  }
  return { poly: [[px, py], ...edge], edge, tip: [px, py], R, half }
}

export function ginkgoLeaf(k, x, y, size, ang, o = {}) {
  const R = o.R ?? rng(k.seed, 'ginkgo', x, y)
  const L = leafShape(x, y, size, ang, { ph: R() * 6, notch: 0.18 + 0.16 * R(), half: 0.86 + 0.2 * R() })
  const color = o.color ?? C.butter
  const bend = (R() - 0.5) * size * 0.08
  const mx = (x + L.tip[0]) / 2 - Math.sin(ang) * bend
  const my = (y + L.tip[1]) / 2 + Math.cos(ang) * bend
  const w = clamp(size * 0.15, 3.6, 13)
  coat(k, L.poly, { color, w, angle: ang * DEG + (R() - 0.5) * 30, inset: w * 0.2 })
  if (o.second) {
    const m = Math.floor(L.edge.length * (0.35 + 0.3 * R()))
    const part = R() < 0.5 ? [L.tip, ...L.edge.slice(0, m)] : [L.tip, ...L.edge.slice(m)]
    tint(k, part, o.second, { w: w * 0.8, p: o.sp ?? 0.55, angle: ang * DEG + 20, register: 0.2, coverage: 0.85 })
  }
  if (o.base) tint(k, [L.tip, ...L.edge.map((p) => [lerp(L.tip[0], p[0], 0.45), lerp(L.tip[1], p[1], 0.45)])], o.base, { w: w * 0.7, p: 0.6, angle: ang * DEG - 30, register: 0.1 })
  k.wax([[x, y], [mx, my], L.tip], { color: o.stemColor ?? C.moss, w: clamp(size * 0.045, 2.2, 4.6), p: 0.95, hand: 0.4 })
  if (o.veins) {
    const nv = o.veins
    for (let i = 0; i < nv; i++) {
      const u = (i + 0.5) / nv
      if (Math.abs(u - 0.5) < 0.06) continue
      const q = L.edge[Math.round(u * (L.edge.length - 1))]
      const t0 = 0.12 + 0.1 * R()
      const t1 = 0.78 + 0.16 * R()
      k.pen([[lerp(L.tip[0], q[0], t0), lerp(L.tip[1], q[1], t0)], [lerp(L.tip[0], q[0], t1), lerp(L.tip[1], q[1], t1)]], { ink: o.veinInk ?? 'sepia', w: 2, p: 0.26 + 0.12 * R(), hand: 0.3 })
    }
  }
  if (o.line) {
    const cut = Math.floor(L.edge.length / 2)
    k.pen([L.tip, ...L.edge.slice(0, cut + 1)], { ink: o.line, w: o.lw ?? 2.4, p: 0.5 + 0.1 * R(), hand: 0.6 })
    if (R() < 0.8) k.pen([...L.edge.slice(cut), L.tip], { ink: o.line, w: o.lw ?? 2.4, p: 0.42 + 0.1 * R(), hand: 0.6 })
  }
  return L
}

export function spray(k, x, y, o = {}) {
  const R = rng(k.seed, 'spray', x, y)
  const n = o.n ?? 4
  const a0 = o.ang ?? Math.PI / 2
  const spread = o.spread ?? 1.9
  const size = o.size ?? 60
  const colors = o.colors ?? [C.butter, C.butter, C.leaf]
  k.sway({ root: [x, y], height: size * 1.2, amp: o.amp ?? 5, phase: R(), pow: 1.2 }, () => {
    const order = []
    for (let i = 0; i < n; i++) order.push(i)
    order.sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2))
    for (const i of order) {
      const t = n > 1 ? i / (n - 1) : 0.5
      const ang = a0 + (t - 0.5) * spread + (R() - 0.5) * 0.3
      const sz = size * (0.74 + 0.46 * R())
      const c = colors[Math.floor(R() * colors.length)]
      const green = c === C.leaf || c === C.moss || c === C.deep
      ginkgoLeaf(k, x + (R() - 0.5) * 4, y + (R() - 0.5) * 4, sz, ang, {
        R,
        color: c,
        second: green ? (R() < 0.6 ? C.butter : C.deep) : R() < 0.55 ? C.leaf : R() < 0.5 ? C.ivory : null,
        sp: green ? 0.5 : 0.42,
        base: green ? null : R() < 0.5 ? C.moss : null,
        stemColor: green ? C.deep : C.moss,
        veins: o.veins,
        line: o.line,
        lw: o.lw
      })
    }
  })
}

const lower = (path, d) => {
  const a = offset(path, d)
  const b = offset(path, -d)
  let sa = 0
  let sb = 0
  for (let i = 0; i < a.length; i++) {
    sa += a[i][1] + a[i][0] * 0.35
    sb += b[i][1] + b[i][0] * 0.35
  }
  return sa > sb ? [a, b] : [b, a]
}

export function bough(k, pts, w0, w1, o = {}) {
  const R = rng(k.seed, 'bough', pts[0][0], pts[0][1])
  const path = spline(pts, false, o.step ?? 12)
  const n = path.length
  const seg = o.seg ?? 5
  const wAt = (i) => lerp(w0, w1, Math.pow(i / (n - 1), o.taper ?? 1))
  for (let i = 0; i < n - 1; i += seg) {
    const part = path.slice(i, Math.min(n, i + seg + 2))
    k.wax(part, { color: o.color ?? C.umber, w: wAt(i + seg / 2), p: o.p ?? 1.08, hand: 0.5, boil: 0.1 })
  }
  for (let i = 0; i < n - 1; i += seg) {
    const w = wAt(i + seg / 2)
    if (w < 7) continue
    const part = path.slice(i, Math.min(n, i + seg + 2))
    const [dn, up] = lower(part, w * 0.26)
    k.wax(dn, { color: o.shade ?? C.bark, w: w * 0.5, p: 0.95, hand: 0.6, boil: 0.1 })
    if (o.light !== null && R() < 0.8) k.wax(up.slice(0, Math.max(2, up.length - 1)), { color: o.light ?? C.peach, w: Math.max(3, w * 0.22), p: 0.75, hand: 0.6, boil: 0.1 })
  }
  if (o.pen !== false) {
    for (let i = 0; i < n - 3; i += seg * 2) {
      const w = wAt(i + seg)
      const part = path.slice(i, Math.min(n, i + seg * 2 + 1))
      const [dn, up] = lower(part, w * 0.5)
      if (R() < 0.72) k.pen(dn, { ink: o.pen ?? 'blue', w: 2.5, p: 0.5 + 0.14 * R(), hand: 0.6 })
      if (R() < 0.4) k.pen(up.slice(1, -1), { ink: o.pen ?? 'blue', w: 2.3, p: 0.4, hand: 0.6 })
    }
  }
  if (o.bark) {
    for (let i = 2; i < n - 2; i += 2) {
      if (R() > o.bark) continue
      const w = wAt(i)
      if (w < 12) continue
      const a = path[i]
      const b = path[i + 1]
      const tx = b[0] - a[0]
      const ty = b[1] - a[1]
      const l = Math.hypot(tx, ty) || 1
      const off = (R() - 0.5) * w * 0.7
      const len = 6 + R() * 12
      const px = a[0] + (-ty / l) * off
      const py = a[1] + (tx / l) * off
      k.pen([[px, py], [px + (tx / l) * len, py + (ty / l) * len + (R() - 0.5) * 2]], { ink: R() < 0.5 ? 'sepia' : o.pen ?? 'blue', w: 2.2, p: 0.4, hand: 0.3 })
    }
  }
  return path
}
