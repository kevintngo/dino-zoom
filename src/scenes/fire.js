import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, blob, arc, spline, rect, inside } from '../engine/geom.js'
import { heightAt, spiral } from '../kit/paint.js'
import { frond } from '../kit/plants.js'
import { dragonfly } from '../kit/bugs.js'
import { COAL, EMBER, SOOT, channel, plate, column, cone, fountain, embers } from '../kit/fire-lava.js'
import { haze, cloudMass, ropeLobe, rock, deadTree, ashDrift, wisp } from '../kit/fire-land.js'
import { coelophysis, gait, mixPose, STAND } from '../kit/fire-coelophysis.js'

const AT = [0, 10]
const BR = 88
const R0 = rng('fire-hole')
const hole = ellipse(AT[0], AT[1], BR, BR, 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.3) + 0.008 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})
const SUB = 26
const WY = AT[1] + SUB
const WRX = Math.sqrt(BR * BR - SUB * SUB)
const WRY = 19
const front = (x) => (Math.abs(x) < WRX ? WY + WRY * Math.sqrt(1 - (x / WRX) ** 2) : WY)
const dAT = (p) => Math.hypot(p[0] - AT[0], p[1] - AT[1])
const inDome = (p, m = 1) => dAT(p) < BR - m && p[1] < front(p[0] - AT[0]) - m
const inLens = (p, m = 1) => dAT(p) < BR + m && p[1] > front(p[0] - AT[0]) - 1

const CRACK = -80
const LIP_L = CRACK - 44
const LIP_R = CRACK + 44

const CRATER_L = [-250, -230]
const CRATER_R = [282, -198]
const CRATER_F = [72, -166]

const VENTS = [
  { x: CRATER_L[0], y: CRATER_L[1] + 3, h: 90, w: 5, lean: 0.07, arcs: 20, clots: 18, spread: 1.1 },
  { x: CRATER_R[0], y: CRATER_R[1] + 3, h: 74, w: 4, lean: 0.1, arcs: 14, clots: 12, spread: 1 },
  { x: CRATER_F[0], y: CRATER_F[1] + 2, h: 26, w: 2.4, lean: 0.12, jets: 3, arcs: 6, clots: 5, spread: 0.9 }
]

const RIDGE = [
  [-1000, 166],
  [-860, 182],
  [-720, 197],
  [-580, 209],
  [-440, 218],
  [-300, 224],
  [-200, 227],
  [LIP_L, 228],
  [LIP_R, 229],
  [40, 229],
  [140, 228],
  [260, 225],
  [380, 220],
  [500, 212],
  [640, 200],
  [780, 186],
  [1000, 166]
]
const TOP = spline(RIDGE, false, 6)
const groundY = (x) => (x > LIP_L && x < LIP_R ? lerp(228, 229, (x - LIP_L) / (LIP_R - LIP_L)) : heightAt(TOP, x))

function resampleBank(pts, n) {
  const sp = spline(pts, false, 4)
  const s = [0]
  for (let i = 1; i < sp.length; i++) s.push(s[i - 1] + Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]))
  const L = s[s.length - 1]
  const out = []
  let j = 0
  for (let i = 0; i < n; i++) {
    const d = (L * i) / (n - 1)
    while (j < s.length - 2 && s[j + 1] < d) j++
    const t = (d - s[j]) / (s[j + 1] - s[j] || 1)
    out.push([lerp(sp[j][0], sp[j + 1][0], t), lerp(sp[j][1], sp[j + 1][1], t)])
  }
  return out
}

