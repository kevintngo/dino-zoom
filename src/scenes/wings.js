import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth, ease } from '../engine/rng.js'
import { ellipse, dense, blob, arc, spline, inside } from '../engine/geom.js'
import { lay, glow, bands, streak, spiral, contour } from '../kit/paint.js'
import { coat, tint, shrink } from '../kit/beast.js'
import { AT, hole, waveBody, waveFoam, waveVeil, waveRim, waveSpray, barrelInside } from '../kit/wings-wave.js'
import { flyer, perched, chick } from '../kit/wings-pteranodon.js'
import { mosasaur } from '../kit/wings-mosasaur.js'
import { dragonfly } from '../kit/bugs.js'

const H = -20
const SUN = [-270, -24]
const SR = 40
const YW = 34

function sky(S) {
  const k = S.layer('sky', { rho: 0.2 })
  bands(k, -860, 860, [
    { y0: -900, y1: -620, color: C.dusk, w: 70, p: 0.65 },
    { y0: -660, y1: -470, color: C.rose, w: 64, p: 0.75 },
    { y0: -500, y1: -260, color: C.peach, w: 60, p: 0.9 },
    { y0: -290, y1: -110, color: C.peach, w: 54, p: 0.95 },
    { y0: -130, y1: 30, color: C.butter, w: 44, p: 0.9 },
    { y0: 20, y1: 880, color: C.lagoon, w: 60, p: 0.6 }
  ])
  glow(
    k,
    SUN[0],
    SUN[1],
    [
      { r: 44, color: C.ivory, p: 1 },
      { r: 90, color: C.butter, p: 0.95 },
      { r: 180, color: C.butter, p: 0.8 },
      { r: 300, color: C.peach, p: 0.7 },
      { r: 460, color: C.peach, p: 0.6 },
      { r: 620, color: C.rose, p: 0.6 },
      { r: 820, color: C.rose, p: 0.55 },
      { r: 1000, color: C.dusk, p: 0.5 },
      { r: 1200, color: C.dusk, p: 0.6 }
    ],
    { a0: Math.PI - 0.05, a1: TAU + 0.05, r0: 40, r1: 1250, w: 30, squash: 0.5, len: 230, mix: 70, pitch: 0.6 }
  )
  glow(k, SUN[0], SUN[1], [{ r: 50, color: C.marigold, p: 0.45 }, { r: 120, color: C.marigold, p: 0.25 }], { a0: Math.PI - 0.05, a1: TAU + 0.05, r0: 48, r1: 130, w: 14, squash: 0.45, len: 120, pitch: 1.4 })
  k.wax(spiral(SUN[0], SUN[1], SR, 3.2, { inward: true, core: 0.08, start: 0.4 }), { color: C.butter, w: 20, p: 1.1, hand: 1 })
  k.wax(spiral(SUN[0] - 6, SUN[1] - 8, SR * 0.55, 2, { inward: true, core: 0.1, start: 2 }), { color: C.ivory, w: 14, p: 1, hand: 1 })
  k.wax(arc(SUN[0], SUN[1], SR + 2, Math.PI - 0.1, TAU + 0.1, 18), { color: C.marigold, w: 7, p: 0.85, hand: 0.6 })
  const R = rng('wings-sky')
  const deck = (x, y, len, n, top, lit, o = {}) => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5
      const l = len * (0.45 + 0.55 * Math.sin(Math.PI * (0.15 + 0.7 * t))) * (0.8 + 0.4 * R())
      const xx = x + (R() - 0.5) * len * 0.25
      const yy = y + (t - 0.5) * (o.h ?? 30)
      const pts = [[xx - l / 2, yy + 2], [xx - l / 6, yy - 3 - R() * 3], [xx + l / 4, yy - 2], [xx + l / 2, yy + 1]]
      k.wax(pts, { color: top, w: (o.w ?? 12) * (0.7 + 0.5 * R()), p: (o.p ?? 0.8) * (0.8 + 0.3 * R()), hand: 1.2 })
    }
    const l = len * 0.8
    const yb = y + (o.h ?? 30) / 2
    k.wax([[x - l / 2 + 20, yb + 4], [x - l / 4, yb + 8], [x - l / 10, yb + 6]], { color: lit, w: (o.w ?? 12) * 0.45, p: 0.6, hand: 1.4 })
    k.wax([[x + l / 8, yb + 7], [x + l / 3, yb + 4], [x + l / 2 - 10, yb + 6]], { color: lit, w: (o.w ?? 12) * 0.35, p: 0.5, hand: 1.4 })
  }
  deck(-500, -74, 180, 2, C.rose, C.marigold, { h: 8, w: 7, p: 0.55 })
  deck(380, -268, 380, 4, C.rose, C.butter, { h: 26, w: 12, p: 0.75 })
  deck(140, -330, 300, 3, C.rose, C.peach, { h: 20, w: 11, p: 0.6 })
  deck(-470, -300, 300, 3, C.rose, C.butter, { h: 22, w: 11, p: 0.6 })
  deck(60, -470, 520, 4, C.dusk, C.rose, { h: 34, w: 15, p: 0.55 })
  deck(-420, -560, 420, 4, C.dusk, C.rose, { h: 34, w: 15, p: 0.55 })
  deck(420, -640, 440, 4, C.slate, C.rose, { h: 34, w: 16, p: 0.5 })
}

function swellRow(k, R, y, d, x0, x1, o = {}) {
  const w = (o.w0 ?? 4) + d * (o.w1 ?? 16)
  let x = x0 - R() * 120
  const ph = R() * TAU
  const fr = 0.004 + 0.008 * (1 - d)
  const amp = 1.5 + d * 7
  while (x < x1) {
    const len = (200 + 520 * d) * (0.7 + 0.6 * R())
    const pts = []
    for (let j = 0; j <= 8; j++) {
      const xx = x + (len * j) / 8
      pts.push([xx, y + amp * Math.sin(xx * fr + ph)])
    }
    const near = Math.abs(x + len / 2 - SUN[0]) < 90 + d * 160
    k.wax(pts.map((p) => [p[0], p[1] + w * 0.4]), { color: R() < (o.navy ?? 0.3) ? C.navy : C.teal, w: w * 1.3, p: 0.3 + 0.2 * R(), hand: 1 })
    if (R() < (o.lit ?? 0.7)) {
      const a = 1 + Math.floor(R() * 3)
      const col = near ? R.pick([C.butter, C.marigold, C.peach]) : R.pick(o.lights ?? [C.lagoon, C.lagoon, C.mist, C.peach, C.rose])
      k.wax(pts.slice(a, a + 3 + Math.floor(R() * 3)).map((p) => [p[0], p[1] - w * 0.3]), { color: col, w: Math.max(2.6, w * 0.32), p: 0.6 + 0.3 * R(), hand: 0.9 })
    }
    x += len + 40 + R() * 200
  }
}

function lightPath(k, R, y0, y1, n, o = {}) {
  for (let i = 0; i < n; i++) {
    const u = (i + R() * 0.6) / n
    const y = lerp(y0, y1, Math.pow(u, 1.4))
    const d = clamp((y - H) / 420)
    const half = 14 + d * 170
    const cx = SUN[0] + (R() - 0.5) * half * 0.3
    if (i % 2 === 0) k.wax([[cx - half * 0.6, y + 2], [cx, y], [cx + half * 0.6, y + 2]], { color: R() < 0.5 ? C.peach : C.butter, w: 6 + d * 14, p: 0.42, hand: 1.2 })
    const m = 1 + Math.floor(R() * (2 + d * 4))
    for (let j = 0; j < m; j++) {
      const off = (R() + R() - 1) * half
      const x = cx + off
      const len = (8 + 46 * d) * (0.4 + R()) * (1 - 0.5 * Math.abs(off) / half)
      const yy = y + (R() - 0.5) * (4 + d * 10)
      k.wax([[x - len / 2, yy + 1], [x - len * 0.1, yy - 1 - d], [x + len / 2, yy + 1]], { color: Math.abs(off) < half * 0.3 ? R.pick([C.ivory, C.butter, C.butter]) : R.pick([C.marigold, C.butter, C.peach]), w: 2.4 + d * 5, p: 0.85 + 0.25 * R(), hand: 0.9 })
    }
  }
}

