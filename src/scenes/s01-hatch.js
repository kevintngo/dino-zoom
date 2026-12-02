import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth, ease } from '../engine/rng.js'
import { ellipse, dense, blob, arc, spline } from '../engine/geom.js'
import { lay, glow, ridge, heightAt, streak, pebbles, grassLine, sunRays, spiral, contour } from '../kit/paint.js'
import { fern, horsetail, cycad, conifer, araucaria, bush, treeFern, fiddlehead } from '../kit/plants.js'
import { coat, tint } from '../kit/beast.js'
import { hatchling, sneeze } from '../kit/hatchling.js'
import { dragonfly } from '../kit/bugs.js'

const SUN = [0, -44]
const SR = 139
const R0 = rng('hatch-hole')
const hole = ellipse(SUN[0], SUN[1], SR, SR, 44).map((p, i) => {
  const k = 1 + 0.012 * Math.sin(i * 1.7) + 0.008 * (R0() - 0.5)
  return [SUN[0] + (p[0] - SUN[0]) * k, SUN[1] + (p[1] - SUN[1]) * k]
})
const NEST = [-34, 268]
const HERO = [36, 262]

function eggShape(x, y, w, h, tilt = 0, n = 26) {
  const pts = []
  const c = Math.cos(tilt)
  const s = Math.sin(tilt)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const px = (w / 2) * Math.cos(a) * (1 + 0.15 * Math.sin(a))
    const py = (h / 2) * Math.sin(a) - h / 2
    pts.push([x + px * c - py * s, y + px * s + py * c])
  }
  return pts
}

function egg(k, x, y, w, h, o = {}) {
  const R = rng('egg', x, y)
  const sh = eggShape(x, y, w, h, o.tilt ?? 0)
  coat(k, sh, { color: C.ivory, w: w * 0.3, angle: 20 })
  tint(k, eggShape(x - w * 0.06, y + h * 0.02, w * 0.9, h * 0.62, o.tilt ?? 0), C.sand, { w: w * 0.2, p: 0.5, angle: 8, coverage: 0.9 })
  tint(k, eggShape(x + w * 0.1, y - h * 0.5, w * 0.6, h * 0.4, o.tilt ?? 0), C.butter, { w: w * 0.16, p: 0.5, angle: -30 })
  k.pen(sh, { closed: true, ink: 'blue', p: 0.6, w: 2.5 })
  k.hatch(eggShape(x - w * 0.16, y - h * 0.04, w * 0.5, h * 0.5, o.tilt ?? 0), { angle: 64, gap: 5, p: 0.36, w: 2.1, ink: 'light', len: 26 })
  const n = o.speckles ?? 9
  for (let i = 0; i < n; i++) {
    const a = R() * TAU
    const d = Math.sqrt(R()) * 0.36
    k.dot(x + Math.cos(a) * w * d, y - h / 2 + Math.sin(a) * h * d, 1 + R() * 1.1, { ink: R() < 0.5 ? 'sepia' : 'blue' })
  }
  return sh
}

function twigs(k, cx, cy, rx, ry, a0, a1, n, R, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = lerp(a0, a1, R())
    const rr = 0.86 + R() * 0.3
    const x = cx + Math.cos(a) * rx * rr
    const y = cy + Math.sin(a) * ry * rr
    const ta = a + Math.PI / 2 + (R() - 0.5) * 1.1
    const len = (o.len ?? 26) * (0.5 + R())
    const p0 = [x - Math.cos(ta) * len * 0.5, y - Math.sin(ta) * len * 0.3]
    const p1 = [x + Math.cos(ta) * len * 0.5, y + Math.sin(ta) * len * 0.3]
    const m = [(p0[0] + p1[0]) / 2 + (R() - 0.5) * 4, (p0[1] + p1[1]) / 2 + (R() - 0.5) * 4]
    if (R() < 0.72) k.wax([p0, m, p1], { color: R.pick([C.umber, C.bark, C.sand, C.clay, C.moss]), w: 3.6 + R() * 3.4, p: 0.8 + 0.3 * R(), hand: 0.5 })
    else k.pen([p0, m, p1], { ink: R() < 0.5 ? 'sepia' : 'blue', w: 2.4, p: 0.55, hand: 0.5 })
  }
}

