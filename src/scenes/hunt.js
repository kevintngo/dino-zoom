import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, blob, spline, rect, arc, lerp2 } from '../engine/geom.js'
import { lay, glow, halo, bands, heightAt, streak, spiral } from '../kit/paint.js'
import { araucaria } from '../kit/plants.js'
import { tube } from '../kit/beast.js'
import { allosaurus } from '../kit/hunt-allosaurus.js'
import { stegosaurus } from '../kit/hunt-stegosaurus.js'
import { NIGHT, SHADE, LINE, rimLine, ticks, rock, sleeper, darkFern, sleepyFly, water, moonPath, meadow, puffShape, moth, nightCycad, nightTreeFern } from '../kit/hunt-land.js'

const MOON = [0, -70]
const MR = 139
const R0 = rng('hunt-hole')
const hole = ellipse(MOON[0], MOON[1], MR, MR, 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.3) + 0.006 * (R0() - 0.5)
  return [MOON[0] + (p[0] - MOON[0]) * k, MOON[1] + (p[1] - MOON[1]) * k]
})

const HZ = [
  [-960, 38],
  [-700, 44],
  [-420, 49],
  [-160, 52],
  [0, 53],
  [200, 52],
  [460, 47],
  [720, 42],
  [960, 38]
]
const STREAM = tube(
  [
    [-640, 50, 1.5, 1.5],
    [-420, 53, 3.5, 3.5],
    [-230, 57, 6, 6],
    [-70, 62, 9, 9],
    [80, 70, 12, 12],
    [172, 84, 16, 16],
    [218, 108, 21, 21],
    [216, 140, 25, 25],
    [188, 170, 30, 30],
    [128, 196, 36, 36],
    [50, 217, 44, 44],
    [-12, 243, 54, 54],
    [-38, 280, 65, 65],
    [-44, 332, 78, 78],
    [-34, 420, 98, 98],
    [-10, 560, 126, 126],
    [10, 760, 156, 156],
    [20, 980, 176, 176]
  ],
  { step: 10, capStart: false, capEnd: false }
)
{
  const Rb = rng('hunt-banks')
  const ph = [Rb() * TAU, Rb() * TAU, Rb() * TAU, Rb() * TAU]
  for (let i = 0; i < STREAM.mid.length; i++) {
    const m = STREAM.mid[i]
    const big = clamp((m[1] - 90) / 120)
    const nt = big * (0.09 * Math.sin(i * 0.33 + ph[0]) + 0.05 * Math.sin(i * 1.13 + ph[1]))
    const nb = big * (0.09 * Math.sin(i * 0.29 + ph[2]) + 0.05 * Math.sin(i * 1.27 + ph[3]))
    const t = STREAM.top[i]
    const b = STREAM.bot[i]
    STREAM.top[i] = [m[0] + (t[0] - m[0]) * (1 + nt), m[1] + (t[1] - m[1]) * (1 + nt)]
    STREAM.bot[i] = [m[0] + (b[0] - m[0]) * (1 + nb), m[1] + (b[1] - m[1]) * (1 + nb)]
  }
  STREAM.poly = [...STREAM.top, ...STREAM.bot.slice().reverse()]
}
const firstBelow = (pts, y, x) => pts.findIndex((p) => p[1] >= y && (x == null || p[0] < x))
const KI = firstBelow(STREAM.bot, 138, 205)
function rough(pts, amp, seed, step = 26) {
  const R = rng('hunt-rough', seed)
  const sp = spline(pts, false, 6)
  const out = []
  const x0 = pts[0][0]
  const x1 = pts[pts.length - 1][0]
  const n = Math.max(2, Math.round((x1 - x0) / step))
  const ph = [R() * TAU, R() * TAU, R() * TAU]
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n)
    const e = i === 0 || i === n ? 0 : 1
    const b = amp * (0.5 * Math.sin(x * 0.011 + ph[0]) + 0.3 * Math.sin(x * 0.029 + ph[1]) + 0.2 * Math.sin(x * 0.07 + ph[2]))
    out.push([x, heightAt(sp, x) + b * e])
  }
  return out
}
const KNOLL_TOP = [...rough([[-960, 106], [-720, 111], [-480, 108], [-280, 114], [-120, 121], [10, 127], [100, 133]], 5, 'k'), STREAM.bot[KI]]
const KNOLL = [...KNOLL_TOP, ...STREAM.bot.slice(KI + 1), [STREAM.bot[STREAM.bot.length - 1][0], 990], [-960, 990]]
const NI = firstBelow(STREAM.bot, 228)
const NEAR_TOP = [...rough([[-960, 188], [-740, 196], [-500, 204], [-320, 208], [-190, 214], [-110, 220]], 7, 'n'), STREAM.bot[NI]]
const NEAR_L = [...NEAR_TOP, ...STREAM.bot.slice(NI + 1), [STREAM.bot[STREAM.bot.length - 1][0], 990], [-960, 990]]
const TI = firstBelow(STREAM.top, 192)
const NEAR_R_TOP = [STREAM.top[TI], ...rough([[260, 206], [430, 199], [600, 206], [780, 200], [960, 204]], 7, 'r')]
const NEAR_R = [...NEAR_R_TOP, [960, 990], ...STREAM.top.slice(TI + 1).reverse()]

const A0 = -428
const S0 = 50
const B0 = 336
const gA = (x) => 240 + (x - A0) * 0.02
const gS = () => 150
const gB = (x) => 97 - (x - B0) * 0.03

