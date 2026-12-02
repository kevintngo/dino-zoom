import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, arc, spline, inside } from '../engine/geom.js'
import { bands, ridge, heightAt, cloud, contour } from '../kit/paint.js'
import { bush } from '../kit/plants.js'
import { coat, tint, tube } from '../kit/beast.js'
import { BLUSH, leaf, cluster, sprig, twig, limb, tulip, daisy, blades, wateringCan, house, cloth, snail, feather } from '../kit/garden.js'
import { robin, rexShadow, robinAct } from '../kit/robin.js'
import { dragonfly } from '../kit/bugs.js'

const AT = [0, 40]
const MAIN = { x: 0, y: 40, w: 176, top: 112, bot: 102, k: 0.14, tilt: 0 }

function eggPt(e, a, grow = 0) {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const px = (e.w / 2 + grow) * c * (1 + e.k * s)
  const py = (s < 0 ? e.top + grow : e.bot + grow) * s
  const ct = Math.cos(e.tilt)
  const st = Math.sin(e.tilt)
  return [e.x + px * ct - py * st, e.y + px * st + py * ct]
}

function eggLoop(e, n = 44, grow = 0, a0 = 0) {
  const pts = []
  for (let i = 0; i < n; i++) pts.push(eggPt(e, a0 + (i / n) * TAU, grow))
  return pts
}

function eggArc(e, a0, a1, grow = 0, n = 12) {
  const pts = []
  for (let i = 0; i <= n; i++) pts.push(eggPt(e, lerp(a0, a1, i / n), grow))
  return pts
}

function crescent(e, a0, a1, d0, d1, n = 12) {
  return [...eggArc(e, a0, a1, -d0, n), ...eggArc(e, a1, a0, -d1, n)]
}

const hole = eggLoop(MAIN, 48)
const HORIZON = -150
const SHED = { x0: -36, x1: 840, top: -288, base: 48, plinth: 78 }
const PERCH = [-166, -82]
const SHADOW = [168, -62]
const NEST = { x: 0, y: 70, rx: 240, back: 105, front: 68, deep: 178 }
const span = (x) => Math.sqrt(Math.max(0, 1 - (x / NEST.rx) * (x / NEST.rx)))
const rimBack = (x) => NEST.y - NEST.back * span(x)
const rimFront = (x) => NEST.y + NEST.front * span(x)
const nestBot = (x) => NEST.y + NEST.deep * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / NEST.rx, 2.6)), 0.4545)
const INNER = eggLoop(MAIN, 40, -4)
const clearOfEgg = (p) => !inside(INNER, p[0], p[1])
const EGGS = [
  { x: -58, y: 16, w: 128, top: 82, bot: 74, k: 0.14, tilt: -0.1 },
  { x: -110, y: 52, w: 150, top: 96, bot: 86, k: 0.14, tilt: -0.24 },
  { x: 114, y: 58, w: 146, top: 92, bot: 84, k: 0.14, tilt: 0.3 }
]
const TULIPS = [
  [C.rose, C.clay],
  [C.butter, C.marigold],
  [C.ivory, C.sand],
  [BLUSH, C.rose],
  [C.marigold, C.clay],
  [C.peach, C.rose]
]

function flutterAt(t) {
  const a = t * 0.33
  return [316 + 96 * Math.sin(a) + 20 * Math.sin(a * 3.3 + 1), 30 + 44 * Math.sin(a * 2 + 0.6) + 12 * Math.sin(a * 5.1) + 6 * Math.sin(t * 3.1)]
}

function sky(S) {
  const { ink: k, rig } = S.puppet('sky', { rho: 0.2 })
  k.boilWax = 0.08
  bands(k, -830, 830, [
    { y0: -910, y1: -600, color: C.sky, w: 54, p: 1.0 },
    { y0: -600, y1: -400, color: C.sky, w: 48, p: 0.94 },
    { y0: -400, y1: -250, color: C.mist, w: 46, p: 0.95 },
    { y0: -250, y1: -90, color: C.mist, w: 46, p: 0.85 }
  ])
  bands(k, -830, 830, [
    { y0: -760, y1: -470, color: C.mist, w: 30, p: 0.36, n: 4, len: 300 },
    { y0: -470, y1: -280, color: C.sky, w: 32, p: 0.6, n: 4, len: 300 },
    { y0: -300, y1: -200, color: C.sky, w: 26, p: 0.36, n: 2, len: 260 },
    { y0: -230, y1: -120, color: C.ivory, w: 30, p: 0.5, n: 3, len: 280 }
  ])
  const clouds = [
    [-430, -272, 24, 3],
    [-46, -290, 16, 3],
    [-190, -446, 44, 4],
    [170, -500, 36, 4],
    [-470, -560, 52, 4],
    [420, -620, 56, 4],
    [-30, -660, 40, 3],
    [640, -440, 40, 4]
  ]
  const drift = []
  clouds.forEach(([x, y, s, n], i) => {
    rig.bone(`c${i}`, { at: [x, y] })
    k.bind(rig.rigid(`c${i}`), () => cloud(k, x, y, s, { n, color: C.ivory, p: 1.1, shade: C.mist, line: s > 30 ? 'light' : null }))
    drift.push({ name: `c${i}`, x, v: 2.2 + (i % 3) * 0.9 })
  })
  S.tick((t) => {
    const tt = Math.floor(t * 12) / 12
    for (const d of drift) {
      const x = ((((d.x + 950 + tt * d.v) % 1900) + 1900) % 1900) - 950
      rig.set(d.name, { tx: x - d.x })
    }
  })
}

function far(S) {
  const k = S.layer('far', { rho: 0.4 })
  const R = rng('still-far')
  const hill = [
    [-840, -236],
    [-680, -250],
    [-540, -276],
    [-430, -286],
    [-320, -270],
    [-200, -240],
    [-60, -226],
    [100, -238],
    [300, -250],
    [520, -236],
    [840, -246]
  ]
  const h = ridge(k, hill, -80, { colors: [C.mist, C.lagoon, C.sky], w: 30, p: 0.95, ps: [0.95, 0.5, 0.4], angle: -8, line: false })
  for (let i = 0; i < 7; i++) {
    const x = -700 + i * 90 + (R() - 0.5) * 40
    const y = heightAt(h.top, x)
    k.wax([[x - 40, y + 26 + R() * 30], [x + 10, y + 20 + R() * 30], [x + 50, y + 28 + R() * 30]], { color: R() < 0.5 ? C.ivory : C.leaf, w: 9, p: 0.35, hand: 0.6 })
  }
  contour(k, hill, { ink: 'light', p: 0.32, run: 9, gap: 8 })
  const low = [
    [-840, -214],
    [-640, -222],
    [-470, -212],
    [-300, -220],
    [-150, -206],
    [0, -214],
    [200, -208],
    [840, -214]
  ]
  ridge(k, low, -80, { colors: [C.lagoon, C.leaf, C.mist], w: 26, p: 0.9, ps: [0.9, 0.5, 0.35], angle: 6, line: false })
  for (let i = 0; i < 16; i++) {
    const x = -800 + i * 56 + (R() - 0.5) * 30
    if (x > 20) continue
    bush(k, x, -204 + R() * 8, 13 + 9 * R(), { colors: [C.lagoon, C.leaf, C.teal], n: 3, p: 0.75, amp: 0.8 })
  }
  house(k, -524, -178, 74, 40, { roof: C.clay, wall: C.ivory, chimney: 0.2 })
  house(k, -438, -180, 56, 48, { roof: C.slate, roof2: C.dusk, wall: C.sand, gable: true, chimney: false, windows: 1 })
  house(k, -352, -178, 78, 38, { roof: C.clay, wall: C.peach, shade: C.rose, chimney: -0.24 })
  house(k, -62, -182, 58, 30, { roof: C.clay, wall: C.ivory, chimney: 0.2 })
  bush(k, -478, -186, 22, { colors: [C.leaf, C.deep, C.lagoon], n: 3, p: 0.85, amp: 1 })
  bush(k, -286, -184, 26, { colors: [C.deep, C.leaf, C.lagoon], n: 4, p: 0.85, amp: 1 })
  bush(k, -600, -186, 26, { colors: [C.leaf, C.deep], n: 4, p: 0.85, amp: 1 })
  bush(k, -116, -184, 18, { colors: [C.leaf, C.lagoon], n: 3, p: 0.8, amp: 1 })
}