function seaFar(S) {
  const k = S.layer('seaA', { rho: 0.5 })
  const R = rng('wings-seaA')
  const sea = [[-880, H], [880, H], [880, 520], [-880, 520]]
  lay(k, sea, [C.lagoon, C.teal], { w: 26, p: 0.98, ps: [1, 0.5], angle: 2, turn: 3, register: 0.3, cover: [1, 0.7] })
  k.scribble([[-880, 30], [880, 30], [880, 520], [-880, 520]], { color: C.teal, w: 30, p: 0.6, angle: -2, register: 0.4 })
  k.scribble([[-880, H], [880, H], [880, H + 12], [-880, H + 12]], { color: C.mist, w: 9, p: 0.9, angle: 0, register: 0.1 })
  k.scribble([[-520, H + 1], [-20, H + 1], [-20, H + 16], [-520, H + 16]], { color: C.peach, w: 9, p: 0.6, angle: 0, register: 0.2 })
  k.wax([[-360, H + 2], [-270, H + 1], [-180, H + 2]], { color: C.ivory, w: 5, p: 1, hand: 0.5 })
  for (let i = 0; i < 6; i++) {
    const d = Math.pow((i + 1) / 7, 1.5)
    swellRow(k, R, H + 10 + d * 90, d * 0.35, -880, 880, { w0: 3, w1: 12, navy: 0.1 })
  }
  lightPath(k, R, H + 2, 80, 16)
  const far = [
    [[-596, -14], [-594, -50], [-588, -64], [-574, -70], [-564, -62], [-562, -14]],
    [[-548, -14], [-546, -34], [-540, -42], [-532, -38], [-528, -14]]
  ]
  for (const f of far) {
    const poly = dense(f, true, 4)
    coat(k, poly, { color: C.mist, w: 7, angle: 84 })
    tint(k, poly, C.dusk, { w: 6, p: 0.45, angle: -76 })
    tint(k, dense(f.slice(0, 4).concat([[f[2][0] + 3, -14]]), true, 4), C.peach, { w: 4, p: 0.5, angle: 84 })
    k.wax([[f[0][0] - 6, -13], [f[f.length - 1][0] + 6, -13]], { color: C.ivory, w: 3, p: 0.8, hand: 0.4 })
  }
}

function stacks(S) {
  const { ink: k, rig } = S.puppet('stacks', { rho: 0.6 })
  rig.bone('still', { parent: null })
  const R = rng('wings-stacks')
  k.bind(rig.rigid('still'), () => rocks(k, R))
  const chicks = [
    chick(k, rig, 'a', 228, -106, 0.8, { flip: false }),
    chick(k, rig, 'b', 242, -105, 0.72, { flip: true }),
    chick(k, rig, 'c', 240, -192, 0.74, { flip: true }),
    chick(k, rig, 'd', 298, -241, 0.7, { flip: false })
  ]
  return { rig, chicks }
}

function stack(k, R, pts, o = {}) {
  const poly = dense(pts, true, 6)
  const [x0, x1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))]
  const top = Math.min(...pts.map((p) => p[1]))
  const split = lerp(x0, x1, o.split ?? 0.42)
  coat(k, poly, { color: o.base ?? C.slate, w: o.w ?? 18, angle: 84 })
  tint(k, poly, o.shade ?? C.dusk, { w: (o.w ?? 18) * 0.7, p: 0.65, angle: -74, register: 0.1 })
  const lit = poly.filter((p) => p[0] < split + (p[1] - top) * 0.05)
  if (lit.length > 3) {
    const litPoly = [...lit, [split, -8], [split - 10, top + 20]]
    tint(k, dense(litPoly, true, 6), o.lit ?? C.clay, { w: (o.w ?? 18) * 0.6, p: 0.8, angle: 86, register: 0.05 })
    tint(k, dense(litPoly, true, 6), o.lit2 ?? C.peach, { w: (o.w ?? 18) * 0.4, p: 0.6, angle: 80, register: 0.05, coverage: 0.7 })
  }
  const shadow = poly.filter((p) => p[0] > split + 6)
  if (shadow.length > 3 && o.hatch !== false) {
    const sp = dense([...shadow, [split + 8, -8], [split + 8, top + 10]], true, 6)
    tint(k, sp, o.deep ?? C.slate, { w: (o.w ?? 18) * 0.5, p: 0.55, angle: 80, register: 0.1, coverage: 0.8 })
    k.hatch(sp, { angle: 78, gap: 12, p: 0.28, w: 2, ink: 'light', len: 60, coverage: 0.45 })
  }
  for (let y = top + 26; y < -14; y += 26 + R() * 20) {
    let x = x0 + 14 + R() * 8
    while (x < split + 4) {
      const len = 14 + R() * 30
      if (inside(poly, x - 4, y) && inside(poly, x + len + 4, y)) k.wax([[x, y + (R() - 0.5) * 3], [x + len, y + 2 + (R() - 0.5) * 3]], { color: R() < 0.6 ? C.umber : C.bark, w: 3.4, p: 0.4 + 0.2 * R(), hand: 0.5 })
      x += len + 10 + R() * 24
    }
  }
  if (o.cracks) for (const c of o.cracks) k.pen(c, { ink: 'blue', w: 2.2, p: 0.45, hand: 0.6 })
  k.pen(pts.filter((p) => p[0] < split + 20 || p[1] < top + 16), { ink: o.ink ?? 'blue', w: 2.4, p: 0.5, hand: 0.8 })
  k.wax([[x0 - 10, -9], [lerp(x0, x1, 0.5), -6], [x1 + 10, -9]], { color: C.ivory, w: 5, p: 0.95, hand: 0.6 })
  k.wax([[x0 - 4, -14], [x0 + 10, -12]], { color: C.ivory, w: 3, p: 0.8, hand: 0.4 })
}

function rocks(k, R) {
  stack(k, R, [[520, -8], [524, -46], [534, -64], [548, -68], [558, -54], [562, -8]], { base: C.mist, shade: C.dusk, lit: C.peach, lit2: C.rose, w: 10, hatch: false, ink: 'light' })
  stack(k, R, [[412, -8], [416, -70], [422, -126], [430, -156], [448, -168], [464, -158], [470, -118], [476, -56], [482, -8]], { base: C.dusk, shade: C.slate, lit: C.rose, lit2: C.peach, w: 14, split: 0.38, ink: 'light' })
  const MAIN = [[204, -8], [210, -50], [205, -94], [222, -104], [228, -146], [219, -180], [236, -190], [240, -222], [252, -236], [286, -241], [322, -237], [340, -226], [345, -196], [358, -188], [361, -140], [372, -96], [368, -50], [382, -8]]
  stack(k, R, MAIN, { split: 0.4, cracks: [[[246, -214], [250, -180], [246, -150]], [[266, -120], [262, -80], [268, -40]], [[300, -200], [304, -160]]] })
  for (let i = 0; i < 16; i++) {
    const x = 254 + i * 5.6 + (R() - 0.5) * 3
    const y = -238 - (i % 3) * 1.5
    k.wax([[x, y + 2], [x + (R() - 0.5) * 4, y - 5 - R() * 5]], { color: R() < 0.5 ? C.deep : C.moss, w: 3, p: 0.9, hand: 0.3 })
  }
  for (const [x, y, w] of [[226, -104, 34], [238, -190, 26]]) {
    k.scribble([[x - w / 2 - 4, y - 2], [x + w / 2, y - 2], [x + w / 2 - 4, y + 7], [x - w / 2, y + 7]], { color: C.bark, w: 5, p: 0.9, angle: 0, register: 0 })
    k.wax([[x - w / 2 - 6, y - 3], [x + w / 2 + 2, y - 4]], { color: C.peach, w: 4, p: 0.9, hand: 0.4 })
    k.pen([[x - w / 2 - 6, y - 2], [x + w / 2 + 2, y - 3]], { ink: 'blue', w: 2.2, p: 0.55, hand: 0.5 })
    k.hatch([[x - w / 2, y + 2], [x + w / 2, y + 2], [x + w / 2 - 6, y + 14], [x - w / 2 + 4, y + 14]], { angle: 20, gap: 4, p: 0.45, w: 2, ink: 'blue', len: 20 })
    k.wax([[x - 6, y + 6], [x - 5, y + 22 + R() * 10]], { color: C.ivory, w: 3, p: 0.8, hand: 0.3 })
    k.wax([[x + 4, y + 6], [x + 5, y + 16 + R() * 8]], { color: C.ivory, w: 2.6, p: 0.7, hand: 0.3 })
  }
  for (const [x, y, w] of [[232, -105, 24], [240, -191, 18], [298, -240, 22]]) {
    k.wax([[x - w / 2, y], [x, y + 3], [x + w / 2, y]], { color: C.umber, w: 5, p: 0.95, hand: 0.4 })
    k.pen([[x - w / 2, y], [x - 2, y + 4], [x + w / 2, y - 1]], { ink: 'sepia', w: 2, p: 0.6, hand: 0.6 })
  }
  perched(k, 262, -238, 0.8, { flip: false })
  perched(k, 338, -233, 0.74, { flip: true })
  perched(k, 452, -167, 0.56, { flip: true })
  perched(k, 208, -105, 0.66, { flip: false })
}

