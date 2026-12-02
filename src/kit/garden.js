import { C } from './palette.js'
import { rng, TAU, lerp, clamp } from '../engine/rng.js'
import { arc, ellipse } from '../engine/geom.js'
import { tube, coat, tint } from './beast.js'
import { contour } from './paint.js'

export const BLUSH = '#F6CCC4'

export function leaf(k, x, y, len, ang, o = {}) {
  const c = Math.cos(ang)
  const s = Math.sin(ang)
  const b = len * (o.fat ?? 0.17)
  const cols = o.colors ?? [C.leaf, C.deep]
  const p = o.p ?? 1.05
  const tip = [x + c * len, y + s * len]
  const a0 = [x + c * len * 0.12, y + s * len * 0.12]
  const a1 = [x + c * len * 0.84, y + s * len * 0.84]
  k.wax([[x, y], tip], { color: cols[1], w: len * 0.13, p, hand: 0.3 })
  k.wax([a0, [x + c * len * 0.48 - s * b, y + s * len * 0.48 + c * b], a1], { color: cols[0], w: len * 0.24, p, hand: 0.3 })
  k.wax([a0, [x + c * len * 0.48 + s * b, y + s * len * 0.48 - c * b], a1], { color: cols[1], w: len * 0.22, p: p * 0.96, hand: 0.3 })
  if (o.line !== false && len > 20) k.pen([[x, y], [x + c * len * 0.5 + s * b * 0.2, y + s * len * 0.5 - c * b * 0.2], tip], { ink: o.ink ?? 'blue', w: 2.2, p: 0.42, hand: 0.4 })
}

export function blossom(k, x, y, r, o = {}) {
  const R = rng(k.seed, 'blossom', x, y)
  const a0 = R() * TAU
  const sq = o.squash ?? 0.84 + 0.16 * R()
  const pw = r * 0.56
  const petals = []
  for (let i = 0; i < 5; i++) {
    const a = a0 + (i / 5) * TAU + (R() - 0.5) * 0.2
    petals.push([Math.cos(a), Math.sin(a) * sq, a])
  }
  k.dot(x, y, r * 0.42, { tool: 'wax', color: o.color ?? C.ivory, p: 1.15 })
  for (const [c, s] of petals) k.wax([[x + c * r * 0.34, y + s * r * 0.34], [x + c * r * 0.8, y + s * r * 0.8]], { color: o.color ?? C.ivory, w: pw, p: 1.2, hand: 0.2 })
  for (const [c, s] of petals) if (R() < (o.blush ?? 0.5)) k.wax([[x + c * r * 0.7, y + s * r * 0.7], [x + c * r * 0.98, y + s * r * 0.98]], { color: BLUSH, w: pw * 0.8, p: 0.7, hand: 0.2 })
  if (r >= 11 && o.line !== false) {
    for (const [c, s, a] of petals) {
      if (R() < 0.25) continue
      const cx = x + c * r * 0.66
      const cy = y + s * r * 0.66
      k.pen(arc(cx, cy, pw * 0.62, a - 1.45, a + 1.45, 5, pw * 0.62 * sq), { ink: o.ink ?? 'blue', w: 2, p: 0.34, hand: 0.4 })
    }
  }
  k.dot(x, y, Math.max(1.6, r * 0.2), { tool: 'wax', color: C.marigold, p: 1.15 })
  if (r >= 11) for (let i = 0; i < 4; i++) k.dot(x + (R() - 0.5) * r * 0.5, y + (R() - 0.5) * r * 0.5 * sq, 0.9, { ink: 'sepia' })
}

export function bud(k, x, y, r, ang = -Math.PI / 2) {
  const c = Math.cos(ang)
  const s = Math.sin(ang)
  k.wax([[x - c * r * 1.2, y - s * r * 1.2], [x - c * r * 0.2, y - s * r * 0.2]], { color: C.leaf, w: r * 0.9, p: 1, hand: 0.2 })
  k.wax([[x - c * r * 0.3, y - s * r * 0.3], [x + c * r * 0.5, y + s * r * 0.5]], { color: C.rose, w: r * 1.5, p: 1.05, hand: 0.2 })
  k.wax([[x + c * r * 0.2, y + s * r * 0.2], [x + c * r * 0.7, y + s * r * 0.7]], { color: BLUSH, w: r * 0.9, p: 0.8, hand: 0.2 })
}

