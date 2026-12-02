import { C } from './palette.js'
import { rng, TAU, clamp, lerp } from '../engine/rng.js'
import { dense, spline, ellipse, arc, inside, bbox } from '../engine/geom.js'
import { coat, tint } from './beast.js'
import { spiral } from './paint.js'
import { bough, spray } from './feather-ginkgo.js'

const DEG = 180 / Math.PI
const WHITE = '#FFFDF5'

const CULMEN = [[-232, 48], [-222, 38], [-196, 25], [-160, 9], [-126, -10], [-100, -32], [-80, -60], [-56, -92], [-20, -116], [24, -126], [70, -122], [112, -104], [142, -72], [158, -34], [160, 8]]
const MOUTH = [[-231, 52], [-200, 57], [-160, 63], [-120, 69], [-84, 75], [-58, 79], [-40, 78], [-30, 72]]
const UNDER = [[-232, 48], [-228, 58], [-204, 66], [-168, 74], [-128, 84], [-88, 95], [-48, 106], [-8, 116], [34, 124], [70, 126], [92, 118]]
const HEADU = [...CULMEN, [152, 52], [128, 92], [92, 116], [60, 110], [30, 98], [-6, 86], [-26, 79], ...MOUTH.slice(0, 7).reverse()]
const JAW = [...MOUTH.slice(0, 7), [-26, 79], [-6, 86], [30, 98], [60, 110], [92, 116], ...UNDER.slice(0, 10).reverse().slice(0, 9)]
const JAW_SKIN = [...MOUTH.slice(0, 6), [-56, 104], [-88, 95], [-128, 84], [-168, 74], [-204, 66], [-228, 58]]
const GAPE = [[-230, 53], [-200, 58], [-160, 64], [-120, 70], [-84, 76], [-58, 80], [-40, 79], [-28, 76], [-34, 90], [-84, 90], [-120, 86], [-160, 80], [-200, 72], [-226, 62]]
const UPPER_SKIN = [[-232, 48], [-222, 38], [-196, 25], [-160, 9], [-146, 2], [-140, 22], [-126, 42], [-108, 58], [-86, 70], [-70, 76], [-84, 75], [-120, 69], [-160, 63], [-200, 57], [-231, 52]]
const MASK = [[-150, 4], [-126, -10], [-100, -32], [-80, -60], [-56, -90], [0, -102], [60, -102], [110, -82], [140, -40], [148, 10], [130, 60], [96, 84], [40, 92], [-20, 84], [-70, 74], [-104, 56], [-130, 32]]
const CROWN = [[-100, -32], [-80, -60], [-56, -92], [-20, -116], [24, -126], [70, -122], [112, -104], [142, -72], [158, -34], [138, -48], [108, -80], [66, -100], [24, -106], [-16, -100], [-50, -78], [-74, -52], [-92, -26]]
const CHEEK = [[-70, 74], [-30, 84], [10, 92], [50, 92], [90, 80], [126, 62], [120, 96], [88, 114], [44, 120], [-4, 112], [-48, 102], [-70, 88]]
const TORSO = [[160, 8], [170, 52], [186, 96], [214, 136], [254, 170], [288, 206], [306, 248], [298, 290], [256, 322], [196, 344], [134, 350], [80, 332], [40, 296], [22, 248], [28, 200], [48, 160], [70, 126], [110, 112], [140, 70]]
const WING = [[34, 196], [54, 170], [92, 150], [146, 142], [200, 150], [246, 174], [284, 206], [322, 246], [360, 288], [398, 328], [360, 332], [320, 324], [280, 312], [236, 296], [176, 278], [122, 260], [78, 240], [48, 220]]
const THIGH = [[112, 318], [150, 300], [196, 312], [210, 346], [192, 372], [152, 378], [120, 362]]
const TAILJ = [[288, 268], [350, 294], [420, 316], [496, 332], [576, 344], [660, 356], [744, 368]]
const WRIST = [36, 198]
const PERCH = [[-836, 500], [-496, 466], [-156, 436], [150, 412], [404, 402], [684, 404], [884, 414]]

function vane(b, a, L, W, k = 1) {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const M = (u, v) => [b[0] + u * c - v * s, b[1] + u * s + v * c]
  const h = W / 2
  const tc = L - h * k
  const tip = []
  for (let i = 0; i <= 8; i++) {
    const t = -Math.PI / 2 + (i / 8) * Math.PI
    tip.push(M(tc + Math.cos(t) * h * k, Math.sin(t) * h))
  }
  return { poly: [M(0, -h * 0.62), ...tip, M(0, h * 0.62)], tip, M, h, tc, L, a }
}

export function contourFeather(ink, b, a, L, W, q = {}) {
  const F = vane(b, a, L, W, q.k ?? 1)
  coat(ink, F.poly, { color: q.color, w: clamp(W * 0.42, 3.4, 12), angle: a * DEG + 80, inset: 0.6, boil: q.boil })
  if (q.tone) tint(ink, F.poly, q.tone, { w: clamp(W * 0.3, 3, 9), p: q.tp ?? 0.6, angle: a * DEG + 40, register: 0, coverage: 0.8 })
  if (q.fringe) ink.wax(F.tip.slice(1, -1), { color: q.fringe, w: q.fw ?? clamp(W * 0.12, 2.4, 4), p: q.fp ?? 0.9, hand: 0.4 })
  if (q.bar) {
    const bar = []
    for (let i = 0; i <= 6; i++) {
      const t = -1.05 + (i / 6) * 2.1
      bar.push(F.M(F.tc - F.h * 0.35 * (q.k ?? 1) + Math.cos(t) * F.h * 0.6, Math.sin(t) * F.h * 0.62))
    }
    ink.wax(bar, { color: q.bar, w: q.bw ?? clamp(W * 0.17, 2.4, 6), p: 1.1, hand: 0.3 })
  }
  if (q.shadow) ink.wax(F.tip.slice(3, 9).map((p) => [p[0] + Math.cos(a) * 2.5 - Math.sin(a) * 1.5, p[1] + Math.sin(a) * 2.5 + Math.cos(a) * 1.5]), { color: q.shadow, w: q.sw ?? 3, p: q.shp ?? 0.7, hand: 0.4 })
  if (q.shaft) ink.pen([F.M(L * 0.06, 0), F.M(L * 0.4, 0.4), F.M(L * 0.78, 0)], { ink: q.shaft, w: 2, p: q.sp ?? 0.35, hand: 0.3 })
  if (q.line) ink.pen(q.half ? F.tip.slice(2, 8) : F.tip, { ink: q.line, w: q.lw ?? 2.2, p: q.lp ?? 0.5, hand: 0.4 })
  if (q.barbs) {
    for (const side of [-1, 1]) {
      const p0 = F.M(L * 0.55, side * F.h * 0.2)
      const p1 = F.M(L * 0.72, side * F.h * 0.85)
      ink.pen([p0, p1], { ink: q.barbs, w: 1.9, p: 0.36, hand: 0.2 })
    }
  }
  return F
}

