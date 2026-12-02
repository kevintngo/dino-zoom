import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, arc, spline, along, lerp2 } from '../engine/geom.js'
import { lay, bands, ridge, heightAt, streak, grassLine, spiral } from '../kit/paint.js'
import { fern, frond, conifer, bush, fiddlehead } from '../kit/plants.js'
import { coat, tint } from '../kit/beast.js'
import { sauropod } from '../kit/sauropod.js'
import { stego } from '../kit/giants-stego.js'
import { dragonfly } from '../kit/bugs.js'

const SAGE = '#A9C0A0'
const FOG = '#E6EEE8'
const HAZE = '#9CC2C6'

const AT = [0, -10]
const DR = 100
const TIP = [0, -152]
const SUN = [-252, -104]
const R0 = rng('giants-hole')
const hole = ellipse(AT[0], AT[1], DR, DR, 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.3) + 0.006 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})
const onDrop = (a, r = DR) => [AT[0] + Math.cos(a) * r, AT[1] + Math.sin(a) * r]
const NECK_A = 3.93
const NECK_L = [onDrop(3.6), onDrop(3.78), onDrop(NECK_A), [-52, -97], [-33, -112], [-18, -127], [-7, -141], TIP]
const NECK_R = NECK_L.map((p) => [-p[0], p[1]])

function umbrella(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'umbrella', x, y)
  const colors = o.colors ?? [C.teal, C.lagoon]
  const tw = clamp(h * 0.04, 3, 13)
  const lean = (R() - 0.5) * h * 0.06
  const top = [x + lean, y - h * 0.84]
  k.sway({ root: [x, y], height: h, amp: o.amp ?? 2, phase: R() }, () => {
    k.wax([[x, y], [x + lean * 0.4, y - h * 0.5], top], { color: o.trunk ?? colors[0], w: tw * 1.5, p: o.tp ?? 0.9, hand: 0.4 })
    const n = o.n ?? 7
    const span = h * (o.wide ?? 0.28)
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const a = Math.PI + t * Math.PI
      const len = span * (0.8 + 0.35 * R())
      const tip = [top[0] + Math.cos(a) * len, top[1] + Math.sin(a) * len * 0.5 + len * 0.22 * Math.abs(Math.cos(a))]
      const mid = [top[0] + Math.cos(a) * len * 0.5, top[1] + Math.sin(a) * len * 0.5 - len * 0.04]
      k.wax([top, mid, tip], { color: o.trunk ?? colors[0], w: Math.max(2.4, tw * 0.5), p: (o.tp ?? 0.9) * 0.9, hand: 0.5 })
      const r = len * (0.3 + 0.1 * R())
      const b = dense(ellipse(tip[0], tip[1] - r * 0.1, r * 1.3, r * 0.8, 8, (R() - 0.5) * 0.4), true, 8)
      k.scribble(b, { color: colors[i % colors.length], w: clamp(r * 0.55, 5, 18), p: o.p ?? 0.85, angle: -16 + 32 * R(), register: 0.35 })
      if (o.pen) k.pen(arc(tip[0], tip[1] - r * 0.1, r * 1.2, Math.PI * (1.05 + 0.1 * R()), Math.PI * 1.95, 6, r * 0.75), { ink: o.pen, w: 2.4, p: 0.42 })
    }
    if (o.pen) k.pen([[x - tw * 0.75, y], [x - tw * 0.75 + lean * 0.4, y - h * 0.5], [top[0] - tw * 0.6, top[1] + h * 0.06]], { ink: o.pen, w: 2.6, p: 0.45 })
  })
}

function reed(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'reed', x, y)
  const lean = o.lean ?? (R() - 0.5) * 0.16
  const nodes = clamp(Math.round(h / 20), 4, 11)
  k.sway({ root: [x, y], height: h, amp: o.amp ?? 4, phase: R() }, () => {
    const stem = []
    for (let i = 0; i <= nodes; i++) {
      const t = i / nodes
      stem.push([x + Math.sin(lean) * h * t + Math.sin(t * 3 + R() * 6) * 1.5, y - Math.cos(lean) * h * t])
    }
    for (let i = 1; i < nodes; i++) {
      const p = stem[i]
      const len = h * 0.2 * Math.sin(Math.PI * Math.pow(i / nodes, 0.8)) + h * 0.03
      const n = 5 + Math.floor(R() * 2)
      for (let j = 0; j < n; j++) {
        const a = -Math.PI / 2 + lean + (j / (n - 1) - 0.5) * 2.4
        k.wax([p, [p[0] + Math.cos(a) * len * 0.6, p[1] + Math.sin(a) * len * 0.5 + len * 0.04], [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len * 0.8]], { color: R() < 0.3 ? o.alt ?? C.leaf : o.color ?? C.deep, w: 3 + R() * 1.6, p: 0.6 + 0.3 * R(), hand: 0.4 })
      }
    }
    k.wax(stem, { color: o.stem ?? C.deep, w: clamp(h * 0.04, 3.6, 8), p: 0.95, hand: 0.4 })
    if (o.pen !== false) k.pen(stem, { ink: 'blue', w: 2.4, p: 0.4, hand: 0.4 })
    const tip = stem[nodes]
    k.wax([[tip[0], tip[1] + 3], [tip[0] + Math.sin(lean) * 10, tip[1] - 10]], { color: o.tip ?? C.moss, w: 6, p: 0.95, hand: 0.2 })
  })
}

