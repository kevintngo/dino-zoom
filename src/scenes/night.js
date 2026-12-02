import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, spline, arc, inside } from '../engine/geom.js'
import { spiral, heightAt } from '../kit/paint.js'
import { SOOT, CHALK, ASHEN, keyhole, strata, slant, lip, drift, heap, deadTree } from '../kit/night-land.js'
import { ribs, skull, RIBS, ribPath, GROUND } from '../kit/night-bones.js'
import { root, strand, rootPlate, bark } from '../kit/night-roots.js'
import { nightCalf } from '../kit/night-calf.js'
import { sneeze } from '../kit/hatchling.js'
import { shrew } from '../kit/night-shrew.js'
import { coat } from '../kit/beast.js'

const AT = [0, 130]
const RX = 112
const RY = 96
const R0 = rng('night-hole')
const hole = ellipse(AT[0], AT[1], RX, RY, 46).map((p, i) => {
  const k = 1 + 0.014 * Math.sin(i * 2.1) + 0.01 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})
const inner = hole.map((p) => [AT[0] + (p[0] - AT[0]) * 0.925, AT[1] + (p[1] - AT[1]) * 0.925])
const intoHole = (x, y) => inside(inner, x, y)
const edgeR = (a) => 1 / Math.hypot(Math.cos(a) / RX, Math.sin(a) / RY)
const onEdge = (a, d = 0) => {
  const r = edgeR(a) + d
  return [AT[0] + Math.cos(a) * r, AT[1] + Math.sin(a) * r]
}
const SUN = [-250, -205]
const HORIZON = -62
const PLATE = { c: [212, 32], rx: 104, ry: 116, rot: -0.12 }
const TRUNK = [[240, 80], [330, 96], [430, 82], [520, 58]]

const PLAIN = [
  [-980, -46],
  [-600, -42],
  [-200, -38],
  [200, -38],
  [600, -42],
  [980, -46]
]
const BANK = [
  [-980, 112],
  [-700, 96],
  [-480, 74],
  [-320, 52],
  [-200, 40],
  [-60, 30],
  [60, 30],
  [200, 44],
  [340, 60],
  [520, 82],
  [760, 100],
  [980, 112]
]

function sky(S) {
  const k = S.layer('sky', { rho: 0.25 })
  const R = rng('night-sky')
  const lum = (px, py, r) => {
    const ds = Math.hypot((px - SUN[0]) / 1.5, py - SUN[1])
    const h = clamp((py + 900) / 960)
    return 0.17 + 0.24 * h * h + 0.26 * Math.exp(-ds / 200) + (r - 0.5) * 0.1
  }
  const toneOf = (L) => (L < 0.15 ? C.black : L < 0.29 ? SOOT : L < 0.47 ? ASHEN : C.ash)
  slant(k, {
    box: [-980, -980, 980, 80],
    angle: 0.3,
    w: [64, 92],
    len: [700, 1300],
    gap: 0.55,
    pick: (px, py, R2) => ({ color: toneOf(lum(px, py, R2())), p: 1.0 + 0.15 * R2() })
  })
  slant(k, {
    box: [-980, -980, 980, 80],
    angle: 0.42,
    seed: 2,
    w: [24, 44],
    len: [420, 900],
    gap: 1.6,
    pick: (px, py, R2) => {
      const L = lum(px, py, R2()) + 0.04
      if (L < 0.2) return null
      return { color: toneOf(L), p: 0.3 + 0.3 * R2() }
    }
  })
  for (let i = 0; i < 10; i++) {
    const a = R() * TAU
    const r = 52 + R() * 26
    k.wax(arc(SUN[0], SUN[1], r, a, a + 0.9 + R() * 0.8, 6), { color: R() < 0.6 ? C.ash : ASHEN, w: 16 + R() * 10, p: 0.5 + 0.25 * R(), hand: 1.2 })
  }
  k.wax(spiral(SUN[0], SUN[1], 41, 2.8, { inward: true, core: 0.06, start: 0.4 }), { color: C.stone, w: 18, p: 1.0, hand: 1.4 })
  k.wax(spiral(SUN[0] - 4, SUN[1] - 4, 27, 2.2, { inward: true, core: 0.05, start: 2.4 }), { color: CHALK, w: 13, p: 0.75, hand: 1.4 })
  for (const [dy, w, p] of [[-16, 18, 0.38], [22, 22, 0.42]]) {
    const y = SUN[1] + dy
    k.wax([[SUN[0] - 110, y - 34], [SUN[0], y], [SUN[0] + 120, y + 38]], { color: ASHEN, w, p, hand: 1.3 })
  }
}

