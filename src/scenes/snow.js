import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth, noise1, ease } from '../engine/rng.js'
import { ellipse, dense, spline, blob, arc } from '../engine/geom.js'
import { glow, spiral, heightAt } from '../kit/paint.js'
import { coat, tint, shrink } from '../kit/beast.js'
import { watcher, sleeper } from '../kit/snow-yutyrannus.js'
import { drinker, peeker } from '../kit/snow-burrower.js'
import { NIGHT, keyhole, fir, spires, mound, snowLip, drift, blueShadow, stars, plate, crack, prints, frozenFly, bigBough } from '../kit/snow-land.js'

const AT = [0, 128]
const RX = 119
const RY = 98
const R0 = rng('snow-hole')
const hole = ellipse(AT[0], AT[1], RX, RY, 46).map((p, i) => {
  const k = 1 + 0.018 * Math.sin(i * 2.3) + 0.012 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})

const POND = dense(
  [
    [-484, 168],
    [-466, 104],
    [-412, 56],
    [-330, 22],
    [-200, 6],
    [-60, 0],
    [90, 2],
    [230, 10],
    [352, 32],
    [436, 74],
    [478, 132],
    [466, 192],
    [418, 238],
    [326, 268],
    [200, 288],
    [60, 298],
    [-80, 296],
    [-200, 286],
    [-306, 264],
    [-386, 234],
    [-444, 206]
  ],
  true,
  12
)

const BURROW = [-212, 258]
const DRINK = [180, 152]
const FLY = [-246, 150]
const TRACK = [[-190, 250], [-150, 254], [-110, 264], [-50, 274], [20, 274], [90, 262], [142, 238], [174, 206], [186, 178], [184, 160]]

const RIBBONS = [
  {
    seed: 1,
    pts: [[-940, -292], [-680, -226], [-450, -184], [-230, -190], [-40, -236], [150, -270], [320, -256], [400, -218], [372, -178], [300, -172]],
    streaks: 46,
    segs: 4,
    rows: 6,
    h: 190,
    p: 1
  },
  {
    seed: 2,
    pts: [[940, -338], [720, -388], [480, -370], [250, -412], [30, -472], [-210, -494], [-470, -448], [-700, -472], [-940, -548]],
    streaks: 30,
    segs: 3,
    rows: 5,
    h: 170,
    p: 0.82
  },
  {
    seed: 3,
    pts: [[-940, -670], [-560, -626], [-200, -670], [160, -724], [520, -660], [940, -714]],
    streaks: 16,
    segs: 2,
    rows: 4,
    h: 170,
    p: 0.66
  }
]
const ROWS = [
  { d: 0, w: 6, p: 1.0, color: C.butter, bright: true },
  { d: -8, w: 14, p: 0.92, color: C.leaf },
  { d: -22, w: 21, p: 0.66, color: C.leaf },
  { d: -41, w: 25, p: 0.5, color: C.lagoon },
  { d: -63, w: 29, p: 0.36, color: C.lagoon },
  { d: -88, w: 32, p: 0.26, color: C.teal }
]

function aurora(k, t) {
  const lean = 0.1
  for (const rb of RIBBONS) {
    const s = rb.seed
    const pts = rb.pts.map((p, i) => [p[0] + 14 * Math.sin(t * 0.09 + i * 1.9 + s), p[1] + 12 * Math.sin(t * 0.12 + i * 1.3 + s * 2)])
    const path = spline(pts, false, 20)
    const n = path.length - 1
    const at = (u) => {
      const f = clamp(u) * n
      const i = Math.min(n - 1, Math.floor(f))
      const v = f - i
      return [lerp(path[i][0], path[i + 1][0], v), lerp(path[i][1], path[i + 1][1], v)]
    }
    const env = (u) => smooth(0, 0.07, u) * (1 - smooth(0.86, 1, u))
    const fold = (u) => 0.5 + 0.5 * noise1(u * 7 + t * 0.045 + s * 5, s)
    for (let r = rb.rows - 1; r >= 0; r--) {
      const row = ROWS[r]
      for (let j = 0; j < rb.segs; j++) {
        const Rr = rng('row', s, r, j)
        const u0 = Math.max(0.01, (j + 0.3 * Rr() - 0.1) / rb.segs)
        const u1 = Math.min(0.99, (j + 1 + 0.25 * Rr()) / rb.segs)
        const um = (u0 + u1) / 2
        const f = fold(um)
        const e = Math.min(1, env(um) * 1.4)
        if (row.bright && f < 0.42) continue
        const seg = []
        const m = 12
        for (let q = 0; q <= m; q++) {
          const u = lerp(u0, u1, q / m)
          const [x, y] = at(u)
          const dd = row.d * (0.55 + 0.75 * fold(u))
          seg.push([x - dd * lean, y + dd])
        }
        k.wax(seg, { color: row.color, w: row.w, p: rb.p * row.p * e * (0.6 + 0.55 * f), seed: s * 1000 + r * 10 + j, boil: 0.16, hand: 1 })
      }
    }
    for (let i = 0; i < rb.streaks; i++) {
      const Rr = rng('streak', s, i)
      const u = ((i + Rr()) / rb.streaks + t * 0.002) % 1
      const [x, y] = at(u)
      const f = fold(u)
      const e = env(u)
      const h = rb.h * (0.3 + 0.7 * f) * (0.82 + 0.36 * Rr()) * e
      if (h < 24) continue
      const warm = Rr() < 0.25 + 0.5 * f
      k.wax([[x, y - 2], [x + lean * h * 0.5, y - h * 0.5], [x + lean * h, y - h]], { color: warm ? C.leaf : Rr() < 0.6 ? C.lagoon : C.teal, w: 4 + 6 * Rr(), p: rb.p * (0.24 + 0.22 * f), seed: s * 1000 + 200 + i, boil: 0.2, hand: 0.7 })
    }
  }
}

