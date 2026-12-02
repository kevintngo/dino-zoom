import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, blob, arc, spline } from '../engine/geom.js'
import { lay, bands, glow, ridge, heightAt, streak, cloud } from '../kit/paint.js'
import { coil, shellVeil, shellRim, smallAmmonite } from '../kit/sea-ammonite.js'
import { ichthyosaur } from '../kit/sea-ichthyosaur.js'
import { plesiosaur, pterosaur } from '../kit/sea-far.js'
import { jelly } from '../kit/sea-jelly.js'
import { rock, branchCoral, fanCoral, brainCoral, tubeSponge, seaLily, seaweed, starfish, ripples, shellBit, scallop, urchin, shellDisc, caustics } from '../kit/sea-reef.js'
import { dragonfly } from '../kit/bugs.js'

const AQUA = '#A6D6CE'
const ABYSS = '#235A6E'

const AT = [-12, 6]
const HR = 100
const SURF = -262
const LIGHT = [-170, SURF]
const SUN = [-470, -1300]
const R0 = rng('sea-hole')
const hole = ellipse(AT[0], AT[1], HR, HR, 44).map((p, i) => {
  const k = 1 + 0.008 * Math.sin(i * 1.9) + 0.006 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})
const G = coil(AT, { theta: 1.31, W: 1.5, R: 156 })

const surfY = (x) => SURF + 5 * Math.sin(x * 0.021 + 0.6) + 3 * Math.sin(x * 0.052 + 2)