export function cluster(k, x, y, r, o = {}) {
  const R = rng(k.seed, 'cluster', x, y)
  const n = o.n ?? 3
  const nl = o.leaves ?? 3
  const base = o.ang ?? -Math.PI / 2
  for (let i = 0; i < nl; i++) {
    const a = base + (i / Math.max(1, nl - 1) - 0.5) * (o.fan ?? 3.4) + (R() - 0.5) * 0.4
    leaf(k, x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, r * (1.5 + 0.7 * R()), a, { colors: R() < 0.5 ? [C.leaf, C.deep] : [C.deep, C.leaf], line: o.line })
  }
  const spots = []
  for (let i = 0; i < n; i++) {
    const a = base + (i / Math.max(1, n) - 0.4) * TAU * 0.8 + R() * 0.6
    const d = i === 0 ? 0 : r * (0.9 + 0.5 * R())
    spots.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85])
  }
  for (let i = 0; i < (o.buds ?? 2); i++) {
    const a = base + (R() - 0.5) * 2.6
    bud(k, x + Math.cos(a) * r * 1.7, y + Math.sin(a) * r * 1.7, r * 0.3, a)
  }
  for (const [bx, by] of spots.reverse()) blossom(k, bx, by, r * (0.82 + 0.3 * R()), { line: o.line, blush: o.blush })
}

export function twig(k, pts, o = {}) {
  const w = o.w ?? 5
  k.wax(pts, { color: o.color ?? C.umber, w, p: 1.1, hand: 0.5 })
  if (o.dark !== false) k.wax(pts.map((p) => [p[0] + w * 0.2, p[1] + w * 0.3]), { color: C.bark, w: w * 0.45, p: 0.8, hand: 0.5 })
  if (o.line !== false) k.pen(pts.map((p) => [p[0] + w * 0.3, p[1] + w * 0.55]), { ink: o.ink ?? 'blue', w: 2.2, p: 0.45, hand: 0.5 })
}

export function sprig(k, x, y, ang, len, o = {}) {
  const R = rng(k.seed, 'sprig', x, y)
  const bend = o.bend ?? (R() - 0.5) * 0.7
  const n = 6
  const pts = [[x, y]]
  let px = x
  let py = y
  for (let i = 1; i <= n; i++) {
    const a = ang + bend * (i / n)
    px += (Math.cos(a) * len) / n
    py += (Math.sin(a) * len) / n
    pts.push([px, py, a])
  }
  const fr = o.fr ?? 12
  const ls = o.ls ?? fr * 2.4
  k.sway({ root: [x, y], height: len * 1.3, amp: o.amp ?? 4, phase: o.phase ?? R() }, () => {
    twig(k, pts.map((p) => [p[0], p[1]]), { w: o.w ?? clamp(len * 0.05, 3.2, 7), line: o.line })
    const nodes = o.nodes ?? [0.34, 0.62]
    let side = R.sign()
    for (const t of nodes) {
      const i = Math.min(n, Math.max(1, Math.round(t * n)))
      const q = pts[i]
      const a = q[2] + side * (0.9 + 0.5 * R())
      if (R() < (o.bloom ?? 0.5)) {
        const sx = q[0] + Math.cos(a) * fr * 1.2
        const sy = q[1] + Math.sin(a) * fr * 1.2
        k.wax([[q[0], q[1]], [sx, sy]], { color: C.umber, w: 3, p: 1, hand: 0.3 })
        cluster(k, sx, sy, fr * 0.9, { n: 2, leaves: 2, buds: 1, ang: a, line: o.line })
      } else {
        leaf(k, q[0], q[1], ls * (0.8 + 0.4 * R()), a, { line: o.line })
        if (R() < 0.6) leaf(k, q[0], q[1], ls * (0.7 + 0.3 * R()), q[2] - side * (0.7 + 0.4 * R()), { colors: [C.deep, C.leaf], line: o.line })
      }
      side = -side
    }
    const e = pts[n]
    if (o.tip !== false) cluster(k, e[0], e[1], fr, { n: o.flowers ?? 3, leaves: o.leaves ?? 3, buds: o.buds ?? 2, ang: e[2], line: o.line })
  })
}