function sky(S) {
  const k = S.layer('sky', { rho: 0.2 })
  bands(k, -800, 800, [
    { y0: -800, y1: -560, color: C.sky, w: 54, p: 0.78 },
    { y0: -600, y1: -400, color: C.mist, w: 52, p: 0.9 },
    { y0: -440, y1: -250, color: C.mist, w: 46, p: 0.8 },
    { y0: -300, y1: -150, color: FOG, w: 44, p: 0.95 },
    { y0: -190, y1: -50, color: C.ivory, w: 40, p: 0.95 },
    { y0: -80, y1: 20, color: C.peach, w: 32, p: 0.46 },
    { y0: -10, y1: 150, color: C.butter, w: 34, p: 0.55 },
    { y0: 120, y1: 300, color: C.ivory, w: 44, p: 0.8 }
  ])
  bands(k, -800, 800, [
    { y0: -520, y1: -330, color: C.sky, w: 30, p: 0.4, n: 3, len: 300 },
    { y0: -330, y1: -200, color: C.mist, w: 26, p: 0.5, n: 3, len: 260 },
    { y0: -150, y1: -70, color: C.peach, w: 22, p: 0.36, n: 2, len: 260 },
    { y0: -60, y1: 60, color: C.ivory, w: 22, p: 0.6, n: 3, len: 240 }
  ])
  const [sx, sy] = SUN
  k.wax(spiral(sx, sy, 62, 2.4, { inward: true, core: 0.5, start: 0.6 }), { color: C.butter, w: 22, p: 0.42, hand: 1.6 })
  k.wax(spiral(sx, sy, 34, 3, { inward: true, core: 0.05, start: 1.2 }), { color: C.butter, w: 15, p: 1.05, hand: 1.2 })
  k.wax(spiral(sx - 2, sy - 3, 19, 2, { inward: true, core: 0.1, start: 4 }), { color: C.ivory, w: 11, p: 0.9, hand: 1.2 })
  const R = rng('giants-sky')
  streak(k, sx + 18, sy + 20, 190, { color: FOG, under: C.ivory, n: 4, h: 8, p: 0.98 })
  streak(k, sx - 44, sy - 16, 120, { color: C.ivory, n: 3, h: 6, p: 0.85 })
  const clouds = [
    [150, -236, 230, C.mist],
    [-330, -300, 200, C.mist],
    [380, -120, 190, C.peach],
    [-60, -420, 300, C.mist],
    [330, -520, 280, C.sky],
    [-420, -600, 320, C.sky],
    [80, -660, 300, C.sky],
    [-520, -170, 160, C.peach],
    [560, -330, 220, C.mist]
  ]
  for (const [x, y, len, under] of clouds) streak(k, x, y, len, { color: C.ivory, under, n: 4 + Math.floor(R() * 3), h: 7 + R() * 3, p: 0.8 })
  const far = [
    [-820, 62],
    [-640, 40],
    [-520, 14],
    [-440, 26],
    [-330, 52],
    [-200, 60],
    [-60, 44],
    [60, 30],
    [150, 8],
    [230, 20],
    [340, 48],
    [480, 30],
    [600, 42],
    [820, 60]
  ]
  ridge(k, far, 320, { colors: [C.mist, C.sky, FOG], w: 28, p: 0.9, ps: [0.95, 0.5, 0.4], angle: 4, line: false })
  const near = [
    [-820, 78],
    [-600, 84],
    [-420, 70],
    [-260, 82],
    [-120, 88],
    [40, 76],
    [200, 84],
    [360, 72],
    [560, 84],
    [820, 76]
  ]
  ridge(k, near, 320, { colors: [HAZE, C.mist, C.sky], w: 26, p: 0.9, ps: [0.9, 0.55, 0.3], angle: -5, line: false })
  for (const [x, y, len] of [[-360, 66, 260], [120, 62, 300], [520, 70, 240], [-680, 70, 220]]) streak(k, x, y, len, { color: FOG, n: 3, h: 6, p: 0.85 })
}

function pterosaurs(k, t) {
  for (let i = 0; i < 3; i++) {
    const R = rng('giants-ptero', i)
    const s = 15 + 8 * R()
    const range = 1900
    const x = -950 + ((((-640 + i * 470 + 260 * R() + (10 + 4 * R()) * t) % range) + range) % range)
    const y = -246 + i * 44 + 40 * R() + 14 * Math.sin(t * 0.19 + i * 2.1)
    const flap = 0.16 * Math.sin(t * 0.9 + i * 1.7) + 0.05 * Math.sin(t * 2.3 + i)
    const tilt = 0.1 * Math.sin(t * 0.19 + i * 2.1 + 1.2)
    k.at({ x, y, rot: tilt }, () => {
      const near = [[0, 0], [-s * 0.5, -s * (0.3 + flap)], [-s * 1.25, s * (0.1 - flap * 0.6)]]
      const farW = [[0, 0], [s * 0.34, -s * (0.36 + flap)], [s * 0.72, -s * (0.04 + flap * 0.5)]]
      k.wax(near, { color: C.slate, w: 3.4, p: 0.62, hand: 0.3, seed: i * 10 + 1, boil: 0.2 })
      k.wax(farW, { color: C.slate, w: 3, p: 0.5, hand: 0.3, seed: i * 10 + 2, boil: 0.2 })
      k.pen(near, { ink: 'graphite', w: 2.2, p: 0.6, hand: 0.3, seed: i * 10 + 3 })
      k.pen([[-s * 0.2, s * 0.06], [s * 0.3, s * 0.02], [s * 0.72, s * 0.14]], { ink: 'graphite', w: 2.4, p: 0.7, hand: 0.2, seed: i * 10 + 4 })
      k.pen([[s * 0.3, s * 0.02], [s * 0.1, -s * 0.16]], { ink: 'graphite', w: 2.2, p: 0.6, hand: 0.1, seed: i * 10 + 5 })
      k.pen([[-s * 0.2, s * 0.06], [-s * 0.7, s * 0.2], [-s * 1.1, s * (0.24 + flap * 0.3)]], { ink: 'graphite', w: 2, p: 0.5, hand: 0.2, seed: i * 10 + 6 })
      k.pen([[-s * 1.1, s * (0.16 + flap * 0.3)], [-s * 1.2, s * (0.3 + flap * 0.3)]], { ink: 'graphite', w: 2.4, p: 0.6, hand: 0, seed: i * 10 + 7 })
    })
  }
}

function valley(k) {
  const R = rng('giants-valley')
  const trees = []
  for (let i = 0; i < 50; i++) {
    const x = -800 + i * 33 + (R() - 0.5) * 20
    const d = Math.abs(x)
    trees.push([x, 102 + (R() - 0.5) * 6, (46 + 40 * R()) * (0.8 + clamp((d - 150) / 500) * 0.7), R()])
  }
  trees.sort((a, b) => a[2] - b[2])
  for (const [x, y, h, r] of trees) {
    if (r < 0.6) umbrella(k, x, y, h * 1.2, { amp: 1.2, colors: [HAZE, C.mist, HAZE], trunk: HAZE, wide: 0.32, n: 5, p: 0.9 })
    else conifer(k, x, y, h, { needles: false, line: false, colors: [HAZE, C.mist], trunk: HAZE, amp: 1.2 })
  }
  const top = [
    [-820, 104],
    [-560, 98],
    [-300, 104],
    [-80, 100],
    [140, 104],
    [380, 98],
    [600, 104],
    [820, 100]
  ]
  ridge(k, top, 420, { colors: [SAGE, FOG, HAZE], w: 24, p: 0.95, ps: [0.95, 0.5, 0.35], angle: 2, line: false })
  for (let i = 0; i < 9; i++) streak(k, -720 + i * 180 + (R() - 0.5) * 80, 92 + R() * 8, 170 + R() * 120, { color: FOG, n: 3, h: 6, p: 0.8 })
}

