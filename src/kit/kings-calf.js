import { C } from './palette.js'
import { rng, TAU, clamp, lerp, smooth } from '../engine/rng.js'
import { dense, spline, ellipse, arc } from '../engine/geom.js'
import { tube, coat, tint, blinkAt } from './beast.js'
import { spiral } from './paint.js'

const FACE = [
  [-96, -50],
  [-64, -98],
  [-28, -116],
  [44, -112],
  [90, -96],
  [130, -70],
  [160, -52],
  [192, -36],
  [214, -16],
  [230, 10],
  [234, 34],
  [226, 54],
  [208, 44],
  [172, 48],
  [136, 62],
  [106, 88],
  [64, 110],
  [4, 120],
  [-46, 114],
  [-90, 94],
  [-108, 50],
  [-110, 0]
]
const JAW = [
  [-66, 96],
  [0, 106],
  [64, 100],
  [118, 74],
  [166, 52],
  [194, 50],
  [204, 60],
  [194, 76],
  [164, 94],
  [116, 114],
  [58, 132],
  [-8, 138],
  [-64, 124]
]
const FRILL = [
  [-24, -114],
  [-66, -156],
  [-116, -176],
  [-168, -174],
  [-214, -148],
  [-244, -104],
  [-256, -50],
  [-248, 2],
  [-222, 42],
  [-180, 64],
  [-134, 66],
  [-94, 52],
  [-84, 10],
  [-72, -50]
]
const BEAK = [
  [190, -38],
  [214, -16],
  [230, 10],
  [234, 34],
  [226, 54],
  [208, 44],
  [178, 48],
  [170, 10]
]
const BEAK2 = [
  [158, 56],
  [194, 50],
  [204, 60],
  [194, 76],
  [168, 92],
  [150, 76]
]
const HORN = [
  [-18, -110],
  [-9, -131],
  [7, -150],
  [16, -151],
  [29, -134],
  [40, -108]
]
const NUB = [
  [152, -56],
  [162, -74],
  [176, -82],
  [186, -70],
  [194, -36]
]
const TORSO = [
  [-190, 70],
  [-290, 30],
  [-380, 38],
  [-440, 68],
  [-480, 128],
  [-492, 200],
  [-480, 262],
  [-440, 296],
  [-350, 312],
  [-240, 316],
  [-130, 308],
  [-30, 290],
  [36, 256],
  [58, 206],
  [50, 160],
  [0, 128],
  [-100, 120]
]
const LID_UP = [
  [-96, 12],
  [-62, -52],
  [0, -72],
  [58, -54],
  [92, 16]
]
const LID_LO = [
  [-96, 12],
  [-54, 58],
  [0, 73],
  [56, 58],
  [92, 16]
]
const CREASE = [
  [-108, 2],
  [-72, -66],
  [0, -89],
  [66, -68],
  [104, 4]
]
const Fc = [-92, -24]

const frame = (at, tilt) => {
  const c = Math.cos(tilt)
  const s = Math.sin(tilt)
  const H = (p) => [at[0] + p[0] * c - p[1] * s, at[1] + p[0] * s + p[1] * c]
  return { H, HH: (pts) => pts.map(H), deg: (tilt * 180) / Math.PI }
}