export function limb(k, J, o = {}) {
  const rmax = Math.max(...J.map((j) => j[2]))
  const T = tube(J, { step: o.step ?? 7, capStart: false, capEnd: o.capEnd !== false })
  const R = rng(k.seed, 'limb', J[0][0], J[0][1])
  coat(k, T.poly, { color: o.base ?? C.umber, w: clamp(rmax * 0.72, 5, 22), angle: o.angle ?? 14 })
  if (rmax < 24) {
    const n = T.mid.length
    const parts = Math.max(2, Math.round(n / 7))
    for (let i = 0; i < parts; i++) {
      const i0 = Math.floor((i * (n - 1)) / parts)
      const i1 = Math.min(n - 1, Math.floor(((i + 1) * (n - 1)) / parts) + 1)
      const r = (T.ra[Math.floor((i0 + i1) / 2)] + T.rb[Math.floor((i0 + i1) / 2)]) / 2
      if (r < 1.6) continue
      k.wax(T.mid.slice(i0, i1 + 1), { color: o.base ?? C.umber, w: r * 1.8, p: 1.15, hand: 0.3 })
    }
  }
  tint(k, T.belly, o.dark ?? C.bark, { w: clamp(rmax * 0.5, 4, 14), p: 0.85, angle: (o.angle ?? 14) - 30, register: 0.1 })
  const runs = o.runs ?? Math.max(3, Math.round(T.mid.length / 9))
  for (let i = 0; i < runs; i++) {
    const t0 = (i + 0.15 + 0.3 * R()) / runs
    const t1 = Math.min(0.99, t0 + (0.35 + 0.4 * R()) / runs)
    const v = -(0.5 + 0.3 * R())
    const pts = []
    for (let j = 0; j <= 4; j++) pts.push(T.pointAt(lerp(t0, t1, j / 4), v).slice(0, 2))
    k.wax(pts, { color: R() < 0.7 ? o.light ?? C.sand : C.clay, w: clamp(rmax * 0.3, 3, 9), p: 0.42 + 0.16 * R(), hand: 0.5 })
  }
  const moss = o.moss ?? Math.round(runs * 0.5)
  for (let i = 0; i < moss; i++) {
    const t = 0.04 + 0.9 * R()
    const a = T.pointAt(t, -0.75)
    const b = T.pointAt(Math.min(1, t + 0.5 / runs), -0.8)
    k.wax([a.slice(0, 2), b.slice(0, 2)], { color: R() < 0.5 ? C.moss : C.lagoon, w: clamp(rmax * 0.3, 3, 9), p: 0.75, hand: 0.6 })
  }
  const marks = o.marks ?? Math.round(T.mid.length * (rmax > 14 ? 0.5 : 0.2))
  for (let i = 0; i < marks; i++) {
    const t = 0.02 + 0.95 * R()
    const v = -0.7 + 1.5 * R()
    const dt = (0.25 + 0.5 * R()) / runs
    const a = T.pointAt(t, v)
    const m = T.pointAt(Math.min(1, t + dt * 0.5), v + (R() - 0.5) * 0.14)
    const b = T.pointAt(Math.min(1, t + dt), v)
    k.pen([a.slice(0, 2), m.slice(0, 2), b.slice(0, 2)], { ink: R() < 0.86 ? 'sepia' : 'blue', w: 2.2, p: 0.4 + 0.2 * R(), hand: 0.5 })
  }
  if (rmax > 14) k.hatch(T.cut(0.02, 0.98).belly, { angle: o.hatch ?? 58, gap: 7, p: 0.32, w: 2.1, ink: 'blue', len: 22, coverage: 0.2 })
  const thin = (pts) => pts.filter((q, i) => i % 3 === 0 || i === pts.length - 1)
  if (rmax > 9) {
    contour(k, thin(T.top), { ink: 'blue', p: 0.4, w: 2.6, run: 7, gap: 5 })
    contour(k, thin(T.bot), { ink: 'blue', p: 0.58, w: 2.9, run: 12, gap: 3 })
  } else {
    contour(k, thin(T.bot), { ink: 'blue', p: 0.5, w: 2.4, run: 8, gap: 3 })
  }
  return T
}