function seaNear(S) {
  const k = S.layer('seaB', { rho: 0.7 })
  const R = rng('wings-seaB')
  const top = []
  for (let x = -900; x <= 900; x += 30) top.push([x, YW + 5 * Math.sin(x * 0.012 + 1) + 3 * Math.sin(x * 0.031)])
  const poly = [...top, [900, 700], [-900, 700]]
  lay(k, poly, [C.teal, C.lagoon], { w: 28, p: 0.98, ps: [1, 0.4], angle: 3, turn: 4, register: 0.3, cover: [1, 0.6] })
  k.scribble([[-900, 190], [900, 170], [900, 700], [-900, 700]], { color: C.navy, w: 36, p: 0.38, angle: -3, register: 0.5 })
  k.wax(top, { color: C.lagoon, w: 8, p: 0.9, hand: 0.6 })
  k.wax(top.map((p) => [p[0], p[1] - 3]), { color: C.mist, w: 4, p: 0.7, hand: 0.6 })
  for (let i = 0; i < 7; i++) {
    const d = Math.pow((i + 0.6) / 7, 1.3)
    swellRow(k, R, YW + 18 + d * 300, 0.35 + d * 0.65, -900, 900, { w0: 5, w1: 16, navy: 0.12, lit: 0.85, lights: [C.lagoon, C.mist, C.peach, C.rose, C.rose] })
  }
  lightPath(k, R, YW + 6, 420, 34)
}

function front(S) {
  const { ink: k, rig } = S.puppet('front', { rho: 1.2 })
  rig.bone('still', { parent: null })
  const R = rng('wings-front')
  k.bind(rig.rigid('still'), () => {
    const top = []
    for (let x = -900; x <= 900; x += 40) top.push([x, 268 + 12 * Math.sin(x * 0.008 + 0.6) + 5 * Math.sin(x * 0.03)])
    const poly = [...top, [900, 900], [-900, 900]]
    lay(k, poly, [C.teal, C.lagoon], { w: 34, p: 1, ps: [1, 0.45], angle: 2, turn: 5, register: 0.3, cover: [1, 0.7] })
    k.scribble([[-900, 470], [900, 450], [900, 900], [-900, 900]], { color: C.navy, w: 44, p: 0.6, angle: -2, register: 0.5 })
    k.wax(top, { color: C.lagoon, w: 9, p: 0.85, hand: 0.8 })
    const crest = []
    for (let x = -900; x <= 900; x += 30) crest.push([x, 400 - 40 * Math.exp(-Math.pow((x - 120) / 360, 2)) + 8 * Math.sin(x * 0.012)])
    k.scribble([...crest, [900, 470], [-900, 470]], { color: C.teal, w: 30, p: 0.85, angle: 4, register: 0.3 })
    k.wax(crest, { color: C.lagoon, w: 14, p: 0.85, hand: 1 })
    k.wax(crest.map((p) => [p[0], p[1] - 6]), { color: C.mist, w: 6, p: 0.8, hand: 1 })
    for (let i = 0; i < 4; i++) {
      const d = (i + 0.5) / 4
      swellRow(k, R, 290 + d * 90, 0.8, -900, 900, { w0: 8, w1: 8, navy: 0.2, lights: [C.rose, C.peach, C.lagoon, C.mist] })
    }
    for (let i = 0; i < 3; i++) swellRow(k, R, 500 + i * 110, 1.2, -900, 900, { w0: 16, w1: 8, navy: 0.6, lights: [C.rose, C.dusk, C.lagoon] })
    foamNet(k, R, 160, 296, 760, 320, 0.55)
    for (let i = 0; i < 10; i++) {
      const x = -880 + R() * 1760
      const y = 300 + R() * 520
      k.pen([[x, y], [x + 10 + R() * 30, y + (R() - 0.5) * 2]], { ink: 'light', w: 2.2, p: 0.45, hand: 0.4 })
    }
    lightPath(k, R, 290, 600, 8)
  })
  const birds = [hesperornis(k, rig, 'a', -238, 258, 1.25, { flip: false }), hesperornis(k, rig, 'b', -170, 274, 1.1, { flip: true })]
  return { rig, birds }
}

function foamNet(k, R, cx, y0, halfW, depth, density) {
  const rows = 8
  for (let r = 0; r < rows; r++) {
    const f = r / (rows - 1)
    const y = y0 + Math.pow(f, 1.25) * depth + (R() - 0.5) * 10
    const lam = 50 + 90 * f
    const amp = 2 + 5 * f
    const ph = R() * TAU
    let x = cx - halfW * (0.4 + 0.6 * f) + R() * 60
    const end = cx + halfW * (0.4 + 0.6 * f)
    while (x < end) {
      const len = (60 + 160 * f) * (0.6 + 0.8 * R())
      if (R() < density) {
        const pts = []
        const f1 = 0.5 + R()
        const f2 = 1.7 + R() * 1.3
        for (let q = 0; q <= 8; q++) {
          const xx = x + (len * q) / 8
          const env = Math.sin((Math.PI * q) / 8)
          pts.push([xx, y + amp * env * (0.7 * Math.sin((xx / lam) * TAU * f1 + ph) + 0.4 * Math.sin((xx / lam) * TAU * f2 + ph * 2)) + (R() - 0.5) * 3])
        }
        const w = 2.2 + 1.4 * f
        const cut = 2 + Math.floor(R() * 4)
        k.wax(pts.slice(0, cut + 1), { color: R() < 0.7 ? C.ivory : C.mist, w, p: 0.55 + 0.3 * R(), hand: 1.2 })
        k.wax(pts.slice(cut + 1), { color: R() < 0.6 ? C.ivory : C.mist, w: w * 0.85, p: 0.5 + 0.3 * R(), hand: 1.2 })
        for (let q = 0; q < 3; q++) if (R() < 0.5) k.dot(x + R() * len, y + (R() - 0.5) * 10, 1.2 + f * 1.4, { ink: R() < 0.5 ? 'white' : 'light' })
      }
      x += len + 30 + R() * (60 + 80 * f)
    }
  }
}

function hesperornis(k, rig, tag, x, y, s, o = {}) {
  const f = o.flip ? -1 : 1
  const P = (p) => [x + p[0] * s * f, y + p[1] * s]
  const PP = (pts) => pts.map(P)
  rig.bone(`hb${tag}`, { parent: null, at: P([0, 0]) })
  rig.bone(`hh${tag}`, { parent: `hb${tag}`, at: P([12, -4]) })
  k.bind(rig.rigid(`hb${tag}`), () => {
    const body = dense(PP([[-20, 2], [-16, -5], [-4, -9], [10, -8], [16, -2], [12, 3], [-6, 4]]), true, 3)
    coat(k, body, { color: C.slate, w: 4, angle: 10 })
    tint(k, dense(PP([[-18, 0], [-14, -5], [-2, -8], [8, -7], [2, -3], [-10, -1]]), true, 3), C.navy, { w: 3.4, p: 0.8, angle: 6, register: 0 })
    k.pen(dense(PP([[-20, 2], [-16, -5], [-4, -9], [10, -8], [16, -2]]), false, 3), { ink: 'night', w: 2.2, p: 0.6 })
    k.wax(PP([[-26, 4], [-6, 6], [20, 4]]), { color: C.ivory, w: 3, p: 0.9, hand: 0.5 })
    k.wax(PP([[-30, 7], [0, 9], [26, 7]]), { color: C.butter, w: 2.6, p: 0.8, hand: 0.5 })
  })
  k.bind(rig.rigid(`hh${tag}`), () => {
    k.wax(PP([[12, -4], [15, -14], [17, -24]]), { color: C.slate, w: 5.6 * s, p: 1.1, hand: 0.3 })
    k.wax(PP([[15, -6], [18, -14], [19, -22]]), { color: C.ivory, w: 2.6 * s, p: 1, hand: 0.3 })
    const head = dense(PP([[14, -24], [18, -29], [23, -28], [36, -25.5], [23, -23], [17, -21]]), true, 2.5)
    coat(k, head, { color: C.slate, w: 3, angle: 10 })
    k.pen(head, { closed: true, ink: 'night', w: 2.1, p: 0.6 })
    k.pen(PP([[11, -6], [14, -14], [15, -22]]), { ink: 'night', w: 2.1, p: 0.55 })
    for (const tx of [26, 30]) k.pen(PP([[tx, -24.6], [tx + 0.6, -23.4]]), { ink: 'white', w: 2, p: 0.9, hand: 0 })
    k.dot(...P([20, -26.5]), 1.2, { ink: 'white' })
  })
  return {
    pose(t, dip) {
      const bob = Math.sin(t * 1.4 + x * 0.02) * 2.4
      rig.set(`hb${tag}`, { ty: bob, rot: 0.04 * Math.sin(t * 1.4 + x * 0.02 + 1) })
      rig.set(`hh${tag}`, { rot: (dip * 1.1 + 0.05 * Math.sin(t * 0.8 + x)) * f })
    }
  }
}

