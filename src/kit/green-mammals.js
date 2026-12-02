import { C } from './palette.js'
import { rng, TAU, clamp } from '../engine/rng.js'
import { dense, ellipse, arc, spline } from '../engine/geom.js'
import { coat, tint, eye, blinkAt } from './beast.js'

function furTicks(ink, pts, s, o = {}) {
  for (let i = 1; i < pts.length - 1; i += 2) {
    const a = pts[i - 1]
    const b = pts[i + 1]
    const tx = b[0] - a[0]
    const ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    const nx = ty / l
    const ny = -tx / l
    const p = pts[i]
    ink.pen([p, [p[0] - nx * 3 * s - (tx / l) * 2 * s, p[1] - ny * 3 * s - (ty / l) * 2 * s]], { ink: o.ink ?? 'blue', w: 2, p: o.p ?? 0.5, hand: 0.2 })
  }
}

export function runner(ink, rig, o = {}) {
  const s = o.s ?? 1
  const n = o.name ?? 'r'
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const lw = clamp(2.3 * Math.sqrt(s), 2, 2.7)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
  rig.bone(n, { parent: null, at: [0, 0] })
  rig.bone(`${n}Body`, { parent: n, at: P([0, -8]) })
  rig.bone(`${n}Hip`, { parent: `${n}Body`, at: P([-10, -8]) })
  rig.bone(`${n}Head`, { parent: `${n}Body`, at: P([14, -11]) })
  rig.bone(`${n}Tail`, { parent: `${n}Hip`, at: P([-17, -8]) })
  rig.bone(`${n}FL`, { parent: `${n}Body`, at: P([9, -6]) })
  rig.bone(`${n}FN`, { parent: `${n}Body`, at: P([11, -6]) })
  rig.bone(`${n}BL`, { parent: `${n}Hip`, at: P([-10, -6]) })
  rig.bone(`${n}BN`, { parent: `${n}Hip`, at: P([-8, -6]) })
  ink.bind(rig.rigid(n), () => ink.scribble(ellipse(...P([2, 0.6]), 20 * s, 2.6 * s, 12), { color: C.bark, w: 2.6 * s, p: 0.6, angle: 2, register: 0 }))
  const legDraw = (bone, pts, dark) => {
    ink.bind(rig.rigid(bone), () => {
      ink.wax(PP(pts), { color: dark ? C.bark : C.umber, w: 3.4 * s, p: 1.1, hand: 0.2 })
      const e = PP(pts)[pts.length - 1]
      ink.wax([e, [e[0] + 3 * s, e[1] + 0.4]], { color: C.peach, w: 2.4 * s, p: 1.1, hand: 0.1 })
      if (!dark) pen(PP(pts), { p: 0.5, w: 2 })
    })
  }
  legDraw(`${n}BL`, [[-10, -6], [-14, -2], [-10, 0]], true)
  legDraw(`${n}FL`, [[9, -6], [10, -2], [12, 0]], true)
  ink.bind(rig.rigid(`${n}Tail`), () => {
    const tail = spline(PP([[-17, -8], [-26, -10], [-36, -16], [-44, -16], [-50, -12]]), false, 3)
    ink.wax(tail, { color: C.umber, w: 3.4 * s, p: 1.1, hand: 0.3 })
    ink.wax(tail.slice(Math.floor(tail.length * 0.6)), { color: C.bark, w: 3.6 * s, p: 1.1, hand: 0.3 })
    pen(tail.map((q) => [q[0], q[1] - 1.4]), { p: 0.5, w: 2 })
  })
  ink.bind(rig.rigid(`${n}Hip`), () => {
    const hip = ellipse(...P([-11, -9]), 9 * s, 8 * s, 14)
    coat(ink, hip, { color: C.clay, w: 5 * s, angle: 30 })
    tint(ink, dense(PP([[-20, -10], [-14, -17], [-4, -16], [-6, -10]]), true, 3), C.umber, { w: 4 * s, p: 0.8, angle: -20 })
    pen(arc(...P([-11, -9]), 9 * s, Math.PI * 0.9, Math.PI * 1.7, 8, 8 * s), { p: 0.6 })
  })
  ink.bind(rig.rigid(`${n}Body`), () => {
    const body = dense(PP([[-12, -16], [0, -18], [12, -15], [17, -9], [12, -3], [0, -2], [-10, -3]]), true, 3)
    coat(ink, body, { color: C.clay, w: 6 * s, angle: 20 })
    tint(ink, dense(PP([[-12, -16], [0, -18], [12, -15], [10, -12], [-2, -13]]), true, 3), C.umber, { w: 4 * s, p: 0.85, angle: -10 })
    tint(ink, dense(PP([[-6, -5], [6, -4], [12, -5], [6, -2], [-4, -2]]), true, 3), C.ivory, { w: 3 * s, p: 0.9, angle: 0 })
    ink.wax(PP([[-10, -12], [0, -14], [10, -12]]), { color: C.sand, w: 1.6 * s, p: 0.9, hand: 0.2 })
    const back = spline(PP([[-12, -16], [0, -18], [12, -15]]), false, 3)
    pen(back, { p: 0.6 })
    furTicks(ink, back, s, { p: 0.45 })
    pen(spline(PP([[-6, -2.4], [6, -2.2], [12, -4]]), false, 3), { p: 0.5, w: 2 })
  })
  legDraw(`${n}BN`, [[-8, -6], [-12, -2], [-7, 0]], false)
  legDraw(`${n}FN`, [[11, -6], [12, -2], [14, 0]], false)
  ink.bind(rig.rigid(`${n}Head`), () => {
    const head = dense(PP([[10, -16], [16, -19], [22, -17], [28, -12], [29, -9.5], [24, -8], [16, -6], [11, -9]]), true, 3)
    coat(ink, head, { color: C.clay, w: 4 * s, angle: 10 })
    tint(ink, dense(PP([[12, -16], [17, -19], [23, -17], [18, -14]]), true, 3), C.umber, { w: 3 * s, p: 0.8, angle: -20 })
    tint(ink, dense(PP([[17, -9], [24, -9], [28, -10], [22, -7], [16, -7]]), true, 3), C.ivory, { w: 2.4 * s, p: 0.9 })
    const ear = ellipse(...P([14, -20]), 3.6 * s, 4.2 * s, 10, -0.3)
    coat(ink, ear, { color: C.clay, w: 2.6 * s, angle: 0 })
    tint(ink, ellipse(...P([14.4, -19.6]), 2 * s, 2.6 * s, 8, -0.3), C.rose, { w: 2 * s, p: 0.9, register: 0 })
    ink.pen(ear, { closed: true, ink: 'blue', w: 2, p: 0.62 })
    pen(spline(PP([[10, -16], [16, -19], [22, -17], [28, -12], [29, -9.5]]), false, 3), { p: 0.62 })
    pen(spline(PP([[29, -9.5], [24, -8], [16, -6.5]]), false, 3), { p: 0.55, w: 2 })
    ink.dot(...P([29, -10.4]), 1.3 * s, { tool: 'wax', color: C.rose, p: 1.15 })
    for (const [a, l] of [[-0.25, 9], [0.05, 10], [0.35, 8]]) ink.pen([P([26, -10]), P([26 + Math.cos(a) * l, -10 + Math.sin(a) * l])], { ink: 'light', w: 2, p: 0.6, hand: 0.1 })
  })
  const look = eye(ink, rig, { at: P([20.5, -13.5]), r: 2.4 * s, bone: `${n}Head`, pupil: `${n}Pu`, lid: `${n}Li`, skin: C.clay, pupilR: 0.82, white: C.ivory, dark: C.black, lw: 2, travel: 0.15 })
  const phase = rng('runner', n)() * 10

  function pose(t, q) {
    const tt = t + phase
    const flip = q.flip ? -1 : 1
    rig.set(n, { tx: q.x, ty: q.y - (q.hop ?? 0), sx: flip, rot: (q.slope ?? 0) * flip })
    const run = q.run ?? 0
    const ph = (q.dist ?? 0) / (24 * s)
    const g = Math.sin(ph * TAU)
    const up = q.sit ?? 0
    rig.set(`${n}Body`, { rot: -up * 0.9 + run * g * 0.08, ty: -run * Math.max(0, g) * 3 * s, sx: 1 + run * g * 0.1 })
    rig.set(`${n}Hip`, { rot: up * 0.9 - run * g * 0.14 })
    rig.set(`${n}Head`, { rot: up * 0.75 + (q.sniff ?? 0) * 0.12 * Math.sin(tt * 18) + (q.cock ?? 0), ty: (q.sniff ?? 0) * Math.sin(tt * 18) * 0.6 })
    rig.set(`${n}Tail`, { rot: -up * 0.4 + 0.1 * Math.sin(tt * 3) - run * 0.15 + run * g * 0.12 })
    rig.set(`${n}FL`, { rot: run * Math.sin(ph * TAU + 0.6) * 0.8 + up * -0.6 + (q.paw ?? 0) * Math.sin(tt * 12) * 0.5 })
    rig.set(`${n}FN`, { rot: run * Math.sin(ph * TAU + 0.9) * 0.8 + up * -0.8 + (q.paw ?? 0) * Math.sin(tt * 12 + 1.5) * 0.5 })
    rig.set(`${n}BL`, { rot: run * Math.sin(ph * TAU + 3.4) * 0.8 - up * 0.9 })
    rig.set(`${n}BN`, { rot: run * Math.sin(ph * TAU + 3.7) * 0.8 - up * 0.9 })
    look.blink(blinkAt(tt, 3.6, phase))
    rig.solve()
    if (q.look) {
      const h = rig.point(`${n}Head`, P([20.5, -13.5]))
      look.look((q.look[0] - h[0]) * flip, q.look[1] - h[1])
    }
  }
  return { pose }
}

