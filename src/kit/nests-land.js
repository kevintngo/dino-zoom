import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { dense, ellipse, arc, blob } from '../engine/geom.js'
import { coat, tint } from './beast.js'
import { contour } from './paint.js'

export const SAGE = '#A3AE7C'
export const DUN = '#D9A877'

export function eggShape(x, y, w, h, tilt = 0, n = 22) {
  const pts = []
  const c = Math.cos(tilt)
  const s = Math.sin(tilt)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const px = (w / 2) * Math.cos(a) * (1 + 0.12 * Math.sin(a))
    const py = (h / 2) * Math.sin(a)
    pts.push([x + px * c - py * s, y + px * s + py * c])
  }
  return pts
}

export function egg(k, x, y, w, h, o = {}) {
  const R = rng('nests-egg', x, y)
  const tilt = o.tilt ?? 0
  const sh = eggShape(x, y, w, h, tilt)
  coat(k, sh, { color: C.ivory, w: Math.max(4, w * 0.26), angle: 20 })
  tint(k, eggShape(x + w * 0.08, y + h * 0.1, w * 0.8, h * 0.66, tilt), o.shade ?? C.sand, { w: Math.max(3, w * 0.18), p: 0.55, angle: 10, coverage: 0.9, register: 0.15 })
  tint(k, eggShape(x - w * 0.16, y - h * 0.2, w * 0.4, h * 0.34, tilt), C.butter, { w: Math.max(3, w * 0.14), p: 0.6, angle: -30, register: 0.1 })
  if (w > 18) {
    const c = Math.cos(tilt)
    const sn = Math.sin(tilt)
    const cres = []
    for (let i = 0; i <= 10; i++) {
      const a = -1.1 + (i / 10) * 2.4
      cres.push([x + (w * 0.47 * Math.cos(a)) * c - (h * 0.47 * Math.sin(a)) * sn, y + (w * 0.47 * Math.cos(a)) * sn + (h * 0.47 * Math.sin(a)) * c])
    }
    for (let i = 10; i >= 0; i--) {
      const a = -1.1 + (i / 10) * 2.4
      const r = 0.47 - 0.16 * Math.sin(Math.PI * (i / 10))
      cres.push([x + (w * r * Math.cos(a)) * c - (h * r * Math.sin(a)) * sn, y + (w * r * Math.cos(a)) * sn + (h * r * Math.sin(a)) * c])
    }
    k.hatch(cres, { angle: 60, gap: 4.4, p: 0.34, w: 2, ink: 'blue', len: 14, coverage: 0.85 })
  }
  if (o.line !== false) k.pen(sh, { closed: true, ink: 'blue', p: o.lp ?? 0.6, w: o.lw ?? 2.5 })
  const n = o.speckles ?? Math.round(w / 5)
  for (let i = 0; i < n; i++) {
    const a = R() * TAU
    const d = 0.1 + Math.sqrt(R()) * 0.28
    k.dot(x + Math.cos(a) * w * d, y + Math.sin(a) * h * d, 0.6 + R() * 0.6, { ink: R() < 0.75 ? 'sepia' : 'blue', p: 0.65 })
  }
  return sh
}