export function tulip(k, x, y, h, color, o = {}) {
  const R = rng(k.seed, 'tulip', x, y)
  const lean = o.lean ?? (R() - 0.5) * 0.3
  const top = [x + Math.sin(lean) * h, y - Math.cos(lean) * h]
  const hw = h * (o.fat ?? 0.12)
  const cup = h * 0.27
  k.sway({ root: [x, y], height: h, amp: o.amp ?? 2.5, phase: R() }, () => {
    for (const side of [-1, 1]) {
      const tip = [x + side * h * (0.2 + 0.14 * R()), y - h * (0.42 + 0.25 * R())]
      k.wax([[x, y], [x + side * h * 0.05, y - h * 0.28], tip], { color: side < 0 ? C.leaf : C.deep, w: Math.max(3, h * 0.085), p: 1.05, hand: 0.4 })
    }
    k.wax([[x, y], [x + Math.sin(lean) * h * 0.4 - lean * h * 0.08, y - h * 0.5], [top[0], top[1] + cup * 0.2]], { color: C.leaf, w: clamp(h * 0.045, 2.4, 5), p: 1.1, hand: 0.4 })
    const up = [-Math.sin(lean) * -1, -Math.cos(lean)]
    const rt = [Math.cos(lean), Math.sin(lean)]
    const at = (u, v) => [top[0] + rt[0] * u * hw + up[0] * v * cup, top[1] + rt[1] * u * hw + up[1] * v * cup]
    k.wax([at(-0.55, -0.1), at(-0.85, 0.5), at(-0.5, 1)], { color, w: hw * 1.15, p: 1.15, hand: 0.3 })
    k.wax([at(0.55, -0.1), at(0.85, 0.5), at(0.5, 1)], { color: o.shade ?? color, w: hw * 1.15, p: 1.15, hand: 0.3 })
    k.wax([at(0, -0.15), at(0, 1.08)], { color: o.inner ?? color, w: hw * 1.05, p: 1.15, hand: 0.3 })
    if (o.shade) k.wax([at(0.5, 0), at(0.75, 0.55)], { color: o.shade, w: hw * 0.6, p: 0.7, hand: 0.3 })
    if (o.line) {
      k.pen([at(-0.5, 1.02), at(-1.2, 0.5), at(-0.8, -0.2), at(0, -0.42), at(0.8, -0.2), at(1.2, 0.5), at(0.5, 1.02)], { ink: 'blue', w: 2.2, p: 0.48, hand: 0.5 })
      k.pen([at(-0.5, 1.02), at(-0.1, 0.72), at(0, 1.12), at(0.12, 0.72), at(0.5, 1.02)], { ink: 'blue', w: 2.1, p: 0.42, hand: 0.4 })
    }
  })
}

export function daisy(k, x, y, r, o = {}) {
  const R = rng(k.seed, 'daisy', x, y)
  const n = o.n ?? 8
  const sq = o.squash ?? 0.62
  const a0 = R() * TAU
  if (o.stem) k.wax([[x + (R() - 0.5) * o.stem * 0.2, y + o.stem], [x, y]], { color: C.leaf, w: 2.6, p: 1, hand: 0.4 })
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU + (R() - 0.5) * 0.2
    const c = Math.cos(a)
    const s = Math.sin(a) * sq
    k.wax([[x + c * r * 0.3, y + s * r * 0.3], [x + c * r, y + s * r]], { color: C.ivory, w: clamp(r * 0.36, 2.2, 7), p: 1.15, hand: 0.2 })
  }
  k.dot(x, y, Math.max(1.5, r * 0.3), { tool: 'wax', color: C.marigold, p: 1.15 })
  if (o.line) k.pen(ellipse(x, y, r * 1.05, r * 1.05 * sq, 10, 0, a0), { closed: true, ink: 'light', w: 2, p: 0.5, hand: 0.8 })
}