function lawn(k, R) {
  bands(k, -840, 840, [
    { y0: HORIZON - 6, y1: -60, color: C.leaf, w: 34, p: 1.0, len: 380 },
    { y0: -60, y1: 200, color: C.leaf, w: 44, p: 1.02, len: 420 },
    { y0: 200, y1: 840, color: C.leaf, w: 54, p: 1.05, len: 460 }
  ])
  bands(k, -840, 840, [
    { y0: HORIZON, y1: -60, color: C.butter, w: 22, p: 0.24, n: 3, len: 300 },
    { y0: -50, y1: 240, color: C.moss, w: 32, p: 0.4, n: 5, len: 320 },
    { y0: 240, y1: 840, color: C.deep, w: 42, p: 0.36, n: 8, len: 360 }
  ])
  const vp = [-170, HORIZON - 40]
  for (let i = 0; i < 9; i++) {
    const xb = -1900 + i * 480
    const segs = [
      [0.07, 0.22, 16],
      [0.22, 0.48, 36],
      [0.48, 1, 70]
    ]
    for (const [t0, t1, w] of segs) {
      const a = [lerp(vp[0], xb, t0), lerp(vp[1], 860, t0)]
      const b = [lerp(vp[0], xb, t1), lerp(vp[1], 860, t1)]
      k.wax([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2], b], { color: C.deep, w: w * (0.8 + 0.4 * R()), p: 0.2, hand: 0.8 })
    }
  }
  for (let i = 0; i < 120; i++) {
    const y = lerp(HORIZON + 10, 820, Math.pow(R(), 0.8))
    const d = clamp((y - HORIZON) / 700)
    const x = -820 + R() * 1640
    const len = 10 + 40 * d
    k.wax([[x - len, y], [x, y + (R() - 0.5) * 4], [x + len, y]], { color: R.pick(d > 0.35 ? [C.deep, C.moss, C.leaf, C.deep] : [C.deep, C.moss, C.butter, C.leaf]), w: 4 + 9 * d, p: 0.36 + 0.3 * R(), hand: 0.6 })
  }
}

function hedge(k, R) {
  const top = []
  for (let x = -840; x <= 0; x += 60) top.push([x, HORIZON - 40 + (R() - 0.5) * 5])
  ridge(k, top, HORIZON + 6, { colors: [C.deep, C.pine, C.leaf], w: 16, p: 1.05, ps: [1.05, 0.6, 0.35], angle: 80, turn: 30, line: false })
  for (let i = 0; i < 30; i++) {
    const x = -830 + R() * 820
    k.wax([[x, HORIZON - 40 + R() * 4], [x + 14 + R() * 20, HORIZON - 41 + R() * 4]], { color: R() < 0.6 ? C.leaf : C.butter, w: 5, p: 0.8, hand: 0.5 })
  }
  k.hatch([[-840, HORIZON - 22], [0, HORIZON - 22], [0, HORIZON + 2], [-840, HORIZON + 2]], { angle: 78, gap: 10, p: 0.3, w: 2.1, ink: 'blue', len: 14, coverage: 0.22 })
  contour(k, top, { ink: 'blue', p: 0.4, run: 8, gap: 9 })
}

function garden(S) {
  const { ink: k, rig } = S.puppet('garden', { rho: 0.6 })
  const R = rng('still-garden')
  k.boilWax = 0.12
  lawn(k, R)
  hedge(k, R)
  k.wax(spline([[-840, HORIZON + 13], [-500, HORIZON + 15], [-250, HORIZON + 12], [0, HORIZON + 14]], false, 30), { color: C.umber, w: 9, p: 0.7, hand: 0.6 })
  for (let i = 0; i < 27; i++) tulip(k, -810 + i * 30 + (R() - 0.5) * 16, HORIZON + 8 + R() * 9, 20 + 8 * R(), R.pick([C.rose, C.butter, C.ivory, C.peach, BLUSH, C.marigold]), { amp: 1 })
  const poles = [
    [-534, -226],
    [-318, -230]
  ]
  for (const [x, y] of poles) {
    k.wax([[x, HORIZON + 30], [x, y]], { color: C.sand, w: 6, p: 1.1, hand: 0.3 })
    k.wax([[x + 2, HORIZON + 30], [x + 2, y + 4]], { color: C.umber, w: 2.6, p: 0.7, hand: 0.3 })
    k.pen([[x + 3.4, HORIZON + 30], [x + 3.4, y]], { ink: 'blue', w: 2.2, p: 0.5, hand: 0.4 })
    k.hatch(ellipse(x + 16, HORIZON + 31, 16, 3, 10), { angle: 6, gap: 4, p: 0.4, w: 2, ink: 'blue', len: 30 })
  }
  const lineY = (x) => {
    const t = (x - poles[0][0]) / (poles[1][0] - poles[0][0])
    return lerp(poles[0][1], poles[1][1], t) + 4 + Math.sin(Math.PI * t) * 9
  }
  const line = []
  for (let i = 0; i <= 12; i++) {
    const x = lerp(poles[0][0], poles[1][0], i / 12)
    line.push([x, lineY(x)])
  }
  k.pen(line, { ink: 'blue', w: 2.1, p: 0.5, hand: 0.3 })
  k.pen([[-840, -236], [poles[0][0], poles[0][1] + 4]], { ink: 'blue', w: 2.1, p: 0.45, hand: 0.3 })
  const cloths = [
    [-494, 34, 50, C.ivory, C.mist],
    [-438, 46, 40, C.mist, C.sky],
    [-378, 30, 56, C.peach, C.rose],
    [-343, 22, 30, C.ivory, C.mist]
  ]
  const wash = []
  cloths.forEach(([x, w, h, color, shade], i) => {
    const y = lineY(x)
    rig.bone(`w${i}`, { at: [x, y] })
    k.bind(rig.rigid(`w${i}`), () => cloth(k, x, y, w, h, color, { shade }))
    wash.push(`w${i}`)
  })
  S.tick((t) => {
    const tt = Math.floor(t * 12) / 12
    wash.forEach((name, i) => {
      const g = Math.sin(tt * 1.1 + i * 1.3) + 0.5 * Math.sin(tt * 2.3 + i * 2.1)
      rig.set(name, { rot: 0.07 * g + 0.03, sx: 1 - 0.05 * Math.abs(g), sy: 1 + 0.015 * g })
    })
  })
  const bed = dense([[-620, 168], [-580, 126], [-490, 108], [-400, 114], [-352, 146], [-372, 190], [-480, 204], [-590, 198]], true, 14)
  k.scribble(bed, { color: C.umber, w: 14, p: 0.95, angle: 4, register: 0.2 })
  k.scribble(bed, { color: C.bark, w: 10, p: 0.45, angle: -20, register: 0.3, coverage: 0.7 })
  k.hatch([[-620, 194], [-364, 188], [-344, 204], [-620, 214]], { angle: 4, gap: 5, p: 0.36, w: 2.1, ink: 'blue', len: 40, coverage: 0.7 })
  const bedTulips = []
  for (let i = 0; i < 15; i++) bedTulips.push([-600 + i * 16 + (R() - 0.5) * 10, 130 + R() * 56, 46 + 26 * R()])
  bedTulips.sort((a, b) => a[1] - b[1])
  bedTulips.forEach(([x, y, h], i) => {
    const [c, sh] = TULIPS[(i * 5 + 2) % TULIPS.length]
    tulip(k, x, y, h, c, { shade: sh, line: true })
  })
  for (let i = 0; i < 7; i++) daisy(k, -606 + i * 38 + R() * 12, 188 + R() * 14, 6 + R() * 2, { stem: 12, line: true })
  wateringCan(k, -402, 84, 1.0)
  for (let i = 0; i < 70; i++) {
    const y = lerp(HORIZON + 40, 800, Math.pow(R(), 0.75))
    const d = clamp((y - HORIZON) / 700)
    const x = -820 + R() * 1640
    if (x > -640 && x < -330 && y > 60 && y < 220) continue
    daisy(k, x, y, 2.6 + 7 * d, { squash: 0.5 + 0.1 * d, n: d > 0.4 ? 8 : 6, line: d > 0.5 })
  }
  for (const [x, y, rx, ry] of [[-60, 420, 150, 30], [150, 460, 190, 36], [-250, 560, 170, 40], [60, 590, 220, 44], [330, 540, 130, 30], [-420, 700, 200, 50], [200, 720, 260, 50]]) {
    const cast = dense(blobby(x, y, rx, ry, R), true, 14)
    k.scribble(cast, { color: C.deep, w: 20, p: 0.46, angle: 4, register: 0.4 })
    k.scribble(cast, { color: C.pine, w: 14, p: 0.22, angle: -8, register: 0.5, coverage: 0.6 })
    k.hatch(cast, { angle: 58, gap: 11, p: 0.3, w: 2.1, ink: 'blue', len: 18, coverage: 0.3 })
  }
  for (let i = 0; i < 46; i++) {
    const y = lerp(320, 800, R())
    const x = -700 + R() * 1400
    daisy(k, x, y, 6 + 4 * R(), { squash: 0.62, n: 8, line: R() < 0.6 })
  }
  for (let i = 0; i < 16; i++) {
    const y = lerp(260, 800, R())
    const x = -820 + R() * 1640
    k.wax([[x, y], [x + 1, y - 9]], { color: C.leaf, w: 3, p: 1, hand: 0.2 })
    k.dot(x + 1, y - 10, 5.5, { tool: 'wax', color: C.marigold, p: 1.1 })
    k.dot(x + 1, y - 10, 2.6, { tool: 'wax', color: C.butter, p: 1 })
  }
}