function far(S) {
  const k = S.layer('far', { rho: 0.55 })
  const R = rng('night-far')
  const hills = [[-980, HORIZON + 6], [-700, HORIZON - 12], [-520, HORIZON - 4], [-300, HORIZON - 16], [-120, HORIZON - 6], [80, HORIZON - 12], [300, HORIZON - 2], [520, HORIZON - 18], [760, HORIZON - 6], [980, HORIZON]]
  strata(k, { top: hills, floor: HORIZON + 40, amp: 2, wave: 180, passes: [{ w: [16, 22], p: [1, 1.12], len: [240, 420], gap: 0.5, tilt: 0.03, bow: 0.03, pick: (lit, R) => ({ color: R() < 0.6 ? SOOT : C.black }) }] })
  const plainTop = [[-980, HORIZON + 8], [-480, HORIZON + 4], [0, HORIZON + 6], [480, HORIZON + 2], [980, HORIZON + 8]]
  strata(k, { top: plainTop, floor: 220, amp: 3, wave: 200, seed: 2, passes: [{ w: [12, 26], p: [1, 1.12], len: [300, 600], gap: 0.5, tilt: 0.03, bow: 0.04, pick: (lit, R) => ({ color: R() < 0.55 ? ASHEN : R() < 0.6 ? C.ash : SOOT }) }] })
  lip(k, plainTop, { color: C.stone, w: 4, p: 0.8, dy: 2, density: 0.6 })
  for (let i = 0; i < 22; i++) {
    const x = -900 + i * 82 + (R() - 0.5) * 40
    if (Math.abs(x - 40) < 90) continue
    deadTree(k, x, HORIZON + 6 + R() * 4, 18 + R() * 30, { snap: R() < 0.5 })
  }
  deadTree(k, -372, -54, 16, { snap: true, branches: 1 })
}

function plain(S) {
  const k = S.layer('plain', { rho: 1 })
  strata(k, {
    top: PLAIN,
    floor: 320,
    amp: 6,
    wave: 640,
    passes: [
      { w: [14, 38], p: [1, 1.14], len: [400, 900], gap: 0.5, pick: (lit, R) => {
        const L = lit * 0.4 + (R() - 0.5) * 0.4
        return { color: L > 0.2 ? C.ash : L < -0.24 ? SOOT : ASHEN }
      } },
      { w: [4, 8], p: [0.7, 0.9], len: [160, 380], gap: 4.5, bow: 0.12, pick: (lit, R) => (lit > 0.35 ? { color: R() < 0.85 ? C.stone : CHALK, pk: 0.8 } : null) },
      { w: [5, 10], p: [0.85, 1.05], len: [140, 340], gap: 3.6, pick: (lit) => (lit < -0.3 ? { color: SOOT } : null) }
    ]
  })
  lip(k, PLAIN, { color: C.stone, w: 5, p: 0.9, density: 0.6 })
  for (const [x0, x1, h, t] of [[-280, -146, 12, 1], [-148, -100, 8, -1], [-40, 8, 9, 1], [62, 120, 10, -1]]) drift(k, x0, x1, GROUND((x0 + x1) / 2) + 4, h, { toward: t, w: 7, n: 4 })
  ribs(k)
  k.at({ x: 124, y: -20, s: 0.9 }, () => skull(k))
  drift(k, 300, 336, -12, 9, { toward: 1, w: 6, n: 4 })
  drift(k, 430, 470, -10, 8, { toward: -1, w: 6, n: 4 })
  for (const [x, y, rx, ry, sd] of [[-440, -14, 44, 22, 1], [-590, 2, 36, 17, 2], [-300, -32, 26, 11, 4], [600, -14, 40, 18, 5], [-760, 12, 50, 22, 6]]) {
    heap(k, x, y, rx, ry, 1, { seed: sd })
    drift(k, x - rx * 2.2, x - rx * 0.7, y + 3, ry * 0.45, { toward: 1, w: 6, n: 3 })
  }
  return k
}