function sky(S) {
  const k = S.layer('sky', { rho: 1 })
  const a0 = Math.PI - 0.5
  const a1 = TAU + 0.5
  glow(
    k,
    SUN[0],
    SUN[1],
    [
      { r: 150, color: C.butter, p: 0.95 },
      { r: 205, color: C.butter, p: 0.9 },
      { r: 262, color: C.peach, p: 0.85 },
      { r: 330, color: C.peach, p: 0.8 },
      { r: 400, color: C.rose, p: 0.7 },
      { r: 450, color: C.rose, p: 0.55 },
      { r: 500, color: C.peach, p: 0.5 },
      { r: 560, color: C.mist, p: 0.8 },
      { r: 650, color: C.mist, p: 0.85 },
      { r: 760, color: C.sky, p: 0.8 },
      { r: 900, color: C.sky, p: 0.85 },
      { r: 1040, color: C.dusk, p: 0.7 },
      { r: 1120, color: C.dusk, p: 0.75 }
    ],
    { a0, a1, r0: 146, r1: 1110, w: 30, mix: 62, len: 190 }
  )
  glow(k, SUN[0], SUN[1], [{ r: 160, color: C.marigold, p: 0.5 }, { r: 250, color: C.marigold, p: 0.3 }], { a0, a1, r0: 158, r1: 250, w: 16, pitch: 1.5, len: 130 })
  const R = rng('sky')
  const clouds = [
    [-300, -214, 210, C.peach],
    [270, -268, 170, C.rose],
    [-120, -330, 130, C.peach],
    [380, -150, 150, C.peach],
    [-430, -120, 120, C.rose],
    [140, -430, 260, C.mist],
    [-330, -500, 300, C.mist],
    [360, -610, 280, C.mist],
    [-80, -690, 320, C.sky],
    [-470, -330, 150, C.rose]
  ]
  for (const [x, y, len, under] of clouds) streak(k, x, y, len, { color: C.ivory, under, n: 5 + Math.floor(R() * 3), h: 7 + R() * 3, p: 0.85 })
  return k
}

function sunLayers(S) {
  const rays = S.puppet('rays', {
    rho: 1,
    veil: true,
    undraw: [0.1, 0.34],
    animate: (t, rig) => rig.set('root', { rot: t * 0.035 })
  })
  rays.rig.bone('turn', { at: SUN })
  rays.rig.get('root').at = SUN
  sunRays(rays.ink, SUN[0], SUN[1], SR + 18, SR + 58, 20, { color: C.marigold, w: 10, p: 0.9 })
  sunRays(rays.ink, SUN[0], SUN[1], SR + 20, SR + 44, 20, { color: C.tangerine, w: 5, p: 0.6, turn: 0.157 })
  const k = S.layer('sun', { rho: 1, veil: true, undraw: [0.16, 0.56] })
  const R = rng('sunveil')
  k.wax(spiral(SUN[0], SUN[1], SR + 3, 5.4, { inward: true, core: 0.04, start: R() * 6 }), { color: C.marigold, w: 34, p: 1.05, hand: 1.4, boil: 0.2 })
  k.wax(spiral(SUN[0], SUN[1], SR - 6, 4.4, { inward: true, core: 0.1, start: R() * 6, dir: -1 }), { color: C.butter, w: 30, p: 0.9, hand: 1.4, boil: 0.2 })
  k.wax(spiral(SUN[0], SUN[1], SR - 12, 3.6, { inward: true, core: 0.12, start: R() * 6 }), { color: C.tangerine, w: 24, p: 0.52, hand: 1.6, boil: 0.2 })
  k.wax(spiral(SUN[0] - 22, SUN[1] - 26, SR * 0.46, 2.2, { inward: true, core: 0.1, start: R() * 6 }), { color: C.butter, w: 20, p: 0.75, hand: 1.2, boil: 0.2 })
  const rim = S.layer('sunrim', { rho: 1 })
  rim.ellipse(SUN[0], SUN[1], SR + 5, SR + 5, { tool: 'wax', color: C.tangerine, w: 8, p: 0.9, n: 40 })
  rim.ellipse(SUN[0], SUN[1], SR + 4, SR + 4, { ink: 'blue', p: 0.6, n: 40 })
  rim.ellipse(SUN[0] + 1, SUN[1], SR + 8, SR + 7, { ink: 'light', p: 0.5, n: 40 })
}

