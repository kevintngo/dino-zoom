import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth, ease } from '../engine/rng.js'
import { ellipse, dense, arc, spline, blob, lerp2 } from '../engine/geom.js'
import { lay, bands, streak, spiral, heightAt, ridge } from '../kit/paint.js'
import { coat, tint, wave, blinkAt } from '../kit/beast.js'
import { root, vine, bend, mangrove, droop, clipY, crownMass } from '../kit/river-mangrove.js'
import { spinosaurus } from '../kit/river-spino.js'
import { sawfish, sawShadow } from '../kit/river-sawfish.js'
import { turtleLog, crocBank } from '../kit/river-critters.js'
import { dragonfly } from '../kit/bugs.js'

const AT = [60, -100]
const HR = 116
const R0 = rng('river-hole')
const hole = ellipse(AT[0], AT[1], HR, HR, 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.9) + 0.006 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})
const WL = 42
const HAZE = '#A9C6BE'
const FARB = '#86ABA8'
const P = (a, r) => [AT[0] + Math.cos(a) * r, AT[1] + Math.sin(a) * r]

function hug(pre, a0, a1, post, wf, seed) {
  const R = rng('hug', seed)
  const ph = R() * 6
  const n = Math.max(4, Math.round(Math.abs(a1 - a0) / 0.07))
  const ring = []
  for (let i = 0; i <= n; i++) ring.push(a0 + ((a1 - a0) * i) / n)
  const head = pre.length ? spline([...pre, P(a0, 112 + wf(0.15) / 2)], false, 6).slice(0, -1) : []
  const tail = post.length ? spline([P(a1, 112 + wf(0.85) / 2), ...post], false, 6).slice(1) : []
  const total = head.length + ring.length + tail.length
  const body = ring.map((a, i) => {
    const t = (head.length + i) / (total - 1)
    const rin = 111 + 3 * Math.max(0, Math.sin(a * 5 + ph)) + 2 * Math.sin(a * 11 + ph * 2)
    return P(a, rin + wf(t) / 2)
  })
  return [...head, ...body, ...tail]
}

const knotty = (w0, w1, seed, amp = 0.22) => {
  const R = rng('knot', seed)
  const ks = [0, 1, 2, 3].map(() => [0.15 + 0.7 * R(), 0.04 + 0.05 * R(), (0.6 + 0.8 * R()) * amp])
  return (t) => {
    let w = lerp(w0, w1, t) * (1 + 0.08 * Math.sin(t * 23 + seed))
    for (const [c, s, a] of ks) w *= 1 + a * Math.exp(-((t - c) * (t - c)) / (s * s))
    return w
  }
}

const TRUNK_A = hug([[290, 56], [262, 22], [238, -10]], 0.36, -1.05, [[150, -236], [146, -300], [128, -380]], knotty(34, 22, 1, 0.18), 1)
const TRUNK_B = hug([[-112, 56], [-96, 20], [-80, -12]], 2.82, 4.16, [[-24, -240], [-34, -300], [-20, -390]], knotty(28, 18, 2, 0.2), 2)
const TOP_A = hug([[226, -178], [200, -196]], -0.7, -2.55, [[-80, -186], [-124, -220], [-156, -268], [-170, -300]], knotty(18, 12, 5, 0.25), 5)
const TOP_B = hug([[-104, -150], [-80, -178]], -2.42, -0.5, [[196, -176], [236, -204], [270, -250], [290, -300]], knotty(15, 10, 6, 0.25), 6)
const TRUNK_C = [[-186, 56], [-168, -30], [-140, -130], [-114, -226], [-90, -320]]
const BOTTOM = hug([[-34, 58], [-28, 40]], 2.42, 0.62, [[188, 34], [210, 58]], knotty(17, 13, 3, 0.25), 3)
const CROSS = hug([[150, 58], [148, 40]], 0.95, 2.1, [[-30, 30], [-66, 52], [-86, 58]], knotty(11, 8, 4, 0.25), 4)
const BRANCHES = [
  [[[210, -120], [262, -170], [300, -240], [324, -330]], 16, 9],
  [[[-70, -110], [-120, -160], [-150, -240], [-166, -330]], 15, 8]
]
const LOW_R = [[236, -2], [196, 8], [168, 26], [150, 44], [146, 58]]
const LOW_L = [[-84, 2], [-44, 14], [-18, 34], [-10, 58]]
const STILTS = [
  [P(0.02, 150), [372, 56], 40, 12],
  [P(-0.42, 156), [436, 54], 54, 10],
  [[262, 18], [326, 56], 20, 12],
  [P(-0.85, 152), [492, 54], 66, 8],
  [[280, 44], [176, 58], -16, 9],
  [P(3.12, 142), [-206, 56], -30, 12],
  [P(3.45, 142), [-266, 56], -42, 10],
  [[-98, 22], [-150, 58], -16, 11],
  [P(3.78, 150), [-330, 54], -56, 8],
  [[-158, -36], [-236, 56], -24, 9],
  [[-128, -150], [-310, 54], -60, 7],
  [[-112, 34], [-34, 58], 14, 8]
]
const BACK_CROWNS = [
  [-1000, -320, 330, 250],
  [-720, -350, 300, 250],
  [-230, -380, 330, 260],
  [470, -370, 300, 250],
  [760, -350, 320, 250],
  [1020, -320, 320, 250]
]
const FRONT_CROWNS = [
  [-900, -250, 300, 240],
  [-640, -262, 260, 230],
  [-520, -214, 200, 200],
  [-230, -270, 220, 230],
  [-180, -190, 140, 150],
  [470, -270, 220, 236],
  [600, -220, 220, 210],
  [800, -262, 280, 236],
  [1000, -240, 260, 240]
]
const GAPS = [-372, 318]

function sky(S) {
  const k = S.layer('sky', { rho: 0.3 })
  bands(k, -1000, 1000, [
    { y0: -980, y1: -680, color: C.sky, w: 54, p: 0.75 },
    { y0: -700, y1: -500, color: C.mist, w: 50, p: 0.85 },
    { y0: -520, y1: -360, color: C.peach, w: 46, p: 0.75 },
    { y0: -380, y1: -250, color: C.peach, w: 44, p: 0.95 },
    { y0: -270, y1: -150, color: C.butter, w: 40, p: 0.9 },
    { y0: -170, y1: -60, color: C.butter, w: 40, p: 0.95 },
    { y0: -80, y1: 160, color: C.ivory, w: 40, p: 0.95 }
  ])
  bands(k, -1000, 1000, [
    { y0: -660, y1: -520, color: C.sky, w: 26, p: 0.4, n: 3, len: 300 },
    { y0: -500, y1: -370, color: C.ivory, w: 26, p: 0.45, n: 3, len: 280 },
    { y0: -360, y1: -260, color: C.rose, w: 22, p: 0.3, n: 2, len: 260 },
    { y0: -250, y1: -150, color: C.ivory, w: 26, p: 0.5, n: 3, len: 260 }
  ])
  const R = rng('river-sky')
  for (const [x, y, len, under] of [
    [-470, -360, 220, C.peach],
    [520, -400, 200, C.peach],
    [-210, -540, 300, C.rose],
    [300, -620, 260, C.mist],
    [-580, -720, 280, C.mist]
  ])
    streak(k, x, y, len, { color: C.ivory, under, n: 3 + Math.floor(R() * 2), h: 6 + R() * 2, p: 0.7 })
}

function farBank(S) {
  const k = S.layer('far', { rho: 0.6 })
  const R = rng('river-far')
  const top = []
  for (let x = -1100; x <= 1100; x += 34) top.push([x, -150 + 26 * Math.sin(x * 0.011 + 1) + 14 * Math.sin(x * 0.037) - 12 * R()])
  ridge(k, top, 140, { colors: [HAZE, C.mist, FARB], w: 26, p: 0.95, ps: [1, 0.5, 0.35], angle: 4, line: false })
  for (let i = 0; i < 40; i++) {
    const x = -1080 + i * 55 + (R() - 0.5) * 20
    const y = heightAt(top, x) + 14
    const r = 18 + R() * 16
    k.scribble(dense(blob(x, y, r * 1.2, r * 0.8, R, { n: 8, wob: 0.15 }), true, 8), { color: R() < 0.5 ? HAZE : FARB, w: 12, p: 0.8, angle: -10 + 20 * R(), register: 0.3 })
    k.wax(arc(x, y, r * 1.05, Math.PI * 1.15, Math.PI * 1.85, 6, r * 0.75), { color: R() < 0.5 ? C.ivory : C.butter, w: 5, p: 0.7, hand: 0.6 })
  }
  k.scribble([[-1100, -40], [1100, -40], [1100, 140], [-1100, 140]], { color: FARB, w: 30, p: 0.55, angle: 2, register: 0.4 })
  for (let i = 0; i < 26; i++) {
    const x = -1080 + R() * 2160
    const h = 40 + R() * 70
    const y = heightAt(top, x) + 30
    k.wax([[x, y], [x + (R() - 0.5) * 6, y + h]], { color: FARB, w: 4 + R() * 3, p: 0.8, hand: 0.4 })
  }
  k.scribble([[-1100, 10], [1100, 10], [1100, 140], [-1100, 140]], { color: C.mist, w: 26, p: 0.7, angle: 0, register: 0.3 })
  for (let i = 0; i < 30; i++) {
    const x = -1080 + R() * 2160
    const y = 16 + R() * 30
    const len = 40 + R() * 120
    k.wax([[x - len / 2, y], [x, y + (R() - 0.5) * 2], [x + len / 2, y]], { color: R.pick([C.ivory, C.butter, HAZE]), w: 4 + R() * 3, p: 0.8, hand: 1 })
  }
}

