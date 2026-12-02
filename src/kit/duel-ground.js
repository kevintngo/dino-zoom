import { C } from './palette.js'
import { rng, TAU, clamp, lerp } from '../engine/rng.js'
import { dense, spline, ellipse, arc, blob } from '../engine/geom.js'

export function shade(k, x, y, w, h, o = {}) {
  const sh = dense(ellipse(x + w * 0.1, y + h * 0.25, w, h, 14), true, 4)
  k.scribble(sh, { color: o.color ?? C.bark, w: Math.max(4, h * 1.1), p: o.p ?? 0.95, angle: 2, register: 0.1, rows: 20 })
  if (w > 10 && o.pen !== false) k.hatch(sh, { angle: 12, gap: 4.4, p: 0.36, w: 2.1, ink: 'blue', len: 16, coverage: 0.6 })
}

export function stone(k, x, y, r, R, o = {}) {
  shade(k, x + r * 0.15, y + r * 0.1, r * 1.25, r * 0.32, { pen: r > 9 })
  const b = dense(blob(x, y - r * 0.4, r * 1.2, r * 0.75, R, { n: 7, wob: 0.18 }), true, 4)
  k.scribble(b, { color: o.color ?? R.pick([C.stone, C.sand, C.ash, C.stone]), w: Math.max(4, r * 0.7), p: 1.1, register: 0, angle: 30, inset: 0.4, rows: 20 })
  k.wax(arc(x - r * 0.15, y - r * 0.55, r * 0.75, Math.PI * 1.1, Math.PI * 1.7, 5, r * 0.4), { color: C.ivory, w: Math.max(3, r * 0.35), p: 0.95, hand: 0.4 })
  k.pen(b, { closed: true, ink: 'sepia', w: 2.3, p: 0.62 })
  if (r > 7) k.hatch(dense(blob(x + r * 0.35, y - r * 0.2, r * 0.6, r * 0.38, R, { n: 6, wob: 0.1 }), true, 3), { angle: -50, gap: 3.6, p: 0.42, w: 2, ink: 'sepia', len: 12, coverage: 0.85 })
}

export function furrow(k, x, y, len, dir, R) {
  const pts = []
  for (let i = 0; i <= 6; i++) {
    const t = i / 6
    pts.push([x + dir * (t - 0.5) * len, y + Math.sin(Math.PI * t) * 4])
  }
  const gouge = [...pts.map((q, i) => [q[0], q[1] - 3 - 3 * Math.sin((Math.PI * i) / 6)]), ...pts.slice().reverse().map((q, i) => [q[0], q[1] + 3 + 3 * Math.sin((Math.PI * i) / 6)])]
  k.scribble(dense(gouge, true, 3), { color: C.umber, w: 5, p: 1.0, angle: 0, register: 0, inset: 0.2 })
  k.wax(pts.map((q) => [q[0], q[1] + 3]), { color: C.bark, w: 4, p: 0.9, hand: 0.4 })
  k.wax(pts.map((q, i) => [q[0], q[1] - 6 - 2 * Math.sin((Math.PI * i) / 6)]), { color: C.ivory, w: 3.4, p: 0.9, hand: 0.4 })
  k.pen(pts.map((q) => [q[0], q[1] + 5]), { ink: 'sepia', w: 2.1, p: 0.55, hand: 0.4 })
  const end = pts[dir > 0 ? 6 : 0]
  for (let i = 0; i < 4; i++) {
    const cx = end[0] + dir * (4 + R() * 12)
    const cy = end[1] - 2 + (R() - 0.5) * 10
    const r = 2 + R() * 2.6
    k.dot(cx, cy, r, { tool: 'wax', color: R() < 0.5 ? C.umber : C.clay, p: 1.1 })
    k.wax([[cx - r * 0.5, cy - r * 0.6], [cx + r * 0.3, cy - r * 0.7]], { color: C.ivory, w: r * 0.7, p: 0.85, hand: 0 })
  }
}