function scene(S, name, rho, paint) {
  const into = S.puppet(name, { rho })
  into.rig.bone('still', { parent: null })
  into.ink.bind(into.rig.rigid('still'), () => paint(into.ink))
  return into
}

function bandsOf(k, t, rows, seed) {
  rows.forEach((r, i) => {
    const range = 2400
    const x = -1200 + ((((r[0] + r[5] * t) % range) + range) % range)
    const edge = smooth(-1200, -1000, x) * (1 - smooth(1000, 1200, x))
    const len = r[2]
    const y = r[1] + 2.5 * Math.sin(t * 0.23 + i * 1.9)
    const sag = 5 * Math.sin(t * 0.17 + i)
    k.wax([[x - len / 2, y + 1], [x - len / 6, y - 3 + sag * 0.5], [x + len / 5, y + 2 - sag * 0.5], [x + len / 2, y]], { color: r[6] ?? FOG, w: r[3], p: r[4] * edge * (0.86 + 0.14 * Math.sin(t * 0.31 + i * 2.4)), seed: seed + i, boil: 0.16, hand: 0.9 })
  })
}

const MIST = [
  [-700, 52, 520, 18, 0.45, 5],
  [620, 60, 560, 20, 0.45, 4],
  [-1050, 102, 600, 12, 0.62, 8],
  [330, 105, 380, 11, 0.6, 9, C.ivory],
  [-420, 108, 440, 11, 0.55, 6],
  [860, 106, 500, 12, 0.55, 5, C.ivory]
]
const HAZES = [
  [-500, 126, 420, 13, 0.55, 7],
  [300, 132, 520, 12, 0.5, 5, C.ivory],
  [1000, 122, 460, 14, 0.5, 8],
  [-1100, 134, 380, 11, 0.5, 6],
  [-60, 118, 300, 10, 0.42, 9]
]

function plain(k) {
  const R = rng('giants-plain')
  const trees = []
  for (let i = 0; i < 26; i++) {
    const x = -800 + i * 64 + (R() - 0.5) * 36
    const d = Math.abs(x + 20)
    if (d < 300) continue
    trees.push([x, 124 + (R() - 0.5) * 8, (150 + 90 * R()) * (0.75 + clamp((d - 300) / 380) * 0.9), R()])
  }
  trees.sort((a, b) => a[2] - b[2])
  for (const [x, y, h, r] of trees) {
    if (r < 0.62) umbrella(k, x, y, h, { amp: 2, colors: [C.lagoon, C.teal, C.lagoon], trunk: C.teal, tp: 0.8, wide: 0.24, p: 0.85 })
    else conifer(k, x, y, h * 0.9, { needles: false, line: false, colors: [C.lagoon, C.teal], trunk: C.teal, amp: 2, wide: 0.22 })
  }
  const bankTop = [
    [-820, 122],
    [-600, 116],
    [-400, 122],
    [-200, 118],
    [0, 122],
    [200, 118],
    [420, 122],
    [620, 116],
    [820, 122]
  ]
  const r = ridge(k, bankTop, 330, { colors: [SAGE, C.moss, C.lagoon], w: 22, p: 0.95, ps: [0.98, 0.42, 0.3], angle: 3, line: false })
  for (let i = 0; i < 30; i++) {
    const x = -800 + i * 55 + (R() - 0.5) * 30
    if (Math.abs(x + 20) < 250 && R() < 0.6) continue
    bush(k, x, heightAt(r.top, x) + 6 + R() * 4, 9 + 8 * R(), { colors: [C.teal, C.lagoon, SAGE], n: 3, p: 0.85 })
  }
  const water = [
    [-820, 144],
    [-600, 140],
    [-380, 146],
    [-160, 142],
    [40, 146],
    [260, 141],
    [480, 146],
    [820, 142],
    [820, 340],
    [-820, 340]
  ]
  lay(k, water, [C.mist, FOG, C.sky], { w: 20, p: 0.98, ps: [1.0, 0.6, 0.4], angle: 1, turn: 2, register: 0.2, cover: [1, 0.7, 0.5] })
  for (let i = 0; i < 26; i++) {
    const x = -800 + i * 64 + (R() - 0.5) * 40
    if (Math.abs(x + 20) < 300) continue
    const y = 150 + R() * 10
    k.wax([[x - 30, y], [x, y + 2], [x + 34, y]], { color: R() < 0.5 ? C.teal : C.lagoon, w: 8, p: 0.6, hand: 0.6 })
    k.wax([[x - 18, y + 14 + R() * 8], [x + 22, y + 15 + R() * 8]], { color: C.lagoon, w: 5, p: 0.5, hand: 0.6 })
  }
  for (let i = 0; i < 9; i++) {
    const y = 148 + i * 7.5
    const half = 34 - Math.abs(i - 3) * 3 + R() * 12
    const x = SUN[0] + (R() - 0.5) * 10
    k.wax([[x - half, y], [x, y + (R() - 0.5) * 2], [x + half, y]], { color: i % 3 === 0 ? C.butter : i % 3 === 1 ? C.ivory : C.peach, w: 5.5, p: 0.85, hand: 0.6 })
  }
  for (let i = 0; i < 26; i++) {
    const x = -780 + R() * 1560
    const y = 152 + R() * 70
    k.wax([[x, y], [x + 20 + R() * 40, y + (R() - 0.5) * 2]], { color: R() < 0.5 ? C.ivory : R() < 0.5 ? C.peach : C.lagoon, w: 3.6, p: 0.6, hand: 0.4 })
  }
  for (let i = 0; i < 8; i++) {
    const x = -600 + R() * 1200
    const y = 156 + R() * 60
    k.pen([[x, y], [x + 10 + R() * 18, y + (R() - 0.5) * 2]], { ink: 'light', w: 2.2, p: 0.4, hand: 0.3 })
  }
  for (let i = 0; i < 14; i++) {
    const x = -760 + i * 112 + (R() - 0.5) * 60
    k.wax([[x - 20 - R() * 20, 142 + R() * 3], [x + 20 + R() * 20, 143 + R() * 3]], { color: C.ivory, w: 3.4, p: 0.8, hand: 0.5 })
  }
}

