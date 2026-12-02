import { C } from './palette.js'
import { rng, clamp, lerp } from '../engine/rng.js'
import { dense, spline, ellipse, arc, bbox, inside } from '../engine/geom.js'
import { tube, coat, tint, eye, blinkAt, shrink } from './beast.js'

export const FUR = { base: C.clay, back: C.umber, dark: C.bark, pale: C.sand, light: C.peach, snow: C.ivory, snowShade: C.mist, rim: C.lagoon, crest: C.rose }

export function shag(ink, T, t0, t1, o = {}) {
  const side = o.side ?? -1
  const R = rng(ink.seed, 'shag', Math.round(t0 * 1000), Math.round(t1 * 1000), side, Math.round((o.len ?? 12) * 10))
  const n = o.n ?? Math.max(3, Math.round((t1 - t0) * T.mid.length * (o.density ?? 0.9)))
  const lay = o.lay ?? 0.6
  for (let i = 0; i < n; i++) {
    const t = lerp(t0, t1, (i + R() * 0.8) / n)
    const a = T.pointAt(t, side * (o.inset ?? 0.84))
    const out = a[2] + (side * Math.PI) / 2
    const back = a[2] + Math.PI
    const dx = Math.cos(out) * (1 - lay) + Math.cos(back) * lay
    const dy = Math.sin(out) * (1 - lay) + Math.sin(back) * lay
    const len = (o.len ?? 12) * (0.6 + 0.8 * R())
    const tip = [a[0] + dx * len, a[1] + dy * len + (o.droop ?? 0) * len]
    const mid = [a[0] + dx * len * 0.5 + Math.cos(out) * len * 0.14, a[1] + dy * len * 0.5 + Math.sin(out) * len * 0.14 + (o.droop ?? 0) * len * 0.3]
    if (o.pen && R() < o.pen) ink.pen([[a[0], a[1]], mid, tip], { ink: o.ink ?? 'sepia', w: 2.1, p: 0.6, hand: 0.4 })
    else ink.wax([[a[0], a[1]], mid, tip], { color: R.pick(o.colors ?? [FUR.back, FUR.dark, FUR.base]), w: (o.w ?? 4.2) * (0.75 + 0.5 * R()), p: o.p ?? 0.98, hand: 0.4, boil: 0.2 })
  }
}

function frame(o) {
  const c = Math.cos(o.rot ?? 0)
  const n = Math.sin(o.rot ?? 0)
  const s = o.s ?? 1
  const d = o.dir ?? 1
  const f = (p) => {
    const x = (p[0] * c - p[1] * n) * s
    const y = (p[0] * n + p[1] * c) * s
    return [o.x + x * d, o.y + y]
  }
  f.s = s
  f.d = d
  return f
}

function chain(F, pts) {
  return pts.map(F)
}

function brokenPen(ink, pts, o = {}) {
  const R = rng(ink.seed, 'broken', Math.round(pts[0][0] * 10), Math.round(pts[0][1] * 10), pts.length)
  let i = 0
  while (i < pts.length - 2) {
    const run = Math.round((o.run ?? 30) * (0.7 + 0.7 * R()))
    const seg = pts.slice(i, Math.min(pts.length, i + run + 1))
    if (seg.length > 2) ink.pen(seg, { ink: o.ink ?? 'night', w: o.w ?? 2.4, p: (o.p ?? 0.5) + (R() - 0.5) * 0.14, hand: o.hand ?? 0.9 })
    i += run + Math.round((o.gap ?? 2) * R())
  }
}

