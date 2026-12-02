import { C } from './palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, arc, spline, inside, blob } from '../engine/geom.js'
import { heightAt, spiral, contour, lay } from './paint.js'
import { coat, tint } from './beast.js'

export const AT = [100, 60]
export const BR = 116
const R0 = rng('wings-hole')
export const hole = ellipse(AT[0], AT[1], BR, BR * 0.97, 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.9) + 0.006 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})

const BACK_PTS = [
  [-44, 16],
  [-58, -30],
  [-44, -78],
  [-4, -116],
  [58, -140],
  [126, -146],
  [194, -132],
  [254, -100],
  [300, -60],
  [340, -18],
  [380, 18],
  [424, 44],
  [478, 62],
  [540, 72],
  [610, 76],
  [680, 78]
]
const BASE_PTS = [
  [680, 84],
  [600, 96],
  [520, 124],
  [420, 170],
  [270, 212],
  [120, 226],
  [0, 226],
  [-70, 222]
]
const LEFT_PTS = [
  [-84, 196],
  [-64, 150],
  [-52, 96],
  [-46, 50]
]
export const BACK = spline(BACK_PTS, false, 6)
export const BASE = spline(BASE_PTS, false, 6)
export const LIP = BACK_PTS[0]
export const BODY = [...BACK, ...BASE, ...spline(LEFT_PTS, false, 6)]
export const crestY = (x) => (x < BACK[0][0] ? BACK[0][1] : heightAt(BACK, x))

function rayHit(poly, ox, oy, dx, dy) {
  let best = Infinity
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j][0]
    const ay = poly[j][1]
    const ex = poly[i][0] - ax
    const ey = poly[i][1] - ay
    const den = dx * ey - dy * ex
    if (Math.abs(den) < 1e-9) continue
    const t = ((ax - ox) * ey - (ay - oy) * ex) / den
    const u = ((ax - ox) * dy - (ay - oy) * dx) / den
    if (t > 0 && u >= 0 && u <= 1 && t < best) best = t
  }
  return best
}

function tone(x, y, v, alt) {
  let L = clamp((214 - y) / 360)
  if (v < 0.18) L += 0.22
  if (x < AT[0] - 60 && y < AT[1]) L += 0.12
  L += alt ? 0.1 : -0.04
  if (L < 0.1) return [C.teal, alt ? 0.6 : 0.95]
  if (L < 0.34) return [C.teal, 0.95]
  if (L < 0.5) return [alt ? C.lagoon : C.teal, 0.85]
  if (L < 0.72) return [C.lagoon, 0.9]
  if (L < 0.86) return [alt ? C.mist : C.lagoon, 0.85]
  return [C.mist, 0.9]
}

export function flow(v, th0 = 1.9, th1 = -3.95, step = 0.03) {
  const pts = []
  for (let th = th0; th >= th1; th -= step) {
    const dx = Math.cos(th)
    const dy = Math.sin(th)
    const out = rayHit(BODY, AT[0], AT[1], dx, dy)
    if (!isFinite(out)) continue
    const inR = BR + 6
    const r = lerp(inR, out - 4, v)
    pts.push([AT[0] + dx * r, AT[1] + dy * r * (r < inR + 2 ? 0.97 : 1), th])
  }
  return pts
}