export function washer(ink, rig, o = {}) {
  const s = o.s ?? 1
  const n = o.name ?? 'w'
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const lw = clamp(2.2 * Math.sqrt(s), 2, 2.6)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
  rig.bone(n, { parent: null, at: [0, 0] })
  rig.bone(`${n}Body`, { parent: n, at: P([0, -4]) })
  rig.bone(`${n}Head`, { parent: `${n}Body`, at: P([5, -26]) })
  rig.bone(`${n}PF`, { parent: `${n}Body`, at: P([6, -20]) })
  rig.bone(`${n}PN`, { parent: `${n}Body`, at: P([8, -19]) })
  rig.bone(`${n}Tail`, { parent: n, at: P([-8, -2]) })
  ink.bind(rig.rigid(n), () => ink.scribble(ellipse(...P([4, 1]), 16 * s, 2.6 * s, 12), { color: C.pine, w: 2.6 * s, p: 0.6, angle: 2, register: 0 }))
  ink.bind(rig.rigid(`${n}Tail`), () => {
    const tail = spline(PP([[-8, -2], [-18, 0], [-30, -1], [-38, -6], [-40, -13]]), false, 3)
    ink.wax(tail, { color: C.umber, w: 3.2 * s, p: 1.1, hand: 0.3 })
    pen(tail.map((q) => [q[0], q[1] - 1.3]), { p: 0.5, w: 2 })
  })
  ink.bind(rig.rigid(`${n}PF`), () => {
    ink.wax(PP([[6, -20], [10, -24], [13, -28]]), { color: C.bark, w: 3 * s, p: 1.1, hand: 0.2 })
    ink.dot(...P([13.5, -28.5]), 1.6 * s, { tool: 'wax', color: C.peach, p: 1.1 })
  })
  ink.bind(rig.rigid(`${n}Body`), () => {
    const body = dense(PP([[-10, 0], [-12, -10], [-8, -20], [0, -27], [8, -26], [11, -18], [10, -8], [6, 0]]), true, 3)
    coat(ink, body, { color: C.clay, w: 5 * s, angle: 70 })
    tint(ink, dense(PP([[-10, 0], [-12, -10], [-8, -20], [-2, -25], [-4, -14], [-6, -4]]), true, 3), C.umber, { w: 4 * s, p: 0.85, angle: 70 })
    tint(ink, dense(PP([[4, -22], [9, -20], [10, -8], [6, -2], [2, -8]]), true, 3), C.ivory, { w: 3 * s, p: 0.9, angle: 80 })
    const thigh = ellipse(...P([-3, -6]), 8 * s, 6.5 * s, 12)
    tint(ink, thigh, C.umber, { w: 3.4 * s, p: 0.6, angle: 30 })
    pen(arc(...P([-3, -6]), 8 * s, Math.PI * 0.9, Math.PI * 1.8, 8, 6.5 * s), { p: 0.5, w: 2 })
    ink.wax(PP([[2, -0.5], [10, 0]]), { color: C.peach, w: 2.4 * s, p: 1.1, hand: 0.1 })
    const back = spline(PP([[6, 0], [-10, 0], [-12, -10], [-8, -20], [0, -27]]), false, 3)
    pen(back, { p: 0.6 })
    furTicks(ink, back.slice(4), s, { p: 0.45 })
    pen(spline(PP([[8, -26], [11, -18], [10, -8], [6, 0]]), false, 3), { p: 0.55 })
  })
  ink.bind(rig.rigid(`${n}Head`), () => {
    const head = dense(PP([[-1, -30], [4, -35], [10, -34], [15, -30], [19, -26.5], [15, -24], [8, -23], [1, -25]]), true, 3)
    coat(ink, head, { color: C.clay, w: 3.6 * s, angle: 10 })
    tint(ink, dense(PP([[-1, -30], [4, -35], [10, -34], [6, -31]]), true, 3), C.umber, { w: 3 * s, p: 0.8 })
    const ear = ellipse(...P([2, -36]), 3.4 * s, 4 * s, 10, -0.4)
    coat(ink, ear, { color: C.clay, w: 2.4 * s, angle: 0 })
    tint(ink, ellipse(...P([2.4, -35.6]), 1.9 * s, 2.4 * s, 8, -0.4), C.rose, { w: 1.8 * s, p: 0.9, register: 0 })
    ink.pen(ear, { closed: true, ink: 'blue', w: 2, p: 0.62 })
    pen(spline(PP([[-1, -30], [4, -35], [10, -34], [15, -30], [19, -26.5]]), false, 3), { p: 0.6 })
    ink.dot(...P([19.2, -27]), 1.2 * s, { tool: 'wax', color: C.rose, p: 1.15 })
    for (const [a, l] of [[-0.2, 7], [0.1, 8], [0.4, 6]]) ink.pen([P([16, -26]), P([16 + Math.cos(a) * l, -26 + Math.sin(a) * l])], { ink: 'light', w: 2, p: 0.6, hand: 0.1 })
  })
  const look = eye(ink, rig, { at: P([10, -30]), r: 2.1 * s, bone: `${n}Head`, pupil: `${n}Pu`, lid: `${n}Li`, skin: C.clay, pupilR: 0.82, white: C.ivory, dark: C.black, lw: 2, travel: 0.15 })
  ink.bind(rig.rigid(`${n}PN`), () => {
    ink.wax(PP([[8, -19], [12, -23], [15, -27]]), { color: C.clay, w: 3.2 * s, p: 1.1, hand: 0.2 })
    pen(PP([[8, -18], [12, -22.5], [15, -26.5]]), { p: 0.5, w: 2 })
    ink.dot(...P([15.5, -27.5]), 1.7 * s, { tool: 'wax', color: C.peach, p: 1.1 })
  })
  const phase = rng('washer', n)() * 10

  function pose(t, q) {
    const tt = t + phase
    const flip = q.flip ? -1 : 1
    rig.set(n, { tx: q.x, ty: q.y, sx: flip })
    const w = q.wash ?? 0
    const c = tt * 7
    rig.set(`${n}Body`, { rot: 0.02 * Math.sin(tt * 1.3) + w * 0.06, sy: 1 + 0.02 * Math.sin(tt * 3.1) })
    rig.set(`${n}Head`, { rot: w * (0.35 + 0.12 * Math.sin(c)) + (q.cock ?? 0), ty: w * 1.2 * Math.sin(c) })
    rig.set(`${n}PF`, { rot: -w * (0.5 + 0.35 * Math.sin(c)), tx: w * 1.4 * Math.cos(c) })
    rig.set(`${n}PN`, { rot: -w * (0.5 + 0.35 * Math.sin(c + 0.8)), tx: w * 1.4 * Math.cos(c + 0.8) })
    rig.set(`${n}Tail`, { rot: 0.08 * Math.sin(tt * 1.1) })
    look.blink(Math.max(w * (0.6 + 0.4 * Math.sin(c)), blinkAt(tt, 3.4, phase)))
    rig.solve()
    if (q.look) {
      const h = rig.point(`${n}Head`, P([10, -30]))
      look.look((q.look[0] - h[0]) * flip, q.look[1] - h[1])
    }
  }
  return { pose }
}