function water(S) {
  const k = S.layer('water', { rho: 0.3 })
  const R = rng('sea-water')
  bands(k, -820, 820, [
    { y0: -820, y1: -590, color: C.sky, w: 56, p: 1.0, len: 560, sag: 10 },
    { y0: -615, y1: -470, color: C.sky, w: 52, p: 0.82, len: 600, sag: 10 },
    { y0: -505, y1: -262, color: C.mist, w: 48, p: 0.95, len: 640, sag: 8 }
  ])
  bands(k, -820, 820, [
    { y0: -650, y1: -500, color: C.mist, w: 46, p: 0.3, n: 3, len: 720, tilt: 3, sag: 6 },
    { y0: -470, y1: -380, color: C.sky, w: 40, p: 0.26, n: 2, len: 720, tilt: 3, sag: 6 },
    { y0: -320, y1: -268, color: C.ivory, w: 26, p: 0.45, n: 2, len: 720, tilt: 2, sag: 3 }
  ])
  const clouds = [
    [-300, -500, 280, C.mist, 6],
    [200, -580, 340, C.sky, 6],
    [470, -470, 220, C.mist, 5],
    [-80, -700, 320, C.sky, 6],
    [-560, -640, 260, C.sky, 5],
    [560, -720, 300, C.sky, 5],
    [-520, -380, 160, C.mist, 4],
    [40, -400, 130, C.mist, 4]
  ]
  for (const [x, y, len, under, n] of clouds) streak(k, x, y, len, { color: C.ivory, under, n, h: 9 + R() * 3, p: 0.95 })
  cloud(k, 262, -318, 26, { color: C.ivory, shade: C.mist, n: 4, p: 0.9 })
  cloud(k, -470, -300, 20, { color: C.ivory, shade: C.mist, n: 3, p: 0.8 })
  const low = [[-640, SURF - 1], [-600, SURF - 8], [-560, SURF - 12], [-520, SURF - 10], [-480, SURF - 4], [-450, SURF - 1]]
  k.scribble(dense([...low, [-450, SURF + 6], [-640, SURF + 6]], true, 4), { color: C.sky, w: 6, p: 0.8, angle: 50, register: 0.1 })
  const isle = [[196, SURF - 2], [214, SURF - 12], [232, SURF - 30], [240, SURF - 33], [249, SURF - 29], [266, SURF - 12], [290, SURF - 3]]
  k.scribble(dense([...isle, [290, SURF + 6], [196, SURF + 6]], true, 4), { color: C.dusk, w: 7, p: 0.8, angle: 60, register: 0.1 })
  k.wax([[240, SURF - 36], [246, SURF - 50], [262, SURF - 62], [288, SURF - 70]], { color: C.ivory, w: 8, p: 0.9, hand: 0.8, boil: 0.4 })
  k.wax([[262, SURF - 62], [300, SURF - 72], [340, SURF - 74]], { color: C.ivory, w: 11, p: 0.7, hand: 0.8, boil: 0.4 })
  k.pen(isle, { ink: 'light', w: 2.2, p: 0.6 })
  lay(k, [[-820, SURF + 34], [820, SURF + 34], [820, 800], [-820, 800]], [C.lagoon], { w: 56, p: 1.08, angle: 3, register: 0 })
  bands(k, -820, 820, [{ y0: SURF, y1: SURF + 50, color: AQUA, w: 30, p: 1.05, n: 2 }])
  glow(
    k,
    LIGHT[0],
    LIGHT[1],
    [
      { r: 30, color: C.ivory, p: 1.0 },
      { r: 110, color: C.ivory, p: 0.9 },
      { r: 200, color: AQUA, p: 1.0 },
      { r: 330, color: AQUA, p: 0.95 },
      { r: 470, color: AQUA, p: 0.82 },
      { r: 610, color: AQUA, p: 0.62 },
      { r: 760, color: AQUA, p: 0.4 },
      { r: 900, color: C.teal, p: 0.3 },
      { r: 1050, color: C.teal, p: 0.48 },
      { r: 1250, color: C.teal, p: 0.66 },
      { r: 1450, color: C.teal, p: 0.85 },
      { r: 1650, color: ABYSS, p: 0.6 },
      { r: 1950, color: ABYSS, p: 0.8 }
    ],
    { a0: 0.34, a1: Math.PI - 0.12, r0: 16, r1: 1980, w: 28, mix: 90, len: 190, squash: 0.62, pitch: 0.54 }
  )
  for (let i = 0; i < 26; i++) {
    const x = -800 + R() * 1600
    const y = SURF + 16 + R() * 40
    const len = 30 + R() * 70
    k.wax([[x - len, y + 2], [x, y - 1], [x + len, y + 2]], { color: R() < 0.6 ? C.ivory : AQUA, w: 5 + R() * 5, p: 0.6 + 0.3 * R(), hand: 0.6, boil: 0.3 })
  }
  const shafts = [
    [-540, 60, 600, 0.22],
    [-350, 110, 760, 0.26],
    [-205, 50, 560, 0.24],
    [-60, 84, 680, 0.25],
    [120, 46, 500, 0.2],
    [320, 70, 600, 0.2],
    [540, 44, 440, 0.17]
  ]
  for (const [x, w, len, p] of shafts) {
    const y0 = surfY(x) + 6
    const dx = x - SUN[0]
    const dy = y0 - SUN[1]
    const l = Math.hypot(dx, dy)
    const ux = dx / l
    const uy = dy / l
    k.sway({ root: [x, y0], height: len, amp: 18, phase: R(), pow: 1.2 }, () => {
      const at = (t, o = 0) => [x + ux * len * t - uy * o, y0 + uy * len * t + ux * o]
      k.wax([at(0), at(0.5), at(1)], { color: C.ivory, w, p, hand: 0.8, boil: 0.05 })
      k.wax([at(0, w * 0.16), at(0.34, w * 0.14), at(0.68, w * 0.1)], { color: C.ivory, w: w * 0.46, p: p * 1.5, hand: 0.8, boil: 0.05 })
      k.wax([at(0, -w * 0.34), at(0.2, -w * 0.33), at(0.42, -w * 0.3)], { color: C.ivory, w: w * 0.16, p: p * 2.2, hand: 0.8, boil: 0.05 })
      k.wax([at(0.05, w * 0.42), at(0.3, w * 0.42)], { color: C.ivory, w: w * 0.1, p: p * 2, hand: 0.8, boil: 0.05 })
    })
  }
  for (let x = -840; x < 820; x += 180) {
    const pts = []
    for (let i = 0; i <= 11; i++) pts.push([x + i * 17.5, surfY(x + i * 17.5)])
    k.sway({ root: [x + 96, SURF + 60], height: 60, amp: 2.5, phase: R() }, () => {
      k.wax(pts.map((p) => [p[0], p[1] + 4]), { color: C.ivory, w: 9, p: 1.1, hand: 0.5, boil: 0.5 })
      k.wax(pts.map((p) => [p[0], p[1] + 12]), { color: C.lagoon, w: 4, p: 0.55, hand: 0.5, boil: 0.5 })
      const a = Math.floor(R() * 2)
      k.pen(pts.slice(a, 12 - Math.floor(R() * 2)), { ink: R() < 0.6 ? 'blue' : 'light', w: 2.4, p: 0.46, boil: 0.6 })
      if (R() < 0.6) {
        const b = 3 + Math.floor(R() * 4)
        k.pen(pts.slice(b, b + 3).map((p) => [p[0] + 6, p[1] + 7 + R() * 2]), { ink: 'light', w: 2.1, p: 0.45, boil: 0.6 })
      }
    })
  }
  return k
}