const NB = 90
const BANK_L = resampleBank(
  [
    [-500, -114],
    [-440, -102],
    [-350, -90],
    [-262, -74],
    [-196, -52],
    [-182, -14],
    [-196, 34],
    [-236, 92],
    [-292, 154],
    [-344, 222],
    [-388, 330]
  ],
  NB
)
const BANK_R = resampleBank(
  [
    [-500, -118],
    [-420, -122],
    [-320, -120],
    [-210, -110],
    [-90, -92],
    [34, -66],
    [134, -32],
    [196, 22],
    [244, 90],
    [292, 160],
    [340, 230],
    [384, 330]
  ],
  NB
)
function roughen(B, seed, amp) {
  const R = rng('fire-rough', seed)
  const ph = [R() * TAU, R() * TAU, R() * TAU]
  return B.map((p, i) => {
    const a = B[Math.max(0, i - 1)]
    const b = B[Math.min(B.length - 1, i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const u = i / (B.length - 1)
    const k = amp * (0.3 + 0.7 * u) * Math.min(1, i / 6) * (0.55 * Math.sin(i * 0.31 + ph[0]) + 0.3 * Math.sin(i * 0.83 + ph[1]) + 0.15 * Math.sin(i * 2.1 + ph[2]))
    return [p[0] - ((b[1] - a[1]) / l) * k, p[1] + ((b[0] - a[0]) / l) * k]
  })
}
BANK_L.splice(0, NB, ...roughen(BANK_L, 'l', 16))
BANK_R.splice(0, NB, ...roughen(BANK_R, 'r', 16))
const TUBE = BANK_L.map((a, i) => {
  const b = BANK_R[i]
  const mx = (a[0] + b[0]) / 2
  const my = (a[1] + b[1]) / 2
  const nx = (b[0] - a[0]) / 2
  const ny = (b[1] - a[1]) / 2
  const hw = Math.hypot(nx, ny)
  return { x: mx, y: my, nx: nx / hw, ny: ny / hw, hw, u: i / (NB - 1) }
})
const lateral = (q, c) => [q.x + q.nx * c * q.hw, q.y + q.ny * c * q.hw]
const RIVER_POLY = [...BANK_L, ...BANK_R.slice().reverse()]
const VX = 0
const GAP = WRX * 1.08

function gapAt(y) {
  if (y < WY - 90) return 0
  if (y < WY) return GAP * smooth(WY - 90, WY, y)
  return GAP * (1 - smooth(WY, WY + 170, y))
}

function deflect(p) {
  const g = gapAt(p[1])
  const W = GAP * 1.9
  const dx = p[0] - AT[0]
  if (g <= 0 || Math.abs(dx) >= W) return p
  return [AT[0] + (dx < 0 ? -1 : 1) * (g + ((W - g) * Math.abs(dx)) / W), p[1]]
}

const STREAMS = []
for (let j = 0; j < 34; j++) {
  const c = lerp(-0.94, 0.94, j / 33) + Math.sin(j * 2.7) * 0.012
  STREAMS.push(TUBE.map((q) => deflect(lateral(q, c))))
}

const depthOf = (y) => clamp((y + 100) / 320)
const onRiver = (p) => p[1] < 236
const offBubble = (p, m = 6) => dAT(p) > BR + m && !(Math.abs(p[0] - AT[0]) < GAP && p[1] < WY + 6)

const RIPPLES = [
  [12, 4, C.butter, 3.4, 0.95, 0.08, 0.92],
  [28, 9, C.marigold, 3.2, 0.9, 0.12, 0.88],
  [48, 15, C.butter, 3, 0.75, 0.16, 0.84],
  [72, 22, C.marigold, 3, 0.65, 0.2, 0.8],
  [102, 30, C.clay, 3.4, 0.6, 0.24, 0.76]
]

function runs(pts, test) {
  const out = []
  let run = []
  for (const q of pts) {
    if (test(q)) run.push(q)
    else {
      if (run.length > 2) out.push(run)
      run = []
    }
  }
  if (run.length > 2) out.push(run)
  return out
}

const CLOUDS = [
  [-760, -310, 330, 62, 0.25],
  [-400, -300, 360, 72, 0.9],
  [-60, -322, 280, 58, 0.5],
  [300, -298, 330, 66, 0.8],
  [660, -316, 320, 60, 0.3],
  [960, -306, 260, 56, 0.15],
  [-620, -410, 420, 92, 0.42],
  [-180, -430, 380, 88, 0.5],
  [260, -404, 420, 92, 0.48],
  [760, -420, 380, 84, 0.3],
  [-920, -420, 260, 80, 0.2],
  [-360, -560, 600, 120, 0.18],
  [380, -580, 560, 110, 0.16],
  [-900, -580, 320, 100, 0.1],
  [920, -570, 320, 100, 0.1],
  [0, -720, 700, 120, 0.06],
  [-700, -760, 500, 110, 0.04],
  [700, -760, 500, 110, 0.04]
]

function sky(S) {
  const k = S.layer('sky', { rho: 0.3 })
  const R = rng('fire-sky')
  const all = rect(-1100, -1100, 2200, 1060)
  k.scribble(all, { color: C.navy, w: 50, p: 1.02, angle: -12, gap: 22, register: 0.5, rows: 14 })
  k.scribble(all, { color: C.dusk, w: 40, p: 0.32, angle: 24, register: 0.6, coverage: 0.55, rows: 10 })
  k.scribble(rect(-1100, -1100, 2200, 560), { color: COAL, w: 46, p: 0.5, angle: 6, register: 0.6, coverage: 0.7, rows: 10 })
  haze(k, -120, -160, 760, 90, 110, [EMBER, SOOT, EMBER, C.navy], { w: 30, p: 0.42, len: 150, spread: 0.8 })
  haze(k, -240, -150, 300, 60, 46, [C.clay, EMBER, C.tangerine], { w: 22, p: 0.34, len: 110, spread: 1 })
  haze(k, 290, -140, 240, 50, 30, [C.clay, EMBER], { w: 20, p: 0.3, len: 100, spread: 1 })
  const gaps = (x, y) => CLOUDS.every(([cx, cy, w, h]) => ((x - cx) / (w * 0.6)) ** 2 + ((y - cy) / (h * 0.9)) ** 2 > 1)
  for (let i = 0; i < 260; i++) {
    const x = -1000 + R() * 2000
    const y = -1000 + R() * 780
    if (!gaps(x, y)) continue
    k.dot(x, y, 0.8 + R() * R() * 2, { ink: 'white', p: 0.35 + 0.55 * R(), boil: 0.1 })
  }
  const order = CLOUDS.slice().sort((a, b) => a[1] - b[1])
  for (const [cx, cy, w, h, lit] of order) cloudMass(k, cx, cy, w, h, lit, { cool: 0.4 + 0.2 * (1 - lit) })
  for (let i = 0; i < 12; i++) {
    const x = -900 + R() * 1800
    const y = -270 + R() * 70
    const len = 80 + R() * 160
    const tilt = (R() - 0.5) * 30
    k.wax([[x - len / 2, y - tilt], [x, y + (R() - 0.5) * 8], [x + len / 2, y + tilt]], { color: R() < 0.5 ? SOOT : C.navy, w: 14 + R() * 12, p: 0.3 + 0.2 * R(), hand: 1, boil: 0.06 })
  }
  return k
}

const COLS = []

function mountains(S) {
  const k = S.layer('cones', { rho: 0.78 })
  const cols = [
    [CRATER_L, { drift: 120, rise: 200, r0: 14, r1: 70, fade: 2.2, anvil: 0.7 }, 8, 0.1],
    [CRATER_R, { drift: 110, rise: 180, r0: 11, r1: 62, fade: 2.2, anvil: 0.7 }, 8, 0.45],
    [CRATER_F, { drift: 80, rise: 170, r0: 6, r1: 44, fade: 2.6, anvil: 0.7 }, 6, 0.7]
  ]
  for (const [[x, y], o, amp, phase] of cols) k.sway({ root: [x, y], height: o.rise, amp, phase }, () => COLS.push(column(k, x + 2, y - 4, o)))
  cone(
    k,
    [
      [-1000, -126],
      [-860, -134],
      [-740, -150],
      [-690, -158],
      [-640, -150],
      [-560, -132],
      [-300, -126],
      [0, -128],
      [140, -126],
      [560, -128],
      [660, -142],
      [720, -146],
      [800, -136],
      [1000, -124]
    ],
    { floor: -60, crater: [-690, -158], body: SOOT, tone: C.slate, streaks: 10, reach: 80 }
  )
  cone(
    k,
    [
      [-30, -124],
      [10, -140],
      [44, -158],
      [62, -165],
      [70, -168],
      [76, -166],
      [84, -168],
      [100, -158],
      [140, -140],
      [190, -124]
    ],
    { floor: -60, crater: CRATER_F, body: SOOT, tone: C.slate, streaks: 10, reach: 100 }
  )
  cone(
    k,
    [
      [-640, -110],
      [-540, -130],
      [-450, -160],
      [-380, -190],
      [-320, -214],
      [-284, -224],
      [-266, -231],
      [-256, -227],
      [-244, -228],
      [-232, -233],
      [-214, -224],
      [-170, -206],
      [-110, -172],
      [-50, -140],
      [10, -118],
      [60, -108]
    ],
    { floor: -40, crater: CRATER_L, tone: C.navy, streaks: 40, reach: 260 }
  )
  cone(
    k,
    [
      [90, -108],
      [150, -126],
      [206, -152],
      [248, -180],
      [266, -195],
      [276, -199],
      [288, -196],
      [298, -200],
      [316, -190],
      [370, -160],
      [450, -130],
      [540, -114],
      [640, -108]
    ],
    { floor: -40, crater: CRATER_R, tone: C.navy, streaks: 28, reach: 200 }
  )
  const flows = [
    { age: 0, pts: [[-236, -228, 4], [-226, -214, 5], [-206, -198, 5], [-186, -184, 6], [-170, -168, 6], [-150, -150, 6], [-130, -134, 6], [-112, -121, 6]] },
    { age: 0.1, pts: [[-262, -228, 3.5], [-280, -212, 4], [-300, -200, 4], [-322, -184, 4.5], [-338, -164, 5], [-366, -146, 5], [-400, -128, 5], [-430, -116, 4]] },
    { age: 0.3, pts: [[-246, -226, 3], [-244, -208, 3.4], [-252, -190, 3.6], [-246, -170, 4], [-254, -150, 4], [-248, -128, 4]] },
    { age: 0, pts: [[290, -192, 3.6], [298, -176, 4], [292, -158, 4.5], [282, -140, 5], [270, -124, 5], [262, -112, 5]] },
    { age: 0.4, pts: [[272, -194, 3], [256, -180, 3.4], [236, -164, 3.6], [220, -146, 3.6], [204, -128, 3.4]] },
    { age: 0.2, pts: [[76, -162, 2.4], [84, -150, 2.6], [80, -138, 2.8], [88, -126, 3]] }
  ]
  for (const f of flows) channel(k, f.pts, { age: f.age, step: 4, run: 5, ropes: false, banks: false, halo: true, boil: 0.5 })
}

function smokeGlow(k, t) {
  for (let c = 0; c < 2; c++) {
    const list = COLS[c]
    for (let i = 0; i < 3; i++) {
      const [x, y, r] = list[i]
      const pulse = 0.5 + 0.5 * Math.sin(t * 0.7 + c * 1.9 + i * 0.8)
      const p = (0.22 + 0.4 * pulse) * (1 - i * 0.25)
      for (let j = 0; j < 2; j++) {
        const yy = y + r * (0.2 + 0.2 * j)
        const half = r * (0.75 - 0.2 * j)
        k.wax([[x - half, yy + 2], [x, yy + r * 0.08], [x + half, yy]], { color: j ? C.marigold : C.tangerine, w: Math.max(6, r * 0.22), p, hand: 0.6, boil: 0.2, seed: `sg${c}:${i}:${j}` })
      }
    }
  }
}

const FEEDERS = [
  { age: 0.1, wiggle: 0.5, pts: [[-112, -121, 6], [-116, -110, 9], [-122, -98, 12], [-128, -86, 14]] },
  { age: 0.5, wiggle: 1.3, pts: [[262, -112, 5], [252, -98, 6], [222, -86, 8], [186, -70, 10], [162, -46, 12], [136, -26, 14], [112, -10, 16]] },
  { age: 0.85, wiggle: 1.1, pts: [[-440, -104, 5], [-500, -80, 7], [-566, -40, 9], [-630, 14, 11], [-700, 80, 13], [-780, 150, 15]] },
  { age: 0.8, wiggle: 1.1, pts: [[470, -100, 4], [530, -66, 6], [590, -24, 8], [650, 30, 10], [720, 100, 12], [800, 170, 14]] },
  { age: 0.7, wiggle: 1.1, pts: [[346, -40, 5], [420, -48, 5], [500, -38, 6], [600, -16, 7], [720, 16, 8]] }
]

const HORNITOS = [
  [-370, 4, 1],
  [-620, -40, 1.3],
  [460, -70, 0.9],
  [200, -94, 0.6],
  [330, 40, 1.1]
]

const TREES = [
  [-470, 12, 74, 0.06, 1],
  [-286, 52, 56, -0.06, 1],
  [-712, 46, 96, -0.04, 1],
  [-540, -62, 40, 0.1, 1],
  [266, 26, 62, -0.08, -1],
  [520, 22, 68, -0.08, -1],
  [430, -30, 44, 0.06, -1],
  [736, 70, 88, 0.05, -1],
  [-640, -108, 26, 0.02, 1],
  [140, -114, 22, -0.06, -1],
  [600, -110, 24, 0.04, -1]
]

const inRiver = (x, y) => inside(RIVER_POLY, x, y)
function bankDist(x, y) {
  let d = Infinity
  for (let i = 0; i < BANK_L.length; i += 2) {
    d = Math.min(d, Math.hypot(BANK_L[i][0] - x, (BANK_L[i][1] - y) * 1.6), Math.hypot(BANK_R[i][0] - x, (BANK_R[i][1] - y) * 1.6))
  }
  return inRiver(x, y) ? -d : d
}
function nearestBank(x, y) {
  let best = null
  let d = Infinity
  for (const B of [BANK_L, BANK_R]) {
    for (let i = 0; i < B.length; i += 2) {
      const e = Math.hypot(B[i][0] - x, B[i][1] - y)
      if (e < d) {
        d = e
        best = B[i]
      }
    }
  }
  return best
}

function hornito(k, x, y, s) {
  const R = rng('hornito', x, y)
  const b = [[x - 30 * s, y + 3], [x - 20 * s, y - 5 * s], [x - 9 * s, y - 13 * s], [x - 4 * s, y - 16 * s], [x + 5 * s, y - 15 * s], [x + 11 * s, y - 11 * s], [x + 21 * s, y - 4 * s], [x + 32 * s, y + 3], [x, y + 6]]
  k.scribble(dense(b, true, 4), { color: COAL, w: 8 * s, p: 1.15, angle: 60, register: 0, inset: 0.6, rows: 12 })
  k.scribble(dense(b, true, 4), { color: C.bark, w: 6 * s, p: 0.4, angle: -20, register: 0.3, coverage: 0.6 })
  k.wax([[x - 4 * s, y - 15 * s], [x, y - 17 * s], [x + 5 * s, y - 15 * s]], { color: C.butter, w: 3.4 * s + 1, p: 1, hand: 0.4, boil: 0.6 })
  k.wax([[x + 3 * s, y - 14 * s], [x + (8 + 4 * R()) * s, y - 7 * s], [x + (11 + 6 * R()) * s, y - 1 * s]], { color: C.tangerine, w: 2.6 * s + 0.6, p: 0.8, hand: 0.6, boil: 0.5 })
  k.wax([[x - 14 * s, y - 7 * s], [x - 22 * s, y - 2 * s]], { color: C.clay, w: 2.4 * s + 0.6, p: 0.6, hand: 0.6, boil: 0.3 })
  k.wax([[x - 44 * s, y + 4], [x, y + 7], [x + 44 * s, y + 4]], { color: EMBER, w: 12 * s, p: 0.3, hand: 0.8 })
}

function ground(k) {
  const R = rng('fire-ground')
  const edge = [
    [-1000, -118],
    [-640, -112],
    [-560, -118],
    [-420, -116],
    [-200, -119],
    [-110, -122],
    [-20, -119],
    [70, -112],
    [180, -116],
    [300, -112],
    [460, -114],
    [640, -110],
    [1000, -116]
  ]
  const top = spline(edge, false, 20)
  const poly = [...top, [1000, 330], [-1000, 330]]
  k.scribble(poly, { color: C.navy, w: 30, p: 0.92, angle: 3, gap: 13, register: 0, rows: 34 })
  k.scribble(poly, { color: C.bark, w: 26, p: 0.66, angle: -16, gap: 16, register: 0.4, rows: 20, coverage: 0.9 })
  const farBand = [...top, [1000, -60], [-1000, -60]]
  k.scribble(farBand, { color: C.dusk, w: 22, p: 0.2, angle: 6, register: 0.4, coverage: 0.7, rows: 16 })
  k.scribble(farBand, { color: SOOT, w: 18, p: 0.4, angle: -8, register: 0.4, coverage: 0.7, rows: 12 })
  k.scribble([[-1000, -10], [1000, -10], [1000, 330], [-1000, 330]], { color: C.umber, w: 22, p: 0.4, angle: 12, register: 0.4, coverage: 0.7, rows: 16 })
  k.wax(spline(edge, false, 14), { color: SOOT, w: 8, p: 0.9, hand: 0.6 })
  for (let i = 0; i < 900; i++) {
    const x = (R() - 0.5) * 1960
    const y = lerp(-114, 236, Math.pow(R(), 0.9))
    if (inRiver(x, y)) continue
    const d = clamp((y + 118) / 300)
    const pal = d < 0.25 ? [C.dusk, C.navy, C.navy, SOOT] : d < 0.6 ? [C.navy, C.bark, C.bark, C.umber, SOOT] : [C.bark, C.umber, C.navy, SOOT, C.umber]
    const len = (14 + 60 * d) * (0.6 + 0.8 * R())
    const tilt = (R() - 0.5) * len * 0.12
    const color = R.pick(pal)
    k.wax([[x - len / 2, y - tilt], [x + (R() - 0.5) * 4, y + (R() - 0.5) * 2.4], [x + len / 2, y + tilt]], { color, w: 2.6 + 4.4 * d, p: (color === C.dusk ? 0.22 : 0.3) + 0.3 * R(), hand: 0.8, boil: 0.05 })
  }
  for (let i = 0; i < 28; i++) {
    const x = (R() - 0.5) * 1900
    const y = lerp(-112, 200, Math.pow(R(), 1.2))
    if (bankDist(x, y) < 40) continue
    const d = clamp((y + 118) / 300)
    ashDrift(k, x, y, (50 + 140 * d) * (0.6 + 0.6 * R()), { h: 0.06 + 0.04 * R() })
  }
  for (const B of [BANK_L, BANK_R]) {
    const side = B === BANK_L ? -1 : 1
    for (let i = 0; i < B.length - 4; i += 3) {
      const a = B[i]
      const b = B[i + 4]
      const q = TUBE[i]
      const d = depthOf(a[1])
      for (const [off, w, color, p] of [
        [14 + 10 * d, 30 + 34 * d, EMBER, 0.34],
        [34 + 26 * d, 40 + 50 * d, EMBER, 0.18],
        [8, 14 + 10 * d, C.clay, 0.32]
      ]) {
        const o = side * off
        k.wax([[a[0] + q.nx * o, a[1] + q.ny * o], [b[0] + q.nx * o, b[1] + q.ny * o]], { color, w, p: p * (0.7 + 0.6 * R()), hand: 0.9, boil: 0.06 })
      }
    }
  }
  for (const f of FEEDERS) {
    const sp = spline(f.pts.map((p) => [p[0], p[1]]), false, 12)
    for (let i = 0; i < sp.length - 3; i += 3) {
      const w = 30 + 50 * (1 - f.age) * (i / sp.length + 0.4)
      k.wax([sp[i], sp[i + 3]], { color: EMBER, w, p: 0.12 + 0.16 * (1 - f.age), hand: 0.9, boil: 0.06 })
    }
  }
  for (let i = 0; i < 54; i++) {
    const x = (R() - 0.5) * 1900
    const y = lerp(-108, 210, Math.pow(R(), 0.9))
    const bd = bankDist(x, y)
    if (bd < 16) continue
    const d = clamp((y + 118) / 300)
    const heat = clamp(1 - bd / 150) * 0.9 + 0.1 * R()
    ropeLobe(k, x, y, 0.3 + 1.1 * d, { heat, dir: x < 0 ? 0.3 : -0.3, flat: 0.26 + 0.1 * d, tone: R() < 0.5 ? C.umber : C.navy })
  }
  for (const [x, y, s] of HORNITOS) hornito(k, x, y, s)
  for (const f of FEEDERS) channel(k, f.pts, { age: f.age, plates: f.age < 0.3 ? 2 : 0, wiggle: f.wiggle, boil: 0.45, step: 4, run: 6 })
  for (let i = 0; i < 80; i++) {
    const x = (R() - 0.5) * 1900
    const y = lerp(-110, 215, Math.pow(R(), 0.8))
    const bd = bankDist(x, y)
    if (bd < 6) continue
    const d = clamp((y + 118) / 300)
    const r = (2.5 + 12 * d) * (0.6 + 0.8 * R())
    const nb = nearestBank(x, y)
    const light = Math.atan2(nb[1] - y, nb[0] - x)
    const heat = clamp(1 - bd / 130)
    rock(k, x, y, r, light, heat * 0.9 + 0.08, { tone: d < 0.3 ? C.dusk : C.navy })
  }
  for (const [x, y, h, lean, side] of TREES) {
    const heat = clamp(1 - bankDist(x, y) / 180)
    deadTree(k, x, y, h, lean, { litSide: side, heat: 0.3 + 0.7 * heat, rim: heat > 0.5 ? C.tangerine : C.clay })
  }
}

function raft(k, x, y, size, R, o = {}) {
  const n = 2 + Math.floor(R() * 4)
  const h = size * (o.flat ?? 0.22)
  let cx = x - size * 0.45
  for (let i = 0; i < n; i++) {
    const w = size * (0.18 + 0.3 * R())
    const yy = y + (R() < 0.35 ? h * 1.1 : 0) + (R() - 0.5) * h * 0.5
    const m = 5 + Math.floor(R() * 2)
    const pts = []
    const a0 = R() * TAU
    for (let j = 0; j < m; j++) {
      const a = a0 + (j / m) * TAU + (R() - 0.5) * 0.5
      pts.push([cx + w / 2 + Math.cos(a) * w * (0.4 + 0.25 * R()), yy + Math.sin(a) * h * (0.45 + 0.3 * R())])
    }
    const poly = dense(pts, true, 2.5)
    k.scribble(poly, { color: R() < 0.7 ? COAL : SOOT, w: Math.max(3, h * 0.7), p: 1.12, angle: (R() - 0.5) * 30, gap: Math.max(2.4, h * 0.4), register: 0, inset: 0.55, boil: 0.12 })
    const lo = poly.filter((q) => q[1] > yy + h * 0.1).sort((a, b) => a[0] - b[0])
    if (lo.length > 2) k.wax(lo.map((q) => [q[0], q[1] + 1]), { color: o.edge ?? C.butter, w: Math.max(2, h * 0.2), p: 0.95, hand: 0.4, boil: 0.5 })
    if (h > 5 && R() < 0.6) k.wax([pts[0], pts[2]], { color: C.umber, w: 2.2, p: 0.6, hand: 0.6, boil: 0.1 })
    cx += w + size * (0.05 + 0.08 * R())
  }
}

function river(k) {
  const R = rng('fire-river')
  const part = (u0, u1, c0 = -1, c1 = 1) => {
    const qs = TUBE.filter((q) => q.u >= u0 && q.u <= u1)
    return [...qs.map((q) => lateral(q, c0)), ...qs.slice().reverse().map((q) => lateral(q, c1))]
  }
  k.scribble(RIVER_POLY, { color: C.tangerine, w: 22, p: 1.12, angle: 72, gap: 11, register: 0, inset: 0.6, rows: 40 })
  k.scribble(part(0, 0.5), { color: C.clay, w: 16, p: 0.85, angle: 30, gap: 10, register: 0.3, coverage: 0.75, rows: 30 })
  k.scribble(part(0, 0.3), { color: EMBER, w: 12, p: 0.65, angle: -20, register: 0.4, coverage: 0.6, rows: 20 })
  k.scribble(part(0.55, 1, -0.8, 0.8), { color: C.marigold, w: 16, p: 0.75, angle: 80, gap: 12, register: 0.3, coverage: 0.7, rows: 24 })
  for (const side of [-1, 1]) {
    for (const [c0, color, pp] of [
      [0.94, SOOT, 0.9],
      [0.84, EMBER, 0.85],
      [0.72, C.clay, 0.7]
    ]) {
      let i = Math.floor(R() * 4)
      while (i < TUBE.length - 2) {
        const run = 4 + Math.floor(R() * 8)
        const seg = TUBE.slice(i, Math.min(TUBE.length, i + run + 1))
        if (seg.length > 2 && R() < 0.8) k.wax(seg.map((q) => lateral(q, side * (c0 + (R() - 0.5) * 0.06))), { color, w: clamp(seg[0].hw * 0.07, 3, 14), p: pp, hand: 0.9, boil: 0.2 })
        i += run + Math.floor(R() * 4)
      }
    }
  }
  for (const pts of STREAMS) {
    let i = Math.floor(R() * 3)
    while (i < pts.length - 2) {
      const run = 3 + Math.floor(R() * 4)
      const seg = pts.slice(i, Math.min(pts.length, i + run + 1))
      i += run + (R() < 0.35 ? 1 + Math.floor(R() * 2) : 0)
      if (seg.length < 2 || R() < 0.22) continue
      for (const prt of runs(seg, (q) => onRiver(q) && offBubble(q, 2))) {
        const d = depthOf(prt[0][1])
        const pal = d < 0.3 ? [C.clay, C.tangerine, EMBER, C.tangerine] : d < 0.62 ? [C.tangerine, C.marigold, C.marigold, C.clay] : [C.marigold, C.butter, C.marigold, C.tangerine]
        const color = R.pick(pal)
        k.wax(prt, { color, w: (2.2 + 4.6 * d) * (0.7 + 0.6 * R()), p: color === C.butter ? 0.98 : 1.05, hand: 0.6, boil: 0.45 })
      }
    }
  }
  for (const [dr, dy, color, w, p, a0, a1] of RIPPLES) {
    const pts = arc(AT[0], WY, WRX + dr, Math.PI * a0, Math.PI * a1, 40, WRY + dy)
    for (const run of runs(pts, (q) => dAT(q) > BR + 5 && R() > 0.08)) k.wax(run, { color, w, p, hand: 0.6, boil: 0.6 })
  }
  for (let i = 0; i < 60; i++) {
    const si = R() < 0.6 ? Math.floor(Math.pow(R(), 1.6) * 9) : Math.floor(R() * STREAMS.length)
    const pts = STREAMS[R() < 0.5 ? si : STREAMS.length - 1 - si]
    const j = Math.floor(lerp(0.12, 1, Math.pow(R(), 1.1)) * (pts.length - 1))
    const q = pts[j]
    if (!onRiver(q) || !offBubble(q, 20) || q[1] > 200) continue
    const d = depthOf(q[1])
    if (q[1] > 130 && Math.abs(q[0]) < 220) continue
    raft(k, q[0], q[1], (12 + 44 * d) * (0.5 + 0.8 * R()), R, { flat: 0.16 + 0.06 * d, edge: d > 0.5 ? C.butter : C.marigold })
  }
  for (const side of [-1, 1]) {
    const B = side < 0 ? BANK_L : BANK_R
    let i = 10
    while (i < B.length - 4) {
      const run = 3 + Math.floor(R() * 5)
      const q = TUBE[i]
      const d = depthOf(q.y)
      const strip = []
      for (let j = i; j < Math.min(B.length, i + run + 1); j++) strip.push(lateral(TUBE[j], side * (0.9 - 0.04 * R())))
      const inner = strip.map((p, j) => lateral(TUBE[Math.min(TUBE.length - 1, i + j)], side * (0.84 - 0.06 * R() - 0.04 * d)))
      const poly = [...strip, ...inner.reverse()]
      if (R() < 0.55 && q.y < 170) {
        k.scribble(poly, { color: R() < 0.5 ? SOOT : EMBER, w: 3 + 3 * d, p: 1.05, angle: (Math.atan2(q.ny, q.nx) * 180) / Math.PI, register: 0, inset: 0.5, boil: 0.12 })
        k.wax(inner.slice().reverse().map((p) => [p[0] - side * q.nx * 2, p[1] - side * q.ny * 2]), { color: C.butter, w: 2.2 + 1.2 * d, p: 0.95, hand: 0.6, boil: 0.5 })
      }
      i += run + 1 + Math.floor(R() * 3)
    }
  }
  for (let i = 0; i < 140; i++) {
    const pts = STREAMS[Math.floor(R() * STREAMS.length)]
    const j = Math.floor(lerp(0.1, 1, R()) * (pts.length - 4))
    const seg = pts.slice(j, j + 2 + Math.floor(R() * 3)).map((q) => [q[0] + 4, q[1]])
    if (seg.length < 2 || !seg.every((q) => onRiver(q) && offBubble(q, 6))) continue
    const d = depthOf(seg[0][1])
    if (d < 0.2) continue
    k.wax(seg, { color: d > 0.6 ? C.butter : C.marigold, w: 2 + 1.6 * d, p: 1, hand: 0.4, boil: 0.6 })
  }
  for (const B of [BANK_L, BANK_R]) {
    let i = 0
    while (i < B.length - 3) {
      const run = 4 + Math.floor(R() * 7)
      const seg = B.slice(i, Math.min(B.length, i + run + 1))
      if (seg.length > 2) {
        const d = depthOf(seg[0][1])
        k.wax(seg, { color: COAL, w: (5 + 7 * d) * (0.7 + 0.6 * R()), p: 1.12, hand: 1.2, boil: 0.15 })
        const m = seg[Math.floor(seg.length / 2)]
        if (R() < 0.5 && m[1] < 140) rock(k, m[0] + (R() - 0.5) * 8, m[1] + 2, 3 + 6 * d, -Math.PI / 2, 0.8)
      }
      i += run - 1
    }
  }
}

function plain(S) {
  const k = S.layer('plain', { rho: 1 })
  ground(k)
  river(k)
  return k
}

const POPS = (() => {
  const R = rng('fire-pops')
  const out = []
  while (out.length < 9) {
    const pts = STREAMS[Math.floor(R() * STREAMS.length)]
    const q = pts[Math.floor(lerp(0.3, 0.92, R()) * (pts.length - 1))]
    if (!offBubble(q, 24) || q[1] > 222) continue
    out.push([q[0], q[1], 0.7 + 0.6 * depthOf(q[1]), R() * 8])
  }
  return out
})()

const WISPS = (() => {
  const out = []
  for (const B of [BANK_L, BANK_R]) {
    for (const u of [0.25, 0.45, 0.6, 0.75]) {
      const q = B[Math.floor(u * (B.length - 1))]
      if (q[1] < 220) out.push([q[0] + (B === BANK_L ? -10 : 10), q[1] - 4, 0.6 + depthOf(q[1])])
    }
  }
  return out
})()

function melt(k, t) {
  for (let i = 0; i < 30; i++) {
    const R = rng('glint', i)
    const pts = STREAMS[Math.floor(R() * STREAMS.length)]
    const T = 5 + R() * 5
    const u = (t / T + R()) % 1
    const j = Math.floor(lerp(0.05, 0.95, u) * (pts.length - 2))
    const a = pts[j]
    const b = pts[j + 1]
    if (!onRiver(a) || !offBubble(a, 8)) continue
    const d = depthOf(a[1])
    const life = Math.sin(Math.PI * u)
    const len = 4 + 10 * d
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    k.wax([a, [a[0] + ((b[0] - a[0]) / l) * len, a[1] + ((b[1] - a[1]) / l) * len]], { color: R() < 0.5 ? C.butter : C.ivory, w: 2.2 + 2 * d, p: 0.4 + 0.6 * life, hand: 0.3, boil: 0.3, seed: `g${i}` })
  }
  for (let i = 0; i < POPS.length; i++) {
    const [x, y, sc, ph] = POPS[i]
    const T = 7 + i * 0.7
    const u = ((t + ph) % T) / T
    const swell = smooth(0, 0.55, u)
    const pop = (u - 0.55) / 0.12
    if (u < 0.55) {
      const r = (2 + 7 * swell) * sc
      k.wax(arc(x, y, r, Math.PI * 1.05, Math.PI * 1.95, 6, r * 0.8), { color: C.butter, w: 2.6 * sc + 1, p: 0.5 + 0.5 * swell, hand: 0.4, boil: 0.5, seed: `b${i}` })
      k.wax([[x - r * 1.1, y + 1], [x + r * 1.1, y + 1]], { color: C.clay, w: 2.4 * sc + 0.6, p: 0.9, hand: 0.4, boil: 0.3, seed: `bl${i}` })
    } else if (pop < 1) {
      const r = (9 + 16 * pop) * sc
      k.wax(arc(x, y, r, 0, Math.PI * 2, 14, r * 0.3), { color: C.butter, w: 2.4, p: 0.9 * (1 - pop), hand: 0.4, boil: 0.4, seed: `r${i}` })
      for (let j = 0; j < 3; j++) {
        const a = -Math.PI / 2 + (j - 1) * 0.7
        const d = 6 + 14 * pop
        const px = x + Math.cos(a) * d * sc
        const py = y - (14 * pop - 12 * pop * pop) * sc * (1 + 0.3 * j) + 2
        k.wax([[px, py], [px + 1, py + 2]], { color: C.butter, w: 3 * sc, p: 1 - pop * 0.7, hand: 0, boil: 0.3, seed: `d${i}:${j}` })
      }
    }
  }
  for (let i = 0; i < HORNITOS.length; i++) {
    const [x, y, sc] = HORNITOS[i]
    for (let j = 0; j < 3; j++) {
      const R = rng('spurt', i, j)
      const T = 0.9 + R() * 0.8
      const u = (t / T + R()) % 1
      const vx = (R() - 0.5) * 16 * sc
      const h = (12 + 10 * R()) * sc
      const pos = (q) => [x + vx * q, y - 17 * sc - h * 4 * q * (1 - q) + 6 * sc * q * q]
      const a = Math.max(0, u - 0.3)
      k.wax([pos(a), pos((a + u) / 2), pos(u)], { color: u < 0.5 ? C.butter : C.marigold, w: 2.2 * sc + 0.6, p: 0.9 * (1 - u * 0.6), hand: 0.3, boil: 0.4, seed: `h${i}:${j}` })
    }
  }
  for (const [x, y, s] of WISPS) wisp(k, x, y, t, { rise: 70 * s, len: 40 * s, w: 9 * s, drift: 18 * s, p: 0.3 })
}

function bubble(S) {
  const v = S.puppet('bubble', {
    rho: 1,
    veil: true,
    undraw: [0.16, 0.58],
    animate: (t, rig, env) => {
      const sw = 0.012 * Math.sin(t * 0.8) + 0.006 * Math.sin(t * 2.3 + 1) + 0.02 * (env?.f ?? 0)
      rig.set('root', { sx: 1 + sw * 0.6, sy: 1 + sw })
    }
  })
  v.rig.get('root').at = [AT[0], WY + WRY]
  const k = v.ink
  const R = rng('fire-bubble')
  const [x, y] = AT
  const aR = Math.asin(SUB / BR)
  const lensPoly = [...arc(x, WY, WRX, Math.PI, 0, 24, WRY), ...arc(x, y, BR + 2, aR, Math.PI - aR, 20)]
  k.scribble(lensPoly, { color: C.tangerine, w: 10, p: 1.12, angle: 76, gap: 6, register: 0, inset: 0.5, rows: 30, boil: 0.3 })
  k.scribble(lensPoly, { color: C.marigold, w: 7, p: 0.6, angle: 10, register: 0.2, coverage: 0.6, rows: 20, boil: 0.3 })
  for (const pts of STREAMS) {
    for (const run of runs(pts, (q) => inLens(q, 4))) k.wax(run, { color: R() < 0.5 ? C.marigold : C.butter, w: 3 + 2 * R(), p: 1, hand: 0.6, boil: 0.45 })
  }
  for (const [dr, dy, color, w, p, a0, a1] of RIPPLES) {
    const pts = arc(x, WY, WRX + dr, Math.PI * a0, Math.PI * a1, 40, WRY + dy)
    for (const run of runs(pts, (q) => inLens(q, 4) && dAT(q) <= BR + 5)) k.wax(run, { color, w, p, hand: 0.5, boil: 0.6 })
  }
  for (const [px, rx] of [[-40, 7], [34, 9]]) {
    const py = front(px) + 16
    if (inLens([x + px, py], -4)) plate(k, x + px, py, rx, rx * 0.3 + 1, { ew: 2.2, edge: C.butter, n: 7, wob: 0.3 })
  }
  const dome = (pts, o) => {
    for (const run of runs(pts, (q) => inDome(q, 0))) k.wax(run, o)
  }
  dome(spiral(x, y, BR + 3, 5.6, { inward: true, core: 0.05, start: R() * 6, per: 18 }), { color: C.tangerine, w: 28, p: 1.12, hand: 1.1, boil: 0.45 })
  dome(arc(x + 8, y + 6, BR - 12, -0.2, 1.4, 12), { color: C.clay, w: 16, p: 0.7, hand: 1, boil: 0.4 })
  dome(arc(x - 6, y + 4, BR - 12, 1.7, 2.9, 10), { color: C.clay, w: 12, p: 0.5, hand: 1, boil: 0.4 })
  {
    const edge = []
    for (let i = 0; i <= 24; i++) {
      const xx = lerp(-WRX + 2, WRX - 2, i / 24)
      const fs = Math.sqrt(Math.max(0.05, 1 - (xx / BR) ** 2))
      edge.push([x + xx, front(xx) - 2 - (18 + 4 * Math.sin(i * 0.8)) * fs])
    }
    const band = [...edge, ...arc(x, WY, WRX - 1, 0, Math.PI, 24, WRY)]
    k.scribble(band, { color: C.clay, w: 9, p: 0.95, angle: 2, gap: 6, register: 0.2, inset: 0.55, rows: 30, boil: 0.35 })
    k.scribble(band, { color: EMBER, w: 7, p: 0.7, angle: -14, register: 0.4, coverage: 0.7, rows: 20, boil: 0.35 })
  }
  for (let i = 0; i < 7; i++) {
    const lat0 = lerp(-0.15, 0.55, i / 6)
    const pts = []
    for (let j = 0; j <= 10; j++) {
      const lon = lerp(-1.3, 1.3, j / 10)
      const px = x + BR * 0.97 * Math.cos(lat0) * Math.sin(lon)
      const py = WY - 4 - BR * 0.96 * Math.sin(lat0) * 0.98 - (1 - Math.cos(lon)) * 10 * Math.cos(lat0)
      pts.push([px, py + Math.sin(j * 1.7 + i) * 1.4])
    }
    const a = Math.floor(R() * 4)
    const keep = pts.slice(a, a + 4 + Math.floor(R() * 4))
    for (const run of runs(keep, (q) => inDome(q, 5))) k.wax(run, { color: i < 3 ? C.clay : C.tangerine, w: 2.4, p: 0.7, hand: 0.8, boil: 0.5 })
  }
  for (let i = 0; i < 9; i++) {
    const lon = lerp(-1.25, 1.25, (i + R() * 0.6) / 9)
    const pts = []
    for (let j = 0; j <= 8; j++) {
      const lat = lerp(-0.25, 0.55 + 0.25 * R(), j / 8)
      const px = x + BR * 0.98 * Math.cos(lat) * Math.sin(lon)
      const py = WY - 2 - BR * 0.98 * Math.sin(lat) * 0.95 - (1 - Math.cos(lon)) * 6
      pts.push([px, py])
    }
    const keep = pts.slice(Math.floor(R() * 2), 4 + Math.floor(R() * 4))
    for (const run of runs(keep, (q) => inDome(q, 3))) k.wax(run, { color: R() < 0.6 ? SOOT : C.clay, w: 2.6 + R() * 2.4, p: 0.95, hand: 0.6, boil: 0.4 })
  }
  dome(spiral(x - 4, y - 8, BR - 18, 4.2, { inward: true, core: 0.08, start: R() * 6, dir: -1, per: 16 }), { color: C.marigold, w: 22, p: 0.94, hand: 1.3, boil: 0.45 })
  for (const [px, py, a, b, rot] of [
    [-46, 20, 16, 4.6, 0.12],
    [-16, 28, 9, 3, 0.02],
    [-68, 6, 7, 3, 0.7],
    [-54, -22, 12, 4, 0.6],
    [22, 6, 8, 3, -0.2],
    [52, -58, 7, 3, -0.85]
  ]) {
    const cx = x + px
    const cy = y + py
    if (!inDome([cx, cy], 6)) continue
    const pts = []
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * TAU
      const j = 0.75 + 0.45 * R()
      pts.push([cx + Math.cos(t) * a * j * Math.cos(rot) - Math.sin(t) * b * j * Math.sin(rot), cy + Math.cos(t) * a * j * Math.sin(rot) + Math.sin(t) * b * j * Math.cos(rot)])
    }
    const poly = dense(pts, true, 2.5)
    k.scribble(poly, { color: COAL, w: clamp(b * 0.9, 3, 6), p: 1.14, angle: (rot * 180) / Math.PI, gap: 2.6, register: 0, inset: 0.6, boil: 0.3 })
    k.wax(poly.filter((q) => q[1] < cy + b * 0.1), { color: C.butter, w: 2.2, p: 0.9, hand: 0.5, boil: 0.6 })
    k.wax([[cx - a * 0.4 * Math.cos(rot), cy - a * 0.4 * Math.sin(rot)], [cx + a * 0.3 * Math.cos(rot), cy + a * 0.3 * Math.sin(rot) + 1]], { color: C.marigold, w: 2, p: 0.8, hand: 0.6, boil: 0.5 })
  }
  k.wax(arc(x, WY + 5, WRX + 1, Math.PI * 0.02, Math.PI * 0.46, 12, WRY + 1), { color: C.butter, w: 4.4, p: 1.0, hand: 0.6, boil: 0.6 })
  k.wax(arc(x, WY + 5, WRX + 1, Math.PI * 0.52, Math.PI * 0.98, 12, WRY + 1), { color: C.butter, w: 4.4, p: 1.0, hand: 0.6, boil: 0.6 })
  k.wax(arc(x, WY - 1, WRX - 2, Math.PI * 0.03, Math.PI * 0.55, 14, WRY - 1), { color: COAL, w: 4.6, p: 1.12, hand: 0.8, boil: 0.25 })
  k.wax(arc(x, WY - 1.5, WRX - 2, Math.PI * 0.5, Math.PI * 0.97, 14, WRY - 1), { color: COAL, w: 4, p: 1.1, hand: 0.8, boil: 0.25 })
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * lerp(0.1, 0.9, (i + R()) / 10)
    const p0 = [x + Math.cos(a) * (WRX - 1), WY + Math.sin(a) * WRY - 4]
    k.wax([p0, [p0[0] + (R() - 0.5) * 3, p0[1] + 7]], { color: R() < 0.6 ? C.butter : C.marigold, w: 2.2, p: 0.9, hand: 0.3, boil: 0.6 })
  }
  dome(spiral(x - 12, y - 26, BR * 0.52, 2.8, { inward: true, core: 0.08, start: R() * 6, per: 16 }), { color: C.butter, w: 17, p: 0.95, hand: 1.2, boil: 0.5 })
  k.wax(arc(x - 14, y - 28, BR * 0.22, Math.PI * 1.0, Math.PI * 1.7, 6), { color: C.ivory, w: 7, p: 0.65, hand: 1, boil: 0.55 })
  return v
}

