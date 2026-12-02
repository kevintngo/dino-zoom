import { C } from './palette.js'
import { rng, lerp, clamp } from '../engine/rng.js'
import { spline } from '../engine/geom.js'
import { heightAt } from './paint.js'

export const SOOT = '#3B3634'
export const CHALK = '#E4DDCE'
export const ASHEN = '#5C5652'
export const TONES = [C.black, SOOT, ASHEN, C.ash, C.stone, CHALK]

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

const tone = (L) => TONES[clamp(Math.round(L * (TONES.length - 1)), 0, TONES.length - 1)]

export function strata(ink, o) {
  const R = rng(ink.seed, 'strata', o.seed ?? 0)
  const top = spline(o.top, false, 10)
  const x0 = o.x0 ?? -980
  const x1 = o.x1 ?? 980
  const floor = o.floor
  const pw = o.pow ?? 1.5
  const ph = R() * 10
  const yAt = (x, v) => {
    const t = heightAt(top, x)
    const base = lerp(t, floor, Math.pow(clamp(v), pw))
    const amp = (o.amp ?? 8) * (0.2 + 1.3 * v)
    const lam = ((o.wave ?? 260) * (0.7 + 0.9 * v)) / (Math.PI * 2)
    const roll = Math.sin(x / lam + v * 3.1 + ph) * 0.7 + Math.sin(x / (lam * 0.47) + v * 5.3 + ph * 2) * 0.3
    return base + amp * roll * Math.min(1, v * 5)
  }
  const slope = (x, v) => (yAt(x + 8, v) - yAt(x - 8, v)) / 16 / Math.max(0.05, (o.amp ?? 8) * 0.03)
  for (const pass of o.passes) {
    let v = pass.from ?? 0
    const to = pass.to ?? 1
    while (v < to) {
      const w = lerp(pass.w[0], pass.w[1], v) * (0.7 + 0.6 * R())
      let x = x0 - R() * 500
      while (x < x1) {
        const len = lerp(pass.len?.[0] ?? 260, pass.len?.[1] ?? 620, R()) * (0.6 + 0.7 * v)
        const m = Math.max(5, Math.round(len / 30))
        const tilt = (R() - 0.5) * (pass.tilt ?? 0.07)
        const bow = (R() - 0.5) * len * (pass.bow ?? 0.07)
        const pts = []
        for (let j = 0; j <= m; j++) {
          const t = j / m
          const xx = x + len * t
          pts.push([xx, yAt(xx, v) + tilt * (t - 0.5) * len + bow * Math.sin(Math.PI * t)])
        }
        const xm = x + len / 2
        const lit = -slope(xm, v) - tilt * 0.6
        const pick = pass.pick(lit, R, xm, yAt(xm, v), v)
        if (pick) ink.wax(pts, { color: pick.color, w: w * (pick.k ?? 1), p: lerp(pass.p[0], pass.p[1], R()) * (pick.pk ?? 1), hand: pass.hand ?? 1.2 })
        x += len * lerp(pass.step?.[0] ?? 0.45, pass.step?.[1] ?? 0.8, R())
      }
      const span = Math.max(30, floor - heightAt(top, 0))
      v += (w * (pass.gap ?? 0.55)) / (span * pw * Math.pow(Math.max(v, 0.04), pw - 1))
    }
  }
  return { yAt }
}

export function slant(ink, o) {
  const R = rng(ink.seed, 'slant', o.seed ?? 0)
  const a = o.angle ?? 0.36
  const ca = Math.cos(a)
  const sa = Math.sin(a)
  const [bx0, by0, bx1, by1] = o.box
  const cx = (bx0 + bx1) / 2
  const cy = (by0 + by1) / 2
  const half = Math.hypot(bx1 - bx0, by1 - by0) / 2
  let v = -half
  while (v < half) {
    const w = lerp(o.w[0], o.w[1], R())
    let u = -half - R() * 300
    while (u < half) {
      const len = lerp(o.len[0], o.len[1], R())
      const mid = u + len / 2
      const px = cx + mid * ca - v * sa
      const py = cy + mid * sa + v * ca
      const bow = (R() - 0.5) * len * 0.06
      const pts = []
      for (let j = 0; j <= 4; j++) {
        const t = j / 4
        const uu = u + len * t
        const vv = v + bow * Math.sin(Math.PI * t) + (R() - 0.5) * 3
        pts.push([cx + uu * ca - vv * sa, cy + uu * sa + vv * ca])
      }
      if (px > bx0 - 200 && px < bx1 + 200 && py > by0 - 200 && py < by1 + 200) {
        const pick = o.pick ? o.pick(px, py, R) : { color: R.pick(o.colors), p: lerp(o.p[0], o.p[1], R()) }
        if (pick) ink.wax(pts, { color: pick.color, w: w * (pick.k ?? 1), p: pick.p, hand: o.hand ?? 1.3 })
      }
      u += len * lerp(0.5, 0.85, R())
    }
    v += w * (o.gap ?? 0.6) * (0.8 + 0.4 * R())
  }
}

export function lip(ink, pts, o = {}) {
  const R = rng(ink.seed, 'lip', pts[0][0], pts[0][1])
  const path = spline(pts, false, 10)
  let i = 0
  while (i < path.length - 3) {
    const run = 3 + Math.floor(R() * 6)
    const seg = path.slice(i, Math.min(path.length, i + run + 1)).map((p) => [p[0], p[1] + (o.dy ?? 3)])
    if (seg.length > 2 && R() < (o.density ?? 0.75)) ink.wax(seg, { color: o.color ?? C.stone, w: (o.w ?? 6) * (0.7 + 0.6 * R()), p: o.p ?? 0.9, hand: 0.6 })
    i += run + Math.floor(R() * 3)
  }
}