const BANK = [
  [-840, 236],
  [-620, 226],
  [-420, 216],
  [-220, 212],
  [-70, 218],
  [-44, 234],
  [-8, 260],
  [38, 274],
  [86, 266],
  [114, 240],
  [200, 220],
  [320, 214],
  [480, 220],
  [650, 230],
  [840, 226]
]

function bank(k) {
  const R = rng('giants-bank')
  const top = spline(BANK, false, 8)
  const r = { top }
  lay(k, [...top, [840, 900], [-840, 900]], [SAGE, C.moss, C.deep], { w: 34, p: 0.96, ps: [0.98, 0.6, 0.28], angle: 3, turn: 9, register: 0.25 })
  const edge = spline(BANK, false, 12)
  for (let i = 0; i < edge.length - 3; i += 3) if (R() < 0.75) k.wax([edge[i], edge[i + 1], edge[i + 2]].map((p) => [p[0], p[1] + 5]), { color: R() < 0.6 ? C.sand : C.ivory, w: 6, p: 0.7, hand: 0.6 })
  for (let i = 0; i < 44; i++) {
    const x = -820 + R() * 1640
    const y = heightAt(r.top, x) + 18 + R() * 80
    k.wax([[x - 16 - R() * 34, y], [x, y + (R() - 0.5) * 5], [x + 16 + R() * 34, y]], { color: R.pick([C.deep, C.moss, C.leaf, C.butter, C.pine]), w: 5 + R() * 7, p: 0.4 + 0.3 * R() })
  }
  grassLine(k, BANK.map((p) => [p[0], p[1] + 9]), { h: 10, density: 0.55, colors: [C.deep, C.moss, C.leaf], pen: 'blue' })
  for (let i = 0; i < 36; i++) {
    const x = -820 + R() * 1640
    const y = heightAt(r.top, x) + 46 + R() * 50
    k.wax([[x - 20 - R() * 40, y], [x, y + (R() - 0.5) * 5], [x + 20 + R() * 40, y]], { color: R() < 0.6 ? C.deep : C.pine, w: 8 + R() * 8, p: 0.34 + 0.2 * R() })
  }
  for (let i = 0; i < 11; i++) {
    const x = -800 + i * 150 + (R() - 0.5) * 80
    if (x > -130 && x < 300) continue
    reed(k, x, heightAt(r.top, x) + 10 + R() * 12, 26 + 22 * R(), { amp: 3, color: C.deep, alt: C.leaf, stem: C.deep, tip: C.butter })
  }
  const pool = dense([[-66, 214], [-40, 234], [-8, 258], [36, 272], [84, 266], [112, 240], [140, 216], [60, 204]], true, 6)
  coat(k, pool, { color: C.mist, w: 9, angle: 2 })
  tint(k, pool, FOG, { w: 7, p: 0.7, angle: -3, coverage: 0.6, register: 0.2 })
  k.wax([[-20, 236], [20, 240], [64, 238]], { color: C.sky, w: 4, p: 0.5, hand: 0.5 })
  k.wax([[-2, 266], [38, 277], [82, 271]], { color: C.sand, w: 4.5, p: 0.7, hand: 0.5 })
}

function footprint(k, x, y, w, h, rot) {
  k.at({ x, y, rot }, () => {
    const shape = []
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU
      const toes = Math.cos(a) > 0.1 ? 0.1 * Math.max(0, Math.cos(a * 6)) : 0
      shape.push([Math.cos(a) * w * (1 + toes) + (Math.cos(a) > 0 ? w * 0.08 : 0), Math.sin(a) * h * (1 + toes * 0.4)])
    }
    k.scribble(shape.map((p) => [p[0] * 1.14, p[1] * 1.3 - h * 0.1]), { color: C.pine, w: 8, p: 1, angle: 2, register: 0.1 })
    coat(k, shape, { color: C.lagoon, w: 8, angle: 2 })
    tint(k, shape.map((p) => [p[0] * 0.9, p[1] * 0.6 - h * 0.34]), C.teal, { w: 6, p: 0.7, angle: 0, register: 0 })
    k.wax([[-w * 0.5, h * 0.2], [0, h * 0.34], [w * 0.5, h * 0.24]], { color: C.mist, w: 5.5, p: 0.95, hand: 0.5 })
    k.wax([[-w * 0.2, h * 0.52], [w * 0.3, h * 0.56]], { color: FOG, w: 3.6, p: 0.95, hand: 0.4 })
    k.wax([[-w * 1.05, h * 0.5], [-w * 0.3, h * 1.18], [w * 0.5, h * 1.16], [w * 1.12, h * 0.5]], { color: C.moss, w: 5, p: 0.7, hand: 0.6 })
    k.pen(shape.slice(13, 24), { ink: 'blue', w: 2.4, p: 0.42 })
  })
}

function floor(k) {
  const R = rng('giants-floor')
  const top = [
    [-860, 290],
    [-600, 300],
    [-380, 312],
    [-160, 322],
    [60, 326],
    [280, 318],
    [480, 304],
    [680, 294],
    [860, 298]
  ]
  const r = ridge(k, top, 900, { colors: [C.deep, C.pine, C.moss], w: 40, p: 0.97, ps: [1.0, 0.62, 0.3], angle: -4, turn: 8, line: false })
  for (let i = 0; i < 60; i++) {
    const x = -840 + R() * 1680
    const y = heightAt(r.top, x) + 16 + R() * 440
    k.wax([[x - 18 - R() * 40, y], [x, y + (R() - 0.5) * 6], [x + 18 + R() * 40, y]], { color: R.pick([C.pine, C.moss, C.leaf, C.pine, C.moss, C.teal]), w: 6 + R() * 8, p: 0.4 + 0.3 * R() })
  }
  k.scribble([[-860, 500], [860, 480], [860, 900], [-860, 900]], { color: C.pine, w: 40, p: 0.5, angle: 3, register: 0.6 })
  k.scribble([[-860, 640], [860, 620], [860, 900], [-860, 900]], { color: C.pine, w: 44, p: 0.6, angle: -5, register: 0.6 })
  grassLine(k, top.map((p) => [p[0], p[1] + 4]), { h: 17, density: 0.6, colors: [C.deep, C.pine, C.moss, C.leaf], pen: 'blue', w: 5, step: 8 })
  const prints = [
    [-150, 392, 38, 12, -0.06],
    [-22, 436, 46, 15, 0.04],
    [-196, 492, 56, 18, -0.05],
    [-40, 560, 68, 22, 0.03],
    [300, 380, 34, 11, 0.04],
    [-470, 430, 44, 14, -0.04]
  ]
  for (const q of prints) footprint(k, ...q)
  const clear = (x, y) => prints.every((q) => Math.abs(x - q[0]) > q[2] + 50 || Math.abs(y - q[1]) > q[3] + 34)
  for (let i = 0; i < 26; i++) {
    const x = -800 + i * 64 + (R() - 0.5) * 50
    const y = heightAt(r.top, x) + 30 + R() * 190
    if (!clear(x, y)) continue
    if (R() < 0.62) fern(k, x, y, 0.42 + 0.3 * R(), { zig: true, amp: 4, colors: [C.leaf, C.deep, C.moss], line: false })
    else fiddlehead(k, x, y, 30 + 26 * R(), { color: C.leaf })
  }
  for (const [x, y, sc] of [[150, 420, 0.62], [-262, 372, 0.5], [218, 524, 0.72], [60, 372, 0.4]]) fern(k, x, y, sc, { amp: 4, colors: [C.leaf, C.moss, C.deep], stem: C.pine, n: 7 })
}

