import { C } from './palette.js'
import { rng, clamp, lerp } from '../engine/rng.js'
import { dense } from '../engine/geom.js'
import { coat } from './beast.js'

export const SAGE = '#A9C0A0'

export function reedPath(R, x, y, h, lean, nodes, bend = (R() - 0.5) * 0.12) {
  const ph = R() * 6
  const pts = []
  for (let i = 0; i <= nodes; i++) {
    const t = i / nodes
    pts.push([x + Math.sin(lean + bend * t) * h * t + Math.sin(t * 3 + ph) * 1.2, y - Math.cos(lean + bend * t * 0.5) * h * t])
  }
  return pts
}

export function drawReed(k, R, pts, h, o = {}) {
  const nodes = pts.length - 1
  const w = o.w ?? clamp(h * 0.024, 3, 8)
  const dim = o.dim ?? 0
  const cut = dim > 0 ? Math.max(1, Math.round(nodes * dim)) : 0
  const leaf = o.leaves ?? [C.leaf, C.moss]
  const fans = o.fans ?? [1.1, 0.55]
  const seed = o.seed
  let sn = 0
  const sd = () => (seed == null ? undefined : seed * 64 + sn++)
  for (let i = o.from ?? 1; i < nodes; i++) {
    const p = pts[i]
    const t = i / nodes
    const shade = i < cut
    const len = h * (o.wide ?? 0.15) * Math.sin(Math.PI * Math.pow(t, 0.75)) + h * 0.025
    for (let f = 0; f < fans.length; f++) {
      const a = fans[f] + (R() - 0.5) * 0.25
      const l = len * (1 - f * 0.12) * (0.8 + 0.4 * R())
      const droop = (o.droop ?? 0.2) * (0.6 + 0.8 * R())
      const left = [p[0] - Math.sin(a) * l, p[1] - Math.cos(a) * l * 0.8 + l * droop]
      const right = [p[0] + Math.sin(a) * l, p[1] - Math.cos(a) * l * 0.8 + l * droop]
      k.wax([left, [p[0], p[1] + 1], right], { color: shade ? o.shadeLeaf ?? C.deep : leaf[(i + f) % leaf.length], w: (o.lw ?? 3.2) * (0.8 + 0.4 * R()), p: (o.p ?? 0.85) * (shade ? 0.8 : 0.85 + 0.3 * R()), hand: 0.4, seed: sd() })
    }
  }
  if (cut > 0) k.wax(pts.slice(0, cut + 1), { color: o.shadeStem ?? C.pine, w, p: 1, hand: 0.4, seed: sd() })
  k.wax(pts.slice(cut), { color: o.stem ?? C.leaf, w, p: 1, hand: 0.4, seed: sd() })
  const from = Math.max(cut, Math.round(nodes * 0.12))
  if (o.lit) k.wax(pts.slice(from).map((q) => [q[0] - w * 0.3, q[1]]), { color: o.lit, w: Math.max(2.2, w * 0.38), p: o.lp ?? 0.62, hand: 0.4, seed: sd() })
  if (o.dark) k.wax(pts.slice(from).map((q) => [q[0] + w * 0.34, q[1]]), { color: o.dark, w: Math.max(2, w * 0.36), p: 0.8, hand: 0.4, seed: sd() })
  if (o.collar) for (let i = Math.max(1, cut); i < nodes; i++) k.wax([[pts[i][0] - w * 0.62, pts[i][1] + 1.6], [pts[i][0] + w * 0.62, pts[i][1] - 0.4]], { color: o.collar, w: 2.6, p: 0.95, hand: 0, seed: sd() })
  if (o.pen) {
    k.pen(pts.slice(from).map((q) => [q[0] + w * 0.55, q[1]]), { ink: o.pen, w: 2.2, p: o.pp ?? 0.42, hand: 0.4, seed: sd() })
    if (o.ticks) for (let i = Math.max(1, from); i < nodes; i += 1) k.pen([[pts[i][0] - w * 0.55, pts[i][1] + 1], [pts[i][0] + w * 0.6, pts[i][1] - 1]], { ink: o.pen, w: 2.1, p: 0.45, hand: 0, seed: sd() })
  }
  if (o.cone) {
    const tip = pts[nodes]
    const dir = [tip[0] - pts[nodes - 1][0], tip[1] - pts[nodes - 1][1]]
    const l = Math.hypot(dir[0], dir[1]) || 1
    const cl = o.coneLen ?? clamp(h * 0.05, 9, 18)
    const end = [tip[0] + (dir[0] / l) * cl, tip[1] + (dir[1] / l) * cl]
    k.wax([[tip[0], tip[1] + 2], end], { color: o.cone, w: Math.max(5, w * 1.35), p: 1, hand: 0.2, seed: sd() })
    if (o.pen) k.pen([[tip[0] - w * 0.6, tip[1] + 1], [end[0] - w * 0.4, end[1] + 2], [end[0], end[1] - 1], [end[0] + w * 0.4, end[1] + 2], [tip[0] + w * 0.6, tip[1] + 1]], { ink: o.pen, w: 2.1, p: 0.5, hand: 0.3, seed: sd() })
  }
}