export function nestBird(ink, rig, o = {}) {
  const s = o.s ?? 1
  const n = o.name ?? 'nb'
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: 2.2, p: 0.62, ...q })
  rig.bone(n, { parent: null, at: [0, 0] })
  rig.bone(`${n}Head`, { parent: n, at: P([4, -12]) })
  rig.bone(`${n}Tail`, { parent: n, at: P([-8, -8]) })
  rig.bone(`${n}K1`, { parent: n, at: P([-2, 2]) })
  rig.bone(`${n}K2`, { parent: n, at: P([6, 2]) })
  for (const [b, x] of [[`${n}K1`, -2], [`${n}K2`, 6]]) {
    ink.bind(rig.rigid(b), () => {
      const h = ellipse(...P([x, -2]), 3.6 * s, 3.4 * s, 10)
      coat(ink, h, { color: C.butter, w: 2.4 * s, angle: 0 })
      ink.wax(PP([[x + 1, -3.5], [x + 3.5, -6], [x + 5, -3.5]]), { color: C.marigold, w: 2 * s, p: 1.1, hand: 0.1 })
      ink.pen(h, { closed: true, ink: 'blue', w: 2, p: 0.55 })
      ink.dot(...P([x + 0.6, -3]), 0.6 * s + 0.4, { ink: 'night' })
    })
  }
  ink.bind(rig.rigid(`${n}Tail`), () => {
    const tail = PP([[-8, -8], [-20, -16], [-22, -12], [-10, -4]])
    coat(ink, tail, { color: C.navy, w: 2.6 * s, angle: -30 })
    pen(tail.slice(0, 3), { p: 0.6 })
  })
  ink.bind(rig.rigid(n), () => {
    const body = ellipse(...P([0, -5]), 10 * s, 7 * s, 14)
    coat(ink, body, { color: C.teal, w: 4 * s, angle: 20 })
    tint(ink, ellipse(...P([4, -3]), 6 * s, 4 * s, 10), C.ivory, { w: 3 * s, p: 0.9, register: 0 })
    tint(ink, ellipse(...P([-3, -7]), 6 * s, 3.5 * s, 10), C.navy, { w: 3 * s, p: 0.7, angle: -20 })
    pen(arc(...P([0, -5]), 10 * s, Math.PI * 1.0, Math.PI * 1.9, 8, 7 * s), { p: 0.6 })
  })
  ink.bind(rig.rigid(`${n}Head`), () => {
    const head = ellipse(...P([5, -13]), 5.4 * s, 5 * s, 12)
    coat(ink, head, { color: C.teal, w: 3 * s, angle: 0 })
    ink.wax(PP([[1, -16], [5, -18.4], [9, -16]]), { color: C.black, w: 2.4 * s, p: 1.1, hand: 0.1 })
    tint(ink, ellipse(...P([7, -11]), 3 * s, 2 * s, 8), C.ivory, { w: 2 * s, p: 0.9, register: 0 })
    const beak = PP([[10, -14], [14.5, -12.6], [10, -11.4]])
    coat(ink, beak, { color: C.bark, w: 1.6 * s, inset: 0 })
    ink.pen([...beak, beak[0]], { ink: 'night', w: 2, p: 0.7, hand: 0.1 })
    pen(arc(...P([5, -13]), 5.4 * s, Math.PI * 0.9, Math.PI * 2.1, 10, 5 * s), { p: 0.6 })
    ink.dot(...P([7.4, -14]), 1 * s + 0.3, { ink: 'night' })
    ink.pen([P([7.9, -14.6]), P([8.3, -15])], { ink: 'white', w: 2, p: 1, hand: 0 })
  })
  return {
    pose(t, q) {
      rig.set(n, { tx: q.x, ty: q.y, sy: 1 + 0.02 * Math.sin(t * 2.6) })
      rig.set(`${n}Head`, { sx: q.turn ?? 1, rot: (q.cock ?? 0), ty: -(q.up ?? 0) * 2 })
      rig.set(`${n}Tail`, { rot: 0.1 * Math.sin(t * 1.7) + (q.flick ?? 0) * 0.4 })
      rig.set(`${n}K1`, { ty: -(q.k1 ?? 0) * 5 * s + (1 - (q.k1 ?? 0)) * 6 * s })
      rig.set(`${n}K2`, { ty: -(q.k2 ?? 0) * 5 * s + (1 - (q.k2 ?? 0)) * 6 * s })
    }
  }
}
