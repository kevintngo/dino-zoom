import { C } from './palette.js'
import { rng, TAU, lerp, clamp } from '../engine/rng.js'
import { dense, blob, spline, arc, ellipse, inside } from '../engine/geom.js'
import { frond } from './plants.js'
import { coat, tint } from './beast.js'

export const NIGHT = '#17203A'
export const SHADE = '#0F1524'
export const LINE = '#0A0E19'

export function rimLine(k, pts, o = {}) {
  const R = rng(k.seed, 'rimline', pts[0][0], pts[0][1], pts.length)
  const path = spline(pts, false, o.step ?? 6)
  let i = 0
  while (i < path.length - 2) {
    const run = Math.max(2, Math.round((o.run ?? 8) * (0.5 + R())))
    const seg = path.slice(i, Math.min(path.length, i + run + 1)).map((p) => [p[0], p[1] + (o.dy ?? 0)])
    if (seg.length > 2 && R() < (o.keep ?? 0.8)) {
      const c = R() < (o.mix ?? 0.6) ? o.color ?? C.mist : o.alt ?? C.dusk
      k.wax(seg, { color: c, w: (o.w ?? 3.4) * (0.75 + 0.5 * R()), p: (o.p ?? 0.8) * (0.8 + 0.3 * R()), hand: 0.5, boil: o.boil })
    }
    i += run + Math.round((o.gap ?? 3) * R())
  }
}

export function ticks(k, pts, o = {}) {
  const R = rng(k.seed, 'ticks', pts[0][0], pts[0][1], pts.length)
  const path = spline(pts, false, o.step ?? 7)
  const colors = o.colors ?? [SHADE, NIGHT]
  for (const p of path) {
    if (R() > (o.density ?? 0.7)) continue
    const h = (o.h ?? 12) * (0.45 + R())
    const lean = (R() - 0.5) * h * 0.8 + (o.lean ?? 0) * h
    const base = [p[0] + (R() - 0.5) * 5, p[1] + 2 + R() * 3]
    const tip = [base[0] + lean, base[1] - h]
    const mid = [base[0] + lean * 0.3, base[1] - h * 0.6]
    k.wax([base, mid, tip], { color: R.pick(colors), w: (o.w ?? 3.6) * (0.7 + 0.6 * R()), p: 0.7 + 0.35 * R(), hand: 0.5 })
    if (o.lit && R() < o.lit) k.wax([mid, tip], { color: o.litColor ?? C.mist, w: 2.2, p: 0.75, hand: 0.4 })
  }
}

export function rock(k, x, y, rx, ry, o = {}) {
  const R = rng(k.seed, 'rock', x, y)
  const n = 11
  const top = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = Math.PI + t * Math.PI
    const wob = 1 + (R() - 0.5) * 0.22
    top.push([x + Math.cos(a) * rx * (1 + (R() - 0.5) * 0.08), y + Math.sin(a) * ry * wob])
  }
  const shape = dense([...top, [x + rx * 0.92, y + ry * 0.12], [x, y + ry * 0.16], [x - rx * 0.92, y + ry * 0.12]], true, 5)
  if (o.shadow !== false) {
    const sh = dense(ellipse(x + (o.lean ?? 0) * rx * 0.3, y + ry * 0.26, rx * 1.15, ry * 0.32, 12), true, 6)
    k.scribble(sh, { color: SHADE, w: clamp(ry * 0.3, 5, 14), p: 1.05, angle: 2, register: 0.15 })
  }
  coat(k, shape, { color: o.base ?? NIGHT, w: clamp(ry * 0.45, 5, 18), angle: 18 + R() * 30 })
  tint(k, dense(top.slice(1, -1).concat([[x + rx * 0.5, y - ry * 0.35], [x - rx * 0.5, y - ry * 0.3]]), true, 5), o.face ?? C.slate, { w: clamp(ry * 0.32, 4, 12), p: o.faceP ?? 0.5, angle: -30, register: 0.2, coverage: 0.8 })
  tint(k, dense([[x - rx * 0.9, y + ry * 0.05], [x - rx * 0.4, y - ry * 0.4], [x + rx * 0.3, y - ry * 0.2], [x + rx * 0.9, y + ry * 0.05], [x, y + ry * 0.12]], true, 5), SHADE, { w: clamp(ry * 0.3, 4, 12), p: 0.7, angle: 12, register: 0.15, coverage: 0.9 })
  const lit = top.slice(2, n - 1).map((p) => [p[0], p[1] + clamp(ry * 0.06, 1, 3)])
  rimLine(k, lit, { color: o.rim ?? C.mist, alt: C.ivory, mix: 0.7, w: clamp(ry * 0.14, 2.4, 5), p: 1, run: 5, gap: 2, step: 4, keep: 0.85 })
  if (o.pen !== false) {
    const low = [top[0], [x - rx * 0.92, y + ry * 0.12], [x, y + ry * 0.16], [x + rx * 0.92, y + ry * 0.12], top[n]]
    k.pen(dense(low, false, 4), { color: LINE, body: 0.95, w: o.lw ?? 2.4, p: 0.7, hand: 0.6 })
  }
  if (o.cracks !== false && rx > 20) {
    for (let i = 0; i < 2; i++) {
      const cx = x + (R() - 0.5) * rx * 0.8
      const cy = y - ry * (0.2 + 0.35 * R())
      k.pen([[cx, cy], [cx + (R() - 0.5) * 8, cy + ry * 0.2], [cx + (R() - 0.5) * 10, cy + ry * 0.38]], { color: LINE, body: 0.9, w: 2.1, p: 0.6, hand: 0.6 })
    }
  }
  return shape
}