export function crater(k, x, y, rx, o = {}) {
  const R = rng('crater', x, y)
  const flat = o.flat ?? 0.3
  const ry = rx * flat
  const h = rx * (o.tall ?? 0.42)
  const base = y + h
  const spread = 1.55
  const mound = []
  for (let i = 0; i <= 10; i++) {
    const t = i / 10
    const a = Math.PI + t * Math.PI
    mound.push([x + Math.cos(a) * rx * 1.04, y + Math.sin(a) * ry * 1.05])
  }
  mound.push([x + rx * spread, base + ry * 0.2], [x + rx * 0.4, base + ry * 0.55], [x - rx * 0.5, base + ry * 0.5], [x - rx * spread, base + ry * 0.15])
  const big = rx > 30
  const w = clamp(rx * 0.18, 4, 18)
  if (o.shadow !== false) {
    const sh = [[x - rx * 0.2, base + ry * 0.1], [x + rx * 2.3, base - ry * 0.1], [x + rx * 2.6, base + ry * 0.4], [x + rx * 0.4, base + ry * 0.75]]
    k.scribble(sh, { color: o.shadowColor ?? C.umber, w: w * 0.9, p: 0.42, angle: 2, register: 0.2 })
    if (big) k.hatch(sh, { angle: 16, gap: 5, p: 0.32, w: 2.1, ink: 'blue', len: 30, coverage: 0.7 })
  }
  coat(k, mound, { color: o.base ?? C.clay, w, angle: 8, p: o.coatP ?? 1.1 })
  const left = [[x - rx * spread, base + ry * 0.15], [x - rx * 1.04, y], [x - rx * 0.5, y - ry * 0.3], [x - rx * 0.1, y + h * 0.2], [x - rx * 0.4, base + ry * 0.5]]
  tint(k, left, o.lit ?? C.sand, { w: w * 0.8, p: 0.75, angle: 60, register: 0.2, coverage: 0.9 })
  const right = [[x + rx * 0.5, y + h * 0.1], [x + rx * 1.04, y], [x + rx * spread, base + ry * 0.2], [x + rx * 0.4, base + ry * 0.55]]
  tint(k, right, o.dark ?? C.umber, { w: w * 0.8, p: 0.7, angle: -50, register: 0.2, coverage: 0.9 })
  const bowl = ellipse(x + rx * 0.04, y + ry * 0.05, rx * 0.8, ry * 0.7, 16)
  coat(k, bowl, { color: o.inside ?? C.bark, w: Math.max(3, w * 0.7), angle: 4, p: 1.05 })
  if (o.green !== false) tint(k, ellipse(x + rx * 0.1, y + ry * 0.2, rx * 0.5, ry * 0.36, 12), R() < 0.5 ? C.moss : C.deep, { w: Math.max(3, w * 0.5), p: 0.8, angle: 4, register: 0.1, coverage: 0.9 })
  k.wax(arc(x, y, rx * 0.98, Math.PI * 0.08, Math.PI * 0.92, 10, ry * 1.02), { color: o.lip ?? C.butter, w: Math.max(2.5, w * 0.45), p: 0.9, hand: 0.6 })
  k.wax(arc(x, y, rx * 0.94, Math.PI * 1.1, Math.PI * 1.6, 8, ry * 0.95), { color: o.lip ?? C.butter, w: Math.max(2.2, w * 0.32), p: 0.7, hand: 0.6 })
  if (o.pen !== false && rx > 14) {
    const line = rx > 40 ? 'blue' : 'light'
    k.pen(arc(x, y, rx * 1.02, Math.PI * 0.05, Math.PI * 0.95, 12, ry * 1.04), { ink: line, w: 2.3, p: 0.5, hand: 0.6 })
    if (rx > 24) k.pen(arc(x + rx * 0.02, y, rx * 0.82, Math.PI * 1.05, Math.PI * 1.95, 10, ry * 0.72), { ink: line, w: 2.2, p: 0.42, hand: 0.6 })
    if (rx > 40) contour(k, [[x - rx * spread, base + ry * 0.15], [x - rx * 1.2, y + h * 0.4], [x - rx * 1.02, y + 2]], { ink: 'blue', p: 0.42, run: 6 })
  }
  return { x, y, rx, ry, base }
}

export function tuft(k, x, y, h, o = {}) {
  const R = rng('tuft', x, y)
  const n = o.n ?? 5
  const colors = o.colors ?? [SAGE, C.moss, C.deep]
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / Math.max(1, n - 1) - 0.5) * 1.6 + (R() - 0.5) * 0.3
    const l = h * (0.6 + 0.5 * R())
    k.wax([[x, y], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.6], [x + Math.cos(a) * l, y + Math.sin(a) * l]], { color: R.pick(colors), w: o.w ?? clamp(h * 0.18, 2.6, 7), p: 0.8 + 0.3 * R(), hand: 0.5 })
  }
  if (o.pen) k.pen([[x - 2, y], [x + (R() - 0.5) * h * 0.4, y - h * 0.8]], { ink: o.pen, w: 2.1, p: 0.45, hand: 0.4 })
}

export function shrub(k, x, y, r, o = {}) {
  const R = rng('shrub', x, y)
  const colors = o.colors ?? [SAGE, C.moss, C.deep]
  const n = o.n ?? 4
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5
    const px = x + (t - 0.5) * r * 1.6
    const pr = r * (0.5 + 0.3 * Math.sin(t * Math.PI) + 0.1 * R())
    const py = y - pr * 0.7
    k.scribble(dense(blob(px, py, pr, pr * 0.78, R, { n: 8, wob: 0.16 }), true, 8), { color: colors[i % colors.length], w: clamp(pr * 0.42, 4, 16), p: o.p ?? 0.85, angle: -30 + 60 * R(), register: 0.3 })
  }
  if (o.light) k.wax(arc(x - r * 0.3, y - r * 0.9, r * 0.6, Math.PI * 1.1, Math.PI * 1.6, 5, r * 0.4), { color: o.light, w: clamp(r * 0.2, 3, 8), p: 0.8, hand: 0.4 })
  if (o.line) k.pen(arc(x, y - r * 0.6, r * 0.95, Math.PI * 1.08, Math.PI * 1.9, 8, r * 0.7), { ink: o.line, w: 2.2, p: 0.42 })
}

export const lerpPt = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
