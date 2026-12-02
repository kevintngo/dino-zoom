import { C } from './palette.js'
import { rng, TAU, clamp, lerp, smooth, noise1 } from '../engine/rng.js'
import { arc } from '../engine/geom.js'
import { spiral } from './paint.js'

export const WHITE = '#FFFDF5'

export function glowIn(ink, cx, cy, stops, o = {}) {
  const R = rng(ink.seed, 'glow-in', cx, cy, stops.length)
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
  const marks = []
  let r = o.r1 ?? stops[stops.length - 1].r
  const r0 = o.r0 ?? stops[0].r
  while (r > r0) {
    const w = (o.w ?? 34) * (1 + (r / 1400) * (o.grow ?? 1))
    marks.push([r, ink.strokes])
    if (o.rank) ink.order = o.rank(r) * (o.scale ?? 1)
    else if (o.scale != null) ink.order = ink.strokes * o.scale
    const reach = (o.len ?? 230) * (0.8 + r / 900)
    const da = o.below != null ? Math.asin(clamp((o.below - cy) / r, -1, 1)) : 0
    const e0 = o.below != null ? Math.PI - da : a0
    const e1 = o.below != null ? TAU + da : a1
    const sd0 = R() * 100
    const piece = (a, b) => {
      const rr = r + (R() - 0.5) * w * 0.5
      const st = colorAt(rr + (R() - 0.5) * mix * 2)
      const n = Math.max(5, Math.round((Math.abs(b - a) * rr) / 36))
      const wob = o.wob ?? 0
      const pts = []
      for (let i = 0; i <= n; i++) {
        const q = lerp(a, b, i / n)
        const e = wob ? wob * w * noise1(sd0 + q * rr * 0.012, 3) : 0
        pts.push([cx + Math.cos(q) * (rr + e), cy + Math.sin(q) * (rr + e) * (o.squash ?? 1)])
      }
      ink.wax(pts, { color: st.color, w: w * (0.85 + 0.35 * R()), p: clamp((st.p ?? o.p ?? 0.8) + (R() - 0.5) * 0.16, 0.2, 1.25), boil: o.boil ?? 0.1 })
    }
    if (o.whole) {
      const sw = R() < 0.5
      piece(sw ? e1 : e0, sw ? e0 : e1)
    } else if (o.halves) {
      const top = (e0 + e1) / 2 + (R() - 0.5) * 0.5
      const cutL = lerp(e0, top, 0.3 + 0.4 * R())
      const cutR = lerp(top, e1, 0.3 + 0.4 * R())
      piece(e0, cutL + 0.04)
      piece(cutL, top + 0.03)
      piece(e1, cutR - 0.04)
      piece(cutR, top - 0.03)
    } else {
      let a = e0 - R() * 0.06
      while (a < e1) {
        const span = (reach / r) * (0.55 + 0.9 * R())
        const b = Math.min(e1, a + span)
        const flip = R() < 0.5
        piece(flip ? b : a, flip ? a : b)
        if (b >= e1) break
        a = b - span * 0.14 * R()
      }
    }
    r -= w * (o.pitch ?? 0.56)
  }
  marks.push([r0, ink.strokes])
  if (o.rank || o.scale != null) ink.order = null
  return (d) => {
    for (let i = 0; i < marks.length; i++) if (marks[i][0] <= d) return marks[i][1]
    return marks[marks.length - 1][1]
  }
}