export function sleeper(k, x, y, s, o = {}) {
  const R = rng(k.seed, 'sleeper', x, y)
  const d = o.dir ?? 1
  const P = (p) => [x + d * p[0] * s, y + p[1] * s]
  const tail = [[-108, -12, 13, 13], [-150, -6, 8, 8], [-190, -2, 5, 5], [-226, 0, 2.5, 2.5], [-246, -2, 1, 1]]
  const body = [[-120, 0], [-112, -22], [-84, -46], [-40, -62], [10, -64], [52, -52], [86, -34], [104, -14], [110, 0]]
  const neck = [[78, -38], [112, -54], [140, -58], [166, -48], [180, -28], [184, -10], [178, 0]]
  const neckBot = [[176, 2], [166, -10], [158, -28], [140, -40], [116, -36], [96, -18]]
  const headPts = [[170, 2], [176, -9], [192, -10], [206, -4], [208, 2]]
  const col = o.color ?? SHADE
  const tone = o.tone ?? NIGHT
  for (let i = 0; i < tail.length - 1; i++) {
    const a = P(tail[i])
    const b = P(tail[i + 1])
    k.wax([a, b], { color: col, w: Math.max(3, (tail[i][2] + tail[i + 1][2]) * s), p: 1.15, hand: 0.4 })
  }
  const bodyPoly = dense(body.map(P), true, 6)
  coat(k, bodyPoly, { color: col, w: 14 * s + 4, angle: 8 })
  tint(k, dense([[-100, -10], [-70, -40], [-20, -56], [40, -52], [80, -30], [60, -16], [0, -24], [-60, -16]].map(P), true, 6), tone, { w: 10 * s + 3, p: 0.8, angle: -14, coverage: 0.9 })
  const neckPoly = dense([...neck, ...neckBot].map(P), true, 4)
  coat(k, neckPoly, { color: col, w: 8 * s + 3, angle: 60 })
  const head = dense(headPts.map(P), true, 3)
  coat(k, head, { color: col, w: 5 * s + 2, angle: 0 })
  rimLine(k, body.slice(1, 8).map((p) => P([p[0], p[1] + 2])), { color: o.rim ?? C.dusk, alt: C.mist, mix: 0.55, w: 3.2 * Math.sqrt(s) + 1, p: 0.85, run: 9, gap: 3, step: 5, keep: 0.9 })
  rimLine(k, neck.slice(0, 5).map((p) => P([p[0], p[1] + 1.5])), { color: o.rim ?? C.dusk, alt: C.mist, mix: 0.5, w: 2.6 * Math.sqrt(s) + 1, p: 0.8, run: 6, gap: 2, step: 4, keep: 0.85 })
  for (let i = 0; i < 4; i++) {
    const t = 0.2 + i * 0.18 + (R() - 0.5) * 0.05
    const p = P([lerp(-90, 80, t), -50 * Math.sin(Math.PI * t) - 4])
    k.wax([p, [p[0] + d * 3 * s, p[1] + 26 * s]], { color: tone, w: 4 * s + 2, p: 0.6, hand: 0.5 })
  }
}