const LOOP = 12
const MS = 1.84
const RB = 1.35
const AX = [-Math.cos(RB), -Math.sin(RB)]
const WY = 132
const CX = -135
const LC = 6 * MS
const ORIGIN = [CX - AX[0] * LC, WY - AX[1] * LC]
const DEEP = 380
const bez = (a, b, c, d, t) => {
  const u = 1 - t
  return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]
}
const seg = (u, a, b) => clamp((u - a) / (b - a))
const SWOOP = [[-240, -640], [-440, -230], [-380, 82], [-190, 80]]
const AWAY = [[180, -270], [260, -302], [420, -336], [700, -380]]

function heroPath(u) {
  if (u < 3.0) {
    const k = seg(u, 0, 3.0)
    const s = 1 - Math.pow(1 - k, 1.6)
    const p = bez(...SWOOP, s)
    const q = bez(...SWOOP, Math.min(1, s + 0.02))
    const pitch = Math.atan2(q[1] - p[1], q[0] - p[0])
    const fold = smooth(0.1, 0.6, u) * (1 - smooth(1.3, 2.0, u))
    const flap = u > 1.8 && u < 2.5 ? Math.sin((u - 1.8) * 2 * TAU) * 0.8 : -0.12
    const head = 0.35 * smooth(2.45, 2.7, u) * (1 - smooth(2.85, 3.0, u))
    return { x: p[0], y: p[1], rot: clamp(pitch, -0.5, 1.1) * 0.7 * (1 - smooth(1.8, 2.5, u)), fold: fold * 0.85, flap, head, droop: 0.14 * smooth(2.4, 2.8, u) }
  }
  if (u < 3.9) {
    const k = seg(u, 3.0, 3.9)
    const e = ease.sine(seg(k, 0, 0.5))
    return { x: SWOOP[3][0] + 150 * k + 220 * k * k, y: SWOOP[3][1] - 350 * e, rot: -0.45 * ease.out(seg(u, 3.05, 3.25)), fold: 0, flap: -0.3 * Math.sin(Math.PI * k) + 0.45 * Math.sin((u - 3.55) * 3 * TAU) * smooth(3.55, 3.75, u), head: 0.55 * smooth(3.1, 3.3, u), droop: -0.12 }
  }
  if (u < 9.2) {
    const k = seg(u, 3.9, 9.2)
    const p = bez(...AWAY, k)
    const flap = Math.sin((u - 3.9) * 2.3 * TAU) * (0.12 + 0.6 * (1 - smooth(4.1, 4.5, u)))
    return { x: p[0], y: p[1], rot: lerp(-0.45, -0.12, ease.out(seg(u, 3.9, 5.0))), fold: 0, flap, head: 0.6 * (1 - smooth(4.1, 5.0, u)), droop: 0 }
  }
  return { x: 900, y: -300, rot: 0, fold: 0, flap: 0, head: 0 }
}

const along = (d, rot = RB) => ({ x: ORIGIN[0] + AX[0] * d, y: ORIGIN[1] + AX[1] * d, rot })
const HIDE = { ...along(-760), jaw: 0, fins: 0 }
function mosaPath(u) {
  if (u < 1.6 || u > 4.75) return HIDE
  if (u < 3.12) return { ...along(lerp(-760, -DEEP - 40, ease.sine(seg(u, 1.6, 3.12)))), jaw: 0, fins: 0.1 }
  if (u < 3.65) {
    const k = 1 - Math.pow(1 - seg(u, 3.12, 3.52), 1.6)
    return { ...along(lerp(-DEEP - 40, -14, k)), jaw: smooth(3.2, 3.5, u), fins: 0.9 * k }
  }
  if (u < 3.95) {
    const k = seg(u, 3.65, 3.95)
    return { ...along(-14 + 14 * Math.sin(k * Math.PI * 0.5), RB + 0.04 * k), jaw: 1 - smooth(3.84, 3.93, u), fins: 0.9 }
  }
  const k = seg(u, 3.95, 4.75)
  const th = RB + 0.38 * ease.sine(seg(u, 3.95, 4.5))
  const d = -DEEP * 1.25 * ease.in(k)
  return { x: ORIGIN[0] + AX[0] * d, y: ORIGIN[1] + AX[1] * d, rot: th, jaw: 0, fins: 0.9 * (1 - k) }
}

function nearSwell(k) {
  const R = rng('wings-nearswell')
  const top = []
  for (let x = -800; x <= 90; x += 20) top.push([x, WY + 5 - 9 * Math.exp(-Math.pow((x - CX) / 210, 2)) + 3 * Math.sin(x * 0.021 + 1)])
  const poly = [...top, [90, 244], [-470, 244], [-560, 276], [-800, 276]]
  coat(k, dense(poly, true, 12), { color: C.teal, w: 26, angle: 3 })
  k.scribble(dense([...top.map((p) => [p[0], p[1] + 4]), [90, 160], [-800, 160]], true, 12), { color: C.lagoon, w: 24, p: 0.5, angle: -2, register: 0.3 })
  k.scribble([[-800, 190], [90, 178], [90, 244], [-470, 244], [-560, 276], [-800, 276]], { color: C.navy, w: 34, p: 0.42, angle: -3, register: 0.4 })
  for (let i = 0; i < 5; i++) {
    const y = WY + 20 + i * 28 + i * i * 2
    swellRow(k, R, y, 0.35 + ((y - YW - 18) / 300) * 0.65, -800, 90, { w0: 5, w1: 16, navy: 0.12, lit: 0.85, lights: [C.lagoon, C.mist, C.peach, C.rose, C.rose] })
  }
  lightPath(k, R, WY + 10, 268, 16)
  k.wax(top, { color: C.lagoon, w: 8, p: 0.95, hand: 0.6 })
  k.wax(top.map((p) => [p[0], p[1] - 3]), { color: C.mist, w: 4, p: 0.75, hand: 0.6 })
  for (let i = 0; i < 5; i++) {
    const x = -360 + i * 36 + (R() - 0.5) * 14
    k.wax([[x - 14, WY - 1], [x + 14, WY - 2]], { color: i % 2 ? C.butter : C.peach, w: 3.6, p: 0.9, hand: 0.4 })
  }
}

function diverPath(u) {
  if (u < 4) {
    const k = seg(u, 0, 4)
    const p = bez([700, -260], [620, -250], [540, -220], [470, -196], k)
    return { x: p[0], y: p[1], rot: 0.05, flap: Math.sin(u * 1.6 * TAU) * (u < 1.5 ? 0.7 : 0.15), fold: 0, dir: -1 }
  }
  if (u < 8.8) {
    const a = ((u - 4) / 4.8) * TAU * 1.0
    const x = 440 + Math.cos(a) * 44
    const y = -196 + Math.sin(a) * 16
    return { x, y, rot: 0.08 * Math.sin(a), flap: 0.12 * Math.sin(u * 2), fold: 0, dir: Math.sin(a) > 0 ? 1 : -1 }
  }
  if (u < 10.6) {
    const k = seg(u, 8.8, 10.6)
    const p = bez([484, -196], [500, -200], [490, -120], [486, -12], ease.in(k))
    return { x: p[0], y: p[1], rot: lerp(0.1, 1.45, smooth(0, 0.5, k)), flap: 0, fold: smooth(0.05, 0.4, k), dir: 1 }
  }
  return { x: 2000, y: 0, rot: 0, flap: 0, fold: 0, dir: 1 }
}