function farRidges(S) {
  const k = S.layer('far', { rho: 1.03 })
  const volcano = [
    [-800, 44],
    [-640, 18],
    [-540, -30],
    [-470, -112],
    [-448, -124],
    [-420, -116],
    [-350, -36],
    [-260, 10],
    [-170, 30],
    [-70, 40]
  ]
  ridge(k, volcano, 360, { colors: [C.dusk, C.slate, C.sky], w: 30, p: 0.9, ps: [0.92, 0.4, 0.3], angle: 58, line: false })
  k.wax([[-420, -116], [-388, -74], [-352, -38], [-300, -10]], { color: C.peach, w: 9, p: 0.75 })
  k.wax([[-448, -124], [-432, -122], [-420, -116]], { color: C.tangerine, w: 6, p: 0.9 })
  k.wax([[-455, -110], [-470, -60], [-500, -24]], { color: C.navy, w: 12, p: 0.4 })
  contour(k, volcano, { ink: 'blue', p: 0.5 })
  k.hatch([[-470, -112], [-448, -124], [-440, -60], [-470, 10], [-560, 20]], { angle: 62, gap: 9, p: 0.38, ink: 'light', len: 60 })
  const right = [
    [70, 42],
    [160, 24],
    [250, -16],
    [306, -54],
    [356, -34],
    [424, -78],
    [476, -62],
    [566, -6],
    [690, 24],
    [800, 34]
  ]
  ridge(k, right, 360, { colors: [C.dusk, C.sky, C.slate], w: 30, p: 0.88, ps: [0.9, 0.42, 0.25], angle: -52, line: false })
  k.wax([[306, -54], [270, -28], [230, -6], [180, 16]], { color: C.peach, w: 9, p: 0.7 })
  k.wax([[424, -78], [398, -56], [372, -40]], { color: C.peach, w: 8, p: 0.7 })
  contour(k, right, { ink: 'blue', p: 0.5 })
  k.hatch([[306, -54], [356, -34], [424, -78], [476, -62], [530, 14], [340, 18]], { angle: -58, gap: 10, p: 0.36, ink: 'light', len: 60 })
  const low = [
    [-800, 66],
    [-580, 48],
    [-390, 58],
    [-210, 44],
    [-70, 56],
    [70, 50],
    [250, 60],
    [430, 46],
    [630, 60],
    [800, 54]
  ]
  ridge(k, low, 380, { colors: [C.teal, C.dusk, C.lagoon], w: 26, p: 0.9, ps: [0.9, 0.35, 0.3], angle: 6, line: false })
  contour(k, low, { ink: 'light', p: 0.45 })
  return k
}

function smoke(S) {
  S.live('smoke', { rho: 1.03 }, (k, t) => {
    const n = 7
    for (let i = 0; i < n; i++) {
      const u = (t * 0.035 + i / n) % 1
      const x = -446 + 150 * Math.pow(u, 1.4) + Math.sin(u * 9 + i) * 6
      const y = -128 - 210 * u
      const r = 10 + 44 * u
      const p = 0.95 * (1 - smooth(0.6, 1, u)) * smooth(0, 0.08, u)
      if (p < 0.05) continue
      const R = rng('puff', i)
      k.scribble(dense(blob(x, y, r, r * 0.74, R, { n: 8, wob: 0.14 }), true, 8), { color: i % 3 === 0 ? C.stone : C.ivory, w: Math.max(7, r * 0.5), p, angle: -12 + i * 9, register: 0, seed: i, boil: 0.4 })
      if (u < 0.75) k.wax(arc(x, y + r * 0.2, r * 0.8, 0.3, 2.7, 6, r * 0.34), { color: i % 2 ? C.slate : C.peach, w: Math.max(5, r * 0.3), p: p * 0.5, seed: 100 + i, boil: 0.4 })
    }
  })
}