function river(S) {
  const k = S.layer('river', { rho: 1 })
  const R = rng('river-water')
  bands(k, -1000, 1000, [
    { y0: 24, y1: 120, color: C.lagoon, w: 30, p: 1, len: 520, sag: 6, tilt: 4 },
    { y0: 100, y1: 320, color: C.lagoon, w: 34, p: 1, len: 640, sag: 8, tilt: 5 },
    { y0: 280, y1: 520, color: C.teal, w: 38, p: 0.95, len: 700, sag: 8, tilt: 5 },
    { y0: 480, y1: 920, color: C.teal, w: 44, p: 1, len: 760, sag: 8, tilt: 5 }
  ])
  bands(k, -1000, 1000, [
    { y0: 60, y1: 300, color: C.mist, w: 12, p: 0.4, n: 7, len: 420, sag: 4, tilt: 3 },
    { y0: 220, y1: 560, color: C.lagoon, w: 18, p: 0.7, n: 12, len: 420, sag: 4, tilt: 3 },
    { y0: 420, y1: 920, color: C.pine, w: 30, p: 0.4, n: 10, len: 500, sag: 6, tilt: 4 },
    { y0: 600, y1: 920, color: C.navy, w: 30, p: 0.25, n: 6, len: 500, sag: 6, tilt: 4 }
  ])
  const inPath = (x, y) => Math.abs(x - AT[0]) < 64 + (y - WL) * 0.24
  for (let i = 0; i < 70; i++) {
    const y = WL + 4 + Math.pow(R(), 1.3) * 110
    const x = -980 + R() * 1960
    if (inPath(x, y)) continue
    const gap = GAPS.some((g) => Math.abs(x - g) < 50)
    const len = 40 + R() * 160
    const fade = 1 - (y - WL) / 130
    k.wax([[x - len / 2, y], [x - len / 6, y + (R() - 0.5) * 2], [x + len / 6, y + (R() - 0.5) * 2], [x + len / 2, y]], { color: gap ? R.pick([C.peach, C.butter, HAZE]) : R.pick([C.pine, C.deep, C.pine, C.teal]), w: 5 + R() * 5, p: (0.45 + 0.4 * fade) * (gap ? 1 : 0.9), hand: 1 })
  }
  k.scribble(ellipse(AT[0], WL - 8, 92, 34, 18), { color: C.ivory, w: 20, p: 1.05, angle: 0, register: 0.1 })
  for (let i = 0; i < 90; i++) {
    const t = Math.pow(i / 90, 1.3)
    const y = WL - 4 + t * 580
    const hw = 60 + (y - WL) * 0.26
    let x = AT[0] - hw - R() * 24
    const end = AT[0] + hw + R() * 24
    while (x < end) {
      const len = (40 + R() * 110) * (1 - t * 0.45)
      const e = Math.min(end, x + len)
      const near = 1 - Math.abs((x + e) / 2 - AT[0]) / (hw + 30)
      if (e - x > 10 && R() < 0.4 + 0.6 * near - t * 0.35) {
        const c = y < WL + 40 ? R.pick([C.ivory, C.ivory, C.butter]) : R.pick(near > 0.5 ? [C.butter, C.ivory, C.butter, C.peach] : [C.peach, C.butter, C.marigold])
        const m = (x + e) / 2
        k.wax([[x, y + (R() - 0.5) * 2], [lerp(x, m, 0.5), y - 1.2], [m, y + (R() - 0.5) * 2], [lerp(m, e, 0.5), y + 1.2], [e, y + (R() - 0.5) * 2]], { color: c, w: 3 + R() * 2.6 + (1 - t) * 1.6, p: (0.9 - t * 0.35) * (0.7 + 0.3 * near), hand: 1.2 })
      }
      x = e + 4 + R() * 22 * (0.5 + t)
    }
  }
  const mirror = (p) => [p[0], 2 * WL - p[1]]
  for (const path of [TRUNK_A, TRUNK_B, BOTTOM]) {
    const pts = spline(path.map(mirror), false, 7)
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i]
      if (y < WL + 6 || y > WL + 210 || R() < 0.35 || inPath(x, y) && R() < 0.5) continue
      const fade = 1 - (y - WL) / 220
      const len = 26 + R() * 40
      k.wax([[x - len / 2, y], [x - len / 6, y - 1.5], [x + len / 6, y + 1.5], [x + len / 2, y + (R() - 0.5) * 2]], { color: R() < 0.6 ? C.umber : C.bark, w: 3.6 + R() * 3, p: 0.45 * fade, hand: 1.3 })
    }
  }
}

function wall(S) {
  const k = S.layer('wall', { rho: 1 })
  const R = rng('river-wall')
  const inGap = (x) => GAPS.some((g) => Math.abs(x - g) < 60)
  const band = []
  for (let x = -1040; x <= 1040; x += 40) band.push([x, inGap(x) ? -20 : -110 + 10 * Math.sin(x * 0.03)])
  const bline = spline(band, false, 10)
  lay(k, [...bline, [1040, WL + 6], [-1040, WL + 6]], [C.pine, C.navy, C.deep], { w: 30, p: 1.05, ps: [1.05, 0.55, 0.35], angle: 6, turn: 10, register: 0.3 })
  for (const g of GAPS) {
    const gp = [[g - 70, -30], [g + 70, -30], [g + 60, WL + 4], [g - 60, WL + 4]]
    k.scribble(gp, { color: FARB, w: 18, p: 0.7, angle: 4, register: 0.3 })
    for (let i = 0; i < 5; i++) {
      const y = -20 + i * 12
      k.wax([[g - 60 + R() * 20, y], [g + 60 - R() * 20, y + (R() - 0.5) * 3]], { color: i % 2 ? C.ivory : HAZE, w: 5, p: 0.75, hand: 0.8 })
    }
  }
  for (let i = 0; i < 70; i++) {
    const x = -200 + R() * 520
    const y = WL - 2 - Math.pow(R(), 1.6) * 60
    const len = 10 + R() * 26
    k.wax([[x - len / 2, y], [x, y + (R() - 0.5) * 3], [x + len / 2, y + (R() - 0.5) * 3]], { color: R.pick([C.butter, C.ivory, C.peach]), w: 4 + R() * 4, p: 0.8, hand: 1.1 })
  }
  for (let i = 0; i < 26; i++) {
    const x = -1000 + i * 80 + (R() - 0.5) * 40
    if (x > -220 && x < 340) continue
    mangrove(k, x, -16, WL - 6, { R, s: 0.62, tw: 10, n: 4, fork: 48, aerial: 0, pal: { base: C.teal, tone: C.pine, dark: C.navy, lit: C.lagoon }, lightX: AT[0] })
  }
  for (let i = 0; i < 17; i++) {
    const x = -960 + i * 120 + (R() - 0.5) * 50
    if (x > -230 && x < 350) continue
    mangrove(k, x, -110, WL + 2, { R, s: 0.85 + 0.3 * R(), tw: 13, fork: 60, n: 5 + Math.floor(R() * 3), aerial: 0, pal: { base: C.umber, tone: C.bark, dark: C.bark, lit: C.peach }, lightX: AT[0] })
  }
  const backPal = { base: C.pine, dark: C.pine, deepest: C.navy, cap: C.deep, cap2: HAZE, rim: C.peach }
  for (const [x, top, w, h] of BACK_CROWNS) crownMass(k, x, top, w, { R, h, sun: AT, pal: backPal, rimP: 0.6, leafL: 6, leafW: 4 })
  const hangs = []
  for (const [x, top, w, h] of FRONT_CROWNS) {
    const m = crownMass(k, x, top, w, { R, h, sun: AT, pen: Math.abs(x) < 700 ? 'deep' : null, penP: 0.3 })
    for (const l of m.tops) {
      const d = Math.abs(l.x - x)
      if (d < w * 0.2 && PERCH.length < PERCH_X.length && PERCH_X.some((px) => Math.abs(px - l.x) < w * 0.5) && !PERCH.some((q) => Math.abs(q[0] - l.x) < 120)) PERCH.push([l.x, l.y - l.r * 0.8])
    }
    for (let j = 0; j < 2; j++) {
      const l = m.lows[1 + Math.floor(R() * (m.lows.length - 2))]
      hangs.push([l.x + (R() - 0.5) * l.r, l.y + l.r * 0.5, 50 + R() * 90])
    }
  }
  for (const [x, y, len] of hangs) {
    const pts = [[x, y], [x + (R() - 0.5) * 6, y + len * 0.5], [x + (R() - 0.5) * 10, y + len]]
    k.wax(pts, { color: R() < 0.5 ? C.umber : C.bark, w: 3 + R() * 1.6, p: 0.9, hand: 0.6 })
    k.wax([pts[2], [pts[2][0], pts[2][1] + 6]], { color: C.clay, w: 4, p: 0.9, hand: 0.2 })
  }
}