export function reed(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'reed', x, y, h)
  const lean = o.lean ?? (R() - 0.5) * 0.14
  const nodes = o.nodes ?? clamp(Math.round(h / 24), 4, 14)
  const pts = reedPath(R, x, y, h, lean, nodes)
  const go = () => drawReed(k, R, pts, h, o)
  if (o.still) go()
  else k.sway({ root: [x, y], height: h, amp: o.amp ?? 4, phase: R() }, go)
  return pts
}

export function thicketBack(k, R, o) {
  const { mouth, edge } = o
  const back = []
  for (let i = 0; i < 46; i++) {
    const x = 186 + i * 16 + (R() - 0.5) * 12
    const d = clamp((x - 190) / 260)
    if (R() > 0.45 + 0.55 * d) continue
    back.push([x, -74 + R() * 30, (150 + 150 * R()) * (0.7 + 0.45 * d)])
  }
  back.sort((a, b) => a[1] - b[1])
  for (const [x, y, h] of back) {
    const c = R()
    reed(k, x, y, h, { stem: c < 0.4 ? SAGE : C.moss, leaves: c < 0.4 ? [SAGE, C.moss] : [C.moss, C.leaf, SAGE], fans: [1.05], lw: 2.8, p: 0.8, cone: R() < 0.5 ? C.umber : null, amp: 3 })
  }
  for (let x = 196; x < 930; x += 7 + R() * 7) {
    const fringe = x < mouth[0]
    if (fringe && R() < 0.3) continue
    const bx = x + (R() - 0.5) * 8
    if (fringe) {
      if (R() < 0.45) continue
      const bot = lerp(-78, 22, clamp((x - 196) / (mouth[0] - 196)))
      k.wax([[bx, bot], [bx + (R() - 0.5) * 10, bot - 40 - R() * 110]], { color: R.pick([C.deep, C.moss, C.deep, C.leaf]), w: 4 + 4 * R(), p: 0.7 + 0.2 * R(), hand: 0.5 })
      continue
    }
    const d = clamp((x - mouth[0]) / 260)
    const top = -36 - 110 * d - R() * 110 * (0.35 + d) + (x < mouth[1] + 16 ? 30 : 0)
    const mid = lerp(top, 330, 0.3 + 0.1 * R())
    k.wax([[bx, mid], [bx + (R() - 0.5) * 6, top]], { color: R() < 0.7 ? C.deep : C.pine, w: 10 + 10 * R(), p: 0.55 + 0.4 * R(), hand: 0.5 })
    k.wax([[bx + (R() - 0.5) * 4, 340], [bx, mid + 10]], { color: R() < 0.7 ? C.pine : C.deep, w: 16 + 10 * R(), p: 1.0 + 0.15 * R(), hand: 0.5 })
  }
  const core = dense([[mouth[1] + 20, -40], [420, -110], [600, -130], [930, -140], [930, 340], [mouth[1] + 20, 340]], true, 14)
  k.scribble(core, { color: C.navy, w: 26, p: 0.2, angle: 86, register: 0.6, gap: 26, coverage: 0.8 })
  for (let i = 0; i < 26; i++) {
    const x = 250 + R() * 660
    const y = -150 + R() * 160 + clamp((x - 250) / 300) * -30
    k.wax([[x, y], [x + (R() - 0.5) * 4, y - 10 - R() * 20]], { color: R.pick([C.moss, C.leaf, C.butter, C.leaf]), w: 5 + R() * 4, p: 0.55 + 0.3 * R(), hand: 0.5 })
  }
  const mid = []
  for (let i = 0; i < 30; i++) {
    const x = 214 + i * 24 + (R() - 0.5) * 16
    if (x > mouth[0] - 12 && x < mouth[1] + 4) continue
    mid.push([x, -40 + R() * 60, 170 + 160 * R()])
  }
  mid.sort((a, b) => a[1] - b[1])
  for (const [x, y, h] of mid) reed(k, x, y, h, { stem: R() < 0.5 ? C.leaf : C.moss, leaves: [C.leaf, C.moss], dim: 0.32, shadeStem: C.deep, shadeLeaf: C.pine, lit: R() < 0.5 ? C.butter : null, fans: [1.08, 0.5], lw: 3, cone: R() < 0.45 ? C.umber : null, amp: 3.5 })
  const tunnel = dense([[mouth[0] + 2, mouth[3] + 8], [mouth[0] + 2, mouth[2] + 40], [mouth[0] + 14, mouth[2] + 14], [mouth[1] - 16, mouth[2] + 8], [mouth[1] + 6, mouth[2] + 18], [mouth[1] + 8, mouth[3] + 8]], true, 8)
  coat(k, tunnel, { color: C.pine, w: 14, angle: 84 })
  for (let x = mouth[0] - 6; x < mouth[1] + 12; x += 6 + R() * 5) {
    const edgeK = Math.min(x - mouth[0] + 6, mouth[1] + 12 - x) / 30
    const top = mouth[2] - 6 - R() * 40 + (1 - clamp(edgeK)) * 40
    k.wax([[x + (R() - 0.5) * 4, mouth[3] + 10], [x + (R() - 0.5) * 6, top]], { color: R() < 0.35 ? C.navy : C.pine, w: 10 + 6 * R(), p: 0.75 + 0.3 * R(), hand: 0.5 })
  }
  for (let i = 0; i < 7; i++) {
    const x = mouth[0] + 8 + i * 9 + R() * 4
    k.wax([[x, mouth[3] + 4], [x + (R() - 0.5) * 6, mouth[2] + 30 + R() * 40]], { color: R.pick([C.moss, C.deep, C.leaf]), w: 3 + R() * 2.5, p: 0.45 + 0.25 * R(), hand: 0.5 })
  }
  k.scribble(dense([[mouth[1] - 4, mouth[3]], [mouth[1] - 6, mouth[2] + 20], [mouth[1] + 8, mouth[2] + 10], [mouth[1] + 10, mouth[3]]], true, 8), { color: C.navy, w: 10, p: 0.6, angle: 80, register: 0.2 })
  for (let i = 0; i < 18; i++) {
    const y = -10 + R() * 250
    const x = edge(y) - 4 - R() * 30
    const l = 12 + R() * 30
    k.wax([[x, y], [x + (R() - 0.5) * 3, y + l]], { color: R.pick([C.deep, C.moss, C.leaf, C.deep]), w: 3 + R() * 3, p: 0.35 + 0.25 * R(), hand: 0.4 })
  }
  for (let i = 0; i < 5; i++) {
    const y = 10 + R() * 220
    const x = edge(y) - 10 - R() * 16
    k.wax([[x - 14 - R() * 10, y], [x + 8, y + (R() - 0.5) * 2]], { color: C.lagoon, w: 2.6, p: 0.7, hand: 0.5 })
  }
}