function rim(S) {
  const k = S.layer('rim', { rho: 1 })
  const R = rng('fire-rim')
  const [x, y] = AT
  const aR = Math.asin(SUB / BR)
  k.wax(arc(x, y, BR + 3, Math.PI - aR + 0.02, TAU + aR - 0.02, 40), { color: C.butter, w: 5, p: 1.08, hand: 0.6, boil: 0.35 })
  k.wax(arc(x, y, BR + 8, Math.PI - aR + 0.1, TAU + aR - 0.1, 36), { color: C.tangerine, w: 4, p: 0.8, hand: 0.6, boil: 0.35 })
  k.pen(arc(x, y, BR + 1.5, Math.PI * 1.12, Math.PI * 1.36, 10), { ink: 'white', p: 0.45, w: 2.2 })
  k.pen(arc(x, y, BR + 1.5, Math.PI * 1.62, Math.PI * 1.88, 10), { color: C.butter, body: 0.85, p: 0.6, w: 2.2 })
  let a = aR - 0.05
  while (a < Math.PI - aR + 0.05) {
    const span = 0.08 + R() * 0.12
    const b = Math.min(Math.PI - aR + 0.06, a + span)
    const r = BR + 1 + (R() - 0.5) * 4
    k.wax(arc(x, y, r, a, b, 5), { color: R() < 0.45 ? C.tangerine : R() < 0.6 ? C.marigold : C.clay, w: 7 + R() * 4, p: 1.08, hand: 0.6, boil: 0.45 })
    const m = (a + b) / 2
    const p0 = [x + Math.cos(m) * (BR - 6), y + Math.sin(m) * (BR - 6)]
    k.wax([p0, [p0[0] + 4 + R() * 6, p0[1] + 12 + R() * 8]], { color: R() < 0.5 ? C.marigold : C.butter, w: 2.4, p: 0.95, hand: 0.4, boil: 0.5 })
    a = b + R() * 0.04
  }
  return k
}