function shed(k, R) {
  const { x0, x1, top, base, plinth } = SHED
  const face = [[x0, top], [x1, top], [x1, base], [x0, base]]
  k.scribble(face, { color: C.ivory, w: 30, p: 1.15, angle: 88, gap: 16, register: 0, inset: 0.3, rows: 30 })
  k.scribble(face, { color: C.sand, w: 26, p: 0.34, angle: 86, register: 0.2, coverage: 0.75 })
  for (let x = x0; x < x1; x += 46) {
    const r = R()
    if (r < 0.3) k.wax([[x + 23, top + 14], [x + 22, (top + base) / 2], [x + 24, base - 6]], { color: C.butter, w: 30, p: 0.3, hand: 0.6 })
    else if (r < 0.5) k.wax([[x + 23, top + 14], [x + 24, (top + base) / 2], [x + 22, base - 6]], { color: C.peach, w: 26, p: 0.26, hand: 0.6 })
    else if (r < 0.62) k.wax([[x + 23, top + 14], [x + 24, (top + base) / 2], [x + 22, base - 6]], { color: C.stone, w: 22, p: 0.2, hand: 0.6 })
  }
  for (let x = x0 + 46; x < x1; x += 46) {
    const xx = x + (R() - 0.5) * 4
    contour(k, [[xx, top + 8], [xx + 1, lerp(top, base, 0.33)], [xx - 1, lerp(top, base, 0.66)], [xx, base]], { ink: 'sepia', p: 0.34, w: 2.2, run: 9, gap: 4 })
    if (R() < 0.5) k.dot(xx + 12 + R() * 20, lerp(top + 30, base - 20, R()), 1.6, { ink: 'sepia' })
  }
  for (let i = 0; i < 9; i++) {
    const x = x0 + 30 + R() * (x1 - x0 - 60)
    const y = lerp(top + 30, base - 30, R())
    if (x > 20 && x < 330 && y > -270 && y < -30) continue
    k.ellipse(x, y, 3 + R() * 2, 5 + R() * 3, { ink: 'sepia', w: 2, p: 0.4 })
  }
  k.wax([[x0 + 5, top], [x0 + 4, (top + base) / 2], [x0 + 5, base]], { color: C.sand, w: 12, p: 0.8, hand: 0.4 })
  k.pen([[x0 - 1, top], [x0, (top + base) / 2], [x0 - 1, plinth]], { ink: 'blue', w: 2.8, p: 0.55, hand: 0.5 })
  k.pen([[x0 + 11, top + 6], [x0 + 12, (top + base) / 2], [x0 + 11, base]], { ink: 'sepia', w: 2.2, p: 0.4, hand: 0.5 })
  const brick = [[x0, base], [x1, base], [x1, plinth], [x0, plinth]]
  k.scribble(brick, { color: C.peach, w: 12, p: 1.1, angle: 2, register: 0, inset: 0.3 })
  k.scribble(brick, { color: C.clay, w: 9, p: 0.7, angle: -3, register: 0.2, coverage: 0.85 })
  for (const y of [base + 1, base + 11, base + 21]) contour(k, [[x0, y], [x1 * 0.5, y + 1], [x1, y]], { ink: 'sepia', p: 0.4, w: 2.1, run: 10, gap: 4 })
  for (let x = x0 + 8; x < x1; x += 24) {
    const row = Math.floor(R() * 3)
    k.pen([[x + (row % 2) * 12, base + 1 + row * 10], [x + (row % 2) * 12, base + 11 + row * 10]], { ink: 'sepia', w: 2, p: 0.4, hand: 0.2 })
  }
  k.pen([[x0, base], [x1, base]], { ink: 'blue', w: 2.4, p: 0.4, hand: 0.5 })
  const roof = [[x0 - 30, top - 2], [x0 - 4, top - 106], [x1, top - 106], [x1, top - 2]]
  k.scribble(roof, { color: C.stone, w: 22, p: 1.1, angle: 3, register: 0, inset: 0.3 })
  k.scribble(roof, { color: C.slate, w: 18, p: 0.55, angle: -6, register: 0.3, coverage: 0.85 })
  k.scribble(roof, { color: C.dusk, w: 14, p: 0.26, angle: 10, register: 0.3, coverage: 0.6 })
  for (const dy of [-30, -56, -82]) contour(k, [[x0 - 22, top + dy], [300, top + dy + 1], [x1, top + dy]], { ink: 'blue', p: 0.4, w: 2.2, run: 12, gap: 5 })
  for (let i = 0; i < 9; i++) {
    const x = x0 + R() * 600
    const y = top - 12 - R() * 80
    k.wax([[x, y], [x + 16 + R() * 20, y + 1]], { color: R() < 0.5 ? C.moss : C.lagoon, w: 6, p: 0.6, hand: 0.6 })
  }
  k.pen([[x0 - 30, top - 2], [x0 - 4, top - 106]], { ink: 'blue', w: 2.8, p: 0.5, hand: 0.5 })
  k.pen([[x0 - 4, top - 106], [x1, top - 106]], { ink: 'blue', w: 2.8, p: 0.5, hand: 0.5 })
  k.wax([[x0 - 34, top], [300, top + 1], [x1, top]], { color: C.sand, w: 10, p: 1.1, hand: 0.4 })
  k.wax([[x0 - 34, top + 3], [300, top + 4], [x1, top + 3]], { color: C.umber, w: 3, p: 0.7, hand: 0.4 })
  k.pen([[x0 - 34, top + 6], [300, top + 7], [x1, top + 6]], { ink: 'blue', w: 2.6, p: 0.55, hand: 0.5 })
  k.pen([[x0 - 34, top - 6], [300, top - 5], [x1, top - 6]], { ink: 'blue', w: 2.4, p: 0.45, hand: 0.5 })
  k.hatch([[x0, top + 8], [x1, top + 8], [x1, top + 19], [x0 + 14, top + 19]], { angle: -58, gap: 5.5, p: 0.36, w: 2.1, ink: 'blue', len: 20 })
  const win = { x: 376, y: -212, w: 112, h: 112 }
  const pane = [[win.x, win.y], [win.x + win.w, win.y], [win.x + win.w, win.y + win.h], [win.x, win.y + win.h]]
  coat(k, pane, { color: C.dusk, w: 16, angle: -40 })
  tint(k, pane, C.navy, { w: 12, p: 0.4, angle: 30, coverage: 0.7 })
  k.wax([[win.x + 16, win.y + 86], [win.x + 60, win.y + 16]], { color: C.mist, w: 12, p: 0.6, hand: 0.4 })
  k.wax([[win.x + 46, win.y + 100], [win.x + 96, win.y + 26]], { color: C.sky, w: 8, p: 0.5, hand: 0.4 })
  const fr = [[win.x - 5, win.y - 5], [win.x + win.w + 5, win.y - 5], [win.x + win.w + 5, win.y + win.h + 5], [win.x - 5, win.y + win.h + 5]]
  const out = [[win.x - 10, win.y - 10], [win.x + win.w + 10, win.y - 10], [win.x + win.w + 10, win.y + win.h + 10], [win.x - 10, win.y + win.h + 10]]
  for (let i = 0; i < 4; i++) k.wax([fr[i], fr[(i + 1) % 4]], { color: C.sand, w: 10, p: 1.15, hand: 0.3 })
  k.wax([[win.x + win.w / 2, win.y], [win.x + win.w / 2, win.y + win.h]], { color: C.sand, w: 6, p: 1.15, hand: 0.3 })
  k.wax([[win.x, win.y + win.h / 2], [win.x + win.w, win.y + win.h / 2]], { color: C.sand, w: 6, p: 1.15, hand: 0.3 })
  for (let i = 0; i < 4; i++) {
    k.pen([out[i], out[(i + 1) % 4]], { ink: 'blue', w: 2.6, p: 0.55, hand: 0.5 })
    k.pen([pane[i], pane[(i + 1) % 4]], { ink: 'blue', w: 2.2, p: 0.42, hand: 0.5 })
  }
  k.wax([[win.x - 16, win.y + win.h + 14], [win.x + win.w + 16, win.y + win.h + 14]], { color: C.sand, w: 9, p: 1.15, hand: 0.3 })
  k.pen([[win.x - 16, win.y + win.h + 19], [win.x + win.w + 16, win.y + win.h + 19]], { ink: 'blue', w: 2.5, p: 0.55, hand: 0.4 })
  k.hatch([[win.x - 10, win.y + win.h + 20], [win.x + win.w + 18, win.y + win.h + 20], [win.x + win.w + 26, win.y + win.h + 32], [win.x, win.y + win.h + 32]], { angle: -58, gap: 5, p: 0.36, w: 2.1, ink: 'blue', len: 18 })
  const pot = [[win.x + 66, win.y + win.h + 9], [win.x + 62, win.y + win.h - 17], [win.x + 96, win.y + win.h - 17], [win.x + 92, win.y + win.h + 9]]
  for (const a of [-2.3, -1.9, -1.5, -1.1, -0.8]) leaf(k, win.x + 79, win.y + win.h - 18, 30 + 8 * Math.sin(a * 5), a, { line: false })
  daisy(k, win.x + 70, win.y + win.h - 46, 7, { squash: 0.9 })
  daisy(k, win.x + 90, win.y + win.h - 40, 6, { squash: 0.9 })
  coat(k, pot, { color: C.clay, w: 9, angle: 84 })
  tint(k, pot, C.peach, { w: 6, p: 0.5, angle: 80, coverage: 0.5 })
  for (let i = 0; i < 4; i++) k.pen([pot[i], pot[(i + 1) % 4]], { ink: 'blue', w: 2.3, p: 0.5, hand: 0.4 })
}