function bed(S) {
  const k = S.layer('bed', { rho: 0.7 })
  const R = rng('sea-bed')
  const far = [
    [-880, 206],
    [-780, 178],
    [-690, 156],
    [-610, 172],
    [-520, 200],
    [-430, 212],
    [-340, 194],
    [-262, 204],
    [-170, 222],
    [-60, 230],
    [60, 228],
    [160, 218],
    [250, 200],
    [330, 180],
    [410, 160],
    [480, 152],
    [560, 170],
    [640, 196],
    [730, 184],
    [880, 204]
  ]
  const farTop = spline(far, false, 8)
  const pale = { colors: [C.lagoon, AQUA], stem: C.teal, shade: C.teal, rib: C.teal, pen: false, p: 0.75 }
  for (const [x, h, lean] of [[-730, 70, 0.1], [-660, 100, 0.16], [-590, 64, 0.08], [-470, 52, 0.1], [440, 86, -0.1], [500, 116, -0.14], [560, 72, -0.06], [690, 88, -0.12], [-330, 46, 0.1], [300, 58, -0.1]]) seaLily(k, x, heightAt(farTop, x) + 8, h, { ...pale, lean, amp: 4, arms: 7 })
  for (const [x, sc] of [[-560, 0.7], [-400, 0.55], [380, 0.6], [620, 0.75]]) branchCoral(k, x, heightAt(farTop, x) + 10, sc, { colors: [C.lagoon, AQUA], tip: AQUA, pen: false, amp: 1.5 })
  const fr = ridge(k, far, 900, { colors: [C.teal, C.lagoon], w: 30, p: 0.92, ps: [0.85, 0.55], angle: 4, line: false })
  bands(k, -860, 860, [{ y0: 150, y1: 214, color: AQUA, w: 30, p: 0.42, n: 3, len: 360 }])
  for (const side of [-1, 1]) k.scribble(dense([[side * 250, 252], [side * 330, 214], [side * 470, 186], [side * 640, 196], [side * 860, 206], [side * 860, 300], [side * 250, 300]], true, 10), { color: ABYSS, w: 26, p: 0.38, angle: side * 12, register: 0.6 })
  for (let i = 0; i < 18; i++) {
    const x = -820 + i * 96 + (R() - 0.5) * 40
    if (Math.abs(x) < 220) continue
    const y = heightAt(fr.top, x) + 6
    k.scribble(dense(blob(x, y - 6, 24 + 18 * R(), 12 + 8 * R(), R, { n: 8, wob: 0.2 }), true, 8), { color: R.pick([C.teal, C.lagoon]), w: 10, p: 0.45, angle: -20 + 40 * R(), register: 0.3 })
  }
  const top = [
    [-860, 240],
    [-640, 234],
    [-420, 242],
    [-200, 248],
    [0, 250],
    [200, 248],
    [420, 240],
    [640, 234],
    [860, 240]
  ]
  const r = ridge(k, top, 900, { colors: [C.sand, C.ivory, AQUA], w: 34, p: 1.0, ps: [1.05, 0.5, 0.42], angle: 3, turn: 7, line: false })
  bands(k, -860, 860, [{ y0: 246, y1: 262, color: AQUA, w: 16, p: 0.55, n: 1, len: 300 }])
  caustics(k, -780, 780, 254, 330, { n: 22, len: 80, w: 4.5, p: 0.6 })
  ripples(k, [[-840, 262], [840, 262], [840, 420], [-840, 420]], { n: 24, colors: [C.peach, C.clay, C.lagoon], w: 3.6, len: 46, p: 0.32 })
  branchCoral(k, -472, 266, 0.82, { colors: [C.rose, C.peach], amp: 2 })
  fanCoral(k, -404, 262, 0.62, { color: C.tangerine, second: C.clay, lean: 0.12 })
  seaLily(k, -352, 278, 116, { colors: [C.rose, C.peach], lean: 0.2, amp: 7 })
  brainCoral(k, -262, 286, 28, { colors: [C.peach, C.rose, C.clay] })
  tubeSponge(k, -226, 284, 0.56, { colors: [C.butter, C.marigold], n: 3 })
  seaLily(k, -190, 290, 60, { colors: [C.peach, C.butter], lean: -0.1, amp: 5, arms: 7 })
  shellDisc(k, -118, 268, 15, { start: 1.2, tilt: -0.05 })
  scallop(k, -36, 266, 0.9, { rot: 0.1 })
  urchin(k, 56, 266, 10)
  scallop(k, 124, 272, 0.8, { rot: -0.2, color: C.peach, band: C.rose })
  brainCoral(k, 178, 292, 22, { colors: [C.peach, C.rose, C.clay] })
  seaLily(k, 232, 290, 92, { colors: [C.peach, C.butter], lean: -0.2, amp: 6 })
  seaLily(k, 268, 288, 64, { colors: [C.rose, C.peach], lean: -0.08, amp: 5, arms: 7 })
  fanCoral(k, 334, 284, 0.76, { color: C.rose, second: C.clay, lean: -0.1 })
  branchCoral(k, 424, 276, 0.72, { colors: [C.rose, C.peach], amp: 2 })
  tubeSponge(k, 384, 284, 0.5, { colors: [C.marigold, C.tangerine], n: 3 })
  starfish(k, -176, 280, 11, 0.4, { color: C.peach, second: C.rose })
  shellBit(k, 296, 300, 0.7, { rot: 1 })
  return r
}