function sky(S) {
  const k = S.layer('sky', { rho: 0.2 })
  glow(
    k,
    0,
    1300,
    [
      { r: 1330, color: C.dusk, p: 0.55 },
      { r: 1430, color: C.navy, p: 0.85 },
      { r: 1620, color: C.navy, p: 0.75 },
      { r: 1840, color: C.navy, p: 0.55 },
      { r: 2000, color: C.black, p: 0.6 },
      { r: 2360, color: C.black, p: 0.75 }
    ],
    { a0: -Math.PI / 2 - 0.84, a1: -Math.PI / 2 + 0.84, r0: 1260, r1: 2360, w: 17, mix: 70, len: 150 }
  )
  stars(k, [-900, -940, 900, -120], 150)
}

function far(S) {
  const k = S.layer('far', { rho: 0.45 })
  const hills = [[-960, -112], [-720, -134], [-500, -108], [-320, -90], [-140, -98], [40, -86], [220, -96], [420, -114], [640, -136], [960, -112]]
  mound(k, hills, 420, { colors: [C.dusk, C.slate, C.mist], ps: [0.9, 0.4, 0.28], w: 28, cover: 0.6 })
  snowLip(k, hills.slice(1, -1), { color: C.mist, w: 4, dy: 3, density: 0.6, p: 0.7 })
  spires(k, -980, 980, (x) => -64 + 6 * Math.sin(x / 90), { h: 52, colors: [C.navy, NIGHT, C.navy], snow: [C.dusk, C.slate, C.sky], scale: (x) => 0.75 + 0.45 * smooth(120, 520, Math.abs(x)) })
}

function forest(S) {
  const k = S.layer('forest', { rho: 0.7 })
  const R = rng('snow-forest2')
  const back = []
  const mid = []
  for (const side of [-1, 1]) {
    for (let x = 250 + R() * 30; x < 980; x += 44 + 40 * R()) back.push([side * x, -46 + (R() - 0.5) * 8, (110 + 90 * R()) * (0.8 + 0.4 * smooth(250, 700, x))])
    for (let x = 330 + R() * 40; x < 980; x += 90 + 70 * R()) mid.push([side * x, -30 + (R() - 0.5) * 10, (220 + 130 * R()) * (0.85 + 0.3 * smooth(330, 800, x))])
  }
  for (const [x, y, h] of back.sort((a, b) => a[1] - b[1])) fir(k, x, y, h, { near: 0.2, wide: 0.2, dark: [C.navy, NIGHT, C.navy], snow: [C.mist, C.sky, C.dusk], load: 0.8, amp: 0.4 })
  for (const [x, y, h] of mid.sort((a, b) => a[1] - b[1])) fir(k, x, y, h, { near: Math.abs(x) < 600 ? 0.42 : 0.25, wide: 0.22, dark: [NIGHT, C.black, C.navy], snow: [C.ivory, C.mist, C.sky], load: 0.85, amp: 0.5 })
}

function heap(S) {
  const pup = S.puppet('heap', { rho: 0.9 })
  const k = pup.ink
  const top = [[-960, -50], [-700, -48], [-480, -40], [-330, -34], [-200, -36], [-60, -42], [80, -40], [220, -36], [380, -42], [600, -50], [960, -48]]
  mound(k, top, 420, { colors: [C.mist, C.sky, C.ivory], ps: [1.04, 0.5, 0.45], w: 30, cover: 0.7 })
  snowLip(k, top, { color: C.ivory, w: 7, dy: 4 })
  k.wax(spline([[-960, -6], [-500, -2], [0, 2], [500, -2], [960, -6]], false, 20), { color: C.sky, w: 40, p: 0.6, hand: 0.5 })
  prints(k, [[-470, -30], [-420, -26], [-360, -22], [-300, -20], [-260, -16]], { size: () => 1.6, stride: 22, gauge: 7, len: 8, color: C.dusk, hollow: C.sky, w: 3, squash: 0.45 })
  blueShadow(k, dense([[-290, -6], [-150, -16], [0, -14], [150, -12], [300, -8], [200, 6], [0, 10], [-200, 6]], true, 10), { color: C.dusk, p: 0.75, w: 14, hp: 0.5, gap: 8 })
  const b = sleeper(pup, 'B', { x: -104, y: -44, s: 0.9, flip: true, rate: 0.9, colors: { base: C.umber, back: C.bark, dark: C.black, pale: C.clay, light: C.sand }, snow: [-90, 50] })
  const w = watcher(pup, { x: 160, y: -22, s: 0.92, flip: true })
  const a = sleeper(pup, 'A', { x: -14, y: -8, s: 0.9, rate: 0.75, snow: [-70, 30] })
  const c = sleeper(pup, 'C', { x: -196, y: -4, s: 0.52, flip: true, rate: 1.2, hs: 1.4, freckles: true, colors: { base: C.sand, back: C.clay, dark: C.umber, pale: C.ivory, light: C.peach }, snow: [-40, 10] })
  return { a, b, c, w }
}