function plumage(ink, F, poly, o) {
  const R = rng(ink.seed, 'plumage', o.key ?? 0)
  const bb = bbox(poly)
  const gap = o.gap ?? 9
  const rows = []
  for (let y = bb[3] - gap * 0.3; y > bb[1] - gap * 0.2; y -= gap * 0.62) rows.push(y)
  const s = F.s
  let r = 0
  for (const y of rows) {
    const off = (r % 2) * gap * 0.5 + R() * gap * 0.4
    for (let x = bb[0] + off; x < bb[2]; x += gap * (0.8 + 0.4 * R())) {
      const px = x + (R() - 0.5) * gap * 0.5
      const py = y + (R() - 0.5) * gap * 0.3
      if (!inside(poly, px, py)) continue
      const a = o.flow(px, py) + (R() - 0.5) * 0.24
      const L = o.len(px, py) * (0.7 + 0.6 * R())
      const tone = clamp(o.tone(px, py) + (R() - 0.5) * (o.jitter ?? 0.32))
      const set = o.sets[Math.min(o.sets.length - 1, Math.floor(tone * o.sets.length))]
      const bend = (R() - 0.5) * 0.5 + (o.curl ?? 0.14)
      const base = [px, py]
      const p1 = [px + Math.cos(a + bend * 0.4) * L * 0.36, py + Math.sin(a + bend * 0.4) * L * 0.36]
      const p2 = [p1[0] + Math.cos(a + bend) * L * 0.36, p1[1] + Math.sin(a + bend) * L * 0.36]
      const tip = [p2[0] + Math.cos(a + bend * 1.6) * L * 0.3, p2[1] + Math.sin(a + bend * 1.6) * L * 0.3]
      const mid = p1
      const wv = (o.w ?? 4.6) * (0.75 + 0.5 * R())
      const col = R.pick(set)
      ink.wax([F(base), F(p1), F(p2)], { color: col, w: wv * s, p: o.p ?? 1, hand: 0.45, boil: 0.18 })
      ink.wax([F(p1), F(p2), F(tip)], { color: col, w: wv * 0.6 * s, p: (o.p ?? 1) * 0.95, hand: 0.45, boil: 0.18 })
      if (tone > (o.tipFrom ?? 0.55) && R() < (o.tips ?? 0.14)) ink.wax([F(p2), F(tip)], { color: o.tipColor ?? C.ivory, w: wv * 0.55 * s, p: 1.05, hand: 0.3, boil: 0.18 })
      if (R() < (o.pen ?? 0.05)) ink.pen([F(base), F(mid), F(p2), F(tip)], { ink: o.penInk ?? 'sepia', w: 1.8, p: 0.5, hand: 0.4 })
    }
    r++
  }
}

function tubeFeathers(ink, F, T, t0, t1, o) {
  const R = rng(ink.seed, 'tubef', Math.round(t0 * 1000), Math.round(t1 * 1000), o.key ?? 0)
  const s = F.s
  const rows = o.rows ?? [0.9, 0.55, 0.2, -0.15, -0.5, -0.82]
  for (const v of rows) {
    const n = Math.max(2, Math.round((t1 - t0) * T.mid.length * (o.density ?? 0.5)))
    for (let i = 0; i < n; i++) {
      const t = lerp(t0, t1, (i + R()) / n)
      const q = T.pointAt(t, clamp(v + (R() - 0.5) * 0.2, -0.98, 0.98))
      const back = q[2] + Math.PI
      const down = Math.PI / 2
      const lay = o.lay ?? 0.55
      const ax = Math.cos(back) * lay + Math.cos(down) * (1 - lay)
      const ay = Math.sin(back) * lay + Math.sin(down) * (1 - lay)
      const a = Math.atan2(ay, ax) + (R() - 0.5) * 0.3
      const L = (o.len ?? 18) * (0.7 + 0.6 * R()) * (v > 0 ? 1 + 0.4 * v : 1)
      const tone = clamp((o.tone ? o.tone(v, t) : 0.5 - v * 0.5) + (R() - 0.5) * 0.3)
      const set = o.sets[Math.min(o.sets.length - 1, Math.floor(tone * o.sets.length))]
      const base = [q[0], q[1]]
      const tip = [q[0] + Math.cos(a) * L, q[1] + Math.sin(a) * L]
      const mid = [q[0] + Math.cos(a + 0.15) * L * 0.52, q[1] + Math.sin(a + 0.15) * L * 0.52]
      const wv = (o.w ?? 4.4) * (0.75 + 0.5 * R())
      ink.wax([F(base), F(mid), F(tip)], { color: R.pick(set), w: wv * s, p: 1, hand: 0.45, boil: 0.18 })
      if (tone > 0.45 && R() < (o.tips ?? 0.2)) ink.wax([F([lerp(base[0], tip[0], 0.6), lerp(base[1], tip[1], 0.6)]), F(tip)], { color: C.ivory, w: wv * 0.7 * s, p: 1.05, hand: 0.3 })
    }
  }
}

