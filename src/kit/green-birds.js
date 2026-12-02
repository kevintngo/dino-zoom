import { C } from './palette.js'
import { rng, TAU, lerp, clamp, smooth, ease } from '../engine/rng.js'
import { dense, ellipse, arc } from '../engine/geom.js'
import { coat, tint, eye, blinkAt } from './beast.js'

const bendOf = (J) => {
  const dx = J[2][0] - J[0][0]
  const dy = J[2][1] - J[0][1]
  return (J[1][0] - J[0][0]) * -dy + (J[1][1] - J[0][1]) * dx < 0 ? -1 : 1
}

export function stepper(dist, hs) {
  const k = Math.floor(dist / hs)
  const frac = dist / hs - k
  return { k, frac, swing: k % 2 ? 'N' : 'F' }
}

function feetAt(dist, hs, lift, moving = 1) {
  const { k, frac, swing } = stepper(dist, hs)
  const e = ease.sine(frac)
  const out = {}
  for (const tag of ['F', 'N']) {
    const off = tag === 'F' ? 0 : 0.5
    if (tag === swing) {
      const from = (k - 1) * hs + hs * off - dist
      const to = (k + 1) * hs + hs * off - dist
      out[tag] = { dx: lerp(from, to, e), lift: Math.sin(Math.PI * frac) * lift * moving }
    } else out[tag] = { dx: k * hs + hs * off - dist, lift: 0 }
  }
  return out
}