function sky(S) {
  const k = S.layer('sky', { rho: 1 })
  k.scribble(rect(-960, -960, 1920, 1300), { color: C.navy, w: 64, p: 1.0, angle: 5, rows: 24 })
  glow(
    k,
    MOON[0],
    MOON[1],
    [
      { r: 150, color: C.dusk, p: 0.85 },
      { r: 186, color: C.dusk, p: 0.62 },
      { r: 226, color: C.navy, p: 0.95 },
      { r: 300, color: C.navy, p: 0.95 }
    ],
    { a0: 0, a1: TAU, r0: 146, r1: 250, w: 22, mix: 22, len: 210 }
  )
  glow(k, MOON[0], MOON[1], [{ r: 250, color: C.navy, p: 0.9 }, { r: 520, color: C.navy, p: 0.85 }], { a0: 0, a1: TAU, r0: 250, r1: 520, w: 36, len: 260 })
  bands(k, -980, 980, [
    { y0: -980, y1: -700, color: NIGHT, w: 60, p: 0.7, len: 520, sag: 30, tilt: 24 },
    { y0: -760, y1: -540, color: NIGHT, w: 56, p: 0.48, len: 480, sag: 30, tilt: 24 },
    { y0: -600, y1: -400, color: NIGHT, w: 52, p: 0.3, len: 420, sag: 30, tilt: 24 },
    { y0: -470, y1: -270, color: NIGHT, w: 48, p: 0.17, len: 380, sag: 30, tilt: 24 },
    { y0: -330, y1: -170, color: NIGHT, w: 44, p: 0.08, len: 340, sag: 24, tilt: 20 }
  ])
  halo(k, MOON[0], MOON[1], [{ r: 160, color: C.sky, w: 16, p: 0.3, passes: 1, span: 0.9 }, { r: 150, color: C.mist, w: 7, p: 0.4, passes: 1, span: 0.8 }], { a0: 0, a1: TAU })
  const Rh = rng('hunt-haze')
  for (let i = 0; i < 12; i++) {
    const y = -4 + i * 4.2 + (Rh() - 0.5) * 4
    const x = (Rh() - 0.5) * 1300
    const len = 140 + Rh() * 260
    const near = 1 - clamp(Math.abs(x) / 650)
    k.wax([[x - len / 2, y + (Rh() - 0.5) * 3], [x - len / 6, y - 2], [x + len / 4, y - 1], [x + len / 2, y + (Rh() - 0.5) * 3]], { color: Rh() < 0.5 ? C.dusk : C.slate, w: 8 + Rh() * 8, p: 0.2 + 0.4 * near * Rh(), hand: 0.8 })
  }
  const R = rng('hunt-stars')
  for (let i = 0; i < 230; i++) {
    const x = R.range(-900, 900)
    const y = R.range(-900, 20)
    const d = Math.hypot(x - MOON[0], y - MOON[1])
    if (d < 250) continue
    const r = 1.1 + 2.0 * R() * R()
    if (R() < 0.8) k.dot(x, y, r, { tool: 'wax', color: R.pick([C.ivory, C.ivory, C.butter, C.mist]), p: 1.1, boil: 0.9 })
    else k.dot(x, y, r + 0.8, { ink: 'white', p: 1, boil: 0.9 })
  }
  const clouds = [
    [-390, -226, 260, C.dusk, C.slate],
    [360, -170, 220, C.dusk, C.slate],
    [-540, -60, 200, C.dusk, C.navy],
    [250, -370, 280, C.dusk, C.navy],
    [-210, -470, 320, C.dusk, C.navy],
    [130, -620, 340, C.navy, C.navy],
    [-420, -680, 300, C.navy, C.navy]
  ]
  for (const [x, y, len, c, under] of clouds) streak(k, x, y, len, { color: c, under, n: 6, h: 5, p: 0.5 })
  cloudBank(k, -640, -168, -142, 30, 'l')
  cloudBank(k, 172, 660, -196, 26, 'r')
  return k
}

function cloudBank(k, x0, x1, y, h, seed) {
  const R = rng('hunt-cloud', seed)
  const near = Math.abs(x0) < Math.abs(x1) ? x0 : x1
  const far = near === x0 ? x1 : x0
  const top = []
  const n = 9
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = lerp(far, near, t)
    const bump = Math.sin(Math.PI * Math.pow(t, 0.8)) * h * (0.75 + 0.4 * R())
    top.push([x, y - bump])
  }
  const bot = [[near, y + 2], [lerp(near, far, 0.3), y + h * 0.22], [lerp(near, far, 0.7), y + h * 0.16], [far, y + 2]]
  const poly = dense([...top, ...bot], true, 8)
  k.scribble(poly, { color: C.navy, w: 16, p: 1.1, angle: 2, register: 0, inset: 0.6 })
  k.scribble(poly, { color: C.dusk, w: 12, p: 0.55, angle: -4, register: 0.3, coverage: 0.8 })
  k.scribble(dense(top.slice(2, n - 1).concat([[lerp(far, near, 0.7), y], [lerp(far, near, 0.3), y]]), true, 8), { color: C.slate, w: 10, p: 0.4, angle: 8, register: 0.4, coverage: 0.7 })
  rimLine(k, bot.map((p) => [p[0], p[1] - 2]), { color: C.mist, alt: C.ivory, mix: 0.6, w: 3.4, p: 0.9, run: 8, gap: 3, step: 6, keep: 0.9 })
  rimLine(k, top.slice(Math.round(n * 0.55)).map((p) => [p[0], p[1] + 2]), { color: C.mist, alt: C.ivory, mix: 0.5, w: 3, p: 0.85, run: 6, gap: 3, step: 6, keep: 0.85 })
}