const SKULL = [[0, -6], [6, -16], [16, -21], [26, -22], [36, -24], [46, -24.5], [56, -22.5], [66, -18], [74, -12], [79, -5], [79.5, 1], [70, 2.5], [56, 3.5], [40, 4.5], [24, 5.5], [12, 6], [2, 4]]
const JAW = [[6, 4], [24, 5.5], [42, 4.5], [58, 3.5], [72, 3], [76, 5], [70, 9.5], [54, 13], [36, 15.5], [20, 16], [8, 13], [2, 8]]
const CREST = [[30, -22.5], [34, -27], [39, -25.6], [44, -28.6], [49, -26.6], [54, -28.2], [59, -25], [64, -21.8], [67, -18.6], [58, -21.6], [46, -23.8], [36, -23.4]]
const TOP = [[0, -6], [6, -16], [16, -21], [26, -22], [30, -22.5], [34, -27], [39, -25.6], [44, -28.6], [49, -26.6], [54, -28.2], [59, -25], [64, -21.8], [67, -18.6], [74, -12], [79, -5], [79.5, 1]]

function head(ink, H, o) {
  const pal = o.pal
  const lw = o.lw ?? 2.4
  const s = H.s
  const PP = (pts) => pts.map(H)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'night', w: lw, p: 0.62, ...q })
  const drawJaw = () => {
    const jaw = dense(PP(JAW), true, 3)
    coat(ink, jaw, { color: pal.pale, w: 6 * s, angle: 4 })
    tint(ink, dense(PP([[8, 10], [30, 13], [54, 11], [68, 8], [70, 9.5], [54, 13], [36, 15.5], [20, 16], [8, 13]]), true, 3), pal.back, { w: 4 * s, p: 0.55, angle: 8 })
    tint(ink, dense(PP([[10, 5], [30, 6], [56, 4.5], [72, 4], [60, 8], [36, 10], [14, 9]]), true, 3), C.ivory, { w: 3.5 * s, p: 0.7, angle: 4, coverage: 0.9 })
    pen(spline(PP([[76, 5], [70, 9.5], [54, 13], [36, 15.5], [20, 16], [8, 13]]), false, 3), { p: 0.55, ink: o.asleep ? 'sepia' : 'night' })
  }
  const drawSkull = () => {
    const skull = dense(PP(SKULL), true, 3)
    coat(ink, skull, { color: pal.pale, w: 8 * s, angle: 10 })
    tint(ink, dense(PP([[0, -6], [6, -16], [16, -21], [30, -22], [46, -24], [62, -20], [70, -14], [52, -13], [34, -10], [20, -2], [6, 2]]), true, 3), pal.base, { w: 6 * s, p: 0.8, angle: -12 })
    tint(ink, dense(PP([[2, -8], [8, -16], [18, -20.5], [28, -21], [24, -15], [12, -9], [4, -2]]), true, 3), pal.back, { w: 5 * s, p: 0.85, angle: 40 })
    tint(ink, dense(PP([[40, -3], [60, -6], [74, -8], [78, -2], [70, 1.5], [50, 3], [36, 3.5]]), true, 3), pal.light, { w: 4.5 * s, p: 0.7, angle: 6 })
    const crest = dense(PP(CREST), true, 2)
    coat(ink, crest, { color: pal.light, w: 3 * s, angle: 70 })
    tint(ink, crest, pal.crest, { w: 2.8 * s, p: 0.8, angle: -40, coverage: 0.9 })
    tint(ink, ellipse(...H([22, -9]), 9 * s, 6.5 * s, 12), pal.dark, { w: 4 * s, p: o.asleep ? 0.6 : 0.4, angle: 30 })
    ink.wax(PP([[12, -17.5], [22, -19.5], [31, -18]]), { color: pal.dark, w: 3.4 * s, p: 1.05, hand: 0.3 })
    pen(spline(PP(TOP), false, 2.5), { p: 0.6 })
    if (o.rim) ink.wax(PP([[4, -15], [12, -20], [22, -22]]), { color: o.rim, w: 2.4 * s, p: 0.9, hand: 0.3 })
    if (o.rim) ink.wax(PP([[38, -27.5], [46, -29.5], [54, -30.2]]), { color: o.rim, w: 2.2 * s, p: 0.85, hand: 0.3 })
    for (const x of [36, 41, 46, 51, 56, 61]) pen(PP([[x, -24.5 + Math.abs(x - 47) * 0.12], [x + 1.2, -21.6 + Math.abs(x - 47) * 0.1]]), { ink: 'sepia', p: 0.55, w: 1.7, hand: 0 })
    ink.dot(...H([73.5, -8.5]), 1.1 * s + 0.7, { ink: 'night' })
    pen(PP([[70, -6.5], [73.5, -5.6], [76, -7.5]]), { p: 0.45, w: 1.9, hand: 0.2 })
    if (o.asleep) {
      pen(spline(PP([[79.5, 1.5], [66, 3], [50, 4], [32, 5.2], [18, 5.4], [10, 3.6]]), false, 3), { p: 0.55 })
      pen(spline(PP([[15.5, -10.5], [19, -7.4], [24, -6.8], [29, -9.6]]), false, 2), { p: 0.9, w: lw * 1.1, hand: 0.25 })
      pen(PP([[16, -12.5], [23, -14.2], [30, -12.2]]), { ink: 'sepia', p: 0.5, w: 1.8, hand: 0.3 })
      if (o.freckles) for (const f of [[20, -3.5], [24.5, -2.8], [29, -3.6]]) ink.dot(...H(f), 0.9, { ink: 'night', p: 0.75 })
    } else {
      pen(spline(PP([[79.5, 1.5], [66, 3], [50, 4], [32, 5.2], [18, 5.4], [10, 2.4], [8, -0.5]]), false, 3), { p: 0.55 })
      for (let i = 0; i < 6; i++) ink.pen(PP([[34 + i * 7, 4.3 - i * 0.2], [34.6 + i * 7, 6.7 - i * 0.2]]), { color: [243, 234, 211], body: 0.95, w: 1.8, p: 0.85, hand: 0 })
    }
    const ruff = [pal.back, pal.dark, pal.base, pal.back, pal.pale]
    const RR = rng(ink.seed, 'ruff', Math.round(H([0, 0])[0]), Math.round(H([0, 0])[1]))
    for (let i = 0; i < 9; i++) {
      const y0 = -12 + i * 3.2
      const x0 = 3 + (i % 3) * 2.5
      const len = 12 + 8 * RR()
      ink.wax(PP([[x0, y0], [x0 - len * 0.5, y0 + len * 0.22], [x0 - len, y0 + len * 0.5]]), { color: ruff[i % ruff.length], w: 3.4 * s, p: 1, hand: 0.4 })
    }
  }
  return { drawJaw, drawSkull }
}