export function waveBody(S) {
  const k = S.layer('wave', { rho: 1 })
  const R = rng('wings-wave')
  const body = dense(BODY, true, 8)
  const below = [[-480, 200], [-240, 190], [-90, 218], ...BASE.slice().reverse(), [760, 108], [940, 112], [940, 440], [-480, 440]]
  lay(k, below, [C.teal, C.lagoon], { w: 30, p: 0.95, ps: [1, 0.4], angle: 2, turn: 4 })
  k.scribble([[-480, 250], [940, 190], [940, 440], [-480, 440]], { color: C.navy, w: 34, p: 0.7, angle: -3, register: 0.5 })
  coat(k, body, { color: C.teal, w: 30, angle: 74 })
  const N = 22
  for (let i = 0; i < N; i++) {
    const v = (i + 0.5) / N + (R() - 0.5) * 0.015
    const alt = i % 2 === 1
    const pts = flow(v)
    let cur = []
    let col = null
    let run = 10 + Math.floor(R() * 18)
    const flush = () => {
      if (cur.length > 2 && col) {
        const p = cur[Math.floor(cur.length / 2)]
        const out = rayHit(BODY, AT[0], AT[1], Math.cos(p[2]), Math.sin(p[2]))
        const gap = (out - BR) / N
        k.wax(cur.map((q) => [q[0], q[1]]), { color: col[0], w: clamp(gap * (alt ? 0.9 : 1.7), alt ? 3 : 5, alt ? 9 : 20), p: col[1] * (0.85 + 0.25 * R()), hand: 1, boil: 0.12 })
      }
    }
    for (const p of pts) {
      const c = alt && col && cur.length > 0 ? col : tone(p[0], p[1], v, alt)
      if ((col && c[0] !== col[0]) || cur.length > run) {
        cur.push(p)
        flush()
        cur = R() < (alt ? 0.35 : 0.1) ? [] : [p]
        run = 10 + Math.floor(R() * 18)
      } else cur.push(p)
      col = c
    }
    flush()
  }
  tint(k, dense([[-42, 12], [-54, -30], [-40, -74], [-2, -110], [26, -118], [-6, -84], [-26, -44], [-34, 10]], true, 5), C.butter, { w: 8, p: 0.6, angle: -60, register: 0.1, coverage: 0.85 })
  for (let j = 0; j < 7; j++) {
    const x = -50 + j * 3.6 + R() * 2
    k.wax([[x + 4, 20], [x + 3, 70], [x - 2 - j * 0.6, 120], [x - 10 - j * 2, 170]], { color: j % 3 === 0 ? C.ivory : j % 3 === 1 ? C.mist : C.lagoon, w: 3.4, p: 0.7 + 0.2 * R(), hand: 0.5 })
  }
  for (let j = 0; j < 16; j++) {
    const v = 0.55 + R() * 0.4
    const pts = flow(v, -0.2 - R() * 0.8, -1.4 - R() * 0.6, 0.02)
    const a = Math.floor(R() * pts.length * 0.3)
    const seg = pts.slice(a, a + 4 + Math.floor(R() * 10)).map((q) => [q[0], q[1]])
    if (seg.length > 2) k.wax(seg, { color: R() < 0.6 ? C.mist : C.ivory, w: 3, p: 0.6 + 0.3 * R(), hand: 0.8 })
  }
  for (let j = 0; j < 5; j++) {
    const th = -1.0 + R() * 1.2
    const v = 0.88 + R() * 0.08
    const pts = flow(v, th, th - 0.18 - R() * 0.2, 0.02)
    const seg = pts.map((q) => [q[0], q[1]])
    if (seg.length > 2) k.wax(seg, { color: R() < 0.5 ? C.rose : C.peach, w: 3, p: 0.45 + 0.2 * R(), hand: 0.8 })
  }
  for (let j = 0; j < 4; j++) {
    const v = 0.1 + j * 0.06
    const th = -0.2 - j * 0.35
    const pts = flow(v, th, th - 0.5, 0.02)
    const seg = pts.map((q) => [q[0], q[1]])
    if (seg.length > 1) k.pen(seg, { ink: 'white', w: 2.8, p: 0.85, hand: 0.4 })
  }
  for (let j = 0; j < 10; j++) {
    const v = 0.15 + R() * 0.5
    const th = 0.2 + R() * 0.9
    const pts = flow(v, th, th - 0.2 - R() * 0.25, 0.015)
    const seg = pts.map((q) => [q[0], q[1]])
    if (seg.length > 2) k.wax(seg, { color: R() < 0.5 ? C.mist : C.ivory, w: 2.6, p: 0.5 + 0.3 * R(), hand: 1 })
  }
  for (let row = 0; row < 6; row++) {
    const y0 = 236 + row * 30
    let x = -460 + R() * 60
    while (x < 920) {
      const by = Math.max(heightAt(BASE.slice().reverse(), x) + 14, y0)
      const len = 60 + R() * 160
      k.wax([[x, by + 2], [x + len / 2, by - 2 + (R() - 0.5) * 6], [x + len, by + 1]], { color: R() < 0.5 ? C.teal : C.lagoon, w: 6 + row * 2, p: 0.45 + 0.25 * R(), hand: 0.9 })
      x += len + 40 + R() * 120
    }
  }
  return k
}