function forest(S) {
  const k = S.layer('forest', { rho: 1.07 })
  const R = rng('forest')
  const line = [
    [-820, 100],
    [-600, 88],
    [-420, 98],
    [-250, 92],
    [-90, 104],
    [90, 102],
    [260, 90],
    [430, 100],
    [620, 86],
    [820, 98]
  ]
  const trees = []
  for (let i = 0; i < 40; i++) {
    const x = -790 + i * 40 + (R() - 0.5) * 22
    const d = Math.abs(x)
    if (d < 176) continue
    trees.push([x, 100 + (R() - 0.5) * 10, (58 + 70 * R()) * (0.7 + clamp((d - 170) / 420) * 0.75), R()])
  }
  trees.sort((a, b) => a[2] - b[2])
  for (const [x, y, h, r] of trees) {
    if (r < 0.55) araucaria(k, x, y, h * 1.15, { amp: 1.6, colors: [C.pine, C.deep, C.teal] })
    else conifer(k, x, y, h, { needles: false, line: false, colors: [C.pine, C.teal], amp: 1.6 })
  }
  const r = ridge(k, line, 420, { colors: [C.pine, C.deep, C.teal], w: 26, p: 0.92, ps: [0.95, 0.5, 0.3], angle: -10, line: false })
  for (let i = 0; i < 34; i++) {
    const x = -780 + i * 47 + (R() - 0.5) * 30
    bush(k, x, heightAt(r.top, x) + 12 + R() * 8, 16 + 12 * R(), { colors: [C.deep, C.pine, C.leaf], n: 3, p: 0.9 })
  }
  for (let i = 0; i < 16; i++) {
    const x = -760 + i * 100 + (R() - 0.5) * 60
    k.wax([[x - 16, heightAt(r.top, x) + 2], [x, heightAt(r.top, x) - 2], [x + 18, heightAt(r.top, x) + 1]], { color: C.butter, w: 4, p: 0.6 })
  }
}

const SHORE = [
  [-350, 132],
  [-230, 114],
  [-90, 108],
  [60, 108],
  [200, 112],
  [340, 130],
  [390, 150],
  [330, 186],
  [190, 204],
  [20, 210],
  [-150, 206],
  [-300, 190],
  [-392, 160]
]

function water(S) {
  const k = S.layer('water', { rho: 1.1 })
  const R = rng('water')
  const pool = dense(SHORE, true, 10)
  lay(k, pool, [C.mist, C.sky], { w: 20, p: 0.98, ps: [1.0, 0.55], angle: 1, turn: 2, register: 0.2, cover: [1, 0.6] })
  for (let i = 0; i < 12; i++) {
    const x = -330 + i * 60 + (R() - 0.5) * 30
    if (Math.abs(x) < 120) continue
    k.wax([[x - 26, 116 + R() * 8], [x, 118 + R() * 6], [x + 26, 116 + R() * 8]], { color: R() < 0.5 ? C.pine : C.teal, w: 8, p: 0.75, hand: 0.6 })
    k.wax([[x - 16, 130 + R() * 8], [x + 18, 131 + R() * 8]], { color: C.teal, w: 5, p: 0.5, hand: 0.6 })
  }
  for (let i = 0; i < 13; i++) {
    const y = 112 + i * 7.2
    const half = 78 - Math.abs(i - 4) * 6 + R() * 18
    const c = i % 4 === 0 ? C.marigold : i % 4 === 1 ? C.butter : i % 4 === 2 ? C.peach : C.butter
    k.wax([[SUN[0] - half + (R() - 0.5) * 22, y], [SUN[0], y + (R() - 0.5) * 2], [SUN[0] + half + (R() - 0.5) * 22, y]], { color: c, w: 6.5, p: 0.9, hand: 0.6 })
  }
  for (let i = 0; i < 22; i++) {
    const x = -320 + R() * 640
    const y = 126 + R() * 66
    k.wax([[x, y], [x + 16 + R() * 30, y + (R() - 0.5) * 2]], { color: R() < 0.4 ? C.ivory : R() < 0.5 ? C.peach : C.lagoon, w: 3.6, p: 0.7, hand: 0.4 })
  }
  for (let i = 0; i < 9; i++) {
    const x = -300 + R() * 600
    const y = 130 + R() * 60
    k.pen([[x, y], [x + 12 + R() * 22, y + (R() - 0.5) * 2]], { ink: 'light', w: 2.2, p: 0.45, hand: 0.3 })
  }
  S.live('glints', { rho: 1.1, draw: [0.5, 0.7] }, (g, t) => {
    const beat = Math.floor(t * 4)
    for (let i = 0; i < 26; i++) {
      const Rg = rng('glint', i)
      const x = -70 + Rg() * 140 + (Rg() - 0.5) * 380 * Rg()
      const y = 114 + Rg() * 80
      const on = rng('gl', i, beat)()
      if (on > 0.42) continue
      g.pen([[x, y], [x + 6 + Rg() * 10, y]], { ink: 'white', w: 3, p: 1, hand: 0, seed: i, boil: 0 })
    }
  })
  const reeds = S.layer('reeds', { rho: 1.11 })
  for (let i = 0; i < 17; i++) {
    const t = i / 17
    const x = -380 + t * 770 + (R() - 0.5) * 16
    if (Math.abs(x) < 100) continue
    const far = R() < 0.5
    horsetail(reeds, x, far ? 122 + R() * 6 : 196 + R() * 10 - Math.abs(x) * 0.03, far ? 26 + 20 * R() : 44 + 34 * R(), { amp: 3, ink: 'blue' })
  }
}