function shedBed(k, R) {
  const { x0, x1, plinth } = SHED
  const soil = [[x0 - 20, plinth - 4], [x1, plinth - 4], [x1, plinth + 26], [x0 - 30, plinth + 26]]
  k.scribble(soil, { color: C.umber, w: 13, p: 1.0, angle: 3, register: 0.2 })
  k.scribble(soil, { color: C.bark, w: 9, p: 0.45, angle: -8, register: 0.3, coverage: 0.7 })
  const list = []
  for (let x = x0 + 4; x < x1; x += 21) list.push([x + (R() - 0.5) * 12, plinth + 2 + R() * 20, 62 + 34 * R()])
  list.sort((a, b) => a[1] - b[1])
  list.forEach(([x, y, h], i) => {
    const [c, sh] = TULIPS[(i * 7 + 3) % TULIPS.length]
    tulip(k, x, y, h, c, { shade: sh, line: x > 150 && x < 600 })
  })
  for (let x = x0; x < x1; x += 34) daisy(k, x + R() * 20, plinth + 6 + R() * 16, 7 + R() * 3, { stem: 14 + R() * 8, line: true, squash: 0.8 })
  k.hatch([[x0 - 20, plinth + 22], [x1, plinth + 22], [x1, plinth + 34], [x0, plinth + 34]], { angle: 4, gap: 5, p: 0.34, w: 2.1, ink: 'blue', len: 36, coverage: 0.6 })
}

function wall(S) {
  const { ink: k, rig } = S.puppet('wall', { rho: 0.8 })
  const R = rng('still-wall')
  k.boilWax = 0.12
  shed(k, R)
  shedBed(k, R)
  const shade = (poly, p = 0.56) => {
    k.scribble(poly, { color: C.slate, w: 8, p, gap: 5.6, angle: -52, register: 0, inset: 0.36, rows: 40 })
    k.hatch(poly, { angle: -52, gap: 6.6, p: 0.3, w: 2.1, ink: 'blue', len: 40 })
  }
  const T = tube(
    [
      [-36, -55, 7, 7],
      [60, -54, 6.5, 6.5],
      [150, -54, 6, 6],
      [236, -57, 4.5, 4.5],
      [290, -66, 2.6, 2.6],
      [312, -80, 1.4, 1.4]
    ],
    { step: 8, capStart: false }
  )
  shade(T.poly)
  k.wax([[286, -64], [300, -84], [318, -96]], { color: C.slate, w: 4, p: 0.6, hand: 0.5 })
  k.wax([[292, -66], [314, -70], [330, -64]], { color: C.slate, w: 3.6, p: 0.6, hand: 0.5 })
  const rex = rexShadow(k, rig, { at: SHADOW, s: 0.95 })
  return rex
}

function perch(S) {
  const { ink: k, rig } = S.puppet('robin', { rho: 0.92 })
  k.boilWax = 0.16
  limb(k, [[-860, -40, 18, 18], [-600, -52, 16, 16], [-400, -62, 14, 14], [-250, -68, 11.5, 11.5], [-180, -71, 10, 10], [-110, -78, 8, 8], [-62, -92, 5.5, 5.5], [-36, -112, 3, 3]], { moss: 5, marks: 22 })
  leaf(k, -470, -72, 40, -1.2)
  leaf(k, -476, -70, 36, -2.2, { colors: [C.deep, C.leaf] })
  leaf(k, -330, -76, 38, -0.9)
  sprig(k, -600, -40, 1.9, 80, { fr: 14, bend: 0.4, flowers: 4, phase: 0.7 })
  sprig(k, -680, -62, -1.3, 84, { fr: 14, bend: -0.4, flowers: 4, phase: 0.9 })
  sprig(k, -252, -58, 1.3, 58, { fr: 12, bend: 0.5, flowers: 2, phase: 0.3, nodes: [0.55] })
  sprig(k, -96, -82, -0.9, 52, { fr: 12, bend: -0.5, flowers: 3, phase: 0.6, nodes: [0.5] })
  k.sway({ root: [-62, -92], height: 60, amp: 3, phase: 0.1 }, () => {
    leaf(k, -52, -98, 36, 0.3)
    cluster(k, -32, -118, 13, { n: 3, leaves: 2, buds: 2, ang: -0.9 })
  })
  return robin(k, rig, { at: PERCH, s: 1 })
}

function weave(k, R, n, yAt, o) {
  const cols = o.colors ?? [C.umber, C.bark, C.sand, C.clay, C.moss, C.umber, C.sand, C.butter]
  for (let i = 0; i < n; i++) {
    const x = lerp(o.x0, o.x1, R())
    const len = (o.len ?? 60) * (0.5 + R())
    const u = lerp(o.u0, o.u1, R())
    const tilt = (R() - 0.5) * (o.tilt ?? 14)
    const xa = x - len / 2
    const xb = x + len / 2
    const pts = [[xa, yAt(xa, u) - tilt], [x, yAt(x, u) + (R() - 0.5) * 5], [xb, yAt(xb, u) + tilt]]
    const isPen = R() < (o.pen ?? 0.25)
    const w = isPen ? 2.4 : (o.w ?? 3.4) + R() * (o.wj ?? 3.4)
    const color = R.pick(cols)
    const sepia = R() < 0.6
    if (o.ok && !pts.every(o.ok)) continue
    if (isPen) k.pen(pts, { ink: sepia ? 'sepia' : 'blue', w, p: 0.5 + 0.2 * R(), hand: 0.5 })
    else k.wax(pts, { color, w, p: 0.85 + 0.3 * R(), hand: 0.5 })
  }
}