function air(S, beasts) {
  S.live('air', { rho: 0.9 }, (k, t) => {
    const list = [
      { nose: beasts.a.nose, rate: beasts.a.rate, phase: beasts.a.phase, dir: beasts.a.dir, s: 1 },
      { nose: beasts.b.nose, rate: beasts.b.rate, phase: beasts.b.phase, dir: beasts.b.dir, s: 0.9 },
      { nose: beasts.c.nose, rate: beasts.c.rate, phase: beasts.c.phase, dir: beasts.c.dir, s: 0.7 },
      { nose: beasts.w.nose(), rate: 0.9, phase: beasts.w.phase, dir: -1, s: 0.55 }
    ]
    list.forEach((z, i) => {
      const per = TAU / z.rate
      const life = 4.6
      const base = (t + z.phase) / per
      for (let j = 0; j < 2; j++) {
        const cyc = Math.floor(base) - j
        const age = (base - cyc) * per
        if (age > life) continue
        const q = age / life
        const drift = 10 * Math.sin(q * 4 + i * 2)
        const nx = z.nose[0] + z.dir * 8 * z.s + z.dir * 26 * q * z.s + drift
        const ny = z.nose[1] - 8 - 130 * ease.out(q) * z.s
        const r = (13 + 30 * Math.sqrt(q)) * z.s
        const p = 1.0 * (1 - smooth(0.45, 1, q)) * smooth(0, 0.05, q)
        if (p < 0.04) continue
        const seed = 100 * i + 10 * (((cyc % 7) + 7) % 7)
        const blobs = [[0, 0, 0.5, C.ivory, 0.85], [-0.42, -0.3, 0.34, C.mist, 0.7], [0.4, -0.22, 0.3, C.ivory, 0.75], [0.05, 0.3, 0.26, C.peach, 0.45]]
        blobs.forEach(([dx, dy, rr, col, pp], m) => {
          const rad = r * rr
          k.wax(ellipse(nx + dx * r, ny + dy * r, rad * 0.55, rad * 0.45, 9, 0, m * 1.3), { closed: true, color: col, w: rad * 1.05, p: p * pp, seed: seed + m, boil: 0.3, hand: 0.5 })
        })
      }
    })
    for (let i = 0; i < 90; i++) {
      const R = rng('farflake', i)
      const z = R()
      const speed = 10 + 10 * z
      const x0 = -620 + R() * 1240
      const span = 700
      const y = ((R() * span + t * speed) % span) - 380
      const x = x0 + Math.sin(t * 0.4 + i * 1.7) * (5 + 6 * z)
      flake(k, x, y, 2 + 1.5 * z, z > 0.4 ? C.ivory : C.mist, 500 + i)
    }
  })
}

const outward = (p, d) => {
  const dx = p[0] - AT[0]
  const dy = p[1] - AT[1]
  const l = Math.hypot(dx, dy) || 1
  return [p[0] + (dx / l) * d, p[1] + (dy / l) * d]
}
const nearHole = (x, y, m) => ((x - AT[0]) / (RX + m)) ** 2 + ((y - AT[1]) / (RY + m)) ** 2 < 1

function topOf(poly, x) {
  let best = Infinity
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue
    const y = a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1])
    best = Math.min(best, y)
  }
  return best
}