export function calf(S, o = {}) {
  const at = o.at ?? [0, 0]
  const r = o.r ?? 64
  const tilt = o.tilt ?? -0.26
  const { H, HH, deg } = frame(at, tilt)
  const B = (p) => [at[0] + p[0], at[1] + p[1]]
  const BB = (pts) => pts.map(B)
  const ring = (rr, a0, a1, n = 12, ry = rr) => HH(arc(0, 0, rr, a0, a1, n, ry))
  const { ink, rig, layer } = S.puppet(o.name ?? 'calf', { rho: 1, draw: o.draw })
  ink.boilPen = 0.34
  ink.boilWax = 0.16
  const R = rng('calf')
  rig.bone('chest', { at: B([-230, 220]) })
  rig.bone('frill', { at: H([-90, -10]) })
  rig.bone('jaw', { at: H([-62, 104]) })
  rig.bone('cheek', { at: H([-78, 94]) })
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: 2.7, p: 0.68, ...q })
  const path = (pts, step = 7) => spline(pts, false, step)
  const skin = { base: C.sand, light: C.butter, warm: C.peach, shade: C.clay, deep: C.umber, back: C.clay, mark: C.umber, dark: C.bark, sheen: C.peach, frill: C.sand, frillMark: C.clay, frillDark: C.umber, spot: C.marigold, ...(o.colors ?? {}) }
  const scales = (n, pick, q = {}) => {
    for (let i = 0; i < n; i++) {
      const p = pick()
      if (!p) continue
      const a = R() * TAU
      const rr = (q.r ?? 2) + R() * 1.2
      pen(arc(p[0], p[1], rr, a, a + 3.4 + R(), 5), { w: 2, p: q.p ?? 0.24, hand: 0.2, ink: R() < 0.3 ? 'sepia' : 'blue' })
    }
  }

  const leg = (J, q = {}) => {
    const T = tube(J.map(([x, y, rr]) => [...B([x, y]), rr, rr]), { step: 9, capStart: false, capEnd: true, capK: 0.5 })
    coat(ink, T.poly, { color: skin.base, w: 22, angle: 84 })
    tint(ink, T.poly, skin.warm, { w: 16, p: 0.4, angle: 64, coverage: 0.8 })
    tint(ink, T.back, skin.shade, { w: 14, p: q.dark ? 0.55 : 0.32, angle: 76 })
    if (q.dark) tint(ink, T.poly, skin.deep, { w: 14, p: 0.24, angle: -70 })
    else ink.wax(T.bot.filter((p, i) => i % 3 === 0).map((p) => [p[0] + 6, p[1]]), { color: skin.light, w: 8, p: 0.9, hand: 0.6 })
    ink.hatch(T.cut(0.06, 0.95).back, { angle: 60, gap: 6, p: 0.3, w: 2.2, ink: 'blue', len: 14, coverage: 0.75 })
    pen(T.top, { p: 0.6 })
    pen(T.bot, { p: 0.6 })
    const kn = T.pointAt(0.5, 0)
    for (let i = 0; i < 2; i++) pen(arc(kn[0], kn[1] + i * 9, J[2][2] * 0.8, 0.4, Math.PI - 0.7, 6, 6), { w: 2.4, p: 0.34 })
    const f = J[J.length - 1]
    for (let i = -1; i <= 1; i++) {
      const nx = B([f[0] + i * f[2] * 0.62, f[1]])
      const nail = arc(nx[0], nx[1] + 2, f[2] * 0.3, Math.PI, TAU, 6, 13)
      coat(ink, [...nail, [nx[0] + f[2] * 0.3, nx[1] + 12], [nx[0] - f[2] * 0.3, nx[1] + 12]], { color: C.ivory, w: 7, angle: 10 })
      pen(nail, { w: 2.6, p: 0.6 })
    }
    return T
  }

  const under = dense(BB([[-486, 376], [-100, 366], [160, 368], [330, 388], [170, 412], [-476, 416]]), true, 12)
  ink.scribble(under, { color: C.pine, w: 16, p: 0.7, angle: 2, register: 0.3 })
  ink.scribble(under, { color: C.bark, w: 12, p: 0.35, angle: -16, register: 0.3 })
  ink.hatch(under, { angle: 56, gap: 7, p: 0.26, w: 2.1, ink: 'blue', len: 14, coverage: 0.55 })
  leg([[26, 244, 40], [30, 306, 36], [30, 350, 34], [32, 382, 38]], { dark: true })

  ink.bind(rig.rigid('chest'), () => {
    const torso = dense(BB(TORSO), true, 9)
    coat(ink, torso, { color: skin.base, w: 26, angle: 12 })
    tint(ink, dense(BB([[-480, 250], [-350, 262], [-130, 258], [-30, 240], [36, 256], [-30, 290], [-130, 308], [-240, 316], [-350, 312], [-440, 296]]), true, 9), skin.warm, { w: 16, p: 0.8, angle: 6 })
    tint(ink, dense(BB([[-440, 296], [-350, 312], [-240, 316], [-130, 308], [-30, 290], [-36, 276], [-130, 292], [-350, 296], [-450, 280]]), true, 9), skin.shade, { w: 11, p: 0.7, angle: -4 })
    const backBand = dense(BB([[-196, 70], [-290, 30], [-380, 38], [-440, 68], [-480, 128], [-492, 200], [-484, 248], [-440, 232], [-380, 206], [-300, 190], [-210, 178], [-150, 146]]), true, 9)
    tint(ink, backBand, skin.back, { w: 18, p: 1.0, angle: 20, register: 0.4 })
    tint(ink, dense(BB([[-170, 150], [-300, 188], [-440, 230], [-470, 262], [-380, 262], [-300, 236], [-200, 226], [-140, 190]]), true, 9), skin.back, { w: 11, p: 0.55, angle: 40, coverage: 0.75, register: 0.6 })
    for (let i = 0; i < 13; i++) {
      const t = i / 12
      const x = lerp(-250, -470, t) + (R() - 0.5) * 10
      const y0 = lerp(46, 150, Math.pow(t, 1.8)) + 6
      const len = 34 + R() * 26
      ink.wax(path(BB([[x, y0], [x - 8, y0 + len * 0.5], [x - 2 + R() * 6, y0 + len]]), 8), { color: R() < 0.75 ? skin.mark : skin.dark, w: 8 + R() * 4, p: 0.72 + 0.2 * R(), hand: 0.6 })
    }
    for (let i = 0; i < 12; i++) {
      const x = -440 + R() * 250
      const y = 130 + R() * 90
      ink.wax(BB([[x - 6, y], [x + 6, y + (R() - 0.5) * 6]]), { color: i % 3 ? skin.mark : skin.sheen, w: 7, p: 0.55, hand: 0.4 })
    }
    tint(ink, dense(BB([[50, 160], [58, 206], [36, 256], [-30, 290], [-60, 250], [-20, 200], [-30, 160], [0, 130]]), true, 9), skin.warm, { w: 16, p: 0.7, angle: 60 })
    tint(ink, dense(BB([[50, 160], [58, 206], [36, 256], [0, 276], [10, 210], [20, 170]]), true, 9), skin.shade, { w: 12, p: 0.5, angle: 70 })
    tint(ink, dense(BB([[-100, 122], [0, 130], [48, 160], [50, 186], [-10, 176], [-90, 160], [-170, 130]]), true, 9), skin.shade, { w: 12, p: 0.6, angle: 30 })
    const spine = path(BB([[-236, 46], [-290, 30], [-380, 38], [-440, 68], [-480, 128], [-492, 200], [-482, 256], [-452, 290]]), 9)
    ink.wax(spine.slice(1, -6).map((p) => [p[0] + 3, p[1] + 6]), { color: C.ivory, w: 7, p: 0.95, hand: 0.6 })
    pen(spine, { p: 0.7, w: 3 })
    pen(path(BB([[52, 162], [59, 206], [38, 254], [-6, 282]]), 9), { p: 0.66 })
    pen(path(BB([[-360, 314], [-240, 318], [-146, 311]]), 9), { p: 0.6 })
    ink.hatch(BB([[-110, 126], [0, 132], [46, 160], [50, 190], [0, 180], [-80, 164], [-150, 136]]), { angle: 62, gap: 5, p: 0.36, w: 2.2, ink: 'blue', len: 15 })
    ink.hatch(dense(BB([[-268, 44], [-210, 70], [-176, 110], [-200, 136], [-250, 112], [-284, 70]]), true, 9), { angle: 52, gap: 5, p: 0.36, w: 2.2, ink: 'blue', len: 15 })
    ink.hatch(dense(BB([[-450, 284], [-350, 298], [-130, 294], [-34, 276], [-30, 290], [-130, 308], [-240, 316], [-350, 312], [-440, 296]]), true, 9), { angle: 60, gap: 5.5, p: 0.34, w: 2.2, ink: 'blue', len: 12 })
    for (let i = 0; i < 3; i++) pen(arc(...B([-240 - i * 16, 170 + i * 5]), 56 - i * 6, -1.1, 0.2, 8, 80), { w: 2.4, p: 0.3 - i * 0.05 })
    scales(14, () => B([-460 + R() * 380, 130 + R() * 150]), { r: 2.6, p: 0.24 })
  })

  leg([[-430, 236, 52], [-428, 306, 44], [-426, 350, 40], [-426, 384, 44]], {})
  pen(arc(...B([-430, 250]), 56, 3.6, 5.3, 10, 56), { p: 0.44, w: 2.6 })
  leg([[-84, 246, 50], [-88, 308, 45], [-86, 352, 42], [-86, 384, 47]], {})
  pen(arc(...B([-86, 262]), 52, 3.5, 5.2, 10, 46), { p: 0.4, w: 2.6 })

  ink.bind(rig.rigid('frill'), () => {
    const fr = dense(HH(FRILL), true, 8)
    coat(ink, fr, { color: skin.base, w: 20, angle: deg + 30 })
    const k86 = (p, k = 0.86) => [Fc[0] + (p[0] - Fc[0]) * k, Fc[1] + (p[1] - Fc[1]) * k]
    const inner = FRILL.map((p) => k86(p))
    const field = dense(HH(inner), true, 8)
    coat(ink, field, { color: skin.frill, w: 16, angle: deg - 40 })
    tint(ink, field, skin.frillMark, { w: 14, p: 0.62, angle: deg + 64, register: 0.3 })
    tint(ink, dense(HH([[-72, -60], [-116, -96], [-142, -30], [-128, 30], [-94, 46], [-84, 10]]), true, 8), skin.frillMark, { w: 11, p: 0.7, angle: deg + 40 })
    tint(ink, dense(HH([[-74, -56], [-98, -72], [-108, -24], [-102, 26], [-90, 40], [-84, 10]]), true, 8), skin.frillDark, { w: 9, p: 0.6, angle: deg + 30 })
    for (const [k, q] of [[3, 0.82], [5, 0.84], [7, 0.84], [9, 0.8]]) {
      const tip = k86(FRILL[k], q)
      const from = k86(FRILL[k], 0.36)
      ink.wax(HH([from, [(from[0] + tip[0]) / 2 + 3, (from[1] + tip[1]) / 2 - 3], tip]), { color: skin.sheen, w: 5, p: 0.7, hand: 0.8 })
      pen(HH([[from[0] + 2, from[1] + 5], [(from[0] + tip[0]) / 2 + 5, (from[1] + tip[1]) / 2 + 2], [tip[0] + 2, tip[1] + 5]]), { ink: 'light', w: 2.2, p: 0.7 })
    }
    const spot = dense(HH([[-162, -108], [-190, -90], [-200, -56], [-184, -30], [-158, -36], [-146, -70]]), true, 6)
    tint(ink, spot, skin.spot, { w: 10, p: 1.05, angle: deg + 20, register: 0.3 })
    ink.wax(HH([[-178, -86], [-186, -66]]), { color: C.butter, w: 7, p: 0.9, hand: 0.3 })
    ink.wax(HH([[-172, -62], [-166, -54]]), { color: skin.frillDark, w: 8, p: 0.9, hand: 0.2 })
    pen(HH(arc(-172, -68, 31, 0.3, 2.4, 8, 38)), { ink: 'sepia', w: 2.2, p: 0.45 })
    ink.wax(path(HH([[-108, -150], [-150, -154], [-196, -132]]), 8), { color: C.ivory, w: 7, p: 0.7, hand: 0.8 })
    const rimPts = spline(FRILL.slice(1, 12), false, 5)
    const sc = 10
    for (let i = 0; i < sc; i++) {
      const t0 = (i + 0.06) / sc
      const t1 = (i + 0.94) / sc
      const a = rimPts[Math.round(t0 * (rimPts.length - 1))]
      const b = rimPts[Math.round(t1 * (rimPts.length - 1))]
      const mx = (a[0] + b[0]) / 2
      const my = (a[1] + b[1]) / 2
      const d = Math.hypot(mx - Fc[0], my - Fc[1])
      const ox = ((mx - Fc[0]) / d) * 15
      const oy = ((my - Fc[1]) / d) * 15
      const bump = HH(spline([a, [mx + ox, my + oy], b], false, 4))
      const base = HH([k86(b, 0.93), k86(a, 0.93)])
      coat(ink, [...bump, ...base], { color: C.ivory, w: 8, angle: deg + i * 20 })
      tint(ink, [...bump, ...base], C.marigold, { w: 6, p: 0.7, angle: deg + 50 + i * 20, register: 0.2, coverage: 0.8 })
      pen(bump, { p: 0.72, w: 2.8 })
    }
    const inn = HH(spline(inner.slice(1, 12), false, 6))
    for (let i = 0; i < inn.length - 8; i += 11) pen(inn.slice(i, i + 8), { p: 0.36, w: 2.4, ink: 'blue' })
    ink.wax(HH(spline(FRILL.slice(1, 6), false, 6)).map((p) => [p[0] + 5, p[1] + 12]), { color: C.ivory, w: 5, p: 0.85, hand: 0.5 })
    ink.hatch(dense(HH([[-74, -64], [-100, -84], [-110, -30], [-104, 28], [-94, 44], [-84, 10]]), true, 8), { angle: deg + 44, gap: 5, p: 0.36, w: 2.2, ink: 'blue', len: 14 })
    scales(9, () => {
      const a = 2.6 + R() * 1.6
      const d = 90 + R() * 50
      return H([Fc[0] + Math.cos(a) * d, Fc[1] + Math.sin(a) * d * 0.9])
    })
  })

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(HH(JAW), true, 7)
    coat(ink, jaw, { color: skin.base, w: 16, angle: deg + 8 })
    tint(ink, jaw, skin.warm, { w: 12, p: 0.6, angle: deg + 24 })
    tint(ink, dense(HH([[-64, 124], [-8, 138], [58, 132], [116, 114], [164, 94], [158, 84], [112, 102], [54, 120], [-8, 126], [-60, 112]]), true, 7), skin.shade, { w: 9, p: 0.7, angle: deg - 10 })
    const beak = dense(HH(BEAK2), true, 5)
    coat(ink, beak, { color: C.ivory, w: 9, angle: deg + 60 })
    tint(ink, beak, C.sand, { w: 7, p: 0.55, angle: deg - 30, coverage: 0.8 })
    pen(path(HH([[150, 76], [168, 92], [194, 76], [204, 60], [194, 50]]), 5), { p: 0.68 })
    pen(path(HH([[152, 74], [158, 58]]), 5), { p: 0.5, ink: 'sepia', w: 2.6 })
    pen(path(HH([[168, 92], [116, 114], [58, 132], [-8, 138], [-64, 124]]), 7), { p: 0.7, w: 3 })
    ink.hatch(dense(HH([[-60, 120], [-8, 134], [58, 128], [112, 110], [106, 100], [50, 116], [-10, 122]]), true, 7), { angle: deg + 58, gap: 7, p: 0.4, w: 2.4, ink: 'blue', len: 14 })
  })

  ink.bind(rig.rigid('cheek'), () => {
    const spike = HH(spline([[-94, 80], [-106, 108], [-102, 124], [-84, 114], [-66, 100]], false, 4))
    coat(ink, spike, { color: C.ivory, w: 8, angle: deg + 70 })
    tint(ink, spike, C.sand, { w: 6, p: 0.5, angle: deg + 20 })
    pen(spike, { p: 0.66, w: 3 })
  })

  const face = dense(HH(FACE), true, 7)
  coat(ink, face, { color: skin.base, w: 20, angle: deg + 16 })
  const top = dense(HH([[-96, -50], [-64, -98], [-28, -116], [44, -112], [90, -96], [130, -70], [160, -52], [188, -38], [172, -22], [136, -40], [102, -62], [66, -84], [0, -98], [-52, -84], [-86, -44]]), true, 7)
  tint(ink, top, skin.back, { w: 13, p: 0.98, angle: deg + 24, register: 0.3 })
  tint(ink, dense(HH([[66, -84], [102, -62], [136, -40], [170, -22], [162, -6], [122, -22], [86, -40], [72, -60]]), true, 7), skin.back, { w: 9, p: 0.45, angle: deg + 60, coverage: 0.7, register: 0.5 })
  for (const [x, y] of [[-70, -80], [-44, -102], [68, -96], [100, -80], [130, -60], [160, -44]]) ink.wax(path(HH([[x, y], [x + 4, y + 9], [x + 2, y + 18]]), 5), { color: skin.mark, w: 7, p: 0.7, hand: 0.5 })
  tint(ink, dense(HH([[104, -28], [162, -6], [168, 14], [152, 40], [118, 50], [102, 30]]), true, 7), C.ivory, { w: 12, p: 0.5, angle: deg + 30 })
  tint(ink, dense(HH([[-110, 0], [-108, 50], [-90, 94], [-46, 114], [4, 120], [64, 110], [106, 88], [134, 64], [114, 52], [72, 84], [20, 100], [-30, 100], [-70, 80], [-92, 40], [-96, 0]]), true, 7), skin.warm, { w: 13, p: 0.7, angle: deg - 40 })
  ink.wax(path(HH([[-100, 10], [-94, 52], [-76, 86]]), 7), { color: skin.shade, w: 8, p: 0.4, hand: 0.7 })
  ink.wax(path(HH([[-50, 112], [4, 119], [62, 109], [100, 90]]), 7), { color: skin.shade, w: 7, p: 0.6, hand: 0.7 })

  const up = spline(LID_UP, false, 6)
  const lo = spline(LID_LO, false, 6)
  const cr = spline(CREASE, false, 6)
  coat(ink, HH([...cr, ...up.slice().reverse()]), { color: skin.base, w: 9, angle: deg + 10 })
  tint(ink, HH([...cr, ...up.slice().reverse()]), skin.warm, { w: 8, p: 0.5, angle: deg - 30 })
  ink.wax(HH(spline([[-66, -58], [-20, -80], [30, -78]], false, 6)), { color: skin.light, w: 7, p: 0.9, hand: 0.5 })
  ink.wax(HH(cr.slice(3, -3)).map((p) => [p[0], p[1] - 3]), { color: skin.shade, w: 5, p: 0.7, hand: 0.6 })
  const loBag = spline([[-100, 24], [-58, 74], [0, 90], [60, 74], [98, 26]], false, 6)
  coat(ink, HH([...lo, ...loBag.slice().reverse()]), { color: skin.warm, w: 8, angle: deg - 10 })
  ink.wax(HH(loBag.slice(4, -4)).map((p) => [p[0], p[1] + 2]), { color: skin.shade, w: 5, p: 0.5, hand: 0.6 })
  const socket = HH([...up, ...lo.slice().reverse()])
  coat(ink, socket, { color: C.umber, w: 10, angle: deg + 20 })
  tint(ink, socket, C.bark, { w: 8, p: 0.7, angle: deg - 40 })
  ink.wax(ring(r + 7, 0.2, Math.PI - 0.2, 18), { color: C.bark, w: 7, p: 0.9, hand: 0.5 })
  ink.wax(ring(r + 7, Math.PI + 0.2, TAU - 0.2, 18), { color: C.bark, w: 7, p: 1.0, hand: 0.5 })
  ink.wax(HH(lo.slice(4, -4).map((p) => [p[0] * 0.95, p[1] * 0.95 - 1])), { color: C.clay, w: 3.4, p: 0.9, hand: 0.4 })
  ink.wax(HH(lo.slice(8, -8).map((p) => [p[0] * 0.97, p[1] * 0.97])), { color: C.peach, w: 2.6, p: 0.9, hand: 0.4 })
  ink.wax(HH([[-90, 10], [-80, 2], [-74, -10]]), { color: C.clay, w: 4, p: 0.8, hand: 0.3 })
  ink.wax(HH([[77, 13], [86, 15]]), { color: C.rose, w: 7, p: 1.1, hand: 0 })
  ink.wax(HH([[74, 6], [82, 9]]), { color: C.peach, w: 3, p: 1, hand: 0 })
  for (let i = 0; i < 13; i++) {
    const a = Math.PI - 0.52 + i * 0.085
    const r1 = 78 + 14 * Math.max(0, Math.cos((a - Math.PI) * 2.6))
    ink.pen(HH([[Math.cos(a) * (r + 5), Math.sin(a) * (r + 5)], [Math.cos(a + 0.02) * r1, Math.sin(a + 0.02) * r1]]), { ink: 'night', w: 2, p: 0.5, hand: 0.3 })
  }
  for (let i = 0; i < 9; i++) {
    const a = -0.36 + i * 0.09
    const r1 = 76 + 12 * Math.max(0, Math.cos(a * 2.8))
    ink.pen(HH([[Math.cos(a) * (r + 5), Math.sin(a) * (r + 5)], [Math.cos(a - 0.02) * r1, Math.sin(a - 0.02) * r1]]), { ink: 'night', w: 2, p: 0.45, hand: 0.3 })
  }
  coat(ink, ellipse(...at, r - 8, r - 8, 24), { color: C.marigold, w: 16, angle: 20 })

  const beak = dense(HH(BEAK), true, 5)
  coat(ink, beak, { color: C.ivory, w: 11, angle: deg + 62 })
  tint(ink, dense(HH([[178, 48], [208, 44], [226, 54], [234, 34], [224, 22], [196, 28], [172, 24]]), true, 5), C.sand, { w: 8, p: 0.7, angle: deg + 10 })
  ink.wax(path(HH([[196, -30], [214, -12], [227, 12]]), 5), { color: C.butter, w: 5, p: 0.85, hand: 0.5 })
  for (let i = 0; i < 4; i++) pen(path(HH([[192 + i * 8, -22 + i * 9], [193 + i * 8, 6 + i * 6], [188 + i * 8, 32 + i * 4]]), 5), { ink: 'sepia', w: 2.2, p: 0.32 })
  pen(path(HH([[190, -38], [178, -12], [170, 10], [178, 48]]), 5), { p: 0.52, w: 2.8 })

  const nub = HH(spline(NUB, false, 4))
  coat(ink, nub, { color: C.ivory, w: 8, angle: deg + 70 })
  tint(ink, nub, C.sand, { w: 6, p: 0.5, angle: deg + 10, coverage: 0.7 })
  ink.wax(path(HH([[156, -58], [164, -74], [174, -80]]), 4), { color: C.butter, w: 5, p: 0.9, hand: 0.4 })
  pen(nub, { p: 0.7 })
  pen(path(HH([[154, -50], [172, -54], [192, -38]]), 5), { p: 0.45, w: 2.6 })

  const horn = HH(spline(HORN, false, 4))
  coat(ink, horn, { color: C.ivory, w: 11, angle: deg + 74 })
  tint(ink, HH(spline([[10, -148], [17, -149], [29, -134], [40, -108], [14, -108]], false, 4)), C.sand, { w: 8, p: 0.8, angle: deg + 60 })
  ink.wax(path(HH([[-13, -112], [-5, -131], [8, -146]]), 4), { color: C.butter, w: 6, p: 0.95, hand: 0.4 })
  pen(horn, { p: 0.74, w: 3 })
  for (let i = 0; i < 3; i++) pen(path(HH([[-12 + i * 3, -117 - i * 9], [10, -121 - i * 9], [33 - i * 4, -115 - i * 9]]), 4), { w: 2.4, p: 0.4, ink: i ? 'sepia' : 'blue' })
  ink.hatch(HH([[15, -146], [22, -144], [37, -110], [18, -110]]), { angle: deg + 64, gap: 5.5, p: 0.42, w: 2.3, ink: 'blue', len: 18 })
  ink.wax(path(HH([[-24, -108], [10, -104], [44, -105]]), 5), { color: skin.mark, w: 7, p: 0.75, hand: 0.5 })

  const nostril = ellipse(...H([174, -16]), 8, 5, 12, tilt + 0.5)
  coat(ink, nostril, { color: C.bark, w: 5, angle: deg + 30 })
  pen(nostril, { closed: true, p: 0.7, w: 2.8 })
  pen(path(HH([[160, -20], [167, -30], [180, -29]]), 4), { p: 0.4, w: 2.4 })

  pen(path(HH([[-96, -50], [-64, -98], [-22, -114]]), 5), { p: 0.7, w: 3 })
  pen(path(HH([[42, -111], [90, -96], [130, -70], [152, -57]]), 6), { p: 0.72, w: 3 })
  pen(path(HH([[192, -36], [214, -16], [230, 10], [234, 34], [226, 54], [208, 44]]), 5), { p: 0.74, w: 3 })
  ink.wax(path(HH([[204, 49], [172, 53], [136, 67], [108, 92]]), 6), { color: skin.deep, w: 5, p: 0.7, hand: 0.5 })
  pen(path(HH([[226, 54], [208, 44], [172, 48], [136, 62], [106, 88], [94, 95], [84, 89]]), 5), { ink: 'deep', p: 0.74, w: 2.8 })
  pen(path(HH([[-90, 94], [-108, 50], [-110, 0], [-96, -50]]), 7), { p: 0.5, w: 2.8 })

  pen(HH(up), { ink: 'deep', p: 0.76, w: 2.9 })
  pen(HH(lo), { p: 0.6, w: 2.8 })
  pen(HH(cr.slice(2, -2)), { p: 0.5, w: 2.6 })
  pen(HH(loBag.slice(5, -5)), { p: 0.34, w: 2.4 })
  for (let i = 0; i < 15; i++) {
    const u = 0.14 + (i / 14) * 0.72 + (R() - 0.5) * 0.02
    const a = up[Math.round(u * (up.length - 1))]
    const b = cr[Math.round(u * (cr.length - 1))]
    const k0 = 0.2 + R() * 0.15
    const k1 = 0.62 + R() * 0.25
    pen(HH([[lerp(a[0], b[0], k0), lerp(a[1], b[1], k0)], [lerp(a[0], b[0], (k0 + k1) / 2) + 1, lerp(a[1], b[1], (k0 + k1) / 2)], [lerp(a[0], b[0], k1), lerp(a[1], b[1], k1)]]), { w: 2, p: 0.32, hand: 0.4 })
  }
  for (let i = 0; i < 11; i++) {
    const u = 0.2 + (i / 10) * 0.6 + (R() - 0.5) * 0.02
    const a = lo[Math.round(u * (lo.length - 1))]
    const b = loBag[Math.round(u * (loBag.length - 1))]
    pen(HH([[lerp(a[0], b[0], 0.3), lerp(a[1], b[1], 0.3)], [lerp(a[0], b[0], 0.8), lerp(a[1], b[1], 0.8)]]), { w: 2, p: 0.26, hand: 0.4 })
  }
  for (const [rr, a0, a1, n, top] of [
    [101, 0.42, 2.6, 22, false],
    [109, 0.55, 2.4, 20, false],
    [117, 0.8, 2.15, 14, false],
    [99, Math.PI + 0.42, TAU - 0.5, 17, true],
    [107, Math.PI + 0.75, TAU - 0.95, 9, true]
  ]) {
    for (let i = 0; i < n; i++) {
      if (R() < 0.2) continue
      const a = lerp(a0, a1, (i + 0.5 * (rr % 2)) / n) + (R() - 0.5) * 0.02
      const q = [Math.cos(a) * rr, Math.sin(a) * rr * (top ? 0.98 : 1)]
      if (!top && (q[1] > 112 - Math.abs(q[0]) * 0.1 || q[0] < -102 || q[0] > 124)) continue
      if (top && q[1] < -108) continue
      const w0 = a + Math.PI / 2
      pen(HH(arc(q[0], q[1], 3.4, w0 - 2.9, w0 - 0.2, 5, 2.6)), { ink: R() < 0.35 ? 'sepia' : 'light', w: 2, p: 0.62, hand: 0.2 })
    }
  }
  for (const [a, l] of [[2.98, 14], [3.14, 18], [3.3, 12]]) pen(HH([[Math.cos(a) * 102, Math.sin(a) * 102 + 8], [Math.cos(a + 0.04) * (102 + l), Math.sin(a + 0.04) * (102 + l) + 8]]), { p: 0.4, w: 2.4 })
  for (let i = 0; i < 7; i++) {
    const p0 = up[Math.round(lerp(1, up.length * 0.34, i / 6))]
    const d = Math.hypot(p0[0], p0[1])
    const l = 7 + ((i * 5) % 7)
    const nx = p0[0] / d
    const ny = p0[1] / d
    pen(HH([p0, [p0[0] + nx * l * 0.5 - 2.5, p0[1] + ny * l * 0.5 + 0.5], [p0[0] + nx * l - 7, p0[1] + ny * l + 3]]), { ink: 'deep', w: 2.1, p: 0.6, hand: 0.3 })
  }
  scales(18, () => {
    const p = [108 + R() * 56, -44 + R() * 84]
    if (p[1] < -90 + (p[0] - 100) * 0.7 || p[1] > 46 - (p[0] - 100) * 0.1) return null
    return H(p)
  })
  ink.hatch(HH([...cr.slice(4, -4), ...cr.slice(4, -4).reverse().map((p) => [p[0] * 1.1, p[1] * 1.1])]), { angle: deg + 58, gap: 6, p: 0.34, w: 2.3, ink: 'blue', len: 10 })
  for (const [x, y] of [[-28, 97], [-2, 103], [24, 98]]) ink.dot(...H([x, y]), 2.8, { ink: 'blue', p: 0.9, boil: 0.1 })

  const phase = 3.1
  function pose(t, q = {}) {
    const br = Math.sin(t * 1.5)
    const flick = q.flick ?? 0
    rig.set('chest', { sx: 1 + 0.006 * br, sy: 1 + 0.012 * br })
    const cyc = (t + 2) % 8.4
    const chewing = smooth(0, 0.4, cyc) * (1 - smooth(3.0, 3.6, cyc))
    const ch = chewing * (0.5 - 0.5 * Math.cos(t * 6.4))
    rig.set('jaw', { rot: 0.012 + ch * 0.05 + (q.gape ?? 0), tx: chewing * Math.sin(t * 3.2) * 1.5 })
    const fl = Math.max(blinkAt(t, 5.3, phase), flick)
    rig.set('frill', { rot: 0.01 * Math.sin(t * 0.8 + 1) + fl * 0.04 })
    rig.set('cheek', { rot: 0.03 * Math.sin(t * 1.1) - fl * 0.12 })
  }

  return { ink, rig, layer, pose, H, B, tilt, at, r }
}