export function drift(ink, x0, x1, y, h, o = {}) {
  const R = rng(ink.seed, 'drift', x0, y)
  const toward = o.toward ?? 1
  const n = o.n ?? 5
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1)
    const pts = []
    for (let j = 0; j <= 8; j++) {
      const t = j / 8
      const x = lerp(x0, x1, t)
      const rise = toward > 0 ? Math.pow(t, 1.6) : Math.pow(1 - t, 1.6)
      const hump = Math.sin(Math.PI * t) * 0.35
      pts.push([x, y - h * (rise * 0.8 + hump) * (1 - k * 0.75) + k * h * 0.25])
    }
    const c = k < 0.25 ? CHALK : k < 0.5 ? C.stone : k < 0.8 ? C.ash : ASHEN
    ink.wax(pts, { color: c, w: (o.w ?? 10) * (1 - k * 0.3), p: (o.p ?? 1) * (0.85 + 0.25 * R()), hand: 0.9, seed: o.seed != null ? o.seed + i : undefined, boil: o.boil })
  }
}

export function heap(ink, x, y, rx, ry, a = 1, o = {}) {
  const sd = o.seed ?? 0
  const R = rng('heap', x, y, sd)
  const n = o.n ?? Math.max(5, Math.round(ry / 5))
  const lean = o.lean ?? -0.25
  const out = []
  for (let i = 0; i < n; i++) {
    const h = i / (n - 1)
    const hw = rx * Math.sqrt(Math.max(0.02, 1 - h * h)) * (1.04 - 0.04 * R())
    const pts = []
    for (let j = 0; j <= 10; j++) {
      const u = j / 10
      const sx = lerp(-hw, hw, u)
      const smile = ry * 0.16 * (1 - h) * Math.sqrt(Math.max(0, 1 - (sx / hw) ** 2))
      pts.push([x + sx + lean * ry * h * 0.6, y - ry * h + smile])
    }
    out.push(pts)
    const L = clamp(0.38 + h * 0.45 + (R() - 0.5) * 0.1, 0, 1)
    ink.wax(pts, { color: tone(L), w: clamp(ry * 0.34, 5, 16) * (1 - h * 0.25), p: clamp((o.p ?? 1.05) * a, 0.01, 1.15), hand: 0.8, seed: sd * 100 + i, boil: 0.06 })
  }
  const shade = []
  for (let j = 0; j <= 8; j++) {
    const t = -0.2 + (j / 8) * 1.7
    shade.push([x + Math.cos(t) * rx * 0.82, y - Math.sin(t) * ry * 0.75 + ry * 0.1])
  }
  ink.wax(shade, { color: ASHEN, w: clamp(ry * 0.3, 4, 12), p: clamp(0.75 * a, 0.01, 0.9), hand: 0.8, seed: sd * 100 + 60, boil: 0.06 })
  const crest = []
  for (let j = 0; j <= 8; j++) {
    const t = Math.PI * 0.55 + (j / 8) * Math.PI * 0.4
    crest.push([x + Math.cos(t) * rx * 0.86 + lean * ry * 0.4, y - Math.sin(t) * ry * 0.92 + 2])
  }
  ink.wax(crest, { color: CHALK, w: clamp(ry * 0.14, 2.4, 6), p: clamp(0.85 * a, 0.01, 0.95), hand: 0.7, seed: sd * 100 + 61, boil: 0.06 })
  ink.wax([[x - rx * 0.3, y + 2], [x + rx * 0.4, y + 3], [x + rx * 1.15, y + 1]], { color: SOOT, w: 3.4, p: clamp(0.8 * a, 0.01, 0.85), hand: 0.6, seed: sd * 100 + 62, boil: 0.06 })
  return out
}

export function deadTree(ink, x, y, h, o = {}) {
  const R = rng(ink.seed, 'dead', x, y)
  const lean = (R() - 0.5) * 0.16 + (o.lean ?? 0)
  const tw = clamp(h * 0.06, 2.5, 12)
  const top = [x + Math.sin(lean) * h, y - Math.cos(lean) * h]
  const color = o.color ?? C.black
  const trunk = [[x, y + 2], [x + Math.sin(lean) * h * 0.5 + (R() - 0.5) * 3, y - h * 0.5], top]
  ink.wax(trunk, { color, w: tw * 1.6, p: o.p ?? 1.05, hand: 0.4 })
  const n = o.branches ?? 2 + Math.floor(R() * 3)
  for (let i = 0; i < n; i++) {
    const t = 0.45 + 0.5 * R()
    const b = [lerp(x, top[0], t), lerp(y, top[1], t)]
    const side = R() < 0.5 ? -1 : 1
    const ang = -Math.PI / 2 + side * (0.5 + 0.6 * R())
    const len = h * (0.18 + 0.22 * R())
    const tip = [b[0] + Math.cos(ang) * len, b[1] + Math.sin(ang) * len]
    ink.wax([b, [(b[0] + tip[0]) / 2 + side * 2, (b[1] + tip[1]) / 2], tip], { color, w: tw * 0.7, p: o.p ?? 1, hand: 0.5 })
  }
  if (o.snap) ink.wax([[top[0] - tw, top[1] + 2], [top[0] + tw * 0.4, top[1] - tw * 0.8], [top[0] + tw, top[1] + 3]], { color, w: tw, p: 1, hand: 0.2 })
}