function crab(k, x, y, rot) {
  k.at({ x, y, rot }, () => {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) k.pen([[side * 4, -1 + i * 2], [side * 9, -4 + i * 3], [side * 12, 1 + i * 3]], { ink: 'blue', w: 1.8, p: 0.6, hand: 0.1 })
      const cl = ellipse(side * 7, -8, 3.2, 2.4, 8, side * 0.5)
      coat(k, cl, { color: C.tangerine, w: 2.4 })
      k.pen(cl, { closed: true, ink: 'blue', w: 1.8, p: 0.6 })
    }
    const body = ellipse(0, 0, 7, 5, 12)
    coat(k, body, { color: C.clay, w: 3.4 })
    k.wax([[-4, -2], [4, -2]], { color: C.tangerine, w: 2.4, p: 0.9, hand: 0 })
    k.pen(body, { closed: true, ink: 'blue', w: 2, p: 0.62 })
    k.dot(-2.4, -6, 1.1, { ink: 'night' })
    k.dot(2.4, -6, 1.1, { ink: 'night' })
  })
}

function barnacles(k, x, y, w, R) {
  for (let i = 0; i < 3; i++) k.wax([[x - w + i * 4, y + 6 + i * 5], [x + w - i * 4, y + 6 + i * 5]], { color: i === 0 ? C.bark : C.umber, w: 4, p: 0.5 - i * 0.12, hand: 0.6 })
  const n = 2 + Math.round(w / 8)
  for (let i = 0; i < n; i++) {
    const ox = x + (R() - 0.5) * w * 1.2
    const oy = y - 2 - R() * 12
    const sh = blob(ox, oy, 3.2 + R() * 2, 2.6 + R() * 1.4, R, { n: 7, wob: 0.2 })
    coat(k, sh, { color: R() < 0.5 ? C.ivory : C.stone, w: 3 })
    k.pen(sh, { closed: true, ink: 'sepia', w: 1.8, p: 0.55 })
  }
  k.wax([[x - w * 0.8, y + 2], [x + w * 0.8, y + 2]], { color: C.ivory, w: 3.6, p: 0.85, hand: 0.5 })
  k.pen(arc(x, y + 3, w + 4, 0.3, Math.PI - 0.3, 8, 5), { ink: 'light', w: 2, p: 0.5, hand: 0.4 })
}

function grain(k, sh, R, n = 3) {
  const L = sh.L.length
  for (let q = 0; q < n; q++) {
    const u = 0.3 + (q + 0.5) * (0.6 / n)
    let i = Math.floor(R() * 6)
    while (i < L - 4) {
      const run = 5 + Math.floor(R() * 9)
      const pts = []
      for (let j = i; j < Math.min(L, i + run); j++) pts.push(lerp2(sh.L[j], sh.R[j], u + Math.sin(j * 0.6 + q) * 0.05))
      if (pts.length > 2) k.pen(pts, { ink: R() < 0.6 ? 'sepia' : 'blue', w: 1.9, p: 0.34 + 0.12 * R(), hand: 0.8 })
      i += run + 2 + Math.floor(R() * 7)
    }
  }
  for (let j = 0; j < Math.round(L / 30); j++) {
    const i = 4 + Math.floor(R() * (L - 8))
    const c = lerp2(sh.L[i], sh.R[i], 0.4 + 0.3 * R())
    k.ellipse(c[0], c[1], 4 + R() * 2, 2.6 + R(), { ink: 'sepia', w: 2, p: 0.55, n: 8 })
    k.dot(c[0], c[1], 1.6, { tool: 'wax', color: C.bark })
  }
}

function rim(S) {
  const k = S.layer('rim', { rho: 1 })
  const R = rng('river-rim')
  const bark = { base: C.umber, tone: C.clay, dark: C.bark, pen: 'blue', both: true }
  const tc = root(k, TRUNK_C, 24, 13, { ...bark, tone: C.bark, darkSide: 'R', lit: C.peach, litP: 0.6, penP: 0.45 })
  grain(k, tc, R, 1)
  k.wax(arc(AT[0], AT[1], HR + 3, 0, TAU, 44), { color: C.bark, w: 10, p: 1, hand: 0.4 })
  const ends = []
  for (const [a, b, sag, w] of STILTS) {
    const path = bend(a, b, sag, 12)
    const side = b[0] > AT[0] ? 1 : -1
    const sh = root(k, path, w, w * 0.6, { base: R() < 0.5 ? C.umber : C.clay, tone: C.bark, toneP: 0.55, dark: C.bark, darkSide: side > 0 ? 'L' : 'R', lit: C.peach, litP: 0.55, pen: 'blue', penP: 0.45, both: true, wf: knotty(w, w * 0.6, Math.round(a[0] + b[0]), 0.3) })
    if (w > 9) grain(k, sh, R, 1)
    ends.push([b[0], b[1] - 4, w])
  }
  for (const [path, w0, w1] of BRANCHES) {
    const sh = root(k, path, w0, w1, { ...bark, darkSide: path[0][0] < AT[0] ? 'R' : 'L', lit: C.butter, litP: 0.8, penP: 0.5, wf: knotty(w0, w1, Math.round(path[0][0]), 0.3) })
    grain(k, sh, R, 1)
  }
  for (const [path, w0, w1, ds] of [[LOW_L, 13, 8, 'L'], [LOW_R, 14, 8, 'R']]) {
    const sh = root(k, path, w0, w1, { ...bark, darkSide: ds, lit: C.butter, litP: 0.9, penP: 0.5 })
    ends.push([path[path.length - 1][0], path[path.length - 1][1] - 4, w0])
    grain(k, sh, R, 1)
  }
  const member = (path, wf, ds, n, lit = C.butter) => {
    const sh = root(k, path, 1, 1, { ...bark, raw: true, darkSide: ds, lit, litP: 1, penP: 0.6, wf })
    grain(k, sh, R, n)
  }
  member(CROSS, knotty(11, 8, 4, 0.25), 'R', 1)
  member(TOP_B, knotty(15, 10, 6, 0.25), 'R', 1)
  member(TRUNK_B, knotty(28, 18, 2, 0.2), 'L', 2)
  member(BOTTOM, knotty(17, 13, 3, 0.25), 'L', 1)
  member(TRUNK_A, knotty(34, 22, 1, 0.18), 'R', 2)
  member(TOP_A, knotty(18, 12, 5, 0.25), 'R', 1)
  for (const path of [CROSS, BOTTOM]) ends.push([path[0][0], path[0][1] - 6, 12], [path[path.length - 1][0], path[path.length - 1][1] - 6, 12])
  ends.push([TRUNK_A[0][0], TRUNK_A[0][1] - 4, 28], [TRUNK_B[0][0], TRUNK_B[0][1] - 4, 20], [TRUNK_C[0][0], TRUNK_C[0][1] - 4, 14])
  for (const [x, y, w] of ends) barnacles(k, x, y, Math.max(10, w * 0.9), R)
  for (const [a, r, s, lean] of [[-2.55, 150, 1.2, 0.5], [-2.15, 160, 0.9, 0.2], [-1.75, 166, 1.25, 0], [-1.3, 160, 1, -0.2], [-0.8, 164, 1.15, -0.4], [-0.3, 172, 0.9, -0.5], [3.4, 152, 1, 0.6], [2.9, 150, 0.8, 0.7], [0.3, 164, 0.8, -0.6]]) {
    const p = P(a, r)
    droop(k, p[0], p[1], s, { n: 5, lean, color: C.deep, alt: C.leaf, lit: C.butter, pen: 'deep', len: 24 })
  }
  for (const [a, len] of [[-2.7, 150], [-0.15, 130], [0.35, 90], [3.25, 110], [-1.1, 70]]) {
    const top = P(a, a > 0 && a < 1 ? 152 : 160)
    k.sway({ root: top, height: len, amp: 3 }, () => vine(k, top, len, { lean: 0, color: C.pine, leaf: C.deep, pen: 'deep', leaves: Math.round(len / 16), s: 1.1 }))
  }
  for (const [x, top, w, h] of [[-40, -600, 230, 180], [196, -640, 250, 200], [350, -540, 170, 150], [-210, -520, 180, 150]]) crownMass(k, x, top, w, { R, h, sun: AT, lobe: 46, pen: 'deep', penP: 0.3 })
  crownMass(k, -150, -380, 250, { R, h: 160, sun: AT, lobe: 44, pen: 'deep', penP: 0.3 })
  crownMass(k, 282, -392, 250, { R, h: 160, sun: AT, lobe: 44, pen: 'deep', penP: 0.3 })
  crownMass(k, 64, -476, 420, { R, h: 220, sun: AT, lobe: 48, pen: 'deep', penP: 0.34, leafL: 8, leafW: 5 })
  for (const [a, r, s, lean] of [[-2.3, 212, 1.1, 0.3], [-1.6, 218, 1.2, 0], [-0.9, 212, 1, -0.3], [-2.75, 210, 0.9, 0.5], [-0.45, 214, 0.9, -0.5]]) {
    const p = P(a, r)
    droop(k, p[0], p[1], s, { n: 5, lean, color: C.deep, alt: C.leaf, lit: C.butter, pen: 'deep', len: 24 })
  }
  crab(k, 236, -20, -0.9)
  crab(k, -70, -62, 1.1)
  crab(k, 120, 20, 0.2)
}

