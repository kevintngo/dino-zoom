import { rng, clamp, TAU, lerp } from '../engine/rng.js'
import { spline, dense, arc, blob } from '../engine/geom.js'

export function lay(ink, poly, colors, o = {}) {
  const w = o.w ?? 34
  const p = o.p ?? 0.6
  const angle = o.angle ?? 12
  const turn = o.turn ?? 26
  colors.forEach((c, i) => {
    ink.scribble(poly, {
      color: c,
      w: w * (o.ws?.[i] ?? 1 - i * 0.16),
      p: o.ps?.[i] ?? (i === 0 ? p : p * 0.72),
      angle: angle + turn * i * (i % 2 ? 1 : -1),
      gap: o.gap,
      rows: o.rows,
      register: o.register ?? 0.6,
      boil: o.boil,
      coverage: o.cover?.[i] ?? 1,
      inset: o.inset
    })
  })
}

export function halo(ink, cx, cy, rings, o = {}) {
  const R = rng(ink.seed, 'halo', cx, cy)
  const a0 = o.a0 ?? 0
  const a1 = o.a1 ?? TAU
  for (const ring of rings) {
    const w = ring.w ?? 40
    const passes = ring.passes ?? 2
    for (let k = 0; k < passes; k++) {
      let a = a0 - R() * 0.3
      while (a < a1) {
        const span = (ring.span ?? 1.1) * (0.6 + 0.8 * R())
        const b = Math.min(a1 + 0.1, a + span)
        const r = ring.r + (R() - 0.5) * w * 0.35
        const sq = o.squash ?? 1
        const n = Math.max(6, Math.round(((b - a) * r) / 40))
        const pts = arc(cx, cy, r, a, b, n, r * sq)
        if (R() < 0.5) pts.reverse()
        ink.wax(pts, { color: ring.color, w: w * (0.85 + 0.3 * R()), p: clamp((ring.p ?? 0.6) + (R() - 0.5) * 0.14, 0.15, 1.2), boil: ring.boil ?? 0.12 })
        a = b - span * 0.12 * R()
      }
    }
  }
}

export function bands(ink, x0, x1, rows, o = {}) {
  const R = rng(ink.seed, 'bands', x0, rows.length)
  for (const row of rows) {
    const w = row.w ?? 44
    const n = row.n ?? Math.max(1, Math.round((row.y1 - row.y0) / (w * 0.62)))
    for (let i = 0; i < n; i++) {
      const y = lerp(row.y0, row.y1, (i + 0.5) / n) + (R() - 0.5) * w * 0.25
      let x = x0 - R() * 60
      const h = Math.sin((y + row.y0 * 0.37 + i * 7.1) * 12.9898) * 43758.5453
      const cap = x1 + 40 + (h - Math.floor(h)) * 110
      while (x < x1) {
        const len = (row.len ?? 420) * (0.6 + 0.8 * R())
        const e = Math.min(cap, x + len)
        const sag = (R() - 0.5) * (row.sag ?? 16)
        const tilt = (R() - 0.5) * (row.tilt ?? 10)
        const pts = [
          [x, y - tilt],
          [(x + e) / 2, y + sag],
          [e, y + tilt]
        ]
        if (R() < 0.5) pts.reverse()
        ink.wax(pts, { color: row.color, w: w * (0.85 + 0.3 * R()), p: clamp((row.p ?? 0.6) + (R() - 0.5) * 0.14, 0.15, 1.2), boil: row.boil ?? 0.1 })
        x = e - len * 0.1 * R()
      }
    }
  }
}

export function ridge(ink, pts, floor, o = {}) {
  const top = spline(pts, false, 8)
  const poly = [...top, [top[top.length - 1][0], floor], [top[0][0], floor]]
  lay(ink, poly, o.colors ?? ['#6FA34A'], { w: o.w ?? 30, p: o.p ?? 0.62, angle: o.angle ?? 8, turn: o.turn, ps: o.ps, rows: o.rows })
  if (o.line !== false) ink.pen(pts, { ink: o.ink ?? 'blue', p: o.lp ?? 0.55, w: o.lw ?? 3, boil: o.boil })
  return { top, poly }
}