export function bloom(S, at, r, o = {}) {
  const k = S.layer('bloom', { rho: 1, veil: true, undraw: o.undraw ?? [0.56, 0.8] })
  const R = rng('impact-bloom')
  const [x, y] = at
  k.boilWax = 0.1
  for (let i = 0; i < 5; i++) {
    k.wax(spiral(x, y, r + 7 - i * 2, 7.6 - i * 0.5, { core: 0.02, start: R() * 6, dir: i % 2 ? -1 : 1, per: 16 }), { color: i % 2 ? C.ivory : WHITE, w: 19, p: 1.22, hand: 1.1 })
  }
  k.wax(spiral(x - 4, y - 3, r * 0.9, 2.6, { core: 0.5, start: R() * 6, dir: -1 }), { color: C.butter, w: 12, p: 0.34, hand: 1.5 })
  k.wax(arc(x, y, r - 10, 0.6, 0.6 + TAU * 0.94, 46), { color: C.butter, w: 10, p: 0.72, hand: 0.9 })
  k.wax(arc(x, y, r - 4, 2.4, 2.4 + TAU * 0.9, 46), { color: C.marigold, w: 6, p: 0.5, hand: 0.8 })
  k.wax(spiral(x - 8, y - 10, r * 0.5, 2.6, { core: 0.06, start: R() * 6 }), { color: WHITE, w: 20, p: 1.2, hand: 1.1 })
  const tail = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    const a = -0.95 + 0.62 * t
    const rr = r - 10 + 900 * Math.pow(1 - t, 1.15)
    tail.push([x + Math.sin(-a) * rr * 0.62 + 5 * Math.sin(t * 7.3) + 3 * Math.sin(t * 17), y - Math.cos(a) * rr])
  }
  k.pen(tail, { color: C.scarlet, body: 0.8, w: 2.3, p: 0.62, hand: 1.4 })
  k.wax(tail.slice(12), { color: C.scarlet, w: 3, p: 0.45, hand: 0.4 })
  const n = o.rays ?? 34
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (R() - 0.5) * 0.1
    const r0 = r + 9 + R() * 6
    const r1 = r + (i % 2 ? 20 + R() * 34 : 44 + R() * 74) * (i % 5 === 0 ? 1.3 : 1)
    const bend = (R() - 0.5) * 0.05
    const pts = [r0, (r0 + r1) / 2, r1].map((rr, j) => [x + Math.cos(a + bend * j) * rr, y + Math.sin(a + bend * j) * rr])
    const kind = i % 3
    if (kind === 0) k.pen(pts, { ink: 'light', w: 2.1, p: 0.36 + 0.14 * R(), hand: 0.4 })
    else k.pen(pts, { color: kind === 1 ? C.marigold : C.tangerine, body: 0.5, w: 2.2, p: 0.42 + 0.2 * R(), hand: 0.4 })
  }
  const rim = S.layer('rim', { rho: 1 })
  rim.ellipse(x, y, r + 5, r + 5, { tool: 'wax', color: C.butter, w: 7, p: 0.7, n: 44 })
  rim.ellipse(x, y, r + 3, r + 3, { ink: 'light', p: 0.42, w: 2.2, n: 44 })
  return { k, rim }
}

export function ring(o = {}) {
  const period = o.period ?? 12
  const travel = o.travel ?? 9.5
  const r0 = o.r0 ?? 150
  const r1 = o.r1 ?? 1150
  const k = o.k ?? 0.85
  const at = (t) => {
    const u = (((t % period) + period) % period) / travel
    return u <= 1 ? { u, r: r0 + (r1 - r0) * Math.pow(u, k), cycle: Math.floor(t / period) } : null
  }
  const since = (t, d) => {
    const u = Math.pow(clamp((d - r0) / (r1 - r0)), 1 / k)
    let s = (((t % period) + period) % period) - u * travel
    if (s < 0) s += period
    return s
  }
  return { at, since, period, travel, r0, r1 }
}