function moon(S) {
  const k = S.layer('moon', { rho: 1, veil: true, undraw: [0.16, 0.58] })
  const R = rng('hunt-moon')
  const [mx, my] = MOON
  k.wax(spiral(mx, my, MR + 2, 5.6, { inward: true, core: 0.04, start: R() * 6 }), { color: C.ivory, w: 34, p: 1.12, hand: 1.3, boil: 0.12 })
  k.wax(spiral(mx + 6, my + 10, MR - 22, 2.6, { inward: true, core: 0.2, start: R() * 6, dir: -1 }), { color: C.butter, w: 18, p: 0.2, hand: 1.5, boil: 0.12 })
  const seas = [
    [-38, -56, 34, 25, 20],
    [-82, -6, 20, 38, 70],
    [22, -52, 20, 18, -30],
    [52, -18, 24, 19, 10],
    [92, -46, 11, 10, 40],
    [-34, 40, 27, 16, -10],
    [74, 18, 13, 16, 60]
  ]
  for (const [dx, dy, rx, ry, ang] of seas) k.scribble(dense(blob(mx + dx, my + dy, rx, ry, R, { n: 9, wob: 0.22 }), true, 6), { color: C.slate, w: 10, p: 0.3, angle: ang, register: 0.3, rows: 30, boil: 0.12 })
  k.wax(spiral(mx, my, 12, 1.4, { inward: true, core: 0.1 }), { color: C.ivory, w: 12, p: 1.1, hand: 0.8, boil: 0.12 })
  const rim = S.layer('rim', { rho: 1 })
  rim.ellipse(mx, my, MR + 4, MR + 4, { tool: 'wax', color: C.ivory, w: 7, p: 1.0, n: 40 })
  rim.ellipse(mx, my, MR + 4, MR + 4, { ink: 'white', p: 0.8, w: 2.6, n: 40 })
  rim.ellipse(mx + 1, my, MR + 9, MR + 8, { ink: 'white', p: 0.36, w: 2.2, n: 40 })
}

function far(S) {
  const { ink: k, rig } = S.puppet('far', { rho: 1.03 })
  rig.bone('still', { parent: null })
  rig.bone('sleepL', { parent: null, at: [-420, 50] })
  rig.bone('sleepR', { parent: null, at: [455, 46] })
  const R = rng('hunt-far')
  k.bind(rig.rigid('still'), () => {
    const hills = [
      [-960, 8],
      [-820, -4],
      [-700, 14],
      [-560, 30],
      [-420, 40],
      [-260, 44],
      [-120, 48],
      [0, 50],
      [140, 47],
      [300, 40],
      [470, 30],
      [620, 16],
      [760, 2],
      [960, 12]
    ]
    const top = spline(hills, false, 8)
    lay(k, [...top, [960, 320], [-960, 320]], [NIGHT, C.navy, C.dusk], { w: 30, ps: [1.05, 0.5, 0.22], angle: 3, turn: 8, register: 0.2, rows: 20 })
    rimLine(k, hills.slice(1, -1).map((p) => [p[0], p[1] + 2]), { color: C.dusk, alt: C.slate, mix: 0.6, w: 3.6, p: 0.8, run: 10, gap: 4, keep: 0.75 })
    const trees = [[-640, 24, 70], [-590, 30, 52], [-300, 44, 40], [-250, 45, 30], [290, 42, 44], [600, 20, 66], [660, 14, 80], [840, 6, 62]]
    for (const [x, y, h] of trees) araucaria(k, x, y, h, { colors: [NIGHT, SHADE, NIGHT], trunk: SHADE, amp: 1, wide: 0.34 })
  })
  k.bind(rig.rigid('sleepL'), () => sleeper(k, -420, 50, 0.62, { dir: 1 }))
  k.bind(rig.rigid('sleepR'), () => sleeper(k, 455, 46, 0.5, { dir: -1 }))
  S.tick((t) => {
    rig.set('sleepL', { sy: 1 + 0.035 * Math.sin(t * 0.55) })
    rig.set('sleepR', { sy: 1 + 0.035 * Math.sin(t * 0.47 + 2) })
  })
}