export function heightAt(top, x) {
  for (let i = 1; i < top.length; i++) {
    if (top[i][0] >= x) {
      const a = top[i - 1]
      const b = top[i]
      const t = (x - a[0]) / (b[0] - a[0] || 1)
      return a[1] + (b[1] - a[1]) * clamp(t)
    }
  }
  return top[top.length - 1][1]
}

export function cloud(ink, x, y, s, o = {}) {
  const R = rng(ink.seed, 'cloud', x, y)
  const n = o.n ?? 4
  const color = o.color ?? '#F3EAD3'
  const puffs = []
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5
    const px = x + (t - 0.5) * s * 2.2
    const pr = s * (0.42 + 0.3 * Math.sin(t * Math.PI) + 0.12 * R())
    puffs.push([px, y - pr * 0.35, pr])
  }
  for (const [px, py, pr] of puffs) ink.scribble(dense(blob(px, py, pr, pr * 0.72, R, { wob: 0.1 }), true, 8), { color, w: Math.max(8, pr * 0.42), p: o.p ?? 0.8, angle: -8 + R() * 16, register: 0.3, boil: 0.08 })
  if (o.shade) for (const [px, py, pr] of puffs) ink.wax(arc(px, py + pr * 0.25, pr * 0.8, 0.3, 2.6, 6, pr * 0.3), { color: o.shade, w: Math.max(6, pr * 0.3), p: 0.4, boil: 0.08 })
  if (o.line) {
    const pts = []
    for (const [px, py, pr] of puffs) for (const q of arc(px, py, pr * 0.95, Math.PI * 1.05, Math.PI * 1.95, 5, pr * 0.72)) pts.push(q)
    ink.pen(pts, { ink: o.line, p: 0.45, w: 2.6 })
  }
}

export function pebbles(ink, poly, o = {}) {
  const R = rng(ink.seed, 'pebbles', poly.length, poly[0][0])
  const n = o.n ?? 12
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
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, R())
    const y = lerp(y0, y1, R())
    const r = (o.r ?? 6) * (0.6 + 0.9 * R())
    const b = blob(x, y, r * 1.3, r * 0.8, R, { n: 7, wob: 0.2 })
    ink.scribble(b, { color: R.pick(o.colors ?? ['#A9A294', '#8F8A84', '#E2C28B']), w: Math.max(4, r * 0.8), p: 0.75, register: 0.3 })
    ink.pen(b, { closed: true, p: 0.5, w: 2.4, ink: o.ink ?? 'blue' })
    if (R() < 0.5) ink.hatch(b, { angle: -50, gap: 4, p: 0.4, w: 2, coverage: 0.6, ink: o.ink ?? 'blue' })
  }
}

export function grassLine(ink, pts, o = {}) {
  const R = rng(ink.seed, 'grass', pts[0][0], pts[0][1])
  const path = spline(pts, false, o.step ?? 9)
  const colors = o.colors ?? ['#6FA34A', '#3F7D45']
  for (const p of path) {
    if (R() > (o.density ?? 0.8)) continue
    const h = (o.h ?? 16) * (0.5 + R())
    const lean = (R() - 0.5) * h * 0.9
    const base = [p[0] + (R() - 0.5) * 6, p[1] + (R() - 0.5) * 3]
    const tip = [base[0] + lean, base[1] - h]
    const mid = [base[0] + lean * 0.3, base[1] - h * 0.6]
    if (o.pen && R() < 0.16) ink.pen([base, mid, tip], { ink: o.pen, w: 2.2, p: 0.45, hand: 0.4 })
    else ink.wax([base, mid, tip], { color: R.pick(colors), w: (o.w ?? 4.5) * (0.7 + 0.6 * R()), p: 0.5 + 0.4 * R(), hand: 0.5 })
  }
}

export function sunRays(ink, cx, cy, r0, r1, n, o = {}) {
  const R = rng(ink.seed, 'rays', cx, cy)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (R() - 0.5) * 0.12 + (o.turn ?? 0)
    const a0 = r0 * (1 + (R() - 0.5) * 0.08)
    const a1 = r1 * (0.8 + 0.4 * R()) * (i % 2 ? 0.72 : 1)
    const pts = [
      [cx + Math.cos(a) * a0, cy + Math.sin(a) * a0],
      [cx + Math.cos(a) * a1, cy + Math.sin(a) * a1]
    ]
    if (o.pen) ink.pen(pts, { ink: o.pen, w: 3, p: 0.55 })
    else ink.wax(pts, { color: o.color ?? '#F3B733', w: o.w ?? 10, p: o.p ?? 0.8 })
  }
}

