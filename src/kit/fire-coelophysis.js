import { C } from './palette.js'
import { lerp, smooth } from '../engine/rng.js'
import { dense } from '../engine/geom.js'
import { tube, coat, spineRig, legRig, wave, scaleSpec } from './beast.js'
import { COAL, EMBER } from './fire-lava.js'

const SPINE = [
  [-118, -49.5, 0.6, 0.6],
  [-87, -51, 2, 2.2],
  [-57, -52, 4, 4.4],
  [-28, -52, 7, 8.2],
  [0, -51, 10.4, 12.4],
  [22, -52, 10.6, 13],
  [39, -57, 7, 8],
  [51, -72, 5, 5.3],
  [60, -87, 4.4, 4.4]
]
const HIP = 4
const SKULL = [
  [56.5, -86],
  [57.6, -92.4],
  [62.4, -97],
  [70, -98.4],
  [79, -96.8],
  [88, -93.8],
  [96, -90.8],
  [102.4, -88.4],
  [102.8, -86.8],
  [95, -86.1],
  [85, -85.6],
  [74, -85],
  [63, -84.6]
]
const JAW = [
  [63, -85.4],
  [76, -85],
  [90, -85.8],
  [101.6, -87.2],
  [100, -84.6],
  [90, -83.1],
  [77, -82.4],
  [66, -83]
]
const LEG = [
  [0, -49],
  [14, -30],
  [-3, -15],
  [6, -1.5]
]
const REST_PHI = Math.atan2(LEG[3][1] - LEG[2][1], LEG[3][0] - LEG[2][0])
const LM = Math.hypot(LEG[3][0] - LEG[2][0], LEG[3][1] - LEG[2][1])

export function step(p, g = {}) {
  const st = g.stance ?? 0.34
  const fr = g.front ?? 30
  const bk = g.back ?? -30
  const q = ((p % 1) + 1) % 1
  if (q < st) {
    const u = q / st
    return { x: lerp(fr, bk, u), y: 0, phi: lerp(0.92, g.push ?? 2.0, u * u), toe: 0 }
  }
  const u = (q - st) / (1 - st)
  const e = u * u * (3 - 2 * u)
  const phi = u < 0.3 ? lerp(g.push ?? 2.0, g.fold ?? 2.5, u / 0.3) : lerp(g.fold ?? 2.5, 0.92, smooth(0.3, 1, u))
  return { x: lerp(bk, fr, e), y: (g.lift ?? 18) * Math.sin(Math.PI * Math.pow(u, 0.8)), phi, toe: (phi - 0.92) * 0.9 * smooth(0, 0.18, u) }
}

export function gait(d, g = {}) {
  const st = g.stance ?? 0.34
  const bob = -Math.cos(4 * Math.PI * (d - st / 2))
  return {
    feet: { N: step(d, g), F: step(d + 0.5, g) },
    hip: (g.hip ?? 45) + (g.bob ?? 2.4) * bob,
    pitch: (g.pitch ?? 0.04) + (g.rock ?? 0.025) * Math.sin(4 * Math.PI * d + 0.6)
  }
}

const mixFoot = (a, b, w) => ({ x: lerp(a.x, b.x, w), y: lerp(a.y, b.y, w), phi: lerp(a.phi, b.phi, w), toe: lerp(a.toe, b.toe, w) })

const DEFAULTS = { hip: 46, turn: 1, wagSpeed: 5, wag: 0.05, glow: 0 }

export function mixPose(a, b, w) {
  if (w <= 0) return a
  if (w >= 1) return b
  const out = { ...a }
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const va = a[key]
    const vb = b[key]
    if (key === 'feet') out.feet = { N: mixFoot(a.feet.N, b.feet.N, w), F: mixFoot(a.feet.F, b.feet.F, w) }
    else if (key === 'neck') {
      const na = va ?? [0, 0, 0]
      const nb = vb ?? [0, 0, 0]
      out.neck = [lerp(na[0], nb[0], w), lerp(na[1], nb[1], w), lerp(na[2], nb[2], w)]
    } else if (typeof va === 'number' || typeof vb === 'number') out[key] = lerp(va ?? DEFAULTS[key] ?? 0, vb ?? DEFAULTS[key] ?? 0, w)
  }
  return out
}

export const STAND = {
  feet: { N: { x: 9, y: 0, phi: 1.18, toe: 0 }, F: { x: -9, y: 0, phi: 1.22, toe: 0 } },
  hip: 47.5,
  pitch: -0.08,
  neck: [0.14, 0.26, 0.16],
  tail: 0.02
}