const BODY = [[-118, 0], [-124, -18], [-114, -42], [-92, -66], [-62, -86], [-28, -96], [8, -95], [40, -88], [64, -76], [84, -58], [94, -36], [94, -14], [86, 0]]
const NECK = [[58, -72, 32, 32], [88, -60, 29, 29], [104, -38, 26, 26], [96, -18, 22, 22], [76, -20, 20, 20]]
const TAIL = [[-108, -40, 26, 26], [-130, -18, 23, 23], [-114, -1, 19, 19], [-74, 3, 16, 16], [-28, 4, 13, 13], [16, 3, 10, 10], [50, 0, 7, 7], [74, -6, 4, 4], [88, -14, 2, 2], [92, -22, 0.8, 0.8]]

const SETS = (pal) => [
  [pal.dark, pal.back],
  [pal.back, pal.back, pal.base],
  [pal.base, pal.back, pal.base],
  [pal.base, pal.pale, pal.base],
  [pal.pale, pal.light, C.ivory]
]

function fringe(ink, F, top, topY, pal, sn, key) {
  const R = rng(ink.seed, 'fringe', key)
  const x0 = top[0][0] + 6
  const x1 = top[top.length - 1][0] - 4
  for (let x = x0; x < x1; x += 5 + 5 * R()) {
    const y = topY(x) + 5 + 3 * R()
    const L = 12 + 12 * R()
    const a = Math.PI + 0.35 + 0.35 * R()
    const tip = [x + Math.cos(a) * L, y + Math.sin(a) * L * 0.8]
    const m = [x + Math.cos(a) * L * 0.5, y + Math.sin(a) * L * 0.5 - 1.5]
    ink.wax([F([x, y]), F(m), F(tip)], { color: R() < 0.5 ? pal.back : R() < 0.5 ? pal.dark : pal.base, w: 3.4 * F.s, p: 1.02, hand: 0.4, boil: 0.2 })
  }
}

function halo(ink, poly, d, color, w) {
  ink.scribble(shrink(poly, -d), { color, w, p: 0.9, angle: 20, register: 0, rows: 12, boil: 0.12 })
}