export function track(k, x, y, sc, rot, kind) {
  const sq = 0.5
  const W = (px, py) => {
    const c = Math.cos(rot)
    const n = Math.sin(rot)
    return [x + (px * c - py * n) * sc, y + (px * n + py * c) * sc * sq]
  }
  if (kind === 'rex') {
    const heel = dense([[-9, 2], [-6, -6], [6, -6], [9, 2], [0, 9]].map((q) => W(...q)), true, 2)
    k.scribble(heel, { color: C.umber, w: 4, p: 0.9, angle: 10, register: 0, inset: 0.2 })
    for (const a of [-0.62, 0, 0.62]) {
      const len = a === 0 ? 34 : 27
      const dir = a - Math.PI / 2
      const ux = Math.cos(dir)
      const uy = Math.sin(dir)
      const nx = -uy
      const ny = ux
      const toe = [[nx * 4.5 + ux * 4, ny * 4.5 + uy * 4], [ux * len * 0.6 + nx * 4, uy * len * 0.6 + ny * 4], [ux * len, uy * len], [ux * len * 0.6 - nx * 4, uy * len * 0.6 - ny * 4], [-nx * 4.5 + ux * 4, -ny * 4.5 + uy * 4]].map((q) => W(...q))
      k.scribble(dense(toe, true, 2), { color: C.umber, w: 3.4, p: 0.95, angle: 60, register: 0, inset: 0.2 })
      k.pen([toe[1], toe[2], toe[3]], { ink: 'sepia', w: 2.2, p: 0.7, hand: 0.3 })
      k.wax([toe[3], toe[4]].map((q) => [q[0], q[1] + 1.6]), { color: C.ivory, w: 2.4, p: 0.8, hand: 0.2 })
    }
    k.pen(heel.slice(2), { ink: 'sepia', w: 2.2, p: 0.6, hand: 0.3 })
  } else {
    const pad = dense(ellipse(0, 0, 20, 16, 14).map((q) => W(...q)), true, 2)
    k.scribble(pad, { color: C.umber, w: 5, p: 0.95, angle: 10, register: 0, inset: 0.2 })
    k.pen(pad.slice(0, Math.floor(pad.length * 0.55)), { ink: 'sepia', w: 2.2, p: 0.62, hand: 0.3 })
    k.wax(dense(ellipse(0, 3, 21, 16, 12).map((q) => W(...q)), true, 2).slice(1, 7), { color: C.ivory, w: 2.6, p: 0.85, hand: 0.3 })
    for (const a of [-0.6, -0.2, 0.2, 0.6]) {
      const dir = a - Math.PI / 2
      const c = W(Math.cos(dir) * 24, Math.sin(dir) * 19)
      k.dot(c[0], c[1], 3.4 * sc, { tool: 'wax', color: C.bark, p: 1.1 })
    }
  }
}

export function streamBed(k, center, R) {
  const mid = spline(center.map((p) => [p[0], p[1]]), false, 10)
  const hw = (x) => 22 + 10 * Math.sin(x * 0.007 + 1.2)
  const up = mid.map((q) => [q[0], q[1] - hw(q[0])])
  const dn = mid.map((q) => [q[0], q[1] + hw(q[0]) * 0.8])
  const bed = [...up, ...dn.slice().reverse()]
  k.scribble(bed, { color: C.ivory, w: 18, p: 1.1, angle: 3, register: 0, rows: 30 })
  k.scribble(bed, { color: C.stone, w: 14, p: 0.45, angle: -8, register: 0.3, coverage: 0.8 })
  k.scribble(bed, { color: C.sand, w: 12, p: 0.5, angle: 14, register: 0.4, coverage: 0.7 })
  for (let i = 0; i < mid.length - 1; i += 1) {
    const a = mid[i]
    const h = hw(a[0])
    if (R() < 0.5) continue
    const y0 = a[1] - h * 0.6 + R() * h * 1.1
    const x0 = a[0] + (R() - 0.5) * 8
    const pts = [[x0, y0]]
    for (let j = 0; j < 3; j++) {
      const p = pts[pts.length - 1]
      pts.push([p[0] + 6 + R() * 10, p[1] + (R() - 0.5) * 8])
    }
    k.pen(pts, { ink: 'sepia', w: 2.1, p: 0.4 + 0.2 * R(), hand: 0.5 })
    if (R() < 0.4) k.pen([pts[1], [pts[1][0] + (R() - 0.5) * 6, pts[1][1] + 6 + R() * 6]], { ink: 'sepia', w: 2, p: 0.38, hand: 0.4 })
  }
  const lip = up.map((q) => [q[0], q[1] + 5])
  k.wax(lip, { color: C.umber, w: 12, p: 0.95, hand: 0.8 })
  k.wax(lip.map((q) => [q[0], q[1] + 4]), { color: C.bark, w: 6, p: 0.85, hand: 0.7 })
  k.wax(up.map((q) => [q[0], q[1] - 3]), { color: C.butter, w: 5, p: 0.9, hand: 0.7 })
  let i = 0
  while (i < up.length - 2) {
    const run = 3 + Math.floor(R() * 6)
    const seg = up.slice(i, Math.min(up.length, i + run + 1)).map((q) => [q[0], q[1] + 1])
    if (seg.length > 2) k.pen(seg, { ink: 'sepia', w: 2.4, p: 0.62, hand: 0.6 })
    i += run + 1 + Math.floor(R() * 2)
  }
  k.wax(dn.map((q) => [q[0], q[1] + 2]), { color: C.clay, w: 7, p: 0.75, hand: 0.7 })
  k.wax(dn.map((q) => [q[0], q[1] - 2]), { color: C.ivory, w: 4, p: 0.9, hand: 0.6 })
  return { mid, up, dn, hw }
}