export function thicketFront(k, R, o) {
  const { mouth, edge } = o
  const top = []
  for (let x = mouth[1]; x <= 930; x += 12 + R() * 10) top.push([x, mouth[2] - 10 - R() * 26 - clamp((x - mouth[1]) / 300) * 20])
  const left = []
  for (let y = mouth[3] + 8; y < 430; y += 14) left.push([edge(y) + 2 + (left.length % 2 ? 8 : -2) * R(), y])
  left.push([edge(430), 430])
  const base = [[mouth[1], mouth[3] + 8], ...top, [930, 430], ...left.slice().reverse()]
  coat(k, base, { color: C.deep, w: 22, angle: 86, tight: 0.42 })
  for (let x = mouth[1] + 8; x < 930; x += 8 + R() * 6) {
    const t0 = mouth[2] - 30 - R() * 70 - clamp((x - mouth[1]) / 300) * 30
    const m = lerp(t0, 420, 0.35 + 0.1 * R())
    k.wax([[x + (R() - 0.5) * 4, m], [x + (R() - 0.5) * 4, t0]], { color: R.pick([C.deep, C.deep, C.pine, C.moss]), w: 10 + 8 * R(), p: 0.6 + 0.35 * R(), hand: 0.5 })
    k.wax([[x + (R() - 0.5) * 6, 420], [x, m + 8]], { color: R.pick([C.pine, C.deep, C.pine, C.pine]), w: 12 + 10 * R(), p: 0.85 + 0.25 * R(), hand: 0.5 })
  }
  k.scribble(dense([[mouth[1] + 30, 160], [930, 130], [930, 430], [mouth[1] + 20, 430]], true, 14), { color: C.pine, w: 22, p: 0.6, angle: 92, register: 0.5, coverage: 0.8 })
  for (let y = mouth[3] + 4; y < 330; y += 5 + R() * 5) {
    const x = edge(y) + 2 + R() * 30
    k.wax([[x, y + 4], [x + (R() - 0.5) * 6, y - 40 - R() * 70]], { color: R.pick([C.leaf, C.moss, C.leaf, C.deep]), w: 4 + R() * 4, p: 0.75 + 0.2 * R(), hand: 0.5 })
  }
  for (let i = 0; i < 30; i++) {
    const x = mouth[1] + 10 + R() * 620
    const y = mouth[2] + R() * 150
    k.wax([[x, y], [x + (R() - 0.5) * 3, y - 8 - R() * 18]], { color: R.pick([C.moss, C.leaf, C.butter]), w: 4 + R() * 4, p: 0.5 + 0.3 * R(), hand: 0.5 })
  }
  for (const [y, h, lean, dx] of [[152, 176, -0.14, -4], [168, 236, -0.07, 2], [190, 150, -0.2, -8], [214, 262, -0.05, 0], [238, 196, -0.13, -6], [262, 226, -0.03, 2], [286, 170, -0.16, -4]]) {
    reed(k, edge(y) + dx, y, h, { lean, stem: C.leaf, leaves: [C.leaf, C.moss], lit: C.butter, dark: C.deep, collar: C.pine, dim: 0.12, shadeStem: C.deep, fans: [1.1, 0.55], wide: 0.12, lw: 3.2, w: 5, from: 3, cone: R() < 0.5 ? C.umber : null, amp: 5 })
    k.wax([[edge(y) + dx - 10, y + 2], [edge(y) + dx + 8, y + 1]], { color: C.lagoon, w: 3, p: 0.8, hand: 0.4 })
  }
  const inner = []
  for (let i = 0; i < 22; i++) {
    const x = mouth[1] + 16 + i * 28 + (R() - 0.5) * 18
    inner.push([x, mouth[3] + 10 + R() * 60, 150 + 120 * R()])
  }
  inner.sort((a, b) => a[1] - b[1])
  for (const [x, y, h] of inner) reed(k, x, y, h, { stem: C.leaf, leaves: [C.leaf, C.moss], dim: 0.4, shadeStem: C.deep, shadeLeaf: C.pine, fans: [1.06, 0.5], lw: 3, cone: R() < 0.3 ? C.umber : null, amp: 3.5 })
}

