import { C } from '../kit/palette.js'
import { rng, TAU, lerp, smooth } from '../engine/rng.js'
import { ellipse, dense, arc } from '../engine/geom.js'
import { stormSky, breakVeil, breakRim, lightning, GLOOM } from '../kit/monsoon-sky.js'
import { farLand, rays, river, nearBank, front, groundAt, FROGS, traceStreams, streamSlice } from '../kit/monsoon-land.js'
import { plateo, herd } from '../kit/monsoon-plateo.js'
import { dragonfly } from '../kit/bugs.js'
import { sneeze } from '../kit/hatchling.js'

const AT = [0, -112]
const BR = 139
const LOOP = 14
const R0 = rng('monsoon-hole')
const hole = ellipse(AT[0], AT[1], BR, BR, 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.9) + 0.006 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})

const turn = (f) => (f < 0 ? -1 : 1) * (0.42 + 0.58 * Math.abs(f))
const E = { io: (k) => k * k * (3 - 2 * k), out: (k) => 1 - Math.pow(1 - k, 3), in: (k) => k * k, lin: (k) => k }
function key(u, ks) {
  if (u <= ks[0][0]) return ks[0][1]
  for (let i = 1; i < ks.length; i++) {
    if (u < ks[i][0]) {
      const a = ks[i - 1]
      const b = ks[i]
      return a[1] + (b[1] - a[1]) * (b[2] ?? E.io)((u - a[0]) / (b[0] - a[0]))
    }
  }
  return ks[ks.length - 1][1]
}

const PS = 1.5
const YS = 1.6
const P_WL = 221
const Y_WL = 258
const P_DEPTH = 44
const Y_DEPTH = 24

const YX = [[0, -150], [0.6, -104, E.in], [2.8, 160, E.lin], [3.1, 168, E.out], [3.4, 150], [5.6, -88, E.io], [6.0, -94, E.out], [8.2, -158, E.io], [11.2, -160], [14, -150]]
const YLAND = [[0, 1], [0.1, 1], [0.7, 0], [6.0, 0], [7.8, 0.92], [8.2, 1], [14, 1]]
const YFACE = [[0, 1], [3.9, 1], [4.1, -1, E.lin], [10.6, -1], [11.0, 1], [14, 1]]
const YLEAN = [[0, 0.2], [0.6, 0.28], [1.1, 0], [2.8, 0], [3.1, -0.62, E.out], [3.6, -0.4], [4.1, 0.3], [4.7, -0.28], [5.2, 0.22], [5.8, -0.1], [6.2, -0.36], [7.8, -0.32], [8.3, 0.02], [14, 0]]
const YSINK = [[0, 0], [2.8, 0], [3.1, 8, E.out], [3.6, 3], [4.2, 7], [4.9, 4], [5.5, 6], [6.1, 0], [14, 0]]
const YNECK = [[0, 0.15], [1.0, -0.1], [2.8, -0.05], [3.1, -0.7, E.out], [3.9, -0.5], [5.6, -0.45], [6.2, 0.05], [8.0, 0.15], [8.5, -0.05], [11.2, -0.05], [12.5, -0.15], [13.6, 0], [14, 0.15]]
const YJAW = [[0, 0], [2.85, 0], [3.1, 1.2, E.out], [3.7, 0.5], [4.3, 1.0], [5.1, 0.3], [5.9, 0.8], [6.5, 0], [14, 0]]
const YARMS = [[0, 0], [2.85, 0], [3.1, -1.4, E.out], [5.7, -1.1], [6.2, -0.6], [8.1, -0.5], [8.5, 0], [14, 0]]