function ridgeLayer(S) {
  const k = S.layer('ridge', { rho: 1.25 })
  const R = rng('fire-ridge')
  const c = CRACK
  const wallL = [[LIP_L, 228], [LIP_L + 9, 236], [c - 30, 242], [c - 24, 254], [c - 18, 266], [c - 26, 282], [c - 16, 304], [c - 28, 334], [c - 22, 370], [c - 44, 424], [c - 36, 484], [c - 70, 574], [c - 64, 674], [c - 110, 794], [c - 130, 934]]
  const wallR = [[LIP_R, 229], [LIP_R - 12, 238], [c + 28, 246], [c + 20, 260], [c + 24, 274], [c + 14, 290], [c + 22, 312], [c + 16, 340], [c + 32, 378], [c + 26, 432], [c + 52, 494], [c + 44, 584], [c + 84, 686], [c + 80, 804], [c + 140, 934]]
  const left = TOP.filter((p) => p[0] <= LIP_L)
  const right = TOP.filter((p) => p[0] >= LIP_R)
  const sink = (pts) => pts.map((p) => [p[0], p[1] + 10])
  const polyL = [...sink(left), ...wallL.slice(1), [-1000, 934], [-1000, left[0][1] + 10]]
  const polyR = [...wallR.slice(1).reverse(), ...sink(right), [1000, right[right.length - 1][1] + 10], [1000, 934]]
  const wallX = (w, y) => {
    for (let i = 1; i < w.length; i++) if (w[i][1] >= y) return lerp(w[i - 1][0], w[i][0], (y - w[i - 1][1]) / (w[i][1] - w[i - 1][1]))
    return w[w.length - 1][0]
  }
  const inner = [...wallL.slice(2).map((p) => [p[0] - 4, p[1]]), ...wallR.slice(2).map((p) => [p[0] + 4, p[1]]).reverse()]
  k.scribble(inner, { color: C.tangerine, w: 10, p: 1.12, angle: 84, gap: 6, register: 0, rows: 40, inset: 0.5 })
  k.scribble(inner, { color: C.clay, w: 8, p: 0.6, angle: 70, register: 0.2, coverage: 0.5, rows: 30 })
  const seam = wallL.slice(3).map((p, i) => [lerp(p[0], wallR[i + 3][0], 0.45 + 0.1 * Math.sin(i * 1.7)), p[1]])
  k.wax(seam, { color: C.marigold, w: 12, p: 1.05, hand: 0.9, boil: 0.6 })
  k.wax(seam.map((p, i) => [p[0] + Math.sin(i * 2.3) * 2, p[1]]), { color: C.butter, w: 5.5, p: 1.05, hand: 0.9, boil: 0.7 })
  for (const poly of [polyL, polyR]) {
    k.scribble(poly, { color: COAL, w: 30, p: 1.15, angle: 8, gap: 13, register: 0, rows: 40, inset: 0.6 })
    k.scribble(poly, { color: COAL, w: 22, p: 1.0, angle: -40, gap: 15, register: 0, rows: 40, inset: 0.6 })
    k.scribble(poly, { color: C.navy, w: 26, p: 0.42, angle: 14, gap: 18, register: 0.4, rows: 30, coverage: 0.85 })
    k.scribble(poly, { color: C.bark, w: 22, p: 0.32, angle: -22, gap: 20, register: 0.4, rows: 24, coverage: 0.7 })
  }
  for (let i = 0; i < 380; i++) {
    const side = R() < 0.5 ? -1 : 1
    const y = 236 + Math.pow(R(), 0.9) * 680
    const w0 = side < 0 ? wallX(wallL, y) - 10 : wallX(wallR, y) + 10
    const x = w0 + side * Math.pow(R(), 0.8) * 1000
    if (Math.abs(x) > 1000 || y < groundY(x) + 12) continue
    const near = clamp(1 - Math.abs(x - c) / 300) * clamp(1 - (y - 230) / 600)
    const len = 14 + R() * 40 + (y - 236) * 0.04
    const ang = R() < 0.5 ? side * (0.5 + 0.5 * R()) : -side * (0.6 + 0.6 * R()) + Math.PI * (R() < 0.5 ? 0 : 1)
    const color = near > 0.3 && R() < 0.65 ? (near > 0.55 && R() < 0.5 ? C.clay : EMBER) : R.pick([C.navy, C.navy, C.bark, C.slate, C.umber, SOOT])
    const p = color === EMBER || color === C.clay ? 0.3 + 0.5 * near : color === C.slate ? 0.22 : 0.3 + 0.25 * R()
    k.wax([[x - (Math.cos(ang) * len) / 2, y - (Math.sin(ang) * len) / 2], [x, y + (R() - 0.5) * 3], [x + (Math.cos(ang) * len) / 2, y + (Math.sin(ang) * len) / 2]], { color, w: 3 + R() * 5, p, hand: 0.7, boil: 0.06 })
  }
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1
    const y = 262 + Math.pow(R(), 1.1) * 420
    const w0 = side < 0 ? wallX(wallL, y) : wallX(wallR, y)
    const x0 = w0 + side * (30 + R() * 160)
    const len = 40 + R() * 90
    const x1 = x0 + side * len
    const ledge = [[x0, y + (R() - 0.5) * 8], [lerp(x0, x1, 0.3), y - 6 + (R() - 0.5) * 8], [lerp(x0, x1, 0.65), y + (R() - 0.5) * 10], [x1, y + 4 + (R() - 0.5) * 14]]
    const near = clamp(1 - Math.abs(x0 - c) / 300)
    k.wax(ledge.map((q) => [q[0], q[1] + 7]), { color: COAL, w: 9, p: 1.1, hand: 0.8, boil: 0.06 })
    k.wax(ledge, { color: near > 0.3 ? C.clay : R() < 0.5 ? C.umber : C.slate, w: 3, p: 0.35 + 0.4 * near, hand: 0.8, boil: 0.1 })
    if (R() < 0.5) k.wax(ledge.slice(1).map((q) => [q[0], q[1] - 3]), { color: C.ash, w: 5, p: 0.22, hand: 0.9, boil: 0.05 })
  }
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1
    let y = 290 + R() * 300
    let x = side < 0 ? wallX(wallL, y) : wallX(wallR, y)
    const pts = [[x, y]]
    const n = 6 + Math.floor(R() * 6)
    for (let j = 0; j < n; j++) {
      x += side * (14 + R() * 26)
      y += (R() - 0.35) * 22
      pts.push([x, y])
    }
    k.wax(pts, { color: EMBER, w: 5, p: 0.8, hand: 0.6, boil: 0.2 })
    k.wax(pts.slice(0, Math.ceil(pts.length * 0.6)), { color: C.tangerine, w: 2.4, p: 0.85, hand: 0.6, boil: 0.5 })
  }
  for (const [w, sgn] of [[wallL, -1], [wallR, 1]]) {
    const pts = spline(w, false, 4)
    k.wax(pts.slice(1).map((p) => [p[0] + sgn * 5, p[1] + 1]), { color: COAL, w: 8, p: 1.15, hand: 0.8 })
    k.wax(pts.slice(1, Math.floor(pts.length * 0.85)).map((p) => [p[0] - sgn * 0.5, p[1]]), { color: C.marigold, w: 2.8, p: 1, hand: 0.8, boil: 0.5 })
    for (let i = 0; i < 30; i++) {
      const q = pts[1 + Math.floor(R() * (pts.length - 2))]
      const len = 8 + R() * 24
      const fall = clamp(1 - (q[1] - 226) / 520)
      k.wax([[q[0] + sgn * 8, q[1] + 2], [q[0] + sgn * (8 + len), q[1] + 6 + R() * 12]], { color: R() < 0.4 ? C.tangerine : R() < 0.6 ? C.clay : EMBER, w: 3 + R() * 3, p: clamp(0.85 * fall + 0.1, 0.12, 0.9), hand: 0.5 })
    }
  }
  for (const top of [left, right]) {
    k.wax(top.map((p) => [p[0], p[1] + 9]), { color: COAL, w: 14, p: 1.15, hand: 0.3 })
    k.wax(top.map((p) => [p[0], p[1] + 3]), { color: COAL, w: 6, p: 1.15, hand: 0.2 })
  }
  const rimLine = (top) => {
    let i = 0
    while (i < top.length - 3) {
      const run = 4 + Math.floor(R() * 9)
      const seg = top.slice(i, Math.min(top.length, i + run + 1))
      if (seg.length > 2 && R() < 0.9) {
        const near = clamp(1 - Math.abs(seg[0][0]) / 560)
        k.wax(seg.map((p) => [p[0], p[1] + 0.8]), { color: near > 0.45 ? C.butter : C.marigold, w: 2 + R() * 1.6, p: 0.5 + 0.5 * near, hand: 0.8, boil: 0.4 })
      }
      i += run + (R() < 0.6 ? 0 : 1 + Math.floor(R() * 3))
    }
  }
  rimLine(left)
  rimLine(right)
  for (let i = 0; i < 22; i++) {
    const x = -900 + R() * 1800
    if (Math.abs(x - c) < 70 || Math.abs(x) < 330) continue
    const y = groundY(x) + 2
    const r = 3 + R() * R() * 8
    const b = dense(blob(x, y - r * 0.4, r * 1.3, r * 0.8, R, { n: 6, wob: 0.3 }), true, 3)
    k.scribble(b, { color: COAL, w: Math.max(3.4, r), p: 1.15, register: 0, inset: 0.6 })
    k.wax(b.filter((q) => q[1] < y - r * 0.4), { color: C.marigold, w: 2.2, p: 0.6, hand: 0.4, boil: 0.4 })
  }
  for (const [x, lean, h] of [
    [-488, 0.2, 116],
    [-570, -0.1, 74],
    [-820, 0.1, 96],
    [492, -0.15, 100],
    [760, -0.05, 120]
  ]) {
    const y = groundY(x) + 2
    k.sway({ root: [x, y], height: h, amp: 5, phase: R() }, () => {
      for (let i = 0; i < 9; i++) {
        const t = i / 8
        frond(k, x + (t - 0.5) * 10, y - h * 0.4, (60 + 40 * R()) * (h / 110), -Math.PI / 2 + lean + (t - 0.5) * 2.6, { curl: (t - 0.5) * 2.4, R, colors: [COAL, COAL], stem: COAL, wide: 0.2, p: 1.1 })
      }
      k.wax([[x - 6, y + 3], [x - 4, y - h * 0.2], [x, y - h * 0.4]], { color: COAL, w: 13, p: 1.15 })
      k.wax([[x + 4, y], [x + 4, y - h * 0.38]], { color: C.tangerine, w: 2.2, p: 0.6, hand: 0.4 })
    })
  }
  return k
}