const RACHIS = [
  [610, -830],
  [552, -650],
  [496, -506],
  [432, -392],
  [360, -310],
  [280, -256],
  [200, -224],
  [128, -208],
  [70, -198],
  [30, -186],
  [8, -170],
  TIP
]

function leaflet(k, x, y, ang, len, wid, o = {}) {
  const n = 8
  const bend = o.bend ?? 0
  const axis = [[x, y]]
  const dirs = [ang]
  let px = x
  let py = y
  for (let i = 1; i <= n; i++) {
    const t = i / n
    const a = ang + bend * t * t
    px += (Math.cos(a) * len) / n
    py += (Math.sin(a) * len) / n
    axis.push([px, py])
    dirs.push(a)
  }
  const L = []
  const Rr = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = dirs[i]
    const w = wid * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 0.75) + 0.5
    L.push([axis[i][0] + Math.sin(a) * w, axis[i][1] - Math.cos(a) * w])
    Rr.push([axis[i][0] - Math.sin(a) * w, axis[i][1] + Math.cos(a) * w])
  }
  const poly = dense([...L, ...Rr.slice().reverse()], true, 5)
  const deg = (ang * 180) / Math.PI
  const lit = Math.sin(ang) * 0.6 - Math.cos(ang) * 0.8 < 0
  const dark = lit ? Rr : L
  const bright = lit ? L : Rr
  coat(k, poly, { color: o.color, w: clamp(wid * 0.8, 3.6, 11), angle: deg + 5, tight: 0.55 })
  if (o.shade) tint(k, [...axis, ...dark.slice().reverse()], o.shade, { w: clamp(wid * 0.6, 3.2, 8), p: 0.8, angle: deg - 4, register: 0.1 })
  if (o.light && wid > 4) k.wax(bright.slice(1, n - 1).map((q, i) => lerp2(q, axis[i + 1], 0.35)), { color: o.light, w: clamp(wid * 0.34, 2.6, 5), p: 0.7, hand: 0.4 })
  if (o.pen !== false) {
    k.pen(axis.slice(0, n), { ink: 'blue', w: 2.2, p: 0.4, hand: 0.4 })
    if (len > 40) {
      const m = len > 80 ? 4 : 3
      for (let j = 1; j <= m; j++) {
        const i = Math.round((j / (m + 1.4)) * n)
        const a = dirs[i]
        const w = wid * 0.72
        for (const side of [-1, 1]) {
          const va = a + side * 0.85
          k.pen([axis[i], [axis[i][0] + Math.cos(va) * w, axis[i][1] + Math.sin(va) * w]], { ink: 'blue', w: 2, p: 0.3, hand: 0.2 })
        }
      }
    }
    k.pen(dark.slice(0, n + 1), { ink: 'blue', w: 2.2, p: 0.36, hand: 0.5 })
  }
  return axis[n]
}

function bead(k, x, y, r, o = {}) {
  const pts = []
  const st = o.stretch ?? 1.25
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU - Math.PI / 2
    const pinch = 1 - 0.5 * Math.pow(Math.max(0, -Math.sin(a)), 3)
    pts.push([x + Math.cos(a) * r * pinch, y + r * st + Math.sin(a) * r * (Math.sin(a) < 0 ? st : 1)])
  }
  const sd = o.seed
  k.scribble(pts, { color: FOG, w: Math.max(3.6, r * 0.8), p: 1.15 * (o.p ?? 1), gap: Math.max(3, r * 0.4), angle: 20, register: 0, inset: 0.3, rows: 30, seed: sd })
  k.wax(arc(x, y + r * (st + 0.05), r * 0.55, 0.4, 2.6, 5), { color: C.lagoon, w: Math.max(2.6, r * 0.4), p: 0.7 * (o.p ?? 1), hand: 0.3, seed: sd != null ? sd + 1 : undefined })
  k.pen(pts, { closed: true, ink: 'blue', w: 2.3, p: 0.6 * (o.p ?? 1), seed: sd != null ? sd + 2 : undefined })
  k.pen([[x - r * 0.42, y + r * (st - 0.3)], [x - r * 0.2, y + r * (st - 0.63)]], { ink: 'white', w: Math.max(2.6, r * 0.42), p: o.p ?? 1, hand: 0, seed: sd != null ? sd + 3 : undefined })
}

function beetle(k, x, y, rot) {
  k.at({ x, y, rot }, () => {
    for (const lx of [-5, 0, 5]) {
      k.pen([[lx, -2], [lx - 2, -9], [lx - 5, -11]], { ink: 'night', w: 2, p: 0.7, hand: 0.2 })
      k.pen([[lx, 2], [lx - 2, 8], [lx - 5, 10]], { ink: 'night', w: 2, p: 0.7, hand: 0.2 })
    }
    k.pen([[10, -1.5], [15, -5], [19, -4]], { ink: 'night', w: 2, p: 0.6, hand: 0.2 })
    k.pen([[10, 1.5], [15, 5], [19, 4]], { ink: 'night', w: 2, p: 0.6, hand: 0.2 })
    const shell = ellipse(-1, 0, 9, 6.2, 14)
    coat(k, shell, { color: C.navy, w: 5, angle: 0 })
    tint(k, ellipse(-2, -2, 6, 2.6, 10), C.teal, { w: 3.2, p: 0.8, register: 0 })
    coat(k, ellipse(9.5, 0, 3.4, 3.6, 10), { color: C.black, w: 3.6 })
    k.pen(shell, { closed: true, ink: 'night', w: 2.3, p: 0.75 })
    k.pen([[-9, 0], [7, 0]], { ink: 'night', w: 2, p: 0.6, hand: 0.1 })
    k.pen([[-5, -3.4], [0, -3.8]], { ink: 'white', w: 2.4, p: 0.95, hand: 0 })
  })
}

