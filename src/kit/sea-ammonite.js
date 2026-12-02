import { C } from './palette.js'
import { rng, TAU, lerp, clamp } from '../engine/rng.js'
import { dense, ellipse, arc } from '../engine/geom.js'
import { tube, coat, tint, eye, blinkAt, wave } from './beast.js'

export function coil(at, o = {}) {
  const th = o.theta ?? 1.31
  const W = o.W ?? 1.5
  const R = o.R ?? 156
  const r = (phi) => R * Math.pow(W, -phi / TAU)
  const phiOf = (rad) => (TAU * Math.log(R / rad)) / Math.log(W)
  const P = (phi, f = 0, cap = Infinity) => {
    const rr = lerp(Math.min(r(phi), cap), r(phi + TAU), f)
    const a = th + phi
    return [at[0] + rr * Math.cos(a), at[1] + rr * Math.sin(a)]
  }
  const line = (p0, p1, f = 0, cap = Infinity, step = 0.1) => {
    const n = Math.max(2, Math.ceil(Math.abs(p1 - p0) / step))
    const pts = []
    for (let i = 0; i <= n; i++) pts.push(P(lerp(p0, p1, i / n), f, cap))
    return pts
  }
  const rib = (phi, f0, f1, bow, cap = Infinity, n = 6) => {
    const pts = []
    for (let i = 0; i <= n; i++) {
      const f = lerp(f0, f1, i / n)
      pts.push(P(phi - bow * Math.sin(Math.PI * f) + bow * 0.5 * f, f, cap))
    }
    return pts
  }
  return { at, th, W, R, r, phiOf, P, line, rib }
}

export function shellVeil(k, G, HR, o = {}) {
  const R = rng('sea-shell-veil')
  const cap = HR + 2
  const phiOf = (rad) => G.phiOf(rad)
  const phiIn = G.phiOf(cap) - TAU
  const ribsPer = o.ribs ?? 28
  const dphi = TAU / ribsPer
  const zig = (p0, p1, f0, f1, step, bow = 0.04) => {
    const pts = []
    let side = 0
    for (let phi = p0; phi < p1; phi += step) {
      const a = side ? f1 : f0
      const b = side ? f0 : f1
      for (let j = 0; j <= 3; j++) {
        const f = lerp(a, b, j / 3)
        pts.push(G.P(phi - bow * Math.sin(Math.PI * f), f, cap))
      }
      const nx = Math.min(p1, phi + step)
      pts.push(G.P(lerp(phi, nx, 0.5), b, cap))
      side = 1 - side
    }
    return pts
  }
  const list = []
  const put = (tool, pts, opt, b) => list.push({ tool, pts, opt, b })
  const groups = [
    { r0: cap, r1: 58, b: 0.12, lanes: [[0.5, 22, C.sand, 1.15], [0.24, 13, C.sand, 1.1], [0.78, 13, C.sand, 1.1], [0.3, 10, C.peach, 0.8], [0.84, 7, C.clay, 0.45], [0.62, 4, C.marigold, 0.6]], rib: 4, pen: true },
    { r0: 86, r1: 28, b: 0.5, lanes: [[0.5, 15, C.sand, 1.15], [0.22, 8, C.sand, 1.05], [0.8, 8, C.sand, 1.05], [0.3, 7, C.peach, 0.8], [0.82, 5, C.clay, 0.45], [0.6, 3.4, C.marigold, 0.55]], rib: 3.2, pen: true },
    { r0: 40, r1: 3.4, b: 0.86, lanes: [[0.5, 9, C.sand, 1.15], [0.25, 5, C.sand, 1.05], [0.78, 5, C.sand, 1.05], [0.34, 4, C.peach, 0.8]], rib: 2.6, pen: false }
  ]
  groups.forEach((g, gi) => {
    const p0 = gi === 0 ? Math.max(0.5, phiIn) : phiOf(g.r0)
    const p1 = phiOf(g.r1)
    const bj = (n) => g.b + 0.04 * (n / 10) + 0.01 * R()
    let n = 0
    for (const [f, w, color, pp] of g.lanes) put('wax', G.line(p0, p1, f, cap, 0.06), { color, w, p: pp, hand: 0.45, boil: 0.15 }, bj(n++))
    put('wax', G.line(p0, p1 - TAU * 0.2, 0.28, cap, 0.06), { color: C.ivory, w: Math.max(2.4, g.rib * 0.8), p: 0.7, hand: 0.5, boil: 0.15 }, bj(n++))
    put('wax', zig(p0 + dphi * 0.3, p1, 0, 1, dphi * 2), { color: C.umber, w: g.rib, p: 0.8, hand: 0.3, boil: 0.15 }, bj(n++))
    put('wax', zig(p0 + dphi * 1.3, p1, 0, 1, dphi * 2), { color: C.clay, w: g.rib * 0.9, p: 0.72, hand: 0.3, boil: 0.15 }, bj(n++))
    put('wax', G.line(p0 + TAU, p1 + TAU, 0, Infinity, 0.06), { color: C.umber, w: Math.max(2.4, g.rib * 1.2), p: 0.9, hand: 0.45, boil: 0.15 }, bj(n++))
    put('pen', G.line(p0 + TAU, p1 + TAU, -0.02, Infinity, 0.05), { ink: 'blue', w: gi === 0 ? 2.5 : 2.2, p: 0.52, hand: 0.45 }, bj(n++))
  })
  const c = G.P(phiOf(2.4), 0.5)
  put('wax', arc(c[0], c[1], 3.2, 0, TAU * 1.2, 8), { color: C.clay, w: 5, p: 1, hand: 0.3, boil: 0.2 }, 0.99)
  put('pen', arc(c[0], c[1], 2.8, 1, TAU * 1.4, 8), { ink: 'blue', w: 2.2, p: 0.7, hand: 0.3 }, 0.99)
  const N = list.length
  for (const s of list) {
    k.order = clamp(s.b) * (N - 1)
    if (s.tool === 'wax') k.wax(s.pts, s.opt)
    else k.pen(s.pts, s.opt)
  }
  k.order = null
  return N
}