export function groundBird(ink, rig, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const n = o.name ?? 'm'
  const lw = clamp(2.4 * Math.sqrt(s), 2.2, 3)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.64, ...q })
  rig.bone(`${n}`, { parent: null, at: [0, 0] })
  rig.bone(`${n}Body`, { parent: n, at: P([2, -30]) })
  rig.bone(`${n}Tail`, { parent: `${n}Body`, at: P([-24, -38]) })
  rig.bone(`${n}Neck`, { parent: `${n}Body`, at: P([16, -44]) })
  rig.bone(`${n}Head`, { parent: `${n}Neck`, at: P([24, -56]) })
  rig.bone(`${n}Knot`, { parent: `${n}Head`, at: P([22, -68]) })
  const legJ = (dx) => [P([3 + dx, -22]), P([-2 + dx, -11]), P([3 + dx, -1.5]), P([13 + dx, 0])]
  const far = legJ(-6)
  const near = legJ(0)
  const legs = {}
  for (const [tag, J] of [['F', far], ['N', near]]) {
    rig.bone(`${n}Th${tag}`, { parent: `${n}Body`, at: J[0], tip: J[1] })
    rig.bone(`${n}Sh${tag}`, { parent: `${n}Th${tag}`, at: J[1], tip: J[2] })
    rig.bone(`${n}Ft${tag}`, { parent: `${n}Sh${tag}`, at: J[2], tip: J[3] })
    legs[tag] = J
  }
  const bend = bendOf(near)
  ink.bind(rig.rigid(n), () => {
    const sh = ellipse(...P([6, 0.5]), 30 * s, 4.2 * s, 16)
    ink.scribble(sh, { color: C.pine, w: 4 * s, p: 0.75, angle: 4, register: 0 })
    ink.hatch(ellipse(...P([10, 0.8]), 24 * s, 3.4 * s, 12), { angle: 20, gap: 4, p: 0.4, w: 2, ink: 'blue', len: 10 })
  })
  const leg = (tag, dark) => {
    const J = legs[tag]
    const col = dark ? C.clay : C.sand
    ink.bind(rig.rigid(`${n}Sh${tag}`), () => {
      ink.wax([J[1], J[2]], { color: col, w: 3.6 * s, p: 1.1, hand: 0.2 })
      pen([[J[1][0] + 2, J[1][1]], [J[2][0] + 2, J[2][1]]], { ink: dark ? 'sepia' : 'blue', p: 0.55, w: lw * 0.85, hand: 0.3 })
    })
    ink.bind(rig.rigid(`${n}Ft${tag}`), () => {
      for (const [dx, dy] of [[11, 1], [8, 2.6], [-6, 1]]) {
        const toe = [J[2], [J[2][0] + dx * s * 0.55, J[2][1] + dy * s * 0.5], [J[2][0] + dx * s, J[2][1] + dy * s]]
        ink.wax(toe, { color: col, w: 2.6 * s, p: 1.1, hand: 0.2 })
        if (!dark) pen(toe.map((q) => [q[0], q[1] - 1]), { p: 0.5, w: lw * 0.8, hand: 0.3 })
      }
    })
    ink.bind(rig.rigid(`${n}Th${tag}`), () => {
      const th = dense([J[0], [J[0][0] + 6 * s, J[0][1] + 4 * s], [J[1][0] + 3 * s, J[1][1]], [J[1][0] - 3 * s, J[1][1] - 1 * s], [J[0][0] - 6 * s, J[0][1] + 2 * s]], true, 3)
      coat(ink, th, { color: dark ? C.umber : C.stone, w: 4 * s, angle: 70 })
      if (!dark) pen(th.slice(2, 8), { p: 0.5, w: lw * 0.85 })
    })
  }
  leg('F', true)
  ink.bind(rig.rigid(`${n}Tail`), () => {
    const tail = dense(PP([[-20, -42], [-36, -50], [-46, -52], [-44, -44], [-30, -34], [-20, -32]]), true, 4)
    coat(ink, tail, { color: C.umber, w: 6 * s, angle: -20 })
    tint(ink, tail, C.bark, { w: 4 * s, p: 0.6, angle: -24 })
    for (const y of [-49, -45]) ink.wax(PP([[-30, y + 4], [-44, y]]), { color: C.sand, w: 2 * s, p: 0.9, hand: 0.2 })
    pen(PP([[-22, -43], [-36, -50.5], [-46, -52], [-44, -44], [-30, -34]]), { p: 0.6 })
  })
  ink.bind(rig.rigid(`${n}Body`), () => {
    const body = dense(PP([[-26, -40], [-20, -50], [-4, -54], [14, -50], [24, -40], [26, -28], [18, -16], [2, -12], [-14, -16], [-24, -26]]), true, 4)
    coat(ink, body, { color: C.sand, w: 12 * s, angle: 20 })
    const breast = dense(PP([[12, -50], [22, -44], [26, -32], [20, -20], [10, -16], [6, -28], [6, -42]]), true, 4)
    coat(ink, breast, { color: C.dusk, w: 8 * s, angle: 70 })
    tint(ink, breast, C.slate, { w: 6 * s, p: 0.6, angle: 60, coverage: 0.8 })
    const flank = dense(PP([[-22, -34], [-6, -40], [8, -34], [10, -22], [0, -14], [-14, -17], [-22, -26]]), true, 4)
    coat(ink, flank, { color: C.umber, w: 8 * s, angle: 30 })
    for (const [x, y] of [[-14, -32], [-6, -34], [2, -30], [-10, -24], [-2, -22], [6, -24]]) ink.wax(PP([[x, y], [x + 5, y + 6]]), { color: C.ivory, w: 2.4 * s, p: 1.05, hand: 0.2 })
    for (const [x, y] of [[14, -36], [18, -30], [12, -26], [17, -22]]) pen(PP([[x - 2, y - 1.5], [x, y + 1], [x + 2, y - 1.5]]), { ink: 'white', p: 0.9, w: 2, hand: 0.2 })
    pen(dense(PP([[-24, -26], [-14, -16], [2, -12], [18, -16], [26, -28], [24, -40], [18, -47]]), false, 4), { p: 0.64 })
    ink.hatch(dense(PP([[-20, -24], [-8, -17], [6, -14], [10, -20], [-4, -22]]), true, 4), { angle: 64, gap: 4, p: 0.42, w: 2, ink: 'blue', len: 12 })
    const wing = dense(PP([[-4, -52], [-20, -50], [-30, -42], [-26, -36], [-10, -36], [4, -42]]), true, 4)
    coat(ink, wing, { color: C.umber, w: 7 * s, angle: -10 })
    tint(ink, wing, C.sand, { w: 4 * s, p: 0.6, angle: 20, coverage: 0.8 })
    for (const [x, y] of [[-8, -46], [-16, -45], [-22, -41]]) ink.dot(...P([x, y]), 1.3 * s + 0.4, { ink: 'night' })
    pen(dense(PP([[4, -42], [-10, -36], [-26, -36], [-30, -42]]), false, 4), { p: 0.55, w: lw * 0.9 })
    pen(dense(PP([[-24, -40], [-20, -50], [-4, -54], [8, -52]]), false, 4), { p: 0.62 })
  })
  leg('N', false)
  ink.bind(rig.rigid(`${n}Neck`), () => {
    const neck = dense(PP([[8, -48], [16, -58], [24, -62], [30, -56], [26, -46], [18, -40]]), true, 4)
    coat(ink, neck, { color: C.dusk, w: 6 * s, angle: 70 })
    tint(ink, neck, C.slate, { w: 4 * s, p: 0.5, angle: 60 })
    pen(PP([[26, -46], [30, -54]]), { p: 0.55, w: lw * 0.9 })
  })
  ink.bind(rig.rigid(`${n}Knot`), () => {
    const knot = dense(PP([[21, -67], [22, -75], [27, -80], [33, -80], [34, -75], [29, -74], [25, -70]]), true, 3)
    coat(ink, knot, { color: C.black, w: 3.6 * s, angle: 30 })
    pen(knot, { closed: true, ink: 'night', p: 0.7, w: lw * 0.85 })
  })
  ink.bind(rig.rigid(`${n}Head`), () => {
    const head = ellipse(...P([27, -60]), 10 * s, 9 * s, 16)
    coat(ink, head, { color: C.umber, w: 6 * s, angle: 20 })
    const face = dense(PP([[24, -58], [30, -56], [36, -55], [36, -50], [28, -48], [22, -52]]), true, 3)
    coat(ink, face, { color: C.ivory, w: 4 * s, angle: 0 })
    ink.wax(PP([[19, -62], [26, -66], [34, -64]]), { color: C.ivory, w: 2.4 * s, p: 1.1, hand: 0.2 })
    ink.wax(PP([[22, -52], [28, -50], [35, -51]]), { color: C.black, w: 2 * s, p: 1, hand: 0.2 })
    const beak = PP([[35, -62], [42, -59.5], [36, -56.5]])
    coat(ink, beak, { color: C.bark, w: 2.6 * s, angle: 10, inset: 0 })
    pen([...beak, beak[0]], { ink: 'night', p: 0.75, w: lw * 0.8, hand: 0.2 })
    pen(arc(...P([27, -60]), 10 * s, Math.PI * 1.0, Math.PI * 1.9, 10, 9 * s), { p: 0.62 })
  })
  const look = eye(ink, rig, { at: P([29.5, -61]), r: 3.2 * s, bone: `${n}Head`, pupil: `${n}Pupil`, lid: `${n}Lid`, skin: C.umber, iris: C.bark, pupilR: 0.7, white: C.ivory, lw: lw * 0.8, travel: 0.25 })
  const R = rng('bird', n)
  const phase = R() * 10

  function pose(t, q) {
    const tt = t + phase
    const flip = q.flip ? -1 : 1
    rig.set(n, { tx: q.x, ty: q.y, sx: flip })
    const hs = 14 * s
    const f = feetAt(q.dist ?? 0, hs, 7 * s, q.moving ?? 0)
    const st = stepper(q.dist ?? 0, hs)
    const bob = (q.moving ?? 0) * Math.abs(Math.sin(Math.PI * st.frac)) * 2 * s
    const breathe = Math.sin(tt * 2.4)
    rig.set(`${n}Body`, { ty: -bob + (q.crouch ?? 0) * 3 * s, rot: (q.tip ?? 0) * 0.25 + 0.03 * Math.sin(st.frac * TAU) * (q.moving ?? 0), sy: 1 + 0.012 * breathe })
    const hold = (q.moving ?? 0) * hs * (0.3 * (1 - 2 * smooth(0, 0.8, st.frac)) + 0.6 * smooth(0.8, 1, st.frac))
    rig.set(`${n}Neck`, { rot: (q.peck ?? 0) * 0.9 + (q.tip ?? 0) * 0.2, tx: hold * 0.6 })
    rig.set(`${n}Head`, { rot: (q.peck ?? 0) * 0.5 + (q.cock ?? 0), tx: hold * 0.4 })
    rig.set(`${n}Tail`, { rot: 0.06 * Math.sin(tt * 1.3) + (q.flick ?? 0) * 0.3 - (q.tip ?? 0) * 0.3 })
    rig.set(`${n}Knot`, { rot: 0.12 * Math.sin(st.frac * TAU) * (q.moving ?? 0) + 0.04 * Math.sin(tt * 3.1) + (q.peck ?? 0) * 0.2 })
    look.blink(blinkAt(tt, 3.3, phase))
    rig.solve()
    if (q.look) {
      const h = rig.point(`${n}Head`, P([29.5, -61]))
      look.look((q.look[0] - h[0]) * flip, q.look[1] - h[1])
    }
    for (const tag of ['F', 'N']) {
      const J = legs[tag]
      const ft = f[tag]
      const target = rig.point(n, [J[2][0] + ft.dx, J[2][1] - ft.lift])
      rig.ik(`${n}Th${tag}`, `${n}Sh${tag}`, target, bend)
      const sh = rig.get(`${n}Sh${tag}`)
      const th = rig.get(`${n}Th${tag}`)
      const bodyRot = rig.get(`${n}Body`).rot
      rig.set(`${n}Ft${tag}`, { rot: -(sh.rot + th.rot) - bodyRot + ft.lift * 0.04 })
    }
  }
  return { pose, P, s }
}