export function spiral(cx, cy, r, turns, o = {}) {
  const pts = []
  const n = Math.round(turns * (o.per ?? 14))
  const a0 = o.start ?? 0
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const rr = r * (o.inward ? 1 - t * (1 - (o.core ?? 0.06)) : (o.core ?? 0.06) + t * (1 - (o.core ?? 0.06)))
    const a = a0 + t * turns * TAU * (o.dir ?? 1)
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * (o.squash ?? 1)])
  }
  return pts
}

export function glow(ink, cx, cy, stops, o = {}) {
  const R = rng(ink.seed, 'glow', cx, cy, stops.length)
  const a0 = o.a0 ?? 0
  const a1 = o.a1 ?? TAU
  const mix = o.mix ?? 46
  const colorAt = (r) => {
    if (r <= stops[0].r) return stops[0]
    for (let i = 1; i < stops.length; i++) {
      if (r < stops[i].r) {
        const t = (r - stops[i - 1].r) / (stops[i].r - stops[i - 1].r)
        return R() < t ? stops[i] : stops[i - 1]
      }
    }
    return stops[stops.length - 1]
  }
  let r = o.r0 ?? stops[0].r
  const r1 = o.r1 ?? stops[stops.length - 1].r
  while (r < r1) {
    const w = (o.w ?? 34) * (1 + r / 1400)
    const reach = (o.len ?? 230) * (0.8 + r / 900)
    let a = a0 - R() * 0.3
    while (a < a1) {
      const span = (reach / r) * (0.55 + 0.9 * R())
      const b = Math.min(a1 + 0.08, a + span)
      const rr = r + (R() - 0.5) * w * 0.5
      const st = colorAt(rr + (R() - 0.5) * mix * 2)
      const n = Math.max(5, Math.round(((b - a) * rr) / 36))
      const pts = arc(cx, cy, rr, a, b, n, rr * (o.squash ?? 1))
      if (R() < 0.5) pts.reverse()
      ink.wax(pts, { color: st.color, w: w * (0.85 + 0.35 * R()), p: clamp((st.p ?? o.p ?? 0.8) + (R() - 0.5) * 0.16, 0.2, 1.2), boil: o.boil ?? 0.1 })
      a = b - span * 0.14 * R()
    }
    r += w * (o.pitch ?? 0.56)
  }
}

export function streak(ink, x, y, len, o = {}) {
  const R = rng(ink.seed, 'streak', x, y)
  const n = o.n ?? 5
  const h = o.h ?? 8
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5
    const l = len * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.76 * t))) * (0.8 + 0.4 * R())
    const yy = y + (t - 0.5) * h * n * 0.42
    const xx = x + (R() - 0.5) * len * 0.3
    const bow = -(2 + R() * 4)
    const pts = [
      [xx - l / 2, yy + (R() - 0.5) * 2],
      [xx - l / 5, yy + bow],
      [xx + l / 4, yy + bow * 0.6],
      [xx + l / 2, yy + (R() - 0.5) * 2]
    ]
    const last = i >= n - 2 && o.under
    ink.wax(pts, { color: last ? o.under : o.color ?? '#F3EAD3', w: h * (0.7 + 0.5 * R()), p: last ? 0.5 : (o.p ?? 0.8) * (0.75 + 0.3 * R()), boil: 0.08 })
  }
}

export function contour(ink, pts, o = {}) {
  const R = rng(ink.seed, 'contour', pts[0][0], pts[0][1])
  const path = spline(pts, false, 10)
  let i = 0
  while (i < path.length - 2) {
    const run = Math.round((o.run ?? 14) * (0.5 + R()))
    const seg = path.slice(i, Math.min(path.length, i + run + 1))
    if (seg.length > 2) ink.pen(seg, { ink: o.ink ?? 'blue', w: o.w ?? 2.8, p: (o.p ?? 0.5) + (R() - 0.5) * 0.2, boil: o.boil })
    i += run + Math.round((o.gap ?? 5) * R())
  }
}