function reef(S) {
  const k = S.layer('reef', { rho: 1.12 })
  const R = rng('sea-reef')
  const top = [
    [-880, 258],
    [-700, 250],
    [-560, 262],
    [-420, 286],
    [-260, 306],
    [-80, 316],
    [100, 316],
    [270, 306],
    [430, 286],
    [570, 262],
    [720, 250],
    [880, 258]
  ]
  seaLily(k, -404, 306, 156, { colors: [C.rose, C.peach], lean: 0.2, amp: 10, arms: 10 })
  seaLily(k, 470, 300, 140, { colors: [C.peach, C.butter], rib: C.clay, lean: -0.2, amp: 10, arms: 10 })
  seaweed(k, -610, 270, 150, { colors: [C.pine, C.teal, C.deep], n: 5, amp: 12 })
  seaweed(k, 640, 268, 130, { colors: [C.pine, C.teal, C.deep], n: 5, amp: 12 })
  rock(k, -512, 300, 124, 70, { colors: [ABYSS, C.navy, C.teal] })
  rock(k, 520, 298, 130, 72, { colors: [ABYSS, C.navy, C.teal] })
  const r = ridge(k, top, 960, { colors: [C.sand, C.peach, C.lagoon], w: 38, p: 1.0, ps: [1.08, 0.45, 0.3], angle: -3, turn: 7, line: false })
  lay(k, [[-860, 470], [860, 470], [860, 960], [-860, 960]], [C.clay, C.teal], { w: 40, p: 0.32, ps: [0.32, 0.22], angle: 4, register: 0.4 })
  caustics(k, -620, 620, 330, 560, { n: 22, len: 120, w: 7, p: 0.42 })
  ripples(k, [[-860, 320], [860, 320], [860, 780], [-860, 780]], { n: 40, colors: [C.clay, C.peach, C.lagoon, C.umber], w: 5, len: 60, p: 0.34 })
  branchCoral(k, -548, 250, 1.3, { colors: [C.rose, C.tangerine], tip: C.butter })
  fanCoral(k, -462, 246, 1.0, { color: C.rose, second: C.clay, lean: 0.12 })
  tubeSponge(k, -610, 262, 0.9, { colors: [C.marigold, C.tangerine] })
  brainCoral(k, 566, 256, 42, { colors: [C.peach, C.rose, C.clay] })
  branchCoral(k, 474, 244, 1.1, { colors: [C.rose, C.peach] })
  fanCoral(k, 628, 250, 0.9, { color: C.tangerine, second: C.clay, lean: -0.1 })
  seaLily(k, -276, 372, 112, { colors: [C.rose, C.peach], lean: 0.14, amp: 9, arms: 10 })
  seaLily(k, -244, 378, 80, { colors: [C.peach, C.butter], lean: -0.04, amp: 8, arms: 9 })
  rock(k, -210, 420, 92, 46, { colors: [ABYSS, C.navy, C.teal] })
  tubeSponge(k, -236, 398, 0.78, { colors: [C.butter, C.marigold], n: 3 })
  branchCoral(k, -170, 400, 0.9, { colors: [C.tangerine, C.rose], tip: C.butter })
  brainCoral(k, 214, 378, 40, { colors: [C.peach, C.rose, C.clay] })
  branchCoral(k, 262, 352, 1.05, { colors: [C.rose, C.tangerine], tip: C.butter })
  seaLily(k, 170, 372, 104, { colors: [C.peach, C.butter], rib: C.clay, lean: -0.16, amp: 8, arms: 9 })
  fanCoral(k, 296, 404, 0.8, { color: C.tangerine, second: C.clay, lean: -0.14 })
  shellDisc(k, -60, 372, 22, { start: 0.4, tilt: 0.08, color: C.ivory, band: C.sand })
  scallop(k, 50, 356, 1.2, { rot: -0.1 })
  urchin(k, 104, 420, 14)
  scallop(k, -120, 470, 1.4, { rot: 0.2, color: C.peach, band: C.rose })
  starfish(k, 30, 470, 20, 0.3, { color: C.tangerine })
  starfish(k, -330, 490, 16, 1.1, { color: C.rose, second: C.peach })
  shellBit(k, -10, 420, 1.1, { rot: 1 })
  shellBit(k, 150, 500, 1.3, { rot: 2 })
  seaweed(k, -40, 540, 90, { colors: [C.pine, C.deep, C.teal], n: 4, amp: 9 })
  seaweed(k, 230, 520, 80, { colors: [C.deep, C.teal], n: 3, amp: 8 })
  return r
}

