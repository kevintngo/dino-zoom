import { C } from './palette.js'
import { ellipse } from '../engine/geom.js'
import { coat, tint } from './beast.js'

export function glider(k, x, y, dir, o = {}) {
  const s = o.s ?? 1
  const id = (o.id ?? 0) * 60
  const f = o.fore ?? 0.52
  const flare = o.flare ?? 0
  const c = Math.cos(dir)
  const sn = Math.sin(dir)
  const P = (u, v) => [x + (u * c - v * f * sn) * s, y + (u * sn + v * f * c) * s]
  let q = 0
  const wax = (pts, color, w, p = 1.12, hand = 0.3) => k.wax(pts, { color, w: w * s, p, hand, seed: id + q++, boil: 0.3 })
  const pen = (pts, ink = 'night', w = 2, p = 0.8) => k.pen(pts, { ink, w, p, hand: 0.3, seed: id + q++, boil: 0.3 })
  const fl = flare * 3
  wax([P(-12, 0), P(-30, 0.5), P(-46, 0)], C.black, 2.4)
  for (const v of [-5, 0, 5]) wax([P(-44, 0), P(-52, v * 0.9), P(-57 + Math.abs(v) * 0.6, v * 1.1)], v ? C.navy : C.black, 2.6, 1.12, 0.1)
  for (const side of [-1, 1]) {
    wax([P(-11, side * 2), P(-17 - fl * 0.3, side * 11), P(-24 - fl * 0.4, side * 17)], C.black, 4.2)
    wax([P(-14, side * 2), P(-22 - fl * 0.3, side * 8), P(-30 - fl * 0.4, side * 11)], C.navy, 3.6)
    wax([P(-3, side * 3), P(-7 + fl * 0.6, side * 14), P(-11 + fl * 0.8, side * 25)], C.navy, 6.4)
    wax([P(1, side * 3), P(-1 + fl * 0.8, side * 18), P(-5 + fl * 1.2, side * 34)], C.black, 6.4)
    wax([P(5, side * 3), P(5 + fl, side * 20), P(1 + fl * 1.4, side * 39)], C.navy, 5.6)
    wax([P(6, side * 5), P(5 + fl, side * 22)], C.lagoon, 2, 0.95)
    for (const [u, v] of [[0, 40], [-6, 35], [-12, 26]]) pen([P(u + fl * 1.2, side * v), P(u - 4 + fl, side * (v - 3))], 'night', 1.8, 0.8)
  }
  wax([P(-12, 0), P(8, 0)], C.black, 6)
  wax([P(8, 0), P(15, -0.4)], C.navy, 4.8)
  wax([P(14, 0), P(19, 0.4)], C.black, 2.6, 1.1, 0)
  k.dot(...P(13.5, -1.1), 0.9, { ink: 'white', seed: id + q++, boil: 0.2 })
}

export function climber(k, x, y, side, o = {}) {
  const s = o.s ?? 1
  const id = (o.id ?? 0) * 60 + 40
  const P = (u, v) => [x + u * side * s, y + v * s]
  let q = 0
  const wax = (pts, color, w, p = 1.12) => k.wax(pts, { color, w: w * s, p, hand: 0.3, seed: id + q++, boil: 0.3 })
  const wig = Math.sin((o.t ?? 0) * 9) * 1.2
  wax([P(3, 8), P(4 + wig * 0.3, 26), P(3 + wig, 44)], C.black, 2.6)
  wax([P(3 + wig, 42), P(0 + wig, 50), P(3 + wig, 57), P(6 + wig, 50), P(3 + wig, 42)], C.navy, 3.2)
  wax([P(5, -9), P(5, 10)], C.black, 7)
  wax([P(10, -6), P(13, 6), P(10, 18)], C.navy, 6.5)
  wax([P(11, -4), P(13, 8)], C.lagoon, 2.2, 0.85)
  wax([P(5, -13), P(4, -19)], C.navy, 5.6)
  wax([P(4, -19), P(3, -24)], C.black, 3)
  k.dot(...P(6, -17), 0.9, { ink: 'white', seed: id + q++, boil: 0.2 })
  k.pen([P(2, -5), P(-3, -8 + wig)], { ink: 'night', w: 2.2, p: 0.85, hand: 0, seed: id + q++ })
  k.pen([P(2, 7), P(-3, 10 - wig)], { ink: 'night', w: 2.2, p: 0.85, hand: 0, seed: id + q++ })
}