function frondLayer(S) {
  const k = S.layer('frond', { rho: 1 })
  const R = rng('giants-frond')
  frond(k, 700, -470, 760, 3.42, { curl: -0.95, colors: [C.pine, C.deep], wide: 0.17, pairs: 34, w: 8, p: 0.95, stem: C.pine })
  frond(k, 720, -300, 430, 3.3, { curl: -0.8, colors: [C.pine, C.deep], wide: 0.2, pairs: 20, w: 8, p: 0.95, stem: C.pine })
  const path = along(spline(RACHIS, false, 5), 4)
  const total = path[path.length - 1].s
  const atDist = (d) => {
    const s = total - d
    let i = clamp(Math.floor((s / total) * (path.length - 1)), 0, path.length - 2)
    while (i > 0 && path[i].s > s) i--
    while (i < path.length - 2 && path[i + 1].s < s) i++
    const a = path[i]
    const b = path[i + 1]
    const u = clamp((s - a.s) / (b.s - a.s || 1))
    return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), a: Math.atan2(b.y - a.y, b.x - a.x) }
  }
  const leaves = []
  let d = 21
  let n = 0
  while (d < total - 20) {
    leaves.push({ q: atDist(d), d, len: clamp(8 + d * 0.33, 10, 112), th: lerp(0.8, 1.08, clamp(d / 260)), n })
    d += clamp(6 + d * 0.055, 7.5, 23)
    n++
  }
  leaves.reverse()
  const tips = {}
  for (const side of [1, -1]) {
    for (const lf of leaves) {
      const { q, th } = lf
      const len = lf.len * (side > 0 ? 0.94 : 1) * (0.9 + 0.2 * R())
      const wid = 2.6 + len * 0.092
      const ang = q.a + side * th + (R() - 0.5) * 0.14
      const far = lf.d > 520
      const tip = leaflet(k, q.x, q.y, ang, len, wid, {
        bend: side > 0 ? -0.42 - 0.2 * R() : 0.14 + 0.24 * R(),
        color: lf.n % 5 === 3 && side > 0 ? C.leaf : C.deep,
        shade: C.pine,
        light: far ? null : side > 0 ? C.leaf : C.moss,
        pen: !far
      })
      if (side < 0) tips[lf.n] = tip
    }
  }
  const rib = (d0, d1, w, o) => {
    const pts = []
    for (let dd = d0; dd > d1; dd -= 8) {
      const q = atDist(dd)
      pts.push([q.x + (o.dx ?? 0), q.y + (o.dy ?? 0)])
    }
    const e = atDist(d1)
    pts.push([e.x + (o.dx ?? 0), e.y + (o.dy ?? 0)])
    if (o.ink) k.pen(pts, { ink: o.ink, w, p: o.p, hand: 0.5 })
    else k.wax(pts, { color: o.color, w, p: o.p, hand: 0.5 })
  }
  rib(total, 300, 10.5, { color: C.pine, p: 1.12 })
  rib(330, 130, 8, { color: C.pine, p: 1.12 })
  rib(150, 44, 6, { color: C.pine, p: 1.12 })
  rib(56, 0, 4.4, { color: C.pine, p: 1.12 })
  rib(total, 240, 3.4, { color: C.moss, p: 0.8, dx: -1.5, dy: -2.6 })
  rib(260, 30, 2.6, { color: C.moss, p: 0.8, dx: -0.6, dy: -1.8 })
  rib(520, 8, 2.4, { ink: 'blue', p: 0.5, dx: 1.2, dy: 3.2 })
  for (const [id, r] of [[7, 6], [18, 6.5]]) bead(k, tips[id][0], tips[id][1] - 1, r)
  const b = atDist(238)
  beetle(k, b.x - 2, b.y - 8, b.a + Math.PI)
  return { drip: tips[13] }
}

function dropVeil(S) {
  const { ink: k, rig } = S.puppet('drop', { rho: 1, veil: true, undraw: [0.16, 0.6] })
  rig.bone('drop', { at: TIP })
  const [cx, cy] = AT
  const o = { boil: 0.3 }
  const coil = spiral(cx, cy, DR + 1, 8.2, { core: 0.02, start: 0.9, per: 16 })
  const cuts = [0, Math.round(coil.length * 0.42), Math.round(coil.length * 0.72), coil.length]
  const marks = [[0, () => k.wax(spiral(cx, cy, 10, 1.5, { core: 0.1 }), { color: FOG, w: 15, p: 1.15, hand: 0.5, ...o })]]
  for (let i = 0; i < 3; i++) marks.push([[0.01, 0.45, 0.9][i], () => k.wax(coil.slice(cuts[i], Math.min(coil.length, cuts[i + 1] + 2)), { color: FOG, w: 27, p: 1.15, hand: 0.8, ...o })])
  marks.push([0.72, () => k.wax(spiral(cx, cy, DR - 8, 2.6, { core: 0.34, start: 4, dir: -1 }), { color: C.mist, w: 22, p: 0.6, hand: 1.4, ...o })])
  marks.push([0.97, () => k.wax(arc(cx, cy, DR - 6, 1.2, 1.2 + TAU + 0.5, 30), { color: FOG, w: 26, p: 1.1, hand: 0.8, ...o })])
  marks.push([0.56, () => k.wax(arc(cx, cy - 2, 66, 3.5, 5.9, 12, 58), { color: SAGE, w: 15, p: 0.8, ...o })])
  marks.push([0.5, () => k.wax(arc(cx, cy, 52, 3.7, 5.7, 10, 42), { color: C.lagoon, w: 7, p: 0.5, ...o })])
  marks.push([0.9, () => k.wax(arc(cx, cy, 78, 0.35, 2.75, 14), { color: C.lagoon, w: 17, p: 0.62, ...o })])
  marks.push([0.58, () => k.wax(arc(cx, cy, 60, 0.7, 2.3, 12), { color: C.sky, w: 13, p: 0.55, ...o })])
  marks.push([0.93, () => k.wax(arc(cx, cy, 90, 0.5, 2.5, 14), { color: C.teal, w: 6, p: 0.55, ...o })])
  marks.push([0.4, () => k.wax(arc(cx + 4, cy + 4, 36, 0.7, 2.1, 8, 26), { color: C.peach, w: 8, p: 0.42, ...o })])
  marks.push([0.62, () => k.pen(arc(cx, cy, 74, 3.45, 4.2, 8), { ink: 'white', w: 9, p: 1, ...o })])
  marks.push([0.6, () => k.pen(arc(cx, cy, 64, 3.55, 4.08, 6), { ink: 'white', w: 7, p: 1, ...o })])
  marks.push([0.9, () => k.dot(cx - 26, cy - 74, 5, { ink: 'white' })])
  marks.push([0.92, () => k.pen(arc(cx, cy, 84, 0.5, 0.95, 5), { ink: 'white', w: 4, p: 0.9, ...o })])
  k.bind(rig.rigid('drop'), () => {
    for (const [at, draw] of marks) {
      k.order = at * marks.length
      draw()
    }
    k.order = null
  })
  rig.solve()
  return rig
}