const PX = [[0, 36], [2.8, 46], [4.4, 50], [5.0, 50], [6.0, 50], [8.2, 10], [10.4, 0], [11.1, 4], [14, 36]]
const PFACE = [[0, 1], [4.4, 1], [5.0, -1, E.io], [10.5, -1], [11.1, 1], [14, 1]]
const PNECK = [[0, 0.1], [2.8, 0.05], [3.3, -0.3, E.out], [4.3, -0.1], [5.0, 0.3], [5.8, 0.55], [6.2, 0.7], [8.1, 0.62], [8.6, 0.05, E.out], [9.2, 0.36], [10.3, 0.36], [10.9, 0.05], [14, 0.1]]
const PUSH = [[0, 0], [5.7, 0], [6.2, 1], [8.2, 1], [8.6, 0], [14, 0]]
const NUZZLE = [[0, 0], [8.8, 0], [9.4, 1], [10.3, 1], [10.7, 0], [14, 0]]

const HERD = [
  { s: 1.1, x: 362, y: 243, depth: 44, colors: { back: C.moss } },
  { s: 0.6, x: 468, y: 100, depth: 0, flip: true, colors: { back: C.deep, base: '#A7B98C' } }
]
const OBST = [
  [362 - 31 * 1.1, 243 - 44 * 1.1 + 4, 112, 16, 1],
  [-8, 225, 150, 15, 0.8],
  [-124, 262, 70, 22, 1]
]
const STREAMS = traceStreams(OBST)

function flowStreaks(k, t) {
  const n = STREAMS.length
  for (let i = 0; i < 44; i++) {
    const R = rng('monsoon-flow', i)
    const st = STREAMS[Math.floor(R() * n)]
    const u = st.u
    const v = 60 + 150 * u + 40 * R()
    const len = (50 + 130 * R()) * (0.6 + 0.8 * u)
    const pos = st.len - ((((R() * st.len + v * t) % st.len) + st.len) % st.len)
    const seg = streamSlice(st, pos, pos + len)
    if (seg.length < 2) continue
    const c = R()
    const color = u < 0.2 ? (c < 0.5 ? C.mist : C.sand) : c < 0.4 ? C.ivory : c < 0.6 ? C.sand : c < 0.85 ? C.umber : C.mist
    k.wax(seg, { color, w: (2.4 + 3.2 * u) * (0.8 + 0.4 * R()), p: (u < 0.2 ? 0.4 : 0.6) + 0.25 * R(), hand: 0.5, seed: i, boil: 0.3 })
  }
  for (let i = 0; i < 14; i++) {
    const R = rng('monsoon-cap', i)
    const st = STREAMS[Math.floor(R() * n * 0.8 + n * 0.2)]
    const u = st.u
    const v = 70 + 150 * u
    const pos = st.len - ((((R() * st.len + v * t) % st.len) + st.len) % st.len)
    const seg = streamSlice(st, pos, pos + 4)
    if (!seg.length) continue
    const [x, y] = seg[0]
    const w = (10 + 14 * R()) * (0.6 + 0.8 * u)
    const ph = Math.sin(t * 2.3 + i * 1.7)
    k.wax(arc(x, y + w * 0.36, w, -2.6, -0.5, 6, w * (0.3 + 0.06 * ph)), { color: C.ivory, w: 2.6 + 2.6 * u, p: 0.85, hand: 0.6, seed: 100 + i, boil: 0.4 })
  }
  for (let j = 0; j < 2; j++) {
    const st = STREAMS[j ? 9 : n - 6]
    const period = 9
    const u = ((((t + j * 4.6) % period) + period) % period) / period
    const pos = u * st.len
    const a = streamSlice(st, pos - 6, pos + 6)
    if (a.length < 2) continue
    const p0 = a[0]
    const p1 = a[a.length - 1]
    const s = j ? 0.75 : 1.15
    const x = (p0[0] + p1[0]) / 2
    const y = (p0[1] + p1[1]) / 2
    k.at({ x, y: y + Math.sin(t * 2.6 + j * 2) * 2.5, s, rot: Math.atan2(p0[1] - p1[1], p0[0] - p1[0]) + Math.sin(t * 2.2 + j) * 0.06 }, () => {
      const log = [[-62, -3], [-30, -7], [10, -7], [52, -5], [60, 0], [50, 5], [10, 6], [-30, 6], [-62, 3]]
      k.scribble(dense(log, true, 5), { color: C.bark, w: 7, p: 1.05, angle: 2, register: 0, seed: 200 + j, boil: 0.2 })
      k.wax([[-58, -2], [0, -4], [50, -2]], { color: C.umber, w: 3, p: 0.8, seed: 210 + j, boil: 0.2 })
      k.pen([[-62, -3], [-30, -7], [10, -7], [52, -5], [60, 0]], { ink: 'sepia', w: 2.2, p: 0.6, seed: 220 + j })
      k.pen([[30, -6], [40, -18], [48, -24]], { ink: 'sepia', w: 2.2, p: 0.6, seed: 230 + j })
      k.wax([[40, -18], [52, -22], [46, -28]], { color: C.deep, w: 4, p: 0.8, seed: 240 + j })
      k.ellipse(60, 0, 3, 5, { ink: 'sepia', w: 2, p: 0.6, seed: 250 + j })
      k.wax(arc(66, 4, 12, -2.6, -0.4, 6, 6), { color: C.ivory, w: 3.4, p: 0.95, seed: 260 + j })
      k.wax([[-66, 6], [-90, 3], [-122, 6]], { color: C.ivory, w: 2.6, p: 0.7, seed: 270 + j })
      k.wax([[-66, -2], [-92, -6], [-118, -3]], { color: C.mist, w: 2.4, p: 0.6, seed: 280 + j })
    })
  }
}