function staging(S, parts) {
  const { hero, diver, circ, mosa, colony, fly, live, fr, veil } = parts
  const act = { gape: -100 }
  S.tick((t, env) => {
    const u = ((t % LOOP) + LOOP) % LOOP
    const h = heroPath(u)
    hero.pose(h)
    const d = diverPath(u)
    diver.pose(d)
    circ.forEach((c, i) => {
      const per = 9 + i * 2.4
      const a = ((t + i * 3.1) / per) * TAU
      const x = (i ? 560 : 400) + Math.cos(a) * (i ? 40 : 34)
      const y = (i ? -214 : -104) + Math.sin(a) * (i ? 12 : 10)
      c.pose({ x, y, rot: 0.1 * Math.sin(a), flap: Math.sin(t * 3.4 + i) * (Math.sin(a * 2) > 0.7 ? 0.6 : 0.1), dir: Math.sin(a) > 0 ? -1 : 1 })
    })
    const m = mosaPath(u)
    mosa.pose(t, { ...m, flip: true, amp: u > 3 && u < 5 ? 1.6 : 1, beat: u > 3 && u < 5 ? 5 : 2.4, look: [h.x, h.y], arch: u > 3.15 && u < 4 ? -0.3 : 0 })
    live.mp = m
    mosa.rig.solve()
    const sn = mosa.rig.point('head', mosa.snout)
    if (u > 3.8 && u < 3.95) {
      live.jaw[0] = sn[0]
      live.jaw[1] = sn[1]
    }
    live.u = u
    const poke = env.poke
    if (poke && poke.age < 0.15 && Math.hypot(poke.x - 300, poke.y - 140) < 220 && poke.x > 190 && poke.y < -60) act.gape = t - poke.age
    const fuss = Math.exp(-Math.max(0, t - act.gape) * 0.8) * (t >= act.gape ? 1 : 0)
    live.poke = poke && poke.age < 3 && poke.y > YW + 4 && !(poke.x > -40 && poke.x < 360 && poke.y < 230) ? poke : null
    veil.set('turn', { rot: -1.1 * smooth(0, 0.6, env.f ?? 0) + 0.03 * Math.sin(t * 0.7) })
    colony.chicks.forEach((c, i) => {
      const g = Math.max(Math.max(0, Math.sin(t * 1.3 + i * 2.1)) ** 3, fuss)
      const f = Math.sin(t * 9 + i) * Math.max(smooth(0.4, 0.8, Math.sin(t * 0.9 + i * 1.7)), fuss)
      c.pose(g, f, 0.1 * Math.sin(t * 0.7 + i))
    })
    fly.fly(t)
    fr.birds.forEach((b, i) => {
      const c = ((t + i * 4.3) % 9.5) / 9.5
      b.pose(t, smooth(0.62, 0.7, c) * (1 - smooth(0.8, 0.9, c)))
    })
  })
}

function crownStroke(k, x, y, h, lean, w, color, p, seed) {
  const pts = [[x, y], [x + lean * 0.3, y - h * 0.45], [x + lean * 0.8, y - h * 0.85], [x + lean * 1.2, y - h]]
  k.wax(pts, { color, w, p, hand: 0.8, seed, boil: 0.3 })
  return pts[3]
}

function dabs(k, R, n, x, y, o) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (R() - 0.5) * (o.spread ?? 2.4)
    const v = (o.v ?? 120) * (0.35 + 0.8 * R())
    const tau = o.tau
    const px = x + (R() - 0.5) * (o.wide ?? 0) + Math.cos(a) * v * tau * (o.tx ?? 1)
    const py = y + Math.sin(a) * v * tau + (o.g ?? 260) * tau * tau
    const r = (o.r ?? 3) * (0.55 + 0.9 * R())
    if (o.fade != null && o.fade < 0.05) return
    const col = R() < 0.65 ? C.ivory : R() < 0.5 ? C.mist : C.lagoon
    k.wax([[px - r * 0.4, py - r * 0.3], [px + r * 0.4, py + r * 0.3]], { color: col, w: r * 2, p: 1.1 * (o.fade ?? 1), hand: 0, seed: (o.seed ?? 0) + i, boil: 0.3 })
    if (i % 5 === 0) k.dot(px - r * 0.3, py - r * 0.4, Math.max(1.2, r * 0.35), { ink: 'white', seed: (o.seed ?? 0) + 200 + i })
  }
}

function fill(k, poly, color, o) {
  const w = o.w ?? 10
  k.scribble(o.inset === 0 ? poly : shrink(poly, w * 0.3), { color, w, p: o.p ?? 1.15, gap: w * (o.tight ?? 0.5), angle: o.angle ?? 86, register: 0, inset: 0.55, rows: 30, seed: o.seed, boil: 0.35, coverage: o.coverage ?? 1 })
}

function curve(a, b, c, n) {
  const out = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const u = 1 - t
    out.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]])
  }
  return out
}

function lump(k, R, x, y, r, seed, o = {}) {
  if (r < 3) return
  const b = dense(blob(x, y, r, r * (o.sq ?? 0.8), R, { n: 8, wob: 0.22 }), true, 5)
  k.scribble(b, { color: o.color ?? C.ivory, w: Math.max(6, r * 0.55), p: (o.p ?? 1.12), gap: Math.max(3, r * 0.28), angle: 30 + R() * 60, register: 0, inset: 0.5, rows: 30, seed, boil: 0.35 })
  if (r > 8) k.wax(arc(x, y + r * 0.15, r * 0.82, 0.25, 2.6, 6, r * 0.6 * (o.sq ?? 0.8)), { color: o.shade ?? C.mist, w: Math.max(3, r * 0.3), p: 0.8 * ((o.p ?? 1.12) / 1.12), hand: 0.5, seed: seed + 1, boil: 0.35 })
  if (o.rim) k.wax(arc(x, y, r * 0.9, 3.3, 4.4, 4, r * 0.75), { color: o.rim, w: Math.max(2.6, r * 0.22), p: 0.85, hand: 0.4, seed: seed + 2, boil: 0.35 })
  if (o.pen) k.pen(arc(x, y, r * 1.02, 3.6, 5.2, 5, r * 0.82 * (o.sq ?? 0.8)), { ink: 'light', w: 2.2, p: 0.5, seed: seed + 3, boil: 0.35 })
}

function sheetOf(k, R, base, ctrl, tip, thick, seed, o = {}) {
  const c = curve(base, ctrl, tip, 8)
  const L = []
  const Rt = []
  for (let i = 0; i < c.length; i++) {
    const a = c[Math.max(0, i - 1)]
    const b = c[Math.min(c.length - 1, i + 1)]
    const tx = b[0] - a[0]
    const ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    const t = i / (c.length - 1)
    const h = thick * 0.5 * (1 - 0.6 * t) * (1 + 0.18 * Math.sin(t * 9 + seed))
    L.push([c[i][0] - (ty / l) * h, c[i][1] + (tx / l) * h])
    Rt.push([c[i][0] + (ty / l) * h, c[i][1] - (tx / l) * h])
  }
  const poly = [...L, ...Rt.slice().reverse()]
  fill(k, poly, C.ivory, { w: Math.max(6, thick * 0.3), angle: o.angle ?? 80, seed, inset: 0 })
  k.wax((o.side ?? 1) > 0 ? Rt.slice(1, -1) : L.slice(1, -1), { color: C.mist, w: Math.max(3, thick * 0.18), p: 0.85, hand: 0.6, seed: seed + 1, boil: 0.35 })
  if ((o.side ?? 1) < 0) k.wax(Rt.slice(2, -1), { color: C.butter, w: 3.4, p: 0.8, hand: 0.5, seed: seed + 2, boil: 0.35 })
  lump(k, R, tip[0], tip[1], thick * 0.42, seed + 4, { pen: o.pen })
  return c
}