function dropRim(S) {
  const { ink: k, rig } = S.puppet('rim', { rho: 1 })
  rig.bone('drop', { at: TIP })
  const [cx, cy] = AT
  const aR = TAU + Math.PI - NECK_A
  k.bind(rig.rigid('drop'), () => {
    const left = spline(NECK_L, false, 4)
    const right = spline(NECK_R, false, 4)
    const neck = [...left.slice(8), ...right.slice(8).reverse(), ...arc(cx, cy, DR + 2, aR, NECK_A, 10)]
    coat(k, neck, { color: FOG, w: 9, angle: 80 })
    k.wax(arc(cx, cy, DR + 2.5, NECK_A - 0.02, aR + 0.02, 14), { color: FOG, w: 8, p: 1.15, hand: 0.5 })
    k.wax(arc(cx, cy, DR + 2, NECK_A + 0.04, aR - 0.04, 14), { color: C.mist, w: 5, p: 0.9, hand: 0.5 })
    tint(k, [...right.slice(8), ...arc(cx, cy, DR + 2, aR, 4.8, 5), [6, -128]], C.mist, { w: 6, p: 0.75, angle: 70, register: 0 })
    k.wax(arc(cx, cy, DR + 3, aR - TAU + 0.25, NECK_A - 0.25, 36), { color: C.lagoon, w: 7, p: 0.85 })
    k.wax(left.slice(6), { color: C.lagoon, w: 4.5, p: 0.6 })
    k.wax(right.slice(6), { color: C.lagoon, w: 4.5, p: 0.6 })
    k.pen([...right.slice(8).reverse(), ...arc(cx, cy, DR + 3, aR - TAU + 0.2, 2.3, 26)], { ink: 'blue', p: 0.64, w: 3 })
    k.pen([...left.slice(8).reverse(), ...arc(cx, cy, DR + 3, NECK_A - 0.2, 2.0, 22)], { ink: 'blue', p: 0.62, w: 3 })
    k.pen(arc(cx, cy, DR + 5.5, 0.15, 2.4, 20), { ink: 'deep', p: 0.6, w: 3 })
    k.pen(arc(cx, cy, DR + 6, 3.2, 3.7, 6), { ink: 'light', p: 0.5, w: 2.6 })
    k.pen([[-20, -116], [-9, -133], [-3, -146]], { ink: 'white', w: 3.6, p: 1, hand: 0.2 })
  })
  rig.solve()
  return rig
}

function ripples(k, t, at) {
  if (at.down < 0.5) return
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.36 + i / 3) % 1
    const r = 5 + 26 * u
    const p = 0.62 * (1 - u) * smooth(0, 0.12, u) * at.down
    if (p < 0.06) continue
    k.pen(arc(at.mouth[0] - 2, at.mouth[1] + 1, r, Math.PI * 0.94, Math.PI * 2.06, 9, r * 0.26), { ink: 'blue', w: 2.2, p, hand: 0.3, seed: 40 + i, boil: 0.3 })
  }
}

function drip(S, tip, seen) {
  S.live('drip', { rho: 1 }, (k, t) => {
    const T = 7.2
    const u = (t % T) / T
    const [x, y] = tip
    if (u < 0.62) {
      const g = u / 0.62
      bead(k, x, y - 1, 2.2 + 4.6 * g, { stretch: 1.2 + 0.5 * g * g, seed: 10 })
    } else {
      const tau = (u - 0.62) * T
      const fall = 150 * tau * tau
      const fade = 1 - smooth(300, 400, y + fall)
      if (fade > 0.05) bead(k, x, y + 4 + fall, 5.6, { stretch: 1.5, p: fade, seed: 10 })
      bead(k, x, y - 1, 1.6 + 0.6 * tau, { stretch: 1.2, seed: 20 })
    }
    const tw = Math.pow(Math.max(0, Math.sin(t * 0.35)), 24) * (1 - smooth(0.06, 0.13, seen.f))
    if (tw > 0.1) {
      const gx = AT[0] - 46
      const gy = AT[1] - 40
      const r = 5 + 7 * tw
      k.pen([[gx - r, gy], [gx + r, gy]], { ink: 'white', w: 3, p: tw, hand: 0, seed: 31, boil: 0 })
      k.pen([[gx, gy - r], [gx, gy + r]], { ink: 'white', w: 3, p: tw, hand: 0, seed: 32, boil: 0 })
    }
  })
}

function front(S) {
  const k = S.layer('front', { rho: 1.12 })
  const dark = [C.pine, C.deep]
  for (const side of [-1, 1]) {
    fern(k, side * 500, 356, 1.45, { amp: 6, spread: 2.3, colors: dark, lean: -side * 0.2, n: 8 })
    fern(k, side * 330, 520, 1.25, { amp: 6, colors: [C.deep, C.pine], lean: -side * 0.12, n: 7 })
    fern(k, side * 640, 300, 1.5, { amp: 6, colors: dark, lean: -side * 0.25, zig: true })
    fern(k, side * 560, 560, 2.0, { amp: 7, colors: dark, zig: true })
    fern(k, side * 180, 720, 1.8, { amp: 6, colors: dark, zig: true })
    fern(k, side * 740, 500, 2.0, { amp: 7, colors: dark, zig: true })
    reed(k, side * 440, 380, 150, { amp: 5, color: C.pine, alt: C.deep, stem: C.pine, tip: C.moss, lean: -side * 0.08 })
    reed(k, side * 572, 392, 215, { amp: 6, color: C.pine, alt: C.deep, stem: C.pine, tip: C.moss, lean: side * 0.05 })
    reed(k, side * 236, 590, 150, { amp: 5, color: C.pine, alt: C.deep, stem: C.pine, tip: C.moss })
  }
  fern(k, 10, 800, 2.2, { amp: 7, colors: dark, zig: true })
}