function bank(S) {
  const k = S.layer('bank', { rho: 1 })
  const R = rng('night-bank')
  strata(k, {
    top: BANK,
    floor: 780,
    amp: 12,
    wave: 620,
    seed: 3,
    passes: [
      { w: [22, 50], p: [1, 1.14], len: [480, 1000], gap: 0.5, bow: 0.1, tilt: 0.09, pick: (lit, R, xm, ym, v) => {
        const L = lit * 0.32 + (R() - 0.5) * 0.3 - v * 0.15
        return { color: L > 0.24 ? C.ash : L > -0.14 ? ASHEN : SOOT }
      } },
      { w: [5, 10], p: [0.7, 0.9], len: [180, 440], gap: 4.4, bow: 0.12, pick: (lit, R) => (lit > 0.35 ? { color: C.stone, pk: 0.8 } : null) },
      { w: [6, 12], p: [0.8, 1], len: [160, 420], gap: 4.2, bow: 0.1, pick: (lit) => (lit < -0.35 ? { color: SOOT } : null) }
    ]
  })
  const crest = spline(BANK, false, 12)
  k.wax(crest.map((p) => [p[0], p[1] + 5]), { color: C.ash, w: 10, p: 0.7, hand: 1.2 })
  const n = 44
  const outer = []
  const mouth = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const low = Math.sin(a)
    const d = (30 + 12 * Math.sin(a * 3 + 1) + 10 * Math.sin(a * 7 + 2) + 14 * (R() - 0.5)) * (low < 0 ? 0.6 : 1) + (low > 0 ? 26 * low * low : 0) + (Math.cos(a) < 0 ? 30 * Math.max(0, low + 0.2) : 0)
    outer.push(onEdge(a, d))
    const m = 6 + 10 * (0.5 + 0.5 * Math.sin(a * 4 + 0.7)) + 8 * (0.5 + 0.5 * Math.sin(a * 9 + 2.1)) + 6 * R() + (low > 0.3 ? -3 : 4)
    mouth.push(onEdge(a, m))
  }
  const earth = keyhole(dense(outer, true, 8), hole)
  k.scribble(earth, { color: ASHEN, w: 18, p: 1.12, angle: 20, register: 0.5, rows: 24 })
  k.scribble(earth, { color: C.ash, w: 14, p: 0.5, angle: -30, register: 0.7, coverage: 0.6, rows: 10 })
  for (let i = 0; i < 30; i++) {
    const a = R() * TAU
    const c = onEdge(a, 14 + R() * 34)
    const r = 6 + R() * 11
    const b = [[c[0] - r, c[1] + r * 0.2], [c[0] - r * 0.4, c[1] - r * 0.6], [c[0] + r * 0.5, c[1] - r * 0.5], [c[0] + r, c[1] + r * 0.1], [c[0], c[1] + r * 0.5]]
    const warm = Math.sin(a) > 0.4 && Math.abs(Math.cos(a)) < 0.6
    k.scribble(b, { color: warm ? C.bark : R() < 0.6 ? SOOT : ASHEN, w: Math.max(4, r * 0.6), p: 1, angle: R() * 180, register: 0.3 })
    k.wax([b[1], b[2]], { color: warm ? C.umber : R() < 0.5 ? C.ash : C.stone, w: 2.8, p: 0.95, hand: 0.3 })
  }
  const black = keyhole(dense(mouth, true, 6), hole)
  k.scribble(black, { color: C.black, w: 12, p: 1.15, angle: 70, register: 0.15, inset: 0.3, rows: 30 })
  k.scribble(black, { color: C.black, w: 10, p: 1.05, angle: -20, register: 0.3, rows: 20 })
  for (let i = 0; i < 6; i++) {
    const x = AT[0] - 40 + R() * 90
    const y = AT[1] + RY + 4 + R() * 10
    k.wax([[x - 8, y], [x + 8, y + (R() - 0.5) * 2]], { color: R() < 0.5 ? C.clay : C.peach, w: 3, p: 0.6, hand: 0.6 })
  }
  const pit = dense([[100, 150], [180, 168], [300, 176], [360, 160], [330, 196], [200, 204], [110, 196]], true, 8)
  k.scribble(pit, { color: C.black, w: 16, p: 1.1, angle: 4, register: 0.4, rows: 12 })
}

function glowVeil(S) {
  const k = S.layer('glow', { rho: 1, veil: true, undraw: [0.16, 0.6] })
  const R = rng('night-glow')
  const [x, y] = AT
  const q = RY / RX
  k.scribble(hole, { color: C.black, w: 22, p: 1.15, gap: 12, angle: 30, register: 0, inset: 0.2, rows: 30 })
  k.scribble(hole, { color: SOOT, w: 16, p: 0.8, angle: -40, register: 0.3, coverage: 0.7, rows: 10 })
  const c = [x + 10, y + 34]
  k.wax(spiral(c[0] + 2, c[1] + 2, 22, 2, { inward: true, core: 0.1, start: 1.3, squash: 0.7 }), { color: C.butter, w: 10, p: 1.1, hand: 1.2 })
  k.wax(spiral(c[0] + 3, c[1] + 3, 10, 1.4, { inward: true, core: 0.1, start: 4 }), { color: C.ivory, w: 7, p: 1.1, hand: 0.9 })
  const marks = []
  for (let i = 0; i < 120; i++) {
    const g = Math.sqrt(-2 * Math.log(Math.max(1e-4, R()))) * 0.5
    marks.push({ a: R() * TAU, d: Math.min(1.25, g), r: R(), l: R() })
  }
  marks.sort((p, q2) => p.d - q2.d)
  for (const mk of marks) {
    const l = (14 + mk.l * 26) * (0.5 + mk.d * 0.6)
    const sweep = l / Math.max(18, mk.d * 66)
    const pts = []
    for (let j = 0; j <= 3; j++) {
      const aa = mk.a + (j / 3 - 0.5) * sweep
      const wob = 1 + 0.1 * Math.sin(aa * 3 + mk.r * 6)
      pts.push([c[0] + Math.cos(aa) * mk.d * 70 * wob, c[1] + Math.sin(aa) * mk.d * 38 * wob])
    }
    const d = mk.d + (mk.r - 0.5) * 0.2
    const color = d < 0.16 ? C.ivory : d < 0.34 ? C.butter : d < 0.46 ? (mk.r < 0.5 ? C.marigold : C.butter) : d < 0.66 ? C.peach : d < 0.88 ? C.clay : d < 1.05 ? C.umber : C.bark
    const fall = Math.max(0, 1 - Math.min(1, d))
    k.wax(pts, { color, w: 7 + fall * 9, p: 0.3 + fall * 0.85, hand: 0.9 })
  }
  const ceil = []
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI + (i / 20) * Math.PI
    ceil.push([x + Math.cos(a) * (RX + 2), y + Math.sin(a) * (RY + 2)])
  }
  for (let i = 20; i >= 0; i--) {
    const a = Math.PI + (i / 20) * Math.PI
    const dip = 10 + 10 * Math.sin(i * 0.9) + 6 * Math.sin(i * 2.3)
    ceil.push([x + Math.cos(a) * (RX - 6), y - 8 + dip - Math.sin(a) * -6 * 0 + Math.abs(Math.cos(a)) * 30])
  }
  k.scribble(ceil, { color: C.black, w: 16, p: 1.05, angle: 24, register: 0.3, rows: 20 })
}