function front(S) {
  const k = S.layer('front', { rho: 1.45 })
  for (const side of [-1, 1]) {
    seaweed(k, side * 700, 330, 210, { colors: [C.pine, ABYSS, C.navy], n: 5, amp: 14, w: 11, spread: 14 })
    rock(k, side * 680, 520, 290, 250, { colors: [ABYSS, C.navy, C.teal], n: 11 })
    fanCoral(k, side * 596, 318, 1.5, { color: C.clay, second: C.umber, lean: -side * 0.2 })
    seaweed(k, side * 470, 420, 120, { colors: [C.pine, C.navy, C.deep], n: 4, amp: 12, w: 10, spread: 12 })
    branchCoral(k, side * 520, 620, 2, { colors: [C.clay, C.rose], tip: C.peach })
    rock(k, side * 300, 640, 170, 110, { colors: [ABYSS, C.navy, C.teal], n: 10 })
    seaweed(k, side * 250, 560, 110, { colors: [C.pine, ABYSS, C.deep], n: 4, amp: 11, w: 10, spread: 12 })
  }
  branchCoral(k, -330, 560, 1.5, { colors: [C.clay, C.rose], tip: C.peach })
  fanCoral(k, 270, 560, 1.2, { color: C.clay, second: C.umber, lean: -0.2 })
  rock(k, 0, 820, 520, 190, { colors: [ABYSS, C.navy, C.teal], n: 12 })
  fanCoral(k, -200, 700, 1.7, { color: C.clay, second: C.umber })
  seaLily(k, 190, 720, 200, { colors: [C.tangerine, C.clay], lean: 0.1, amp: 12 })
}