export function blades(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'blades', x, y)
  const n = o.n ?? 7
  const cols = o.colors ?? [C.deep, C.pine, C.leaf]
  k.sway({ root: [x, y], height: h, amp: o.amp ?? 7, phase: R() }, () => {
    for (let i = 0; i < n; i++) {
      const lean = (R() - 0.5) * (o.fan ?? 0.9) + (o.lean ?? 0)
      const hh = h * (0.5 + 0.5 * R())
      const bx = x + (R() - 0.5) * (o.spread ?? h * 0.35)
      const tip = [bx + Math.sin(lean) * hh, y - Math.cos(lean) * hh]
      const mid = [bx + Math.sin(lean * 0.35) * hh * 0.55, y - Math.cos(lean * 0.35) * hh * 0.55]
      const w = (o.w ?? clamp(h * 0.05, 4, 14)) * (0.7 + 0.5 * R())
      const color = R.pick(cols)
      k.wax([[bx, y], mid, [lerp(mid[0], tip[0], 0.6), lerp(mid[1], tip[1], 0.6)]], { color, w, p: 1.05, hand: 0.5 })
      k.wax([mid, tip], { color, w: w * 0.5, p: 1.05, hand: 0.4 })
      if (o.pen && R() < 0.3) k.pen([[bx + w * 0.3, y], [mid[0] + w * 0.3, mid[1]], tip], { ink: o.pen, w: 2.2, p: 0.42, hand: 0.4 })
      if (o.seeds && R() < o.seeds) {
        for (let j = 0; j < 5; j++) {
          const u = j / 5
          const sx = lerp(tip[0], mid[0], u * 0.3)
          const sy = lerp(tip[1], mid[1], u * 0.3)
          const sd = j % 2 ? 1 : -1
          k.wax([[sx, sy], [sx + sd * w * 0.7, sy - w * 0.6]], { color: j % 3 ? C.sand : C.moss, w: Math.max(2.4, w * 0.4), p: 1, hand: 0.2 })
        }
      }
    }
  })
}

export function wateringCan(k, x, y, s = 1, o = {}) {
  k.at({ x, y, s, flip: !!o.flip }, () => {
    k.hatch(ellipse(34, 2, 50, 7, 14), { angle: 8, gap: 4.5, p: 0.42, w: 2.2, ink: 'blue', len: 40 })
    const spout = tube(
      [
        [22, -20, 6, 6],
        [44, -42, 5, 5],
        [64, -70, 4, 4]
      ],
      { step: 5, capStart: false, capEnd: false }
    )
    coat(k, spout.poly, { color: C.stone, w: 5, angle: -50 })
    k.pen(spout.top, { ink: 'blue', w: 2.4, p: 0.55 })
    k.pen(spout.bot, { ink: 'blue', w: 2.4, p: 0.6 })
    const rose = [[58, -78], [72, -66], [78, -74], [66, -86]]
    coat(k, rose, { color: C.slate, w: 5, angle: 40 })
    k.pen(rose, { closed: true, ink: 'blue', w: 2.3, p: 0.55 })
    k.pen(arc(-24, -40, 22, Math.PI * 0.5, Math.PI * 1.5, 8, 26), { ink: 'blue', w: 2.6, p: 0.62 })
    k.wax(arc(-24, -40, 19, Math.PI * 0.55, Math.PI * 1.45, 8, 23), { color: C.stone, w: 5, p: 1.05, hand: 0.3 })
    coat(k, [[-27, 0], [-24, -66], [24, -66], [28, 0]], { color: C.stone, w: 12, angle: 86 })
    tint(k, [[-24, 0], [-22, -64], [-8, -64], [-8, 0]], C.mist, { w: 8, p: 0.9, angle: 88, register: 0 })
    tint(k, [[8, 0], [8, -64], [22, -64], [26, 0]], C.slate, { w: 8, p: 0.7, angle: 86, register: 0 })
    k.hatch([[10, -2], [10, -62], [23, -62], [26, -2]], { angle: -62, gap: 4.6, p: 0.4, w: 2.1, ink: 'blue', len: 30 })
    k.pen([[-27, 0], [-24, -66]], { ink: 'blue', w: 2.6, p: 0.6 })
    k.pen([[24, -66], [28, 0]], { ink: 'blue', w: 2.6, p: 0.62 })
    k.pen(arc(0, 0, 27.5, Math.PI, 0, 8, 5), { ink: 'blue', w: 2.6, p: 0.62 })
    k.pen(arc(0, -44, 25.5, Math.PI, 0, 8, 4), { ink: 'light', w: 2.2, p: 0.6 })
    k.pen(arc(0, -22, 26.5, Math.PI, 0, 8, 4), { ink: 'light', w: 2.2, p: 0.6 })
    coat(k, ellipse(0, -66, 24, 6, 14), { color: C.slate, w: 5, angle: 4 })
    k.ellipse(0, -66, 24, 6, { ink: 'blue', w: 2.5, p: 0.6 })
    k.wax(arc(2, -68, 17, Math.PI * 1.08, Math.PI * 1.92, 8, 26), { color: C.stone, w: 5, p: 1.05, hand: 0.3 })
    k.pen(arc(2, -68, 20, Math.PI * 1.06, Math.PI * 1.94, 8, 29), { ink: 'blue', w: 2.5, p: 0.6 })
  })
}