const LOOP = 14
const SP = { x: -230, y: 158, s: 0.9 }
const SWL = SP.y + 14 * SP.s
const LOG = { a: [78, 266], b: [316, 244], th: 20 }
const logTop = (x) => {
  const t = (x - LOG.a[0]) / (LOG.b[0] - LOG.a[0])
  return lerp(LOG.a[1], LOG.b[1], t) - LOG.th * 0.995 + 3
}
const TURTLES = [[118, 1.6], [178, 1.4], [232, 1.2], [278, 0.95]].map(([x, s]) => [x, logTop(x) - 2, s])
const PLOP = [6.5, 6.8, 7.1, 9.05]
const BACK = [10.4, 11.2, 12.0, 12.7]
const BANK = { top: [[340, 170], [386, 156], [450, 146], [530, 141], [610, 141], [700, 150], [760, 162]], wl: 174, crocs: [[606, 146, 0.78, true], [452, 156, 0.86, true]] }
const SLIDE = [6.7, 6.3]
const HAUL = [11.5, 10.9]
const STRIKE = 5.9
const LAND = [372, 268]
const PERCH = []
const PERCH_X = [-650, -512, -238, 452, 640]

const cyc = (t) => ((t % LOOP) + LOOP) % LOOP
const win = (u, a, b) => clamp((u - a) / (b - a))
const mixPose = (A, B, k) => {
  const o = {}
  for (const key in A) o[key] = lerp(A[key], B[key] ?? 0, k)
  return o
}

const POSES = {
  rest: { b2: 0, b3: 0, b4: 0, hd: 0, tx: 0, ty: 0, rot: 0, jaw: 0, arm: 0 },
  cock: { b2: -0.1, b3: -0.12, b4: -0.06, hd: -0.12, tx: -6, ty: -1, rot: -0.012, jaw: 0, arm: -0.1 },
  plunge: { b2: 0.32, b3: 0.16, b4: 0.04, hd: 0.06, tx: 34, ty: 5, rot: 0.035, jaw: 0.22, arm: 0.12 },
  up: { b2: -0.1, b3: -0.26, b4: -0.2, hd: -0.46, tx: 4, ty: 0, rot: -0.02, jaw: 0.1, arm: 0.05 },
  snort: { b2: -0.14, b3: -0.3, b4: -0.24, hd: -0.6, tx: 2, ty: -1, rot: -0.025, jaw: 0, arm: 0 }
}
const KEYS = [
  [0, 'rest', 'sine'],
  [5.35, 'rest', 'sine'],
  [5.9, 'cock', 'sine'],
  [6.08, 'plunge', 'in'],
  [6.8, 'plunge', 'sine'],
  [7.6, 'up', 'out'],
  [9.45, 'up', 'sine'],
  [9.7, 'snort', 'out'],
  [10.05, 'up', 'sine'],
  [11.6, 'rest', 'sine'],
  [14, 'rest', 'sine']
]

function spinoAt(u) {
  for (let i = 1; i < KEYS.length; i++) {
    if (u <= KEYS[i][0]) {
      const [a, pa] = KEYS[i - 1]
      const [b, pb, e] = KEYS[i]
      const k = ease[e]((u - a) / (b - a))
      return mixPose(POSES[pa], POSES[pb], k)
    }
  }
  return { ...POSES.rest }
}

function crown(k, t, x, y, age, seed) {
  const up = ease.out(win(age, 0, 0.5))
  const fall = ease.in(win(age, 0.8, 1.75))
  const fade = 1 - smooth(1.55, 2.15, age)
  if (fade <= 0.02) return
  const R = rng('crown', seed)
  const H = 196 * up * (1 - 0.88 * fall)
  const r0 = 28 + 18 * up + 30 * fall
  const r1 = r0 + 40 * up + 44 * fall
  const ry = 10 + 5 * up
  const N = 12
  const rim = []
  for (let i = 0; i <= N; i++) {
    const a = Math.PI - (i / N) * Math.PI
    const jag = (i % 2 ? 0.58 + 0.2 * R() : 0.86 + 0.22 * R()) * (1 - 0.22 * Math.abs(Math.cos(a)))
    const top = [x + Math.cos(a) * r1 * (0.92 + 0.12 * R()), y - H * jag + Math.sin(a) * ry]
    rim.push({ a, jag, base: [x + Math.cos(a) * r0, y + Math.sin(a) * ry * 0.5], top })
  }
  if (H > 10) {
    const back = [[x - r0, y], ...rim.map((q) => [2 * x - q.top[0], y - H * (0.7 + 0.25 * q.jag)]).reverse(), [x + r0, y]]
    k.scribble(back, { color: C.mist, w: 10, p: 0.85 * fade, angle: 80, register: 0, gap: 5, rows: 30, seed: seed + 690, boil: 0.5 })
    const front = [...rim.map((q) => q.base), ...rim.map((q) => q.top).reverse()]
    k.scribble(front, { color: C.mist, w: 11, p: 0.95 * fade, angle: 84, register: 0, gap: 4.5, rows: 30, seed: seed + 700, boil: 0.5 })
    const band = [...rim.map((q) => q.top), ...rim.map((q) => [lerp(q.top[0], q.base[0], 0.3), lerp(q.top[1], q.base[1], 0.3)]).reverse()]
    k.scribble(band, { color: C.ivory, w: 9, p: 1.12 * fade, angle: 70, register: 0, gap: 4, rows: 30, seed: seed + 701, boil: 0.5 })
    k.scribble(clipY(front, y - H * 0.22, 'below'), { color: C.lagoon, w: 10, p: 0.8 * fade, angle: 6, register: 0.15, seed: seed + 702, boil: 0.5 })
    for (const i of [0, N]) k.wax([rim[i].base, [lerp(rim[i].base[0], rim[i].top[0], 0.5) - Math.cos(rim[i].a) * 4, lerp(rim[i].base[1], rim[i].top[1], 0.5)], rim[i].top], { color: C.ivory, w: 8, p: 1.1 * fade, hand: 0.5, seed: seed + 710 + i, boil: 0.5 })
    for (let i = 2; i < N; i += 3) {
      const q = rim[i]
      k.wax([[lerp(q.base[0], q.top[0], 0.15), lerp(q.base[1], q.top[1], 0.15)], [lerp(q.base[0], q.top[0], 0.7), lerp(q.base[1], q.top[1], 0.7)]], { color: C.ivory, w: 4.6, p: 0.9 * fade, hand: 0.6, seed: seed + 720 + i, boil: 0.5 })
    }
    k.pen([rim[0].base, [lerp(rim[0].base[0], rim[0].top[0], 0.5) + 3, lerp(rim[0].base[1], rim[0].top[1], 0.5)], [rim[0].top[0] + 2, rim[0].top[1] + 10]], { ink: 'blue', w: 2.2, p: 0.5 * fade, hand: 0.6, seed: seed + 740 })
    k.pen([rim[N].base, [lerp(rim[N].base[0], rim[N].top[0], 0.5) - 3, lerp(rim[N].base[1], rim[N].top[1], 0.5)]], { ink: 'light', w: 2.2, p: 0.5 * fade, hand: 0.6, seed: seed + 741 })
  }
  rim.forEach((q, i) => {
    if (q.jag < 0.8) return
    const out = Math.cos(q.a)
    const L = (26 + 40 * R()) * up
    const end = [q.top[0] + out * L * 0.6, q.top[1] - L]
    if (age < 0.95) {
      const f = 1 - smooth(0.6, 0.95, age)
      k.wax([q.top, [lerp(q.top[0], end[0], 0.45), lerp(q.top[1], end[1], 0.55)], end], { color: C.ivory, w: 5.5, p: 1.05 * fade * f, hand: 0.4, seed: seed + i * 5, boil: 0.5 })
    }
    const ft = Math.max(0, age - 0.55)
    const d = [end[0] + out * 80 * ft, end[1] - 8 - 40 * ft + 320 * ft * ft]
    if (d[1] < y) k.dot(d[0], d[1], 4 + (i % 3) * 1.4, { tool: 'wax', color: i % 4 ? C.ivory : C.mist, p: 1.1 * fade, seed: seed + i * 5 + 1 })
  })
  for (let i = 0; i < 24; i++) {
    const a = -Math.PI * (0.06 + 0.88 * R())
    const v = 140 + 170 * R()
    const tt = Math.max(0, age - 0.05 - 0.12 * R())
    const px = x + Math.cos(a) * v * tt * 1.15
    const py = y - 30 + Math.sin(a) * v * tt + 330 * tt * tt
    const r = 2.6 + 3 * R()
    if (py > y + 6 || tt <= 0) continue
    k.dot(px, py, r, { tool: 'wax', color: R.pick([C.ivory, C.ivory, C.mist, C.lagoon]), p: 1.1 * fade, seed: seed + 600 + i })
  }
  for (let i = 0; i < 7; i++) {
    const a = 0.1 + (i / 6) * (Math.PI - 0.2)
    k.wax(arc(x, y + 2, r0 + 10, a - 0.24, a + 0.2, 4, ry + 5), { color: C.ivory, w: 8, p: fade * up, hand: 0.5, seed: seed + 520 + i, boil: 0.4 })
  }
  k.pen(arc(x, y + 4, r0 + 14, 0.3, Math.PI - 0.3, 12, ry + 8), { ink: 'light', w: 2.2, p: 0.6 * fade, hand: 0.5, seed: seed + 540 })
}