function blade(base, tip, w, o = {}) {
  const dx = tip[0] - base[0]
  const dy = tip[1] - base[1]
  const L = Math.hypot(dx, dy) || 1
  const ux = dx / L
  const uy = dy / L
  const nx = -uy
  const ny = ux
  const bend = (o.bend ?? 0) * L
  const prof = o.prof ?? [
    [0, 0.5],
    [0.16, 0.86],
    [0.45, 1],
    [0.74, 0.96],
    [0.9, 0.7],
    [0.98, 0.32],
    [1, 0.04]
  ]
  const c = (t) => [base[0] + ux * L * t + nx * bend * Math.sin(Math.PI * t), base[1] + uy * L * t + ny * bend * Math.sin(Math.PI * t)]
  const a = []
  const b = []
  for (const [t, k] of prof) {
    const p = c(t)
    a.push([p[0] + nx * w * 0.5 * k, p[1] + ny * w * 0.5 * k])
    b.push([p[0] - nx * w * 0.5 * k, p[1] - ny * w * 0.5 * k])
  }
  const sa = spline(a, false, 5)
  const sb = spline(b, false, 5)
  return { poly: [...sa, ...sb.slice().reverse()], a: sa, b: sb, c, n: [nx, ny], u: [ux, uy], L, dir: Math.atan2(uy, ux) * DEG }
}

export function plume(ink, base, tip, w, o = {}) {
  const F = blade(base, tip, w, o)
  const cw = clamp(w * 0.36, 3.4, 13)
  coat(ink, F.poly, { color: o.color ?? C.navy, w: cw, angle: F.dir + (o.turn ?? 12), inset: cw * 0.22 })
  if (o.shade) {
    const mid = [0, 0.25, 0.5, 0.75, 1].map((t) => F.c(t))
    tint(ink, [...(o.flipShade ? F.a : F.b), ...mid.reverse()], o.shade, { w: clamp(w * 0.26, 3, 9), p: o.sp ?? 0.75, angle: F.dir - 12, register: 0.1 })
  }
  for (const [t, col, bw] of o.bars ?? []) {
    const p = F.c(t)
    const q = F.c(t + 0.05)
    const k = 0.44 * Math.sin(Math.PI * clamp(0.12 + t * 0.82))
    ink.wax([[p[0] + F.n[0] * w * k, p[1] + F.n[1] * w * k], q, [p[0] - F.n[0] * w * k, p[1] - F.n[1] * w * k]], { color: col, w: bw, p: 1.1, hand: 0.4 })
  }
  if (o.edge) ink.wax((o.edgeB ? F.b : F.a).slice(1, -1), { color: o.edge, w: o.ew ?? 3, p: o.ep ?? 0.8, hand: 0.5 })
  if (o.line) {
    if (o.lineA !== false) ink.pen(F.a, { ink: o.line, w: o.lw ?? 2.4, p: o.lp ?? 0.6, hand: 0.5 })
    if (o.lineB !== false) ink.pen(F.b.slice(Math.floor(F.b.length * (o.cut ?? 0.3))), { ink: o.line, w: o.lw ?? 2.4, p: (o.lp ?? 0.6) * 0.9, hand: 0.5 })
  }
  if (o.shaft) ink.pen([F.c(0.04), F.c(0.5), F.c(0.94)], { ink: o.shaft, w: 2.1, p: o.shp ?? 0.5, hand: 0.4 })
  if (o.barbs) {
    for (let i = 0; i < o.barbs; i++) {
      const t = 0.3 + (0.6 * (i + 0.5)) / o.barbs
      const p = F.c(t)
      const side = i % 2 ? 1 : -1
      const k = 0.36 * side
      ink.pen([p, [p[0] + F.n[0] * w * k + F.u[0] * w * 0.3, p[1] + F.n[1] * w * k + F.u[1] * w * 0.3]], { ink: o.barbInk ?? o.line ?? 'night', w: 2, p: 0.34, hand: 0.2 })
    }
  }
  return F
}

function grid(poly, gx, gy, R) {
  const bb = bbox(poly)
  const out = []
  let j = 0
  for (let y = bb[1] - gy * 0.5; y <= bb[3] + gy * 0.5; y += gy) {
    for (let x = bb[0] - gx * 0.5 + (j % 2 ? gx * 0.5 : 0); x <= bb[2] + gx * 0.5; x += gx) {
      const px = x + (R() - 0.5) * gx * 0.45
      const py = y + (R() - 0.5) * gy * 0.45
      if (inside(poly, px, py)) out.push([px, py])
    }
    j++
  }
  return out
}

const at01 = (pts, u) => {
  const f = clamp(u) * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(f))
  const t = f - i
  return [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)]
}
const dirAt = (pts, u) => {
  const a = at01(pts, u - 0.01)
  const b = at01(pts, u + 0.01)
  return Math.atan2(b[1] - a[1], b[0] - a[0])
}