function hairsVeil(S) {
  const k = S.layer('hairs', { rho: 1, veil: true, undraw: [0.1, 0.32] })
  const R = rng('night-hairs')
  root(k, [onEdge(3.5, 4), [-70, 74], [-20, 62], [30, 66], [72, 52], onEdge(5.75, 6)], 9, 5, { base: C.black, light: SOOT, line: false, ash: false, warm: [0.1, 0.9], warmColor: C.bark, warmP: 0.8 })
  root(k, [onEdge(4.05, 4), [-30, 52], [-6, 80], [10, 96], [14, 108]], 6, 2, { base: C.black, light: SOOT, line: false, ash: false, warm: [0.3, 1], warmColor: C.umber, warmP: 0.6 })
  for (const [a0, l0, lean] of [[3.62, 30, 0.5], [3.82, 50, 0.3], [4.02, 22, -0.2], [4.28, 36, 0.6], [4.5, 18, 0.1], [5.12, 40, -0.6], [5.3, 24, -0.2], [5.5, 30, -0.3], [5.72, 18, 0.4]]) {
    const p = onEdge(a0 + (R() - 0.5) * 0.06, -4)
    strand(k, p, l0 * (0.8 + 0.4 * R()), { w: 1.6 + R() * 2.4, R, tip: R() < 0.7 ? (R() < 0.5 ? C.clay : C.peach) : null, lean, hairs: 1 + Math.floor(R() * 3) })
  }
  for (const x of [-40, 6, 52]) strand(k, [x, 66 + (x % 3)], 20 + R() * 24, { w: 1.6 + R(), R, tip: C.peach, hairs: 2 })
}

const ARCH = [
  { pts: [[150, 6], [104, 2], [56, 6], [10, 14], [-40, 20], [-84, 30], [-112, 50], [-126, 80]], w: [17, 6] },
  { pts: [[130, 40], [100, 26], [70, 20], [44, 24]], w: [11, 4] },
  { pts: [[-60, 14], [-96, 8], [-130, 18], [-150, 44], [-158, 80]], w: [9, 3.5] },
  { pts: [[-196, 176], [-170, 150], [-146, 112], [-132, 82]], w: [8, 4] }
]

function rimLayer(S) {
  const k = S.layer('rim', { rho: 1 })
  const R = rng('night-rim')
  bark(k, TRUNK, 58, 34, { stubs: [[0.52, 26, -0.5], [0.8, 20, 0.35]] })
  for (const [x0, x1, y, h, t] of [[300, 380, 156, 16, 1], [380, 470, 138, 12, -1], [470, 540, 112, 10, 1]]) drift(k, x0, x1, y, h, { toward: t, w: 12, n: 4, p: 0.8 })
  const plate = rootPlate(k, { ...PLATE, bad: intoHole, hang: [[0.62 * Math.PI, 0.95 * Math.PI, 10]] })
  for (const a of ARCH) root(k, a.pts, a.w[0], a.w[1], { base: SOOT, light: C.ash, line: false })
  for (const [x, y, len, w] of [[-118, 70, 44, 3.4], [-128, 56, 30, 2.4], [-150, 44, 52, 3.8], [-160, 70, 36, 2.6], [-140, 96, 40, 3], [-176, 120, 30, 2.4], [-104, 34, 26, 2.2], [-84, 26, 18, 2]]) strand(k, [x, y], len, { w, bad: intoHole, R, lean: -0.25 + R() * 0.3 })
  for (const [x, y, len] of [[-150, 120, 40], [-170, 156, 34], [-138, 196, 26], [-120, 90, 30]]) strand(k, [x, y], len, { w: 2.6, bad: intoHole, R, lean: -0.3 })
  for (let i = 0; i < 30; i++) {
    const b = R() * TAU
    const p = onEdge(b, 2 + R() * 6)
    const r = 4 + R() * 6
    const q = [[p[0] - r, p[1] + r * 0.2], [p[0] - r * 0.5, p[1] - r * 0.6], [p[0] + r * 0.4, p[1] - r * 0.7], [p[0] + r, p[1]], [p[0] + r * 0.2, p[1] + r * 0.5]]
    k.scribble(q, { color: R() < 0.6 ? C.black : SOOT, w: Math.max(4, r * 0.7), p: 1.1, angle: R() * 180, register: 0.1 })
  }
  for (let i = 0; i < 26; i++) {
    const b = R() * TAU
    const p = onEdge(b, 4 + R() * 16)
    const r = 2.6 + R() * 5
    const q = [[p[0] - r, p[1] + r * 0.3], [p[0] - r * 0.4, p[1] - r * 0.7], [p[0] + r * 0.6, p[1] - r * 0.6], [p[0] + r, p[1] + r * 0.3]]
    coat(k, q, { color: C.black, w: Math.max(3, r * 0.8), inset: 0 })
    k.wax([q[1], q[2]], { color: Math.sin(b) > 0.5 && Math.abs(Math.cos(b)) < 0.5 ? C.umber : R() < 0.5 ? ASHEN : SOOT, w: 2, p: 0.9, hand: 0.2 })
  }
  pressedFly(k, -236, 236, 0.5)
  return plate
}