function trail(k, pts, seed) {
  pts.forEach(([x, y, age], i) => {
    if (age > 0.5) return
    const R = rng('trail', i)
    const f = 1 - age / 0.5
    k.dot(x + (R() - 0.5) * 18, y + (R() - 0.5) * 14 + age * 40, 2.2 + 2.6 * R() * f, { tool: 'wax', color: R() < 0.7 ? C.ivory : C.mist, p: 1.05 * f, seed: seed + i })
  })
}

function rings(k, x, y, age, o = {}) {
  const n = o.n ?? 3
  for (let i = 0; i < n; i++) {
    const a = age - i * (o.gap ?? 0.35)
    if (a < 0 || a > (o.life ?? 2.4)) continue
    const r = (o.r0 ?? 10) + (o.v ?? 40) * a
    const p = (o.p ?? 0.7) * (1 - a / (o.life ?? 2.4))
    const a0 = o.a0 ?? 0
    const a1 = o.a1 ?? TAU
    k.wax(arc(x, y, r, a0, a1, 18, r * (o.sq ?? 0.24)), { color: o.color ?? C.ivory, w: 4, p, hand: 0.4, seed: (o.seed ?? 0) + i, boil: 0.3 })
    if (o.pen !== false) k.pen(arc(x, y, r + 3, a0 + 0.3, a1 - 0.3, 14, (r + 3) * (o.sq ?? 0.24)), { ink: 'light', w: 2.2, p: p * 0.9, hand: 0.4, seed: (o.seed ?? 0) + 50 + i })
  }
}

function pterosaur(k, x, y, s, flap, seed, perched, flip) {
  k.at({ x, y, s, flip }, () => {
    if (perched) {
      k.wax([[-6, 0], [-2, -8], [4, -10], [8, -6]], { color: C.slate, w: 6, p: 1, hand: 0.2, seed, boil: 0.2 })
      k.wax([[4, -10], [9, -14], [18, -12]], { color: C.navy, w: 2.6, p: 1, hand: 0.2, seed: seed + 1 })
      k.wax([[5, -13], [0, -18]], { color: C.clay, w: 3, p: 1, hand: 0.1, seed: seed + 2 })
      k.pen([[-6, 0], [-2, -8], [4, -10], [9, -14], [18, -12]], { ink: 'night', w: 2, p: 0.6, hand: 0.3, seed: seed + 3 })
      k.pen([[-2, 0], [-3, 5]], { ink: 'night', w: 2, p: 0.6, hand: 0, seed: seed + 4 })
      k.pen([[3, 0], [3, 5]], { ink: 'night', w: 2, p: 0.6, hand: 0, seed: seed + 5 })
      return
    }
    const near = [[0, 0], [-9, -(6 + flap * 12)], [-22, 2 - flap * 8]]
    const far = [[2, -1], [9, -(8 + flap * 10)], [18, -2 - flap * 6]]
    k.wax(far, { color: C.dusk, w: 4, p: 0.8, hand: 0.3, seed: seed + 10, boil: 0.2 })
    k.wax(near, { color: C.slate, w: 5, p: 1, hand: 0.3, seed: seed + 11, boil: 0.2 })
    k.wax([[-6, 1], [2, 0], [8, -1]], { color: C.slate, w: 4, p: 1, hand: 0.2, seed: seed + 12 })
    k.wax([[8, -1], [16, -3], [24, -2]], { color: C.navy, w: 2.4, p: 1, hand: 0.2, seed: seed + 13 })
    k.wax([[9, -2], [5, -7]], { color: C.clay, w: 2.6, p: 1, hand: 0.1, seed: seed + 14 })
    k.pen(near, { ink: 'night', w: 2, p: 0.6, hand: 0.3, seed: seed + 15 })
    k.pen(far, { ink: 'night', w: 2, p: 0.45, hand: 0.3, seed: seed + 16 })
  })
}

function flock(k, t, u) {
  const lift = smooth(6.15, 6.6, u) * (1 - smooth(10.4, 11.2, u))
  PERCH.forEach(([px, py], i) => {
    const seed = 2000 + i * 40
    const flip = px > 0
    if (lift <= 0.001) {
      pterosaur(k, px, py, 0.8, 0, seed, true, !flip)
      return
    }
    const tau = u - 6.15 - i * 0.12
    const a = tau * (0.9 + 0.1 * i) * (flip ? -1 : 1) + i * 1.3
    const cx = px * 0.7 + (flip ? -40 : 40)
    const ox = cx + Math.cos(a) * (110 + i * 16)
    const oy = -262 + Math.sin(a) * 36 - i * 8
    const x = lerp(px, ox, lift)
    const y = lerp(py, oy, lift)
    const vx = -Math.sin(a) * (flip ? -1 : 1)
    const flap = Math.sin(t * 7 + i * 1.7) * (0.6 + 0.4 * lift)
    pterosaur(k, x, y, 0.8, flap, seed, false, vx < 0)
  })
}

function weed(k, mouth, sway, loose, seed) {
  const R = rng('weed', seed)
  for (let i = 0; i < 6; i++) {
    const L = 26 + R() * 30
    const ox = (R() - 0.5) * 18
    const drop = loose * loose * 220
    const dx = loose * (40 + 60 * R()) * (i % 2 ? 1 : -1)
    const base = [mouth[0] + ox + dx, mouth[1] + 2 + drop * (0.8 + 0.4 * R())]
    const pts = [base]
    for (let j = 1; j <= 4; j++) {
      const tt = j / 4
      pts.push([base[0] + Math.sin(sway * 1.4 + i + tt * 2) * 8 * tt - sway * 14 * tt * tt, base[1] + L * tt])
    }
    k.wax(pts, { color: R.pick([C.moss, C.leaf, C.deep, C.moss]), w: 4 + R() * 3, p: 0.95, hand: 0.5, seed: seed + i, boil: 0.4 })
    if (i % 2 === 0) k.pen(pts, { ink: 'deep', w: 2, p: 0.5, hand: 0.5, seed: seed + 20 + i })
    if (R() < 0.6) k.dot(pts[4][0], pts[4][1] + 4, 2.2, { ink: 'white', seed: seed + 40 + i })
  }
}

function puff(k, x, y, age, seed) {
  if (age < 0 || age > 0.9) return
  const g = ease.out(age / 0.9)
  const fade = 1 - smooth(0.4, 0.9, age)
  for (let i = 0; i < 4; i++) {
    const R = rng('puff', seed, i)
    const px = x + (22 + 36 * R()) * g
    const py = y - (16 + 22 * R()) * g + 8 * g * g
    const r = 4 + 8 * g * (0.6 + 0.6 * R())
    k.scribble(dense(blob(px, py, r, r * 0.8, R, { n: 7 }), true, 4), { color: C.ivory, w: Math.max(4, r * 0.6), p: 0.95 * fade, angle: 20, register: 0, seed: seed + i, boil: 0.4 })
    k.pen(arc(px, py, r * 1.05, Math.PI * 0.9, Math.PI * 2.1, 6, r * 0.85), { ink: 'blue', w: 2, p: 0.5 * fade, seed: seed + 10 + i })
  }
}

function fishJump(k, x, y, age, flip, seed) {
  if (age < 0 || age > 1.6) return
  if (age < 0.7) {
    const tt = age / 0.7
    const px = x + (flip ? -1 : 1) * 46 * tt
    const py = y - 46 * 4 * tt * (1 - tt)
    const rot = (flip ? -1 : 1) * (-1.1 + 2.2 * tt)
    k.at({ x: px, y: py, rot, flip }, () => {
      k.wax([[-8, 0], [0, -1], [8, 0]], { color: C.mist, w: 6, p: 1.05, hand: 0.2, seed, boil: 0.2 })
      k.wax([[-8, 0], [-12, -3], [-12, 3]], { color: C.dusk, w: 3, p: 1, hand: 0.2, seed: seed + 1 })
      k.pen([[-8, 0], [0, -2.6], [8, 0], [0, 2.6], [-8, 0]], { ink: 'blue', w: 2, p: 0.6, hand: 0.2, seed: seed + 2 })
      k.pen([[-3, -1], [4, -1.4]], { ink: 'white', w: 2.2, p: 1, hand: 0, seed: seed + 3 })
    })
  }
  rings(k, x, y, age, { n: 2, gap: 0.3, life: 1.4, v: 22, r0: 4, p: 0.6, seed: seed + 10 })
  rings(k, x + (flip ? -46 : 46), y, age - 0.7, { n: 2, gap: 0.3, life: 0.9, v: 22, r0: 4, p: 0.6, seed: seed + 20 })
}