function backSurf(S) {
  S.live('swells', { rho: 0.7 }, (k, t) => {
    swellLines(k, t, -999, WY)
    glints(k, t, -999, WY)
    for (let i = 0; i < 9; i++) {
      const sx = ((((-t * 7 + i * 34 + 400) % 1500) + 1500) % 1500) - 750
      const sy = -218 + i * 3.6 + Math.sin(i * 1.3 + t * 0.4) * 3
      const fl = 0.16 * Math.sin(t * 1.1 + i * 0.9)
      const sc = 9
      k.at({ x: sx, y: sy }, () => {
        const near = [[0, 0], [sc * 0.5, -sc * (0.3 + fl)], [sc * 1.2, sc * (0.1 - fl * 0.6)]]
        const far = [[0, 0], [-sc * 0.3, -sc * (0.36 + fl)], [-sc * 0.7, -sc * (0.04 + fl * 0.5)]]
        k.wax(near, { color: C.slate, w: 3, p: 0.6, hand: 0.3, seed: 400 + i, boil: 0.2 })
        k.pen([...far.slice().reverse(), ...near.slice(1)], { ink: 'graphite', w: 2, p: 0.5, hand: 0.3, seed: 420 + i })
        k.pen([[sc * 0.2, sc * 0.06], [-sc * 0.3, sc * 0.02], [-sc * 0.75, sc * 0.12]], { ink: 'graphite', w: 2.2, p: 0.6, hand: 0.2, seed: 460 + i })
      })
    }
  })
}

function swellLines(k, t, y0, y1) {
  for (let i = 0; i < 10; i++) {
    const Rr = rng('swell', i)
    const ph = (t * 0.045 + i / 10) % 1
    const d = Math.pow(ph, 1.6)
    const y = H + 8 + d * 330
    const x0 = -880 + Rr() * 300
    if (y < y0 || y >= y1) continue
    const amp = 2 + d * 8
    const fade = smooth(0, 0.15, ph) * (1 - smooth(0.8, 1, ph))
    const len = 260 + d * 500
    for (let j = 0; j < 2; j++) {
      const xs = x0 + j * (len + 260 + Rr() * 300) + t * 6
      const xx = ((xs + 900) % 1800) - 900
      const pts = []
      for (let q = 0; q <= 6; q++) pts.push([xx + (len * q) / 6, y + amp * Math.sin((xx + (len * q) / 6) * 0.01 + i)])
      if (fade > 0.05) k.wax(pts, { color: j % 2 ? C.mist : C.lagoon, w: 2.4 + d * 7, p: 0.55 * fade, hand: 0.8, seed: i * 10 + j, boil: 0.2 })
    }
  }
}

function glints(k, t, y0, y1) {
  for (let i = 0; i < 18; i++) {
    const Rg = rng('glint', i)
    const y = lerp(H + 4, 300, Math.pow(Rg(), 1.3))
    const d = (y - H) / 320
    const x = SUN[0] + (Rg() - 0.5) * (30 + d * 280)
    const per = 1.6 + Rg() * 1.8
    const ph = ((t + Rg() * per) % per) / per
    const on = Math.sin(Math.PI * clamp(ph / 0.45))
    if (on < 0.1 || y < y0 || y >= y1) continue
    const len = (4 + d * 14) * on
    k.pen([[x - len, y], [x + len, y]], { ink: 'white', w: 2 + d * 1.6, p: 0.9 * on, hand: 0, seed: 300 + i, boil: 0 })
  }
}

function backPoint(mp, lx, ly) {
  const c = Math.cos(mp.rot)
  const sn = Math.sin(mp.rot)
  const px = -lx * MS
  const py = ly * MS
  return [mp.x + c * px - sn * py, mp.y + sn * px + c * py]
}