export function sleeper(pup, tag, o = {}) {
  const { ink, rig } = pup
  const s = o.s ?? 1
  const dir = o.flip ? -1 : 1
  const pal = { ...FUR, ...(o.colors ?? {}) }
  const F = frame({ x: o.x, y: o.y, s, dir })
  const lw = clamp(2.5 * Math.sqrt(s), 2, 2.7)
  rig.bone(tag, { at: F([0, 0]) })
  rig.bone(`${tag}b`, { parent: tag, at: F([0, 0]) })
  rig.bone(`${tag}h`, { parent: `${tag}b`, at: F([70, -60]) })
  const sets = SETS(pal)
  const body = dense(BODY, true, 5)
  const top = BODY.slice(1, 11)
  const topY = (x) => {
    for (let i = 1; i < top.length; i++) if (top[i][0] >= x) return lerp(top[i - 1][1], top[i][1], (x - top[i - 1][0]) / (top[i][0] - top[i - 1][0] || 1))
    return top[top.length - 1][1]
  }
  const hx = o.head?.[0] ?? 76
  const hy = o.head?.[1] ?? -22
  const hs = o.hs ?? 1.22
  const Hb = frame({ x: hx, y: hy, s: hs, dir: -1, rot: o.headRot ?? 0.04 })
  const H = (p) => F(Hb(p))
  H.s = s * hs
  const headPoly = dense([...SKULL.slice(0, 11), ...JAW.slice(5, 12)], true, 4).map(Hb)
  const NT = tube(o.neck ?? NECK, { step: 4, capStart: false, capEnd: false })
  const TT = tube(o.tail ?? TAIL, { step: 4, capStart: false })

  if (o.shadow !== false) halo(ink, chain(F, body), 5, C.black, 10 * s)
  ink.bind(rig.rigid(`${tag}b`), () => {
    coat(ink, chain(F, body), { color: pal.base, w: 16 * s, angle: 14 })
    tint(ink, chain(F, dense([[-114, -42], [-92, -66], [-62, -86], [-28, -96], [8, -95], [40, -88], [64, -76], [56, -56], [20, -64], [-20, -66], [-60, -58], [-98, -34]], true, 6)), pal.back, { w: 12 * s, p: 0.8, angle: 8 })
    tint(ink, chain(F, dense([[-118, 0], [-116, -20], [-80, -26], [-20, -30], [40, -30], [90, -26], [86, 0]], true, 6)), pal.dark, { w: 10 * s, p: 0.8, angle: 2 })
    plumage(ink, F, body, {
      key: tag.charCodeAt(0) * 7 + 1,
      gap: o.gap ?? 10.5,
      flow: (x, y) => lerp(Math.PI - 0.32, Math.PI / 2 + 0.28, clamp((y - topY(x)) / 70)),
      len: (x, y) => 26 + 24 * clamp((y - topY(x)) / 80),
      tone: (x, y) => clamp(0.8 - clamp((y - topY(x)) / 90) * 0.8),
      sets,
      tips: 0.16,
      pen: 0.03
    })
    const thigh = arc(-50, -36, 40, Math.PI * 1.15, Math.PI * 1.75, 10, 34)
    ink.wax(chain(F, thigh.map((p) => [p[0], p[1] + 5])), { color: pal.dark, w: 6 * s, p: 0.55, hand: 0.9 })
    ink.wax(chain(F, spline(top.slice(2, 8).map((p) => [p[0], p[1] + 3]), false, 6)), { color: o.rim ?? pal.rim, w: 3.2 * s, p: 0.85, hand: 0.7 })
    const R2 = rng(ink.seed, 'snowback', tag)
    const sn = o.snow ?? [-80, 40]
    const band = spline(top, false, 4).filter((p) => p[0] >= sn[0] && p[0] <= sn[1])
    let i = 0
    while (i < band.length - 2) {
      const run = 2 + Math.floor(R2() * 5)
      const seg = band.slice(i, Math.min(band.length, i + run + 1))
      if (seg.length > 1 && R2() < 0.85) {
        const w = (6 + 6 * R2()) * s
        ink.wax(chain(F, seg.map((p) => [p[0], p[1] + 3])), { color: pal.snowShade, w: w * 1.1, p: 1.08, hand: 1.2 })
        ink.wax(chain(F, seg.map((p) => [p[0], p[1] - 0.5])), { color: pal.snow, w: w * 0.62, p: 1.1, hand: 1.2 })
      }
      i += run + 1 + Math.floor(R2() * 3)
    }
    for (let k = 0; k < 10; k++) {
      const x = lerp(-90, 60, R2())
      const y = topY(x) + 10 + 40 * R2()
      ink.dot(...F([x, y]), (1.3 + 1.6 * R2()) * Math.sqrt(s), { tool: 'wax', color: R2() < 0.6 ? pal.snow : pal.snowShade, p: 1.1 })
    }
    fringe(ink, F, top, topY, pal, o.snow ?? [-80, 40], tag)
    brokenPen(ink, chain(F, spline(top.slice(0, 9), false, 4)), { w: lw, p: 0.34 })
  })

  halo(ink, chain(F, TT.cut(0, 0.95).poly), 3, pal.dark, 8 * s)
  coat(ink, chain(F, TT.poly), { color: pal.base, w: 12 * s, angle: 10 })
  tint(ink, chain(F, TT.back), pal.back, { w: 9 * s, p: 0.75, angle: 4 })
  tint(ink, chain(F, TT.belly), pal.dark, { w: 8 * s, p: 0.7, angle: 4 })
  tubeFeathers(ink, F, TT, 0.03, 0.92, { key: 5, sets, len: 17, density: 0.55, lay: 0.65, rows: [0.8, 0.4, 0, -0.4, -0.8], tone: (v) => 0.62 - v * 0.45 })
  ink.wax(chain(F, TT.cut(0.05, 0.75).top.map((p) => [p[0], p[1] + 2])), { color: pal.snowShade, w: 4 * s, p: 0.85, hand: 1 })
  brokenPen(ink, chain(F, TT.cut(0.02, 0.55).top), { w: lw, p: 0.4 })

  ink.bind(rig.rigid(`${tag}h`), () => {
    halo(ink, chain(F, NT.poly), 4, pal.dark, 9 * s)
    halo(ink, chain(F, headPoly), 3.5, pal.dark, 7 * s)
    coat(ink, chain(F, NT.poly), { color: pal.base, w: 14 * s, angle: 70 })
    tint(ink, chain(F, NT.back), pal.back, { w: 10 * s, p: 0.8, angle: 60 })
    tubeFeathers(ink, F, NT, 0.02, 0.98, { key: 3, sets, len: 20, density: 0.6, lay: 0.35, rows: [0.85, 0.5, 0.15, -0.2, -0.55, -0.85], tone: (v) => 0.5 - v * 0.4 })
    ink.wax(chain(F, NT.cut(0.05, 0.55).top.map((p) => [p[0], p[1] + 2])), { color: o.rim ?? pal.rim, w: 3 * s, p: 0.8, hand: 0.7 })
    brokenPen(ink, chain(F, NT.cut(0.02, 0.95).top), { w: lw, p: 0.45 })
    const hd = head(ink, H, { pal, lw, asleep: true, rim: null, freckles: o.freckles })
    hd.drawJaw()
    hd.drawSkull()
  })

  const R = rng('sleeper', tag)
  const phase = R() * 10
  const rate = o.rate ?? 1.0
  const breath = (t) => Math.sin((t + phase) * rate)
  const nose = H([79, -4])
  function pose(t) {
    const b = breath(t)
    rig.set(`${tag}b`, { sy: 1 + 0.034 * b, sx: 1 + 0.006 * b })
    rig.set(`${tag}h`, { rot: dir * 0.01 * b, ty: -0.8 * b * s })
  }
  return { pose, breath, rate, phase, nose, dir }
}