function speckle(k, e, R, n, o = {}) {
  const c = eggPt(e, 0, -e.w * 0.48)
  for (let i = 0; i < n; i++) {
    const low = R() < 0.62
    const a = low ? 0.2 + R() * 2.7 : R() * TAU
    const d = low ? Math.pow(R(), 0.7) * 0.74 : Math.sqrt(R()) * 0.8
    const q = eggPt(e, a, 0)
    const r = (o.r ?? 1.2) * (0.6 + 1.3 * R() * R())
    k.dot(lerp(c[0], q[0], d), lerp(c[1], q[1], d), r, { ink: R() < 0.62 ? 'sepia' : 'blue', p: 0.7 + 0.2 * R() })
  }
}

function sideEgg(k, e, R, o = {}) {
  const sh = eggLoop(e, 32)
  coat(k, sh, { color: C.ivory, w: e.w * 0.17, angle: 24 })
  k.wax(eggArc(e, -0.6, 2.0, -e.w * 0.09, 12), { color: C.sand, w: e.w * 0.13, p: 0.6, hand: 1 })
  k.wax(eggArc(e, -0.3, 1.8, -e.w * 0.2, 12), { color: C.sand, w: e.w * 0.11, p: 0.4, hand: 1 })
  k.wax(eggArc(e, 0.1, 1.6, -e.w * 0.06, 10), { color: C.stone, w: e.w * 0.07, p: 0.4, hand: 1 })
  k.wax(eggArc(e, 3.4, 4.6, -e.w * 0.16, 10), { color: C.butter, w: e.w * 0.12, p: 0.4, hand: 1 })
  k.hatch(crescent(e, -0.4, 1.8, 5, e.w * 0.2), { angle: 62, gap: 5.5, p: 0.36, w: 2.1, ink: 'blue', len: 30 })
  if (o.cast) k.hatch(o.cast, { angle: 62, gap: 4.6, p: 0.42, w: 2.2, ink: 'blue', len: 34 })
  k.pen(sh, { closed: true, ink: 'blue', p: 0.66, w: 3 })
  speckle(k, e, R, o.speckles ?? 26, { r: 1.25 })
}

function tree(S) {
  const k = S.layer('nest', { rho: 1 })
  const R = rng('still-tree')
  k.boilWax = 0.16
  k.sway({ root: [-250, 200], height: 190, amp: 3, phase: 0.2 }, () => {
    limb(k, [[-140, 316, 17, 17], [-200, 262, 14, 14], [-240, 192, 10.5, 10.5], [-256, 118, 7, 7], [-260, 66, 3.5, 3.5]], { marks: 8, moss: 2 })
    leaf(k, -246, 172, 44, -2.7)
    leaf(k, -252, 130, 40, -0.5, { colors: [C.deep, C.leaf] })
    cluster(k, -288, 134, 15, { n: 3, leaves: 2, buds: 2, ang: -2.6 })
    cluster(k, -260, 56, 16, { n: 4, leaves: 3, buds: 2, ang: -1.5 })
  })
  limb(k, [[30, 278, 30, 30], [150, 268, 27, 27], [262, 232, 23, 23], [360, 170, 19, 19], [450, 90, 16, 16], [530, 0, 13, 13], [610, -90, 10, 10], [720, -180, 7, 7], [840, -250, 5, 5]], { moss: 6 })
  limb(k, [[-480, 720, 58, 58], [-390, 590, 54, 54], [-300, 468, 50, 50], [-210, 360, 45, 45], [-120, 292, 40, 40], [-20, 270, 36, 36], [70, 274, 32, 32]], { capEnd: true, moss: 8 })
  k.pen(arc(-296, 462, 16, 0.4, 5.6, 10, 22), { ink: 'sepia', w: 2.4, p: 0.5 })
  k.pen(arc(-296, 462, 8, 0.8, 5.2, 8, 12), { ink: 'sepia', w: 2.2, p: 0.45 })
  sprig(k, 372, 160, -2.2, 86, { fr: 15, bend: 0.5, flowers: 4, phase: 0.1 })
  sprig(k, 420, 124, 0.9, 80, { fr: 14, bend: -0.5, flowers: 3, phase: 0.4 })
  sprig(k, 470, 70, -1.9, 96, { fr: 15, bend: 0.4, flowers: 4, phase: 0.6 })
  sprig(k, 560, -34, 0.6, 90, { fr: 14, bend: -0.6, flowers: 3, phase: 0.8 })
  sprig(k, 640, -120, -1.7, 100, { fr: 15, flowers: 4, phase: 0.3 })
  sprig(k, -330, 506, -2.5, 110, { fr: 16, bend: 0.5, flowers: 4, phase: 0.5 })
  sprig(k, -262, 430, 0.5, 96, { fr: 15, bend: -0.5, flowers: 3, phase: 0.7 })
  sprig(k, -410, 620, -2.2, 120, { fr: 17, flowers: 4, phase: 0.2 })
  snail(k, 254, 212, 1.15, {})
  const sil = []
  for (let x = -NEST.rx; x <= NEST.rx; x += 16) sil.push([x, rimBack(x) - 4])
  for (let x = NEST.rx; x >= -NEST.rx; x -= 16) sil.push([x, nestBot(x)])
  coat(k, sil, { color: C.bark, w: 22, angle: 8 })
  tint(k, sil, C.umber, { w: 16, p: 0.6, angle: -16, coverage: 0.8 })
  const hollow = []
  for (let x = -NEST.rx + 14; x <= NEST.rx - 14; x += 16) hollow.push([x, rimBack(x) + 14])
  for (let x = NEST.rx - 14; x >= -NEST.rx + 14; x -= 16) hollow.push([x, rimFront(x)])
  tint(k, hollow, C.black, { w: 14, p: 0.62, angle: 4, register: 0.1 })
  for (let i = 0; i < 60; i++) {
    const x = -210 + R() * 420
    const u = R()
    const y0 = lerp(rimBack(x) + 16, rimFront(x), u)
    const len = 30 + 50 * R()
    const bow = 5 + 10 * u
    k.wax([[x - len / 2, y0 - bow * 0.3], [x, y0 + bow * 0.3], [x + len / 2, y0 - bow * 0.3]], { color: R.pick([C.sand, C.butter, C.umber, C.stone]), w: 2.6 + R() * 1.6, p: 0.7 + 0.3 * R(), hand: 0.6 })
  }
  weave(k, R, 150, (x, u) => rimBack(x) + u, { x0: -250, x1: 250, u0: -8, u1: 16, len: 44, tilt: 16, pen: 0.3 })
  for (let i = 0; i < 16; i++) {
    const x = -236 + R() * 472
    const y = rimBack(x) + R() * 6
    const a = -Math.PI / 2 + (x / NEST.rx) * 0.9 + (R() - 0.5) * 0.9
    const len = 16 + 26 * R()
    twig(k, [[x, y], [x + Math.cos(a) * len * 0.6, y + Math.sin(a) * len * 0.6 + 2], [x + Math.cos(a) * len, y + Math.sin(a) * len]], { w: 3 + R() * 2, color: R.pick([C.umber, C.bark, C.sand]), dark: false, line: R() < 0.5, ink: 'sepia' })
  }
  sideEgg(k, EGGS[0], R, { cast: crescent(EGGS[0], -0.5, 1.9, 3, 30) })
  sideEgg(k, EGGS[1], R, { cast: crescent(EGGS[1], -0.9, 1.0, 3, 26) })
  sideEgg(k, EGGS[2], R, { cast: crescent(EGGS[2], 2.4, 4.4, 3, 24) })
  coat(k, eggLoop(MAIN, 40, 2), { color: C.ivory, w: 30, angle: 20 })
}