function plain(S) {
  const k = S.layer('plain', { rho: 1.07 })
  const R = rng('hunt-plain')
  const top = spline(HZ, false, 8)
  const poly = [...top, [960, 990], [-960, 990]]
  k.scribble(poly, { color: NIGHT, w: 44, p: 1.15, angle: 2, rows: 30, register: 0, inset: 0.5 })
  bands(k, -980, 980, [
    { y0: 47, y1: 58, color: C.dusk, w: 12, p: 0.5, len: 260, sag: 3, tilt: 2 },
    { y0: 56, y1: 90, color: C.navy, w: 18, p: 0.28, len: 300, sag: 4, tilt: 3 },
    { y0: 110, y1: 400, color: C.navy, w: 34, p: 0.2, len: 420, sag: 8, tilt: 6 }
  ])
  for (let i = 0; i < 18; i++) {
    const x = R.range(-940, 940)
    const y = heightAt(top, x) + 4 + Math.pow(R(), 1.4) * 40
    const len = 40 + R() * 90
    k.wax([[x - len, y], [x, y + (R() - 0.5) * 2], [x + len, y + (R() - 0.5) * 2]], { color: R.pick([C.dusk, C.slate, C.mist]), w: 3 + R() * 3, p: 0.35 + 0.3 * R(), hand: 0.5 })
  }
  water(k, STREAM.poly, { base: C.navy, tone: C.dusk, w: 14, toneP: 0.75 })
  const mid = STREAM.mid
  for (let i = 0; i < mid.length - 1; i += 2) {
    const [x, y] = mid[i]
    const hw = STREAM.ra[i] ?? 10
    const n = hw > 40 ? 3 : hw > 14 ? 2 : 1
    for (let j = 0; j < n; j++) {
      if (R() < 0.3) continue
      const off = (R() - 0.5) * 1.5 * hw
      const len = 10 + hw * (0.5 + R() * 0.9)
      k.wax([[x - len / 2 + off, y + off * 0.1], [x + off, y + off * 0.1 + (R() - 0.5)], [x + len / 2 + off, y + off * 0.1 + (R() - 0.5) * 1.5]], { color: R.pick([C.dusk, C.sky, C.slate, C.navy]), w: 2.6 + hw * 0.07, p: 0.55 + 0.3 * R(), hand: 0.4 })
    }
  }
  moonPath(k, 2, 184, 300, 34, 58, { n: 16, w: 3.6, grow: 1.5, per: 4 })
  moonPath(k, -6, 300, 620, 58, 96, { n: 20, w: 5, grow: 1.5, per: 5 })
  for (const bank of [STREAM.top, STREAM.bot]) rimLine(k, bank.filter((p) => p[0] > -460), { color: C.mist, alt: C.sky, mix: 0.55, w: 2.6, p: 0.9, run: 6, gap: 4, keep: 0.65, step: 6 })
  ticks(k, STREAM.top.filter((p) => p[1] > 80 && p[1] < 200), { h: 10, density: 0.85, colors: [SHADE, NIGHT], w: 3, lit: 0.35, lean: -0.2, step: 5 })
  rock(k, 268, 92, 20, 12, { rim: C.mist, faceP: 0.4 })
  rock(k, 238, 124, 12, 7, { rim: C.ivory, cracks: false })
  rock(k, -300, 78, 16, 9, { cracks: false, faceP: 0.3 })
  nightTreeFern(k, 452, 160, 300, { lean: -0.05, amp: 2.5 })
  nightCycad(k, 395, 214, 0.62)
  nightCycad(k, -300, 92, 0.42)
  nightTreeFern(k, -560, 112, 250, { lean: 0.06, amp: 2.5, n: 11 })
  return k
}

function knoll(k) {
  const R = rng('hunt-knoll')
  k.scribble(KNOLL, { color: NIGHT, w: 40, p: 1.15, angle: 3, rows: 30, register: 0, inset: 0.5 })
  lay(k, KNOLL, [C.navy, C.pine], { w: 30, ps: [0.4, 0.14], angle: 3, turn: 5, register: 0.3, rows: 10, cover: [0.85, 0.5] })
  const kt = spline(KNOLL_TOP, false, 10)
  for (let i = 0; i < 16; i++) {
    const x = R.range(-940, 120)
    const y = heightAt(kt, x) + 8 + R() * 18
    const len = 30 + R() * 60
    k.wax([[x - len, y], [x, y + (R() - 0.5) * 2], [x + len, y + (R() - 0.5) * 2]], { color: R.pick([C.dusk, C.navy, C.slate]), w: 3 + R() * 3, p: 0.3 + 0.3 * R(), hand: 0.5 })
  }
  meadow(k, KNOLL, 46, { yRef: 120, s: 0.7, lit: 0.5, glint: 0.3, yMax: 240, avoid: (x, y) => x > -60 && x < 200 && y > 120 && y < 175 })
  rimLine(k, KNOLL_TOP.map((p) => [p[0], p[1] + 2]), { color: C.mist, alt: C.dusk, w: 3.4, p: 0.85, run: 9, gap: 4, keep: 0.8 })
  ticks(k, KNOLL_TOP, { h: 11, density: 0.55, colors: [SHADE, NIGHT, C.pine], w: 3.4, lit: 0.25 })
  const kbank = STREAM.bot.slice(KI, NI + 4)
  ticks(k, kbank, { h: 12, density: 0.9, colors: [SHADE, NIGHT, C.pine], w: 3.4, lit: 0.35, lean: 0.2, step: 5 })
  rock(k, 152, 164, 17, 10, { rim: C.ivory })
  rock(k, -230, 146, 24, 14, { rim: C.mist })
  rock(k, -192, 156, 12, 7, { rim: C.mist, cracks: false })
}