function shoalLive(S, pod) {
  const NF = 210
  const HALF = 600
  const fish = []
  for (let i = 0; i < NF; i++) {
    const R = rng('sea-fish', i)
    const b = (R() + R() + R() + R() - 2) / 2
    fish.push({ x0: -HALF + R() * HALF * 2, b, v: 15 + 7 * R(), ph: R() * TAU, len: 16 + 7 * R(), w: 5.4 + 2 * R(), tone: R(), flash: R() * TAU, line: R() < 0.25 })
  }
  const band = (x, t) => -150 + 22 * Math.sin(x * 0.0042 + 0.5 + t * 0.03) - x * 0.03
  const hole = (lx, s) => {
    if (lx > 250 * s || lx < -480 * s) return 0
    if (lx > 165 * s) return Math.pow(1 - (lx - 165 * s) / (85 * s), 0.6)
    if (lx > -160 * s) return 1
    return Math.pow(1 - (-160 * s - lx) / (320 * s), 1.3)
  }
  S.live('shoal', { rho: 0.82 }, (k, t) => {
    for (let i = 0; i < NF; i++) {
      const f = fish[i]
      let x = -HALF + ((((f.x0 - f.v * t + HALF) % (HALF * 2)) + HALF * 2) % (HALF * 2))
      const edge = smooth(0, 1, (HALF - Math.abs(x)) / 140)
      if (edge < 0.08) continue
      const th = (62 + 18 * Math.sin(x * 0.006 + 1 + t * 0.07)) * Math.sqrt(Math.max(0, 1 - (x / (HALF + 30)) * (x / (HALF + 30)))) + 8
      let y = band(x, t) + f.b * th + 3.5 * Math.sin(t * 1.1 + f.ph)
      let hx = -1
      let hy = 0.1 * Math.cos(x * 0.0042 + 0.5) + 0.05 * Math.cos(t * 1.1 + f.ph)
      for (const m of pod) {
        if (m.x == null) continue
        const s = m.a.length / 420
        const c = Math.cos(m.rot)
        const sn = Math.sin(m.rot)
        const dx = x - m.x
        const dy = y - m.y
        const lx = dx * c + dy * sn
        const ly = -dx * sn + dy * c
        const k0 = hole(lx, s)
        if (k0 <= 0) continue
        const h = k0 * (ly < 0 ? 70 : 84) * s
        const D = h + 56 * s
        const d = Math.abs(ly)
        if (d >= D) continue
        const side = d < 1 ? (i % 2 ? 1 : -1) : Math.sign(ly)
        const nd = h + (D - h) * Math.pow(d / D, 0.7)
        const nly = side * nd
        x = m.x + lx * c - nly * sn
        y = m.y + lx * sn + nly * c
        const push = (1 - d / D) * k0 * 1.4
        hx += -sn * side * push
        hy += c * side * push
      }
      const hl = Math.hypot(hx, hy) || 1
      hx /= hl
      hy /= hl
      const L = f.len
      const wig = 1.4 * Math.sin(t * 9 + f.ph)
      const tail = [x - hx * L * 0.5, y - hy * L * 0.5]
      const head = [x + hx * L * 0.5, y + hy * L * 0.5]
      const mid = [x - hy * wig * 0.4, y + hx * wig * 0.4]
      const fa = [tail[0] - hx * 5 - hy * (4 + wig), tail[1] - hy * 5 + hx * (4 + wig)]
      const fb = [tail[0] - hx * 5 + hy * (4 - wig), tail[1] - hy * 5 - hx * (4 - wig)]
      const flash = Math.sin(t * 0.8 + f.flash + x * 0.01) > 0.9
      const color = flash ? '#FFFDF5' : f.tone < 0.3 ? C.dusk : f.tone < 0.62 ? C.sky : f.tone < 0.88 ? C.mist : C.navy
      const nose = [x + hx * L * 0.42, y + hy * L * 0.42]
      const chest = [x + hx * L * 0.05 - hy * wig * 0.3, y + hy * L * 0.05 + hx * wig * 0.3]
      k.wax([tail, mid, head], { color, w: f.w * 0.62, p: 1.1 * edge, hand: 0.2, seed: i, boil: 0 })
      k.wax([chest, nose], { color, w: f.w, p: 1.1 * edge, hand: 0.2, seed: 900 + i, boil: 0 })
      k.wax([fa, [tail[0] + hx * 2, tail[1] + hy * 2], fb], { color: f.tone < 0.62 ? C.dusk : C.sky, w: 2.6, p: 1 * edge, hand: 0, seed: 300 + i, boil: 0 })
      if (f.line) k.pen([[tail[0] + hy * 1.6, tail[1] - hx * 1.6], [head[0] - hx * 2 + hy * 1.4, head[1] - hy * 2 - hx * 1.4]], { ink: 'blue', w: 1.9, p: 0.5 * edge, hand: 0, seed: 600 + i, boil: 0 })
    }
  })
}