export function chicks(S, name, o = {}) {
  const s = o.s ?? 1
  const n = o.n ?? 3
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1 })
  ink.boilPen = 0.5
  ink.boilWax = 0.3
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const lw = clamp(2.2 * Math.sqrt(s), 2, 2.6)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
  const birds = []
  for (let i = 0; i < n; i++) {
    const c = `c${i}`
    rig.bone(c, { parent: null, at: [0, 0] })
    rig.bone(`${c}b`, { parent: c, at: P([0, -6]) })
    rig.bone(`${c}h`, { parent: `${c}b`, at: P([7, -15]) })
    rig.bone(`${c}w`, { parent: `${c}b`, at: P([0, -14]) })
    ink.bind(rig.rigid(c), () => {
      ink.scribble(ellipse(...P([3, 0.6]), 12 * s, 2.4 * s, 12), { color: C.pine, w: 2.6 * s, p: 0.75, angle: 2, register: 0 })
      ink.pen(arc(...P([5, 0.6]), 9 * s, 0.3, 2.8, 6, 2 * s), { ink: 'blue', w: 2, p: 0.35, hand: 0.3 })
    })
    const legJ = (dx) => [P([1 + dx, -6]), P([3 + dx, -3]), P([2 + dx, 0])]
    const legs = { F: legJ(-3), N: legJ(1) }
    for (const tag of ['F', 'N']) {
      const J = legs[tag]
      rig.bone(`${c}t${tag}`, { parent: `${c}b`, at: J[0], tip: J[1] })
      rig.bone(`${c}s${tag}`, { parent: `${c}t${tag}`, at: J[1], tip: J[2] })
    }
    const leg = (tag, dark) => {
      const J = legs[tag]
      ink.bind(rig.rigid(`${c}t${tag}`), () => ink.wax([J[0], J[1]], { color: dark ? C.clay : C.peach, w: 2.4 * s, p: 1.1, hand: 0.1 }))
      ink.bind(rig.rigid(`${c}s${tag}`), () => {
        ink.wax([J[1], J[2]], { color: dark ? C.clay : C.peach, w: 2.2 * s, p: 1.1, hand: 0.1 })
        ink.pen([J[2], [J[2][0] + 4 * s, J[2][1] + 0.5]], { ink: dark ? 'sepia' : 'blue', w: 2, p: 0.6, hand: 0.1 })
        ink.pen([J[2], [J[2][0] - 2 * s, J[2][1] + 0.5]], { ink: dark ? 'sepia' : 'blue', w: 2, p: 0.5, hand: 0.1 })
        if (!dark) ink.pen([[J[1][0] + 1.2, J[1][1]], [J[2][0] + 1.2, J[2][1]]], { ink: 'blue', w: 2, p: 0.45, hand: 0.1 })
      })
    }
    leg('F', true)
    ink.bind(rig.rigid(`${c}b`), () => {
      const body = ellipse(...P([0, -11]), 11 * s, 8.6 * s, 16)
      coat(ink, body, { color: C.butter, w: 5 * s, angle: 20 })
      tint(ink, dense(PP([[-11, -12], [-6, -18], [4, -19], [8, -14], [0, -12], [-8, -9]]), true, 3), C.sand, { w: 4 * s, p: 0.9, angle: -20 })
      for (const off of [-1.5, 1.5]) ink.wax(PP([[-10, -12 + off], [-3, -17.5 + off], [5, -18 + off]]), { color: C.umber, w: 1.8 * s, p: 1.05, hand: 0.2 })
      tint(ink, ellipse(...P([2, -7]), 7 * s, 3.4 * s, 10), C.ivory, { w: 3 * s, p: 0.8, angle: 0, register: 0 })
      for (const [x, y, a] of [[-11, -10, 3.4], [-12, -13, 3.0], [-10, -6, 3.7], [10, -6, 0.3], [-4, -2.6, 1.8]]) pen(PP([[x, y], [x + Math.cos(a) * 3, y + Math.sin(a) * 3]]), { p: 0.55, w: 2 })
      pen(arc(...P([0, -11]), 11 * s, 0.1, Math.PI * 0.95, 10, 8.6 * s), { p: 0.62 })
      pen(arc(...P([0, -11]), 11 * s, Math.PI * 1.05, Math.PI * 1.5, 6, 8.6 * s), { p: 0.55 })
    })
    ink.bind(rig.rigid(`${c}w`), () => {
      const wing = dense(PP([[-1, -14], [-7, -13], [-9, -9], [-4, -8], [1, -10]]), true, 3)
      coat(ink, wing, { color: C.sand, w: 3 * s, angle: 20 })
      pen([...wing.slice(1, 8)], { p: 0.5, w: 2 })
    })
    leg('N', false)
    ink.bind(rig.rigid(`${c}h`), () => {
      const head = ellipse(...P([9, -19]), 7 * s, 6.6 * s, 14)
      coat(ink, head, { color: C.butter, w: 4 * s, angle: 10 })
      ink.wax(PP([[3, -23], [8, -25.5], [14, -23]]), { color: C.umber, w: 2.6 * s, p: 1.05, hand: 0.2 })
      ink.wax(PP([[4, -19], [8, -18]]), { color: C.umber, w: 1.4 * s, p: 0.9, hand: 0.2 })
      const beak = PP([[15, -20.5], [19.5, -19], [15, -17.5]])
      coat(ink, beak, { color: C.clay, w: 2 * s, angle: 0, inset: 0 })
      ink.pen([...beak, beak[0]], { ink: 'sepia', w: 2, p: 0.7, hand: 0.1 })
      pen(arc(...P([9, -19]), 7 * s, Math.PI * 0.95, Math.PI * 2.25, 12, 6.6 * s), { p: 0.6 })
      for (const [x, y] of [[9.3, -16.2], [11.5, -15.4], [13.6, -16.2]]) ink.dot(...P([x, y]), 0.75 * s + 0.5, { ink: 'blue' })
      for (const [a, l] of [[-1.9, 3.4], [-1.5, 3], [-1.2, 2.6]]) pen([P([9, -25.5]), P([9 + Math.cos(a) * l, -25.5 + Math.sin(a) * l])], { p: 0.5, w: 2 })
    })
    const look = eye(ink, rig, { at: P([11.6, -20.4]), r: 2.3 * s, bone: `${c}h`, pupil: `${c}p`, lid: `${c}l`, skin: C.butter, pupilR: 0.78, white: C.ivory, dark: C.black, lw: 2, travel: 0.2 })
    const R = rng(name, i)
    const phase = R() * 10
    const set = (t, q) => {
      const tt = t + phase
      const flip = q.flip ? -1 : 1
      rig.set(c, { tx: q.x, ty: q.y, sx: flip })
      const hs = 6 * s
      const st = stepper(q.dist ?? 0, hs)
      const run = q.run ?? 0
      const bob = (q.moving ?? 0) * Math.abs(Math.sin(Math.PI * st.frac)) * (1.4 + run * 2) * s
      rig.set(`${c}b`, { ty: -bob, rot: run * 0.18 + (q.peck ?? 0) * 0.3, sy: 1 + 0.03 * Math.sin(tt * 3) - (q.squash ?? 0) * 0.1, sx: 1 + (q.squash ?? 0) * 0.06 })
      rig.set(`${c}h`, { rot: (q.peck ?? 0) * 0.7 + (q.cock ?? 0) + 0.06 * Math.sin(tt * 2.2), ty: (q.moving ?? 0) * Math.sin(TAU * st.frac) * 0.6 })
      rig.set(`${c}w`, { rot: -run * (0.5 + 0.4 * Math.sin(tt * 30)) - (q.flap ?? 0) * 0.8 })
      look.blink(blinkAt(tt, 2.9, phase))
      rig.solve()
      if (q.look) {
        const h = rig.point(`${c}h`, P([11.6, -20.4]))
        look.look((q.look[0] - h[0]) * flip, q.look[1] - h[1])
      }
      const f = feetAt(q.dist ?? 0, hs, (2.4 + run * 2) * s, q.moving ?? 0)
      for (const tag of ['F', 'N']) {
        const J = legs[tag]
        const target = rig.point(c, [J[2][0] + f[tag].dx, J[2][1] - f[tag].lift])
        rig.ik(`${c}t${tag}`, `${c}s${tag}`, target, 1)
      }
    }
    birds.push({ set })
  }
  return { ink, rig, layer, birds }
}