function wake(k, cx, wl, half, seed, t, size = 1) {
  const R = rng('monsoon-wake', seed)
  const up = cx + half * 1.02
  const dn = cx - half * 1.02
  const ph = Math.sin(t * 5 + seed)
  k.wax(arc(up + 4 * size, wl + 2, 9 * size, -2.9, -0.3, 6, (5 + ph) * size), { color: C.ivory, w: 4.5 * size, p: 0.95, hand: 0.5, seed: seed * 10, boil: 0.5 })
  k.wax(arc(up + 12 * size, wl + 4, 7 * size, -2.6, -0.4, 5, 4 * size), { color: C.mist, w: 3.4 * size, p: 0.8, hand: 0.5, seed: seed * 10 + 1, boil: 0.5 })
  k.pen([[up + 2 * size, wl - 4 * size], [up + 6 * size, wl - 9 * size - ph * 2]], { ink: 'white', w: 2.4, p: 0.9, seed: seed * 10 + 2 })
  for (let i = 0; i < 3; i++) {
    const len = (50 + 40 * R()) * size * (1 + 0.15 * Math.sin(t * 3 + i))
    const dy = (i - 0.7) * 5 * size
    k.wax([[dn + 4, wl + 1 + dy * 0.3], [dn - len * 0.5, wl + 2 + dy * 0.8], [dn - len, wl + 3 + dy]], { color: i === 1 ? C.mist : C.ivory, w: 2.8 * size, p: 0.8, hand: 0.6, seed: seed * 10 + 3 + i, boil: 0.5 })
  }
}

function splash(k, x, y, amt, seed) {
  if (amt <= 0.02) return
  const R = rng('monsoon-splash', seed)
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (R() - 0.5) * 2.4
    const r = (18 + 30 * R()) * amt
    k.pen([[x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3], [x + Math.cos(a) * r, y + Math.sin(a) * r]], { ink: 'white', w: 2.6, p: 0.95, hand: 0.2, seed: seed * 20 + i })
    k.dot(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), 2.2, { tool: 'wax', color: C.ivory, p: 1, seed: seed * 20 + 10 + i })
  }
  k.wax(arc(x, y + 4, 30 * amt + 10, -3.0, -0.14, 9, 9 * amt + 3), { color: C.ivory, w: 5, p: 0.95, hand: 0.6, seed: seed * 20 + 19, boil: 0.4 })
}