function bubblesLive(S, sources) {
  S.live('bubbles', { rho: 1.1 }, (k, t) => {
    let id = 0
    for (const src of sources) {
      const n = src.n ?? 7
      for (let i = 0; i < n; i++) {
        id++
        const R = rng('sea-bubble', id)
        const period = (src.period ?? 9) * (0.8 + 0.4 * R())
        const u = (((t / period + R()) % 1) + 1) % 1
        const rise = src.rise ?? 380
        const y = src.y - rise * u
        if (y < SURF + 14) continue
        const x = src.x + (R() - 0.5) * 26 + Math.sin(u * 9 + R() * 6) * (6 + 10 * u)
        const r = (2.2 + 3.4 * R()) * (0.7 + 0.6 * u)
        const p = smooth(0, 0.06, u) * (1 - smooth(0.86, 1, u))
        if (p < 0.1) continue
        k.ellipse(x, y, r, r, { ink: 'white', w: 2.2, p: 0.95 * p, n: 9, hand: 0.3, seed: id, boil: 0.2 })
        k.pen(arc(x, y, r + 0.6, 0.3, 2.2, 4), { ink: 'blue', w: 1.9, p: 0.5 * p, hand: 0, seed: 300 + id, boil: 0.2 })
      }
    }
  })
}