function nearGround(S) {
  const k = S.layer('near', { rho: 1.22 })
  const R = rng('hunt-near')
  for (const poly of [NEAR_L, NEAR_R]) {
    k.scribble(poly, { color: SHADE, w: 44, p: 1.15, angle: -2, rows: 30, register: 0, inset: 0.5 })
    lay(k, poly, [NIGHT, C.navy], { w: 40, ps: [0.5, 0.16], angle: 4, turn: 6, register: 0.3, rows: 16, cover: [0.8, 0.5] })
  }
  meadow(k, NEAR_L, 150, { yRef: 200, lit: 0.5, glint: 0.25 })
  meadow(k, NEAR_R, 130, { yRef: 200, lit: 0.5, glint: 0.25 })
  rimLine(k, NEAR_TOP.map((p) => [p[0], p[1] + 2]), { color: C.dusk, alt: C.mist, mix: 0.55, w: 3.8, p: 0.85, run: 9, gap: 4, keep: 0.85 })
  rimLine(k, NEAR_R_TOP.map((p) => [p[0], p[1] + 2]), { color: C.dusk, alt: C.mist, mix: 0.55, w: 3.8, p: 0.85, run: 9, gap: 4, keep: 0.85 })
  ticks(k, NEAR_TOP, { h: 16, density: 0.7, colors: [SHADE, NIGHT, C.pine], w: 4, lit: 0.3 })
  ticks(k, NEAR_R_TOP, { h: 16, density: 0.7, colors: [SHADE, NIGHT, C.pine], w: 4, lit: 0.3 })
  for (const [x, sc] of [[-700, 0.42], [-470, 0.34], [-300, 0.3], [330, 0.36], [520, 0.4], [700, 0.44]]) darkFern(k, x, heightAt(x < 0 ? NEAR_TOP : NEAR_R_TOP, x) + 8, sc, { n: 5, colors: [SHADE, NIGHT], lit: 0.5 })
  const lbank = STREAM.bot.slice(NI, NI + 40)
  const rbank = STREAM.top.slice(TI, TI + 40)
  ticks(k, lbank, { h: 14, density: 0.95, colors: [SHADE, NIGHT, C.pine], w: 3.6, lit: 0.35, lean: 0.25, step: 5 })
  ticks(k, rbank, { h: 14, density: 0.95, colors: [SHADE, NIGHT, C.pine], w: 3.6, lit: 0.35, lean: -0.25, step: 5 })
  ticks(k, lbank.map((p) => [p[0] - 10, p[1] + 6]), { h: 18, density: 0.6, colors: [SHADE, NIGHT], w: 4, lit: 0.2, lean: 0.1, step: 8 })
  ticks(k, rbank.map((p) => [p[0] + 10, p[1] + 6]), { h: 18, density: 0.6, colors: [SHADE, NIGHT], w: 4, lit: 0.2, lean: -0.1, step: 8 })
  rock(k, -160, 262, 34, 20, { rim: C.ivory })
  rock(k, -124, 276, 16, 9, { rim: C.mist, cracks: false })
  rock(k, 196, 250, 26, 15, { rim: C.ivory })
  rock(k, 238, 384, 40, 22, { rim: C.mist })
  rock(k, -250, 424, 46, 26, { rim: C.mist })
  nightCycad(k, -560, 470, 0.9)
  nightCycad(k, -236, 352, 0.72)
  nightCycad(k, 214, 470, 0.8)
  k.sway({ root: [272, 304], height: 120, amp: 2.5, phase: 0.3 }, () => {
    const stem = [[272, 304], [266, 256], [256, 206]]
    k.wax(stem, { color: NIGHT, w: 5.5, p: 1.15, hand: 0.4 })
    k.wax(stem.map((p) => [p[0] - 2.2, p[1]]), { color: C.dusk, w: 2, p: 0.8, hand: 0.4 })
    for (let i = 1; i < 5; i++) {
      const p = lerp2(stem[0], stem[2], i / 5)
      k.wax([[p[0] - 4, p[1] + 1], [p[0] + 4, p[1] - 1]], { color: SHADE, w: 3, p: 1, hand: 0 })
    }
    k.wax([[256, 210], [254, 196]], { color: C.umber, w: 6, p: 1, hand: 0.2 })
    sleepyFly(k, 258, 194, 1.15, { flip: true, rot: 0.1 })
  })
  return k
}

function fore(S) {
  const k = S.layer('fore', { rho: 1.5 })
  const f = { colors: [SHADE, LINE], halo: C.dusk, rim: false }
  darkFern(k, -700, 400, 1.9, { ...f, lean: 0.3, spread: 1.6, n: 7 })
  darkFern(k, 640, 380, 1.9, { ...f, lean: -0.5, spread: 1.7, n: 7 })
  darkFern(k, 520, 440, 1.4, { ...f, lean: -0.35, spread: 1.9, n: 6 })
  for (const side of [-1, 1]) {
    darkFern(k, side * 360, 660, 1.9, { ...f, lean: -side * 0.3, n: 7 })
    darkFern(k, side * 680, 680, 2.3, { ...f, lean: -side * 0.2, n: 7 })
  }
}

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

const LOOP = 14
const AX = [[0, A0 - 6], [1.8, A0 + 12], [2.25, A0 + 4], [2.7, A0 + 22, E.out], [3.15, A0 - 6, E.out], [3.8, A0 - 18], [5, A0 - 10], [9.6, A0 - 10], [11.6, A0 - 52], [13, A0 - 30], [14, A0 - 6]]
const BX = [[0, B0 + 8], [2.2, B0], [4.6, B0 - 4], [5.2, B0 + 8], [5.75, B0 - 40, E.out], [6.35, B0 + 14, E.out], [7.2, B0 + 2], [9.6, B0 + 2], [11.6, B0 + 36], [14, B0 + 8]]
const SXK = [[0, S0], [2.4, S0], [3.1, S0 + 6], [5.5, S0 + 4], [6.1, S0 - 4], [8, S0 - 2], [10.5, S0], [14, S0]]
const TAIL = [[0, 0.2], [2.25, 0.24], [2.62, -0.12], [3.05, 1.25, E.in], [3.35, 1.1, E.out], [4.2, 0.9], [5.3, 0.42], [5.62, 0.38], [5.92, -0.22], [6.25, 0.9, E.in], [6.6, 0.75, E.out], [7.8, 0.28], [10.5, 0.18], [14, 0.2]]
const TW = [0.3, 0.25, 0.2, 0.15, 0.1]
const tailRots = (u) => TW.map((w, i) => w * key(u - i * 0.035, TAIL))