function rain(k, t) {
  const frame = Math.floor(t * 12)
  for (let i = 0; i < 112; i++) {
    const R = rng('monsoon-rain', i)
    const F = rng('monsoon-drop', i, frame)
    const x = -660 + R() * 1320 + (F() - 0.5) * 60
    const y = -560 + F() * 1180
    const len = 34 + 40 * R()
    k.wax([[x + len * 0.32, y - len], [x, y]], { color: R() < 0.55 ? C.mist : C.ivory, w: 1.9 + 1.2 * R(), p: 0.45 + 0.35 * R(), hand: 0, seed: i, boil: 0 })
  }
  for (let i = 0; i < 22; i++) {
    const F = rng('monsoon-ring', i, frame)
    const u = F()
    const x = -620 + F() * 1240
    const y = lerp(118, 320, u)
    const w = 3 + 5 * u
    k.wax([[x - w, y], [x, y - w * 0.4], [x + w, y]], { color: C.ivory, w: 2.2, p: 0.7, hand: 0, seed: 1000 + i })
  }
}

function pterosaur(k, t) {
  const gust = Math.sin(t * 0.7) * 0.5 + Math.sin(t * 1.9) * 0.3
  const x = -262 - 34 * (0.5 + 0.5 * Math.sin(t * 0.7)) + 6 * Math.sin(t * 4.1)
  const y = -196 + 10 * Math.sin(t * 1.3) + 5 * gust
  const flap = Math.sin(t * 9.5)
  const flap2 = Math.sin(t * 9.5 - 0.6)
  k.at({ x, y, s: 1.7, rot: -0.18 + 0.2 * gust }, () => {
    const tip = [-36, -12 - 22 * flap]
    const elbow = [-14, -10 - 10 * flap]
    const far = [-30, -16 - 14 * flap2]
    k.scribble([[2, -3], far, [-16, 0]], { color: GLOOM, w: 5, p: 0.9, angle: 10, register: 0, seed: 5 })
    k.pen([[2, -3], [-12, -12 - 8 * flap2], far, [-16, 0]], { ink: 'light', w: 2, p: 0.6, seed: 6 })
    k.scribble([[4, -3], elbow, tip, [-18, 2]], { color: C.clay, w: 5, p: 0.95, angle: 20, register: 0, seed: 7 })
    k.wax([[4, -3], elbow, tip], { color: C.umber, w: 3.2, p: 0.95, seed: 8 })
    k.pen([[4, -3], elbow, tip, [-18, 2]], { ink: 'blue', w: 2.2, p: 0.7, seed: 9 })
    k.wax([[-20, 1], [-4, -1], [10, -3]], { color: C.umber, w: 6, p: 1, seed: 10 })
    k.wax([[10, -3], [16, -5], [28, -3]], { color: C.sand, w: 4, p: 1, seed: 11 })
    k.wax([[12, -6], [4, -12]], { color: C.clay, w: 3.4, p: 1, seed: 12 })
    k.pen([[10, -6], [28, -3], [16, -1], [10, -1]], { ink: 'blue', w: 2, p: 0.7, seed: 13 })
    k.dot(15, -5, 1, { ink: 'night', seed: 14 })
    k.pen([[-18, 1], [-26, 6], [-30, 4]], { ink: 'blue', w: 2, p: 0.6, seed: 15 })
  })
  for (let i = 0; i < 3; i++) {
    const u = (t * 1.6 + i / 3) % 1
    const sx = x + 30 - u * 120
    const sy = y - 8 + i * 8
    k.wax([[sx, sy], [sx - 30, sy + 3]], { color: C.mist, w: 2.4, p: 0.6 * (1 - u), seed: 20 + i })
  }
}