function pond(S) {
  const k = S.layer('pond', { rho: 1 })
  const R = rng('snow-pond3')
  const fieldTop = []
  for (let x = -980; x <= 980; x += 20) {
    const pt = topOf(POND, x)
    fieldTop.push([x, Number.isFinite(pt) ? Math.min(14, pt - 4) : 14])
  }
  const field = keyhole([...fieldTop, [980, 980], [-980, 980]], POND)
  k.scribble(field, { color: C.mist, w: 34, p: 1.04, gap: 18, angle: 3, register: 0.3, rows: 24, hand: 0.6 })
  k.scribble(field, { color: C.ivory, w: 28, p: 0.55, angle: -8, register: 0.5, coverage: 0.7, rows: 6, hand: 0.6 })
  k.scribble(field, { color: C.sky, w: 26, p: 0.32, angle: 12, register: 0.5, coverage: 0.5, rows: 5, hand: 0.6 })
  const ice = keyhole(POND, hole)
  k.scribble(ice, { color: C.navy, w: 30, p: 1.05, gap: 15, angle: 1, register: 0.2, rows: 30, hand: 0.6 })
  k.scribble(keyhole(shrink(POND, -10), hole), { color: C.dusk, w: 26, p: 0.62, angle: -6, register: 0.4, coverage: 0.85, rows: 6, hand: 0.6 })
  const inPond = (x, y) => (x / 440) ** 2 + ((y - 150) / 146) ** 2 < 1
  for (let i = 0; i < 9; i++) {
    const y = 26 + i * 9
    const half = 300 - Math.abs(i - 3) * 30
    for (const sd of [-1, 1]) {
      const x0 = sd * (RX + 40)
      const x1 = sd * (RX + 40 + half * (0.6 + 0.4 * R()))
      if (!inPond(x1, y)) continue
      k.wax([[x0, y + (R() - 0.5) * 3], [(x0 + x1) / 2, y + (R() - 0.5) * 3], [x1, y]], { color: i % 3 === 0 ? C.leaf : C.lagoon, w: 8 + 6 * R(), p: 0.22 + 0.12 * R(), hand: 0.6 })
    }
  }
  const frost = [[-330, 150, 150, 14, -0.08], [-250, 226, 170, 12, 0.06], [-60, 272, 240, 10, 0.02], [300, 112, 150, 12, 0.12], [300, 220, 170, 14, -0.1], [-320, 66, 110, 9, -0.1], [250, 44, 100, 8, 0.08]]
  for (const [x, y, rx, ry, rot] of frost) {
    const b = dense(blob(x, y, rx, ry, R, { n: 10, wob: 0.2 }), true, 8).map(([px, py]) => [x + (px - x) * Math.cos(rot) - (py - y) * Math.sin(rot), y + (px - x) * Math.sin(rot) + (py - y) * Math.cos(rot)])
    k.scribble(b, { color: C.sky, w: 10, p: 0.5, angle: (rot * 180) / Math.PI + 1, register: 0.3, rows: 6, hand: 0.6 })
    k.wax(b.slice(1, Math.floor(b.length / 2)), { color: C.mist, w: 3, p: 0.5, hand: 0.6 })
  }
  for (let i = 0; i < 18; i++) {
    const x = -420 + R() * 840
    const y = 20 + R() * 260
    const len = 40 + R() * 110
    if (!inPond(x - len / 2, y) || !inPond(x + len / 2, y) || nearHole(x, y, 26)) continue
    const bow = (R() - 0.5) * 6
    k.wax([[x - len / 2, y + bow], [x, y - bow * 0.5], [x + len / 2, y + bow]], { color: R() < 0.7 ? C.mist : C.ivory, w: 2.6 + R() * 2.4, p: 0.55, hand: 0.6 })
  }
  for (let i = 0; i < 12; i++) {
    const x = -400 + R() * 800
    const y = 26 + R() * 80
    const len = 40 + R() * 90
    if (!inPond(x - len / 2, y) || !inPond(x + len / 2, y) || nearHole(x, y, 30)) continue
    k.wax([[x - len / 2, y + 1], [x, y - 1], [x + len / 2, y + 1]], { color: R() < 0.55 ? C.lagoon : C.leaf, w: 4 + R() * 4, p: 0.42, hand: 0.6 })
  }
  const clear = dense(blob(FLY[0] + 4, FLY[1] - 2, 56, 28, R, { n: 9, wob: 0.15 }), true, 6)
  k.scribble(clear, { color: C.navy, w: 12, p: 1, angle: -10, register: 0, rows: 14 })
  k.scribble(clear, { color: NIGHT, w: 10, p: 0.45, angle: 20, register: 0.2, coverage: 0.6 })
  frozenFly(k, FLY[0], FLY[1], 1.15, -0.3)
  for (let i = 0; i < 4; i++) {
    const y = FLY[1] - 14 + i * 9
    const x = FLY[0] - 30 + i * 6
    k.wax([[x, y + 9], [x + 46, y - 7]], { color: C.mist, w: 4, p: 0.26, hand: 0.4 })
  }
  k.pen([[FLY[0] + 26, FLY[1] - 22], [FLY[0] + 44, FLY[1] - 28]], { ink: 'white', w: 1.8, p: 0.5, hand: 0.3 })
  prints(k, TRACK, { size: (x, y) => 1 + 0.35 * clamp((y - 150) / 120), stride: 17, gauge: 5, len: 10, color: NIGHT, hollow: C.dusk, w: 2.8, squash: 0.5, start: 20 })
  const farEdge = spline(POND.filter((p) => p[1] < 70).sort((p, q) => p[0] - q[0]), false, 10)
  k.wax(farEdge.map((p) => [p[0], p[1] + 9]), { color: NIGHT, w: 16, p: 0.4, hand: 0.6 })
  const nearEdge = spline(POND.filter((p) => p[1] > 140).sort((p, q) => p[0] - q[0]), false, 10)
  k.wax(nearEdge.map((p) => [p[0], p[1] - 4]), { color: NIGHT, w: 8, p: 0.35, hand: 0.6 })
  for (let j = 0; j < 3; j++) {
    const a = Math.floor((nearEdge.length * j) / 3)
    const b = Math.min(nearEdge.length, Math.floor((nearEdge.length * (j + 1)) / 3) + 3)
    k.wax(nearEdge.slice(a, b).map((p) => [p[0], p[1] + 4]), { color: C.ivory, w: 9 - j, p: 0.9, hand: 0.8 })
  }
  k.wax(nearEdge.map((p) => [p[0], p[1] + 14]), { color: C.sky, w: 10, p: 0.5, hand: 0.6 })
  const tongues = [
    [[-492, 118], [-420, 128], [-340, 142], [-300, 148]],
    [[470, 84], [400, 76], [330, 66], [290, 64]],
    [[440, 232], [380, 246], [300, 262], [250, 270]],
    [[-470, 196], [-420, 204], [-360, 216]]
  ]
  for (const t of tongues) {
    const line = spline(t, false, 8)
    const n = line.length - 1
    const th = (i) => 16 * Math.sin(Math.PI * Math.min(1, (1 - i / n) * 0.9 + 0.1)) * (1 - 0.7 * (i / n))
    const poly = [...line.map((p, i) => [p[0], p[1] - th(i) * 0.5]), ...line.slice().reverse().map((p, i) => [p[0], p[1] + th(n - i)])]
    coat(k, poly, { color: C.mist, w: 10, angle: 4, p: 1.05 })
    k.wax(line.slice(0, Math.max(2, n - 1)).map((p, i) => [p[0], p[1] - th(i) * 0.35]), { color: C.ivory, w: 5, p: 0.95, hand: 0.6 })
    k.wax(line.map((p, i) => [p[0], p[1] + th(i) * 0.8]), { color: C.sky, w: 5, p: 0.7, hand: 0.6 })
  }
  const mound2 = dense(blob(496, 150, 80, 52, R, { n: 10, wob: 0.12 }), true, 6)
  coat(k, mound2, { color: C.mist, w: 14, angle: 6 })
  tint(k, dense([[430, 120], [470, 102], [520, 100], [560, 116], [520, 124], [470, 130]], true, 5), C.ivory, { w: 10, p: 0.9, angle: -6 })
  tint(k, dense([[420, 160], [460, 176], [520, 190], [560, 180], [520, 200], [450, 196]], true, 5), C.sky, { w: 10, p: 0.7, angle: 4 })
  k.wax([[424, 128], [470, 104], [530, 100], [572, 118]], { color: C.ivory, w: 6, p: 1, hand: 0.6 })
  const cracks = [
    [[-330, 84], 0.2, 70],
    [[330, 190], 3.4, 70]
  ]
  for (const [from, ang, len] of cracks) crack(k, from, ang, len, { p: 0.22, squash: 0.45 })
  const drifts = [
    [-640, 80, 320, 1],
    [-600, 220, 360, -1],
    [620, 70, 300, -1],
    [600, 220, 380, 1],
    [-60, 380, 520, 1],
    [-480, 470, 520, -1],
    [420, 500, 560, 1],
    [-60, 640, 640, -1],
    [400, 760, 600, 1]
  ]
  for (const [x, y, w, d] of drifts) drift(k, x, y, w, { dir: d, h: w * 0.05 })
  const side = []
  for (const s of [-1, 1]) {
    side.push([s * (480 + R() * 30), 30 + R() * 10, 300 + 60 * R()])
    side.push([s * (590 + R() * 40), 80 + R() * 20, 440 + 80 * R()])
    side.push([s * (760 + R() * 60), 50 + R() * 20, 400 + 80 * R()])
  }
  for (const [x, y, h] of side.sort((a, b) => a[1] - b[1])) {
    k.scribble(dense(ellipse(x + 24, y + 4, h * 0.2, h * 0.03, 14), true, 8), { color: C.dusk, w: 10, p: 0.7, angle: 2, register: 0.2 })
    fir(k, x, y, h, { near: Math.abs(x) < 620 ? 0.75 : 0.35, wide: 0.22, dark: [C.black, NIGHT, C.pine], snow: [C.ivory, C.mist, C.sky], load: 0.92, amp: 0.6, pen: 0.2 })
  }
}