export function thicketNear(k, R, o) {
  const clumps = [
    [34, 150, 300, -0.06, 0.1],
    [58, 160, 372, 0.03, 0.12],
    [110, 176, 410, -0.05, 0.15],
    [134, 204, 320, 0.08, 0.15],
    [160, 190, 446, -0.01, 0.15],
    [262, 216, 380, -0.06, 0.15],
    [292, 238, 466, 0.04, 0.15],
    [340, 226, 350, -0.03, 0.15],
    [430, 240, 424, 0.06, 0.15],
    [478, 254, 500, -0.03, 0.15],
    [566, 250, 440, 0.03, 0.15]
  ]
  for (const [dx, y, h, lean, wide] of clumps) {
    const x = o.mouth[1] + dx
    reed(k, x, y, h, { lean, wide, stem: C.leaf, leaves: [C.leaf, C.moss, C.leaf], lit: C.butter, dark: C.deep, collar: C.pine, pen: R() < 0.45 ? 'blue' : null, pp: 0.34, lp: 0.42, dim: 0.2, shadeStem: C.deep, shadeLeaf: C.deep, fans: [1.12, 0.62, 0.26], lw: 3.4, w: clamp(h * 0.016, 5, 7.5), cone: R() < 0.7 ? C.umber : null, amp: 5 })
  }
}