export function archie(S, o = {}) {
  const at = o.at ?? [0, 0]
  const r = o.r ?? 70
  const P = (p) => [at[0] + p[0], at[1] + p[1]]
  const PP = (pts) => pts.map(P)
  const D = (pts, step = 6) => dense(PP(pts), true, step)
  const path = (pts, step = 7) => spline(PP(pts), false, step)
  const { ink, rig, layer } = S.puppet(o.name ?? 'archie', { rho: 1 })
  ink.boilPen = 0.3
  ink.boilWax = 0.14
  const R = rng('archie')
  const jit = (v = 1) => (R() - 0.5) * v
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: 2.8, p: 0.64, ...q })
  const sorted = (pts, key) => pts.sort((a, b) => key(b) - key(a))

  rig.bone('still', { at: P([0, 400]), parent: null })
  rig.bone('chest', { at: P([90, 110]) })
  rig.bone('tail0', { parent: 'chest', at: P(TAILJ[0]), tip: P(TAILJ[3]) })
  rig.bone('tail1', { parent: 'tail0', at: P(TAILJ[3]), tip: P(TAILJ[6]) })
  rig.bone('wing', { parent: 'chest', at: P([150, 150]) })
  rig.bone('hand', { parent: 'wing', at: P(WRIST) })
  rig.bone('f1', { parent: 'hand', at: P([28, 204]) })
  rig.bone('f2', { parent: 'hand', at: P([36, 210]) })
  rig.bone('f3', { parent: 'hand', at: P([44, 214]) })
  rig.bone('throat', { at: P([60, 120]) })
  rig.bone('jaw', { at: P([40, 96]) })
  rig.bone('crest', { at: P([100, -96]) })
  rig.bone('brow', { at: P([0, -100]) })

  const perch = PP(PERCH)
  ink.bind(rig.rigid('still'), () => {
    const line = bough(ink, perch, 24, 60, { bark: 0.6, seg: 4, step: 12 })
    for (let i = 0; i < 30; i++) {
      const p = at01(line, R())
      if (Math.abs(p[0] - P([150, 0])[0]) < 90) continue
      const len = 30 + R() * 60
      ink.wax([[p[0] - len / 2, p[1] + jit(26)], [p[0] + len / 2, p[1] + jit(26) - len * 0.06]], { color: R() < 0.4 ? C.clay : R() < 0.5 ? C.bark : C.sand, w: 4 + R() * 4, p: 0.5, hand: 0.6 })
    }
    for (const [x, a, n, size] of [[-700, 1.9, 4, 74], [-560, -1.4, 3, 60], [-380, 1.5, 4, 70], [-250, -1.2, 3, 56], [-150, 1.7, 4, 66], [-20, 1.3, 3, 58], [330, 1.6, 4, 64], [560, 1.7, 4, 70], [760, -1.5, 4, 66]]) {
      const u = (x - PERCH[0][0]) / (PERCH[PERCH.length - 1][0] - PERCH[0][0])
      const p = at01(line, u)
      ink.wax([[p[0], p[1] + (a > 0 ? 8 : -8)], [p[0] + 4, p[1] + (a > 0 ? 18 : -18)]], { color: C.umber, w: 7, p: 1, hand: 0.2 })
      spray(ink, p[0] + 4, p[1] + (a > 0 ? 18 : -18), { n, ang: a, size, veins: 5, line: 'blue', spread: 2.1, amp: 5 })
    }
    ink.hatch(PP([[60, 396], [300, 392], [300, 420], [60, 430]]), { angle: 64, gap: 6, p: 0.42, w: 2.2, ink: 'night', len: 26, coverage: 0.85 })
  })

  const toe = (pts, far) => {
    const t = path(pts, 4)
    ink.wax(t, { color: far ? C.clay : C.sand, w: 9, p: 1.15, hand: 0.3 })
    if (!far) ink.wax(t.slice(1), { color: C.peach, w: 4, p: 0.6, hand: 0.3 })
    pen(t.map((p) => [p[0], p[1] - 4.5]), { w: 2.3, p: far ? 0.4 : 0.6, ink: far ? 'sepia' : 'blue' })
    pen(t.map((p) => [p[0], p[1] + 4.5]), { w: 2.3, p: far ? 0.36 : 0.55, ink: far ? 'sepia' : 'blue' })
    for (let i = 1; i < 4; i++) {
      const q = at01(t, i / 4.2)
      pen([[q[0] - 1, q[1] - 4], [q[0] + 1, q[1] + 4]], { w: 2, p: 0.34, hand: 0.2 })
    }
    const e = t[t.length - 1]
    const d = Math.atan2(e[1] - t[t.length - 3][1], e[0] - t[t.length - 3][0])
    const claw = [e, [e[0] + Math.cos(d) * 8, e[1] + Math.sin(d) * 8 + 3], [e[0] + Math.cos(d) * 11, e[1] + Math.sin(d) * 11 + 12]]
    ink.wax(claw, { color: C.black, w: 6, p: 1.15, hand: 0.2 })
    pen(claw, { ink: 'night', w: 2.2, p: 0.8, hand: 0.2 })
  }
  ink.bind(rig.rigid('still'), () => {
    toe([[196, 382], [178, 388], [164, 398]], true)
    toe([[200, 384], [214, 390], [224, 402]], true)
  })

  const tailBind = rig.along(PP([TAILJ[0], TAILJ[3], TAILJ[6]]), ['tail0', 'tail1'], 0.4)
  ink.bind(tailBind, () => {
    const spine = path(TAILJ, 10)
    const n = 15
    for (let i = n - 1; i >= 0; i--) {
      const u = 0.06 + (0.94 * i) / (n - 1)
      const p = at01(spine, u)
      const d = dirAt(spine, u)
      const len = 80 + 46 * Math.sin(Math.PI * clamp(u * 0.9 + 0.1)) + 14 * u
      for (const side of [-1, 1]) {
        const a = d + side * (0.74 - 0.24 * u)
        plume(ink, [p[0] + Math.cos(a) * 4, p[1] + Math.sin(a) * 4], [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len], 30 - 4 * u, {
          color: (i + (side > 0 ? 1 : 0)) % 2 ? C.navy : C.black,
          shade: side > 0 ? C.black : null,
          bars: [[0.48, C.ivory, 4.5], [0.78, C.ivory, 5.5]],
          edge: side < 0 ? C.dusk : C.slate,
          ew: 2.6,
          line: 'night',
          lp: 0.45,
          lineB: false,
          shaft: 'light',
          shp: 0.4
        })
      }
    }
    ink.wax(spine.slice(0, -2), { color: C.black, w: 9, p: 1.1, hand: 0.4 })
    ink.wax(spine.slice(1, -3).map((q) => [q[0], q[1] - 2]), { color: C.dusk, w: 3, p: 0.8, hand: 0.4 })
    for (let i = 1; i < 16; i++) {
      const q = at01(spine, i / 16.5)
      const d = dirAt(spine, i / 16.5) + Math.PI / 2
      pen([[q[0] - Math.cos(d) * 5, q[1] - Math.sin(d) * 5], [q[0] + Math.cos(d) * 5, q[1] + Math.sin(d) * 5]], { ink: 'white', w: 2, p: 0.34, hand: 0.2 })
    }
  })

  const torso = D(TORSO, 8)
  const F0 = [70, 10]
  const tdist = (p) => Math.hypot(p[0] - F0[0], p[1] - F0[1])
  ink.bind(rig.rigid('chest'), () => {
    coat(ink, torso, { color: C.dusk, w: 26, angle: 50 })
    tint(ink, D([[214, 136], [254, 170], [288, 206], [306, 248], [298, 290], [256, 322], [210, 300], [190, 230], [170, 170]], 8), C.navy, { w: 18, p: 0.8, angle: 30 })
    tint(ink, D([[40, 160], [80, 140], [90, 200], [70, 290], [40, 296], [22, 248], [28, 200]], 8), C.dusk, { w: 14, p: 0.7, angle: 70 })
    const tpoly = PP(TORSO)
    let ri = 0
    for (let d = 384; d > 96; d -= 17, ri++) {
      const t = clamp((d - 100) / 280)
      const Lf = lerp(30, 54, t)
      const Wf = lerp(22, 34, t)
      const step = (Wf * 0.82) / d
      const off = ri % 2 ? step * 0.5 : 0
      for (let a = -0.5 + off; a < 2.7; a += step) {
        const q = [F0[0] + Math.cos(a) * d + jit(3), F0[1] + Math.sin(a) * d + jit(3)]
        const b = P(q)
        if (!inside(tpoly, b[0], b[1])) continue
        if (q[1] > 120 && q[0] < 116 && q[1] < 146) continue
        const dorsal = q[0] - 60 > (q[1] - 30) * 0.95
        const front = q[0] < 92 && q[1] > 126
        const aa = a + jit(0.1)
        const len = Lf * (1.15 + 0.2 * R())
        const barred = dorsal ? ri % 3 === 0 : ri % 2 === 0
        plume(ink, b, [b[0] + Math.cos(aa) * len, b[1] + Math.sin(aa) * len], Wf, {
          color: dorsal ? C.navy : C.dusk,
          edge: dorsal ? C.slate : front ? C.ivory : C.mist,
          ew: front ? 3.2 : 2.8,
          ep: 0.85,
          edgeB: ri % 2 === 1,
          bars: barred ? [[0.74, C.ivory, dorsal ? 3 : clamp(Wf * 0.18, 3, 5.5)]] : [],
          line: 'night',
          lp: 0.4,
          lineA: ri % 2 === 1,
          lineB: ri % 2 === 0,
          cut: 0.4,
          shaft: R() < 0.3 ? 'light' : null,
          shp: 0.28,
          prof: [
            [0, 0.5],
            [0.3, 0.92],
            [0.6, 1],
            [0.84, 0.72],
            [0.96, 0.3],
            [1, 0.04]
          ]
        })
      }
    }
    ink.wax(path([[70, 130], [50, 162], [32, 206], [24, 248], [38, 294]], 8), { color: C.peach, w: 4.4, p: 0.7, hand: 0.6 })
    ink.hatch(D([[80, 330], [134, 348], [198, 342], [258, 320], [300, 290], [280, 300], [200, 320], [130, 330]], 6), { angle: 58, gap: 5, p: 0.42, w: 2.2, ink: 'night', len: 18 })
  })

  ink.bind(rig.rigid('chest'), () => {
    const thigh = D(THIGH, 6)
    coat(ink, thigh, { color: C.navy, w: 14, angle: 80 })
    const tp = grid(THIGH, 20, 16, R)
    tp.sort((a, b) => a[1] - b[1])
    for (const q of tp) contourFeather(ink, P(q), 1.5 + jit(0.4), 26, 18, { k: 1.4, color: R() < 0.5 ? C.navy : C.dusk, fringe: C.dusk, fw: 2.4, fp: 0.7, bar: R() < 0.4 ? C.ivory : null, bw: 3, shadow: C.black, sw: 2.4, shp: 0.5 })
    for (let i = 0; i < 6; i++) {
      const x = 126 + i * 12 + jit(4)
      contourFeather(ink, P([x, 356 + jit(4)]), 1.55 + jit(0.3), 28, 16, { k: 1.5, color: i % 2 ? C.navy : C.dusk, fringe: C.dusk, fw: 2.2, fp: 0.7, line: 'night', lp: 0.35, half: true })
    }
  })
  ink.bind(rig.rigid('still'), () => {
    const leg = path([[158, 368], [152, 382], [148, 390]], 4)
    ink.wax(leg, { color: C.sand, w: 12, p: 1.15, hand: 0.2 })
    pen(leg.map((p) => [p[0] - 6, p[1]]), { w: 2.3, p: 0.55 })
    toe([[148, 388], [128, 390], [112, 398]])
    toe([[148, 390], [134, 398], [124, 410]])
    toe([[150, 390], [146, 404], [146, 416]])
    toe([[154, 388], [170, 394], [176, 406]])
  })

  ink.bind(rig.rigid('wing'), () => {
    const wing = D(WING, 8)
    coat(ink, wing, { color: C.black, w: 24, angle: 30 })
    const prof = [
      [0, 0.6],
      [0.2, 0.9],
      [0.5, 1],
      [0.8, 0.92],
      [0.93, 0.66],
      [1, 0.12]
    ]
    const nP = 9
    for (let i = 0; i < nP; i++) {
      const u = i / (nP - 1)
      const tip = [lerp(398, 290, u), lerp(328, 308, u)]
      const base = [lerp(250, 200, u), lerp(270, 250, u)]
      plume(ink, P(base), P(tip), 38, {
        color: i % 2 ? C.navy : C.black,
        shade: C.black,
        sp: 0.45,
        bars: [[0.42, C.ivory, 6], [0.74, C.ivory, 7]],
        edge: C.mist,
        edgeB: true,
        ew: 3.2,
        line: 'night',
        lp: 0.55,
        cut: 0.25,
        lineA: false,
        shaft: i % 2 === 0 ? 'light' : null,
        shp: 0.4,
        prof
      })
    }
    const nS = 7
    for (let i = 0; i < nS; i++) {
      const u = i / (nS - 1)
      const tip = [lerp(300, 140, u), lerp(314, 268, u)]
      const base = [lerp(196, 92, u), lerp(236, 212, u)]
      plume(ink, P(base), P(tip), 44, {
        color: i % 2 ? C.black : C.navy,
        shade: C.black,
        sp: 0.5,
        bars: [[0.86, C.ivory, 6.5]],
        edge: C.mist,
        edgeB: true,
        ew: 3.4,
        line: 'night',
        lp: 0.55,
        cut: 0.35,
        lineA: false,
        prof
      })
    }
    const rows = [
      { from: [66, 198], to: [270, 246], n: 8, L: 78, W: 40, a: 0.44, bar: C.ivory, col: [C.navy, C.navy], fr: C.lagoon, k: 1.5 },
      { from: [60, 180], to: [244, 210], n: 8, L: 50, W: 34, a: 0.5, bar: null, col: [C.navy, C.black], fr: C.teal, k: 1.25 },
      { from: [58, 166], to: [220, 182], n: 9, L: 36, W: 28, a: 0.56, bar: C.ivory, col: [C.navy, C.navy], fr: C.lagoon, k: 1.1 },
      { from: [64, 155], to: [192, 156], n: 8, L: 26, W: 22, a: 0.62, bar: null, col: [C.navy, C.navy], fr: C.lagoon, k: 1 }
    ]
    for (const row of rows) {
      for (let i = row.n - 1; i >= 0; i--) {
        const u = (i + 0.5) / row.n
        const b = [lerp(row.from[0], row.to[0], u) + jit(3), lerp(row.from[1], row.to[1], u) + jit(2)]
        contourFeather(ink, P(b), row.a - 0.1 * u + jit(0.06), row.L * (0.94 + 0.12 * R()), row.W, {
          k: row.k,
          color: row.col[i % 2],
          fringe: row.fr,
          fw: 3.2,
          fp: 0.9,
          bar: row.bar,
          bw: clamp(row.W * 0.2, 3, 7),
          line: 'night',
          lp: 0.42,
          half: true,
          shaft: row.L > 50 && i % 2 ? 'light' : null
        })
      }
    }
    const lower = path([[46, 220], [78, 240], [122, 260], [176, 278], [236, 296], [280, 311], [320, 323], [360, 331], [394, 330]], 6)
    for (let i = 0; i < lower.length - 4; i += 7) ink.wax(lower.slice(i, i + 6).map((q) => [q[0], q[1] - 3]), { color: C.mist, w: 3.4, p: 0.85, hand: 0.4 })
    ink.wax(path([[36, 196], [52, 172], [90, 152], [146, 144], [200, 152]], 8), { color: C.peach, w: 5, p: 0.85, hand: 0.6 })
    ink.wax(path([[38, 192], [54, 170], [90, 150]], 8), { color: C.butter, w: 3, p: 0.85, hand: 0.6 })
    pen(path([[30, 204], [40, 182], [62, 162], [96, 148], [140, 142]], 7), { ink: 'night', p: 0.62, w: 2.6 })
  })

  const fingers = [
    ['f1', [[28, 204], [4, 222], [-20, 236]], 0.9],
    ['f2', [[36, 210], [18, 242], [0, 270]], 1.06],
    ['f3', [[44, 214], [38, 250], [28, 282]], 1]
  ]
  for (const [bone, pts, k] of fingers) {
    ink.bind(rig.rigid(bone), () => {
      const f = path(pts, 4)
      ink.wax(f, { color: C.sand, w: 10 * k, p: 1.18, hand: 0.3 })
      ink.wax(f.slice(2), { color: C.peach, w: 4, p: 0.6, hand: 0.3 })
      ink.wax(f.slice(1, -2).map((p) => [p[0] - 2, p[1] - 1]), { color: C.ivory, w: 2.6, p: 0.9, hand: 0.3 })
      const d = Math.atan2(f[f.length - 1][1] - f[0][1], f[f.length - 1][0] - f[0][0])
      const nx = -Math.sin(d)
      const ny = Math.cos(d)
      pen(f.map((p) => [p[0] + nx * 5.5 * k, p[1] + ny * 5.5 * k]), { w: 2.3, p: 0.62 })
      pen(f.map((p) => [p[0] - nx * 5.5 * k, p[1] - ny * 5.5 * k]), { w: 2.3, p: 0.56 })
      for (let i = 1; i < 4; i++) {
        const q = at01(f, i / 4.2)
        pen([[q[0] - nx * 5 * k, q[1] - ny * 5 * k], [q[0] + nx * 5 * k, q[1] + ny * 5 * k]], { w: 2, p: 0.36, hand: 0.2 })
      }
      const e = f[f.length - 1]
      const c1 = [e[0] + Math.cos(d) * 12 + nx * 2, e[1] + Math.sin(d) * 12 + ny * 2]
      const c2 = [e[0] + Math.cos(d) * 23 - nx * 7, e[1] + Math.sin(d) * 23 - ny * 7]
      const c3 = [e[0] + Math.cos(d) * 25 - nx * 21, e[1] + Math.sin(d) * 25 - ny * 21]
      const claw = spline([e, c1, c2, c3], false, 3)
      ink.wax(claw.slice(0, -2), { color: C.black, w: 9 * k, p: 1.18, hand: 0.2 })
      ink.wax(claw.slice(-4), { color: C.black, w: 4.4, p: 1.18, hand: 0.2 })
      ink.wax(claw.slice(1, 6).map((p) => [p[0] + nx * 2.4, p[1] + ny * 2.4]), { color: C.stone, w: 2.4, p: 0.95, hand: 0.2 })
      pen(claw.map((p) => [p[0] - nx * 3.5, p[1] - ny * 3.5]), { ink: 'night', w: 2.2, p: 0.8, hand: 0.3 })
    })
  }
  ink.bind(rig.rigid('hand'), () => {
    for (const [x, y, a] of [[50, 184, 2.2], [40, 190, 2.0], [30, 196, 1.9]]) contourFeather(ink, P([x, y]), a, 26, 18, { k: 1.4, color: C.navy, fringe: C.peach, fw: 2.4, fp: 0.8, shadow: C.black, sw: 2.4 })
  })

  const gape = D(GAPE, 6)
  coat(ink, gape, { color: C.bark, w: 8, angle: 14 })
  tint(ink, gape, C.rose, { w: 6, p: 0.75, angle: -14, coverage: 0.85 })

  ink.bind(rig.rigid('jaw'), () => {
    for (let i = 0; i < 12; i++) {
      const u = (i + 0.5) / 12
      const p = at01(MOUTH.slice(0, 6), u * 0.92)
      const tooth = PP([[p[0] - 2.6, p[1] + 2], [p[0] + 0.6, p[1] - 7], [p[0] + 2.8, p[1] + 2]])
      coat(ink, tooth, { color: WHITE, w: 3, angle: 80, inset: 0.4 })
      pen(tooth, { w: 1.8, p: 0.45, hand: 0.2 })
    }
    const jaw = D(JAW, 6)
    coat(ink, jaw, { color: C.ivory, w: 11, angle: 12 })
    tint(ink, D([[-40, 90], [20, 104], [80, 118], [60, 124], [0, 116], [-40, 104]], 6), C.mist, { w: 7, p: 0.5, angle: 20 })
    const skin = D(JAW_SKIN, 6)
    coat(ink, skin, { color: C.sand, w: 9, angle: 14, inset: 1 })
    tint(ink, D([[-228, 58], [-204, 66], [-168, 74], [-128, 84], [-88, 95], [-60, 100], [-90, 86], [-130, 76], [-170, 68], [-206, 60]], 5), C.clay, { w: 6, p: 0.45, angle: 10 })
    ink.wax(path([[-228, 55], [-200, 60], [-160, 66], [-120, 72], [-86, 78]], 6), { color: C.rose, w: 3.2, p: 0.65, hand: 0.4 })
    pen(path([[-231, 52], [-228, 58], [-204, 66], [-168, 74], [-128, 84], [-88, 95], [-56, 104]], 5), { p: 0.66, w: 2.7 })
    for (let i = 0; i < 9; i++) {
      const x = -40 + i * 15 + jit(5)
      const y = lerp(100, 122, i / 8) + jit(3)
      pen([P([x, y]), P([x + 7, y + 2.5])], { w: 1.8, p: 0.3, hand: 0.3 })
    }
  })

  const head = D(HEADU, 6)
  coat(ink, head, { color: C.navy, w: 18, angle: 20 })
  const skin = D(UPPER_SKIN, 6)
  coat(ink, skin, { color: C.sand, w: 12, angle: 14, inset: 1.2 })
  tint(ink, D([[-231, 52], [-200, 57], [-160, 63], [-120, 69], [-90, 72], [-110, 58], [-140, 44], [-180, 40], [-220, 44]], 5), C.peach, { w: 7, p: 0.7, angle: 16 })
  tint(ink, D([[-232, 48], [-222, 38], [-210, 33], [-212, 48], [-226, 52]], 4), C.clay, { w: 5, p: 0.5, angle: 50 })
  ink.wax(path([[-222, 36], [-196, 23], [-166, 10], [-150, 4]], 6), { color: C.ivory, w: 6, p: 1, hand: 0.5 })
  ink.wax(path([[-216, 33], [-190, 21], [-160, 8]], 6), { color: C.butter, w: 3.4, p: 0.9, hand: 0.5 })

  const fur = (poly, flow, len, colors, q = {}) => {
    const pts = sorted(grid(poly, q.gx ?? 10, q.gy ?? 9, R).filter(q.keep ?? (() => true)), (p) => p[0])
    for (const p of pts) {
      const a = flow(p) + jit(0.3)
      const l = len * (0.7 + 0.6 * R())
      const b = P(p)
      const m = [b[0] + Math.cos(a) * l * 0.5 - Math.sin(a) * l * 0.08, b[1] + Math.sin(a) * l * 0.5 + Math.cos(a) * l * 0.08]
      const e = [b[0] + Math.cos(a) * l, b[1] + Math.sin(a) * l]
      ink.wax([b, m, e], { color: colors[Math.floor(R() * colors.length)], w: q.w ?? 3.8, p: q.p ?? 0.95, hand: 0.3 })
      if (R() < (q.pen ?? 0.14)) pen([m, e], { ink: q.ink ?? 'night', w: 1.9, p: q.lp ?? 0.42, hand: 0.2 })
    }
  }
  coat(ink, D(CROWN, 6), { color: C.clay, w: 10, angle: -20, inset: 1 })
  fur(CROWN, (p) => lerp(-0.7, 1.0, clamp((p[0] + 100) / 260)), 18, [C.umber, C.clay, C.clay, C.peach, C.sand], { gx: 11, gy: 8, ink: 'sepia', pen: 0.25 })
  const away = (p) => Math.hypot(p[0], p[1]) > r + 18
  fur(MASK, (p) => 0.08 + p[1] * 0.0045, 20, [C.navy, C.navy, C.black, C.navy, C.navy, C.dusk], { keep: away, w: 4.2, gx: 12, gy: 10, pen: 0.2 })
  fur([[-150, 4], [-126, -10], [-100, -32], [-86, -20], [-96, 20], [-80, 60], [-70, 74], [-100, 56], [-130, 32]], () => Math.PI + 0.3, 13, [C.navy, C.black, C.dusk], { gx: 8, gy: 8, pen: 0.3 })
  const cheek = D(CHEEK, 6)
  coat(ink, cheek, { color: C.ivory, w: 9, angle: 10, inset: 1 })
  tint(ink, D([[60, 90], [126, 62], [120, 96], [88, 114], [50, 116]], 5), C.sand, { w: 7, p: 0.55, angle: 30 })
  fur(CHEEK, () => 0.5, 12, [C.ivory, C.sand, C.mist, C.peach], { keep: (p) => Math.hypot(p[0], p[1]) > r + 22, gx: 11, gy: 9, w: 3.2, p: 0.8, pen: 0 })

  const ring = ellipse(...at, r + 17, r + 17, 36)
  coat(ink, ring, { color: C.sand, w: 10, angle: 30 })
  ink.wax(arc(...at, r + 13, 0.25, 0.25 + Math.PI * 0.7, 26), { color: C.ivory, w: 7, p: 0.95, hand: 0.6 })
  ink.wax(arc(...at, r + 13, Math.PI * 1.06, Math.PI * 1.94, 26), { color: C.bark, w: 7, p: 0.9, hand: 0.6 })
  coat(ink, ellipse(...at, r + 2, r + 2, 30), { color: C.marigold, w: 18, angle: 20 })

  for (const [x, y] of [[-20, 101], [2, 105], [24, 102]]) ink.dot(...P([x, y]), 3, { ink: 'blue', p: 0.95, boil: 0.1 })

  const nostril = ellipse(...P([-198, 27]), 8, 4, 12, -0.4)
  coat(ink, nostril, { color: C.bark, w: 4, angle: -30, inset: 0.4 })
  pen(nostril, { closed: true, p: 0.7, w: 2.4 })
  pen(path([[-210, 21], [-198, 16], [-186, 20]], 4), { p: 0.4, w: 2.1 })

  for (let i = 0; i < 18; i++) {
    const u = (i + 0.5) / 18
    const p = at01(MOUTH.slice(0, 6), u * 0.95)
    const len = 6.5 + 2.5 * Math.sin(Math.PI * clamp(u * 1.2))
    const tooth = PP([[p[0] - 2.8, p[1] - 1], [p[0] + 1.4, p[1] + len], [p[0] + 3, p[1] - 0.5]])
    coat(ink, tooth, { color: WHITE, w: 3.2, angle: 84, inset: 0.4 })
    pen(tooth, { w: 1.9, p: 0.5, hand: 0.2 })
  }
  pen(path(MOUTH.slice(0, 7), 5), { ink: 'deep', p: 0.62, w: 2.6 })
  pen(path([[-40, 78], [-30, 72], [-24, 64]], 3), { ink: 'deep', p: 0.55, w: 2.4 })
  pen(path([[-232, 48], [-222, 38], [-196, 25], [-160, 9], [-146, 2]], 6), { p: 0.7, w: 2.9 })
  pen(path([[-231, 52], [-232, 48]], 2), { p: 0.6, w: 2.6 })

  const edgeTicks = (pts, n, a0, len, colors, q = {}) => {
    const line = path(pts, 4)
    for (let i = 0; i < n; i++) {
      const u = (i + R() * 0.7) / n
      const p = at01(line, u)
      const d = dirAt(line, u) + a0 + jit(0.3)
      const L = len * (0.7 + 0.5 * R())
      const tip = [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]
      ink.wax([p, tip], { color: colors[Math.floor(R() * colors.length)], w: q.w ?? 3.6, p: 0.95, hand: 0.3 })
      if (R() < (q.pen ?? 0.5)) pen([[p[0] + Math.cos(d + 1.2) * 3, p[1] + Math.sin(d + 1.2) * 3], tip], { ink: q.ink ?? 'night', w: 2, p: 0.45, hand: 0.2 })
    }
  }
  edgeTicks([[-146, 2], [-126, -10], [-100, -32], [-80, -60], [-56, -92], [-20, -116], [24, -126], [70, -122], [112, -104], [142, -72], [158, -34], [160, 8]], 34, -0.35, 12, [C.clay, C.umber, C.bark], { ink: 'sepia' })
  edgeTicks([[160, 8], [152, 52], [130, 90]], 8, -0.5, 12, [C.navy, C.black], {})

  ink.bind(rig.rigid('throat'), () => {
    for (let i = 0; i < 10; i++) {
      const u = i / 9
      const p = at01([[10, 116], [40, 124], [70, 128], [104, 116], [128, 92]], u)
      pen([P([p[0] + jit(4), p[1] - 6 + jit(3)]), P([p[0] + 3 + jit(3), p[1] + 4])], { w: 1.8, p: 0.32, hand: 0.3 })
    }
    ink.wax(path([[16, 122], [50, 130], [90, 128], [124, 104]], 6), { color: C.sand, w: 4, p: 0.6, hand: 0.5 })
  })

  ink.bind(rig.rigid('crest'), () => {
    const crest = [
      [[40, -116], [104, -160], 12],
      [[62, -114], [136, -150], 14],
      [[84, -106], [164, -130], 15],
      [[104, -94], [184, -106], 15],
      [[120, -78], [196, -80], 13],
      [[132, -60], [196, -50], 11]
    ]
    crest.forEach(([b, t, w], i) => {
      plume(ink, P(b), P(t), w, {
        color: i % 3 === 1 ? C.umber : C.clay,
        shade: C.umber,
        sp: 0.55,
        bars: [[0.86, C.navy, 4]],
        edge: C.peach,
        ew: 2.4,
        line: 'sepia',
        lp: 0.55,
        lineB: false,
        shaft: 'sepia',
        shp: 0.4,
        bend: -0.12,
        barbs: 5,
        barbInk: 'sepia',
        prof: [
          [0, 0.4],
          [0.25, 0.8],
          [0.6, 1],
          [0.85, 0.7],
          [1, 0.06]
        ]
      })
    })
  })

  ink.bind(rig.rigid('brow'), () => {
    for (let i = 0; i < 10; i++) {
      const u = i / 9
      const a = lerp(Math.PI * 1.08, Math.PI * 1.9, u)
      const rr = r + 30 - 4 * Math.sin(u * Math.PI)
      const p = [at[0] + Math.cos(a) * rr, at[1] + Math.sin(a) * rr]
      const ta = a + 1.36
      const len = 18 + 6 * Math.sin(u * Math.PI)
      const q = [p[0] + Math.cos(ta) * len, p[1] + Math.sin(ta) * len]
      ink.wax([p, q], { color: i % 3 === 0 ? C.bark : C.umber, w: 6, p: 1.05, hand: 0.3 })
      pen([[p[0], p[1] + 2.5], [q[0], q[1] + 2.5]], { ink: 'sepia', w: 2.1, p: 0.5, hand: 0.3 })
    }
  })

  const R2 = rng('archie-move')
  const phase = R2() * 6
  function pose(t, q = {}) {
    const br = Math.sin(t * 1.4 + phase)
    rig.set('chest', { sx: 1 + 0.006 * br + (q.puff ?? 0) * 0.03, sy: 1 + 0.01 * br + (q.puff ?? 0) * 0.04 })
    rig.set('throat', { sy: 1 + 0.03 * Math.max(0, Math.sin(t * 5.3)) })
    rig.set('tail0', { rot: 0.035 * Math.sin(t * 0.7) + (q.tail ?? 0) * 0.08 })
    rig.set('tail1', { rot: 0.05 * Math.sin(t * 0.7 - 0.8) + (q.tail ?? 0) * 0.1 })
    rig.set('wing', { rot: -(q.hitch ?? 0) * 0.04 })
    rig.set('jaw', { rot: -0.004 - (q.gape ?? 0) * 0.13 })
    rig.set('crest', { rot: -(q.crest ?? 0) * 0.24 + 0.014 * Math.sin(t * 1.1) })
    rig.set('brow', { ty: -(q.brow ?? 0) * 6, rot: -(q.brow ?? 0) * 0.03 })
    const tap = q.tap ?? 0
    rig.set('hand', { rot: 0.012 * br })
    rig.set('f1', { rot: -0.28 * Math.max(0, Math.sin(tap * TAU)) })
    rig.set('f2', { rot: -0.24 * Math.max(0, Math.sin(tap * TAU - 0.9)) })
    rig.set('f3', { rot: -0.2 * Math.max(0, Math.sin(tap * TAU - 1.8)) })
  }

  return { ink, rig, layer, pose, P, at, r, perch: P([-184, 14]) }
}