function shimmer(S, act) {
  S.live('shimmer', { rho: 1 }, (k, t) => {
    const u = cyc(t)
    const beat = Math.floor(t * 4)
    for (let i = 0; i < 30; i++) {
      const Rg = rng('river-glint', i)
      const y = WL + 6 + Math.pow(Rg(), 1.5) * 300
      const x = AT[0] + (Rg() - 0.5) * (60 + (y - WL) * 0.7)
      if (rng('river-gl', i, beat)() > 0.45) continue
      k.pen([[x, y], [x + 5 + Rg() * 10, y]], { ink: 'white', w: 3, p: 1, hand: 0, seed: i, boil: 0 })
    }
    for (let i = 0; i < 8; i++) {
      const Rr = rng('river-ripple', i)
      const y = WL + 30 + Rr() * 500
      const x = -700 + ((Rr() * 1400 + t * (6 + 4 * Rr())) % 1400)
      k.wax([[x - 30, y], [x, y + 1.5 * Math.sin(t + i)], [x + 30, y]], { color: Rr() < 0.5 ? C.mist : C.ivory, w: 3.6, p: 0.6, hand: 0.4, seed: 100 + i, boil: 0.3 })
    }
    const show = 1 - smooth(STRIKE + 0.05, STRIKE + 0.2, u)
    if (show > 0.02 && u < STRIKE + 0.3) {
      const k1 = ease.sine(win(u, 0, 5))
      const x = lerp(410, 100, k1)
      const y = lerp(226, 200, k1)
      const wig = t * 2.2
      const sway = 0.08 * Math.sin(t * 0.9)
      act.shadow = [x - 20, y]
      sawShadow(k, x, y, Math.PI + 0.06 + sway, 0.8, { p: 0.75 * show * smooth(0, 1.2, u), wig, seed: 900 })
    }
    flock(k, t, u)
  })
}

function veil(S) {
  const k = S.layer('glare', { rho: 1, veil: true, undraw: [0.16, 0.6] })
  const [cx, cy] = AT
  const R = rng('river-glare')
  k.wax(spiral(cx, cy, HR + 3, 7, { inward: true, core: 0.04, start: 0.4, per: 18 }), { color: C.ivory, w: 30, p: 1.15, hand: 0.8, boil: 0.2 })
  k.wax(spiral(cx, cy, HR - 4, 4.2, { inward: true, core: 0.12, start: 2.4, dir: -1 }), { color: C.butter, w: 22, p: 0.85, hand: 1.2, boil: 0.2 })
  k.wax(spiral(cx + 6, cy - 14, HR * 0.5, 2.6, { inward: true, core: 0.1, start: 4.1 }), { color: C.ivory, w: 18, p: 0.95, hand: 1, boil: 0.2 })
  const hz = cy + 30
  for (let i = 0; i < 7; i++) {
    const y = hz + 6 + i * 11
    const half = Math.sqrt(Math.max(0, HR * HR - (y - cy) * (y - cy))) - 4
    k.wax([[cx - half, y], [cx, y + (R() - 0.5) * 3], [cx + half, y]], { color: i % 3 === 0 ? C.lagoon : i % 3 === 1 ? C.butter : C.mist, w: 7, p: 0.75, hand: 0.6 })
  }
  k.wax([[cx - Math.sqrt(HR * HR - 900) + 4, hz], [cx + Math.sqrt(HR * HR - 900) - 4, hz]], { color: C.peach, w: 6, p: 0.8, hand: 0.4 })
  for (let i = 0; i < 26; i++) {
    const y = hz + 8 + Math.pow(R(), 1.2) * 76
    const half = Math.sqrt(Math.max(0, HR * HR - (y - cy) * (y - cy))) - 10
    const x = cx + (R() - 0.5) * Math.min(half * 2, 60 + (y - hz) * 1.4)
    k.pen([[x - 4, y], [x + 4 + R() * 6, y]], { ink: 'white', w: 3, p: 1, hand: 0 })
  }
  for (let i = 0; i < 12; i++) {
    const a = R() * TAU
    const d = Math.sqrt(R()) * (HR - 20)
    k.wax([[cx + Math.cos(a) * d - 4, cy + Math.sin(a) * d], [cx + Math.cos(a) * d + 4, cy + Math.sin(a) * d]], { color: C.marigold, w: 5, p: 0.6, hand: 0 })
  }
  for (const [x, len, lean] of [[-6, 120, 0.06], [22, 64, -0.04], [104, 92, 0.03], [136, 52, -0.05]]) {
    const top = [x, cy - Math.sqrt(Math.max(0, HR * HR - (x - cx) * (x - cx))) - 6]
    k.sway({ root: top, height: len, amp: 3 }, () => vine(k, top, len, { lean, color: C.pine, leaf: C.deep, pen: 'deep', leaves: Math.round(len / 18), s: 1.1 }))
  }
}

function front(S) {
  const { ink: k, rig } = S.puppet('front', { rho: 1.35 })
  k.boilPen = 0.35
  const R = rng('river-front')
  rig.bone('still', { parent: null })
  k.bind(rig.rigid('still'), () => {
    for (const side of [-1, 1]) {
      const f = (p) => [(p[0] - 40) * -side, p[1] + 26]
      const sys = [
        [[-700, 110], [-560, 120], [-470, 200], [-430, 330], 30, 12],
        [[-560, 136], [-520, 200], [-510, 270], [-526, 348], 16, 8],
        [[-640, 140], [-610, 230], [-600, 352], null, 18, 9],
        [[-470, 210], [-400, 240], [-360, 300], [-350, 340], 12, 6]
      ]
      for (const [a, b, c, d, w0, w1] of sys) {
        const path = spline((d ? [a, b, c, d] : [a, b, c]).map(f), false, 8)
        const end = path[path.length - 1]
        for (let i = 0; i < 3; i++) k.wax([[end[0] - 30, end[1] + 6 + i * 6], [end[0] + 30, end[1] + 6 + i * 6]], { color: i ? C.umber : C.bark, w: 5, p: 0.6 - i * 0.15, hand: 0.4 })
        const sh = root(k, path, w0, w1, { base: C.umber, tone: C.bark, toneP: 0.7, dark: C.bark, darkSide: side < 0 ? 'R' : 'L', lit: C.peach, litP: 0.7, pen: 'blue', penP: 0.55, both: true })
        k.hatch(sh.poly, { angle: 70 * side, gap: 6, p: 0.32, w: 2.1, ink: 'blue', len: 14, coverage: 0.45 })
        for (let i = 0; i < 4; i++) {
          const ox = end[0] + (R() - 0.5) * w0 * 0.8
          const oy = end[1] - 4 - R() * 10
          const bl = blob(ox, oy, 3 + R() * 2, 2.4 + R(), R, { n: 6, wob: 0.2 })
          coat(k, bl, { color: R() < 0.5 ? C.ivory : C.stone, w: 3 })
          k.pen(bl, { closed: true, ink: 'sepia', w: 1.8, p: 0.55 })
        }
        k.wax([[end[0] - 26, end[1] + 2], [end[0] + 26, end[1] + 2]], { color: C.ivory, w: 4, p: 0.85, hand: 0.4 })
        k.pen(arc(end[0], end[1] + 3, 30, 0.3, Math.PI - 0.3, 8, 7), { ink: 'light', w: 2, p: 0.5, hand: 0.4 })
      }
      for (let i = 0; i < 9; i++) {
        const x = -side * (236 + R() * 70)
        const y = 470 + R() * 90
        const h = 16 + R() * 26
        k.wax([[x, y + 4], [x + (R() - 0.5) * 4, y - h]], { color: C.bark, w: 4 + R() * 2, p: 0.95, hand: 0.4 })
        k.pen([[x - 2, y + 2], [x - 2 + (R() - 0.5) * 4, y - h]], { ink: 'blue', w: 2, p: 0.5, hand: 0.4 })
        k.wax([[x - 10, y + 5], [x + 10, y + 5]], { color: R() < 0.5 ? C.ivory : C.lagoon, w: 3.4, p: 0.8, hand: 0.3 })
      }
    }
    const floats = [[-150, 420, 0.2], [120, 470, -0.5], [-40, 540, 0.9], [210, 590, 0.3], [-230, 640, -0.2], [60, 690, 1.4], [330, 520, -1]]
    floats.forEach(([x, y, a], i) => {
      if (i % 3 === 2) {
        k.at({ x, y, rot: a * 0.2 }, () => {
          k.wax([[0, 4], [0, -26]], { color: C.moss, w: 6, p: 1, hand: 0.3 })
          k.wax([[0, -26], [1, -34]], { color: C.umber, w: 5, p: 1, hand: 0.2 })
          k.pen([[-3, 4], [-3, -26], [-2, -34]], { ink: 'blue', w: 2, p: 0.55, hand: 0.3 })
          k.wax([[-12, 5], [12, 5]], { color: C.ivory, w: 3.4, p: 0.85, hand: 0.3 })
        })
      } else {
        k.at({ x, y, rot: a }, () => {
          const lf = [[-12, 0], [-6, -4], [4, -4.5], [12, 0], [4, 4], [-6, 3.6]]
          coat(k, dense(lf, true, 3), { color: i % 2 ? C.marigold : C.moss, w: 4 })
          k.pen(dense(lf, true, 3), { closed: true, ink: 'blue', w: 1.9, p: 0.55 })
          k.pen([[-11, 0], [11, 0]], { ink: 'blue', w: 1.6, p: 0.4, hand: 0.2 })
        })
        k.wax(arc(x, y + 4, 18, 0.3, Math.PI - 0.3, 6, 4), { color: C.ivory, w: 3, p: 0.6, hand: 0.3 })
      }
    })
  })
  const skip = [[-492, 276, 1], [496, 278, -1], [-268, 470, 1]]
  skip.forEach(([x, y, f], i) => {
    rig.bone(`m${i}`, { at: [x, y] })
    k.bind(rig.rigid(`m${i}`), () => mudskipper(k, x, y, f))
  })
  return { rig, skip }
}