const START_X = -650
const LIE = [-196, -2]
const WALK = 8
const CALF_S = 0.85
const IDLE = 11
const MOUND = [-188, 2, 62, 58]

function story() {
  const st = { start: null, time: -1, f: -2, x: START_X, sneezeAt: -100, puffAt: -100, puff: [0, 0], callAt: -100, call: [0, 0], poke: -1, lie: 0, curl: 0, cover: 0, t: 0 }
  st.step = (t, env, calf) => {
    if (env.time === st.time && env.f < st.f) return false
    st.time = env.time
    st.f = env.f
    st.t = t
    if (env.f < -0.64) st.start = null
    if (st.start === null && env.f >= -0.6) st.start = t
    const since = st.start === null ? 0 : t - st.start
    const u = clamp(since / WALK)
    const ease = 1 - Math.pow(1 - u, 1.7)
    const walkX = lerp(START_X, LIE[0], ease)
    const settle = smooth(0.01, 0.09, env.f)
    const x = lerp(walkX, LIE[0], settle)
    st.x = x
    const speed = u < 1 ? (1.7 * Math.pow(1 - u, 0.7) * (LIE[0] - START_X)) / WALK : 0
    st.lie = smooth(0.06, 0.15, env.f)
    st.curl = smooth(0.11, 0.23, env.f)
    st.cover = smooth(0.29, 0.48, env.f)
    const calm = 1 - st.lie
    let walk = clamp(speed / 36) * (1 - settle) + (x < LIE[0] - 2 ? settle * (1 - st.lie) : 0)
    walk = clamp(walk)
    const a = since - WALK
    const cyc = a > 0 ? a % IDLE : -1
    const arrive = smooth(0, 0.8, a)
    let turn = cyc >= 0 ? smooth(0.5, 0.8, cyc) * (1 - smooth(1.7, 2.0, cyc)) : 0
    turn *= calm * (1 - settle)
    const lookUp = cyc >= 0 ? smooth(4.0, 4.3, cyc) * (1 - smooth(4.7, 5.0, cyc)) : 0
    const sniff = cyc >= 0 ? smooth(5.6, 6.0, cyc) * (1 - smooth(8.0, 8.4, cyc)) : 0
    const calling = cyc >= 0 ? smooth(9.0, 9.2, cyc) * (1 - smooth(9.9, 10.2, cyc)) : 0
    if (env.poke && env.poke.age >= 0 && env.poke.age < 2 && st.poke !== Math.round((t - env.poke.age) * 100)) {
      st.poke = Math.round((t - env.poke.age) * 100)
      const p = calf.point([20, -36])
      if (Math.hypot(env.poke.x - p[0], env.poke.y - p[1]) < 70 && st.lie < 0.5) st.sneezeAt = t - env.poke.age
    }
    let sn = cyc >= 0 && st.lie < 0.5 ? sneeze((cyc - 2.2) / 1.4) : null
    const sp = sneeze((t - st.sneezeAt) / 1.4)
    if (sp) sn = sp
    const snapAt = cyc >= 0 ? t - cyc + 2.2 + 0.63 : -100
    if (cyc >= 2.83 && cyc < 4.4 && st.lie < 0.5) st.puffAt = snapAt
    if (sp && t - st.sneezeAt > 0.63) st.puffAt = st.sneezeAt + 0.63
    const callAt = cyc >= 0 ? t - cyc + 9.2 : -100
    if (cyc >= 9.2 && cyc < 11) st.callAt = callAt
    const q = {
      x,
      y: LIE[1],
      walk,
      stride: (x - START_X) / 46,
      lie: st.lie,
      curl: st.curl,
      turn,
      nod: (sn?.nod ?? 0) * calm + (sniff * (0.28 + 0.06 * Math.sin(t * 7)) - lookUp * 0.22 - arrive * 0.04 + walk * 0.06) * calm,
      tilt: -calling * 0.12,
      jaw: (sn?.jaw ?? 0) + calling * (0.5 + 0.4 * Math.sin(t * 9)),
      blink: sn?.blink ?? 0,
      crouch: sn?.crouch ?? 0,
      squash: sn?.squash ?? 1,
      lookX: 40 - lookUp * 10,
      lookY: -lookUp * 30 + sniff * 20
    }
    calf.pose(t, q)
    if (st.puffFor !== st.puffAt || t - st.puffAt < 0.15) {
      st.puff = calf.nose()
      st.puffFor = st.puffAt
    }
    if (st.callFor !== st.callAt || t - st.callAt < 0.3) {
      st.call = calf.nose()
      st.callFor = st.callAt
    }
    return true
  }
  return st
}