export function coelophysis(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const J = scaleSpec(SPINE, s)
  const dark = o.color ?? COAL
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw, hold: o.hold })
  ink.boilPen = 0.3
  ink.boilWax = 0.14
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: P([60, -87]) })
  rig.bone('jaw', { parent: 'head', at: P([64, -85]) })
  const legs = { F: LEG.map((p) => P([p[0] + 3, p[1]])), N: LEG.map(P) }
  for (const tag of ['F', 'N']) {
    legRig(rig, tag, legs[tag])
    rig.bone(`toe${tag}`, { parent: `foot${tag}`, at: legs[tag][3] })
  }
  rig.bone('armF', { parent: 'back1', at: P([35, -50]) })
  rig.bone('armN', { parent: 'back1', at: P([32, -49]) })
  const fill = (pts, w, q = {}) => ink.wax(pts.map(P), { color: dark, w: Math.max(2.6, w * s), p: 1.15, hand: 0.3, ...q })
  const hot = (pts, color, w, p = 0.95) => ink.wax(pts, { color, w, p, hand: 0.35, boil: 0.35 })
  const mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
  const rimW = Math.max(2.4, 3.1 * Math.sqrt(s))

  const drawLeg = (tag, lit) => {
    const [h, kn, an, tb] = LEG.map((p) => [p[0] + (tag === 'F' ? 3 : 0), p[1]])
    ink.bind(rig.along(legs[tag], [`thigh${tag}`, `shin${tag}`, `foot${tag}`], 0.3), () => {
      fill([[h[0] - 3, h[1] - 3], [h[0] + 6, h[1] + 5], mid(h, kn, 0.55), kn], 15)
      fill([[h[0] + 4, h[1] - 1], [h[0] + 9, h[1] + 7], mid(h, kn, 0.7)], 10)
      fill([[h[0] - 5, h[1] + 2], mid(h, kn, 0.45)], 9)
      fill([kn, mid(kn, an, 0.5), an], 5.6)
      fill([mid(kn, an, 0.6), an, mid(an, tb, 0.5)], 4)
      fill([an, tb], 3.2)
      if (lit) {
        hot([P([h[0] - 5, h[1] + 3]), P(mid([h[0] - 3, h[1] + 4], kn, 0.5)), P([kn[0] - 1, kn[1] + 3])], C.tangerine, rimW, 0.85)
        hot([P([kn[0] - 2.4, kn[1] + 2]), P(mid(kn, an, 0.5)), P([an[0] - 1.6, an[1] + 0.6])], C.marigold, rimW * 0.85, 0.9)
        hot([P([an[0] - 0.6, an[1] + 1.4]), P([tb[0] - 1.4, tb[1] - 0.6])], C.tangerine, rimW * 0.8, 0.75)
      } else hot([P([kn[0] - 2, kn[1] + 2]), P(mid(kn, an, 0.6))], EMBER, rimW * 0.8, 0.7)
    })
    ink.bind(rig.rigid(`toe${tag}`), () => {
      fill([[tb[0] - 1.5, tb[1] - 0.4], [tb[0] + 6, tb[1] + 0.8], [tb[0] + 11.5, tb[1] + 1.6]], 2.6)
      fill([[tb[0], tb[1] - 0.6], [tb[0] + 5, tb[1] - 1.2], [tb[0] + 9, tb[1] - 0.6]], 2.2)
      fill([[tb[0] - 1, tb[1]], [tb[0] - 4.6, tb[1] + 1.4]], 2.2)
      if (lit) hot([P([tb[0] + 1, tb[1] + 1.4]), P([tb[0] + 10, tb[1] + 2])], C.marigold, Math.max(2, rimW * 0.7), 0.8)
    })
  }
  const drawArm = (tag, x, lit) => {
    ink.bind(rig.rigid(`arm${tag}`), () => {
      fill([[x, -50], [x + 3.5, -43], [x + 6, -39.5]], 3.4)
      fill([[x + 6, -39.5], [x + 11, -38.6]], 2.6)
      fill([[x + 11, -38.6], [x + 14.6, -36.4]], 2)
      fill([[x + 11, -38.6], [x + 15, -39.4]], 2)
      fill([[x + 10.4, -38.4], [x + 12.6, -34.6]], 2)
      if (lit) hot([P([x + 1, -45]), P([x + 5, -39]), P([x + 10, -37.4])], C.tangerine, Math.max(2, rimW * 0.75), 0.8)
    })
  }

  drawLeg('F', false)
  drawArm('F', 35, false)
  const T = tube(J, { step: 4 * Math.max(0.6, s), capStart: false })
  const edge = (t0, t1, v, n = 10, dv = 0) => {
    const pts = []
    for (let i = 0; i <= n; i++) {
      const q = T.pointAt(lerp(t0, t1, i / n), v + dv * Math.sin((Math.PI * i) / n))
      pts.push([q[0], q[1]])
    }
    return pts
  }
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: dark, w: 5.5 * s, angle: 12 })
    fill(dense(SPINE.slice(0, 4).map((p) => [p[0], p[1]]), false, 4), 3)
    fill(dense(SPINE.slice(1, 5).map((p) => [p[0], p[1]]), false, 4), 6.6)
    fill(dense(SPINE.slice(3, 6).map((p) => [p[0], p[1] + 0.8]), false, 4), 18)
    fill(dense(SPINE.slice(4, 7).map((p) => [p[0], p[1] + 1.2]), false, 4), 21)
    fill(dense(SPINE.slice(5, 9).map((p) => [p[0], p[1]]), false, 4), 8.8)
    fill(dense(SPINE.slice(6, 9).map((p) => [p[0], p[1]]), false, 4), 7)
    hot(edge(0.5, 0.74, 0.86, 10, 0.06), C.marigold, rimW)
    hot(edge(0.42, 0.56, 0.84, 5), C.tangerine, rimW * 0.9, 0.85)
    hot(edge(0.74, 0.98, 0.82, 8), C.tangerine, rimW * 0.9, 0.9)
    hot(edge(0.06, 0.4, 0.8, 12), C.tangerine, rimW * 0.85, 0.8)
    hot(edge(0.12, 0.62, -0.82, 12), EMBER, rimW * 0.9, 0.7)
    hot(edge(0.7, 0.95, -0.8, 7), C.clay, rimW * 0.8, 0.6)
  })
  ink.bind(rig.rigid('jaw'), () => {
    coat(ink, dense(JAW.map(P), true, 2.5), { color: dark, w: 3.2 * s, angle: 4, inset: 0.4 * s })
    fill([[64, -84.4], [78, -84.2], [92, -85.2], [100.6, -86.6]], 2.8)
    hot(dense([P([66, -82.6]), P([78, -82.3]), P([90, -83.3]), P([99, -85.4])], false, 3), C.marigold, Math.max(2, rimW * 0.8), 0.9)
  })
  ink.bind(rig.rigid('head'), () => {
    coat(ink, dense(SKULL.map(P), true, 2.5), { color: dark, w: 4 * s, angle: 6, inset: 0.5 * s })
    fill([[58, -88], [66, -92.6], [76, -92], [88, -90]], 6.6)
    fill([[84, -89.2], [101, -87.6]], 3)
    hot(dense([P([61, -96.6]), P([70, -98.6]), P([80, -97]), P([90, -93.6])], false, 3), C.clay, Math.max(2, rimW * 0.7), 0.55)
    ink.dot(...P([72, -93.6]), Math.max(1.5, 1.8 * s), { tool: 'wax', color: C.marigold, p: 1.05, boil: 0.1 })
    ink.dot(...P([72.5, -93.7]), Math.max(0.8, 0.8 * s), { tool: 'wax', color: COAL, p: 1.15, boil: 0.1 })
    ink.pen([P([71.2, -94.6]), P([71.8, -95])], { ink: 'white', w: 2, p: 0.9, hand: 0, boil: 0.1 })
    if (o.freckles) for (const f of [[68.6, -89.6], [71.4, -88.6], [74.2, -89.4]]) ink.dot(...P(f), 0.75, { ink: 'white', p: 0.8, boil: 0.1 })
  })
  drawLeg('N', true)
  drawArm('N', 32, true)

  function pose(q, t = 0) {
    const pitch = q.pitch ?? 0
    rig.place({ x: q.x ?? 0, y: q.y ?? 0, flip: !!q.flip, sx: q.sx ?? 1 })
    rig.set('body', { tx: (q.shift ?? 0) * s, ty: (49 - (q.hip ?? 46) - (q.lift ?? 0)) * s, rot: pitch })
    const n = q.neck ?? [0, 0, 0]
    const lv = q.level ?? 0.7
    const r1 = n[0] - pitch * lv * 0.2
    const r2 = n[1] - pitch * lv * 0.4
    const r3 = n[2] - pitch * lv * 0.4
    rig.set('back1', { rot: r1 })
    rig.set('back2', { rot: r2 })
    rig.set('back3', { rot: r3 })
    const turn = q.turn ?? 1
    rig.set('head', { rot: (q.head ?? 0) * (turn < 0 ? -1 : 1) - (pitch + r1 + r2 + r3) * (q.keep ?? 0.85), sx: Math.abs(turn) < 0.12 ? 0.12 * (turn < 0 ? -1 : 1) : turn })
    rig.set('jaw', { rot: (q.jaw ?? 0) * 0.5 })
    wave(rig, sp.tail, t, { amp: q.wag ?? 0.05, speed: q.wagSpeed ?? 5, lag: 0.9, grow: 1.3, bias: (q.tail ?? 0) - pitch * (q.tailLevel ?? 0.75), phase: q.wagPhase ?? 0 })
    rig.set('armN', { rot: q.arms ?? 0 })
    rig.set('armF', { rot: (q.arms ?? 0) * 0.8 + 0.1 })
    rig.solve()
    for (const tag of ['F', 'N']) {
      const f = q.feet[tag]
      const tx = f.x * s + (tag === 'F' ? 3 * s : 0)
      const ty = -(f.y + 1.5) * s
      const ax = tx - LM * s * Math.cos(f.phi)
      const ay = ty - LM * s * Math.sin(f.phi)
      rig.ik(`thigh${tag}`, `shin${tag}`, rig.point('root', [ax, ay]), -1)
      const th = rig.get(`thigh${tag}`)
      const sh = rig.get(`shin${tag}`)
      rig.set(`foot${tag}`, { rot: f.phi - REST_PHI - pitch - th.rot - sh.rot })
      rig.set(`toe${tag}`, { rot: (f.toe ?? 0) - (f.phi - REST_PHI) })
    }
  }

  return { ink, rig, layer, pose, s }
}