function mudskipper(k, x, y, f) {
  k.at({ x, y, flip: f < 0 }, () => {
    const body = dense([[-14, 0], [-6, -5], [6, -7], [13, -6], [16, -2], [12, 1], [0, 2]], true, 3)
    coat(k, body, { color: C.sand, w: 4 })
    tint(k, body, C.umber, { w: 4, p: 0.7, angle: 20 })
    k.wax([[-14, 0], [-20, -4], [-20, 3]], { color: C.umber, w: 3.4, p: 1, hand: 0.2 })
    k.wax([[2, 0], [6, 5]], { color: C.umber, w: 3, p: 1, hand: 0.2 })
    for (const [dx, dy] of [[-4, -3], [2, -4], [-8, -2]]) k.dot(dx, dy, 1, { ink: 'blue' })
    k.pen(body, { closed: true, ink: 'blue', w: 2, p: 0.6 })
    k.wax([[-4, -6], [-1, -10], [3, -8]], { color: C.dusk, w: 2.6, p: 0.9, hand: 0.2 })
    coat(k, ellipse(10, -8, 3, 3, 8), { color: '#FFFDF5', w: 2.4 })
    k.dot(11, -8.4, 1.3, { ink: 'night' })
    k.pen(ellipse(10, -8, 3, 3, 8), { closed: true, ink: 'blue', w: 1.8, p: 0.6 })
  })
}

function life(S, act, spino) {
  S.live('life', { rho: 1.12 }, (k, t) => {
    const u = cyc(t)
    const R = rng('life')
    for (let i = 0; i < 2; i++) {
      const age = ((t + i * 2.2) % 4.4)
      rings(k, -40, SWL + 2, age, { n: 1, life: 3.4, v: 16, r0: 30, p: 0.5, sq: 0.18, a0: 0.2, a1: Math.PI - 0.2, seed: 10 + i * 5 })
    }
    rings(k, -250, SWL + 4, (t % 5.2), { n: 1, life: 4, v: 14, r0: 120, p: 0.4, sq: 0.12, a0: 0.3, a1: Math.PI - 0.3, seed: 30 })
    if (act.sub) {
      const below = clipY(act.sub, SWL + 1, 'below')
      if (below.length > 2) {
        k.scribble(below, { color: C.lagoon, w: 8, p: 1.1, angle: 4, register: 0, gap: 3.6, rows: 30, seed: 80, boil: 0.3 })
        k.scribble(below, { color: C.teal, w: 6, p: 0.6, angle: -4, register: 0.2, seed: 81, boil: 0.3 })
        for (let i = 0; i < 4; i++) {
          const y = SWL + 4 + i * 6
          k.pen([[act.E[0] - 30 + i * 4, y], [act.E[0] + 26 - i * 3, y]], { ink: 'light', w: 2, p: 0.5, hand: 0.4, seed: 82 + i })
        }
      }
    }
    const sa = u - STRIKE - 0.13
    if (sa > 0 && sa < 2.2) crown(k, t, act.E[0], act.E[1], sa, 100)
    if (sa > 0.2) rings(k, act.E[0], act.E[1] + 4, sa - 0.2, { n: 4, gap: 0.45, life: 3.6, v: 70, r0: 70, p: 0.8, sq: 0.2, seed: 160 })
    if (act.trail.length) trail(k, act.trail, 260)
    const la = u - (STRIKE + 0.3 + 1.45)
    if (la > 0 && la < 2.2) {
      const up = ease.out(win(la, 0, 0.3))
      const fade = 1 - smooth(0.6, 1.2, la)
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI
        const h = 46 * up * (0.6 + 0.5 * rng('land', i)())
        const bx = LAND[0] + Math.cos(a) * 22
        k.wax([[bx, LAND[1]], [bx + Math.cos(a) * h * 0.4, LAND[1] - h]], { color: C.ivory, w: 6, p: fade, hand: 0.3, seed: 200 + i, boil: 0.4 })
      }
      rings(k, LAND[0], LAND[1] + 2, la, { n: 3, gap: 0.4, life: 2.2, v: 40, r0: 22, p: 0.7, seed: 220 })
    }
    if (act.weed > 0) weed(k, act.mouth, act.sway, act.loose, 300)
    puff(k, act.nose[0], act.nose[1], u - 9.5, 400)
    if (act.poke >= 0) puff(k, act.nose[0], act.nose[1], act.poke, 450)
    TURTLES.forEach(([x, y, s], i) => {
      const pa = u - PLOP[i] - 0.25
      if (pa > 0 && pa < 1.2) {
        const g = ease.out(win(pa, 0, 0.25))
        const fade = 1 - smooth(0.4, 0.9, pa)
        for (let j = 0; j < 5; j++) {
          const spread = (j - 2) * (8 + 6 * s) * Math.min(1, pa / 0.7)
          const q = Math.min(1, pa / 0.75)
          const hgt = (14 + 10 * s) * (1 - Math.abs(j - 2) * 0.22)
          k.dot(x - 6 * s + spread, y - 10 - hgt * 4 * q * (1 - q), 2.2 + 0.6 * s, { tool: 'wax', color: C.ivory, p: 1.1 * fade, seed: 500 + i * 10 + j })
        }
        k.wax(arc(x - 6, y - 10, 12 * s * (1 + pa), Math.PI + 0.3, TAU - 0.3, 8, 4 * s), { color: C.ivory, w: 4, p: fade, hand: 0.3, seed: 560 + i, boil: 0.3 })
      }
    })
    BANK.crocs.forEach(([x, y, s], i) => {
      const ca = u - SLIDE[i] - 0.55
      if (ca > 0 && ca < 3.2) {
        const ex = x - 80 * s
        rings(k, ex, BANK.wl + 6, ca, { n: 2, gap: 0.5, life: 2, v: 26, r0: 16, p: 0.7, seed: 600 + i * 10 })
        const sw = ca - 0.6
        if (sw > 0) {
          const fade = 1 - smooth(1.8, 2.6, sw)
          const hx = ex - 18 * sw
          const hy = BANK.wl + 14 + 4 * sw
          k.wax([[hx - 6, hy], [hx + 6, hy]], { color: C.pine, w: 5, p: fade, hand: 0.2, seed: 620 + i })
          k.dot(hx + 4, hy - 2, 1.6, { ink: 'night', seed: 630 + i })
          k.wax([[hx + 20, hy - 1], [hx + 28, hy - 1]], { color: C.pine, w: 4, p: fade, hand: 0.2, seed: 640 + i })
          k.pen([[hx - 8, hy + 2], [hx + 30, hy + 10]], { ink: 'light', w: 2, p: 0.6 * fade, seed: 650 + i })
          k.pen([[hx - 8, hy + 2], [hx + 30, hy - 5]], { ink: 'light', w: 2, p: 0.6 * fade, seed: 660 + i })
        }
      }
    })
    fishJump(k, -128, 286, u - 2.4, false, 700)
    fishJump(k, 330, 318, u - 12.3, true, 720)
  })
}