export function light(S, at, wave, o = {}) {
  const [cx, cy] = at
  const trees = o.trees ?? []
  return S.live('light', { rho: 1 }, (k, t, env) => {
    const f = env.f ?? 0
    const g = 1 - smooth(0.3, 0.5, f)
    const w = wave.at(t)
    if (w && g > 0.02) {
      const p = g * smooth(0, 0.07, w.u) * (1 - smooth(0.5, 1, w.u))
      const c = w.cycle
      const n = 96
      const lead = []
      const pale = []
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU
        const wob = 11 * noise1(a * 2.4 + c * 5.3, 7) + 5 * noise1(a * 7.1 + c * 2.1, 11) + 3 * noise1(t * 0.6 + a * 3, 13)
        lead.push([cx + Math.cos(a) * (w.r + wob), cy + Math.sin(a) * (w.r + wob)])
        const wob2 = 9 * noise1(a * 2.9 + c * 3.7, 17) + 4 * noise1(a * 6.3 + c, 19)
        pale.push([cx + Math.cos(a) * (w.r - 7 + wob2), cy + Math.sin(a) * (w.r - 7 + wob2)])
      }
      if (p > 0.03) {
        k.pen(lead, { closed: true, ink: 'blue', w: 2.4, p: 0.42 * p, hand: 0.7, seed: 1 + c * 7, boil: 0.3 })
        k.pen(pale, { closed: true, ink: 'light', w: 2.3, p: 0.55 * p, hand: 0.8, seed: 2 + c * 7, boil: 0.3 })
        const Re = rng('echo', c)
        let a = Re() * TAU
        let j = 0
        while (a < Re() * 0.4 + TAU && j < 14) {
          const span = 0.18 + Re() * 0.32
          const rr = w.r + 12 + 6 * noise1(a * 3 + c, 23)
          k.wax(arc(cx, cy, rr, a, a + span, Math.max(4, Math.round((span * rr) / 30))), { color: Re() < 0.75 ? C.marigold : C.butter, w: 5 + Re() * 2, p: 0.85 * p, hand: 0.6, seed: 40 + j + c * 31, boil: 0.25 })
          a += span + 0.12 + Re() * 0.5
          j++
        }
      }
    }
    const leaves = Math.round(18 * (1 - smooth(0.08, 0.22, f)))
    for (let i = 0; i < leaves && trees.length; i++) {
      const R = rng('impact-leaf', i)
      const src = trees[i % trees.length]
      const side = Math.sign(src[0] - cx) || 1
      const dx = side * (0.75 + 0.3 * R())
      const dy = 0.35 + 0.45 * R()
      const dl = Math.hypot(dx, dy)
      const life = 6 + 4 * R()
      const u = (t / life + R()) % 1
      const fade = smooth(0, 0.12, u) * (1 - smooth(0.7, 1, u))
      if (fade < 0.03) continue
      const go = (160 + 300 * R()) * u
      const x = src[0] + (R() - 0.5) * 50 + (dx / dl) * go + 12 * Math.sin(t * 2.1 + i)
      const y = src[1] + (R() - 0.5) * 30 + (dy / dl) * go - 40 * Math.sin(Math.PI * u) + 7 * Math.sin(t * 3.3 + i * 2)
      const a = R() * TAU + t * (1.2 + 1.6 * R()) * Math.sign(dx || 1)
      const l = 7 + 4 * R()
      const ex = Math.cos(a) * l
      const ey = Math.sin(a) * l * 0.7
      const leaf = [[x - ex, y - ey], [x - ey * 0.18, y + ex * 0.18], [x + ex, y + ey]]
      k.wax(leaf, { color: R.pick([C.leaf, C.deep, C.marigold, C.butter, C.pine, C.marigold]), w: 6, p: 1.12 * fade, hand: 0.3, seed: 200 + i, boil: 0.2 })
      if (R() < 0.4) k.pen([[x - ex * 0.9, y - ey * 0.9], [x + ex * 0.9, y + ey * 0.9]], { ink: 'blue', w: 1.8, p: 0.45 * fade, hand: 0.2, seed: 300 + i, boil: 0.2 })
    }
    const ash = Math.round((12 + 22 * smooth(0.04, 0.3, f)) * (1 - smooth(0.42, 0.56, f)))
    for (let i = 0; i < ash; i++) {
      const R = rng('impact-ash', i)
      const a = -Math.PI - 0.15 + (Math.PI + 0.3) * R()
      const life = 9 + 5 * R()
      const u = (t / life + R()) % 1
      const fade = smooth(0, 0.15, u) * (1 - smooth(0.7, 1, u))
      if (fade < 0.03) continue
      const rr = 160 + 40 * R() + (260 + 260 * R()) * u
      const x = cx + Math.cos(a) * rr + 8 * Math.sin(t * 1.3 + i)
      const y = cy + Math.sin(a) * rr * 0.9 + 5 * Math.sin(t * 1.9 + i * 3) + 30 * u
      const s = t * (0.8 + R()) + i
      const l = 1.6 + 1.6 * R()
      k.wax([[x - Math.cos(s) * l, y - Math.sin(s) * l], [x + Math.cos(s) * l, y + Math.sin(s) * l]], { color: R.pick([C.ash, C.stone, C.slate, C.ash]), w: 3.2, p: 0.95 * fade, hand: 0.2, seed: 400 + i, boil: 0.2 })
    }
  })
}