const LOOP = 12
const RUN = { stance: 0.34, front: 30, back: -30, lift: 19, hip: 45, bob: 2.4, pitch: 0.05 }
const WALK = { stance: 0.58, front: 18, back: -18, lift: 8, hip: 46, bob: 0.8, pitch: -0.06, rock: 0.01, push: 1.6, fold: 1.9 }
const strideOf = (g) => (g.front - g.back) / g.stance

function running(d, g = RUN) {
  return { ...gait(d, g), neck: [0.16, 0.36, 0.3], head: 0.06, tail: 0.06, wag: 0.035, wagSpeed: 9, arms: 0.25 * Math.sin(TAU * 2 * d) }
}

function leaping(u, lift, o = {}) {
  const e = Math.sin(Math.PI * u)
  const p = running(0.34 + 0.16 * u)
  const up = lift * 4 * u * (1 - u)
  const tuck = o.tuck ?? 0
  p.lift = up
  p.hip = 45 + 2 * e
  p.feet.F.x += (16 - 8 * tuck) * e
  p.feet.F.y += up + (8 + 12 * tuck) * e
  p.feet.F.phi = lerp(p.feet.F.phi, 1.1, e * 0.7)
  p.feet.N.x -= (14 - 16 * tuck) * e
  p.feet.N.y += up * (1 - 0.1 * e) + (4 + 14 * tuck) * e
  p.feet.N.phi = lerp(p.feet.N.phi, 2.4, e * 0.8)
  p.feet.N.toe = lerp(p.feet.N.toe, 1.3, e)
  p.pitch = lerp(-0.26, 0.16, smooth(0.08, 1, u))
  p.neck = [0.2, 0.44, 0.36]
  p.tail = lerp(0.32, -0.14, u)
  p.arms = -0.7 * e
  p.jaw = (o.jaw ?? 0) * e
  return p
}