function surf(S, live) {
  S.live('surf', { rho: 0.7 }, (k, t) => {
    const u = ((t % LOOP) + LOOP) % LOOP
    swellLines(k, t, WY, 999)
    glints(k, t, WY + 6, 999)
    if (u > 2.4 && u < 3.3) {
      const k1 = seg(u, 2.4, 3.15)
      const p = 0.55 * Math.sin(Math.PI * Math.min(1, k1 * 0.9)) * (1 - smooth(3.15, 3.3, u))
      if (p > 0.05) k.scribble(dense(blob(CX - 20, WY + 30, 50 + 60 * k1, 10 + 8 * k1, rng('shadow'), { n: 9, wob: 0.15 }), true, 8), { color: C.navy, w: 14, p, angle: 2, register: 0, seed: 480, boil: 0.2 })
    }
    if (u > 3.15 && u < 4.35) {
      const k1 = ease.out(seg(u, 3.17, 3.65))
      const k2 = seg(u, 3.8, 4.35)
      const Rc = rng('crown')
      const h = 80 * k1 * (1 - ease.in(k2))
      for (const side of [-1, 1]) {
        const bx = CX + side * 40 - 8
        const reach = (70 + 60 * k2) * k1
        if (h > 6) sheetOf(k, Rc, [bx, WY + 6], [bx + side * reach * 0.2, WY - h * 1.1], [bx + side * reach, WY - h * 0.6 + 50 * k2], 18 + 14 * k1, 500 + (side > 0 ? 20 : 0), { side })
      }
      k.scribble(dense(blob(CX - 6, WY + 6, 64 + 50 * k1 + 40 * k2, 9 + 5 * k1, rng('crownfoam'), { n: 9, wob: 0.2 }), true, 6), { color: C.ivory, w: 8, p: 1.1 * (1 - 0.6 * k2), angle: 3, register: 0, seed: 540, boil: 0.35 })
      dabs(k, rng('crowndabs'), 14, CX - 10, WY - 30 * k1, { tau: 0.15 + 0.85 * seg(u, 3.15, 4.5), v: 200, spread: 2.8, r: 3.6, wide: 80, seed: 560, fade: 1 - smooth(4.1, 4.35, u) })
    }
    if (u > 3.3 && u < 4.35 && live.mp) {
      const fade = smooth(3.3, 3.5, u) * (1 - smooth(3.95, 4.35, u))
      const R = rng('sheets')
      const pts = [[-20, -22], [8, -24], [36, -24], [64, -23], [92, -20], [116, -17]]
      pts.forEach(([lx, ly], i) => {
        const p0 = backPoint(live.mp, lx, ly)
        if (p0[1] > WY - 14) return
        const len = Math.min(WY - p0[1], 70 + 110 * R())
        const ph = (t * 1.6 + i * 0.37) % 1
        const pth = [p0, [p0[0] + 10, p0[1] + len * 0.3], [p0[0] + 18 + 6 * R(), p0[1] + len * 0.68], [p0[0] + 24 + 10 * R(), p0[1] + len]]
        k.wax(pth, { color: i % 2 ? C.mist : C.ivory, w: 5 + 3 * R(), p: 1.05 * fade, hand: 0.7, seed: 600 + i, boil: 0.4 })
        const dp = [lerp(pth[1][0], pth[3][0], ph) + 8, lerp(pth[1][1], pth[3][1], ph)]
        k.wax([[dp[0], dp[1]], [dp[0] + 2, dp[1] + 6]], { color: C.ivory, w: 5, p: 1.1 * fade, hand: 0, seed: 620 + i })
      })
      const f0 = backPoint(live.mp, 60, 30)
      if (f0[1] < WY) dabs(k, rng('fin', Math.floor(u * 6)), 6, f0[0], f0[1], { tau: 0.25, v: 120, spread: 2, r: 3, seed: 640, fade })
    }
    if (u > 3.85 && u < 4.7) {
      const k1 = seg(u, 3.85, 4.7)
      const R = rng('jawspray')
      const [jx, jy] = live.jaw
      const fade = 1 - smooth(0.55, 0.85, k1)
      if (fade > 0.05) dabs(k, R, 11, jx, jy, { tau: k1, v: 150, spread: 3.4, g: 240, r: 3.4, seed: 660, fade })
      if (k1 < 0.6) {
        const Rp = rng('puff')
        for (let q = 0; q < 4; q++) {
          const r = (14 + 36 * k1) * (0.7 + 0.5 * Rp())
          const a = -1.6 + q * 1.0 + Rp() * 0.4
          const d = (8 + 30 * k1) * Rp()
          k.scribble(dense(blob(jx + Math.cos(a) * d, jy + Math.sin(a) * d + 40 * k1 * k1, r, r * 0.72, Rp, { n: 8, wob: 0.22 }), true, 6), { color: q % 2 ? C.mist : C.ivory, w: 8, p: 1.08 * (1 - k1 / 0.6), angle: 20 + q * 30, register: 0, seed: 700 + q, boil: 0.3 })
        }
      }
    }
    if (u > 4.36 && u < 6.75) {
      const grow = ease.out(seg(u, 4.3, 4.95))
      const kk = seg(u, 5.1, 6.7)
      const drop = kk * kk * 0.65 + kk * 0.35
      const lace = smooth(4.95, 6.0, u)
      const Hpk = 400 * grow
      const Hc = Hpk * (1 - drop)
      const bh = 60 + 30 * grow + 120 * kk
      const tw = (70 + 110 * grow) * (1 + 0.4 * lace)
      const env = (t2) => bh + (tw - bh) * Math.pow(t2, 1.3)
      const yAt = (t2) => WY + 8 - Hc * 0.62 * t2
      if (Hc > 14) {
        const left = []
        const right = []
        for (let i = 0; i <= 6; i++) {
          const t2 = i / 6
          left.push([CX - env(t2) * 0.55, yAt(t2)])
          right.push([CX + env(t2) * 0.55, yAt(t2)])
        }
        const dome = arc(CX, yAt(1), env(1) * 0.55, Math.PI, TAU, 6, Hc * 0.12)
        fill(k, [...left, ...dome.slice(1, -1), ...right.slice().reverse()], C.ivory, { w: 14, angle: 90, seed: 800, inset: 0, p: 1.12 - 0.3 * kk })
        fill(k, [[CX + bh * 0.1, WY + 8], ...right.slice(0, 6), [CX + env(0.85) * 0.1, yAt(0.85)]], C.mist, { w: 10, angle: 86, seed: 801, inset: 0, p: 0.7 })
      }
      const N = 9
      const Rg = rng('fingers')
      const order = [0, 8, 1, 7, 2, 6, 3, 5, 4]
      for (const i of order) {
        const f = i / (N - 1)
        const side = (f - 0.5) * 2
        const a0 = -Math.PI / 2 + side * 0.5 + (Rg() - 0.5) * 0.2
        const a1 = a0 + side * (0.3 + 1.0 * lace) + (side === 0 ? (Rg() - 0.5) * 0.3 * lace : 0)
        const L = Hpk * (1 - 0.42 * side * side) * (0.68 + 0.55 * Rg()) * (1 - drop * 0.75)
        const w0 = 62 * (0.6 + 0.4 * grow) * (0.65 + 0.7 * Rg())
        const w1 = w0 * (0.8 - 0.35 * lace)
        if (L < 18) continue
        const o = [CX + side * bh * 0.62, WY + 8]
        const ctrl = [o[0] + Math.cos(a0) * L * 0.6, o[1] + Math.sin(a0) * L * 0.6]
        const sink = L * 0.55 * lace * lace
        const tip = [ctrl[0] + Math.cos(a1) * L * 0.45 + side * 20 * lace, ctrl[1] + Math.sin(a1) * L * 0.45 + sink]
        const c = curve(o, ctrl, tip, 8)
        const Ls = []
        const Rs2 = []
        for (let q = 0; q < c.length; q++) {
          const a = c[Math.max(0, q - 1)]
          const b = c[Math.min(c.length - 1, q + 1)]
          const tx = b[0] - a[0]
          const ty = b[1] - a[1]
          const l = Math.hypot(tx, ty) || 1
          const hw = lerp(w0, w1, q / (c.length - 1)) / 2 * (1 + 0.1 * Math.sin(q * 2.3 + i))
          Ls.push([c[q][0] + (ty / l) * hw, c[q][1] - (tx / l) * hw])
          Rs2.push([c[q][0] - (ty / l) * hw, c[q][1] + (tx / l) * hw])
        }
        const e = c[c.length - 1]
        const pe = c[c.length - 2]
        const dl = Math.hypot(e[0] - pe[0], e[1] - pe[1]) || 1
        const dir = [(e[0] - pe[0]) / dl, (e[1] - pe[1]) / dl]
        const nrm = [-dir[1], dir[0]]
        const bump = (u2, out) => [e[0] + nrm[0] * w1 * u2 + dir[0] * w1 * out, e[1] + nrm[1] * w1 * u2 + dir[1] * w1 * out]
        const torn = [bump(-0.3, 0.42), bump(-0.05, 0.12), bump(0.22, 0.5)]
        const poly = [...Ls, ...torn.slice().reverse(), ...Rs2.slice().reverse()]
        const sd = 820 + i * 7
        k.scribble(dense(poly, true, 8), { color: C.ivory, w: Math.max(7, w0 * 0.26), p: 1.12 * (1 - 0.28 * kk), gap: Math.max(3, w0 * 0.13), angle: (Math.atan2(e[1] - o[1], e[0] - o[0]) * 180) / Math.PI, register: 0, inset: 0.4, rows: 30, seed: sd, boil: 0.35 })
        const shadeSide = side >= 0 ? Rs2 : Ls
        k.wax(shadeSide.slice(1, -1).map((p, q) => [lerp(p[0], c[q + 1][0], 0.45), lerp(p[1], c[q + 1][1], 0.45)]), { color: i % 3 === 1 ? C.lagoon : C.mist, w: Math.max(4, w0 * 0.18), p: 0.75, hand: 0.6, seed: sd + 1, boil: 0.35 })
        if (side < 0) k.wax(Ls.slice(2), { color: i % 2 ? C.butter : C.peach, w: 3.4, p: 0.8, hand: 0.5, seed: sd + 2, boil: 0.35 })
        if (i % 3 === 0) k.pen((side < 0 ? Ls : Rs2).slice(3), { ink: 'light', w: 2.2, p: 0.5, seed: sd + 3, boil: 0.35 })
        for (let d = 0; d < 3; d += 2) {
          const b = torn[d]
          const fly = 10 + 12 * d + 40 * lace
          const px = b[0] + dir[0] * fly + side * 20 * lace
          const py = b[1] + dir[1] * fly + 60 * lace * lace * (d + 1)
          const r = (5 - d) * (1 - 0.25 * lace)
          k.wax([[px - r * 0.4, py - r * 0.3], [px + r * 0.4, py + r * 0.3]], { color: d === 1 ? C.mist : C.ivory, w: r * 2, p: 1.1, hand: 0, seed: sd + 4 + d })
        }
      }
      const Rw = rng('strands')
      for (const side of [-1, 1]) {
        for (let q = 0; q < 2; q++) {
          const bx = CX + side * (bh * 0.8 + q * 12)
          const reach = (140 + 70 * q + 120 * lace) * grow
          const hh = Hpk * (0.48 - 0.08 * q) * (1 - drop * 0.7)
          if (hh < 10) continue
          const c = curve([bx, WY + 6], [bx + side * reach * 0.35, WY - hh * 1.25], [bx + side * reach, WY - hh * 0.3 + 120 * lace * lace], 10)
          const cut = Math.round(10 * (1 - 0.35 * lace))
          k.wax(c.slice(0, cut), { color: q % 2 ? C.mist : C.ivory, w: 9 - q * 2, p: 1.1, hand: 0.7, seed: 940 + q + (side > 0 ? 10 : 0), boil: 0.35 })
          const e = c[cut - 1]
          for (let d = 0; d < 2; d++) {
            const dx = e[0] + side * (12 + d * 14) + (Rw() - 0.5) * 8
            const dy = e[1] + d * 12 + (Rw() - 0.5) * 8 + 40 * lace * d
            const r = 4.4 - d
            k.wax([[dx - r * 0.4, dy - r * 0.3], [dx + r * 0.4, dy + r * 0.3]], { color: C.ivory, w: r * 2, p: 1.1, hand: 0, seed: 960 + q * 3 + d + (side > 0 ? 40 : 0) })
          }
        }
      }
      dabs(k, rng('curtaindabs'), 16, CX + 10, WY - Hpk * 0.8, { tau: 0.15 + seg(u, 4.4, 6.7) * 1.4, v: 250, spread: 3.0, g: 220, r: 4.8, wide: 170, tx: 1.3, seed: 1000, fade: 1 - smooth(6.3, 6.75, u) })
      const fw = 150 + 90 * grow + 140 * kk
      const Rf = rng('basefoam')
      for (let q = 0; q < 6; q++) {
        const f = (q + 0.5) / 6
        const x = CX + (f - 0.5) * 2 * fw
        const r = (26 + 28 * Math.sin(Math.PI * f)) * (0.75 + 0.5 * Rf())
        k.scribble(dense(blob(x, WY + 8, r, r * 0.3, Rf, { n: 7, wob: 0.25 }), true, 6), { color: q % 3 === 1 ? C.mist : C.ivory, w: 8, p: 1.08 * (1 - 0.4 * kk), angle: 4, register: 0, seed: 1060 + q, boil: 0.3 })
      }
    }
    if (u > 5.2 && u < 10) {
      for (let i = 0; i < 3; i++) {
        const k1 = seg(u, 5.2 + i * 0.6, 9.2 + i * 0.4)
        if (k1 <= 0 || k1 >= 1) continue
        const rx = 200 + 420 * k1
        const p = 0.75 * (1 - k1) * smooth(0, 0.1, k1)
        const Rr = rng('ring', i)
        let a = 0.05 + Rr() * 0.2
        while (a < Math.PI - 0.1) {
          const b = Math.min(Math.PI - 0.05, a + 0.35 + Rr() * 0.4)
          k.wax(arc(CX, WY + 16, rx, a, b, 8, rx * 0.075), { color: Rr() < 0.6 ? C.ivory : C.mist, w: 6 - i, p, seed: 1020 + i * 10 + Math.round(a * 10), boil: 0.2 })
          a = b + 0.1 + Rr() * 0.25
        }
        for (let q = 0; q < 3; q++) {
          const a0 = Math.PI * (1.1 + q * 0.27 + 0.05 * Rr())
          k.pen(arc(CX, WY + 13, rx, a0, a0 + 0.42, 5, rx * 0.075), { ink: 'light', w: 2.2, p: p * 0.7, seed: 1080 + i * 3 + q })
        }
      }
    }
    if (u > 6.9 && u < 8.6) {
      const k1 = seg(u, 6.9, 8.6)
      const up = Math.sin(Math.PI * k1)
      const fx = -215
      const S2 = 1.5
      const wv = Math.sin(k1 * TAU) * 0.4
      const base = [fx, WY + 2]
      const tip = [fx + (8 + wv * 26) * S2, WY - 64 * up * S2]
      if (up > 0.04) {
        k.wax([[base[0] - 13, base[1]], [lerp(base[0], tip[0], 0.5) - 9, lerp(base[1], tip[1], 0.5)], [tip[0] - 4, tip[1]]], { color: C.navy, w: 18, p: 1.15, hand: 0.4, seed: 1100, boil: 0.2 })
        k.wax([[base[0] + 9, base[1]], [lerp(base[0], tip[0], 0.5) + 6, lerp(base[1], tip[1], 0.5)], [tip[0] + 4, tip[1]]], { color: C.slate, w: 13, p: 1.1, hand: 0.4, seed: 1101, boil: 0.2 })
        k.pen([[base[0] - 21, base[1]], [lerp(base[0], tip[0], 0.5) - 15, lerp(base[1], tip[1], 0.5)], [tip[0] - 9, tip[1] + 3]], { ink: 'night', w: 2.6, p: 0.6, seed: 1102 })
        k.pen([[base[0] + 18, base[1]], [lerp(base[0], tip[0], 0.5) + 13, lerp(base[1], tip[1], 0.5)], [tip[0] + 9, tip[1] + 3]], { ink: 'night', w: 2.6, p: 0.6, seed: 1103 })
        k.at({ x: tip[0], y: tip[1], rot: wv * 0.8, s: (0.5 + 0.5 * up) * S2 }, () => {
          const fl = [[-6, 4], [-18, -4], [-34, -22], [-44, -40], [-36, -36], [-18, -20], [-4, -8], [0, -6], [6, -12], [20, -34], [30, -50], [34, -44], [24, -20], [8, 4]]
          k.scribble(dense(fl, true, 4), { color: C.slate, w: 6, p: 1.15, angle: 76, register: 0, seed: 1110, boil: 0.2 })
          k.scribble(dense(fl.slice(7).concat([[2, 4]]), true, 4), { color: C.navy, w: 5, p: 0.9, angle: -70, register: 0, seed: 1111, boil: 0.2 })
          k.wax([[-8, -6], [-30, -28], [-42, -38]], { color: C.mist, w: 2.6, p: 0.8, hand: 0.3, seed: 1112 })
          k.pen(dense(fl, true, 4), { closed: true, ink: 'night', w: 2.4, p: 0.65, seed: 1113 })
        })
        k.scribble(dense(blob(fx, WY + 6, 30 + 36 * k1, 6 + 4 * k1, rng('ffoam'), { n: 8, wob: 0.25 }), true, 6), { color: C.ivory, w: 7, p: 0.6 + 0.4 * up, angle: 2, register: 0, seed: 1120, boil: 0.3 })
        dabs(k, rng('fd', Math.floor(u * 5)), 7, tip[0], tip[1] - 20, { tau: 0.3, v: 60, spread: 1.6, g: 200, r: 3, seed: 1130 })
      }
    }
    if (live.poke) {
      const pk = live.poke
      for (let i = 0; i < 3; i++) {
        const a = pk.age - i * 0.35
        if (a <= 0 || a > 2.2) continue
        const rx = 10 + a * 46
        const p = 0.7 * (1 - a / 2.2)
        k.wax(arc(pk.x, pk.y, rx, 0.1, Math.PI - 0.1, 12, rx * 0.22), { color: C.mist, w: 4, p, seed: 1200 + i, boil: 0.2 })
        k.pen(arc(pk.x, pk.y, rx, Math.PI * 1.08, Math.PI * 1.92, 10, rx * 0.22), { ink: 'light', w: 2.2, p, seed: 1210 + i })
      }
    }
    if (u > 10.5 && u < 11.6) {
      const k1 = seg(u, 10.5, 11.6)
      const h = 34 * Math.sin(Math.PI * Math.min(1, k1 * 1.6))
      const R = rng('plunge')
      for (let i = 0; i < 5; i++) crownStroke(k, 486 + (i - 2) * 4, -10, h * (0.6 + 0.5 * R()), (i - 2) * 6, 4, C.ivory, 1, 1300 + i)
      k.ellipse(486, -8, 10 + 24 * k1, 2 + 2 * k1, { tool: 'wax', color: C.ivory, w: 4, p: 0.9 * (1 - k1), seed: 1310, start: 0.4 })
    }
  })
}