function settleLayer(S, st) {
  const ribTops = RIBS.map((r) => {
    const path = spline(ribPath(r), false, 4)
    const n = path.length
    const pts = []
    for (let i = Math.floor(n * 0.42); i < n - 1; i++) {
      const a = path[i - 1]
      const b = path[i + 1]
      const tx = b[0] - a[0]
      const ty = b[1] - a[1]
      const l = Math.hypot(tx, ty) || 1
      const w = lerp(r.w, r.w * 0.42, Math.pow(i / (n - 1), 1.3)) * 0.5
      pts.push([path[i][0] + (ty / l) * w * (tx > 0 ? 1 : -1) * (ty < 0 ? 1 : 1), path[i][1] - Math.abs(tx / l) * w])
    }
    return pts
  })
  S.live('settle', { rho: 1 }, (k, t) => {
    const [mx, my, rx, ry] = MOUND
    const a = st.cover
    if (a > 0.01) heap(k, mx, my, rx, ry, smooth(0, 1, a), { seed: 9, lean: -0.3, n: 9 })
    for (let j = 0; j < 26; j++) {
      const R = rng('settle-dot', j)
      const u = R()
      const x = mx + (u - 0.5) * rx * 1.7
      const y = my - ry * Math.sqrt(Math.max(0, 1 - ((x - mx) / rx) ** 2)) * (0.92 + 0.1 * R()) + 2
      k.dot(x, y, 1.4 + R(), { tool: 'wax', color: R() < 0.5 ? C.stone : CHALK, p: R() < a * 1.6 ? 1 : 0.01, seed: 500 + j, boil: 0 })
    }
    const fade = 1 - smooth(0.1, 0.4, a)
    for (let j = 0; j < 30; j++) {
      const px = START_X + 30 + j * 15 + (j % 2 ? 6 : 0)
      if (px > st.x - 22) break
      const y = j % 2 ? 6 : 0.5
      k.wax([[px - 3.4, y], [px + 3.4, y + 0.5]], { color: j % 2 ? C.black : SOOT, w: 4.2, p: 0.9 * fade + 0.01, hand: 0.2, seed: 700 + j, boil: 0 })
      k.wax([[px - 2.6, y - 2.4], [px + 2.8, y - 2.2]], { color: C.stone, w: 1.8, p: 0.75 * fade + 0.01, hand: 0.2, seed: 760 + j, boil: 0 })
    }
    for (const [i, pts] of ribTops.entries()) {
      const period = 22 + i * 3.1
      const ph = (t + i * 7.3) / period
      const load = ph - Math.floor(ph)
      const m = Math.max(2, Math.round(pts.length * (0.25 + 0.75 * load)))
      const from = Math.max(0, Math.floor(pts.length * 0.5 - m / 2))
      const seg = pts.slice(from, from + m)
      if (seg.length > 1) {
        k.wax(seg, { color: C.stone, w: 3.6, p: 0.5 + 0.55 * load, hand: 0.4, seed: 10 + i, boil: 0.1 })
        if (load > 0.4) k.wax(seg.slice(1, -1), { color: CHALK, w: 2.4, p: (load - 0.4) * 1.6, hand: 0.4, seed: 30 + i, boil: 0.1 })
      }
      const since = load * period
      if (since < 1.6) {
        const c = pts[Math.floor(pts.length / 2)]
        for (let j = 0; j < 6; j++) {
          const R = rng('shed', i, j)
          const u = since / 1.6
          const x = c[0] + (R() - 0.5) * 18 - u * 14 * R()
          const y = c[1] + u * u * (60 + 60 * R()) + R() * 4
          k.dot(x, y, 1.3 + R() * 1.2, { tool: 'wax', color: R() < 0.5 ? C.stone : CHALK, p: 1 - u * 0.6, seed: 100 + i * 10 + j, boil: 0 })
        }
      }
    }
    const pu = (st.t - st.puffAt) / 1.5
    if (pu >= 0 && pu < 1) {
      const [nx, ny] = st.puff
      for (let j = 0; j < 18; j++) {
        const R = rng('puff', j)
        const a = -0.7 + R() * 1.5
        const d = (12 + 34 * R()) * (1 - Math.pow(1 - pu, 2.6))
        const x = nx + Math.cos(a) * d + 3
        const y = ny + Math.sin(a) * d * 0.7 + pu * pu * 22 * R()
        k.dot(x, y, 1.6 + R() * 1.6, { tool: 'wax', color: R() < 0.4 ? C.stone : CHALK, p: 1.1 * (1 - smooth(0.55, 1, pu)), seed: 300 + j, boil: 0 })
      }
      for (let j = 0; j < 3; j++) {
        const r = 4 + 10 * pu + j * 2.5
        const R = rng('puffc', j)
        k.scribble(ellipse(nx + 8 + j * 9 + pu * 12, ny + 1 - j * 3 + pu * 4, r, r * 0.7, 8), { color: j === 1 ? C.ash : C.stone, w: Math.max(3, r * 0.6), p: 0.95 * (1 - smooth(0.2, 1, pu)), angle: R() * 180, register: 0.1, seed: 320 + j, boil: 0.2 })
      }
    }
    const cu = (st.t - st.callAt) / 1.6
    if (cu >= 0 && cu < 1) {
      const [nx, ny] = st.call
      for (let j = 0; j < 3; j++) {
        const v = cu * 1.4 - j * 0.22
        if (v <= 0 || v >= 1) continue
        const r = 8 + 22 * v + j * 2
        k.pen(arc(nx + 4, ny - 2, r, -0.55, 0.55, 6, r * 1.1), { ink: 'white', w: 2.1, p: 0.38 * (1 - v), hand: 0.4, seed: 400 + j })
      }
    }
  })
}

const FIDDLE = [134, 252]
const SHREW = [-126, 216]