export function darkFern(k, x, y, s, o = {}) {
  const R = rng(k.seed, 'darkfern', x, y)
  const n = o.n ?? 6
  const colors = o.colors ?? [SHADE, NIGHT]
  const spread = o.spread ?? 2.2
  const lean = o.lean ?? 0
  k.sway({ root: [x, y], height: 160 * s, amp: o.amp ?? 5, phase: R() }, () => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5
      const ang = -Math.PI / 2 + lean + (t - 0.5) * spread + (R() - 0.5) * 0.2
      const len = (130 + 60 * R()) * s * (1 - 0.3 * Math.abs(t - 0.5))
      const curl = (t - 0.5) * 2 * (0.8 + 0.5 * R())
      const fx = x + (t - 0.5) * 12 * s
      if (o.halo) {
        const Rh = rng(k.seed, 'halo', i, x, y)
        k.at({ x: 0, y: -2.6 }, () => frond(k, fx, y, len, ang, { curl, R: Rh, colors: [o.halo], wide: o.wide ?? 0.26, p: 0.75, stem: o.halo, w: o.w }))
      }
      const Rf = rng(k.seed, 'halo', i, x, y)
      const mid = frond(k, fx, y, len, ang, { curl, R: o.halo ? Rf : R, colors, wide: o.wide ?? 0.26, p: 1.05, stem: colors[0], w: o.w })
      if (o.rim !== false && R() < (o.lit ?? 0.7)) {
        const rib = mid.slice(2, 10).map((p) => [p[0], p[1] - 1.5])
        k.wax(rib, { color: o.rimColor ?? C.dusk, w: 2.6, p: 0.8, hand: 0.4 })
      }
    }
  })
}

export function nightCycad(k, x, y, s = 1, o = {}) {
  const R = rng(k.seed, 'ncycad', x, y)
  const h = (o.h ?? 80) * s
  const tw = (o.tw ?? 30) * s
  const trunk = dense([[x - tw * 0.55, y], [x - tw * 0.62, y - h * 0.5], [x - tw * 0.4, y - h], [x + tw * 0.4, y - h], [x + tw * 0.62, y - h * 0.5], [x + tw * 0.55, y]], true, 6)
  const top = [x, y - h * 0.96]
  const dark = o.colors ?? [SHADE, NIGHT]
  const lit = o.lit ?? C.dusk
  k.sway({ root: top, height: 170 * s, amp: o.amp ?? 4, phase: R() }, () => {
    const n = o.n ?? 11
    const back = []
    const front = []
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const ang = -Math.PI / 2 + (t - 0.5) * 3.2 + (R() - 0.5) * 0.15
      const len = (120 + 50 * R()) * s
      const curl = (t - 0.5) * 2.6 + (R() - 0.5) * 0.2
      ;(i % 2 ? front : back).push({ ang, len, curl })
    }
    for (const f of back) frond(k, top[0], top[1], f.len, f.ang, { curl: f.curl, R, colors: [SHADE, SHADE], wide: 0.2, stem: SHADE, p: 1.05, pairs: clamp(Math.round(f.len / 8), 8, 20) })
    k.scribble(trunk, { color: SHADE, w: 12 * s, p: 1.1, angle: 80, register: 0.2 })
    k.scribble(trunk, { color: o.bark ?? C.bark, w: 8 * s, p: 0.45, angle: -70, register: 0.4, coverage: 0.6 })
    k.cross(trunk, { angle: -38, cross: 76, gap: 9 * s, p: 0.55, w: 2.4, color: LINE, body: 0.9 })
    rimLine(k, [[x - tw * 0.4, y - h], [x - tw * 0.6, y - h * 0.5], [x - tw * 0.52, y - h * 0.1]].map((p) => [p[0] + 2, p[1]]), { color: lit, alt: C.mist, mix: 0.7, w: 2.6, p: 0.8, run: 4, gap: 2, step: 4 })
    for (const f of front) {
      const mid = frond(k, top[0], top[1], f.len, f.ang, { curl: f.curl, R, colors: dark, wide: 0.2, stem: SHADE, p: 1.05, pairs: clamp(Math.round(f.len / 8), 8, 20) })
      if (R() < (o.litN ?? 0.6)) k.wax(mid.slice(1, 9).map((p) => [p[0], p[1] - 1.5]), { color: lit, w: 2.4, p: 0.75, hand: 0.4 })
    }
  })
}