export function bone(k, x, y, s, rot, kind) {
  shade(k, x + 4 * s, y + 2 * s, (kind === 'femur' ? 34 : 9) * s, 3 * s, { pen: kind === 'femur' })
  k.at({ x, y, s, rot }, () => {
    if (kind === 'femur') {
      const shaft = dense([[-26, -4], [24, -3], [24, 3], [-26, 4]], true, 3)
      const knobA = dense(blob(-28, 0, 7, 8, rng('fa', x), { n: 7, wob: 0.15 }), true, 2)
      const knobB = dense([[22, -7], [30, -8], [33, -2], [31, 6], [24, 7]], true, 2)
      for (const sh of [shaft, knobA, knobB]) k.scribble(sh, { color: C.ivory, w: 5, p: 1.15, angle: 70, register: 0, inset: 0.3, rows: 20 })
      k.wax([[-24, 3], [22, 2.5]], { color: C.stone, w: 3, p: 0.8, hand: 0.3 })
      k.wax([[-24, -2.5], [20, -2]], { color: '#FFFDF5', w: 2.4, p: 1, hand: 0.3 })
      k.pen([[-22, -4.5], [-2, -3.5], [22, -4]], { ink: 'sepia', w: 2.2, p: 0.6, hand: 0.4 })
      k.pen([[-22, 4.5], [-2, 4], [22, 4]], { ink: 'sepia', w: 2.2, p: 0.6, hand: 0.4 })
      k.pen(knobA.slice(2, 8), { ink: 'sepia', w: 2.2, p: 0.6 })
      k.pen(knobB, { ink: 'sepia', w: 2.2, p: 0.6, closed: true })
    } else if (kind === 'vert') {
      const body = dense(ellipse(0, 0, 6, 5, 10), true, 2)
      k.scribble(body, { color: C.ivory, w: 4, p: 1.15, angle: 30, register: 0, inset: 0.2 })
      k.wax([[0, -4], [1, -12]], { color: C.ivory, w: 3, p: 1.1, hand: 0.2 })
      k.wax([[-5, 0], [-11, 2]], { color: C.ivory, w: 2.6, p: 1.1, hand: 0.2 })
      k.wax([[5, 0], [11, 2]], { color: C.ivory, w: 2.6, p: 1.1, hand: 0.2 })
      k.pen(body, { closed: true, ink: 'sepia', w: 2, p: 0.6 })
      k.pen([[-1, -5], [0, -12], [2, -5]], { ink: 'sepia', w: 2, p: 0.5 })
    } else {
      const rib = arc(0, 18, 26, Math.PI * 1.15, Math.PI * 1.85, 8, 22)
      k.wax(rib, { color: C.ivory, w: 5, p: 1.15, hand: 0.4 })
      k.pen(rib.map((q) => [q[0], q[1] + 2.4]), { ink: 'sepia', w: 2, p: 0.55, hand: 0.4 })
    }
  })
}

export function frond(k, x, y, s, rot, R) {
  shade(k, x + 6 * s, y + 4 * s, 70 * s, 7 * s, { color: C.umber, p: 0.8 })
  k.at({ x, y, s, rot }, () => {
    k.wax([[-90, 6], [-50, 3], [-12, 0]], { color: C.umber, w: 6, p: 1.05, hand: 0.4 })
    k.wax([[-90, 4], [-50, 1], [-12, -2]], { color: C.sand, w: 2.6, p: 0.9, hand: 0.4 })
    k.pen([[-90, 9], [-50, 6], [-12, 3]], { ink: 'sepia', w: 2.2, p: 0.6 })
    const m = 11
    for (let j = 0; j < m; j++) {
      const u = j / (m - 1) - 0.5
      const a = u * 2.2 + (R() - 0.5) * 0.1
      const l = 60 * (1 - 0.35 * Math.abs(u)) * (0.85 + 0.3 * R())
      const tip = [Math.cos(a) * l, Math.sin(a) * l * 0.45]
      const midp = [Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.45 * 0.55 - 2]
      const col = R.pick([C.marigold, C.sand, C.clay, C.marigold, C.umber])
      k.wax([[0, 0], midp, tip], { color: col, w: 6 * (1 - 0.3 * Math.abs(u)), p: 1.05, hand: 0.4 })
      if (j % 2 === 0) k.pen([[0, 0], midp, tip], { ink: 'sepia', w: 2, p: 0.5, hand: 0.4 })
    }
  })
}

export function flowers(k, x, y, n, R) {
  for (let i = 0; i < n; i++) {
    const fx = x + (R() - 0.5) * 26
    const fy = y - R() * 12
    k.wax([[fx, fy + 6], [fx + (R() - 0.5) * 3, fy]], { color: C.deep, w: 2.2, p: 0.9, hand: 0.2 })
    k.dot(fx, fy, 2.6, { tool: 'wax', color: R() < 0.6 ? '#FFFDF5' : C.butter, p: 1.15 })
    k.dot(fx + 0.4, fy + 0.3, 1, { tool: 'wax', color: C.marigold, p: 1.1 })
  }
}