function fiddleLayer(S, st) {
  S.live('fiddle', { rho: 1 }, (k, t) => {
    const f = Math.max(0, st.f)
    const open = clamp(0.1 + 0.08 * (0.5 + 0.5 * Math.sin(t * 0.17)) + 0.72 * smooth(0.04, 0.62, f))
    const L = 104
    const s0 = 50
    const n = 52
    const ds = L / n
    const pts = []
    let a = -Math.PI / 2 + 0.06
    let [x, y] = FIDDLE
    pts.push([x, y])
    for (let i = 1; i <= n; i++) {
      const sl = i * ds
      const u = sl < s0 ? 0 : (sl - s0) / (L - s0)
      const kap = sl < s0 ? (sl < s0 * 0.5 ? -0.004 : 0.003) : (1 - open) * (0.07 + 0.3 * Math.pow(u, 1.25)) + open * 0.012
      a -= kap * ds
      x += Math.cos(a) * ds
      y += Math.sin(a) * ds
      pts.push([x, y])
    }
    const sw = Math.sin(t * 0.9) * 1.6
    const bent = pts.map((p, i) => [p[0] + sw * Math.pow(i / n, 2), p[1]])
    k.wax(bent, { color: C.deep, w: 5, p: 1.1, hand: 0.25, seed: 1, boil: 0.15 })
    k.wax(bent.slice(1), { color: C.leaf, w: 3.2, p: 1.12, hand: 0.25, seed: 2, boil: 0.15 })
    k.pen(bent.slice(1, -2).map((p) => [p[0] - 1, p[1]]), { ink: 'white', w: 1.4, p: 0.18, hand: 0.25, seed: 4 })
  })
}

function pressedFly(k, x, y, rot) {
  k.at({ x, y, rot }, () => {
    const wings = [[-1, -1, 22, 6.2, -0.28], [1, -1, 22, 6.2, 0.28], [-1, 1, 19, 5.6, 0.36], [1, 1, 19, 5.6, -0.36]]
    for (const [side, row, len, wd, tilt] of wings) {
      const cx = side * (len * 0.55)
      const cy = row * 4 - 3
      const w = ellipse(cx, cy, len * 0.52, wd, 14, tilt)
      k.scribble(w, { color: SOOT, w: 4, p: 0.9, angle: 10, register: 0 })
      k.wax(arc(cx, cy, len * 0.52, Math.PI + 0.2, TAU - 0.2, 8, wd).map(([px, py]) => [cx + (px - cx) * Math.cos(tilt) - (py - cy) * Math.sin(tilt), cy + (px - cx) * Math.sin(tilt) + (py - cy) * Math.cos(tilt)]), { color: C.ash, w: 1.8, p: 0.95, hand: 0.2 })
      k.pen(w, { closed: true, ink: 'white', w: 1.2, p: 0.08, hand: 0.3 })
    }
    k.wax([[0, -9], [0, 4], [0.5, 24]], { color: C.black, w: 4, p: 1.1, hand: 0.2 })
    k.wax([[-1, -8], [-1, 4], [-0.5, 22]], { color: C.ash, w: 1.4, p: 0.9, hand: 0.2 })
    for (let i = 0; i < 6; i++) k.wax([[-1.8, 6 + i * 3], [1.8, 6 + i * 3]], { color: C.stone, w: 1.2, p: 0.8, hand: 0 })
    k.wax(ellipse(0, -11, 3.4, 3, 8), { closed: true, color: C.black, w: 3, p: 1.1, hand: 0.2 })
    k.wax([[-2, -12], [0, -13.5]], { color: C.stone, w: 1.4, p: 0.9, hand: 0 })
  })
}

function sky2(S, st) {
  S.live('smolder', { rho: 0.55 }, (k, t) => {
    const sx = -372
    const sy = -60
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.04 + i / 3) % 1 + 1) % 1
      const pts = []
      for (let j = 0; j <= 6; j++) {
        const v = j / 6
        pts.push([sx - 40 * v * v - 10 * u + Math.sin(v * 5 + t * 0.3 + i) * 3, sy - 6 - 70 * v - 8 * u])
      }
      k.wax(pts, { color: ASHEN, w: 5 + 4 * u, p: 0.5 * (1 - u), hand: 0.6, seed: 10 + i, boil: 0.3 })
    }
    for (let i = 0; i < 7; i++) {
      const period = 4.5 + i * 1.3
      const u = ((t + i * 2.3) % period) / period
      if (u > 0.7) continue
      const v = u / 0.7
      const R = rng('ember', i, Math.floor((t + i * 2.3) / period))
      const x = sx + (R() - 0.5) * 8 - v * (14 + 30 * R()) + Math.sin(v * 9 + i) * 3
      const y = sy - 6 - v * (40 + 50 * R())
      const c = v < 0.35 ? C.marigold : v < 0.6 ? C.tangerine : v < 0.8 ? C.clay : C.ash
      k.dot(x, y, 2.2 - v * 0.9, { tool: 'wax', color: c, p: 1.15 * (1 - smooth(0.75, 1, v)), seed: 40 + i, boil: 0 })
    }
    for (let i = 0; i < 46; i++) {
      const R = rng('farflake', i)
      const speed = 6 + 6 * R()
      const x0 = -760 + R() * 1520
      const y = ((R() * 900 + t * speed) % 900) - 760
      const x = x0 - y * 0.06 + Math.sin(t * 0.4 + i) * 6
      k.dot(x, y, 0.9 + R() * 0.8, { tool: 'wax', color: R() < 0.5 ? C.ash : C.stone, p: 0.9, seed: 100 + i, boil: 0 })
    }
  })
}