function leaper(tau, c) {
  const tTO = c.apex - c.tf / 2
  const xTO = CRACK - (c.v * c.tf) / 2
  const xLD = CRACK + (c.v * c.tf) / 2
  const st = strideOf(RUN) * c.s
  const dt = tau - tTO
  const x = xTO + c.v * dt
  if (dt < 0) {
    const p = running(0.34 + (x - xTO) / st)
    p.hip -= 3 * smooth(-0.16, 0, dt)
    return { x, p }
  }
  if (dt < c.tf) return { x, p: leaping(dt / c.tf, c.lift, c) }
  const p = running(0.5 + (x - xLD) / st)
  p.hip -= 6 * Math.sin(Math.PI * Math.min(1, (dt - c.tf) / 0.3))
  return { x, p }
}

const CC = { s: 1.2, apex: 2.8, v: 300, tf: 0.44, lift: 36 }
const C_STOP = 132
const C_TURN = 9.0

function flipTurn(u) {
  const e = smooth(0, 1, u)
  return { flip: e > 0.5, sx: Math.max(0.14, Math.abs(Math.cos(Math.PI * e))), hop: Math.sin(Math.PI * Math.min(1, Math.max(0, u))) }
}

function actC(tau) {
  const tLD = CC.apex + CC.tf / 2
  const xLD = CRACK + (CC.v * CC.tf) / 2
  const tS = tLD + (2 * (C_STOP - xLD)) / CC.v
  if (tau < tLD) return leaper(tau, CC)
  const breathe = Math.sin(tau * 2.4)
  const stand = { ...STAND, hip: 47.5 + 0.5 * breathe, wag: 0.07, wagSpeed: 1.6, tail: 0.04 }
  if (tau < tS) {
    const w = (tau - tLD) / (tS - tLD)
    const x = xLD + (C_STOP - xLD) * (1 - (1 - w) * (1 - w))
    const p = running(0.5 + (x - xLD) / (strideOf(RUN) * CC.s))
    p.hip -= 6 * Math.sin(Math.PI * Math.min(1, (tau - tLD) / 0.3))
    p.pitch -= 0.12 * smooth(0.2, 0.8, w)
    return { x, p: mixPose(p, stand, smooth(0.6, 1, w)) }
  }
  const t1 = tS + 0.15
  if (tau < t1 + 0.3) {
    const f = flipTurn((tau - t1) / 0.3)
    return { x: C_STOP, p: { ...stand, hip: 47.5 - 3 * f.hop, lift: 3 * f.hop, flip: f.flip, sx: f.sx, neck: [0, 0.06, 0.04], tail: 0.1 * f.hop } }
  }
  if (tau < C_TURN) {
    const call = Math.max(smooth(5.3, 5.42, tau) * (1 - smooth(5.62, 5.8, tau)), smooth(6.75, 6.87, tau) * (1 - smooth(7.1, 7.25, tau)))
    const peer = smooth(4.0, 4.4, tau) * (1 - smooth(5.0, 5.3, tau))
    const follow = Math.sin(Math.PI * Math.min(1, Math.max(0, (tau - 7.55) / 0.7)))
    const nuzzle = smooth(8.35, 8.6, tau) * (1 - smooth(8.82, 8.98, tau))
    const p = {
      ...stand,
      flip: true,
      neck: [0.16 + 0.06 * call + 0.1 * peer + 0.16 * nuzzle - 0.1 * follow, 0.3 + 0.1 * call + 0.16 * peer + 0.3 * nuzzle - 0.24 * follow, 0.22 + 0.08 * call + 0.14 * peer + 0.24 * nuzzle - 0.16 * follow],
      head: 0.14 + 0.1 * peer - 0.16 * call + 0.16 * nuzzle,
      jaw: call * 0.9,
      pitch: -0.06 + 0.08 * call + 0.1 * nuzzle + 0.02 * breathe,
      wag: 0.07 + 0.1 * nuzzle,
      wagSpeed: 1.6 + 6 * nuzzle,
      keep: 0.8
    }
    return { x: C_STOP, p }
  }
  if (tau < C_TURN + 0.3) {
    const f = flipTurn((tau - C_TURN) / 0.3)
    return { x: C_STOP, p: { ...stand, hip: 47.5 - 3 * f.hop, lift: 3 * f.hop, flip: !f.flip, sx: f.sx, neck: [0.04, 0.1, 0.06] } }
  }
  const w = tau - C_TURN - 0.3
  const x = C_STOP + CC.v * (w - 0.3 * (1 - Math.exp(-w / 0.3)))
  const p = running(0.22 + (x - C_STOP) / (strideOf(RUN) * CC.s))
  return { x, p: mixPose(stand, p, smooth(0, 0.3, w)) }
}