export function archieEye(S, o = {}) {
  const at = o.at ?? [0, 0]
  const r = o.r ?? 70
  const R = rng('archie-eye')
  const { ink, rig } = S.puppet('iris', { rho: 1, veil: true, undraw: o.undraw ?? [0.16, 0.6] })
  ink.boilWax = 0.18
  rig.bone('pupil', { at })
  const pr = r * 0.43
  ink.wax(spiral(at[0], at[1], r - 5, 3.6, { inward: true, core: 0.3, start: R() * 6 }), { color: C.marigold, w: 24, p: 1.14, hand: 1.2 })
  ink.wax(spiral(at[0], at[1], r - 14, 2.2, { inward: true, core: 0.5, start: R() * 6, dir: -1 }), { color: C.butter, w: 13, p: 0.8, hand: 1.2 })
  const n = 58
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (R() - 0.5) * 0.08
    const r0 = pr * (0.92 + 0.3 * R())
    const r1 = r - 2 + R() * 4
    const bend = (R() - 0.5) * 0.14
    const pts = [0, 0.5, 1].map((u) => {
      const rr = lerp(r0, r1, u)
      const aa = a + bend * Math.sin(u * Math.PI)
      return [at[0] + Math.cos(aa) * rr, at[1] + Math.sin(aa) * rr]
    })
    const k = i % 6
    const color = k === 0 ? C.butter : k === 2 ? C.marigold : k === 3 ? C.butter : k === 5 ? C.umber : C.tangerine
    const w = k === 5 ? 3 : k === 0 || k === 3 ? 4.6 : 7 + R() * 3
    ink.wax(pts, { color, w, p: k === 5 ? 0.55 : k === 0 || k === 3 ? 0.85 : 1.02, hand: 0.5 })
  }
  ink.wax(arc(at[0], at[1], pr + 8, 0.4, 0.4 + TAU * 0.97, 24), { color: C.butter, w: 7, p: 0.95, hand: 0.8 })
  ink.wax(arc(at[0], at[1], r - 5, 0.2, 0.2 + Math.PI * 1.05, 20), { color: C.tangerine, w: 8, p: 0.8, hand: 0.8 })
  ink.wax(arc(at[0], at[1], r - 4, 0.5, 0.5 + Math.PI * 0.8, 16), { color: C.umber, w: 5, p: 0.5, hand: 0.8 })
  ink.wax(arc(at[0], at[1], r - 12, Math.PI * 1.12, Math.PI * 1.62, 12), { color: C.ivory, w: 5, p: 0.6, hand: 0.6 })
  ink.bind(rig.rigid('pupil'), () => {
    ink.pen(arc(at[0], at[1], pr + 1.5, 4, 4 + TAU * 0.98, 22), { ink: 'night', w: 2.8, p: 0.8 })
    ink.wax(arc(at[0], at[1], pr - 2.5, 0.2, 0.2 + TAU * 1.02, 22), { color: C.black, w: 8, p: 1.18, hand: 0.5 })
    ink.wax(spiral(at[0], at[1], pr - 4, 3.6, { inward: true, core: 0.04, start: 1.2 }), { color: C.black, w: 11, p: 1.18, hand: 0.8 })
    const g = [at[0] - pr * 0.42, at[1] - pr * 0.46]
    ink.wax([[g[0] - 7, g[1] + 4], [g[0] + 1, g[1] - 2], [g[0] + 8, g[1] - 3]], { color: WHITE, w: 11, p: 1.2, hand: 0.3 })
    ink.wax([[g[0] - 5, g[1] + 11], [g[0] + 2, g[1] + 9]], { color: WHITE, w: 6, p: 1.2, hand: 0.2 })
    ink.dot(at[0] + pr * 0.4, at[1] + pr * 0.5, 2.8, { ink: 'white', p: 0.9 })
  })

  const rim = S.layer('rim', { rho: 1 })
  rim.boilPen = 0.3
  rim.wax(arc(at[0], at[1], r + 3.5, 1.0, 1.0 + TAU * 0.99, 44), { color: C.bark, w: 6.5, p: 1.05, hand: 0.6 })
  rim.wax(arc(at[0], at[1], r + 5, Math.PI * 1.06, Math.PI * 1.94, 30), { color: C.black, w: 6, p: 1.0, hand: 0.5 })
  rim.pen(arc(at[0], at[1], r + 1, 2.6, 2.6 + TAU * 0.985, 48), { ink: 'night', w: 2.8, p: 0.75 })
  rim.wax(arc(at[0], at[1], r + 9, Math.PI * 0.12, Math.PI * 0.9, 22), { color: C.ivory, w: 5, p: 1.0, hand: 0.4 })
  rim.pen(arc(at[0], at[1], r + 11.5, Math.PI * 0.14, Math.PI * 0.88, 22), { ink: 'blue', w: 2.2, p: 0.5, hand: 0.4 })
  rim.wax(arc(at[0], at[1], r + 9, Math.PI * 1.04, Math.PI * 1.96, 26), { color: C.umber, w: 6, p: 1.0, hand: 0.4 })
  rim.pen(arc(at[0], at[1], r + 12.5, Math.PI * 1.06, Math.PI * 1.94, 26), { ink: 'deep', w: 2.6, p: 0.65, hand: 0.4 })
  const tufts = 46
  for (let i = 0; i < tufts; i++) {
    const a = (i / tufts) * TAU + (R() - 0.5) * 0.06
    const rr = r + 15 + R() * 6
    const p = [at[0] + Math.cos(a) * rr, at[1] + Math.sin(a) * rr]
    const ta = a + 1.25 + (R() - 0.5) * 0.25
    const len = 9 + R() * 5
    const q = [p[0] + Math.cos(ta) * len, p[1] + Math.sin(ta) * len]
    const lower = Math.sin(a) > 0.25
    const upper = Math.sin(a) < -0.3
    const color = lower ? (R() < 0.5 ? C.sand : C.ivory) : upper ? (R() < 0.5 ? C.umber : C.clay) : R() < 0.5 ? C.navy : C.dusk
    rim.wax([p, q], { color, w: 3.4, p: 1.0, hand: 0.25 })
    if (i % 2 === 0) rim.pen([[p[0] + Math.cos(ta + 1.3) * 2, p[1] + Math.sin(ta + 1.3) * 2], q], { ink: lower ? 'blue' : upper ? 'sepia' : 'night', w: 1.9, p: 0.45, hand: 0.2 })
  }
  rim.wax([[at[0] - r - 6, at[1] + 6], [at[0] - r - 16, at[1] + 12], [at[0] - r - 24, at[1] + 18]], { color: C.bark, w: 4.5, p: 0.9, hand: 0.3 })
  rim.pen([[at[0] - r - 4, at[1] + 6], [at[0] - r - 16, at[1] + 13], [at[0] - r - 26, at[1] + 20]], { ink: 'deep', w: 2.4, p: 0.7, hand: 0.3 })
  rim.pen([[at[0] + r + 5, at[1] - 2], [at[0] + r + 16, at[1] - 8]], { ink: 'deep', w: 2.4, p: 0.6, hand: 0.3 })

  let shut = 0
  const upper = arc(0, 0, r + 4, Math.PI, TAU, 18)
  const lowerL = arc(0, 0, r + 4, Math.PI, 0, 18)
  const meet = arc(0, 34, r * 1.9, Math.PI * 1.37, Math.PI * 1.63, 18).map((p, i) => [lerp(-r - 3, r + 3, i / 18), p[1] * 0.3 + 14])
  const HH = (pts) => pts.map((p) => [at[0] + p[0], at[1] + p[1]])
  const lid = (k) => {
    const v = shut
    if (v < 0.04) return
    const vu = Math.min(1, v * 1.05)
    const eu = upper.map((p, i) => [lerp(p[0], meet[i][0], vu), lerp(p[1], meet[i][1], vu)])
    const el = lowerL.map((p, i) => [lerp(p[0], meet[i][0], vu), lerp(p[1], meet[i][1], vu)])
    const top = HH([...upper, ...eu.slice().reverse()])
    const bot = HH([...lowerL, ...el.slice().reverse()])
    k.scribble(top, { color: C.umber, w: 13, p: 1.2, gap: 6, angle: 4, register: 0, inset: 0.3, rows: 40, seed: 3, boil: 0 })
    k.scribble(top, { color: C.clay, w: 9, p: 0.55, gap: 9, angle: -14, register: 0, rows: 40, seed: 5, boil: 0 })
    k.scribble(bot, { color: C.ivory, w: 13, p: 1.2, gap: 6, angle: -4, register: 0, inset: 0.3, rows: 40, seed: 7, boil: 0 })
    k.scribble(bot, { color: C.sand, w: 9, p: 0.5, gap: 9, angle: 12, register: 0, rows: 40, seed: 9, boil: 0 })
    k.pen(HH(eu), { ink: 'deep', w: 3, p: 0.8, hand: 0.4, seed: 12, boil: 0 })
    k.pen(HH(el), { ink: 'blue', w: 2.6, p: 0.6, hand: 0.4, seed: 13, boil: 0 })
    k.pen(HH(eu.slice(3, -3).map((p) => [p[0] * 0.9, p[1] - 12 - 5 * v])), { ink: 'blue', w: 2.3, p: 0.4, hand: 0.4, seed: 14, boil: 0 })
    if (v > 0.6) {
      for (let i = 3; i < eu.length - 3; i += 2) {
        const q = eu[i]
        const tq = [q[0] + (q[0] / r) * 6, q[1] + 9 + Math.abs(q[0] / r) * 3]
        k.pen(HH([q, tq]), { ink: 'deep', w: 2.2, p: 0.6 * (v - 0.6) / 0.4, hand: 0.2, seed: 20 + i, boil: 0 })
      }
    }
  }

  return {
    look(tx, ty) {
      rig.set('pupil', { tx, ty })
    },
    blink(v) {
      shut = clamp(v)
    },
    lid
  }
}