function action(S) {
  const B = allosaurus(S, 'alloB', { s: 0.5, rho: 1.07, ground: gB, flip: true, gait: 0.3, colors: { base: C.bark, back: C.bark, warm: C.umber } })
  const St = stegosaurus(S, 'stego', { s: 0.8, rho: 1.14, ground: gS, phase: 3.3, part: 'body', scenery: knoll })
  const Yo = stegosaurus(S, 'young', { s: 0.34, shadow: false, rho: 1.14, ground: gS, young: true, dy: 4, colors: { base: C.moss, back: C.butter, far: C.pine, plate: C.peach, blush: C.butter, spike: C.sand, rim: C.ivory } })
  const SL = stegosaurus(S, 'stegoLegs', { s: 0.8, rho: 1.14, ground: gS, phase: 3.3, part: 'legs' })
  const box = { fx: null }
  S.live('air', { rho: 1.14 }, (k, t, env) => box.fx && box.fx(k, t, env))
  nearGround(S)
  const A = allosaurus(S, 'alloA', { s: 1.15, rho: 1.22, ground: gA })
  const state = { flush: 0 }
  const poked = { s: -100, a: -100, b: -100, seen: null }
  const hit = (p, c, r) => Math.hypot(p.x - c[0], p.y - c[1]) < r
  const lash = (d) => (d < 0 || d > 1.5 ? 0 : d < 0.3 ? E.out(d / 0.3) : 1 - E.io((d - 0.3) / 1.2))
  const snap = (d) => (d < 0 || d > 0.9 ? 0 : d < 0.15 ? E.out(d / 0.15) : d < 0.3 ? 1 - E.in((d - 0.15) / 0.15) : 0.3 * (1 - E.io((d - 0.3) / 0.6)))
  S.tick((time, env) => {
    const t = Math.floor(time * 12) / 12
    const u = ((t % LOOP) + LOOP) % LOOP
    if (env.poke && env.poke.age >= 0 && env.poke.age < 0.3) {
      const id = Math.round((time - env.poke.age) * 100)
      if (id !== poked.seen) {
        poked.seen = id
        const at = time - env.poke.age
        if (hit(env.poke, [St.state.x + 30, 80], 140)) poked.s = at
        else if (hit(env.poke, [A.state.x + 60, 140], 190)) poked.a = at
        else if (hit(env.poke, [B.state.x - 30, 50], 90)) poked.b = at
      }
    }
    const ls = lash(time - poked.s)
    const sa = snap(time - poked.a)
    const sb = snap(time - poked.b)
    const sx = key(u, SXK)
    const rots = tailRots(u).map((r, i) => r + TW[i] * 1.2 * lash(time - poked.s - i * 0.035))
    const whip = key(u, [[0, 0], [2.3, 0], [2.7, -0.04], [3.0, 0.05], [3.3, 0.06], [4.2, 0], [5.9, 0], [6.1, 0.04], [6.6, 0], [14, 0]])
    const sq = {
      x: sx,
      tail: rots,
      pitch: whip + key(u, [[0, 0], [5.6, 0], [5.9, -0.08, E.out], [6.5, -0.03], [7.4, 0], [14, 0]]),
      wag: key(u, [[0, 0.5], [2.5, 0.2], [7, 0.3], [10.5, 0.6], [14, 0.5]]),
      up: key(u, [[0, 0.15], [2.4, 0.1], [3.0, 0.4], [5.4, 0.2], [5.9, 0.7, E.out], [6.6, 0.45], [8, 0.2], [14, 0.15]]),
      nod: key(u, [[0, 0], [5.8, 0], [5.95, -0.25], [6.4, 0.1], [7, 0], [14, 0]]),
      pant: key(u, [[0, 0], [3.4, 0], [4.2, 1], [9.5, 1], [11, 0], [14, 0]]),
      step: { foreN: key(u, [[0, 0], [5.7, 0], [5.85, 12], [6.0, 0, E.in], [14, 0]]), foreF: key(u, [[0, 0], [6.05, 0], [6.2, 9], [6.35, 0, E.in], [14, 0]]) }
    }
    St.pose(t, sq)
    SL.pose(t, sq)
    state.flush = Math.max(key(u, [[0, 0], [2.4, 0], [3.2, 1], [6.8, 1], [10.5, 0], [14, 0]]), ls)

    A.pose(t, {
      x: key(u, AX),
      crouch: key(u, [[0, 0.3], [1.8, 0.35], [2.25, 1], [2.7, 0.3, E.out], [3.15, 0.05, E.out], [5, 0], [9.6, 0], [11.6, 0.4], [14, 0.3]]),
      pitch: key(u, [[0, 0.06], [1.8, 0.08], [2.25, -0.04], [2.7, 0.18, E.out], [3.15, -0.04, E.out], [5, 0], [9.6, 0], [11.6, 0.1], [14, 0.06]]),
      reach: key(u, [[0, 0.35], [1.8, 0.4], [2.25, -0.25], [2.72, 0.55, E.out], [3.15, -0.35, E.out], [5, 0], [6.1, 0.3], [7, 0], [9.6, 0], [11.6, 0.5], [14, 0.35]]),
      raise: key(u, [[0, 0], [2.75, 0], [3.15, 0.75, E.out], [5, 0.25], [9.6, 0.2], [11.6, 0], [14, 0]]),
      jaw: key(u, [[0, 0.04], [1.8, 0.1], [2.25, 0.3], [2.66, 1.0, E.out], [2.82, 0.02, E.in], [3.3, 0.4], [5, 0.1], [6.0, 0.35], [6.6, 0.08], [10.5, 0.05], [14, 0.04]]) + sa * 0.9,
      nod: -sa * 0.12,
      arms: key(u, [[0, 0], [2.25, -0.3], [2.72, 1, E.out], [3.3, 0.2], [5, 0], [14, 0]]),
      tail: key(u, [[0, 0], [2.25, -0.1], [2.72, 0.25], [3.3, -0.2], [5, 0], [14, 0]]),
      wag: key(u, [[0, 0.3], [2.2, 0.2], [3.2, 1], [5, 0.5], [10.5, 0.3], [14, 0.3]]),
      pant: key(u, [[0, 0], [3.6, 0], [4.6, 1], [5.2, 0.4], [6.8, 1], [9.8, 1], [11, 0], [14, 0]]),
      look: St.state.tip
    })

    B.pose(t, {
      x: key(u, BX),
      crouch: key(u, [[0, 0.3], [2.2, 0.3], [3.0, 0.1], [4.6, 0.3], [5.2, 0.9], [5.75, 0.3, E.out], [6.35, 0.05], [9.6, 0], [11.6, 0.4], [14, 0.3]]),
      pitch: key(u, [[0, 0.06], [2.6, 0.06], [3.1, -0.06], [4.6, 0.04], [5.2, -0.05], [5.75, 0.18, E.out], [6.3, -0.1, E.out], [7.5, 0], [9.6, 0], [11.6, 0.08], [14, 0.06]]),
      reach: key(u, [[0, 0.35], [2.6, 0.35], [3.1, -0.1], [4.6, 0.2], [5.2, -0.2], [5.77, 0.55, E.out], [6.3, -0.3, E.out], [7.5, 0], [9.6, 0], [11.6, 0.45], [14, 0.35]]),
      raise: key(u, [[0, 0], [2.7, 0], [3.1, 0.7, E.out], [4.6, 0.2], [5.2, 0], [5.8, 0], [6.3, 0.8, E.out], [7.6, 0.25], [9.6, 0.2], [11.6, 0], [14, 0]]),
      jaw: key(u, [[0, 0.04], [2.8, 0.06], [3.2, 0.3], [4.6, 0.1], [5.2, 0.25], [5.72, 0.9, E.out], [5.88, 0.02, E.in], [6.3, 0.3], [7.5, 0.06], [14, 0.04]]) + sb * 0.9,
      nod: -sb * 0.12,
      arms: key(u, [[0, 0], [5.2, -0.3], [5.77, 0.8, E.out], [6.4, 0.1], [7.5, 0], [14, 0]]),
      wag: key(u, [[0, 0.3], [5.2, 0.3], [6.1, 1], [7.5, 0.5], [10.5, 0.3], [14, 0.3]]),
      pant: key(u, [[0, 0], [7.2, 0], [8, 1], [10, 1], [11.2, 0], [14, 0]]),
      look: St.state.head
    })

    const duck = Math.max(key(u, [[0, 0], [2.2, 0], [2.6, 1], [4.0, 1], [5.0, 0.1], [5.5, 0.1], [5.8, 1], [6.8, 1], [8, 0], [14, 0]]), 0)
    Yo.pose(t, {
      x: sx + 26 - duck * 6,
      crouch: duck * 0.9,
      up: key(u, [[0, 0.5], [2.2, 0.7], [2.6, -0.2], [4.0, -0.2], [5.0, 0.5], [5.6, 0.3], [5.8, -0.2], [6.8, -0.2], [8.2, 0.6], [14, 0.5]]),
      wag: 1 - duck,
      blink: duck > 0.8 ? 1 : 0,
      look: u > 4.4 && u < 8.4 ? B.state.eye : A.state.eye
    })
  })
  const act = { A, B, St, Yo, state }
  box.fx = effects(act)
  return act
}