function bank(S) {
  const k = S.layer('bank', { rho: 1.18 })
  const R = rng('bank')
  const top = [
    [-840, 150],
    [-650, 146],
    [-480, 168],
    [-330, 196],
    [-170, 212],
    [0, 216],
    [170, 212],
    [330, 198],
    [480, 172],
    [650, 150],
    [840, 154]
  ]
  const r = ridge(k, top, 980, { colors: [C.moss, C.leaf, C.deep], w: 40, p: 0.95, ps: [0.98, 0.5, 0.32], angle: 4, turn: 8, line: false })
  for (let i = 0; i < 46; i++) {
    const x = -820 + R() * 1640
    const y = heightAt(r.top, x) + 16 + R() * 120
    k.wax([[x - 16 - R() * 34, y], [x, y + (R() - 0.5) * 5], [x + 16 + R() * 34, y]], { color: R.pick([C.deep, C.pine, C.leaf, C.butter]), w: 6 + R() * 8, p: 0.5 + 0.3 * R() })
  }
  const edge = spline(top, false, 14)
  for (let i = 0; i < edge.length - 3; i += 3) if (R() < 0.7) k.wax([edge[i], edge[i + 1], edge[i + 2]].map((p) => [p[0], p[1] + 3]), { color: C.butter, w: 5, p: 0.75, hand: 0.6 })
  grassLine(k, top, { h: 13, density: 0.9, colors: [C.leaf, C.deep, C.butter], pen: 'blue' })
  for (let i = 0; i < 22; i++) {
    const x = -800 + i * 76 + (R() - 0.5) * 44
    if (Math.abs(x) < 190) continue
    const y = heightAt(r.top, x) + 26 + R() * 50
    const s = 0.4 + 0.25 * R()
    if (R() < 0.75) fern(k, x, y, s, { zig: R() < 0.35, amp: 4, colors: [C.deep, C.leaf] })
    else horsetail(k, x, y, 50 + 40 * R())
  }
  cycad(k, -452, 268, 0.9)
  cycad(k, 470, 262, 0.78)
  cycad(k, -700, 250, 0.9)
  cycad(k, 690, 252, 0.85)
  treeFern(k, 590, 290, 230, { lean: -0.12 })
  treeFern(k, -600, 296, 250, { lean: 0.1 })
}