export default {
  id: 'monsoon',
  ma: 215,
  ratio: 5,
  center: [0, 18],
  alt: 'A storm afternoon, 215 million years ago. A herd of long-necked Plateosaurus wades across a swollen brown river in sheets of rain. A youngster is swept off its feet, and a parent turns back to nudge it up the bank. High above, the clouds break and light pours through.',
  portal: { at: AT, hole },
  build(S) {
    stormSky(S.layer('sky', { rho: 1 }), AT, BR)
    S.portal()
    breakVeil(S, AT, BR)
    breakRim(S, AT, BR)
    S.live('storm', { rho: 1.02 }, (k, t) => {
      lightning(k, t, { period: 7, offset: 1.2, spots: [[-410, -70, 118, -0.1], [440, -62, 110, 0.12]] })
      pterosaur(k, t)
    })
    const far = S.layer('far', { rho: 1.03 })
    farLand(far, AT)
    rays(far, AT, BR, 112)
    river(S.layer('river', { rho: 1.06 }), AT, BR, STREAMS, OBST)
    S.live('flow', { rho: 1.06 }, (k, t) => flowStreaks(k, t))
    const H = herd(S, 'herd', HERD, { rho: 1.07 })
    nearBank(S.layer('bank', { rho: 1.1 }), AT)
    const P = plateo(S, 'parent', { rho: 1.1, kind: 'adult', s: PS, legs: false, colors: { back: '#6F8743', stripe: C.pine } })
    const Y = plateo(S, 'young', { rho: 1.1, kind: 'young', s: YS, colors: { base: '#CDD6A6', back: C.moss, stripe: C.leaf, belly: C.peach, light: C.ivory } })
    const st = { y: { x: 0, wl: 0, half: 0, wet: 0, face: 1, cx: 0, cy: 0 }, p: { x: 0, wl: 0, half: 0, face: 1, hx: 0, hy: 0 }, splash: 0, shake: 0, sneeze: 0, sneezeAt: [0, 0], callAt: -100, call: 100, mouth: [0, 0], pface: 1 }
    S.live('rain', { rho: 1.12 }, (k, t) => {
      HERD.forEach((A, i) => A.depth && wake(k, A.x - 31 * A.s, A.y - A.depth * A.s, 97 * A.s, 1 + i, t, A.s * 0.8))
      wake(k, st.p.x, st.p.wl, st.p.half, 7, t, 1.1)
      if (st.y.wet > 0.3) wake(k, st.y.x, st.y.wl, st.y.half, 8, t, 0.75 * st.y.wet)
      splash(k, st.y.x + 20, st.y.wl - 6, st.splash, 3)
      if (st.shake > 0.05) {
        for (let i = 0; i < 12; i++) {
          const R = rng('monsoon-shake', i, Math.floor(t * 12))
          const a = R() * TAU
          const r = 30 + 40 * R()
          k.pen([[st.y.cx + Math.cos(a) * r * 0.6, st.y.cy + Math.sin(a) * r * 0.5], [st.y.cx + Math.cos(a) * r, st.y.cy + Math.sin(a) * r * 0.8]], { ink: 'white', w: 2.4, p: 0.9 * st.shake, hand: 0, seed: 300 + i })
        }
      }
      if (st.sneeze > 0.05) {
        const [sx, sy] = st.sneezeAt
        for (let i = 0; i < 9; i++) {
          const R = rng('monsoon-sneeze', i)
          const a = (R() - 0.5) * 0.9
          const r = (14 + 30 * R()) * (1.2 - st.sneeze)
          k.dot(sx + st.y.face * Math.cos(a) * r, sy + Math.sin(a) * r - 4, 1.8 + R(), { tool: 'wax', color: C.ivory, p: st.sneeze, seed: 400 + i })
        }
      }
      FROGS.forEach(([fx, fy, fs, ff], i) => {
        const pulse = Math.max(0, Math.sin(t * (2.2 + i * 0.7) + i * 2))
        if (pulse > 0.2) k.wax(ellipse(fx + (ff ? -1 : 1) * 7 * fs, fy - 2 * fs, 3.2 * fs * pulse, 2.6 * fs * pulse, 8), { color: C.butter, w: 3, p: 0.8, seed: 500 + i, closed: true })
      })
      if (st.call > 0.15 && st.call < 1.6) {
        const [mx, my] = st.mouth
        const dir = st.pface < 0 ? -1 : 1
        for (let i = 0; i < 3; i++) {
          const g = (st.call - 0.15) * 1.4 - i * 0.28
          if (g <= 0 || g > 1) continue
          const r = 12 + 34 * g + i * 4
          k.pen(arc(mx + dir * 6, my - 4, r, dir > 0 ? -0.7 : Math.PI - 0.7, dir > 0 ? 0.5 : Math.PI + 0.5, 6), { ink: 'white', w: 2.6, p: 0.9 * (1 - g), hand: 0.6, seed: 600 + i })
        }
      }
      rain(k, t)
    })
    front(S.layer('front', { rho: 1.35 }))
    const fly = dragonfly(S, 'dragonfly', { rho: 1.1, s: 0.95 })
    S.tick((t, env) => {
      const u = ((t % LOOP) + LOOP) % LOOP
      const awe = smooth(0.02, 0.3, env.f ?? 0)
      HERD.forEach((A, i) => H.pose(i, t, { x: A.x, y: A.y, flip: A.flip, neck: -0.05 + 0.08 * Math.sin(t * 0.4 + i) - 0.45 * awe, effort: 1 - 0.6 * awe, pace: 0.45 + i * 0.07, tilt: (i === 1 ? 0.1 * Math.max(0, Math.sin(t * 0.3)) : 0) - 0.35 * awe }))
      const yface = key(u, YFACE)
      const land = key(u, YLAND)
      const yx = key(u, YX)
      const depth = Y_DEPTH + key(u, YSINK)
      const feetWater = Y_WL + depth * YS + Math.sin(t * 4.2) * 2 * (1 - land)
      const yfeet = lerp(feetWater, groundAt(yx), land)
      const shake = smooth(8.4, 8.6, u) * (1 - smooth(9.0, 9.2, u))
      const su = (u - 9.4) / 0.9
      const snz = sneeze(su)
      const climb = smooth(6.0, 6.3, u) * (1 - smooth(7.9, 8.3, u))
      const swim = (1 - land) * (u < 2.9 ? 1 : 0.4)
      Y.pose(t, {
        x: yx,
        y: yfeet,
        sx: turn(yface),
        depth: depth * (1 - land),
        fold: 1 - smooth(0.05, 0.9, land),
        lean: key(u, YLEAN) + 0.12 * shake * Math.sin(t * 40) + (snz ? snz.nod * 0.3 : 0),
        neck: key(u, YNECK) + 0.3 * shake * Math.sin(t * 34 + 1) + (snz ? snz.nod : 0),
        jaw: key(u, YJAW) + (snz ? snz.jaw : 0),
        arms: key(u, YARMS),
        paddle: swim * 0.4 + climb * 0.5,
        blink: snz ? snz.blink : 0,
        squash: snz ? snz.squash : 1,
        walk: climb > 0 ? t * 1.6 : u < 0.8 ? t * 1.2 : 0,
        sway: 0.04 * swim,
        look: u > 8.5 && u < 10.8 ? [st.p.hx, st.p.hy] : u > 11.2 ? [600, 160] : null
      })
      const half = (Y.K.water.x1 - Y.K.water.x0) * YS * 0.5
      const mid = (Y.K.water.x1 + Y.K.water.x0) * YS * 0.5
      st.y = { x: yx + mid * yface, wl: yfeet - depth * YS, half, wet: 1 - land, face: yface, cx: yx, cy: yfeet - 35 * YS }
      st.splash = smooth(2.8, 3.05, u) * (1 - smooth(3.15, 3.75, u)) + 0.6 * smooth(3.85, 4.05, u) * (1 - smooth(4.15, 4.55, u))
      st.shake = shake
      st.sneeze = su > 0.45 && su < 1 ? 1 - (su - 0.45) / 0.55 : 0
      st.sneezeAt = Y.snout()
      const pface = key(u, PFACE)
      const push = key(u, PUSH)
      const nuzzle = key(u, NUZZLE)
      const surge = push * 0.12 * Math.max(0, Math.sin(t * 6))
      const pk = env.poke
      if (pk && pk.age >= 0 && pk.age < 2.2) {
        const e = P.eyeAt()
        if (Math.abs(pk.x - st.p.x) < st.p.half * 1.1 + 40 && pk.y > e[1] - 60 && pk.y < P_WL + 30) st.callAt = t - pk.age
        else if (Math.hypot(pk.x - e[0], pk.y - e[1]) < 110) st.callAt = t - pk.age
      }
      const callAge = t - (st.callAt ?? -100)
      const call = smooth(0, 0.35, callAge) * (1 - smooth(1.3, 2.0, callAge))
      st.call = callAge
      let px = key(u, PX)
      const pq = (x) => ({
        x,
        y: P_WL + P_DEPTH * PS,
        sx: turn(pface),
        depth: P_DEPTH,
        neck: lerp(key(u, PNECK) + surge, -0.55, call),
        jaw: 0.9 * call * smooth(0, 0.15, callAge),
        tilt: -0.25 * call,
        curl: -0.55 * push - 0.22 * nuzzle - 0.12 * smooth(4.6, 5.4, u) * (1 - smooth(5.8, 6.2, u)) - 0.3 * call,
        level: 0.6,
        lean: 0.04 * push + 0.03 * Math.sin(t * 2.1),
        arms: -0.2 - 0.75 * Math.pow(Math.max(0, Math.sin(t * 1.05)), 3) - 0.5 * push,
        walk: t * 0.5,
        look: u > 3.0 && u < 10.8 ? Y.eyeAt() : env.pointing ? env.pointer : null
      })
      let bend = 0
      if (push > 0.01) {
        const rump = Y.at('body', [-26, -22])
        const q0 = pq(0)
        P.pose(t, q0)
        const a = P.snout()
        P.pose(t, { ...q0, neck: q0.neck + 0.4 })
        const b = P.snout()
        const k = Math.max(-0.5, Math.min(0.6, ((rump[1] - a[1]) / (b[1] - a[1] || 1)) * 0.4))
        bend = k * push
        P.pose(t, { ...q0, neck: q0.neck + bend })
        const sn = P.snout()
        px = lerp(px, rump[0] - sn[0] - 4 * pface, push)
      }
      if (nuzzle > 0.01) {
        P.pose(t, pq(0))
        const sn = P.snout()
        const target = Y.at('back2', [0, -10])
        px = lerp(px, target[0] - sn[0] + 4, nuzzle * 0.8)
      }
      P.pose(t, { ...pq(px), neck: pq(px).neck + bend })
      const ph = P.eyeAt()
      st.mouth = P.snout()
      st.pface = pface
      st.p = { x: px + (P.K.water.x1 + P.K.water.x0) * PS * 0.5 * pface, wl: P_WL, half: (P.K.water.x1 - P.K.water.x0) * PS * 0.5, face: pface, hx: ph[0], hy: ph[1] }
      fly.rig.place({ x: 194, y: 310, rot: -1.5 + 0.03 * Math.sin(t * 1.1) })
      const flick = Math.max(0, Math.sin(t * 0.9) - 0.92) * 8
      fly.rig.set('wingA', { sy: 0.32 + 0.3 * flick, rot: 0.2 })
      fly.rig.set('wingB', { sy: 0.3 + 0.3 * flick, rot: -0.2 })
    })
  }
}