export function waveFoam(k) {
  const R = rng('wings-foam')
  const crest = BACK.filter((p) => p[0] < 380)
  for (let i = 0; i < crest.length - 4; i += 3) {
    const t = i / crest.length
    const seg = crest.slice(i, i + 5).map((p) => [p[0] + 3 * t, p[1] + 5 + 3 * (1 - t)])
    k.wax(seg, { color: C.ivory, w: lerp(18, 7, t), p: 1.1, hand: 0.7 })
  }
  for (let i = 3; i < crest.length - 2; i += 2) {
    const t = i / crest.length
    const p = crest[i]
    const r = lerp(11, 4, t) * (0.6 + 0.7 * R())
    k.wax(arc(p[0], p[1] + r * 0.2, r, Math.PI * 1.05, Math.PI * 1.95, 5, r * 0.8), { color: C.ivory, w: r * 0.9, p: 1.05, hand: 0.5 })
  }
  for (let i = 2; i < crest.length - 6; i += 4) {
    const t = i / crest.length
    k.wax(crest.slice(i, i + 5).map((p) => [p[0], p[1] + 14 + 5 * (1 - t)]), { color: R() < 0.5 ? C.peach : C.rose, w: lerp(6, 3, t), p: 0.55, hand: 0.5 })
  }
  k.pen(BACK.filter((p) => p[0] > -50 && p[0] < 60), { ink: 'blue', w: 2.4, p: 0.45, hand: 0.7 })
  k.pen(BACK.filter((p) => p[0] > 150 && p[0] < 300), { ink: 'blue', w: 2.4, p: 0.42, hand: 0.7 })
  const claws = [
    [-46, 14, 2.6, 30, 2.6, 7],
    [-54, -4, 2.85, 24, 2.4, 6],
    [-58, -24, 3.0, 34, 2.8, 8],
    [-56, -46, 3.25, 22, 2.2, 6],
    [-48, -64, 3.45, 28, 2.6, 7],
    [-34, -84, 3.75, 18, 2.0, 5],
    [-14, -102, 4.0, 14, 1.8, 4]
  ]
  for (const [x, y, a, len, curl, w] of claws) {
    const spine = []
    let px = x
    let py = y
    for (let j = 0; j <= 10; j++) {
      const u = j / 10
      const ang = a + curl * u * u
      spine.push([px, py, ang])
      px += (Math.cos(ang) * len) / 10
      py += (Math.sin(ang) * len) / 10
    }
    const L = []
    const Rt = []
    for (let j = 0; j <= 10; j++) {
      const [sx, sy, ang] = spine[j]
      const hw = w * (1 - (j / 10) * 0.85)
      L.push([sx - Math.sin(ang) * hw, sy + Math.cos(ang) * hw])
      Rt.push([sx + Math.sin(ang) * hw, sy - Math.cos(ang) * hw])
    }
    const poly = [...L, ...Rt.reverse()]
    k.scribble(poly, { color: C.ivory, w: Math.max(3, w * 0.8), p: 1.12, gap: 3, angle: (a * 180) / Math.PI + 80, register: 0, rows: 20 })
    k.wax(L.slice(2, 9), { color: C.mist, w: 2.6, p: 0.8, hand: 0.4 })
    if (w > 6) k.pen(L.slice(3, 10), { ink: 'light', w: 2, p: 0.4, hand: 0.4 })
    const tip = spine[10]
    k.dot(tip[0] + Math.cos(tip[2]) * 5, tip[1] + Math.sin(tip[2]) * 5, 1.6 + w * 0.12, { ink: 'white' })
    if (w > 5) k.dot(tip[0] + Math.cos(tip[2] - 0.6) * 10, tip[1] + Math.sin(tip[2] - 0.6) * 10, 1.4, { ink: 'light' })
  }
  const churn = [[-140, 234], [-118, 218], [-96, 204], [-76, 190], [-58, 196], [-36, 206], [-8, 214], [20, 228], [-30, 240], [-100, 242]]
  coat(k, dense(churn, true, 6), { color: C.ivory, w: 10, angle: 8 })
  tint(k, dense([[-130, 236], [-80, 226], [-20, 230], [16, 234], [-40, 240], [-100, 242]], true, 6), C.mist, { w: 8, p: 0.9, angle: 4 })
  tint(k, dense([[-110, 226], [-80, 212], [-50, 218], [-70, 232]], true, 5), C.lagoon, { w: 5, p: 0.55, angle: 10 })
  const puffs = [[-124, 226, 9], [-100, 212, 11], [-78, 198, 9], [-56, 202, 10], [-30, 210, 11], [-4, 218, 10], [18, 228, 8]]
  for (const [x, y, r] of puffs) {
    k.wax(arc(x, y, r, Math.PI * 1.05, Math.PI * 1.95, 6, r * 0.7), { color: C.ivory, w: r * 0.7, p: 1.1, hand: 0.5 })
    if (R() < 0.45) k.pen(arc(x, y, r * 1.04, Math.PI * (1.2 + 0.1 * R()), Math.PI * (1.7 - 0.1 * R()), 5, r * 0.7), { ink: 'blue', w: 2.2, p: 0.4, hand: 0.5 })
  }
  for (let j = 0; j < 8; j++) {
    const x = -70 + (R() - 0.5) * 30
    const y = 176 - j * 9 - R() * 6
    k.wax([[x - 3, y + 4], [x + 2, y - 3]], { color: C.ivory, w: 4 + R() * 3, p: 1, hand: 0.2 })
  }
  for (let j = 0; j < 14; j++) {
    const a = -Math.PI / 2 + (R() - 0.5) * 2.2
    const d = 20 + R() * 40
    const x = -80 + Math.cos(a) * d
    const y = 150 + Math.sin(a) * d * 0.8
    k.dot(x, y, 1.6 + R() * 1.6, { ink: R() < 0.5 ? 'white' : 'light' })
  }
  for (let j = 0; j < 22; j++) {
    const x = -400 + R() * 1300
    const by = heightAt(BASE.slice().reverse(), Math.max(-70, x))
    const y = Math.max(by, 218) + 10 + R() * 50
    const len = 30 + R() * 90
    k.wax([[x - len / 2, y + 2], [x - len / 6, y - 2], [x + len / 3, y + 1], [x + len / 2, y - 1]], { color: R() < 0.6 ? C.ivory : C.mist, w: 3, p: 0.55 + 0.3 * R(), hand: 1 })
  }
}