function shell(S) {
  const { ink: k, rig } = S.puppet('egg', { rho: 1, veil: true, undraw: [0.16, 0.6] })
  const R = rng('still-shell')
  rig.bone('egg', { at: [0, 142] })
  k.boilWax = 0.18
  const N = 112
  k.bind(rig.rigid('egg'), () => {
    const e = MAIN
    const c = [e.x, e.y + 4]
    const coil = (inset, turns, dir, start) => {
      const pts = []
      const n = Math.round(turns * 18)
      for (let i = 0; i <= n; i++) {
        const turn = (i / n) * turns
        const shrink = turn < 1 ? 0 : (turn - 1) / (turns - 1)
        const q = eggPt(e, start + dir * turn * TAU, -inset)
        const rr = 1 - shrink * 0.93
        pts.push([c[0] + (q[0] - c[0]) * rr, c[1] + (q[1] - c[1]) * rr])
      }
      return pts
    }
    const under = coil(11, 4.6, 1, -1.2)
    const over = coil(13, 4.0, -1, 2.1)
    const cutA = Math.round(under.length * 0.52)
    const cutB = Math.round(over.length * 0.54)
    k.order = 0
    k.wax(under.slice(0, cutA + 1), { color: C.ivory, w: 31, p: 1.2, hand: 1.2, boil: 0.2 })
    k.order = N * 0.2
    k.wax(over.slice(0, cutB + 1), { color: C.ivory, w: 28, p: 1.1, hand: 1.3, boil: 0.2 })
    k.order = N * 0.3
    k.wax(under.slice(cutA), { color: C.ivory, w: 31, p: 1.2, hand: 1.2, boil: 0.2 })
    k.order = N * 0.5
    k.wax(over.slice(cutB), { color: C.ivory, w: 28, p: 1.1, hand: 1.3, boil: 0.2 })
    k.order = N * 0.62
    for (const [d, a0, a1, w, p] of [[13, -0.5, 2.0, 20, 0.6], [30, -0.3, 1.9, 18, 0.48], [46, 0.0, 1.7, 16, 0.34]]) k.wax(eggArc(e, a0, a1, -d, 14), { color: C.sand, w, p, hand: 1, boil: 0.2 })
    k.order = N * 0.67
    k.wax(eggArc(e, 0.1, 1.6, -11, 12), { color: C.stone, w: 12, p: 0.4, hand: 1, boil: 0.2 })
    k.order = N * 0.7
    for (const [d, a0, a1, w, p] of [[22, 3.3, 4.7, 18, 0.42], [40, 3.5, 4.5, 16, 0.32]]) k.wax(eggArc(e, a0, a1, -d, 12), { color: C.butter, w, p, hand: 1, boil: 0.2 })
    k.order = N * 0.76
    k.hatch(crescent(e, -0.4, 1.9, 6, 36, 16), { angle: 62, gap: 6, p: 0.36, w: 2.1, ink: 'blue', len: 34 })
    k.order = N * 0.8
    k.hatch(crescent(e, 0.1, 1.5, 6, 20, 12), { angle: 62, gap: 6.5, p: 0.3, w: 2.1, ink: 'blue', len: 20 })
    for (let i = 0; i < 8; i++) {
      k.order = N * (0.84 + 0.02 * i)
      speckle(k, e, R, 8, { r: 1.5 })
    }
    k.order = null
  })
  return rig
}

function blobby(cx, cy, rx, ry, R) {
  const pts = []
  const ph = R() * TAU
  for (let i = 0; i < 8; i++) {
    const a = ph + (i / 8) * TAU
    const q = 1 + (R() * 2 - 1) * 0.2
    pts.push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q])
  }
  return pts
}

function nestFront(k, R) {
  const wallPts = []
  for (let x = -NEST.rx; x <= NEST.rx; x += 16) wallPts.push([x, rimFront(x) - 2])
  for (let x = NEST.rx; x >= -NEST.rx; x -= 16) wallPts.push([x, nestBot(x)])
  const safe = wallPts.filter(clearOfEgg)
  coat(k, safe, { color: C.umber, w: 20, angle: 6 })
  tint(k, safe, C.bark, { w: 16, p: 0.75, angle: -12, coverage: 0.85 })
  const yAt = (x, u) => lerp(rimFront(x), nestBot(x), u)
  const low = []
  for (let x = -200; x <= 236; x += 18) low.push([x, yAt(x, 0.6 - 0.25 * clamp((x + 60) / 280))])
  for (let x = 236; x >= -200; x -= 18) low.push([x, nestBot(x) + 2])
  tint(k, low, C.black, { w: 14, p: 0.4, angle: 8, coverage: 0.9 })
  weave(k, R, 150, yAt, { x0: -236, x1: 236, u0: 0.1, u1: 1.0, len: 90, tilt: 18, pen: 0, w: 4.5, wj: 4.5, colors: [C.umber, C.bark, C.umber, C.clay, C.bark, C.sand] })
  const mossAt = [
    [-176, 0.5, 38],
    [-96, 0.84, 44],
    [-24, 0.5, 30],
    [74, 0.82, 40],
    [150, 0.42, 32],
    [196, 0.74, 26],
    [-208, 0.12, 24],
    [112, 0.1, 22]
  ]
  for (const [x, u, r] of mossAt) {
    const y = yAt(x, u)
    const R2 = rng('moss', x, r)
    for (let j = 0; j < 4; j++) {
      const bx = x + (R2() - 0.5) * r
      const by = y + (R2() - 0.5) * r * 0.5
      const b = dense(blobby(bx, by, r * (0.5 + 0.3 * R2()), r * 0.36, R2), true, 8)
      if (!b.every(clearOfEgg)) continue
      k.scribble(b, { color: [C.moss, C.leaf, C.deep, C.moss][j], w: 7, p: 1.05, angle: -20 + 50 * R2(), register: 0.2, gap: 4.5 })
    }
    for (let j = 0; j < 9; j++) {
      const bx = x + (R2() - 0.5) * r * 1.5
      const by = y + (R2() - 0.5) * r * 0.7
      if (!clearOfEgg([bx, by])) continue
      k.pen([[bx, by], [bx + (R2() - 0.5) * 5, by - 4 - R2() * 4]], { ink: 'night', w: 2, p: 0.4, hand: 0.2 })
    }
  }
  weave(k, R, 210, yAt, { x0: -240, x1: 240, u0: -0.04, u1: 1.0, len: 64, tilt: 22, pen: 0.3, ok: clearOfEgg })
  weave(k, R, 70, yAt, { x0: -240, x1: 240, u0: -0.06, u1: 0.16, len: 58, tilt: 12, pen: 0.25, w: 3.2, wj: 2.6, ok: clearOfEgg, colors: [C.sand, C.umber, C.butter, C.clay, C.sand, C.moss] })
  for (let i = 0; i < 26; i++) {
    const x = -220 + R() * 440
    const y = yAt(x, 0.1 + R() * 0.8)
    const a = (R() - 0.5) * 1.4 + (R() < 0.5 ? 0 : Math.PI)
    const len = 50 + 60 * R()
    const pts = [[x, y], [x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5 - 6], [x + Math.cos(a) * len, y + Math.sin(a) * len]]
    const butter = R() < 0.6
    if (!pts.every(clearOfEgg) || pts.some((q) => q[1] < rimFront(q[0]) - 12)) continue
    k.wax(pts, { color: butter ? C.butter : C.sand, w: 2.6, p: 1.0, hand: 0.7 })
  }
  for (const [x, u, r] of [[-198, 0.3, 26], [-66, 0.74, 30], [118, 0.64, 28], [208, 0.22, 20], [20, 0.3, 18]]) {
    const y = yAt(x, u)
    const R2 = rng('moss-top', x, r)
    for (let j = 0; j < 3; j++) {
      const bx = x + (j - 1) * r * 0.5 + (R2() - 0.5) * 6
      const by = y + (R2() - 0.5) * r * 0.3
      const b = dense(blobby(bx, by, r * (0.42 + 0.2 * R2()), r * 0.3, R2), true, 7)
      if (!b.every(clearOfEgg)) continue
      k.scribble(b, { color: [C.deep, C.moss, C.leaf][j], w: 6, p: 1.1, angle: -30 + 60 * R2(), register: 0.1, gap: 4 })
    }
    for (let j = 0; j < 7; j++) {
      const bx = x + (R2() - 0.5) * r * 1.4
      const by = y + (R2() - 0.5) * r * 0.5
      if (!clearOfEgg([bx, by])) continue
      k.wax([[bx, by], [bx + (R2() - 0.5) * 4, by - 5 - R2() * 3]], { color: R2() < 0.5 ? C.leaf : C.butter, w: 2.6, p: 1, hand: 0.2 })
      if (j % 2) k.pen([[bx + 3, by + 1], [bx + 3 + (R2() - 0.5) * 4, by - 4 - R2() * 3]], { ink: 'blue', w: 2, p: 0.42, hand: 0.2 })
    }
  }
  for (let i = 0; i < 22; i++) {
    const side = R.sign()
    const u = R()
    const x = side * NEST.rx * (0.55 + 0.45 * Math.sqrt(R()))
    const y = yAt(x, u)
    const a = (side > 0 ? 0 : Math.PI) + (R() - 0.5) * 1.3 + 0.5 * (u - 0.3)
    const len = 14 + 30 * R()
    const pts = [[x - Math.cos(a) * 10, y - Math.sin(a) * 10], [x + Math.cos(a) * len * 0.6, y + Math.sin(a) * len * 0.6 + 2], [x + Math.cos(a) * len, y + Math.sin(a) * len]]
    twig(k, pts, { w: 3 + R() * 2.4, color: R.pick([C.umber, C.bark, C.sand]), dark: false, line: R() < 0.5, ink: 'sepia' })
  }
  const shade = []
  for (let x = 20; x <= 236; x += 18) shade.push([x, yAt(x, 0.5)])
  for (let x = 236; x >= 20; x -= 18) shade.push([x, nestBot(x) - 2])
  k.hatch(shade, { angle: 58, gap: 6, p: 0.5, w: 2.2, ink: 'night', len: 26, coverage: 0.6 })
  const under = []
  for (let x = -220; x <= 220; x += 20) under.push([x, rimFront(x) + 4])
  for (let x = 220; x >= -220; x -= 20) under.push([x, rimFront(x) + 16])
  k.hatch(under.filter(clearOfEgg), { angle: 70, gap: 7, p: 0.4, w: 2.1, ink: 'night', len: 14, coverage: 0.4 })
  feather(k, -128, 192, 96, 0.22)
}