export default {
  id: 'wings',
  ma: 86,
  ratio: 6,
  center: [0, -10],
  alt: 'Sunset over the open sea, 86 million years ago. Pteranodons nest on tall sea stacks. One skims low over the swell, and a mosasaur bursts out of the water beneath it, jaws wide; the Pteranodon banks hard and the jaws close on spray. In front, a big wave curls over into a round glassy barrel.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    seaFar(S)
    const colony = stacks(S)
    const fly = dragonfly(S, 'dragonfly', { rho: 0.6, s: 0.74, center: [188, -196], rx: 18, ry: 34, period: 6.5 })
    seaNear(S)
    backSurf(S)
    const mosa = mosasaur(S, 'mosasaur', { rho: 0.7, s: MS })
    mosa.rig.bone('still', { parent: null })
    mosa.ink.bind(mosa.rig.rigid('still'), () => nearSwell(mosa.ink))
    const live = { jaw: [-190, -150], u: 0, mp: null }
    surf(S, live)
    const pt = S.puppet('pteranodons', { rho: 0.7 })
    pt.ink.boilPen = 0.45
    const circ = [flyer(pt.ink, pt.rig, 'c1', { s: 0.3, lp: 0.5 }), flyer(pt.ink, pt.rig, 'c2', { s: 0.26, lp: 0.5 })]
    const diver = flyer(pt.ink, pt.rig, 'd', { s: 0.42, lp: 0.55 })
    const hero = flyer(pt.ink, pt.rig, 'h', { s: 1 })
    const parts = { hero, diver, circ, mosa, colony, fly, live }
    const w = waveBody(S)
    barrelInside(w)
    waveFoam(w)
    S.portal()
    parts.veil = waveVeil(S)
    waveRim(S)
    waveSpray(S)
    parts.fr = front(S)
    staging(S, parts)
  }
}