export function barrelInside(k) {
  for (let i = 0; i < 6; i++) {
    const r = BR - 6 - i * 18
    k.wax(arc(AT[0] - i * 3, AT[1] - i * 2, r, -3.3, 1.4, 30, r * 0.98), { color: [C.teal, C.lagoon, C.lagoon, C.mist, C.mist, C.ivory][i], w: 22, p: 1, hand: 0.8 })
  }
}

function vortex(E, r0, turns, start, core, n = 60) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const r = r0 * (1 - t * (1 - core))
    const c = Math.pow(t, 0.8)
    const cx = lerp(AT[0], E[0], c)
    const cy = lerp(AT[1], E[1], c)
    const a = start - t * turns * TAU
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.96])
  }
  return pts
}

export function waveVeil(S) {
  const { ink: k, rig } = S.puppet('barrel', { rho: 1, veil: true, undraw: [0.16, 0.6] })
  rig.bone('turn', { at: AT })
  k.bind(rig.rigid('turn'), () => veilStrokes(k))
  return rig
}

function veilStrokes(k) {
  const R = rng('wings-veil')
  const [cx, cy] = AT
  const E = [cx - 30, cy - 22]
  const o = { boil: 0.28 }
  k.wax(vortex(E, BR + 3, 1.15, 0.9, 0.55, 50), { color: C.teal, w: 34, p: 1.15, hand: 1, ...o })
  k.wax(vortex(E, BR - 4, 1.1, 3.9, 0.6, 50), { color: C.teal, w: 30, p: 1.1, hand: 1, ...o })
  k.wax(arc(cx, cy, BR - 8, 0.5, 2.4, 16), { color: C.navy, w: 14, p: 0.5, hand: 0.8, ...o })
  k.wax(arc(cx, cy, BR - 10, -2.4, -1.2, 10), { color: C.navy, w: 12, p: 0.45, hand: 0.8, ...o })
  k.wax(vortex(E, BR - 20, 1.6, 0.2, 0.3, 50), { color: C.lagoon, w: 26, p: 1.1, hand: 1.1, ...o })
  k.wax(vortex(E, BR - 34, 1.4, 2.6, 0.25, 40), { color: C.lagoon, w: 22, p: 1.0, hand: 1.1, ...o })
  k.wax(vortex(E, BR * 0.62, 1.6, 4.4, 0.2, 40), { color: C.mist, w: 20, p: 1.05, hand: 1.2, ...o })
  for (let i = 0; i < 7; i++) {
    const r0 = BR - 18 - R() * 30
    const st = -0.6 - i * 0.85 + (R() - 0.5) * 0.3
    const pts = vortex(E, r0, 0.32 + R() * 0.2, st, 0.5, 10)
    k.wax(pts, { color: i % 3 === 0 ? C.ivory : i % 3 === 1 ? C.mist : C.lagoon, w: 5, p: 0.85, hand: 0.6, ...o })
  }
  const eye = dense(blob(E[0], E[1], 30, 22, R, { n: 8, wob: 0.16, rot: -0.5 }), true, 5)
  k.wax(spiral(E[0], E[1], 28, 2.2, { inward: true, core: 0.1, start: 1, dir: -1, squash: 0.74 }), { color: C.ivory, w: 18, p: 1.12, hand: 1, ...o })
  k.wax(arc(E[0] + 2, E[1] + 6, 16, 0.2, 2.8, 8, 8), { color: C.peach, w: 7, p: 0.75, hand: 0.8, ...o })
  k.wax(arc(E[0] - 2, E[1] - 6, 12, 3.6, 5.4, 6, 6), { color: C.butter, w: 6, p: 0.7, hand: 0.8, ...o })
  k.pen(vortex(E, BR - 26, 0.28, -1.1, 0.6, 8), { ink: 'white', w: 6, p: 1, ...o })
  k.pen(vortex(E, BR - 52, 0.22, 0.4, 0.6, 6), { ink: 'white', w: 4, p: 0.9, ...o })
  k.pen(vortex(E, BR - 40, 0.18, -3.4, 0.7, 6), { ink: 'white', w: 3, p: 0.85, ...o })
  return k
}