function water(S) {
  const q = RY / RX
  S.live('water', { rho: 1, veil: true, undraw: [0.16, 0.6] }, (k, t) => {
    const turn = t * 0.035
    k.wax(ellipse(AT[0], AT[1], RX - 13, (RX - 13) * q, 30, 0, 1 + turn), { closed: true, color: NIGHT, w: 30, p: 1.15, hand: 0.8, seed: 1, boil: 0.1 })
    k.wax(spiral(AT[0], AT[1], RX - 14, 4.6, { inward: true, core: 0.04, start: 2.2 + turn, squash: q }), { color: NIGHT, w: 32, p: 1.15, hand: 1.2, seed: 2, boil: 0.12 })
    k.wax(spiral(AT[0], AT[1], RX - 20, 3.6, { inward: true, core: 0.1, start: 4.1 - turn * 0.7, dir: -1, squash: q }), { color: C.black, w: 22, p: 0.85, hand: 1.3, seed: 3, boil: 0.14 })
    k.wax(spiral(AT[0], AT[1], RX - 30, 2.4, { inward: true, core: 0.2, start: 0.6 + turn * 1.3, squash: q }), { color: C.navy, w: 9, p: 0.34, hand: 1.6, seed: 4, boil: 0.2 })
    const glints = [
      [-2, -54, 40, C.lagoon, 4],
      [-6, -42, 58, C.leaf, 5.5],
      [2, -30, 74, C.leaf, 6.5],
      [-4, -18, 52, C.butter, 5],
      [4, -6, 64, C.lagoon, 5],
      [-2, 7, 38, C.leaf, 4.5],
      [3, 19, 24, C.lagoon, 4],
      [60, -24, 26, C.lagoon, 3.6],
      [64, -12, 36, C.teal, 4],
      [60, 0, 20, C.lagoon, 3.6]
    ]
    glints.forEach(([x, y, len, color, w], i) => {
      const sh = 5 * Math.sin(t * 0.5 + i * 1.7)
      const l = len * (0.8 + 0.2 * Math.sin(t * 0.37 + i * 2.3))
      const cx = AT[0] + x + sh
      const cy = AT[1] + y
      k.wax([[cx - l / 2, cy + 1.5], [cx - l / 6, cy - 1.5], [cx + l / 5, cy + 1.2], [cx + l / 2, cy - 0.8]], { color, w, p: 0.9, hand: 0.7, seed: 10 + i, boil: 0.25 })
    })
    const lap = drinkLoop(t)
    const rp = shared.beak
    for (let j = 0; j < 3; j++) {
      const age = lap.since - j * 0.9
      if (age < 0 || age > 3.4) continue
      const u = age / 3.4
      const r = 6 + 46 * ease.out(u)
      const p = 0.75 * (1 - u)
      k.wax(ellipse(rp[0], rp[1] + 3, r, r * 0.42, 22), { closed: true, color: j === 0 ? C.mist : C.lagoon, w: 3.2, p, hand: 0.6, seed: 40 + j, boil: 0.2 })
    }
  })
}

const RIPPLE = [AT[0] + 92, AT[1] + 6]
const shared = { beak: RIPPLE.slice() }
const LOOP = 14

function drinkLoop(t) {
  const c = ((t % LOOP) + LOOP) % LOOP
  const dip = smooth(1, 2.6, c) * (1 - smooth(9.4, 11.2, c))
  const laps = [3.4, 4.9, 6.4, 7.9]
  let since = 99
  let tongue = 0
  for (const l of laps) {
    if (c >= l) since = c - l
    const v = (c - l) / 0.5
    if (v > 0 && v < 1) tongue = Math.sin(Math.PI * v)
  }
  const look = c > 11.4 && c < 13.4 ? smooth(11.4, 12, c) * (1 - smooth(12.8, 13.4, c)) : 0
  return { c, dip, tongue, since, look }
}

function rim(S) {
  const k = S.layer('rim', { rho: 1 })
  const R = rng('snow-rim')
  const n = hole.length
  let i = Math.floor(R() * 3)
  const end = i + n
  const corners = []
  while (i < end) {
    const span = 1 + Math.floor(R() * R() * 5)
    const idx = []
    for (let j = 0; j <= span; j++) idx.push((i + j) % n)
    const depth = 9 + 22 * R() * (span > 2 ? 1 : 0.7)
    const inner = idx.map((q) => outward(hole[q], -2.5 + 3 * R()))
    const outer = idx.map((q, j) => outward(hole[q], depth * (0.7 + 0.6 * R()) * (j === 0 || j === span ? 0.7 : 1)))
    const poly = [...inner, ...outer.reverse()]
    const farSide = hole[idx[0]][1] < AT[1]
    plate(k, poly, { color: R() < 0.55 ? C.ivory : C.mist, tone: R() < 0.6 ? C.sky : C.mist, thick: farSide ? 5.5 : 3, sideColor: farSide ? C.lagoon : C.sky, w: 6 })
    corners.push(outer[0], outer[outer.length - 1])
    i += span + (R() < 0.3 ? 1 : 0)
  }
  for (let c = 1; c < corners.length; c += 3 + Math.floor(R() * 3)) {
    const p = corners[c]
    const ang = Math.atan2(p[1] - AT[1], p[0] - AT[0]) + (R() - 0.5) * 0.5
    crack(k, outward(p, 2), ang, 22 + R() * 50, { p: 0.5, squash: 0.7 })
  }
  for (let c = 0; c < 5; c++) {
    const a = R() * TAU
    const p = outward([AT[0] + Math.cos(a) * RX, AT[1] + Math.sin(a) * RY], 34 + R() * 26)
    const r = 4 + R() * 5
    const sh = [
      [p[0] - r, p[1]],
      [p[0] - r * 0.2, p[1] - r * 0.7],
      [p[0] + r, p[1] - r * 0.2],
      [p[0] + r * 0.4, p[1] + r * 0.6]
    ]
    plate(k, sh, { color: C.ivory, thick: 2.4, sideColor: C.sky, w: 4 })
  }
  for (let c = 0; c < 30; c++) {
    const a = R() * TAU
    const d = 16 + R() * 50
    const p = outward([AT[0] + Math.cos(a) * RX, AT[1] + Math.sin(a) * RY], d)
    if (R() < 0.6) k.dot(p[0], p[1], 1.2 + 1.8 * R(), { tool: 'wax', color: R() < 0.6 ? C.ivory : C.mist, p: 1.1 })
    else k.dot(p[0], p[1], 0.9 + R(), { ink: 'white', p: 0.8 })
  }
}

