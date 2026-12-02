import { C } from './palette.js'
import { rng, lerp } from '../engine/rng.js'
import { spline, dense } from '../engine/geom.js'
import { coat, tint } from './beast.js'
import { SOOT, CHALK, ASHEN } from './night-land.js'

export const GROUND = (x) => -14 + 0.01 * x

export const RIBS = [
  { x: -150, h: 82, over: 36, w: 7.5 },
  { x: -122, h: 110, over: 50, w: 8.5 },
  { x: -92, h: 132, over: 62, w: 9.5 },
  { x: -60, h: 142, over: 70, w: 10 },
  { x: -28, h: 140, over: 68, w: 10 },
  { x: 4, h: 126, over: 60, w: 9.5 },
  { x: 34, h: 100, over: 46, w: 8.5 },
  { x: 60, h: 70, over: 30, w: 7.5 }
]

export function ribPath(r, k = 1) {
  const x = r.x
  const y = GROUND(x) + 6
  const h = r.h * k
  const o = r.over * k
  return [
    [x, y],
    [x + 4, y - h * 0.42],
    [x - o * 0.12, y - h * 0.78],
    [x - o * 0.48, y - h * 0.98],
    [x - o * 0.86, y - h * 0.94],
    [x - o, y - h * 0.8]
  ]
}

export function bone(ink, pts, w0, w1, o = {}) {
  const path = spline(pts, false, 5)
  const n = path.length
  const left = []
  const right = []
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)]
    const b = path[Math.min(n - 1, i + 1)]
    const tx = b[0] - a[0]
    const ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    const t = i / (n - 1)
    const r = lerp(w0, w1, Math.pow(t, o.taper ?? 1)) * 0.5
    left.push([path[i][0] + (ty / l) * r, path[i][1] - (tx / l) * r])
    right.push([path[i][0] - (ty / l) * r, path[i][1] + (tx / l) * r])
  }
  const poly = [...left, ...right.slice().reverse()]
  coat(ink, poly, { color: o.base ?? CHALK, w: Math.max(4, Math.min(w0, w1) * 0.9), angle: o.angle ?? 70, p: 1.15 })
  const shadeSide = o.flipShade ? left : right
  const litSide = o.flipShade ? right : left
  if (o.shade !== false) ink.wax(shadeSide.filter((p, i) => i % 2 === 0), { color: o.shade ?? C.stone, w: Math.max(2.6, Math.max(w0, w1) * 0.4), p: 0.95, hand: 0.5 })
  if (o.line !== false) {
    const R = rng(ink.seed, 'bone', pts[0][0], pts[0][1])
    let i = 0
    while (i < litSide.length - 3) {
      const run = 5 + Math.floor(R() * 10)
      const seg = litSide.slice(i, Math.min(litSide.length, i + run))
      if (seg.length > 2) ink.pen(seg, { ink: 'white', w: o.lw ?? 2.4, p: (o.lp ?? 0.7) + (R() - 0.5) * 0.2, hand: 0.5 })
      i += run + 1 + Math.floor(R() * 3)
    }
  }
  return { path, left, right, poly }
}

export function ribs(ink, o = {}) {
  const R = rng('night-ribs')
  for (const [i, r] of RIBS.entries()) {
    if (i % 2 === 1) continue
    const far = { ...r, x: r.x + 14 }
    bone(ink, ribPath(far, 0.86).map((p) => [p[0], p[1] - 2]), r.w * 0.8, r.w * 0.4, { base: C.stone, shade: ASHEN, line: false })
  }
  const knobs = []
  for (let i = 0; i < 5; i++) knobs.push([-300 + i * 30 + (R() - 0.5) * 8, GROUND(-300 + i * 30) + 2])
  for (const [x, y] of knobs) {
    const b = dense([[x - 9, y + 2], [x - 6, y - 7], [x + 2, y - 10], [x + 8, y - 4], [x + 9, y + 3]], true, 4)
    coat(ink, b, { color: C.stone, w: 4, angle: 50, inset: 0 })
    ink.pen(dense([[x - 8, y - 1], [x - 5, y - 8], [x + 2, y - 10]], false, 3), { ink: 'white', w: 2, p: 0.45 })
  }
  const paths = []
  for (const r of RIBS) {
    const pts = ribPath(r)
    paths.push(bone(ink, pts, r.w, r.w * 0.42, { base: CHALK, shade: C.stone, lp: 0.72, taper: 1.3 }))
  }
  return paths
}

export const SKULL = [
  [234, -26],
  [244, -44],
  [266, -54],
  [302, -52],
  [334, -42],
  [356, -28],
  [362, -14],
  [350, -2],
  [300, 2],
  [252, 4],
  [232, -6]
]

export function skull(ink) {
  const sk = dense(SKULL, true, 5)
  coat(ink, sk, { color: CHALK, w: 12, angle: 8 })
  tint(ink, dense([[236, -10], [262, -18], [312, -16], [356, -10], [350, -2], [300, 2], [252, 4], [232, -6]], true, 5), C.stone, { w: 9, p: 0.95, angle: -6 })
  tint(ink, dense([[246, -42], [268, -50], [302, -48], [332, -38], [302, -42], [268, -44]], true, 5), C.ivory, { w: 7, p: 0.8, angle: 10 })
  const orbit = dense([[254, -38], [258, -46], [266, -46], [270, -36], [266, -24], [260, -22]], true, 4)
  coat(ink, orbit, { color: SOOT, w: 5, angle: 70, inset: 0 })
  ink.wax([[257, -27], [263, -25], [268, -28]], { color: C.ash, w: 4, p: 0.9, hand: 0.2 })
  const fen = dense([[284, -36], [300, -42], [318, -36], [314, -26], [292, -24]], true, 4)
  coat(ink, fen, { color: SOOT, w: 6, angle: -10, inset: 0 })
  ink.wax([[290, -27], [306, -26], [314, -28]], { color: C.ash, w: 4, p: 0.8, hand: 0.2 })
  const nare = dense([[338, -30], [346, -32], [350, -24], [342, -22]], true, 3)
  coat(ink, nare, { color: SOOT, w: 4, angle: 0, inset: 0 })
  ink.pen(dense([[234, -26], [244, -44], [266, -54], [302, -52], [334, -42], [356, -28], [362, -14]], false, 5), { ink: 'white', w: 2.6, p: 0.7 })
  ink.pen(dense([[258, -46], [266, -46], [270, -36], [266, -24]], false, 4), { ink: 'white', w: 2.2, p: 0.45 })
  ink.pen(dense([[284, -36], [300, -42], [318, -36]], false, 4), { ink: 'white', w: 2.2, p: 0.42 })
  for (const [x, h] of [[296, 6], [310, 8], [324, 7], [338, 6], [350, 4]]) {
    const y = 0
    ink.wax([[x, y - 2], [x + 0.6, y + h * 0.6], [x + 1.4, y + h]], { color: CHALK, w: 3.6, p: 1.05, hand: 0.2 })
  }
  const jaw = dense([[252, 22], [300, 16], [344, 14], [352, 20], [300, 26], [256, 30]], true, 4)
  coat(ink, jaw, { color: C.stone, w: 5, angle: 4 })
  ink.wax([[262, 20], [300, 15], [340, 14]], { color: CHALK, w: 3, p: 0.9, hand: 0.3 })
  ink.pen(dense([[252, 22], [300, 16], [344, 14], [352, 20]], false, 4), { ink: 'white', w: 2, p: 0.45 })
  ink.wax([[246, 28], [300, 30], [360, 24]], { color: C.ash, w: 7, p: 1, hand: 0.6 })
}