const WBODY = [[-118, 0], [-123, -16], [-112, -40], [-88, -63], [-54, -80], [-18, -88], [20, -90], [52, -92], [80, -92], [100, -74], [108, -46], [102, -18], [92, 0]]
const WNECK = [[70, -62, 36, 36], [100, -86, 31, 31], [116, -106, 27, 27], [126, -124, 24, 24]]
const WTAIL = [[-104, -40, 26, 26], [-128, -18, 24, 24], [-118, -2, 20, 20], [-84, 3, 17, 17], [-34, 4, 13, 13], [14, 3, 10, 10], [52, 1, 7, 7], [78, -4, 4.5, 4.5], [92, -14, 2.4, 2.4], [94, -24, 1, 1]]

export function watcher(pup, o = {}) {
  const { ink, rig } = pup
  const s = o.s ?? 1
  const dir = o.flip ? -1 : 1
  const pal = { ...FUR, ...(o.colors ?? {}) }
  const F = frame({ x: o.x, y: o.y, s, dir })
  const lw = clamp(2.5 * Math.sqrt(s), 2, 2.7)
  rig.bone('W', { at: F([0, 0]) })
  rig.bone('Wb', { parent: 'W', at: F([0, 0]) })
  const NJ = WNECK.map((j) => F([j[0], j[1]]))
  rig.bone('Wn0', { parent: 'Wb', at: NJ[0], tip: NJ[1] })
  rig.bone('Wn1', { parent: 'Wn0', at: NJ[1], tip: NJ[2] })
  rig.bone('Wn2', { parent: 'Wn1', at: NJ[2], tip: NJ[3] })
  const hb = [130, -130]
  rig.bone('Wh', { parent: 'Wn2', at: F(hb) })
  rig.bone('Wj', { parent: 'Wh', at: F([hb[0] + 6, hb[1] + 4]) })
  const sets = SETS(pal)
  const body = dense(WBODY, true, 5)
  const top = WBODY.slice(1, 11)
  const topY = (x) => {
    for (let i = 1; i < top.length; i++) if (top[i][0] >= x) return lerp(top[i - 1][1], top[i][1], (x - top[i - 1][0]) / (top[i][0] - top[i - 1][0] || 1))
    return top[top.length - 1][1]
  }
  const H = frame({ x: F(hb)[0], y: F(hb)[1], s: s * (o.hs ?? 1.3), dir, rot: o.headRot ?? 0.12 })

  const TT = tube(WTAIL, { step: 4, capStart: false })
  ink.bind(rig.rigid('Wb'), () => {
    coat(ink, chain(F, body), { color: pal.base, w: 16 * s, angle: 14 })
    tint(ink, chain(F, dense([[-112, -40], [-88, -63], [-54, -80], [-18, -87], [20, -86], [52, -84], [76, -82], [70, -60], [30, -62], [-20, -64], [-60, -56], [-96, -34]], true, 6)), pal.back, { w: 12 * s, p: 0.8, angle: 8 })
    tint(ink, chain(F, dense([[-118, 0], [-116, -18], [-80, -22], [-20, -26], [40, -24], [96, -22], [92, 0]], true, 6)), pal.dark, { w: 10 * s, p: 0.75, angle: 2 })
    plumage(ink, F, body, {
      key: 91,
      gap: 10.5,
      flow: (x, y) => lerp(Math.PI - 0.32, Math.PI / 2 + 0.28, clamp((y - topY(x)) / 70)),
      len: (x, y) => 26 + 22 * clamp((y - topY(x)) / 80),
      tone: (x, y) => clamp(0.78 - clamp((y - topY(x)) / 90) * 0.75),
      sets,
      tips: 0.16,
      pen: 0.04
    })
    const thigh = arc(-50, -36, 40, Math.PI * 1.15, Math.PI * 1.75, 10, 34)
    ink.wax(chain(F, thigh.map((p) => [p[0], p[1] + 5])), { color: pal.dark, w: 6 * s, p: 0.55, hand: 0.9 })
    ink.wax(chain(F, spline(top.slice(2, 8).map((p) => [p[0], p[1] + 3]), false, 6)), { color: pal.rim, w: 3.2 * s, p: 0.85, hand: 0.7 })
    const R2 = rng(ink.seed, 'wsnow')
    const band = spline(top.slice(1, 7), false, 4)
    let i = 0
    while (i < band.length - 2) {
      const run = 2 + Math.floor(R2() * 5)
      const seg = band.slice(i, Math.min(band.length, i + run + 1))
      if (seg.length > 1 && R2() < 0.8) {
        const w = (6 + 5 * R2()) * s
        ink.wax(chain(F, seg.map((p) => [p[0], p[1] + 3])), { color: pal.snowShade, w: w * 1.1, p: 1.08, hand: 1.2 })
        ink.wax(chain(F, seg.map((p) => [p[0], p[1] - 0.5])), { color: pal.snow, w: w * 0.62, p: 1.1, hand: 1.2 })
      }
      i += run + 1 + Math.floor(R2() * 3)
    }
    fringe(ink, F, top, topY, pal, [-70, 50], 'W')
    brokenPen(ink, chain(F, spline(top.slice(0, 8), false, 4)), { w: lw, p: 0.34 })
    const arm = [[92, -40], [104, -32], [112, -20], [122, -16], [122, -10], [108, -12], [96, -24]]
    coat(ink, chain(F, dense(arm, true, 3)), { color: pal.base, w: 6 * s, angle: 60 })
    tint(ink, chain(F, dense(arm, true, 3)), pal.back, { w: 5 * s, p: 0.6, angle: 50 })
    ink.pen(chain(F, spline([[104, -32], [112, -20], [122, -16]], false, 3)), { ink: 'night', w: lw, p: 0.5 })
    for (const f of [[130, -16], [131, -11], [128, -7]]) ink.pen(chain(F, [[121, -13], [(121 + f[0]) / 2, (f[1] - 13) / 2 - 1], f]), { ink: 'night', w: lw * 0.85, p: 0.55, hand: 0.3 })
  })

  const NT = tube(WNECK, { step: 4, capStart: false, capEnd: false })
  ink.bind(rig.along(NJ, ['Wn0', 'Wn1', 'Wn2'], 0.4), () => {
    coat(ink, chain(F, NT.poly), { color: pal.base, w: 14 * s, angle: 70 })
    tint(ink, chain(F, NT.back), pal.back, { w: 10 * s, p: 0.8, angle: 70 })
    tint(ink, chain(F, NT.cut(0.1, 1).belly), pal.pale, { w: 9 * s, p: 0.8, angle: 80 })
    tubeFeathers(ink, F, NT, 0.02, 0.98, { key: 7, sets, len: 24, density: 0.7, lay: 0.3, rows: [0.85, 0.5, 0.15, -0.2, -0.55, -0.85], tone: (v) => 0.5 + v * 0.38 })
    ink.wax(chain(F, NT.cut(0.1, 0.95).top.map((p) => [p[0], p[1]])), { color: pal.rim, w: 3 * s, p: 0.75, hand: 0.7 })
    brokenPen(ink, chain(F, NT.cut(0.02, 1).top), { w: lw, p: 0.55, run: 7 })
    brokenPen(ink, chain(F, NT.cut(0.3, 1).bot), { w: lw, p: 0.45, run: 6, ink: 'sepia' })
  })
  const hd = head(ink, H, { pal, lw, asleep: false, rim: pal.rim })
  ink.bind(rig.rigid('Wj'), hd.drawJaw)
  ink.bind(rig.rigid('Wh'), hd.drawSkull)
  const EYE = H([22, -11])
  const look = eye(ink, rig, { at: EYE, r: 5.4 * H.s, bone: 'Wh', pupil: 'Wp', lid: 'Wl', skin: pal.back, iris: C.marigold, white: C.butter, pupilR: 0.58, lw: 2.1, ink: 'night', travel: 0.3 })

  coat(ink, chain(F, TT.poly), { color: pal.base, w: 12 * s, angle: 10 })
  tint(ink, chain(F, TT.back), pal.back, { w: 9 * s, p: 0.75, angle: 4 })
  tint(ink, chain(F, TT.belly), pal.dark, { w: 8 * s, p: 0.6, angle: 4 })
  tubeFeathers(ink, F, TT, 0.04, 0.9, { key: 9, sets, len: 18, density: 0.55, lay: 0.65, rows: [0.8, 0.4, 0, -0.4, -0.8], tone: (v) => 0.6 - v * 0.45 })
  ink.wax(chain(F, TT.cut(0.05, 0.8).top.map((p) => [p[0], p[1] + 2])), { color: pal.snowShade, w: 4.5 * s, p: 0.9, hand: 1 })
  brokenPen(ink, chain(F, TT.cut(0.02, 0.55).top), { w: lw, p: 0.4 })

  const R = rng('watcher')
  const phase = R() * 10
  function pose(t, q = {}) {
    const tt = t + phase
    const br = Math.sin(tt * 0.9)
    rig.set('Wb', { sy: 1 + 0.025 * br })
    const lift = q.lift ?? 0
    const d = dir
    rig.set('Wn0', { rot: d * (-0.06 * lift) })
    rig.set('Wn1', { rot: d * (-0.16 * lift) })
    rig.set('Wn2', { rot: d * (-0.22 * lift + 0.02 * br) })
    rig.set('Wh', { rot: d * (-0.5 * lift + (q.tilt ?? 0)) })
    rig.set('Wj', { rot: d * 0.06 * (q.jaw ?? 0) })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 5.3, phase)))
    if (q.look) {
      const h = rig.point('Wh', EYE)
      look.look(q.look[0] - h[0], q.look[1] - h[1])
    }
  }
  const nose = () => rig.point('Wh', H([79, -4]))
  return { pose, look, nose, phase }
}