export function calfEye(S, o = {}) {
  const at = o.at ?? [0, 0]
  const r = o.r ?? 64
  const tilt = o.tilt ?? -0.26
  const { H, HH, deg } = frame(at, tilt)
  const R = rng('calf-eye')
  const { ink, rig } = S.puppet('iris', { rho: 1, veil: true, undraw: o.undraw ?? [0.16, 0.6] })
  ink.boilWax = 0.18
  rig.bone('pupil', { at })
  const pr = r * 0.45
  ink.wax(spiral(at[0], at[1], r - 5, 3.4, { inward: true, core: 0.3, start: R() * 6 }), { color: C.marigold, w: 24, p: 1.12, hand: 1.2 })
  ink.wax(spiral(at[0], at[1], r - 12, 2.2, { inward: true, core: 0.5, start: R() * 6, dir: -1 }), { color: C.butter, w: 12, p: 0.7, hand: 1.2 })
  const n = 50
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (R() - 0.5) * 0.09
    const r0 = pr * (0.9 + 0.25 * R())
    const r1 = r - 1 + R() * 4
    const bend = (R() - 0.5) * 0.12
    const pts = [0, 0.5, 1].map((u) => {
      const rr = lerp(r0, r1, u)
      const aa = a + bend * Math.sin(u * Math.PI)
      return [at[0] + Math.cos(aa) * rr, at[1] + Math.sin(aa) * rr]
    })
    const k = i % 5
    const color = k === 0 ? C.butter : k === 2 ? C.marigold : k === 4 ? C.umber : C.tangerine
    const w = k === 4 ? 3.2 : k === 0 ? 5 : 7.5 + R() * 3
    ink.wax(pts, { color, w, p: k === 4 ? 0.6 : k === 0 ? 0.8 : 1.02, hand: 0.5 })
  }
  ink.wax(arc(at[0], at[1], pr + 7, 0.4, 0.4 + TAU * 0.97, 22), { color: C.tangerine, w: 9, p: 0.95, hand: 0.8 })
  ink.wax(arc(at[0], at[1], r - 5, 3.5, 3.5 + Math.PI * 0.9, 16), { color: C.umber, w: 7, p: 0.5, hand: 0.8 })
  ink.bind(rig.rigid('pupil'), () => {
    ink.wax(spiral(at[0], at[1], pr, 3.6, { inward: true, core: 0.04, start: 1.2 }), { color: C.black, w: 11, p: 1.18, hand: 0.9 })
    ink.wax(arc(at[0], at[1], pr - 2, 0.2, 0.2 + TAU * 0.96, 20), { color: C.black, w: 7, p: 1.15, hand: 0.6 })
    ink.pen(arc(at[0], at[1], pr + 1.5, 4, 4 + TAU * 0.96, 22), { ink: 'night', w: 2.8, p: 0.8 })
    const g = [at[0] - pr * 0.4, at[1] - pr * 0.46]
    ink.wax([[g[0] - 6, g[1] + 3], [g[0] + 1, g[1] - 2], [g[0] + 7, g[1] - 3]], { color: '#FFFDF5', w: 10, p: 1.2, hand: 0.3 })
    ink.wax([[g[0] - 4, g[1] + 9], [g[0] + 2, g[1] + 7]], { color: '#FFFDF5', w: 6, p: 1.2, hand: 0.2 })
    ink.dot(at[0] + pr * 0.36, at[1] + pr * 0.5, 2.6, { ink: 'white', p: 0.9 })
    const q = [at[0] + pr * 0.42, at[1] - pr * 0.44]
    ink.order = 1
    ink.pen([[q[0] + 3, q[1] - 2], [q[0] + 8, q[1] - 5]], { ink: 'white', w: 2.2, p: 0.7, hand: 0 })
    ink.order = 0
    ink.wax([[q[0] - 1.2, q[1] + 0.8], [q[0] + 1.2, q[1] - 0.8]], { color: C.scarlet, w: 6.4, p: 1.2, hand: 0 })
    ink.order = null
  })

  const up = spline(LID_UP, false, 8)
  const lo = spline(LID_LO, false, 8)
  const cr = spline(CREASE, false, 8)
  const at01 = (pts, u) => pts[Math.round(clamp(u) * (pts.length - 1))]
  let shut = 0
  const lidSkin = o.skin ?? C.sand
  const ringA = arc(at[0], at[1], r + 3, 1.0, 1.0 + TAU * 0.99, 40)
  const ringB = arc(at[0], at[1], r + 1.5, 2.6, 2.6 + TAU * 0.985, 44)
  S.live('rim', { rho: 1 }, (k) => {
    k.wax(ringA, { color: C.bark, w: 6, p: 1.0, hand: 0.7, seed: 1, boil: 0.16 })
    k.pen(ringB, { ink: 'night', w: 2.8, p: 0.7, seed: 2, boil: 0.3 })
    const v = shut
    if (v < 0.04) return
    const m = 16
    const edge = []
    const roof = []
    for (let i = 0; i <= m; i++) {
      const u = i / m
      const a = at01(up, u)
      const b = at01(lo, u)
      edge.push([lerp(a[0], b[0], v), lerp(a[1], b[1], v)])
      const cc = at01(cr, u)
      roof.push([lerp(a[0], cc[0], 0.5), lerp(a[1], cc[1], 0.5)])
    }
    const poly = HH([...roof, ...edge.slice().reverse()])
    k.scribble(poly, { color: lidSkin, w: 14, p: 1.2, gap: 6.5, angle: deg + 4, register: 0, inset: 0.3, rows: 40, seed: 3, boil: 0 })
    k.scribble(poly, { color: C.peach, w: 10, p: 0.6, gap: 9, angle: deg - 14, register: 0, rows: 40, seed: 5, boil: 0 })
    k.wax(HH(edge.slice(1, -1).map((p) => [p[0], p[1] - 5])), { color: C.clay, w: 5, p: 0.8, hand: 0.3, seed: 11, boil: 0 })
    k.pen(HH(edge), { ink: 'deep', w: 3.2, p: 0.8, hand: 0.4, seed: 12, boil: 0 })
    k.pen(HH(edge.slice(3, -3).map((p) => [p[0] * 0.92, p[1] - 14 - 6 * v])), { ink: 'blue', w: 2.4, p: 0.4, hand: 0.4, seed: 13, boil: 0 })
  })

  return {
    look(tx, ty) {
      rig.set('pupil', { tx, ty })
    },
    blink(v) {
      shut = clamp(v)
    },
    H
  }
}
