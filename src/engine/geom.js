import { TAU } from './rng.js'

export function length(pts) {
  let L = 0
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  return L
}

export function spline(pts, closed = false, step = 3) {
  const n = pts.length
  if (n < 2) return pts.map((p) => [p[0], p[1]])
  if (n === 2 && !closed) {
    const d = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])
    const m = Math.max(1, Math.ceil(d / step))
    const out = []
    for (let i = 0; i <= m; i++) out.push([pts[0][0] + ((pts[1][0] - pts[0][0]) * i) / m, pts[0][1] + ((pts[1][1] - pts[0][1]) * i) / m])
    return out
  }
  const at = (i) => {
    if (closed) return pts[((i % n) + n) % n]
    if (i < 0) return [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]]
    if (i >= n) return [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]]
    return pts[i]
  }
  const out = []
  const segs = closed ? n : n - 1
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const d01 = Math.pow(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), 0.5) || 1e-3
    const d12 = Math.pow(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), 0.5) || 1e-3
    const d23 = Math.pow(Math.hypot(p3[0] - p2[0], p3[1] - p2[1]), 0.5) || 1e-3
    const t1x = (p1[0] - p0[0]) / d01 - (p2[0] - p0[0]) / (d01 + d12) + (p2[0] - p1[0]) / d12
    const t1y = (p1[1] - p0[1]) / d01 - (p2[1] - p0[1]) / (d01 + d12) + (p2[1] - p1[1]) / d12
    const t2x = (p2[0] - p1[0]) / d12 - (p3[0] - p1[0]) / (d12 + d23) + (p3[0] - p2[0]) / d23
    const t2y = (p2[1] - p1[1]) / d12 - (p3[1] - p1[1]) / (d12 + d23) + (p3[1] - p2[1]) / d23
    const m1x = t1x * d12
    const m1y = t1y * d12
    const m2x = t2x * d12
    const m2y = t2y * d12
    const chord = Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
    const m = Math.max(1, Math.ceil(chord / step))
    for (let k = 0; k < m; k++) {
      const t = k / m
      const t2 = t * t
      const t3 = t2 * t
      const a = 2 * t3 - 3 * t2 + 1
      const b = t3 - 2 * t2 + t
      const c = -2 * t3 + 3 * t2
      const d = t3 - t2
      out.push([a * p1[0] + b * m1x + c * p2[0] + d * m2x, a * p1[1] + b * m1y + c * p2[1] + d * m2y])
    }
  }
  out.push(closed ? [out[0][0], out[0][1]] : [pts[n - 1][0], pts[n - 1][1]])
  return out
}

export function resample(pts, step, closed = false) {
  const src = closed ? [...pts, pts[0]] : pts
  const L = length(src)
  if (L < 1e-6) return [src[0].slice()]
  const m = Math.max(1, Math.round(L / step))
  const d = L / m
  const out = [[src[0][0], src[0][1]]]
  let acc = 0
  let next = d
  for (let i = 1; i < src.length; i++) {
    const a = src[i - 1]
    const b = src[i]
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1])
    while (next <= acc + seg + 1e-9 && out.length < m) {
      const t = seg > 0 ? (next - acc) / seg : 0
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
      next += d
    }
    acc += seg
  }
  if (closed) return out
  out.push([src[src.length - 1][0], src[src.length - 1][1]])
  return out
}

export function pointAt(pts, s) {
  let acc = 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (acc + seg >= s || i === pts.length - 1) {
      const t = seg > 0 ? clamp01((s - acc) / seg) : 0
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])]
    }
    acc += seg
  }
  return [pts[0][0], pts[0][1], 0]
}

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)

export function bbox(pts) {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const p of pts) {
    if (p[0] < x0) x0 = p[0]
    if (p[0] > x1) x1 = p[0]
    if (p[1] < y0) y0 = p[1]
    if (p[1] > y1) y1 = p[1]
  }
  return [x0, y0, x1, y1]
}

export function centroid(pts) {
  let x = 0
  let y = 0
  for (const p of pts) {
    x += p[0]
    y += p[1]
  }
  return [x / pts.length, y / pts.length]
}