export function nightTreeFern(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'ntreefern', x, y)
  const tw = clamp(h * 0.05, 5, 16)
  const lean = o.lean ?? 0
  const top = [x + Math.sin(lean) * h, y - Math.cos(lean) * h]
  const trunk = [[x, y], [x + Math.sin(lean) * h * 0.5 + (R() - 0.5) * 6, y - Math.cos(lean) * h * 0.5], top]
  const lit = o.lit ?? C.dusk
  k.sway({ root: [x, y], height: h * 1.5, amp: o.amp ?? 3, phase: R() }, () => {
    const n = o.n ?? 12
    const fr = []
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      fr.push({ ang: -Math.PI / 2 + lean + (t - 0.5) * 3.7 + (R() - 0.5) * 0.14, len: h * (0.5 + 0.25 * R()), curl: (t - 0.5) * 3.0 })
    }
    for (let i = 0; i < n; i += 2) frond(k, top[0], top[1], fr[i].len, fr[i].ang, { curl: fr[i].curl, R, colors: [SHADE, SHADE], wide: 0.22, stem: SHADE, p: 1.05 })
    k.wax(trunk, { color: SHADE, w: tw * 1.7, p: 1.15, hand: 0.4 })
    k.wax(trunk.map((p) => [p[0] - tw * 0.35, p[1]]), { color: o.bark ?? C.bark, w: tw * 0.5, p: 0.5, hand: 0.4 })
    const m = Math.round(h / 13)
    for (let i = 1; i < m; i++) {
      const t = i / m
      const px = lerp(x, top[0], t)
      const py = lerp(y, top[1], t)
      k.pen([[px - tw * 0.8, py + 3], [px + tw * 0.8, py - 3]], { color: LINE, body: 0.9, w: 2.2, p: 0.6, hand: 0.2 })
    }
    rimLine(k, trunk.map((p) => [p[0] - tw * 0.78, p[1]]), { color: lit, alt: C.mist, mix: 0.6, w: 2.6, p: 0.75, run: 5, gap: 4, step: 5, keep: 0.7 })
    for (let i = 1; i < n; i += 2) {
      const mid = frond(k, top[0], top[1], fr[i].len, fr[i].ang, { curl: fr[i].curl, R, colors: o.colors ?? [NIGHT, SHADE], wide: 0.22, stem: SHADE, p: 1.05 })
      if (R() < 0.75) k.wax(mid.slice(1, 10).map((p) => [p[0], p[1] - 1.5]), { color: lit, w: 2.6, p: 0.8, hand: 0.4 })
    }
  })
}

export function sleepyFly(k, x, y, s = 1, o = {}) {
  k.at({ x, y, rot: o.rot ?? 0, flip: o.flip }, () => {
    for (const [cx, cy, len, rot] of [[-9, -8, 15, -0.55], [-7, -5, 13, -0.3], [-8, 6, 13, 0.42], [-6, 3.5, 11, 0.2]]) {
      const w = ellipse(cx * s, cy * s, len * s, 2.4 * s, 14, rot)
      k.scribble(w, { color: C.mist, w: 2.6, p: 0.5, angle: (rot * 180) / Math.PI, register: 0 })
      k.pen(w, { ink: 'white', w: 1.6, p: 0.5, hand: 0.2, closed: true })
    }
    k.wax([[-36 * s, 2 * s], [-18 * s, 0.8 * s], [-2 * s, 0]], { color: o.color ?? C.tangerine, w: 4.2 * s, p: 1.15, hand: 0.2 })
    k.wax([[-2 * s, 0], [6 * s, -0.6 * s]], { color: C.clay, w: 6.6 * s, p: 1.15, hand: 0 })
    k.wax([[8 * s, -1 * s], [10 * s, -0.6 * s]], { color: C.clay, w: 6 * s, p: 1.15, hand: 0 })
    for (let i = 0; i < 4; i++) k.pen([[-28 * s + i * 6 * s, 0.4 * s], [-28 * s + i * 6 * s, 2.4 * s]], { color: C.bark, body: 0.8, w: 1.6, p: 0.6, hand: 0 })
    k.dot(10.5 * s, -2 * s, 1.4 * s, { ink: 'white', p: 0.8 })
    for (const dx of [-1, 2.5, 6]) k.pen([[dx * s, 2 * s], [(dx - 1.5) * s, 6 * s], [(dx - 0.5) * s, 8.5 * s]], { color: LINE, body: 0.9, w: 1.7, p: 0.75, hand: 0 })
  })
}

export function water(k, poly, o = {}) {
  k.scribble(poly, { color: o.base ?? C.navy, w: o.w ?? 18, p: 1.15, angle: 1, rows: 30, register: 0, inset: 0.5 })
  k.scribble(poly, { color: o.tone ?? C.dusk, w: (o.w ?? 18) * 0.8, p: o.toneP ?? 0.4, angle: -2, rows: 10, register: 0.3, coverage: 0.7 })
}