function rimLayer(S) {
  const { ink: k, rig } = S.puppet('rim', { rho: 1 })
  const R = rng('still-rim')
  rig.bone('egg', { at: [0, 142] })
  nestFront(k, R)
  k.bind(rig.rigid('egg'), () => {
    k.wax(eggLoop(MAIN, 44, 4, -1.4), { closed: true, color: C.sand, w: 6, p: 0.8, hand: 0.8 })
    k.pen(eggLoop(MAIN, 44, 2.5, -1.7), { closed: true, ink: 'blue', p: 0.68, w: 3.1 })
    k.pen(eggArc(MAIN, -0.2, 1.9, 5.5, 14), { ink: 'light', p: 0.6, w: 2.4 })
  })
  for (let i = 0; i < 12; i++) {
    const a = 0.75 + R() * 1.64
    const q = eggPt(MAIN, a, 1 + R() * 5)
    const dir = (R() - 0.5) * 0.8 + (q[0] < 0 ? 0.3 : -0.3)
    const len = 18 + 22 * R()
    const pts = [[q[0] - Math.cos(dir) * len, q[1] - Math.sin(dir) * len * 0.5 + 3], [q[0], q[1] - 3], [q[0] + Math.cos(dir) * len, q[1] + Math.sin(dir) * len * 0.5 + 3]]
    const color = R.pick([C.umber, C.sand, C.bark, C.butter])
    const w = 3.6 + R() * 1.6
    if (!pts.every(clearOfEgg)) continue
    if (i % 3 === 0) k.pen(pts, { ink: 'sepia', w: 2.4, p: 0.6, hand: 0.5 })
    else k.wax(pts, { color, w, p: 1.05, hand: 0.5 })
  }
  return rig
}

const CRACK = (() => {
  const R = rng('still-crack')
  const main = [[-30, -34]]
  let x = -30
  let y = -34
  for (let i = 0; i < 9; i++) {
    x += 7 + R() * 5 + (i % 2 ? 6 : -3)
    y += 6 + R() * 5 + (i % 2 ? -4 : 9)
    main.push([x, y])
  }
  const twigs = [
    [3, [[0, 0], [9, -8], [16, -6]]],
    [6, [[0, 0], [-8, 9], [-6, 18]]]
  ].map(([i, d]) => [i, d.map((p) => [main[i][0] + p[0], main[i][1] + p[1]])])
  return { main, twigs }
})()

function crack(S, state) {
  S.live('crack', { rho: 1 }, (k, t, env) => {
    const f = env.f ?? 0
    const c = t * 0.5
    const step = Math.floor(c) % 14
    const u = c - Math.floor(c)
    const tail = 58 + 6.4 * (step + smooth(0.5, 1, u))
    const head = 69 + 6.4 * (step + smooth(0, 0.5, u))
    const show = smooth(0, 1.2, step + u) * (1 - smooth(12.8, 14, step + u))
    if (show > 0.05 && f < 0.97) {
      const d = head - tail
      const h = Math.sqrt(Math.max(0, 18 * 18 - d * d)) / 2.3
      const ya = rimFront(tail) - 5
      const yb = rimFront(head) - 5
      const worm = [[tail, ya], [(tail + head) / 2, (ya + yb) / 2 - h - 1], [head, yb]]
      k.wax(worm, { color: C.leaf, w: 5, p: 1.15 * show, hand: 0.2, seed: 60, boil: 0.2 })
      k.wax(worm.map((q) => [q[0], q[1] - 1]), { color: C.butter, w: 2, p: 0.7 * show, hand: 0.2, seed: 61, boil: 0.2 })
      k.pen(worm.map((q) => [q[0], q[1] - 2.6]), { ink: 'blue', w: 2, p: 0.5 * show, hand: 0.2, seed: 62, boil: 0.3 })
      k.dot(head + 1.6, yb - 0.6, 1.3, { ink: 'night', seed: 63, p: 0.9 * show })
    }
    const g = Math.min(smooth(0.03, 0.2, f), 1 - smooth(0.26, 0.38, f))
    if (g <= 0.01 || f > 0.5) return
    const { main, twigs } = CRACK
    const total = main.length - 1
    const reach = g * total
    k.at({ x: 0, y: 142, rot: state.wob ?? 0 }, () => {
      const rel = (p) => [p[0], p[1] - 142]
      for (let i = 0; i < total; i++) {
        if (i >= reach) break
        const v = Math.min(1, reach - i)
        const a = main[i]
        const b = [lerp(a[0], main[i + 1][0], v), lerp(a[1], main[i + 1][1], v)]
        k.pen([rel(a), rel(b)], { ink: 'blue', w: 2.5, p: 0.72, hand: 0.25, seed: i, boil: 0.3 })
      }
      twigs.forEach(([i, pts], j) => {
        if (reach < i + 0.6) return
        k.pen(pts.map(rel), { ink: 'blue', w: 2.2, p: 0.6, hand: 0.25, seed: 40 + j, boil: 0.3 })
      })
    })
  })
}

function front(S) {
  const k = S.layer('front', { rho: 1.25 })
  k.boilWax = 0.14
  const spray = (x, y, ang, len, o = {}) => {
    sprig(k, x, y, ang, len, { fr: 21, w: 9, flowers: 5, leaves: 4, buds: 3, nodes: [0.22, 0.46, 0.7], bloom: 0.62, amp: 8, ...o })
  }
  spray(-800, -322, 0.08, 300, { bend: 0.1, phase: 0.1 })
  spray(-700, -420, 0.5, 250, { bend: -0.3, phase: 0.3 })
  spray(-430, -640, 0.95, 300, { bend: -0.3, phase: 0.5 })
  spray(-180, -700, 1.4, 220, { bend: 0.4, phase: 0.7 })
  spray(800, -326, Math.PI - 0.08, 300, { bend: -0.1, phase: 0.2 })
  spray(700, -430, Math.PI - 0.5, 250, { bend: 0.3, phase: 0.4 })
  spray(440, -650, Math.PI - 0.95, 300, { bend: 0.3, phase: 0.6 })
  spray(190, -700, Math.PI - 1.4, 200, { bend: -0.4, phase: 0.8 })
  const g = S.layer('grass', { rho: 1.4 })
  g.boilWax = 0.14
  const R = rng('still-grass')
  const prof = [
    [0, 560],
    [120, 530],
    [220, 476],
    [304, 414],
    [420, 296],
    [540, 232],
    [820, 150]
  ]
  const tipY = (ax) => {
    for (let i = 1; i < prof.length; i++) if (ax <= prof[i][0]) return lerp(prof[i - 1][1], prof[i][1], (ax - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0]))
    return 150
  }
  for (let x = -820; x <= 820; x += 30) {
    const xx = x + (R() - 0.5) * 20
    const ax = Math.abs(xx)
    const h = 150 + 70 * R()
    const y = tipY(ax) + h * 0.86
    blades(g, xx, y, h, { n: 6, w: 9 + 4 * R(), fan: 0.8, lean: -Math.sign(xx) * 0.12, colors: [C.deep, C.pine, C.leaf, C.deep], pen: 'blue', seeds: ax > 200 ? 0.16 : 0, amp: 9 })
  }
  for (const [x, y, r] of [[-470, 250, 13], [-520, 210, 11], [486, 262, 13], [-262, 420, 14], [250, 440, 13], [-150, 500, 12]]) {
    g.sway({ root: [x, y + 90], height: 90, amp: 7, phase: R() }, () => {
      g.wax([[x + 6, y + 90], [x + 2, y + 40], [x, y]], { color: C.leaf, w: 3.6, p: 1.1, hand: 0.4 })
      daisy(g, x, y, r, { squash: 0.8, n: 10, line: true })
    })
  }
}