function front2(S) {
  const k = S.layer('front2', { rho: 1.4 })
  const dark = [C.pine, C.deep]
  for (const side of [-1, 1]) {
    fern(k, side * 650, 480, 2.3, { amp: 9, colors: dark, lean: -side * 0.3, n: 7 })
    fern(k, side * 420, 720, 2.4, { amp: 9, colors: dark, lean: -side * 0.15, n: 7 })
    fern(k, side * 780, 780, 2.8, { amp: 9, colors: dark, zig: true })
    fern(k, side * 190, 920, 2.6, { amp: 9, colors: dark, zig: true })
    fiddlehead(k, side * 330, 650, 90, { dir: -side, color: C.deep })
  }
}

const MID = { a: -234, v: 9, pause: 21, ramp: 3, lo: -940, hi: 985 }

function midPath(t) {
  const D = MID.hi - MID.lo
  const W = D / MID.v + MID.ramp
  const T = MID.pause + W
  const tau = ((t % T) + T) % T
  const u = tau - MID.pause
  if (u <= 0) return { x: MID.a, moving: 0, duck: smooth(MID.pause - 5, MID.pause - 0.5, tau) }
  let d
  let moving = 1
  if (u < MID.ramp) {
    d = (MID.v * u * u) / (2 * MID.ramp)
    moving = u / MID.ramp
  } else if (u < W - MID.ramp) d = MID.v * (u - MID.ramp / 2)
  else {
    d = D - (MID.v * (W - u) * (W - u)) / (2 * MID.ramp)
    moving = (W - u) / MID.ramp
  }
  const x = MID.a + d
  if (x <= MID.hi) return { x, moving, duck: 1 - 0.7 * smooth(210, 330, x) }
  return { x: x - D, moving, duck: 0.3 * (1 - smooth(W - 8, W - 1.5, u)) }
}

export default {
  id: 'giants',
  ma: 150,
  ratio: 7,
  center: [0, 0],
  alt: 'A misty morning, 150 million years ago, seen from the forest floor. A dewdrop hangs from the tip of a fern frond. Behind it long-necked giants cross a river valley between tall trees, and a Stegosaurus drinks at the bank.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    const far = sauropod(S, 'far', {
      into: scene(S, 'valley', 0.4, valley),
      kind: 'diplo',
      s: 0.34,
      x: 140,
      y: 107,
      speed: 4,
      wrap: [-930, 930],
      detail: 0,
      ink: 'blue',
      lp: 0.36,
      colors: { base: HAZE, back: C.lagoon, belly: FOG, dark: C.lagoon, shadow: HAZE },
      backP: 0.66,
      bellyP: 0.4,
      shadowP: 0.5
    })
    S.live('mist', { rho: 0.5 }, (k, t) => {
      pterosaurs(k, t)
      bandsOf(k, t, MIST, 100)
    })
    const mid = sauropod(S, 'mid', {
      into: scene(S, 'plain', 0.6, plain),
      kind: 'brachio',
      s: 0.74,
      x: MID.a,
      y: 134,
      strideK: 0.8,
      detail: 1,
      lp: 0.52,
      colors: { base: SAGE, back: C.lagoon, belly: C.marigold, dark: C.lagoon, shadow: C.teal, stripe: C.teal },
      bellyP: 0.42,
      stripeP: 0.4,
      shadowP: 0.4,
      mirror: [12, 60]
    })
    const st = stego(S, 'stego', { into: scene(S, 'bank', 0.8, bank), s: 0.8, x: 168, y: 270, flip: true, colors: { base: C.lagoon, back: C.teal, belly: C.butter, dark: C.teal, shadow: C.pine } })
    const sip = { mouth: st.state.mouth, down: 0 }
    S.live('haze', { rho: 0.8 }, (k, t) => {
      bandsOf(k, t, HAZES, 200)
      ripples(k, t, sip)
    })
    const fly = dragonfly(S, 'dragonfly', { rho: 0.8, s: 0.62, center: [-116, 200], rx: 124, ry: 20, period: 14 })
    const near = sauropod(S, 'near', {
      into: scene(S, 'floor', 0.92, floor),
      kind: 'near',
      x: -2870,
      y: 352,
      speed: 40,
      wrap: [-9000, 3900],
      detail: 2,
      ink: 'deep',
      lp: 0.6,
      colors: { base: C.teal, back: C.pine, belly: SAGE, dark: C.pine, shadow: C.pine, light: C.lagoon },
      backP: 0.5,
      bellyP: 0.7,
      blotches: 0
    })
    S.portal()
    const fr = frondLayer(S)
    const veil = dropVeil(S)
    const rim = dropRim(S)
    const seen = { t: -1, f: 0 }
    drip(S, fr.drip, seen)
    front(S)
    front2(S)
    S.tick((t, env) => {
      const now = clamp(env.f ?? 0)
      seen.f = t === seen.t ? Math.max(seen.f, now) : now
      seen.t = t
      const f = seen.f
      far.walk(t)
      const m = midPath(t)
      mid.walk(t, { x: m.x, moving: m.moving, notice: smooth(0.03, 0.4, f) * (1 - m.duck), browse: m.duck })
      near.walk(t, { tailUp: -0.2 })
      fly.fly(t)
      const poke = env.poke
      const hit = (x, y, r) => (poke ? Math.exp(-poke.age * 0.9) * (Math.hypot(poke.x - x, poke.y - y) < r ? 1 : 0) * smooth(0, 0.25, poke.age) : 0)
      const c2 = ((t + 4) % 17) / 17
      const up = Math.max(smooth(0.52, 0.62, c2) * (1 - smooth(0.8, 0.94, c2)), Math.min(1, hit(170, 215, 120) * 1.8))
      st.pose(t, { up, wag: up * 0.4 })
      sip.down = 1 - smooth(0.02, 0.3, up)
      const loose = 1 - smooth(0.03, 0.12, f)
      const size = 1 - 0.05 * loose
      const jolt = 1 + 4 * hit(AT[0], AT[1] - 20, 130)
      const tr = (0.012 * Math.sin(t * 2.1) + 0.004 * Math.sin(t * 5.3)) * loose * jolt
      const sq = 0.012 * loose * jolt * Math.sin(t * 4.4)
      for (const r of [veil, rim]) r.set('drop', { rot: tr, sx: size * (1 - sq), sy: size * (1 + sq) })
    })
  }
}