function bank(S) {
  const pup = S.puppet('bank', { rho: 1.15 })
  const { ink: k, rig } = pup
  const R = rng('snow-bank')
  const top = [[-980, 196], [-700, 206], [-480, 222], [-330, 236], [-250, 230], [-160, 270], [-60, 308], [60, 316], [180, 300], [300, 262], [420, 232], [620, 214], [980, 206]]
  const tl = spline(top, false, 10)
  const [bx, by] = BURROW
  rig.bone('still', { parent: null })
  k.bind(rig.rigid('still'), () => {
    const poly = [...tl, [980, 1000], [-980, 1000]]
    k.scribble(poly, { color: C.mist, w: 34, p: 1.06, gap: 17, angle: 4, register: 0.2, rows: 24 })
    k.scribble(poly, { color: C.ivory, w: 26, p: 0.6, angle: -10, register: 0.4, coverage: 0.7, rows: 6 })
    k.scribble(poly, { color: C.sky, w: 24, p: 0.3, angle: 14, register: 0.4, coverage: 0.5, rows: 5 })
    snowLip(k, tl, { color: C.ivory, w: 9, dy: 3, density: 0.85, raw: true })
    k.wax(tl.map((p) => [p[0], p[1] + 12]), { color: C.sky, w: 10, p: 0.55, hand: 0.6 })
    const ds = [[-560, 300, 420, 1], [380, 340, 460, -1], [-120, 430, 560, 1], [-600, 520, 520, -1], [360, 580, 600, 1]]
    for (const [x, y, w, d] of ds) drift(k, x, y, w, { dir: d, h: w * 0.05 })
    const steps = spline([[120, 760], [40, 600], [-60, 490], [-190, 410], [-330, 350], [-470, 300], [-600, 262]], false, 4)
    let acc = 0
    let side = 1
    for (let i = 1; i < steps.length; i++) {
      acc += Math.hypot(steps[i][0] - steps[i - 1][0], steps[i][1] - steps[i - 1][1])
      if (acc < 96) continue
      acc = 0
      const [x, y] = steps[i]
      if (Math.hypot(x - bx, y - by) < 110) continue
      const ang = Math.atan2(steps[i][1] - steps[i - 1][1], steps[i][0] - steps[i - 1][0])
      const sc = 1.1 + 0.8 * clamp((y - 250) / 450)
      side = -side
      bigPrint(k, x - Math.sin(ang) * 14 * side * sc, y + Math.cos(ang) * 8 * side * sc, sc, ang)
    }
    for (let i = 0; i < 9; i++) {
      const x = -520 + i * 130 + (R() - 0.5) * 60
      if (Math.abs(x - bx) < 110) continue
      const y = heightAt(tl, x) + 30 + R() * 160
      const h = 30 + 30 * R()
      const lean = (R() - 0.5) * 0.3
      const tip = [x + Math.sin(lean) * h, y - Math.cos(lean) * h]
      k.wax([[x, y], tip], { color: C.umber, w: 4, p: 0.95, hand: 0.4 })
      for (let j = 1; j < 4; j++) {
        const p = [lerp(x, tip[0], j / 4), lerp(y, tip[1], j / 4)]
        k.wax([[p[0] - 4, p[1] + 1], [p[0] + 4, p[1] - 1]], { color: C.bark, w: 3, p: 0.9, hand: 0 })
      }
      k.wax([[tip[0] - 4, tip[1] + 2], [tip[0] + 4, tip[1] - 1]], { color: C.ivory, w: 5, p: 1.05, hand: 0.3 })
      k.wax([[x - 10, y + 2], [x + 12, y + 1]], { color: C.ivory, w: 6, p: 1, hand: 0.4 })
    }
    const mound = dense([[bx - 90, by + 30], [bx - 70, by - 22], [bx - 30, by - 44], [bx + 20, by - 46], [bx + 62, by - 28], [bx + 92, by + 10], [bx + 92, by + 40], [bx - 90, by + 40]], true, 6)
    coat(k, mound, { color: C.mist, w: 14, angle: 8 })
    tint(k, dense([[bx - 80, by - 6], [bx - 50, by - 34], [bx - 10, by - 44], [bx + 30, by - 44], [bx + 10, by - 36], [bx - 40, by - 24]], true, 5), C.ivory, { w: 10, p: 0.9, angle: -10 })
    tint(k, dense([[bx + 40, by - 30], [bx + 70, by - 14], [bx + 88, by + 14], [bx + 60, by + 6]], true, 5), C.sky, { w: 9, p: 0.7, angle: 60 })
    const mouth = dense(blob(bx, by - 6, 42, 26, R, { n: 9, wob: 0.08 }), true, 4)
    coat(k, mouth, { color: NIGHT, w: 10, angle: 10 })
    tint(k, dense(blob(bx + 6, by + 2, 28, 14, R, { n: 8, wob: 0.1 }), true, 4), C.black, { w: 8, p: 0.9 })
    k.wax(arc(bx, by - 6, 44, Math.PI * 1.08, Math.PI * 1.92, 10, 28), { color: C.ivory, w: 9, p: 1.05, hand: 0.6 })
    k.wax(arc(bx, by - 2, 44, Math.PI * 1.1, Math.PI * 1.9, 10, 26), { color: C.dusk, w: 5, p: 0.75, hand: 0.6 })
    for (const dx of [-24, -8, 10, 26]) k.wax([[bx + dx, by - 30 + Math.abs(dx) * 0.3], [bx + dx + 1, by - 22 + Math.abs(dx) * 0.3]], { color: C.mist, w: 3, p: 0.9, hand: 0.2 })
  })
  const peek = []
  peek.push(peeker(pup, 'p1', { x: bx - 30, y: by + 14, s: 1.5, drop: 80 }))
  peek.push(peeker(pup, 'p2', { x: bx + 14, y: by + 16, s: 1.3, drop: 70 }))
  k.bind(rig.rigid('still'), () => {
    const lip = dense([[bx - 64, by + 4], [bx - 34, by + 1], [bx, by + 3], [bx + 34, by + 1], [bx + 66, by + 6], [bx + 84, by + 30], [bx + 80, by + 120], [bx - 80, by + 120], [bx - 86, by + 30]], true, 5)
    coat(k, lip, { color: C.mist, w: 12, angle: 4 })
    tint(k, dense([[bx - 80, by + 60], [bx + 80, by + 60], [bx + 80, by + 120], [bx - 80, by + 120]], true, 8), C.ivory, { w: 22, p: 0.5, angle: -10, coverage: 0.7 })
    tint(k, dense([[bx - 60, by + 6], [bx, by + 4], [bx + 60, by + 8], [bx + 40, by + 16], [bx - 40, by + 16]], true, 4), C.ivory, { w: 8, p: 0.95, angle: 2 })
    k.wax([[bx - 62, by + 4], [bx - 30, by + 1], [bx + 2, by + 3], [bx + 36, by + 1], [bx + 64, by + 6]], { color: C.ivory, w: 6, p: 1.08, hand: 0.6 })
    k.wax([[bx - 50, by + 22], [bx, by + 26], [bx + 56, by + 24]], { color: C.sky, w: 8, p: 0.6, hand: 0.6 })
    prints(k, [[bx + 30, by + 20], [bx + 54, by + 4], [bx + 80, by - 6]], { size: () => 1, stride: 15, gauge: 4, len: 7, color: C.navy, hollow: C.dusk, w: 2.4, squash: 0.5 })
  })
  return { peek }
}