function drift(S) {
  S.live('petals', { rho: 1.12 }, (k, t) => {
    for (let i = 0; i < 14; i++) {
      const R = rng('petal', i)
      const x0 = -640 + R() * 1280
      const sp = 20 + R() * 16
      const y = ((R() * 1400 + t * sp) % 1400) - 700
      const x = x0 + Math.sin(t * (0.5 + R() * 0.5) + R() * 6) * 28 + (y + 700) * 0.06
      const a = t * (0.9 + R()) + R() * 6
      const len = 2 + R() * 1.4
      const c = Math.cos(a)
      const s = Math.sin(a) * 0.6
      const w = 6 + R() * 2.4
      k.wax([[x - c * len, y - s * len], [x + c * len, y + s * len]], { color: i % 3 ? C.ivory : BLUSH, w, p: 1.15, hand: 0, seed: i, boil: 0.1 })
      k.pen(arc(x, y, w * 0.62, a + 0.4, a + 2.6, 4, w * 0.5), { ink: 'blue', w: 2, p: 0.34, hand: 0.2, seed: 50 + i, boil: 0.1 })
    }
    const [bx, by] = flutterAt(t)
    const [nx, ny] = flutterAt(t + 0.1)
    const dir = nx < bx ? -1 : 1
    const tilt = clamp((ny - by) * 0.2, -0.5, 0.5)
    const flap = [1, 0.55, 0.16, 0.6][Math.floor(t * 12) % 4]
    k.at({ x: bx, y: by, rot: tilt * dir, flip: dir < 0, s: 1.15 }, () => {
      for (const side of [-1, 1]) {
        const h = side * flap
        k.wax([[1, h * 3], [-1, h * 12], [-3, h * 17]], { color: C.butter, w: 11, p: 1.15, hand: 0, seed: 80 + side, boil: 0.1 })
        k.wax([[-5, h * 3], [-9, h * 9]], { color: C.ivory, w: 8, p: 1.15, hand: 0, seed: 84 + side, boil: 0.1 })
        k.pen([[5, h * 2], [5, h * 15], [-2, h * 22], [-8, h * 17]], { ink: 'blue', w: 2, p: 0.5, hand: 0.2, seed: 88 + side, boil: 0.2 })
        k.dot(-1, h * 13, 1.2, { ink: 'sepia', seed: 92 + side })
      }
      k.pen([[-8, 0], [7, 0]], { ink: 'night', w: 3, p: 0.9, hand: 0, seed: 96 })
      k.pen([[7, 0], [12, -4]], { ink: 'blue', w: 2, p: 0.6, hand: 0, seed: 97 })
      k.pen([[7, 0], [12, 3]], { ink: 'blue', w: 2, p: 0.6, hand: 0, seed: 98 })
    })
  })
}

function song(S, state) {
  S.live('song', { rho: 0.92 }, (k) => {
    const q = state.q
    if (!q || !state.beak) return
    const [bx, by] = state.beak
    if (q.sing) {
      for (let i = 0; i < 3; i++) {
        const ph = (q.t * 1.9 + i / 3) % 1
        const r = 9 + ph * 24
        const half = 0.5 + 0.14 * i
        const dir = -0.62 + 0.12 * Math.sin(q.t * 5 + i)
        k.pen(arc(bx + 2, by - 2, r, dir - half, dir + half, 6), { ink: 'blue', w: 2.6, p: 0.78 * (1 - ph * 0.7), hand: 0.4, seed: i, boil: 0.5 })
      }
    }
    if (q.sneezed >= 0) {
      const u = q.sneezed / 2.9
      if (q.sneezed < 0.12) state.puff = [bx, by]
      const [sx, sy] = state.puff ?? [bx, by]
      const x = sx + 78 * (1 - Math.exp(-4 * u)) + 10 * Math.sin(u * 13)
      const y = sy - 26 * Math.sin(Math.min(1, u * 3) * Math.PI * 0.5) + 120 * Math.pow(Math.max(0, u - 0.3), 1.2)
      const a = 0.6 + Math.sin(u * 13) * 0.8
      const c = Math.cos(a)
      const n = Math.sin(a)
      const p = 1 - smooth(0.8, 1, u)
      if (p > 0.05) {
        k.wax([[x - c * 7, y - n * 7], [x + c * 7, y + n * 7]], { color: C.tangerine, w: 7.5, p: 1.15 * p, hand: 0, seed: 20, boil: 0.2 })
        k.wax([[x - c * 2, y - n * 2], [x + c * 7, y + n * 7]], { color: C.scarlet, w: 4.4, p: 0.8 * p, hand: 0, seed: 21, boil: 0.2 })
        k.pen([[x - c * 11, y - n * 11], [x + c * 8, y + n * 8]], { ink: 'blue', w: 2.1, p: 0.55 * p, hand: 0, seed: 22, boil: 0.2 })
      }
      if (q.sneezed < 0.4) {
        for (let i = 0; i < 4; i++) {
          const an = -0.5 + i * 0.36
          const r0 = 8 + q.sneezed * 30
          k.pen([[bx + Math.cos(an) * r0, by + Math.sin(an) * r0], [bx + Math.cos(an) * (r0 + 7), by + Math.sin(an) * (r0 + 7)]], { ink: 'blue', w: 2.2, p: 0.6 * (1 - q.sneezed / 0.4), hand: 0, seed: 30 + i, boil: 0.3 })
        }
      }
    }
  })
}

export default {
  id: 'still-here',
  ma: 0,
  ratio: 8,
  center: [0, 0],
  alt: 'Today, a spring morning in a garden. A robin perches on a blossoming apple branch above its nest of speckled eggs. On the sunlit shed behind it, the robin casts the shadow of a small Tyrannosaurus rex.',
  portal: { at: AT, hole },
  build(S) {
    const state = { q: null, beak: null, wob: 0, puff: null }
    sky(S)
    far(S)
    garden(S)
    const rex = wall(S)
    const bird = perch(S)
    song(S, state)
    const fly = dragonfly(S, 'dragonfly', { rho: 0.96, s: 0.9, center: [76, -198], rx: 118, ry: 32, period: 14 })
    tree(S)
    S.portal()
    const eggRig = shell(S)
    const rimRig = rimLayer(S)
    crack(S, state)
    front(S)
    drift(S)
    S.tick((t, env) => {
      const f = env.f ?? 0
      const poke = env.poke
      const hit = (c, r) => (poke && poke.age < 1.4 && Math.hypot(poke.x - c[0], poke.y - c[1]) < r ? poke.age : -1)
      const q = robinAct(t, f, { startle: hit([PERCH[0] - 4, PERCH[1] - 92], 110) })
      fly.fly(q.t)
      const target = q.att > 0.4 ? [0, 30] : env.pointing ? env.pointer : fly.pos
      bird.pose(t, { ...q, look: target })
      rex.pose(q)
      state.q = q
      state.beak = bird.beak()
      const zone = smooth(0.035, 0.06, f) * (1 - smooth(0.1, 0.13, f))
      const cyc = (q.t % 1.7) / 1.7
      const burst = cyc < 0.45 ? Math.sin((cyc / 0.45) * Math.PI * 3) * (1 - cyc / 0.45) : 0
      const tap = hit([0, 40], 104)
      const knock = tap >= 0 && tap < 1.2 && f < 0.1 ? 0.04 * Math.sin(tap * 17) * (1 - tap / 1.2) : 0
      const wob = 0.034 * zone * burst + knock
      eggRig.set('egg', { rot: wob })
      rimRig.set('egg', { rot: wob })
      state.wob = wob
    })
  }
}