export function moonPath(k, cx, y0, y1, half0, half1, o = {}) {
  const R = rng(k.seed, 'moonpath', cx, y0)
  const n = o.n ?? 12
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0
    const y = lerp(y0, y1, Math.pow(t, o.pow ?? 1.15)) + (R() - 0.5) * 3
    const half = lerp(half0, half1, t)
    const g = lerp(1, o.grow ?? 1.6, t)
    const m = 1 + Math.floor(R() * (o.per ?? 4))
    for (let j = 0; j < m; j++) {
      const u = (R() * 2 - 1)
      const xc = cx + Math.sign(u) * Math.pow(Math.abs(u), 0.8) * half
      const edge = 1 - Math.abs(xc - cx) / (half + 1)
      const len = (8 + R() * 34 * (0.3 + edge)) * g
      const sag = (R() - 0.5) * 3 * g
      const c = R() < 0.16 ? C.butter : R() < 0.45 + 0.35 * edge ? C.ivory : C.mist
      k.wax([[xc - len / 2, y + (R() - 0.5) * 1.5], [xc - len / 6, y + sag], [xc + len / 4, y + sag * 0.7], [xc + len / 2, y + (R() - 0.5) * 1.5]], { color: c, w: (o.w ?? 4) * (0.5 + 0.5 * R()) * Math.sqrt(g), p: 0.8 + 0.3 * R(), hand: 0.8, boil: o.boil ?? 0.35 })
    }
  }
}

export function meadow(k, poly, n, o = {}) {
  const R = rng(k.seed, 'meadow', poly[0][0], poly[0][1], n)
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
  y1 = Math.min(y1, o.yMax ?? y1)
  x0 = Math.max(x0, o.xMin ?? x0)
  x1 = Math.min(x1, o.xMax ?? x1)
  let made = 0
  for (let tries = 0; made < n && tries < n * 20; tries++) {
    const x = lerp(x0, x1, R())
    const y = lerp(y0, y1, Math.pow(R(), o.pow ?? 1))
    if (!inside(poly, x, y)) continue
    if (o.avoid && o.avoid(x, y)) continue
    made++
    const sc = (o.s ?? 1) * (0.6 + 0.008 * Math.max(0, y - (o.yRef ?? 100))) * (0.6 + 0.7 * R())
    const blades = 3 + Math.floor(R() * 4)
    for (let b = 0; b < blades; b++) {
      const h = 14 * sc * (0.5 + R())
      const lean = (R() - 0.5) * 1.1
      const base = [x + (R() - 0.5) * 8 * sc, y + R() * 2]
      const tip = [base[0] + Math.sin(lean) * h, base[1] - Math.cos(lean) * h]
      const mid = [base[0] + Math.sin(lean) * h * 0.35, base[1] - h * 0.6]
      k.wax([base, mid, tip], { color: R() < 0.5 ? SHADE : NIGHT, w: 3.4 * Math.sqrt(sc) * (0.8 + 0.4 * R()), p: 1, hand: 0.5 })
      if (R() < (o.lit ?? 0.45)) k.wax([mid, tip], { color: R() < 0.6 ? C.dusk : C.slate, w: 2.2, p: 0.8, hand: 0.4 })
    }
    if (R() < (o.glint ?? 0.2)) {
      const len = 10 + R() * 22 * sc
      k.wax([[x - len, y + 3], [x + len, y + 3 + (R() - 0.5) * 2]], { color: R() < 0.5 ? C.dusk : C.navy, w: 3.4, p: 0.55, hand: 0.5 })
    }
  }
}

export function puffShape(x, y, r, R) {
  return dense(blob(x, y, r, r * 0.7, R, { n: 8, wob: 0.18 }), true, 6)
}

export function moth(k, x, y, t, i, o = {}) {
  const flap = Math.floor(t * 12 + i) % 2 ? 1 : -0.4
  const w = (o.s ?? 1) * 4.2
  k.wax([[x - w * 1.2, y - w * flap], [x - w * 0.6, y - w * flap * 0.2], [x - w * 0.1, y]], { color: C.mist, w: 3.6, p: 0.9, seed: 700 + i, hand: 0, boil: 0.2 })
  k.wax([[x + w * 0.1, y], [x + w * 0.6, y - w * flap * 0.2], [x + w * 1.2, y - w * flap]], { color: C.ivory, w: 3.6, p: 0.9, seed: 720 + i, hand: 0, boil: 0.2 })
  k.wax([[x, y - 1.5], [x, y + 2.5]], { color: C.sand, w: 2.6, p: 1, seed: 740 + i, hand: 0, boil: 0.1 })
}

export { arc, TAU }