function puff(k, x, y, r, p, i) {
  const Rp = rng('hunt-puff', i)
  k.scribble(puffShape(x, y, r, Rp), { color: i % 3 === 0 ? C.dusk : C.slate, w: Math.max(5, r * 0.5), p, angle: -14 + i * 23, register: 0, seed: i, boil: 0.4 })
  k.wax(arc(x, y - r * 0.12, r * 0.82, Math.PI * 1.12, Math.PI * 1.88, 6, r * 0.62), { color: C.mist, w: Math.max(2.6, r * 0.2), p: Math.min(1, p * 1.3), seed: 500 + i, boil: 0.4 })
  k.wax(arc(x + r * 0.1, y - r * 0.2, r * 0.5, Math.PI * 1.2, Math.PI * 1.7, 4, r * 0.4), { color: C.ivory, w: Math.max(2.2, r * 0.12), p: Math.min(1, p * 1.2), seed: 540 + i, boil: 0.4 })
}

const DUST = [
  [2.25, A0 + 20, -1, 3, 1.2, gA],
  [2.7, A0 + 120, 1, 4, 1.6, gA],
  [3.15, A0 - 20, -1, 4, 1.6, gA],
  [3.1, S0 + 30, -1, 2, 1, gS],
  [5.75, B0 - 30, -1, 3, 0.7, gB],
  [6.3, B0 + 30, 1, 2, 0.7, gB],
  [5.9, S0 + 80, 1, 2, 0.9, gS]
]