export function hunter(k, x, y, o = {}) {
  const s = o.s ?? 1
  const d = o.flip ? -1 : 1
  const id = o.id ?? 500
  const low = o.low ?? 0
  const t = o.t ?? 0
  const P = (u, v) => [x + u * d * s, y + v * s]
  let q = 0
  const wax = (pts, color, w, p = 1.12, hand = 0.3) => k.wax(pts, { color, w: w * s, p, hand, seed: id + q++, boil: 0.25 })
  const pen = (pts, o2 = {}) => k.pen(pts, { ink: 'blue', w: 2.1, p: 0.6, hand: 0.3, seed: id + q++, ...o2 })
  const by = -19 + low * 6
  const step = o.step ?? 0
  const leg = (ph, far) => {
    const sw = Math.cos(ph * Math.PI * 2) * 6 * (o.walk ?? 0)
    const lift = Math.max(0, Math.sin(ph * Math.PI * 2)) * 4 * (o.walk ?? 0) + (o.paw && !far ? o.paw * 6 : 0)
    const foot = [1 + sw + (far ? 3 : 0), -lift]
    const knee = [6 + sw * 0.4 + (far ? 3 : 0), by + 8]
    const ank = [foot[0] - 4, by + 13 - lift * 0.4]
    wax([P(1 + (far ? 3 : 0), by + 1), P(...knee), P(...ank), P(...foot)], far ? C.umber : C.clay, far ? 3 : 3.6, 1.1, 0.2)
    pen([P(...foot), P(foot[0] + 5, foot[1])], { w: 2, p: 0.6, hand: 0 })
  }
  leg(step + 0.5, true)
  let px = -3
  let py = by - 1
  let a = Math.PI + 0.16 - low * 0.08 + (o.tailUp ?? 0)
  const flick = o.flick ?? 0
  for (let i = 0; i < 10; i++) {
    a += -0.045 + flick * 0.2 * Math.sin(i * 0.8 - t * 9) * (i > 3 ? 1 : 0.2)
    const nx = px + Math.cos(a) * 5.6
    const ny = py + Math.sin(a) * 5.6
    wax([P(px, py), P(nx, ny)], i % 2 ? C.ivory : C.umber, 5.4 - i * 0.36, 1.15, 0)
    px = nx
    py = ny
  }
  const reach = o.reach ?? 0
  const headLow = o.headLow ?? 0
  const sh = [15, by - 3 + low * 1.5]
  const hd = [24 + reach * 6, by - 13 + low * 4 + headLow * 16]
  wax([P(-4, by), P(6, by - 2), P(...sh)], C.clay, 10.5, 1.15)
  wax([P(-4, by - 3.4), P(10, by - 4.4)], C.umber, 3.6, 0.9)
  wax([P(9, by + 1), P(15, by + 4), P(20, by + 3)], C.umber, 3.2, 1.1)
  wax([P(19, by - 10 + low * 3), P(14, by - 15 + low * 3), P(11, by - 13 + low * 3)], C.umber, 2.6, 1.1, 0.2)
  wax([P(-1, by + 3.6), P(13, by + 2)], C.ivory, 4.2, 1.1)
  wax([P(...sh), P((sh[0] + hd[0]) / 2 + 1, (sh[1] + hd[1]) / 2 - 1), P(...hd)], C.clay, 5.6, 1.15)
  const tip = [hd[0] + 9, hd[1] + 1.5 + headLow * 3]
  wax([P(...hd), P(...tip)], C.clay, 6, 1.15, 0.1)
  wax([P(hd[0] + 6, hd[1] + 2 + headLow * 2), P(tip[0] + 3.5, tip[1] + 0.8)], C.sand, 3.4, 1.15, 0.1)
  pen([P(hd[0] - 1, hd[1] - 1), P(hd[0] + 5, hd[1] - 0.4)], { ink: 'night', w: 3, p: 0.9, hand: 0 })
  k.dot(...P(hd[0] + 3, hd[1] - 1), 1.1, { ink: 'white', seed: id + q++ })
  pen([P(tip[0] + 4, tip[1] + 2.2), P(hd[0] + 4, hd[1] + 3.4)], { w: 2, p: 0.5, hand: 0 })
  pen([P(12, by + 2), P(16, by + 7), P(20, by + 6 + (o.paw ?? 0) * -3)], { w: 2, p: 0.6 })
  for (let i = 0; i < 4; i++) pen([P(-2 + i * 5, by - 5.4), P(-4 + i * 5, by - 9)], { ink: 'sepia', w: 2, p: 0.55, hand: 0 })
  leg(step, false)
  return [x + (tip[0] + 4) * d * s, y + tip[1] * s]
}