export default {
  id: 'river',
  ma: 97,
  ratio: 6,
  center: [0, 0],
  alt: 'A hot late afternoon in a mangrove river, 97 million years ago. A Spinosaurus with a great orange sail stands belly-deep and perfectly still, watching a giant sawfish in the water below it. It strikes, the sawfish leaps clear over a log of basking turtles, which plop into the water one by one, and the Spinosaurus comes up with a mouthful of weed. Behind it the river runs out through a round arch of mangrove roots to the bright open sea.',
  portal: { at: AT, hole },
  build(S) {
    const act = { E: [53, SWL + 2], shadow: [80, 200], mouth: [0, 0], nose: [0, 0], weed: 0, sway: 0, loose: 0, sub: null, poke: -1, trail: [] }
    sky(S)
    farBank(S)
    river(S)
    wall(S)
    shimmer(S, act)
    S.portal()
    veil(S)
    rim(S)
    const crocs = crocBank(S, 'crocs', { rho: 1.04, top: BANK.top, wl: BANK.wl, crocs: BANK.crocs })
    const log = turtleLog(S, 'turtles', { rho: 1.08, a: LOG.a, b: LOG.b, th: LOG.th, turtles: TURTLES })
    const saw = sawfish(S, 'sawfish', { s: 0.85, rho: 1.12 })
    const spino = spinosaurus(S, 'spino', { s: SP.s, rho: 1.12 })
    life(S, act, spino)
    const fly = dragonfly(S, 'dragonfly', { rho: 1.12, s: 0.7 })
    const fr = front(S)
    const sailTip = [30, -196]
    S.tick((t, env) => {
      const tt = Math.floor(t * 12) / 12
      const u = cyc(tt)
      const q = spinoAt(u)
      const r = spino.rig
      r.place({ x: SP.x, y: SP.y })
      r.set('body', { tx: q.tx, ty: q.ty + 0.6 * Math.sin(tt * 1.3), rot: q.rot })
      let hd = q.hd
      if (u > 6.08 && u < 6.8) hd += 0.05 * Math.sin(tt * 15)
      const pk = env.poke
      act.poke = pk && pk.age >= 0 && pk.age < 0.9 && Math.hypot(pk.x + 120, pk.y - 70) < 190 ? pk.age : -1
      if (act.poke >= 0) hd -= 0.14 * Math.sin(Math.PI * Math.min(1, act.poke / 0.6))
      const pokeLog = pk && pk.age >= 0 && pk.age < 1.8 && Math.hypot(pk.x - 200, pk.y - 236) < 150 ? pk.age : -1
      const seen = smooth(0.02, 0.14, env.f ?? 0)
      const sh = win(u, 8.5, 9.35)
      if (sh > 0 && sh < 1) hd += 0.26 * Math.sin(sh * TAU * 2.5) * Math.sin(Math.PI * sh)
      r.set('back2', { rot: q.b2 })
      r.set('back3', { rot: q.b3 })
      r.set('back4', { rot: q.b4 })
      r.set('head', { rot: hd })
      let jaw = q.jaw
      if (u > 6.8 && u < 9.1) jaw = 0.06
      if (u >= 9.1 && u < 9.5) jaw = 0.3 * Math.sin(Math.PI * win(u, 9.1, 9.5))
      r.set('jaw', { rot: jaw })
      r.set('armN', { rot: q.arm })
      r.set('foreN', { rot: -q.arm * 1.6 })
      r.set('armF', { rot: q.arm * 0.8 })
      r.set('foreF', { rot: -q.arm * 1.4 })
      const swing = smooth(5.9, 6.2, u) * (1 - smooth(7.5, 9, u))
      wave(r, spino.tail, tt, { amp: 0.004 + 0.03 * swing, speed: 1.2 + 4 * swing, lag: 0.6, bias: -0.02 * swing })
      r.solve()
      if (u < 5.9) spino.look.look(act.shadow[0] - spino.headAt([24, -12])[0], act.shadow[1] - spino.headAt([24, -12])[1])
      else if (u < 9.5) spino.look.look(40, 120)
      else spino.look.look(60, 40)
      const bl = Math.max(blinkAt(tt, 5.3, 2), u > 7.7 && u < 8.4 ? Math.sin(Math.PI * win(u, 7.8, 8.05)) : 0)
      spino.look.blink(Math.max(0.3, bl))
      if (u >= 6.08 && u < 6.17) {
        const a = spino.headAt([40, 0])
        const b = spino.tip()
        const k2 = clamp((SWL - a[1]) / (b[1] - a[1] || 1))
        act.E = [lerp(a[0], b[0], k2), SWL + 2]
      }
      act.sub = u > 6.0 && u < 6.95 ? [[30, -22], [54, -15], [84, -9], [110, -8], [124, 0]].map((p) => spino.headAt(p)).concat([[118, 14], [100, 14], [76, 16], [50, 19], [26, 23]].map((p) => spino.jawAt(p))) : null
      act.mouth = spino.mouth()
      act.nose = spino.nose()
      act.weed = u > 6.8 && u < 9.7 ? 1 : 0
      act.loose = clamp((u - 9.2) / 0.5)
      act.sway = hd * 3 + (u - 6.8) * 0.5
      const D = 1.45
      const arcAt = (ft) => {
        const k1 = ft / D
        const x0 = act.E[0] + 20
        const y0 = act.E[1] - 4
        const H = 200
        return {
          x: lerp(x0, LAND[0], k1),
          y: lerp(y0, LAND[1], k1) - H * 4 * k1 * (1 - k1),
          rot: Math.atan2(LAND[1] - y0 - H * 4 * (1 - 2 * k1), LAND[0] - x0)
        }
      }
      const fa = u - STRIKE - 0.3
      act.trail = []
      if (fa > 0 && fa < D) {
        const q2 = arcAt(fa)
        saw.pose(tt, { x: q2.x, y: q2.y, rot: q2.rot, thrash: 1 })
        for (let i = 1; i <= 8; i++) {
          const back = fa - i * 0.06
          if (back <= 0.05) break
          const q3 = arcAt(back)
          act.trail.push([q3.x - Math.cos(q3.rot) * 60, q3.y - Math.sin(q3.rot) * 60, i * 0.06])
        }
      } else saw.pose(tt, { x: 5000, y: 0 })
      log.spots.forEach(([x, y, s], i) => {
        const pa = win(u, PLOP[i], PLOP[i] + 0.3)
        const ba = win(u, BACK[i], BACK[i] + 0.9)
        let tx = 0
        let ty = 0
        let rot = 0
        if (u >= PLOP[i] && u < BACK[i]) {
          rot = -0.9 * ease.in(pa)
          tx = -6 * pa
          ty = 34 * ease.in(pa)
          if (pa >= 1) tx = 5000
        } else if (u >= BACK[i] && ba < 1) {
          ty = 30 * (1 - ease.out(ba))
          rot = 0.25 * Math.sin(Math.PI * ba)
          tx = 4 * (1 - ba)
        }
        log.rig.set(`t${i}`, { tx, ty, rot })
        let h = 0.05 * Math.sin(tt * 0.7 + i * 2)
        if (i === 3 && u > PLOP[2] + 0.3 && u < PLOP[3]) {
          const w = u - PLOP[2] - 0.3
          h = w < 0.5 ? -0.55 * ease.sine(w / 0.5) : w < 0.9 ? -0.55 : w < 1.1 ? lerp(-0.55, 0.3, ease.sine((w - 0.9) / 0.2)) : w < 1.3 ? lerp(0.3, -0.3, ease.sine((w - 1.1) / 0.2)) : -0.3 * (1 - ease.sine(Math.min(1, (w - 1.3) / 0.3)))
        }
        if (i === 3) h -= 0.45 * seen
        const duck = pokeLog >= 0 ? Math.sin(Math.PI * Math.min(1, pokeLog / 1.8)) : 0
        log.rig.set(`h${i}`, { rot: h * (1 - duck), tx: 7 * s * duck })
      })
      BANK.crocs.forEach(([x, y, s], i) => {
        const sa = win(u, SLIDE[i], SLIDE[i] + 0.9)
        const ha = win(u, HAUL[i], HAUL[i] + 2.2)
        let k1 = 0
        if (u >= SLIDE[i] && u < HAUL[i]) k1 = ease.in(sa)
        else if (u >= HAUL[i] && ha < 1) k1 = 1 - ease.sine(ha)
        const tx = -34 * k1
        const ty = 52 * k1
        crocs.rig.set(`c${i}`, { tx: k1 >= 1 ? 5000 : tx, ty, rot: 0.12 * k1, sx: -1 })
      })
      const perch = r.point('back0', sailTip)
      const air = smooth(5.95, 6.25, u) * (1 - smooth(10.2, 10.8, u))
      const fa2 = (u - 5.95) * 1.3
      const fx = perch[0] + air * (Math.sin(fa2) * 70 + 20)
      const fy = perch[1] - 4 - air * (60 + Math.sin(fa2 * 2) * 22)
      const beat = Math.floor(tt * 12) % 2
      fly.rig.place({ x: fx, y: fy, flip: air > 0.1 ? Math.cos(fa2) < 0 : true, rot: lerp(0.08, 0.1 * Math.sin(fa2 * 2), air) })
      if (air > 0.05) {
        fly.rig.set('wingA', { sy: beat ? 1 : 0.35, rot: beat ? 0.1 : -0.1 })
        fly.rig.set('wingB', { sy: beat ? 0.4 : 1, rot: beat ? -0.1 : 0.12 })
      } else {
        const fl = Math.sin(tt * 0.8) > 0.97 ? 0.12 : 0
        fly.rig.set('wingA', { sy: 1, rot: 0.04 + fl })
        fly.rig.set('wingB', { sy: 1, rot: -0.04 - fl })
      }
      fr.skip.forEach(([x, y, f], i) => {
        const ha = win(cyc(tt + i * 5.5), 3, 3.5)
        const hop = Math.sin(Math.PI * ha)
        fr.rig.set(`m${i}`, { tx: f * 14 * ha, ty: -16 * hop })
      })
    })
  }
}