export function inside(poly, x, y) {
  let c = false
  for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
    const a = poly[i]
    const b = poly[k]
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c
  }
  return c
}

export function spans(poly, y) {
  const xs = []
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j]
    const b = poly[i]
    if (a[1] <= y !== b[1] <= y) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
  }
  xs.sort((p, q) => p - q)
  const out = []
  for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.5) out.push([xs[i], xs[i + 1]])
  return out
}

export function ellipse(cx, cy, rx, ry = rx, n = 24, rot = 0, start = 0) {
  const out = []
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  for (let i = 0; i < n; i++) {
    const a = start + (i / n) * TAU
    const x = Math.cos(a) * rx
    const y = Math.sin(a) * ry
    out.push([cx + x * c - y * s, cy + x * s + y * c])
  }
  return out
}

export function arc(cx, cy, r, a0, a1, n = 16, ry = r) {
  const out = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry])
  }
  return out
}

export function rect(x, y, w, h) {
  return [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h]
  ]
}

export const move = (pts, dx, dy) => pts.map((p) => [p[0] + dx, p[1] + dy])
export const scale = (pts, sx, sy = sx, ox = 0, oy = 0) => pts.map((p) => [ox + (p[0] - ox) * sx, oy + (p[1] - oy) * sy])
export function rotate(pts, a, ox = 0, oy = 0) {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return pts.map((p) => [ox + (p[0] - ox) * c - (p[1] - oy) * s, oy + (p[0] - ox) * s + (p[1] - oy) * c])
}

export function offset(pts, d, closed = false) {
  const n = pts.length
  const out = []
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)]
    const b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]
    const tx = b[0] - a[0]
    const ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    out.push([pts[i][0] + (ty / l) * d, pts[i][1] - (tx / l) * d])
  }
  return out
}

export function along(pts, step, closed = false) {
  const src = closed ? [...pts, pts[0]] : pts
  const L = length(src)
  const m = Math.max(1, Math.round(L / step))
  const out = []
  for (let i = 0; i <= m; i++) {
    const p = pointAt(src, (L * i) / m)
    out.push({ x: p[0], y: p[1], a: p[2], t: i / m, s: (L * i) / m })
  }
  return out
}

export function simplify(x, y, s, n, tol) {
  const keep = new Uint8Array(n)
  keep[0] = 1
  keep[n - 1] = 1
  const stack = [0, n - 1]
  const t2 = tol * tol
  while (stack.length) {
    const b = stack.pop()
    const a = stack.pop()
    if (b - a < 2) continue
    const ax = x[a]
    const ay = y[a]
    const dx = x[b] - ax
    const dy = y[b] - ay
    const l2 = dx * dx + dy * dy || 1e-9
    let worst = -1
    let wi = -1
    for (let i = a + 1; i < b; i++) {
      const u = clamp01(((x[i] - ax) * dx + (y[i] - ay) * dy) / l2)
      const ex = x[i] - ax - dx * u
      const ey = y[i] - ay - dy * u
      const d = ex * ex + ey * ey
      if (d > worst) {
        worst = d
        wi = i
      }
    }
    if (worst > t2 || s[b] - s[a] > 26) {
      const mid = worst > t2 ? wi : (a + b) >> 1
      keep[mid] = 1
      stack.push(a, mid, mid, b)
    }
  }
  let m = 0
  for (let i = 0; i < n; i++) {
    if (!keep[i]) continue
    x[m] = x[i]
    y[m] = y[i]
    s[m] = s[i]
    m++
  }
  return m
}

export function blob(cx, cy, rx, ry, R, o = {}) {
  const n = o.n ?? 9
  const wob = o.wob ?? 0.18
  const rot = o.rot ?? 0
  const pts = []
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  const ph = R() * TAU
  for (let i = 0; i < n; i++) {
    const a = ph + (i / n) * TAU
    const k = 1 + (R() * 2 - 1) * wob
    const x = Math.cos(a) * rx * k
    const y = Math.sin(a) * ry * k
    pts.push([cx + x * c - y * s, cy + x * s + y * c])
  }
  return pts
}

export function dense(pts, closed = true, step = 6) {
  const sp = spline(pts, closed, step)
  if (closed) sp.pop()
  return sp
}

export const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