const DD = { s: 0.8, v: 250, tf: 0.56, vf: 235, lift: 74 }
const D_EDGE = LIP_L - 22
const D_BACK = D_EDGE - 50
const D_IN = 3.6
const D_GO = 7.62
const D_REST = -8

function actD(tau) {
  const s = DD.s
  const stRun = strideOf(RUN) * s
  const stWalk = strideOf(WALK) * s
  const quick = { neck: [0.12, 0.32, 0.26], tail: 0.14, wag: 0.06, wagSpeed: 13 }
  const skid = { feet: { N: { x: 27, y: 0, phi: 0.8, toe: 0 }, F: { x: 17, y: 0, phi: 0.86, toe: 0 } }, hip: 37, pitch: -0.4, neck: [-0.1, -0.3, -0.2], tail: 0.5, arms: -0.9, wag: 0.1, wagSpeed: 16 }
  const peer = { feet: { N: { x: 15, y: 0, phi: 1.3, toe: 0 }, F: { x: 3, y: 0, phi: 1.34, toe: 0 } }, hip: 40, pitch: 0.28, neck: [0.22, 0.56, 0.5], head: 0.46, tail: 0.34, arms: 0.2, wag: 0.05, wagSpeed: 7, keep: 0.55 }
  const wary = { ...STAND, hip: 45, pitch: -0.16, neck: [-0.08, -0.22, -0.16], head: 0.1, tail: 0.2, wag: 0.08, wagSpeed: 6 }
  const crouch = { feet: { N: { x: 11, y: 0, phi: 1.0, toe: 0 }, F: { x: -13, y: 0, phi: 1.5, toe: 0 } }, hip: 34, pitch: 0.22, neck: [0.14, 0.26, 0.1], head: -0.04, tail: 0.5, wag: 0.22, wagSpeed: 24, arms: 0.3, keep: 0.75 }
  if (tau < D_IN) {
    const x = D_EDGE - 34 - DD.v * (D_IN - tau)
    return { x, p: { ...running((x - (D_EDGE - 34)) / stRun), ...quick } }
  }
  if (tau < D_IN + 0.3) {
    const w = (tau - D_IN) / 0.3
    const x = D_EDGE - 34 * (1 - w) * (1 - w)
    return { x, p: mixPose({ ...running((x - (D_EDGE - 34)) / stRun), ...quick }, skid, smooth(0, 0.5, w)) }
  }
  if (tau < 5.3) {
    const a = smooth(D_IN + 0.3, D_IN + 0.62, tau)
    const b = smooth(4.9, 5.2, tau)
    const shiver = tau > 4.2 && tau < 4.9 ? Math.sin(tau * 38) : 0
    const p = mixPose(mixPose(skid, peer, a), wary, b)
    p.shift = shiver * 0.8 * (1 - b)
    p.head = (p.head ?? 0) + 0.12 * Math.sin(tau * 5) * a * (1 - b)
    return { x: D_EDGE, p }
  }
  if (tau < 6.5) {
    const w = (tau - 5.3) / 1.2
    const x = lerp(D_EDGE, D_BACK, smooth(0, 1, w))
    const g = gait(0.1 + (x - D_EDGE) / stWalk, WALK)
    const p = { ...g, neck: [-0.06, -0.12, -0.04], head: 0.14, tail: 0.24, wag: 0.07, wagSpeed: 8, pitch: -0.1 }
    return { x, p: mixPose(mixPose(wary, p, smooth(0, 0.12, w)), crouch, smooth(0.9, 1, w)) }
  }
  if (tau < D_GO - 0.55) {
    const w = (tau - 6.5) / (D_GO - 0.55 - 6.5)
    const p = { ...crouch, shift: Math.sin(tau * 30) * 1.6, hip: 34 - 3 * smooth(0.6, 1, w) }
    return { x: D_BACK, p }
  }
  const xTO = CRACK - (DD.vf * DD.tf) / 2
  const xLD = CRACK + (DD.vf * DD.tf) / 2
  if (tau < D_GO) {
    const w = (tau - (D_GO - 0.55)) / 0.55
    const x = D_BACK + (xTO - D_BACK) * Math.pow(w, 1.45)
    const p = { ...running(0.34 + (x - xTO) / stRun), ...quick }
    p.hip -= 4 * smooth(0.75, 1, w)
    return { x, p: mixPose(crouch, p, smooth(0, 0.3, w)) }
  }
  if (tau < D_GO + DD.tf) {
    const u = (tau - D_GO) / DD.tf
    const p = leaping(u, DD.lift, { tuck: 0.8, jaw: 0.9 })
    p.pitch = lerp(-0.45, 0.32, smooth(0.05, 1, u))
    p.neck = [0.1, 0.3, 0.3]
    p.tail = lerp(0.7, 0.05, u)
    p.wag = 0.1
    p.wagSpeed = 20
    return { x: xTO + DD.vf * (tau - D_GO), p }
  }
  const tLD = D_GO + DD.tf
  const land = { feet: { N: { x: 3, y: 0, phi: 1.5, toe: 0 }, F: { x: 20, y: 0, phi: 1.0, toe: 0 } }, hip: 30, pitch: 0.26, neck: [0.14, 0.24, 0.12], tail: 0.5, arms: -0.7 }
  const proud = { ...STAND, hip: 48.5, pitch: -0.2, neck: [-0.1, -0.26, -0.2], head: -0.1, tail: 0.3, wag: 0.16, wagSpeed: 16 }
  if (tau < C_TURN + 0.35) {
    const w = Math.min(1, (tau - tLD) / 0.42)
    const x = xLD + (D_REST - xLD) * (1 - (1 - w) * (1 - w))
    const up = smooth(0.25, 0.85, w)
    const p = mixPose(land, proud, up)
    p.hip += 3 * Math.sin(Math.PI * Math.min(1, Math.max(0, (tau - tLD - 0.36) / 0.3)))
    const hop = Math.sin(Math.PI * Math.min(1, Math.max(0, (tau - tLD - 0.5) / 0.3)))
    const up2 = smooth(8.4, 8.6, tau) * (1 - smooth(8.85, 9.0, tau))
    p.neck = [p.neck[0] - 0.1 * up2, p.neck[1] - 0.3 * up2, p.neck[2] - 0.2 * up2]
    p.wag = (p.wag ?? 0.1) + 0.1 * up2
    p.lift = 9 * hop
    p.feet.N.y += 9 * hop
    p.feet.F.y += 9 * hop
    return { x, p }
  }
  const w = tau - C_TURN - 0.35
  const x = D_REST + 280 * (w - 0.2 * (1 - Math.exp(-w / 0.2)))
  const p = { ...running(0.2 + (x - D_REST) / stRun), ...quick }
  return { x, p: mixPose(proud, p, smooth(0, 0.25, w)) }
}

