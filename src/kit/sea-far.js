import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { dense } from '../engine/geom.js'
import { tube, coat, tint, spineRig } from './beast.js'

const SPINE = [
  [-150, 6, 2, 2],
  [-124, 5, 6, 6],
  [-96, 3, 13, 14],
  [-60, 0, 22, 26],
  [-18, -2, 27, 33],
  [26, -3, 26, 31],
  [62, -6, 18, 20],
  [92, -14, 11.5, 11.5],
  [122, -26, 9, 9],
  [152, -34, 8, 8],
  [182, -37, 7.4, 7.4],
  [210, -35, 7, 7]
]
const HIP = 4
const SKULL = [
  [204, -42],
  [216, -44.5],
  [229, -43],
  [240, -39],
  [248, -35],
  [242, -31.4],
  [227, -30],
  [213, -29.5],
  [204, -31]
]
const PADDLE = [
  [-3.8, -7.3],
  [7.4, 6.9],
  [1.5, 19.9],
  [-17.6, 31.5],
  [-42.3, 39.8],
  [-68.2, 46.6],
  [-88.3, 51.0],
  [-92.5, 49.3],
  [-80.6, 41.6],
  [-57.1, 28.9],
  [-35.0, 14.7],
  [-17.1, 1.7]
]

export function plesiosaur(ink, rig, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const J = SPINE.map((j) => j.map((v) => v * s))
  const colors = { base: C.mist, back: C.teal, dark: '#235A6E', belly: C.ivory, ...(o.colors ?? {}) }
  const penInk = o.ink ?? 'blue'
  const lp = o.lp ?? 0.42
  const lw = clamp(2.4 * Math.sqrt(s), 2, 2.8)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: penInk, w: lw, p: lp, ...q })
  rig.bone('ples', { at: [0, 0] })
  rig.bone('body', { parent: 'ples', at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const last = J[J.length - 1]
  rig.bone('phead', { parent: sp.back[sp.back.length - 1], at: [last[0], last[1]] })
  const mounts = { foreF: [50, 16], hindF: [-44, 15], foreN: [40, 20], hindN: [-54, 18] }
  rig.bone('foreF', { parent: 'back0', at: P(mounts.foreF) })
  rig.bone('hindF', { parent: 'body', at: P(mounts.hindF) })
  rig.bone('foreN', { parent: 'back0', at: P(mounts.foreN) })
  rig.bone('hindN', { parent: 'body', at: P(mounts.hindN) })
  const paddle = (bone, k, far) => {
    const m = mounts[bone]
    ink.bind(rig.rigid(bone), () => {
      const poly = dense(PADDLE.map((p) => P([m[0] + p[0] * k, m[1] + p[1] * k])), true, Math.max(2.5, 4 * s))
      coat(ink, poly, { color: colors.base, w: clamp(7 * s, 3.4, 10), angle: 70 })
      tint(ink, poly, far ? colors.dark : colors.back, { w: clamp(5 * s, 3, 8), p: far ? 0.9 : o.backP ?? 0.9, angle: -50, register: 0.1 })
      pen(poly, { closed: true, p: far ? lp * 0.7 : lp })
    })
  }
  paddle('foreF', 0.95, true)
  paddle('hindF', 0.86, true)
  const T = tube(J, { step: 4 * Math.max(0.6, s), capStart: false, capEnd: true })
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: clamp(12 * s, 4.6, 18), angle: 14 })
    tint(ink, T.back, colors.back, { w: clamp(10 * s, 4.2, 15), p: o.backP ?? 0.9, angle: -18, register: 0.15 })
    tint(ink, T.cut(0.2, 0.6).belly, colors.belly, { w: clamp(8 * s, 4, 12), p: 0.5, angle: 6, coverage: 0.8 })
    const R = rng('sea-ples-spots')
    for (let i = 0; i < 12; i++) {
      const t = lerp(0.16, 0.95, (i + 0.5) / 12)
      const a = T.pointAt(t, -0.9)
      const b = T.pointAt(t - 0.01, -0.2 - 0.3 * R())
      ink.wax([[a[0], a[1]], [b[0], b[1]]], { color: colors.dark, w: clamp(5 * s, 3, 8) * (0.7 + 0.6 * R()), p: 0.5, hand: 0.5 })
    }
    pen(T.top)
    pen(T.bot, { p: lp * 0.9 })
  })
  ink.bind(rig.rigid('phead'), () => {
    const skull = dense(SKULL.map(P), true, Math.max(2.5, 3 * s))
    coat(ink, skull, { color: colors.base, w: clamp(5 * s, 3.2, 8), angle: 10 })
    tint(ink, dense(SKULL.slice(0, 5).concat([[236, -29], [220, -29]]).map(P), true, 3), colors.back, { w: clamp(4 * s, 3, 6), p: 0.9, angle: 10, register: 0.1 })
    pen(skull, { closed: true })
    pen([P([247, -34]), P([235, -32.6]), P([223, -32.4])], { p: lp * 0.8, w: 2 })
    ink.dot(...P([226, -38.5]), Math.max(1.3, 1.9 * s), { ink: 'night', p: 0.9 })
  })
  paddle('hindN', 0.9, false)
  paddle('foreN', 1, false)
  const neck = sp.back.slice(2)
  const st = { x: 0, y: 0 }
  function row(t, q = {}) {
    const w = t * (o.beat ?? 1.25)
    st.x = q.x ?? st.x
    st.y = q.y ?? st.y
    const f = q.flip ? -1 : 1
    rig.set('ples', { tx: st.x, ty: st.y + 5 * s * Math.sin(w * 2 + 1), sx: f, rot: (q.rot ?? 0) + 0.02 * Math.sin(w) })
    for (let i = 0; i < sp.tail.length; i++) rig.set(sp.tail[i], { rot: 0.03 * (i + 1) * Math.sin(w * 2 - i * 0.7) })
    let sum = 0
    for (let i = 0; i < neck.length; i++) {
      const r = 0.035 * Math.sin(w * 0.8 - i * 0.7) + 0.02 * Math.sin(w * 2 - i)
      rig.set(neck[i], { rot: r })
      sum += r
    }
    rig.set('phead', { rot: -sum * 0.8 + 0.05 * Math.sin(w * 0.6 + 2) })
    const stroke = (ph) => {
      const a = w * 2 + ph
      return { rot: 0.5 * Math.sin(a) + 0.12, sx: 1 - 0.3 * Math.max(0, Math.cos(a)), sy: 1 - 0.08 * Math.max(0, -Math.cos(a)) }
    }
    rig.set('foreN', stroke(0))
    rig.set('foreF', stroke(0.5))
    rig.set('hindN', stroke(Math.PI * 0.9))
    rig.set('hindF', stroke(Math.PI * 0.9 + 0.5))
  }
  return { row, state: st, length: 420 * s }
}