const BOUGH = { root: [-620, -238], tip: [-306, -200] }

function bigPrint(k, x, y, sc, ang) {
  const L = 34 * sc
  const sq = 0.42
  const pt = (a, l) => [x + Math.cos(a) * l, y + Math.sin(a) * l * sq]
  k.scribble(dense(ellipse(x, y, L * 0.42, L * 0.42 * sq, 10, ang), true, 3), { color: C.dusk, w: 8 * sc, p: 0.8, angle: (ang * 180) / Math.PI, register: 0, rows: 6 })
  for (const d of [-0.5, 0, 0.5]) {
    const a = ang + d
    const l = L * (d === 0 ? 1 : 0.8)
    k.wax([pt(a, L * 0.1), pt(a, l * 0.6), pt(a, l)], { color: C.dusk, w: 7 * sc, p: 0.9, hand: 0.3 })
    k.wax([pt(a, L * 0.2), pt(a, l * 0.95)].map((p) => [p[0], p[1] - 2 * sc]), { color: C.navy, w: 2.6 * sc, p: 0.7, hand: 0.3 })
  }
  k.wax([[x - L * 0.4, y + L * 0.22], [x, y + L * 0.3], [x + L * 0.4, y + L * 0.22]], { color: C.ivory, w: 4 * sc, p: 0.9, hand: 0.4 })
}

function flake(k, x, y, r, color, seed, p = 1.08) {
  k.wax(ellipse(x, y, r * 0.3, r * 0.26, 5, 0, seed), { closed: true, color, w: r * 1.15, p, seed, boil: 0, hand: 0.3 })
}

function front(S) {
  const pup = S.puppet('front', { rho: 1.35 })
  const { ink: k, rig } = pup
  rig.bone('still', { parent: null })
  rig.bone('bough', { parent: null, at: BOUGH.root })
  k.bind(rig.rigid('still'), () => {
    bigBough(k, [680, -330], [310, -276], { sag: 0.1, len: 90, pen: true })
    bigBough(k, [680, -170], [430, -110], { sag: 0.12, len: 80 })
  })
  k.bind(rig.rigid('bough'), () => {
    bigBough(k, BOUGH.root, BOUGH.tip, { sag: 0.1, len: 70, sw: 0, w: 10 })
  })
  return { rig }
}

function boughAt(u, rot) {
  const [x0, y0] = BOUGH.root
  const [x1, y1] = BOUGH.tip
  const L = Math.hypot(x1 - x0, y1 - y0)
  const m = [(x0 + x1) / 2, (y0 + y1) / 2 + 0.1 * L]
  const p = [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * m[0] + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * m[1] + u * u * y1]
  const dx = p[0] - x0
  const dy = p[1] - y0
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  return [x0 + dx * c - dy * s, y0 + dx * s + dy * c]
}

const DROP = 14.5
const BLOOP = 18