export function waveSpray(S) {
  S.live('spray', { rho: 1 }, (k, t) => {
    for (let i = 0; i < 30; i++) {
      const Rr = rng('crestspray', i)
      const per = 1.3 + Rr() * 0.9
      const age = ((t + Rr() * per) % per) / per
      const sx = lerp(-30, 250, Math.pow(Rr(), 0.8))
      const sy = crestY(sx) + 4
      const vx = 30 + 70 * Rr()
      const vy = -26 - 30 * Rr() * (1 - (sx - 120) / 300)
      const x = sx + vx * age * per
      const y = sy + vy * age * per + 24 * age * age
      const fade = smooth(0, 0.12, age) * (1 - smooth(0.55, 1, age))
      if (fade < 0.06) continue
      if (i % 3 === 0) k.dot(x, y, 1.4 + 1.2 * Rr(), { ink: 'white', seed: i, boil: 0.2 })
      else k.wax([[x, y], [x - vx * 0.08, y - vy * 0.08]], { color: i % 2 ? C.ivory : C.mist, w: 2.6 + 2 * Rr(), p: 1.05 * fade, hand: 0, seed: 100 + i, boil: 0.2 })
    }
    for (let i = 0; i < 4; i++) {
      const Rr = rng('wisp', i)
      const ph = ((t * 0.35 + i / 4) % 1)
      const sx = lerp(10, 200, Rr())
      const sy = crestY(sx) - 4
      const len = 30 + 40 * ph
      const fade = Math.sin(Math.PI * ph) * 0.45
      k.wax([[sx + ph * 50, sy - ph * 24], [sx + ph * 50 + len * 0.5, sy - ph * 30 - 4], [sx + ph * 50 + len, sy - ph * 28]], { color: C.ivory, w: 6, p: fade, hand: 0.8, seed: 200 + i, boil: 0.3 })
    }
    for (let i = 0; i < 9; i++) {
      const Rr = rng('lipdrop', i)
      const per = 0.9 + Rr() * 0.6
      const age = ((t + Rr() * per) % per) / per
      const x = -58 + Rr() * 16 - 14 * age
      const y = -40 + Rr() * 50 + 150 * age * age
      if (y > 180) continue
      k.dot(x, y, 1.4 + Rr() * 1.4, { ink: i % 2 ? 'white' : 'light', seed: 300 + i, boil: 0.2 })
    }
    for (let i = 0; i < 12; i++) {
      const Rr = rng('fizz', i)
      const per = 0.8 + Rr() * 0.8
      const age = ((t + Rr() * per) % per) / per
      const a = -Math.PI / 2 + (Rr() - 0.5) * 2
      const v = 30 + 40 * Rr()
      const x = -70 + (Rr() - 0.5) * 60 + Math.cos(a) * v * age
      const y = 196 + Math.sin(a) * v * age + 70 * age * age
      if (age > 0.85) continue
      if (i % 2) k.dot(x, y, 1.6 + Rr(), { ink: 'white', seed: 400 + i, boil: 0.2 })
      else k.wax([[x, y], [x - Math.cos(a) * 4, y - Math.sin(a) * 4]], { color: C.ivory, w: 3.4, p: 1, hand: 0, seed: 420 + i, boil: 0.2 })
    }
  })
}