export function shellRim(S, G, HR, o = {}) {
  const { ink: k, rig, layer } = S.puppet(o.name ?? 'rim', { rho: 1 })
  k.boilPen = 0.4
  k.boilWax = 0.2
  const R = rng('sea-shell-rim')
  const cap = HR + 2
  const at = G.at
  const end = TAU - 0.04
  const outer = G.line(0, end, 0)
  const inner = arc(at[0], at[1], cap, G.th + end, G.th, 60)
  const ring = [...outer, ...inner]
  const thick = (phi) => G.r(phi) - cap
  const Q = (phi, f) => {
    const rr = lerp(G.r(phi), cap, f)
    const a = G.th + phi
    return [at[0] + rr * Math.cos(a), at[1] + rr * Math.sin(a)]
  }
  const lane = (p0, p1, f) => {
    const pts = []
    const n = Math.max(3, Math.ceil((p1 - p0) / 0.1))
    for (let i = 0; i <= n; i++) pts.push(Q(lerp(p0, p1, i / n), f))
    return pts
  }
  coat(k, ring, { color: C.sand, w: 10, angle: 34, inset: 4 })
  for (let p0 = 0.02; p0 < end - 0.3; p0 += 0.8) {
    const p1 = Math.min(end, p0 + 0.9)
    const t = thick((p0 + p1) / 2)
    if (t < 5) continue
    k.wax(lane(p0, p1, 0.5), { color: C.sand, w: clamp(t * 0.7, 4, 34), p: 1.1, hand: 0.5 })
    k.wax(lane(p0, p1, 0.26), { color: C.peach, w: clamp(t * 0.34, 3, 16), p: 0.8, hand: 0.6 })
    if (t > 12) k.wax(lane(p0 + 0.05, p1 - 0.05, 0.8), { color: C.clay, w: clamp(t * 0.22, 3, 10), p: 0.45, hand: 0.6 })
  }
  const ribs = o.ribs ?? 28
  const dphi = TAU / ribs
  let i = 0
  for (let phi = 0.2; phi < end - 0.2; phi += dphi) {
    const t = thick(phi)
    i++
    if (t < 4) continue
    const bow = 0.05
    const rib = (dp, f0, f1) => {
      const pts = []
      for (let j = 0; j <= 6; j++) {
        const f = lerp(f0, f1, j / 6)
        pts.push(Q(phi + dp - bow * Math.sin(Math.PI * f) + bow * 0.5 * f, f))
      }
      return pts
    }
    const pick = i % 5 === 0 ? C.marigold : i % 2 ? C.clay : C.umber
    k.wax(rib(0, 0.02, 0.98), { color: pick, w: clamp(t * 0.13, 2.8, 6.4), p: i % 5 === 0 ? 0.95 : 0.86 + 0.14 * R(), hand: 0.4 })
    if (t > 10 && i % 2 === 0) k.pen(rib(dphi * 0.22, 0.08, 0.9).reverse(), { ink: 'blue', w: 2.2, p: 0.42, hand: 0.4 })
    if (t > 14) k.wax(rib(-dphi * 0.3, 0.1, 0.5), { color: C.ivory, w: clamp(t * 0.08, 2.4, 4.4), p: 0.8, hand: 0.4 })
    if (t > 22) k.pen(rib(dphi * 0.5, 0.55, 0.92).reverse(), { ink: 'light', w: 2, p: 0.45, hand: 0.4 })
  }
  k.wax(lane(2.2, 3.9, 0.2), { color: C.ivory, w: 7, p: 0.85, hand: 0.6 })
  k.wax(lane(2.5, 3.5, 0.12), { color: C.butter, w: 4, p: 0.7, hand: 0.6 })
  k.wax(lane(0.06, 1.5, 0.84), { color: C.umber, w: 9, p: 0.5, hand: 0.6 })
  k.wax(lane(0.06, 1.1, 0.08), { color: C.clay, w: 7, p: 0.5, hand: 0.6 })
  const shade = [...lane(0.1, 1.3, 0.6), ...lane(0.1, 1.3, 0.98).reverse()]
  k.hatch(shade, { angle: 30, gap: 6, p: 0.3, w: 2.1, ink: 'light', len: 60, coverage: 0.8 })
  k.wax(arc(at[0], at[1], cap + 2, G.th + 0.3, G.th + end - 0.2, 60), { color: C.umber, w: 6, p: 0.9, hand: 0.5 })
  k.wax(arc(at[0], at[1], cap + 1, G.th + end - 0.5, G.th + end + 0.34, 12), { color: C.clay, w: 6, p: 0.95, hand: 0.5 })
  k.pen(arc(at[0], at[1], cap + 1.5, G.th + 0.3, G.th + end + 0.3, 70), { ink: 'blue', w: 2.8, p: 0.62 })
  k.pen(outer, { ink: 'blue', w: 2.9, p: 0.66 })
  k.pen(G.line(0.05, 1.7, -0.012), { ink: 'deep', w: 2.6, p: 0.5 })

  const ca = Math.cos(G.th)
  const sa = Math.sin(G.th)
  const T = [sa, -ca]
  const V = [ca, sa]
  const mid = (G.r(0) + G.r(TAU)) / 2
  const half = (G.r(0) - G.r(TAU)) / 2
  const O = [at[0] + V[0] * mid, at[1] + V[1] * mid]
  const A = (u, v) => [O[0] + T[0] * u + V[0] * v, O[1] + T[1] * u + V[1] * v]
  rig.bone('head', { at: A(0, 0) })
  const s = (half / 26) * 1.1
  const armSpec = [
    [-16, -0.55, 84, 0.25],
    [-10, -0.3, 116, 0.5],
    [-4, -0.12, 136, 0.7],
    [2, 0.04, 150, 0.9],
    [8, 0.2, 130, 1.0],
    [13, 0.38, 108, 1.1],
    [18, 0.6, 80, 1.0]
  ]
  const arms = []
  const drawArm = (spec, n) => {
    const [v0, dir, len, droop] = spec
    const a0 = Math.atan2(T[1], T[0]) + dir
    const J = []
    const m = 6
    let p = A(34 * s, v0 * s)
    let a = a0
    for (let j = 0; j <= m; j++) {
      const t = j / m
      const rr = lerp(7, 1.7, Math.pow(t, 0.7)) * s
      J.push([p[0], p[1], rr, rr])
      a = a0 + droop * t * t + 0.2 * t * Math.sin(t * 3.4 + n * 1.7)
      p = [p[0] + (Math.cos(a) * len * s) / m, p[1] + (Math.sin(a) * len * s) / m]
    }
    const names = []
    for (let b = 0; b < 3; b++) {
      const name = `arm${n}_${b}`
      rig.bone(name, { parent: b === 0 ? 'head' : `arm${n}_${b - 1}`, at: [J[b * 2][0], J[b * 2][1]], tip: [J[b * 2 + 2][0], J[b * 2 + 2][1]] })
      names.push(name)
    }
    const Tb = tube(J, { step: 4, capStart: false, capEnd: true })
    const jj = [J[0], J[2], J[4], J[6]].map((q) => [q[0], q[1]])
    k.bind(rig.along(jj, names, 0.4), () => {
      coat(k, Tb.poly, { color: n % 2 ? C.peach : C.rose, w: 6 * s, angle: 20 + n * 11, tight: 0.5 })
      k.wax(Tb.mid.slice(1, -3), { color: n % 2 ? C.rose : C.clay, w: 3.2 * s, p: 0.6, hand: 0.5 })
      k.pen(Tb.top, { ink: 'blue', w: 2.3, p: 0.5 })
      k.pen([...Tb.bot, ...Tb.capEnd.slice().reverse()], { ink: 'blue', w: 2.2, p: 0.42 })
      if (n % 2 === 0) for (let j = 3; j < Tb.mid.length - 4; j += 4) k.dot(Tb.mid[j][0], Tb.mid[j][1] + 1.4 * s, 1.1, { ink: 'white' })
    })
    arms.push(names)
  }
  const orderArms = [0, 6, 1, 5, 2, 4, 3]
  k.bind(rig.rigid('root'), () => {
    const dark = dense([A(-4, -half + 2), A(6, -half * 0.5), A(8, 0), A(6, half * 0.5), A(-4, half - 2), A(-14, half * 0.4), A(-14, -half * 0.4)], true, 4)
    coat(k, dark, { color: C.bark, w: 8, angle: 60 })
  })
  for (const n of orderArms.slice(0, 3)) drawArm(armSpec[n], n)
  rig.bone('funnel', { parent: 'head', at: A(10 * s, 20 * s) })
  k.bind(rig.rigid('funnel'), () => {
    const fn = dense([A(4 * s, 15 * s), A(20 * s, 20 * s), A(34 * s, 31 * s), A(30 * s, 39 * s), A(14 * s, 33 * s), A(2 * s, 25 * s)], true, 3)
    coat(k, fn, { color: C.rose, w: 6 * s, angle: 30 })
    tint(k, fn, C.clay, { w: 4 * s, p: 0.5, angle: -40, coverage: 0.8 })
    k.pen(fn, { closed: true, ink: 'blue', w: 2.4, p: 0.56 })
    k.pen([A(30 * s, 31.5 * s), A(33 * s, 35 * s), A(30 * s, 38 * s)], { ink: 'deep', w: 2.2, p: 0.6 })
  })
  for (const n of orderArms.slice(3)) drawArm(armSpec[n], n)
  const headPoly = dense([A(-8 * s, -25 * s), A(10 * s, -27 * s), A(27 * s, -23 * s), A(40 * s, -14 * s), A(45 * s, -2 * s), A(42 * s, 11 * s), A(30 * s, 21 * s), A(12 * s, 25 * s), A(-8 * s, 24 * s)], true, 4)
  k.bind(rig.rigid('head'), () => {
    coat(k, headPoly, { color: C.peach, w: 10 * s, angle: 24 })
    tint(k, dense([A(-8 * s, -25 * s), A(10 * s, -27 * s), A(27 * s, -23 * s), A(40 * s, -14 * s), A(30 * s, -8 * s), A(10 * s, -12 * s), A(-8 * s, -10 * s)], true, 4), C.rose, { w: 7 * s, p: 0.8, angle: -20 })
    tint(k, dense([A(-6 * s, 10 * s), A(14 * s, 12 * s), A(34 * s, 12 * s), A(30 * s, 21 * s), A(12 * s, 25 * s), A(-6 * s, 24 * s)], true, 4), C.ivory, { w: 6 * s, p: 0.6, angle: 10, coverage: 0.9 })
    for (let j = 0; j < 9; j++) {
      const u = (2 + R() * 34) * s
      const v = (-22 + R() * 14) * s
      k.dot(...A(u, v), 1.6 + R() * 1.6, { tool: 'wax', color: C.clay, p: 0.9 })
    }
    k.pen(headPoly.slice(2, headPoly.length - 3), { ink: 'blue', w: 2.8, p: 0.64 })
    k.hatch(dense([A(0, 14 * s), A(20 * s, 15 * s), A(34 * s, 13 * s), A(28 * s, 22 * s), A(10 * s, 25 * s), A(-4 * s, 24 * s)], true, 4), { angle: 24, gap: 4.6, p: 0.36, w: 2.1, ink: 'blue', len: 22 })
  })
  const eyeAt = A(21 * s, 1 * s)
  const look = eye(k, rig, { at: eyeAt, r: 10.5 * s, skin: C.rose, iris: C.marigold, pupilR: 0.56, lw: 2.6, travel: 0.3 })
  k.bind(rig.rigid('root'), () => {
    const lip = []
    for (let j = 0; j <= 8; j++) {
      const f = j / 8
      const v = lerp(half + 3, -half - 1, f)
      lip.push(A(5 * Math.sin(Math.PI * f) - 2, v))
    }
    k.wax(lip, { color: C.ivory, w: 8, p: 1.12, hand: 0.4 })
    k.wax(lip.slice(0, 5).map((q) => [q[0] - T[0] * 5, q[1] - T[1] * 5]), { color: C.marigold, w: 4, p: 0.7, hand: 0.4 })
    k.pen(lip.map((q) => [q[0] + T[0] * 4, q[1] + T[1] * 4]), { ink: 'blue', w: 2.8, p: 0.66 })
    k.pen(lip.slice(0, 7).map((q) => [q[0] - T[0] * 4.4, q[1] - T[1] * 4.4]), { ink: 'blue', w: 2.4, p: 0.5 })
  })
  const R2 = rng('sea-rim-anim')
  const ph = armSpec.map(() => R2() * TAU)
  function pose(t, q = {}) {
    const breathe = Math.sin(t * 1.5)
    rig.set('head', { tx: T[0] * (1.6 * breathe + (q.tuck ?? 0) * -13), ty: T[1] * (1.6 * breathe + (q.tuck ?? 0) * -13), rot: 0.02 * Math.sin(t * 0.7) - 0.05 * (q.tuck ?? 0) })
    rig.set('funnel', { sx: 1 + 0.08 * Math.sin(t * 1.5 + 1), sy: 1 - 0.1 * Math.sin(t * 1.5 + 1), rot: 0.08 * Math.sin(t * 0.75) })
    for (let n = 0; n < arms.length; n++) {
      const names = arms[n]
      const idx = orderArms[n]
      wave(rig, names, t, { amp: 0.1 + 0.05 * Math.sin(ph[idx]), speed: 1.1 + 0.3 * Math.sin(ph[idx] * 2), lag: 0.9, grow: 1.5, phase: ph[idx], bias: (q.curl ?? 0) * 0.6 })
    }
    look.blink(Math.max(q.blink ?? 0, blinkAt(t, 5.3, 2)))
    if (q.look) look.look(q.look[0] - eyeAt[0], q.look[1] - eyeAt[1])
  }
  return { ink: k, rig, layer, pose, eyeAt, head: O }
}