function snowfall(S, fr) {
  S.live('snowfall', { rho: 1.35 }, (k, t) => {
    for (let i = 0; i < 130; i++) {
      const R = rng('flake3', i)
      const z = R()
      const speed = 14 + 20 * z
      const x0 = -640 + R() * 1280
      const span = 1300
      const y = ((R() * span + t * speed) % span) - 650
      const x = x0 + Math.sin(t * 0.45 + i * 2.1) * (8 + 14 * z)
      const r = 2.8 + 4.6 * z * z
      flake(k, x, y, r, z > 0.3 ? C.ivory : C.mist, i)
    }
    const c = ((t % BLOOP) + BLOOP) % BLOOP
    const rot = c > DROP ? -0.07 * Math.exp(-(c - DROP) * 1.5) * Math.sin((c - DROP) * 8) - 0.02 * Math.exp(-(c - DROP) * 3) : 0.018 * smooth(8, DROP, c)
    fr.rig.set('bough', { rot })
    const grow = c < DROP ? smooth(0, 3.5, c) : 0
    if (grow > 0) {
      const n = Math.max(1, Math.round(7 * grow))
      for (let j = 0; j < n; j++) {
        const Rj = rng('load', j)
        const u0 = 0.06 + j * 0.13
        const w = (22 + 8 * Rj()) * (1 - 0.45 * u0)
        const pa = boughAt(u0, rot)
        const pb = boughAt(u0 + 0.13, rot)
        const ang = Math.atan2(pb[1] - pa[1], pb[0] - pa[0])
        const cx = (pa[0] + pb[0]) / 2
        const cy = (pa[1] + pb[1]) / 2 - w * 0.55
        const len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1])
        k.wax(ellipse(cx, cy + w * 0.12, len * 0.3, w * 0.18, 8, ang, j), { closed: true, color: C.mist, w: w * 0.75, p: 1.1, seed: 900 + j, hand: 0.5 })
        k.wax(ellipse(cx - len * 0.06, cy - w * 0.12, len * 0.2, w * 0.1, 7, ang, j + 1), { closed: true, color: C.ivory, w: w * 0.45, p: 1.1, seed: 920 + j, hand: 0.5 })
        k.wax([[cx - len * 0.3, cy + w * 0.42], [cx + len * 0.35, cy + w * 0.4]], { color: C.sky, w: 3, p: 0.8, seed: 940 + j, hand: 0.5 })
      }
    }
    if (c > DROP && c < DROP + 3.4) {
      const a = c - DROP
      for (let j = 0; j < 40; j++) {
        const Rj = rng('clump', j)
        if (j >= 16) {
          const u0 = 0.08 + Rj() * 0.85
          const base = boughAt(u0, 0)
          const g = 60 * a * a * (0.5 + 0.8 * Rj()) + 30 * a
          const x = base[0] + (Rj() - 0.5) * 40 * a + 24 * a + Math.sin(a * 3 + j) * 6
          const y = base[1] - 10 + g
          const p = 1.0 * smooth(0, 0.2, a) * (1 - smooth(1.2, 3.4, a))
          if (p > 0.05) flake(k, x, y, 1.8 + 2.4 * Rj(), C.ivory, 1000 + j, p)
          continue
        }
        const u0 = 0.08 + Rj() * 0.85
        const base = boughAt(u0, 0)
        const g = 110 * a * a * (0.6 + 0.6 * Rj())
        const spread = 1 + 1.4 * a
        const x = base[0] + (Rj() - 0.5) * 26 * a + 14 * a
        const y = base[1] - 14 + g
        const r = (5 + 5 * Rj()) * (j < 6 ? 1.5 - 0.5 * a : 0.6 + 0.6 * spread)
        const p = 1.08 * (1 - smooth(0.5, 3.2, a)) * (j < 6 ? 1 : 0.7)
        if (p < 0.05 || r < 2) continue
        flake(k, x, y, r, j % 3 ? C.ivory : C.mist, 950 + j, p)
      }
    }
  })
}

export default {
  id: 'snow',
  ma: 120,
  ratio: 7,
  center: [0, 0],
  paper: '#1F2A44',
  alt: 'Polar night, 120 million years ago. Under a slowly waving green aurora a family of big shaggy feathered tyrannosaurs sleeps in a heap at the edge of a frozen pond in a snowbound fir forest, their breath rising in puffs, while one adult lifts its head to the sky. A small long-tailed dinosaur has walked across the ice to drink at a round hole, and its family peeks out of a snow burrow.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    S.live('aurora', { rho: 0.2 }, aurora)
    far(S)
    forest(S)
    const beasts = heap(S)
    air(S, beasts)
    pond(S)
    S.portal()
    water(S)
    rim(S)
    const dr = drinker(S, 'drinker', { rho: 1, s: 1.45, x: DRINK[0], y: DRINK[1], flip: true })
    const bk = bank(S)
    const fr = front(S)
    snowfall(S, fr)
    S.tick((t, env) => {
      const cyc = (t % 26) / 26
      const lift = smooth(0.12, 0.42, cyc) * (1 - smooth(0.78, 0.98, cyc))
      beasts.w.pose(t, { lift, look: lift > 0.3 ? [-120, -420] : DRINK })
      beasts.a.pose(t)
      beasts.b.pose(t)
      beasts.c.pose(t)
      const lap = drinkLoop(t)
      dr.pose(t, { dip: lap.dip, tongue: lap.tongue, look: lap.look > 0.5 ? [BURROW[0], BURROW[1] - 40] : [RIPPLE[0], RIPPLE[1]], wag: lap.look * 0.6 })
      if (lap.dip > 0.98) {
        const b = dr.beak()
        shared.beak = [b[0], Math.max(b[1], AT[1] - 20)]
      }
      const near = env.pointing && Math.hypot(env.pointer[0] - BURROW[0], env.pointer[1] - BURROW[1]) < 120
      bk.peek.forEach((p, i) => {
        const per = 9 + i * 2.3
        const u = ((t + i * 3.1) % per) / per
        let up = smooth(0.1, 0.22, u) * (1 - smooth(0.62, 0.7, u))
        if (near) up = 0
        p.pose(t, { up, look: [DRINK[0], DRINK[1]], tilt: -0.1 + 0.08 * Math.sin(t * 0.7 + i) })
      })
    })
  }
}