export function pterosaur(ink, rig, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const colors = { body: C.umber, wing: C.sand, far: C.clay, edge: C.bark, light: C.ivory, vane: C.clay, ...(o.colors ?? {}) }
  const penInk = o.ink ?? 'blue'
  const pen = (pts, q = {}) => ink.pen(pts, { ink: penInk, w: 2.2, p: 0.55, ...q })
  rig.bone('ptero', { at: [0, 0] })
  rig.bone('ptWingF', { parent: 'ptero', at: P([6, -3]) })
  rig.bone('ptWingN', { parent: 'ptero', at: P([1, 1]) })
  rig.bone('ptTail', { parent: 'ptero', at: P([-12, 1]) })
  rig.bone('ptHead', { parent: 'ptero', at: P([15, -4]) })
  const WING = [
    [0, 0],
    [7, -12],
    [6, -26],
    [-3, -42],
    [-17, -60],
    [-36, -80],
    [-31, -68],
    [-27, -58],
    [-24, -46],
    [-20, -34],
    [-17, -22],
    [-13, -10],
    [-9, 1]
  ]
  const wing = (bone, k, dx, far) => {
    ink.bind(rig.rigid(bone), () => {
      const W = WING.map((q) => P([q[0] * k + dx, q[1] * k]))
      const poly = dense(W, true, 2.5)
      coat(ink, poly, { color: far ? colors.far : colors.wing, w: Math.max(3, 5 * s), angle: 64, inset: 0.4 })
      if (!far) tint(ink, dense([...W.slice(6), W[0]], true, 2.5), colors.light, { w: Math.max(2.6, 4 * s), p: 0.6, angle: -30, coverage: 0.8, register: 0.05 })
      ink.wax(W.slice(0, 6), { color: colors.edge, w: Math.max(2.4, 3 * s), p: 0.9, hand: 0.3 })
      pen(dense(W.slice(0, 6), false, 2.5), { p: far ? 0.45 : 0.62 })
      pen(dense(W.slice(5), false, 2.5), { p: far ? 0.3 : 0.4, w: 1.9 })
      if (!far) for (const q of [0.35, 0.62]) pen([W[2], [lerp(W[2][0], W[9][0], q) - 2 * s, lerp(W[2][1], W[9][1], q) + 6 * s]], { p: 0.3, w: 1.8, hand: 0.3 })
    })
  }
  wing('ptWingF', 0.8, 5, true)
  ink.bind(rig.rigid('ptTail'), () => {
    ink.wax(PP([[-12, 1], [-30, 3], [-50, 3.5]]), { color: colors.body, w: Math.max(2.2, 2.4 * s), p: 1, hand: 0.3 })
    pen(PP([[-12, 1], [-30, 3], [-50, 3.5]]), { p: 0.45, w: 1.9 })
    const vane = dense(PP([[-48, 3.5], [-56, -2.5], [-66, 3.5], [-56, 8.5]]), true, 2)
    coat(ink, vane, { color: colors.vane, w: Math.max(2.4, 3 * s), inset: 0.3 })
    pen(vane, { closed: true, w: 1.9 })
  })
  ink.bind(rig.rigid('ptero'), () => {
    const body = dense(PP([[-13, 1], [-6, -4], [4, -5.5], [12, -5], [17, -6], [16, -1], [8, 2.5], [-4, 3.5]]), true, 2)
    coat(ink, body, { color: colors.body, w: Math.max(3, 4 * s), angle: 10, inset: 0.4 })
    pen(body, { closed: true, p: 0.5 })
    pen(PP([[-6, 3], [-12, 9], [-18, 10]]), { w: 1.9, p: 0.5 })
    pen(PP([[-2, 3.5], [-8, 10], [-14, 12]]), { w: 1.9, p: 0.42 })
  })
  ink.bind(rig.rigid('ptHead'), () => {
    const head = dense(PP([[14, -5], [20, -10], [27, -10.5], [33, -8], [46, -4.6], [33, -4.4], [25, -2.6], [17, -1.6]]), true, 2)
    coat(ink, head, { color: colors.body, w: Math.max(2.6, 3.4 * s), angle: 10, inset: 0.3 })
    ink.wax(PP([[22, -9], [30, -8.4]]), { color: colors.far, w: Math.max(2, 2.2 * s), p: 0.9, hand: 0.2 })
    pen(head, { closed: true, p: 0.55 })
    pen(PP([[30, -5.6], [44, -4.8]]), { w: 1.8, p: 0.45 })
    ink.dot(...P([25.5, -7.6]), Math.max(1, 1.2 * s), { ink: 'night' })
  })
  wing('ptWingN', 1, 0, false)
  const R = rng('sea-ptero')
  const ph = R() * TAU
  const st = { x: 0, y: 0 }
  function fly(t, q = {}) {
    st.x = q.x ?? st.x
    st.y = q.y ?? st.y
    const dir = Math.sign(q.turn ?? 1) || 1
    const cyc = ((t + ph) % 5.2) / 5.2
    const flapping = cyc < 0.3
    const env = flapping ? Math.sin((cyc / 0.3) * Math.PI) : 0
    const b = env * Math.cos((cyc / 0.3) * TAU * 3) + 0.06 * Math.sin(t * 1.3)
    const lift = -2.4 * s * env * Math.sin((cyc / 0.3) * TAU * 3)
    rig.set('ptero', { tx: st.x, ty: st.y + lift, sx: dir, rot: ((q.rot ?? 0) + 0.04 * Math.sin(t * 0.9)) * dir })
    rig.set('ptWingF', { sy: clamp(0.52 + 0.42 * b, 0.06, 1), rot: -0.05 * b })
    rig.set('ptWingN', { sy: clamp(-0.86 + 0.5 * b, -1.08, -0.2), rot: 0.08 * b })
    rig.set('ptTail', { rot: 0.06 * Math.sin(t * 2.2) })
    rig.set('ptHead', { rot: 0.05 * Math.sin(t * 0.7 + 1) })
  }
  return { fly, state: st }
}