export function smallAmmonite(k, rig, name, o = {}) {
  const s = o.s ?? 1
  const flip = o.flip ? -1 : 1
  const x = o.x ?? 0
  const y = o.y ?? 0
  const colors = { shell: C.sand, band: C.peach, rib: C.clay, body: C.rose, ...(o.colors ?? {}) }
  const ink = o.ink ?? 'blue'
  const X = (p) => [x + p[0] * s * flip, y + p[1] * s]
  rig.bone(name, { parent: o.parent ?? 'root', at: [x, y] })
  rig.bone(`${name}arms`, { parent: name, at: X([20, 22]) })
  const G = coil([0, 0], { theta: 1.15, W: 1.7, R: 30 })
  const lw = clamp(2 + 0.4 * s, 2, 2.6)
  k.bind(rig.rigid(`${name}arms`), () => {
    const specs = [[-0.5, 26], [-0.25, 34], [0, 30], [0.25, 36], [0.5, 26], [0.75, 20]]
    specs.forEach(([a, len], i) => {
      const b = [18 + i * 1.2, 20 + i * 1.6]
      const pts = [b, [b[0] + Math.cos(a) * len * 0.5, b[1] + Math.sin(a) * len * 0.5 + 2], [b[0] + Math.cos(a + 0.35) * len, b[1] + Math.sin(a + 0.35) * len + 5]].map(X)
      k.wax(pts, { color: i % 2 ? colors.body : colors.band, w: Math.max(2.6, 3 * s), p: 0.95, hand: 0.5 })
      if (s > 0.8 && i % 2 === 0) k.pen(pts, { ink, w: 2, p: 0.45, hand: 0.5 })
    })
  })
  k.bind(rig.rigid(name), () => {
    const disc = G.line(0, TAU, 0, Infinity, 0.25).map(X)
    coat(k, disc, { color: colors.shell, w: Math.max(4, 8 * s), angle: 30, inset: 1 })
    k.wax(G.line(0.3, TAU * 1.9, 0.5, Infinity, 0.3).map(X), { color: colors.band, w: Math.max(3, 5 * s), p: 0.8, hand: 0.5 })
    const n = s > 0.8 ? 12 : 8
    for (let i = 0; i < n; i++) {
      const phi = 0.25 + (i / n) * (TAU - 0.5)
      k.wax(G.rib(phi, 0.06, 0.9, 0.08, Infinity, 3).map(X), { color: colors.rib, w: Math.max(2.4, 2.6 * s), p: 0.75, hand: 0.4 })
    }
    k.pen(G.line(TAU, TAU * 2.6, 0, Infinity, 0.3).map(X), { ink, w: lw, p: 0.6, hand: 0.5 })
    k.pen(disc, { ink, w: lw, p: 0.62 })
    const head = dense([[14, 16], [24, 14], [29, 20], [26, 28], [16, 30]].map(X), true, 3)
    coat(k, head, { color: colors.body, w: Math.max(3, 4 * s), angle: 10, inset: 0.6 })
    k.pen(head.slice(1, head.length - 2), { ink, w: lw, p: 0.56 })
    k.dot(...X([22, 21]), Math.max(1.3, 1.7 * s), { ink: 'night' })
  })
  const R = rng('sea-small-ammonite', name)
  const ph = R() * TAU
  return (t, q = {}) => {
    const dx = (q.dx ?? 0) + (o.rx ?? 14) * Math.sin(t * (o.speed ?? 0.21) + ph)
    const dy = (q.dy ?? 0) + (o.ry ?? 9) * Math.sin(t * (o.speed ?? 0.21) * 1.7 + ph * 2)
    rig.set(name, { tx: dx, ty: dy, rot: 0.12 * Math.sin(t * 0.5 + ph) * flip })
    rig.set(`${name}arms`, { rot: (0.16 * Math.sin(t * 1.3 + ph) + 0.1) * flip, sx: 1 + 0.08 * Math.sin(t * 1.3 + ph + 1) })
    return [x + dx, y + dy]
  }
}