export function lizard(k, x, y, o = {}) {
  const d = o.flip ? -1 : 1
  const id = o.id ?? 700
  const t = o.t ?? 0
  const run = o.run ?? 0
  const s = o.s ?? 1
  const P = (u, v) => [x + u * d * s, y + v * s]
  let q = 0
  const wig = Math.sin(t * 14) * run * 1.6
  k.wax([P(-7, 0), P(-15, 1.6 + wig), P(-23, 0.4 - wig)], { color: C.teal, w: 2.6 * s, p: 1.12, hand: 0.2, seed: id + q++ })
  k.wax([P(-8, 0), P(0, -1.4 - wig * 0.4), P(7, -0.6)], { color: C.teal, w: 4.6 * s, p: 1.15, hand: 0.2, seed: id + q++ })
  k.wax([P(-5, -1.4), P(4, -2)], { color: C.butter, w: 1.8 * s, p: 1.1, hand: 0.1, seed: id + q++ })
  k.wax([P(8, -1 - (o.bob ?? 0)), P(12.5, -1.6 - (o.bob ?? 0) * 1.6)], { color: C.lagoon, w: 4.6 * s, p: 1.15, hand: 0, seed: id + q++ })
  for (const [u, v] of [[-5, 1], [4, 1]]) {
    k.pen([P(u, v), P(u + 2 + wig, v + 3.4)], { ink: 'night', w: 2, p: 0.7, hand: 0, seed: id + q++ })
    k.pen([P(u + 2, v - 2.6), P(u + 4 - wig, v - 5)], { ink: 'night', w: 2, p: 0.5, hand: 0, seed: id + q++ })
  }
  k.dot(...P(11, -2.2 - (o.bob ?? 0) * 1.4), 0.9, { ink: 'night', seed: id + q++ })
}