function clearing(S) {
  const k = S.layer('clearing', { rho: 1.3 })
  const R = rng('clearing')
  const top = [
    [-880, 262],
    [-640, 252],
    [-420, 262],
    [-240, 246],
    [-80, 238],
    [100, 240],
    [260, 250],
    [430, 264],
    [650, 254],
    [880, 264]
  ]
  const r = ridge(k, top, 1000, { colors: [C.sand, C.clay, C.umber], w: 40, p: 0.98, ps: [1.0, 0.36, 0.22], angle: -3, turn: 7, line: false })
  for (let i = 0; i < 64; i++) {
    const x = -860 + R() * 1720
    const y = heightAt(r.top, x) + 12 + R() * 620
    k.wax([[x - 18 - R() * 40, y], [x, y + (R() - 0.5) * 6], [x + 18 + R() * 40, y]], { color: R.pick([C.clay, C.umber, C.ivory, C.peach]), w: 6 + R() * 8, p: 0.42 + 0.3 * R() })
  }
  const edge = spline(top, false, 14)
  for (let i = 0; i < edge.length - 3; i += 3) if (R() < 0.6) k.wax([edge[i], edge[i + 1], edge[i + 2]].map((p) => [p[0], p[1] + 3]), { color: C.butter, w: 5, p: 0.8, hand: 0.6 })
  grassLine(k, top, { h: 17, density: 0.8, colors: [C.leaf, C.deep, C.moss], pen: 'blue', w: 4.5 })
  pebbles(k, [[-300, 300], [-150, 300], [-150, 330], [-300, 330]], { n: 5, r: 6, ink: 'sepia' })
  pebbles(k, [[180, 296], [300, 296], [300, 330], [180, 330]], { n: 5, r: 6, ink: 'sepia' })
  pebbles(k, [[-520, 340], [520, 340], [520, 620], [-520, 620]], { n: 16, r: 8, ink: 'sepia' })
  for (let i = 0; i < 9; i++) {
    const x = -250 + R() * 500
    const y = 350 + R() * 190
    if (R() < 0.5) fern(k, x, y, 0.5 + 0.3 * R(), { amp: 4, colors: [C.deep, C.leaf], n: 6 })
    else horsetail(k, x, y, 40 + 30 * R())
  }
  for (let i = 0; i < 9; i++) {
    const x = 190 - i * 34 + (i % 2) * 12
    const y = 330 + i * 26
    for (const a of [-0.55, 0, 0.55]) k.pen([[x, y], [x + Math.cos(a + 2.2) * 9, y + Math.sin(a + 2.2) * 7]], { ink: 'sepia', w: 2.4, p: 0.6, hand: 0 })
  }
  for (let i = 0; i < 6; i++) {
    const x = 150 + i * 26
    const y = 300 + i * 9 + (i % 2) * 6
    for (const a of [-0.5, 0, 0.5]) k.pen([[x, y], [x + Math.cos(a - 0.3) * 8, y + Math.sin(a - 0.3) * 6]], { ink: 'sepia', w: 2.2, p: 0.55, hand: 0 })
  }
  for (let i = 0; i < 14; i++) {
    const x = -840 + i * 124 + (R() - 0.5) * 50
    if (Math.abs(x + 20) < 220) continue
    const y = heightAt(r.top, x) + 14 + R() * 18
    if (R() < 0.6) fern(k, x, y, 0.62 + 0.3 * R(), { amp: 5, colors: [C.deep, C.pine, C.leaf] })
    else fiddlehead(k, x, y, 44 + 36 * R())
  }
  k.scribble(ellipse(NEST[0] + 6, NEST[1] + 10, 124, 26, 24), { color: C.umber, w: 16, p: 0.5, angle: 3, register: 0.2 })
  k.hatch(ellipse(NEST[0] + 30, NEST[1] + 16, 110, 16, 20), { angle: 12, gap: 5, p: 0.4, w: 2.2, ink: 'blue', len: 40 })
  k.scribble(ellipse(NEST[0], NEST[1] - 8, 100, 24, 24), { color: C.bark, w: 14, p: 0.95, angle: 6, register: 0.2 })
  twigs(k, NEST[0], NEST[1] - 10, 104, 26, Math.PI, TAU, 70, R)
  egg(k, NEST[0] - 58, NEST[1] - 12, 40, 52, { tilt: -0.16 })
  egg(k, NEST[0] - 14, NEST[1] - 16, 42, 54, { tilt: 0.06 })
  egg(k, NEST[0] - 36, NEST[1] + 2, 40, 52, { tilt: 0.2 })
  const inside = eggShape(HERO[0], HERO[1], 52, 66, 0.05)
  coat(k, inside, { color: C.bark, w: 12, angle: 10 })
  tint(k, eggShape(HERO[0], HERO[1] - 30, 40, 30, 0.05), C.black, { w: 9, p: 0.6 })
  return r
}