export function flockBird(k, x, y, sz, flap, tilt, seed, o = {}) {
  const c = Math.cos(tilt)
  const sn = Math.sin(tilt)
  const T = (a, b) => [x + c * a - sn * b, y + sn * a + c * b]
  const lift = -flap
  const wing = (side) => {
    const sh = T(side * sz * 0.08, 0)
    const elbow = T(side * sz * 0.42, -sz * (0.18 + 0.3 * lift))
    const tip = T(side * sz * 0.95, -sz * (0.05 + 0.62 * lift) + sz * 0.12)
    return [sh, elbow, tip]
  }
  const col = o.color ?? C.slate
  const L = wing(-1)
  const Rw = wing(1)
  k.wax(L, { color: col, w: sz * 0.2, p: 1.05, hand: 0.2, seed, boil: 0.2 })
  k.wax(Rw, { color: col, w: sz * 0.2, p: 1.05, hand: 0.2, seed: seed + 1, boil: 0.2 })
  k.wax([T(-sz * 0.05, sz * 0.02), T(sz * 0.05, sz * 0.12)], { color: col, w: sz * 0.3, p: 1.15, hand: 0, seed: seed + 2, boil: 0.2 })
  k.pen(L, { ink: 'night', w: 2, p: 0.75, hand: 0.2, seed: seed + 3, boil: 0.3 })
  k.pen(Rw, { ink: 'night', w: 2, p: 0.75, hand: 0.2, seed: seed + 4, boil: 0.3 })
}