function effects(act) {
  return (k0, t, env) => {
    const u = ((t % LOOP) + LOOP) % LOOP
    const fl = act.state.flush
    if (fl > 0.03) {
      for (let i = 0; i < act.St.plates.length; i++) {
        const pl = act.St.plateAt(i)
        if (pl.far || pl.h < 9) continue
        k0.scribble(pl.upper, { color: C.rose, w: clamp(pl.h * 0.22, 3, 7), p: 0.95 * fl, angle: 24, register: 0, seed: 40 + i, boil: 0.3, rows: 20 })
        if (pl.h > 14) k0.wax([lerp2(pl.base, pl.tip, 0.5), lerp2(pl.base, pl.tip, 0.86)], { color: C.tangerine, w: clamp(pl.h * 0.2, 3, 6), p: 0.75 * fl, seed: 80 + i, boil: 0.3, hand: 0.4 })
        k0.wax([lerp2(pl.upper[0], pl.upper[1], 0.3), pl.upper[1], pl.upper[2], pl.upper[3], lerp2(pl.upper[3], pl.upper[4], 0.7)], { color: C.ivory, w: 2.4, p: 0.9, seed: 120 + i, boil: 0.2, hand: 0.4 })
      }
    }
    for (let i = 0; i < DUST.length; i++) {
      const [t0, x0, dir, n, size, g] = DUST[i]
      const age = u - t0
      if (age < 0 || age > 2.2) continue
      const q = age / 2.2
      for (let j = 0; j < n; j++) {
        const Rj = rng('hunt-dust', i, j)
        const e = 1 - Math.pow(1 - q, 2)
        const x = x0 + dir * (6 + (18 + 30 * Rj()) * e * size) + (Rj() - 0.5) * 14 * size
        const y = g(x0) - 3 - (8 + 22 * Rj()) * e * size
        const r = (5 + (9 + 9 * Rj()) * e) * size
        const p = 0.85 * smooth(0, 0.14, q + 0.02 - j * 0.02) * (1 - smooth(0.4, 1, q))
        if (p < 0.04) continue
        puff(k0, x, y, r, p, i * 10 + j)
      }
    }
    const sw = key(u, [[0, 0], [2.86, 0], [3.0, 1], [3.3, 1], [3.8, 0], [6.0, 0], [6.12, 0.6], [6.32, 0.6], [6.8, 0], [14, 0]])
    if (sw > 0.03) {
      const sxk = (v) => key(v, SXK)
      for (let a = 0; a < 3; a++) {
        const pts = []
        for (let q = 0; q <= 7; q++) {
          const v = Math.min(u, 3.3 + (u > 5 ? 3 : 0)) - 0.3 + (0.3 * q) / 7 - a * 0.015
          const tip = act.St.tailTip(sxk(v), tailRots(v))
          const hip = [sxk(v), gS() - 98]
          const d = Math.hypot(tip[0] - hip[0], tip[1] - hip[1]) || 1
          const ext = 8 + a * 12
          pts.push([tip[0] + ((tip[0] - hip[0]) / d) * ext, tip[1] + ((tip[1] - hip[1]) / d) * ext])
        }
        k0.wax(pts, { color: a === 1 ? C.mist : C.dusk, w: 3.2, p: 0.85 * sw, seed: 300 + a, boil: 0.3, hand: 0.4 })
      }
    }
    for (let i = 0; i < 7; i++) {
      const Rm = rng('hunt-moth', i)
      const side = i % 2 ? 1 : -1
      const hx = side * (190 + 250 * Rm())
      const hy = -250 + 230 * Rm()
      const pull = smooth(0.05, 0.6, env.f ?? 0) * 0.75
      const cx = lerp(hx, MOON[0] + side * 60 * Rm(), pull)
      const cy = lerp(hy, MOON[1] + (Rm() - 0.5) * 120, pull)
      const sp = 0.35 + 0.3 * Rm()
      const ph = Rm() * TAU
      const x = cx + Math.sin(t * sp + ph) * 34 + Math.sin(t * sp * 2.7 + ph * 2) * 9
      const y = cy + Math.sin(t * sp * 1.6 + ph * 1.3) * 22 + Math.sin(t * 3.1 + ph) * 4
      moth(k0, x, y, t, i, { s: 0.8 + 0.4 * Rm() })
    }
  }
}

export default {
  id: 'hunt',
  ma: 149,
  ratio: 5,
  center: [0, -20],
  paper: '#1F2A44',
  alt: 'Night, 149 million years ago. Under a huge full moon two Allosaurus close in on a Stegosaurus by a stream. One lunges, the spiked tail swings up and meets only air, the other feints from across the water, and a young Stegosaurus shelters under its parent.',
  portal: { at: MOON, hole },
  build(S) {
    sky(S)
    S.portal()
    moon(S)
    far(S)
    plain(S)
    action(S)
    fore(S)
  }
}