export default {
  id: 'sea',
  ma: 180,
  ratio: 7,
  center: [0, 0],
  alt: 'Noon, 180 million years ago, under the surface of a warm shallow sea. Shafts of light slant down through the water. Ichthyosaurs arc through a great shoal of small fish, a long-necked plesiosaur rows past far off, and a big ammonite drifts in front with its tentacles trailing.',
  portal: { at: AT, hole },
  build(S) {
    water(S)
    const far = S.puppet('far', { rho: 0.45 })
    far.ink.boilPen = 0.3
    far.ink.boilWax = 0.15
    const ples = plesiosaur(far.ink, far.rig, { s: 0.5, ink: 'blue', lp: 0.42, backP: 0.6, colors: { base: C.mist, back: C.dusk, dark: C.dusk, belly: C.ivory } })
    const ptero = pterosaur(far.ink, far.rig, { s: 0.9 })
    const fly = dragonfly(S, 'dragonfly', { rho: 0.3, s: 0.95, center: [-90, SURF - 22], rx: 260, ry: 9, period: 15 })
    bed(S)
    const swimmers = []
    swimmers.push({ a: ichthyosaur(S, 'ichC', { s: 0.5, rho: 0.78, lp: 0.5, colors: { back: C.sky, dark: C.dusk, fin: C.sky, belly: C.mist, ring: C.ivory }, spots: 6 }), off: 0.21, yc: -88, amp: 84 })
    shoalLive(S, swimmers)
    swimmers.push({ a: ichthyosaur(S, 'ichB', { s: 0.72, rho: 0.84 }), off: 0.345, yc: -112, amp: 80 })
    swimmers.push({ a: ichthyosaur(S, 'ichA', { s: 0.92, rho: 0.9 }), off: 0.505, yc: -86, amp: 100 })
    S.portal()
    const veil = S.layer('shell', { rho: 1, veil: true, undraw: [0.16, 0.6] })
    shellVeil(veil, G, HR)
    const am = shellRim(S, G, HR)
    const dr = S.puppet('drifters', { rho: 1.06 })
    dr.ink.boilPen = 0.4
    dr.ink.boilWax = 0.2
    const drift = [
      jelly(dr.ink, dr.rig, 'jA', { x: -452, y: 30, s: 0.9 }),
      jelly(dr.ink, dr.rig, 'jB', { x: 476, y: -16, s: 0.66, colors: { inner: C.peach, arm: C.butter }, period: 2.9 }),
      smallAmmonite(dr.ink, dr.rig, 'aA', { x: -292, y: 52, s: 1.1 }),
      smallAmmonite(dr.ink, dr.rig, 'aB', { x: 336, y: 196, s: 0.78, flip: true, colors: { shell: C.ivory, band: C.sand, rib: C.clay, body: C.peach } }),
      smallAmmonite(dr.ink, dr.rig, 'aC', { x: -206, y: 206, s: 0.58, colors: { shell: C.peach, band: C.ivory, rib: C.clay, body: C.rose } })
    ]
    reef(S)
    bubblesLive(S, [
      { x: -470, y: 236, n: 8, period: 10, rise: 480 },
      { x: 520, y: 240, n: 7, period: 11, rise: 480 },
      { x: 150, y: 150, n: 5, period: 8, rise: 380 }
    ])
    front(S)
    const LOOP = 24
    const X0 = -1000
    const X1 = 1000
    const LAM = 1400
    const CREST = -30
    const act = { tuck: 0, poked: null }
    const place = (t) => {
      for (const m of swimmers) {
        const u = (((t / LOOP + m.off) % 1) + 1) % 1
        const x = lerp(X0, X1, u)
        const k = TAU / LAM
        const a = k * (x - CREST)
        const y = m.yc - m.amp * Math.cos(a)
        const dy = m.amp * k * Math.sin(a)
        const ddy = m.amp * k * k * Math.cos(a)
        const rot = Math.atan(dy)
        const kappa = ddy / Math.pow(1 + dy * dy, 1.5)
        m.x = x
        m.y = y
        m.rot = rot
        m.a.swim(t, { x, y, rot, bend: kappa * m.a.length, look: [am.head[0], am.head[1]] })
      }
    }
    S.tick((t, env) => {
      place(t)
      let near = null
      let nd = Infinity
      for (const m of swimmers) {
        const d = Math.hypot(m.a.state.head[0] - am.head[0], m.a.state.head[1] - am.head[1])
        if (d < nd) {
          nd = d
          near = m
        }
      }
      if (env.poke && env.poke.age >= 0 && env.poke.age < 0.25 && Math.hypot(env.poke.x - AT[0], env.poke.y - AT[1]) < 170) act.poked = t - env.poke.age
      const poked = act.poked != null && t - act.poked >= 0 && t - act.poked < 1.6 ? 1 : 0
      const want = Math.max(poked, 1 - smooth(230, 420, nd))
      act.tuck += (want - act.tuck) * (want > act.tuck ? 0.22 : 0.05)
      const px = 820 - ((((t * 26 + 412) % 1640) + 1640) % 1640)
      ples.row(t, { x: px, y: 84 + 10 * Math.sin(t * 0.21), flip: true })
      const pa = ((t + 9) % 34) / 34
      ptero.fly(t, { x: lerp(-720, 720, pa), y: -420 + 40 * Math.sin(pa * TAU * 1.3) - 30 * Math.sin(pa * Math.PI), turn: 1 })
      fly.fly(t)
      for (const d of drift) d(t)
      const target = act.tuck > 0.3 && near && nd < 460 ? near.a.state.eye : env.pointing ? env.pointer : fly.pos
      am.pose(t, { look: target, tuck: act.tuck, curl: act.tuck * 0.8, blink: act.tuck * 0.16 })
    })
  }
}