const TAP = { seen: -1, chirps: [], spurt: [-100, -100, -100], mouths: [] }

function chirp(p, u) {
  if (u < 0 || u > 1) return p
  const e = Math.sin(Math.PI * u)
  const q = { ...p, feet: { N: { ...p.feet.N }, F: { ...p.feet.F } } }
  q.jaw = Math.max(q.jaw ?? 0, e)
  q.lift = (q.lift ?? 0) + 12 * e
  q.feet.N.y += 12 * e
  q.feet.F.y += 12 * e
  q.neck = [(q.neck?.[0] ?? 0) - 0.12 * e, (q.neck?.[1] ?? 0) - 0.3 * e, (q.neck?.[2] ?? 0) - 0.2 * e]
  q.wag = (q.wag ?? 0.05) + 0.2 * e
  q.wagSpeed = 18
  return q
}

function herd(S) {
  const rho = 1.25
  const cast = [
    { key: 'a', s: 1.48, apex: 1.3, v: 330, tf: 0.44, lift: 36, tuck: 0.1 },
    { key: 'b', s: 1.1, apex: 2.05, v: 315, tf: 0.44, lift: 44, tuck: 0.4 },
    { key: 'c', s: CC.s },
    { key: 'd', s: DD.s, freckles: true }
  ].map((c) => ({ ...c, dino: coelophysis(S, `runner-${c.key}`, { s: c.s, rho, freckles: c.freckles }), chirpAt: -100, x: 0, y: 0, flip: false }))
  S.tick((t, env) => {
    const tq = Math.floor(t * 12 + 1e-6) / 12
    const tau = ((tq % LOOP) + LOOP) % LOOP
    const poses = [leaper(tau > 8 ? tau - LOOP : tau, cast[0]), leaper(tau > 8 ? tau - LOOP : tau, cast[1]), actC(tau), actD(tau)]
    cast.forEach((c, i) => {
      c.x = poses[i].x
      c.y = groundY(c.x)
      c.flip = !!poses[i].p.flip
    })
    if (env.poke && env.poke.age >= 0 && env.poke.age < 0.5) {
      const at = Math.round((t - env.poke.age) * 100)
      if (at !== TAP.seen) {
        TAP.seen = at
        const { x: px, y: py } = env.poke
        let hit = false
        for (const c of cast) {
          const dir = c.flip ? -1 : 1
          const cx = c.x + dir * 20 * c.s
          const cy = c.y - 60 * c.s
          if (((px - cx) / (120 * c.s)) ** 2 + ((py - cy) / (75 * c.s)) ** 2 < 1) {
            c.chirpAt = t - env.poke.age
            hit = true
            break
          }
        }
        if (!hit) {
          VENTS.forEach((v, i) => {
            if (Math.hypot(px - v.x, (py - (v.y - 50)) * 0.8) < 130) TAP.spurt[i] = t - env.poke.age
          })
        }
      }
    }
    const phase = [tq + 1.3, tq + 2.05, tq, tq + 3]
    TAP.mouths.length = 0
    cast.forEach((c, i) => {
      const u = (t - c.chirpAt) / 0.7
      const q = chirp(poses[i].p, u)
      c.dino.pose({ ...q, x: c.x, y: c.y }, phase[i])
      if (u >= 0 && u <= 1) TAP.mouths.push({ x: c.x + (c.flip ? -1 : 1) * 104 * c.s, y: c.y - (88 + 12 * Math.sin(Math.PI * u)) * c.s, dir: c.flip ? -1 : 1, u, s: c.s })
    })
  })
}

function chirps(k, t) {
  for (const m of TAP.mouths) {
    for (let j = 0; j < 3; j++) {
      const v = m.u * 1.4 - j * 0.18
      if (v < 0 || v > 1) continue
      const r = (6 + 16 * v) * Math.max(0.8, m.s)
      const pts = arc(m.x + m.dir * 4, m.y - 2, r, m.dir > 0 ? -0.7 : Math.PI - 0.7, m.dir > 0 ? 0.7 : Math.PI + 0.7, 6)
      k.pen(pts, { ink: 'white', w: 2.4, p: 0.9 * (1 - v), hand: 0.4, boil: 0.3, seed: `c${j}` })
    }
  }
}

export default {
  id: 'fire',
  ma: 201,
  ratio: 8,
  center: [0, -30],
  paper: '#211D1C',
  alt: 'Night, 201 million years ago. Under ash clouds lit orange from below, volcanoes throw fountains of lava, and a wide river of lava flows toward you across a dark plain of cooled rock and dead trees. In the river a great bubble of lava swells. Along a ridge in front, silhouetted against the glow, a family of small slender dinosaurs runs in single file and leaps a glowing crack one after another. The smallest balks, backs up, runs, and makes it, and a parent waiting on the far side looks back for it.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    mountains(S)
    S.live('fountains', { rho: 0.78 }, (k, t, env) => {
      smokeGlow(k, t)
      VENTS.forEach((v, i) => {
        const sp = Math.sin(Math.PI * clamp((t - TAP.spurt[i]) / 1.6))
        fountain(k, t, v, { grow: 1 + 0.2 * (env.f ?? 0) + 0.9 * sp })
      })
    })
    plain(S)
    S.live('melt', { rho: 1 }, (k, t) => melt(k, t))
    S.portal()
    bubble(S)
    rim(S)
    const fly = dragonfly(S, 'dragonfly', { rho: 1.1, s: 0.9, center: [60, -250], rx: 420, ry: 20, period: 7 })
    S.tick((t) => fly.fly(t))
    ridgeLayer(S)
    herd(S)
    S.live('embers', { rho: 1.3 }, (k, t) => {
      embers(k, t, { n: 56, box: [-560, 110, 560, 330], focus: CRACK, rise: 230 })
      chirps(k, t)
    })
  }
}