function shell(S) {
  const k = S.layer('shell', { rho: 1.3 })
  const R = rng('shell')
  const [x, y] = HERO
  const w = 52
  const h = 66
  const full = eggShape(x, y, w, h, 0.05, 30)
  const cut = y - h * 0.56
  const lower = full.filter((p) => p[1] > cut)
  lower.sort((a, b) => Math.atan2(a[1] - (y - h / 2), a[0] - x) - Math.atan2(b[1] - (y - h / 2), b[0] - x))
  const zig = []
  const n = 7
  for (let i = 0; i <= n; i++) {
    const t = i / n
    zig.push([x + w * 0.5 - t * w, cut + (i % 2 ? -9 : 4) + (R() - 0.5) * 4])
  }
  const front = [...lower.filter((p) => p[1] > cut + 2), ...zig.slice().reverse()]
  const fr = eggShape(x, y, w, h, 0.05, 30)
    .filter((p) => p[1] > cut - 2)
  const left = fr.filter((p) => p[0] < x).sort((a, b) => a[1] - b[1])
  const right = fr.filter((p) => p[0] >= x).sort((a, b) => b[1] - a[1])
  const poly = [...zig.slice().reverse(), ...left, ...right]
  coat(k, poly, { color: C.ivory, w: 14, angle: 20 })
  tint(k, eggShape(x - 4, y + 1, w * 0.86, h * 0.5, 0.05), C.sand, { w: 10, p: 0.5, angle: 8 })
  k.pen([...left, ...right], { ink: 'blue', p: 0.6, w: 2.5 })
  k.pen(zig, { ink: 'blue', p: 0.64, w: 2.5, hand: 0.4 })
  k.pen([zig[3], [x - 3, cut + 16], [x + 5, cut + 24], [x + 1, cut + 34]], { ink: 'blue', p: 0.55, w: 2.6, hand: 0.4 })
  k.pen([[x + 5, cut + 24], [x + 13, cut + 28]], { ink: 'blue', p: 0.5, w: 2.4, hand: 0.4 })
  k.hatch(eggShape(x - 8, y - 2, w * 0.5, h * 0.36, 0.05), { angle: 64, gap: 5, p: 0.36, w: 2.1, ink: 'light', len: 26 })
  for (let i = 0; i < 6; i++) k.dot(x - 16 + R() * 34, y - 8 - R() * 20, 1 + R(), { ink: R() < 0.5 ? 'sepia' : 'blue' })
  const chip = [[x + 44, y + 4], [x + 56, y - 2], [x + 62, y + 6], [x + 52, y + 10]]
  coat(k, chip, { color: C.ivory, w: 6 })
  k.pen(chip, { closed: true, ink: 'blue', p: 0.6, w: 2.6 })
  const chip2 = [[x - 46, y + 10], [x - 38, y + 4], [x - 32, y + 12]]
  coat(k, chip2, { color: C.ivory, w: 5 })
  k.pen(chip2, { closed: true, ink: 'blue', p: 0.6, w: 2.6 })
  twigs(k, NEST[0], NEST[1] - 4, 106, 26, 0.08, Math.PI - 0.08, 80, R, { len: 28 })
  egg(k, NEST[0] - 86, NEST[1] + 14, 30, 38, { tilt: -0.5, speckles: 6 })
}