export function bee(k, x, y, o = {}) {
  const d = o.flip ? -1 : 1
  const id = (o.id ?? 0) * 16 + 900
  const s = o.s ?? 1
  const beat = o.beat ?? 0
  const rot = o.rot ?? 0
  let q = 0
  const c = Math.cos(rot)
  const sn = Math.sin(rot)
  const P = (u, v) => [x + (u * c - v * sn) * d * s, y + (u * sn * d + v * c) * s]
  const wing = (u0, v0, u1, v1, w, col) => {
    k.wax([P(u0, v0), P(u1, v1)], { color: col, w: w * s, p: 1.05, hand: 0, seed: id + q++ })
    k.pen([P(u0, v0), P((u0 + u1) / 2 - 1.6, (v0 + v1) / 2), P(u1, v1), P((u0 + u1) / 2 + 1.6, (v0 + v1) / 2), P(u0, v0)], { ink: 'light', w: 1.8, p: 0.7, hand: 0.2, seed: id + q++ })
  }
  if (o.part !== 'body') {
    if (o.rest) {
      wing(-1, -2.4, -7, -4.6, 3.4, '#FFFDF5')
    } else {
      wing(-2, -2.4, -6 - beat * 1, -9 + beat * 4, 4, '#FFFDF5')
      wing(0.6, -2.6, 0.4, -10 - beat * 1.5, 3.6, C.mist)
    }
  }
  if (o.part === 'wings') return
  k.wax([P(-4.6, 0.3), P(-0.5, 0.5), P(3.4, 0)], { color: C.marigold, w: 6.2 * s, p: 1.2, hand: 0, seed: id + q++ })
  k.wax([P(-4.2, 0.6), P(-1.5, 1.4)], { color: C.tangerine, w: 2.6 * s, p: 0.9, hand: 0, seed: id + q++ })
  k.pen([P(-2.8, -2.6), P(-3, 2.8)], { ink: 'night', w: 2.2, p: 0.95, hand: 0, seed: id + q++ })
  k.pen([P(-0.4, -2.8), P(-0.5, 2.8)], { ink: 'night', w: 2.2, p: 0.95, hand: 0, seed: id + q++ })
  k.dot(...P(-5.2, 0.4), 0.9 * s, { ink: 'night', seed: id + q++ })
  k.dot(...P(4.6, -0.1), 1.6 * s, { ink: 'night', seed: id + q++ })
  k.pen([P(5.4, -1), P(7.8, -3.6)], { ink: 'night', w: 1.8, p: 0.7, hand: 0, seed: id + q++ })
  if (o.rest) for (const u of [-1.5, 1.5]) k.pen([P(u, 2.6), P(u - 0.6, 5.2)], { ink: 'night', w: 1.8, p: 0.7, hand: 0, seed: id + q++ })
}

export function beetle(k, x, y, rot, s = 1, o = {}) {
  const id = o.id ?? 0
  let q = 0
  const sd = () => (o.id != null ? 3000 + id * 40 + q++ : undefined)
  const walk = o.walk ?? 0
  k.at({ x, y, rot, s }, () => {
    for (const [i, lx] of [-5, 0, 5].entries()) {
      const sw = walk * (i % 2 ? 1.6 : -1.6)
      k.pen([[lx, -2], [lx - 2 + sw, -9], [lx - 5 + sw, -11]], { ink: 'night', w: 2, p: 0.7, hand: 0.2, seed: sd() })
      k.pen([[lx, 2], [lx - 2 - sw, 8], [lx - 5 - sw, 10]], { ink: 'night', w: 2, p: 0.7, hand: 0.2, seed: sd() })
    }
    k.pen([[10, -1.5], [15, -5], [19, -4]], { ink: 'night', w: 2, p: 0.6, hand: 0.2, seed: sd() })
    k.pen([[10, 1.5], [15, 5], [19, 4]], { ink: 'night', w: 2, p: 0.6, hand: 0.2, seed: sd() })
    const shell = ellipse(-1, 0, 9, 6.2, 14)
    coat(k, shell, { color: o.color ?? C.teal, w: 5, angle: 0 })
    tint(k, ellipse(-2, 2, 6, 2.6, 10), o.dark ?? C.navy, { w: 3.2, p: 0.8, register: 0 })
    coat(k, ellipse(9.5, 0, 3.4, 3.6, 10), { color: C.black, w: 3.6 })
    k.pen(shell, { closed: true, ink: 'night', w: 2.2, p: 0.75, seed: sd() })
    k.pen([[-9, 0], [7, 0]], { ink: 'night', w: 2, p: 0.6, hand: 0.1, seed: sd() })
    k.pen([[-5, -3.4], [0, -3.8]], { ink: 'white', w: 2.4, p: 0.95, hand: 0, seed: sd() })
    for (const [px, py] of [[-4, 1.5], [2, -1], [-1, 3], [4, 2.4]]) k.dot(px, py, 0.9, { tool: 'wax', color: C.butter, p: 1.1, seed: sd() })
  })
}