export function house(k, x, y, w, h, o = {}) {
  const rh = o.rh ?? h * 0.55
  const wall = [[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]]
  k.scribble(wall, { color: o.wall ?? C.ivory, w: 11, p: 1.0, angle: 86, register: 0.2 })
  k.scribble([[x + w * 0.12, y], [x + w * 0.12, y - h], [x + w / 2, y - h], [x + w / 2, y]], { color: o.shade ?? C.mist, w: 9, p: 0.5, angle: 80, register: 0.2 })
  const roof = o.gable
    ? [[x - w / 2 - 4, y - h + 2], [x, y - h - rh], [x + w / 2 + 4, y - h + 2]]
    : [[x - w / 2 - 5, y - h + 2], [x - w / 2 + rh * 0.45, y - h - rh], [x + w / 2 - rh * 0.45, y - h - rh], [x + w / 2 + 5, y - h + 2]]
  if (o.chimney !== false) {
    const cx = x + w * (o.chimney ?? 0.22)
    k.wax([[cx, y - h - rh * 0.5], [cx, y - h - rh - 13]], { color: C.clay, w: 9, p: 0.85, hand: 0.2 })
    k.wax([[cx - 5, y - h - rh - 14], [cx + 5, y - h - rh - 14]], { color: C.sand, w: 4, p: 0.9, hand: 0.2 })
  }
  k.scribble(roof, { color: o.roof ?? C.clay, w: 9, p: 0.8, angle: 6, register: 0.2 })
  k.scribble(roof, { color: o.roof2 ?? C.rose, w: 7, p: 0.4, angle: -30, register: 0.3, coverage: 0.7 })
  const R = rng(k.seed, 'house', x, y)
  const nw = o.windows ?? 2
  for (let i = 0; i < nw; i++) {
    const wx = x - w * 0.3 + (i / Math.max(1, nw - 1)) * w * 0.6
    k.wax([[wx, y - h * 0.74], [wx, y - h * 0.46]], { color: C.dusk, w: 6, p: 0.65 + 0.2 * R(), hand: 0.2 })
  }
  k.pen([roof[0], ...roof.slice(1)], { ink: 'light', w: 2.2, p: 0.6, hand: 0.6 })
  k.pen([[x - w / 2, y - h], [x - w / 2, y]], { ink: 'light', w: 2.2, p: 0.55, hand: 0.6 })
}

export function cloth(k, x, y, w, h, color, o = {}) {
  const sag = o.sag ?? 3
  const poly = [[x - w / 2, y], [x - w / 4, y + sag * 0.6], [x + w / 4, y + sag * 0.6], [x + w / 2, y], [x + w / 2 + (o.flare ?? 2), y + h], [x, y + h + 2], [x - w / 2 - (o.flare ?? 2), y + h]]
  coat(k, poly, { color, w: Math.min(12, w * 0.3), angle: 84 })
  k.wax([[x + w * 0.22, y + 5], [x + w * 0.26, y + h - 4]], { color: o.shade ?? C.mist, w: w * 0.2, p: 0.6, hand: 0.4 })
  if (o.stripe) for (const u of [0.25, 0.5, 0.75]) k.wax([[x - w / 2 + 3, y + h * u], [x + w / 2 - 3, y + h * u + 1]], { color: o.stripe, w: 3.5, p: 0.8, hand: 0.4 })
  k.pen(poly, { closed: true, ink: 'blue', w: 2.2, p: 0.45, hand: 0.6 })
  k.pen([[x - w * 0.1, y + 5], [x - w * 0.14, y + h * 0.6]], { ink: 'light', w: 2, p: 0.6, hand: 0.6 })
  for (const sx of [-1, 1]) k.wax([[x + sx * w * 0.36, y - 3], [x + sx * w * 0.36, y + 4]], { color: C.umber, w: 3, p: 1, hand: 0 })
}