function ashfall(S) {
  S.live('ashfall', { rho: 1.3 }, (k, t) => {
    for (let i = 0; i < 110; i++) {
      const R = rng('flake', i)
      const z = R()
      const speed = 10 + 18 * z
      const x0 = -720 + R() * 1440
      const span = 1500
      const y = ((R() * span + t * speed) % span) - 760
      const x = x0 - (y + 760) * 0.08 + Math.sin(t * (0.4 + 0.3 * R()) + i) * (5 + 8 * z)
      const r = 1.4 + 2.8 * z * z
      const c = z > 0.75 ? CHALK : z > 0.4 ? C.stone : C.ash
      k.dot(x, y, r, { tool: 'wax', color: c, p: 0.75 + 0.35 * z, seed: i, boil: 0 })
    }
  })
}

function deadFern(k, x, y, h, lean, R) {
  const stem = [[x, y], [x + Math.sin(lean) * h * 0.5, y - h * 0.5], [x + Math.sin(lean) * h + 6, y - h * 0.92], [x + Math.sin(lean) * h + 14, y - h * 0.88]]
  k.wax(spline(stem, false, 4), { color: ASHEN, w: 3.4, p: 1, hand: 0.4 })
  const path = spline(stem, false, 6)
  for (let i = 2; i < path.length - 2; i += 2) {
    const p = path[i]
    for (const side of [-1, 1]) {
      const len = (8 + R() * 8) * (1 - (i / path.length) * 0.6)
      k.wax([p, [p[0] + side * len * 0.7, p[1] + len * 0.5]], { color: R() < 0.5 ? ASHEN : C.ash, w: 2.4, p: 0.9, hand: 0.3 })
    }
  }
}

function front(S) {
  const k = S.layer('front', { rho: 1.22 })
  const R = rng('night-front')
  const top = [[-980, 370], [-600, 406], [-380, 444], [-160, 462], [0, 466], [180, 458], [400, 440], [620, 408], [980, 374]]
  strata(k, {
    top,
    floor: 960,
    amp: 10,
    wave: 260,
    seed: 5,
    passes: [
      { w: [30, 56], p: [1.05, 1.15], len: [500, 1000], gap: 0.45, bow: 0.1, pick: (lit, R) => ({ color: lit + (R() - 0.5) * 0.3 > 0.25 ? SOOT : C.black }) },
      { w: [6, 12], p: [0.8, 1], len: [200, 420], gap: 3.4, bow: 0.12, from: 0, to: 0.3, pick: (lit) => (lit > 0.3 ? { color: ASHEN } : null) }
    ]
  })
  lip(k, top, { color: ASHEN, w: 9, p: 1, dy: 6 })
  lip(k, top, { color: C.ash, w: 5, p: 0.9, dy: 3, density: 0.55 })
  const t = spline(top, false, 10)
  for (let i = 0; i < 9; i++) {
    const x = -760 + i * 190 + (R() - 0.5) * 80
    deadFern(k, x, heightAt(t, x) + 10 + R() * 8, 40 + R() * 50, (R() - 0.5) * 0.6, R)
  }
  root(k, [[-720, 392], [-600, 378], [-500, 382], [-430, 398]], 16, 6, { lp: 0.26 })
  root(k, [[700, 388], [600, 372], [520, 382]], 13, 5, { lp: 0.26, flip: true })
}

export default {
  id: 'night',
  ma: 66,
  ratio: 7,
  center: [0, 0],
  paper: '#211D1C',
  alt: 'The long night, 66 million years ago. Ash falls like snow over a gray plain where the ribs and skull of a T. rex stand half buried. A small Triceratops calf walks in alone, looks for the others, sneezes, and curls up in the lee of the ribs. Under the roots of a fallen tree, the mouth of a burrow glows warm, and a tiny mammal with a seed in its hands peeks out.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    far(S)
    sky2(S)
    plain(S)
    const calf = nightCalf(S, 'calf', { s: CALF_S, x: START_X, y: LIE[1] })
    const st = story()
    settleLayer(S, st)
    bank(S)
    S.portal()
    glowVeil(S)
    hairsVeil(S)
    rimLayer(S)
    const mouse = shrew(S, 'shrew', { at: SHREW, s: 1.35 })
    fiddleLayer(S, st)
    front(S)
    ashfall(S)
    const shy = { duck: 0, time: -1 }
    S.tick((t, env) => {
      if (!st.step(t, env, calf)) return
      const near = env.pointing && Math.hypot(env.pointer[0] - (SHREW[0] - 10), env.pointer[1] - (SHREW[1] - 40)) < 90
      const dt = shy.time < 0 ? 0 : clamp(t - shy.time, 0, 0.1)
      shy.time = t
      shy.duck += ((near ? 1 : 0) - shy.duck) * (dt > 0 ? 1 - Math.exp(-dt * (near ? 14 : 2.5)) : 0)
      mouse.pose(t, { duck: shy.duck, tilt: env.pointing ? clamp((env.pointer[1] - SHREW[1]) * 0.002, -0.2, 0.2) : 0 })
    })
  }
}