function front(S) {
  const k = S.layer('front', { rho: 1.55 })
  const R = rng('front')
  const dark = [C.pine, C.deep]
  for (const side of [-1, 1]) {
    fern(k, side * 520, 400, 1.5, { amp: 7, spread: 2.4, colors: dark, lean: -side * 0.25 })
    fern(k, side * 400, 470, 1.2, { amp: 7, colors: [C.deep, C.leaf], lean: -side * 0.2 })
    fern(k, side * 640, 520, 2.0, { amp: 8, colors: dark, lean: -side * 0.3 })
    fern(k, side * 300, 600, 1.5, { amp: 7, colors: dark })
    fern(k, side * 480, 700, 2.2, { amp: 8, colors: dark })
    fern(k, side * 180, 760, 1.7, { amp: 7, colors: [C.deep, C.pine] })
    fern(k, side * 700, 820, 2.6, { amp: 8, colors: dark })
    fern(k, side * 330, 900, 2.3, { amp: 8, colors: dark })
    fiddlehead(k, side * 240, 470, 70, { dir: -side })
    fiddlehead(k, side * 262, 480, 50, { dir: -side })
  }
  fern(k, 20, 900, 2.6, { amp: 8, colors: dark })
  fern(k, -60, 660, 1.4, { amp: 7, colors: [C.deep, C.leaf] })
  for (let i = 0; i < 10; i++) {
    const x = -200 + i * 44 + (R() - 0.5) * 20
    fiddlehead(k, x, 560 + R() * 30, 30 + R() * 34)
  }
}

export default {
  id: 'hatch',
  ma: 231,
  ratio: 5,
  center: [0, 30],
  alt: 'Dawn, 231 million years ago. The sun rises over a lake ringed with ferns and monkey puzzle trees. In a nest on the bank the first small dinosaurs are hatching, and one of them is watching a dragonfly.',
  portal: { at: SUN, hole },
  build(S) {
    sky(S)
    S.portal()
    sunLayers(S)
    farRidges(S)
    smoke(S)
    forest(S)
    water(S)
    bank(S)
    clearing(S)
    const peek = hatchling(S, 'peeker', { s: 0.8, rho: 1.3, headOnly: true, x: HERO[0] - 46, y: HERO[1] + 16 })
    shell(S)
    const fly = dragonfly(S, 'dragonfly', { rho: 1.3, s: 0.95, center: [70, 176], rx: 150, ry: 34, period: 11 })
    const pip = hatchling(S, 'pip', { s: 1, rho: 1.3, x: 148, y: 276, flip: true, cap: false, colors: { back: C.teal, stripe: C.navy } })
    const act = { duck: 0, sneezeAt: -100, seen: -1 }
    S.tick((t, env) => {
      fly.fly(t)
      const target = env.pointing ? env.pointer : fly.pos
      const near = (p, r) => Math.hypot(env.pointer[0] - p[0], env.pointer[1] - p[1]) < r
      if (env.poke && env.poke.age >= 0 && env.poke.age < 0.2 && env.poke.age !== act.seen && Math.hypot(env.poke.x - 140, env.poke.y - 230) < 90) act.sneezeAt = t - env.poke.age
      const shy = env.pointing && near([HERO[0], HERO[1] - 50], 70) ? 1 : 0
      act.duck += (shy - act.duck) * 0.12
      const cyc = (t % 13) / 13
      const up = smooth(0.06, 0.2, cyc) * (1 - smooth(0.78, 0.9, cyc)) * (1 - act.duck)
      const sn = sneeze((cyc - 0.44) / 0.1)
      peek.pose(t, { dy: (1 - up) * 34, tilt: -0.12 + 0.1 * Math.sin(t * 0.8), look: target, ...(sn ?? {}) })
      const c2 = ((t + 5) % 9) / 9
      const hop = c2 > 0.7 && c2 < 0.82 ? Math.sin(((c2 - 0.7) / 0.12) * Math.PI) : 0
      const crouch = smooth(0.58, 0.7, c2) * (1 - smooth(0.7, 0.74, c2))
      const dx = pip.state.x - target[0]
      const poked = sneeze((t - act.sneezeAt) / 1.1)
      pip.pose(t, {
        look: target,
        tilt: clamp((target[1] - 200) * 0.004, -0.3, 0.2) * -1,
        nod: -0.1 + 0.08 * Math.sin(t * 1.7),
        wag: crouch + hop,
        crouch,
        bob: hop * 16,
        squash: 1 - crouch * 0.12 + hop * 0.08,
        step: { N: hop * 6, F: hop * 4 },
        arms: -hop * 0.8,
        jaw: hop * 0.6 + 0.1 * Math.max(0, Math.sin(t * 0.9)),
        lean: clamp(-dx * 0.0006, -0.12, 0.12),
        ...(poked ?? {})
      })
    })
    front(S)
  }
}