export function snail(k, x, y, s = 1, o = {}) {
  k.at({ x, y, s, flip: !!o.flip }, () => {
    const body = tube(
      [
        [-20, -2, 1.5, 1.5],
        [-8, -4, 4, 3],
        [10, -5, 4.5, 3.5],
        [22, -7, 4, 3.5],
        [29, -13, 3.6, 3.6]
      ],
      { step: 3, capStart: false }
    )
    coat(k, body.poly, { color: C.sand, w: 4, angle: 4 })
    tint(k, body.belly, C.stone, { w: 3, p: 0.6, angle: 0 })
    k.pen(body.top, { ink: 'blue', w: 2.2, p: 0.55 })
    k.pen([...body.bot, ...body.capEnd.slice().reverse()], { ink: 'blue', w: 2.2, p: 0.55 })
    k.pen([[29, -16], [31, -25]], { ink: 'blue', w: 2, p: 0.6, hand: 0.2 })
    k.pen([[32, -14], [38, -22]], { ink: 'blue', w: 2, p: 0.6, hand: 0.2 })
    k.dot(31, -26, 1.2, { ink: 'deep' })
    k.dot(38.5, -23, 1.2, { ink: 'deep' })
    coat(k, ellipse(0, -18, 15, 14, 16), { color: C.sand, w: 7, angle: 30 })
    const sp = []
    for (let i = 0; i <= 26; i++) {
      const t = i / 26
      const a = 0.4 + t * TAU * 2.2
      const r = 14 * (1 - 0.86 * t)
      sp.push([0 + Math.cos(a) * r - t * 2, -18 + Math.sin(a) * r * 0.94])
    }
    k.wax(sp, { color: C.umber, w: 3.6, p: 0.9, hand: 0.3 })
    k.wax(sp.slice(0, 12), { color: C.marigold, w: 2.6, p: 0.6, hand: 0.3 })
    k.ellipse(0, -18, 15, 14, { ink: 'blue', w: 2.4, p: 0.6 })
    k.pen(sp.slice(4), { ink: 'sepia', w: 2, p: 0.5, hand: 0.3 })
  })
}

export function feather(k, x, y, len, ang, o = {}) {
  const c = Math.cos(ang)
  const s = Math.sin(ang)
  const at = (u, v) => [x + c * len * u - s * len * v, y + s * len * u + c * len * v]
  k.wax([at(0.2, 0.02), at(0.5, 0.09), at(0.84, 0.05)], { color: o.color ?? C.ivory, w: len * 0.2, p: 1.2, hand: 0.3 })
  k.wax([at(0.24, -0.03), at(0.55, -0.02), at(0.9, 0.02)], { color: o.color ?? C.ivory, w: len * 0.15, p: 1.2, hand: 0.3 })
  k.wax([at(0.8, 0.03), at(0.98, 0.0)], { color: o.color ?? C.ivory, w: len * 0.1, p: 1.2, hand: 0.2 })
  k.wax([at(0.2, 0.1), at(0.42, 0.16)], { color: o.shade ?? C.mist, w: len * 0.08, p: 0.9, hand: 0.3 })
  k.wax([at(0.3, -0.07), at(0.6, -0.08)], { color: o.tint ?? C.sand, w: len * 0.06, p: 0.7, hand: 0.3 })
  k.pen([at(-0.04, -0.03), at(0.3, 0.015), at(0.7, 0.035), at(1, 0)], { ink: 'blue', w: 2.2, p: 0.55, hand: 0.3 })
  k.pen([at(0.18, 0.02), at(0.3, 0.16), at(0.56, 0.19), at(0.84, 0.12), at(1, 0)], { ink: 'blue', w: 2, p: 0.36, hand: 0.5 })
  k.pen([at(0.2, 0), at(0.4, -0.11), at(0.7, -0.1), at(1, 0)], { ink: 'blue', w: 2, p: 0.36, hand: 0.5 })
  for (const [u, v] of [[0.36, 0.17], [0.52, 0.19], [0.68, 0.16], [0.46, -0.11], [0.64, -0.1]]) k.pen([at(u - 0.07, v * 0.25), at(u, v)], { ink: 'light', w: 2, p: 0.55, hand: 0.2 })
}