export function waveRim(S) {
  const k = S.layer('rim', { rho: 1 })
  const [cx, cy] = AT
  const ring = (r, a0, a1, o) => arc(cx, cy, r, a0, a1, Math.max(6, Math.round((a1 - a0) * 9)), r * 0.97)
  k.wax(ring(BR + 3, -2.6, 0.2), { color: C.teal, w: 10, p: 1.05, hand: 0.6 })
  k.wax(ring(BR + 3, 2.3, 3.75), { color: C.lagoon, w: 10, p: 1.05, hand: 0.6 })
  k.wax(ring(BR + 3, 0.1, 2.4), { color: C.teal, w: 9, p: 0.9, hand: 0.6 })
  k.wax(ring(BR + 8, 2.5, 3.9), { color: C.mist, w: 5, p: 0.9, hand: 0.6 })
  k.pen(ring(BR + 2, -2.9, -0.6), { ink: 'blue', w: 2.6, p: 0.55 })
  k.pen(ring(BR + 3, 0.5, 1.9), { ink: 'blue', w: 2.4, p: 0.45 })
  k.pen(ring(BR + 2, 2.6, 3.5), { ink: 'light', w: 2.4, p: 0.5 })
  const R = rng('wings-rimfine')
  for (let i = 0; i < 9; i++) {
    const r = BR + 12 + R() * 26
    const a0 = -3.4 + R() * 3.0
    k.pen(ring(r, a0, a0 + 0.25 + R() * 0.35), { ink: 'light', w: 2, p: 0.4 + 0.2 * R(), hand: 0.5 })
  }
  for (let i = 0; i < 26; i++) {
    const a = -3.6 + R() * 2.9
    const r = BR + 10 + Math.pow(R(), 1.5) * 34
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r * 0.97
    const rr = 1.4 + R() * 1.8
    if (R() < 0.6) k.ellipse(x, y, rr, rr, { ink: 'light', w: 2, p: 0.5, n: 8 })
    else k.dot(x, y, rr * 0.8, { ink: 'white' })
  }
  for (let i = 0; i < 10; i++) {
    const a = -2.9 + i * 0.26 + (R() - 0.5) * 0.1
    const r = BR + 8
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r * 0.97
    k.wax([[x, y], [x + Math.cos(a - 1.4) * 8, y + Math.sin(a - 1.4) * 8]], { color: C.ivory, w: 3, p: 0.9, hand: 0.3 })
  }
  return k
}
