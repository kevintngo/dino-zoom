import { C } from './palette.js'
import { rng, clamp } from '../engine/rng.js'
import { dense, spline, arc, ellipse } from '../engine/geom.js'
import { Ink } from '../engine/ink.js'
import { Rig } from '../engine/rig.js'
import { tube, coat, tint } from './beast.js'
import { WHITE } from './impact-light.js'

const SPINE = [
  [-42, -16, 0.8, 0.8],
  [-32, -19, 3, 3.4],
  [-20, -22, 7, 8],
  [-6, -24.5, 11, 12.5],
  [8, -25, 11.5, 12.5],
  [20, -24.5, 9.5, 10],
  [27, -26, 7.5, 7.5]
]
const FACE = [
  [27, -38],
  [33, -42],
  [40, -42.5],
  [46, -38],
  [50, -32.5],
  [53.5, -26],
  [54.5, -21],
  [52, -18],
  [45, -17],
  [37, -16.5],
  [30, -18.5],
  [25.5, -24],
  [24.5, -31]
]
const BEAK = [
  [49, -33.5],
  [53.5, -26],
  [54.5, -21],
  [52, -18],
  [48.5, -21],
  [47.5, -28]
]
const HORN = [
  [36, -41],
  [37.5, -46.5],
  [39, -48.5],
  [40.5, -47],
  [41.5, -41.5]
]
const NOSE = [
  [45.5, -36.5],
  [47, -40],
  [48.5, -40.5],
  [49.5, -34.5]
]
const LEGS = {
  hindFar: [[-5, -17, 5.2], [-4, -9, 4.2], [-5, -1.5, 4.2]],
  frontFar: [[19, -17, 4.2], [18.5, -9, 3.6], [19, -1.5, 3.8]],
  hindNear: [[-10, -17, 5.8], [-9, -9, 4.6], [-10, -1.5, 4.6]],
  frontNear: [[14, -17, 4.6], [13.5, -9, 3.9], [14, -1.5, 4.1]]
}

function draw(ink, rig, o) {
  const s = o.s
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const R = rng('impact-calf')
  const sk = { base: C.sand, light: C.butter, warm: C.peach, shade: C.clay, deep: C.umber, back: C.clay, mark: C.umber, ...(o.colors ?? {}) }
  rig.bone('body', { at: P([0, -24]) })
  rig.bone('tail', { parent: 'body', at: P([-18, -22]) })
  rig.bone('head', { parent: 'body', at: P([25, -27]) })
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: 1.9, p: 0.56, ...q })

  if (o.shadow) {
    const [dx, dy] = o.shadow
    const len = o.shadowLen ?? 46
    const base = [P([-26, 0]), P([-14, 1]), P([6, 1.5]), P([22, 0])]
    const far = base
      .slice()
      .reverse()
      .map((p, i) => [p[0] + dx * len * (0.8 + 0.12 * i), p[1] + dy * len * (0.8 + 0.12 * i)])
    const sh = dense([...base, ...far], true, 4)
    ink.scribble(sh, { color: C.moss, w: 6, p: 0.55, angle: 4, register: 0.2 })
    ink.scribble(sh, { color: C.teal, w: 5, p: 0.3, angle: -8, register: 0.3, coverage: 0.7 })
    ink.hatch(sh, { angle: 58, gap: 4, p: 0.34, w: 2, ink: 'blue', len: 10, coverage: 0.8 })
  }

  const leg = (J, far) => {
    const T = tube(
      J.map(([x, y, r]) => [...P([x, y]), r * s, r * s]),
      { step: 2.5, capStart: false, capEnd: true, capK: 0.5 }
    )
    coat(ink, T.poly, { color: far ? sk.shade : sk.base, w: 3.6, angle: 80 })
    tint(ink, T.poly, far ? sk.deep : sk.warm, { w: 3, p: far ? 0.5 : 0.45, angle: 64, coverage: 0.9, register: 0.15 })
    if (!far) ink.wax(T.bot.filter((p, i) => i % 2 === 0), { color: sk.light, w: 2.6, p: 0.8, hand: 0.3 })
    if (!far) {
      pen(T.top, { p: 0.48 })
      pen(T.bot, { p: 0.48 })
    } else pen(T.bot, { p: 0.34, ink: 'light' })
    const f = J[J.length - 1]
    ink.wax(PP([[f[0] - f[2] * 0.8, f[1] + 1], [f[0] + f[2] * 0.8, f[1] + 1]]), { color: far ? sk.deep : C.ivory, w: 2.4, p: 0.9, hand: 0.2 })
    return T
  }
  ink.bind(rig.rigid('root'), () => {
    leg(LEGS.hindFar, true)
    leg(LEGS.frontFar, true)
  })

  const T = tube(
    SPINE.map(([x, y, a, b]) => [...P([x, y]), a * s, b * s]),
    { step: 3, capStart: false }
  )
  const bi = rig.index.body
  const ti = rig.index.tail
  const tx = P([-18, 0])[0]
  ink.bind(
    (x) => [bi, ti, clamp((tx - x) / (10 * s))],
    () => {
      coat(ink, T.poly, { color: sk.base, w: 6, angle: 14 })
      tint(ink, T.belly, sk.warm, { w: 4.6, p: 0.75, angle: 6, coverage: 0.9 })
      tint(ink, T.back, sk.back, { w: 5, p: 0.95, angle: -22, register: 0.15 })
      for (let i = 0; i < 8; i++) {
        const u = 0.16 + 0.62 * (i / 7)
        const a = T.pointAt(u, -0.92)
        const m = T.pointAt(u + 0.01, -0.62)
        const b = T.pointAt(u + 0.02, -0.34 - 0.1 * R())
        ink.wax([[a[0], a[1]], [m[0], m[1]], [b[0], b[1]]], { color: sk.mark, w: 2.8, p: 0.85, hand: 0.3 })
      }
      ink.wax(T.top.filter((p, i) => i % 2 === 0 && i > 2).map((p) => [p[0], p[1] + 1.6]), { color: sk.light, w: 2.4, p: 0.95, hand: 0.3 })
      pen(T.top, { p: 0.7 })
      pen(T.bot, { p: 0.6 })
      ink.hatch(T.cut(0.4, 0.82).belly, { angle: 62, gap: 3.4, p: 0.34, w: 1.9, ink: 'blue', len: 8, coverage: 0.85 })
    }
  )

  ink.bind(rig.rigid('root'), () => {
    leg(LEGS.hindNear, false)
    leg(LEGS.frontNear, false)
  })

  ink.bind(rig.rigid('head'), () => {
    const fc = P([26, -37])
    const frill = ellipse(fc[0], fc[1], 8.6 * s, 11.5 * s, 18, -0.5)
    coat(ink, frill, { color: sk.base, w: 4, angle: 30 })
    tint(ink, ellipse(fc[0] - 0.6 * s, fc[1] - 0.6 * s, 6.6 * s, 9.2 * s, 16, -0.5), sk.shade, { w: 3.4, p: 0.62, angle: -30, register: 0.15 })
    tint(ink, ellipse(fc[0] - 2.2 * s, fc[1] - 3.4 * s, 3 * s, 3.6 * s, 10, -0.4), C.marigold, { w: 3.2, p: 1.1, angle: 20, register: 0.1 })
    const scal = []
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * 0.62 + i * 0.36
      scal.push([fc[0] + Math.cos(a) * 8.6 * s, fc[1] + Math.sin(a) * 11.5 * s])
    }
    const rot = (p) => {
      const c = Math.cos(-0.5)
      const n = Math.sin(-0.5)
      const dx = p[0] - fc[0]
      const dy = p[1] - fc[1]
      return [fc[0] + dx * c - dy * n, fc[1] + dx * n + dy * c]
    }
    const edge = scal.map(rot)
    for (let i = 0; i < edge.length - 1; i++) {
      const a = edge[i]
      const b = edge[i + 1]
      const mx = (a[0] + b[0]) / 2
      const my = (a[1] + b[1]) / 2
      const d = Math.hypot(mx - fc[0], my - fc[1]) || 1
      const bump = spline([a, [mx + ((mx - fc[0]) / d) * 2.4 * s, my + ((my - fc[1]) / d) * 2.4 * s], b], false, 2)
      ink.wax(bump, { color: i % 2 ? C.marigold : sk.light, w: 2.6, p: 1, hand: 0.2 })
      pen(bump, { p: 0.62, w: 2 })
    }

    const face = dense(PP(FACE), true, 3)
    coat(ink, face, { color: sk.base, w: 5, angle: 16 })
    tint(ink, dense(PP([[27, -38], [33, -42], [40, -42.5], [46, -38], [50, -32.5], [44, -33], [36, -35], [29, -33]]), true, 3), sk.back, { w: 3.6, p: 0.9, angle: -20, register: 0.15 })
    tint(ink, dense(PP([[26, -25], [31, -19], [38, -17], [46, -18], [47, -23], [38, -24], [30, -27]]), true, 3), sk.warm, { w: 3.4, p: 0.7, angle: 10, register: 0.15 })
    const beak = dense(PP(BEAK), true, 2)
    coat(ink, beak, { color: C.ivory, w: 2.8, angle: 60 })
    const horn = dense(PP(HORN), true, 2)
    coat(ink, horn, { color: C.ivory, w: 2.6, angle: 70 })
    ink.wax(PP([[37, -42], [38.4, -46.4]]), { color: C.butter, w: 2.2, p: 1, hand: 0.2 })
    pen(horn, { closed: true, p: 0.66, w: 2 })
    const nose = PP(NOSE)
    coat(ink, nose, { color: C.ivory, w: 2.4, angle: 70 })
    pen(nose, { p: 0.62, w: 2 })
    ink.wax(PP([[30, -40.5], [36, -42.4], [43, -41], [48, -36]]), { color: sk.light, w: 2.6, p: 0.95, hand: 0.3 })
    pen(spline(PP([[24.5, -33], [27, -38.5], [33, -42], [40, -42.5], [46, -38], [50, -32.5], [53.5, -26], [54.5, -21], [52, -18]]), false, 2), { p: 0.72 })
    pen(spline(PP([[52, -18], [45, -17], [37, -16.5], [31, -18.5]]), false, 2), { p: 0.6 })
    pen(PP([[48.5, -33], [47.5, -27], [48.5, -21]]), { p: 0.45, w: 1.9 })
    pen(spline(PP([[53.5, -21.5], [47, -21.2], [40, -21.6], [35, -23]]), false, 2), { ink: 'deep', p: 0.62, w: 2 })
    ink.dot(...P([51.5, -27.5]), 0.8, { ink: 'deep', p: 0.8 })
    const cheek = PP([[29, -21], [26.5, -16.5], [31, -18.5]])
    coat(ink, cheek, { color: C.ivory, w: 2.2, angle: 60 })
    pen(cheek, { p: 0.55, w: 1.9 })
    for (const q of [[36.5, -28.8], [39, -28], [41.5, -28.8]]) ink.dot(...P(q), 0.7, { ink: 'blue', p: 0.9, boil: 0.1 })
    const e = P([39, -33.5])
    ink.dot(e[0], e[1], 2.3, { tool: 'wax', color: C.marigold, p: 1.15 })
    ink.pen(arc(e[0], e[1], 2.6, Math.PI * 1.05, Math.PI * 1.95, 5), { ink: 'deep', w: 2, p: 0.7, hand: 0.2 })
    ink.dot(e[0] - 0.6, e[1] + 0.2, 1.2, { ink: 'night', p: 0.95, boil: 0.1 })
    ink.dot(e[0] - 1.1, e[1] - 0.7, 0.55, { tool: 'wax', color: WHITE, p: 1.2, boil: 0.05 })
  })
}

export function calf(S, name, o = {}) {
  const s = o.s ?? 1
  const opt = { ...o, s }
  const probe = new Ink(`${S.def.id}/${name}`)
  draw(probe, new Rig(), opt)
  const total = probe.strokes
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, veil: o.veil, undraw: o.undraw, draw: o.draw })
  ink.boilPen = 0.4
  ink.boilWax = 0.18
  Object.defineProperty(ink, 'order', { configurable: true, get: () => Math.max(0, total - ink.strokes), set: () => {} })
  draw(ink, rig, opt)
  delete ink.order
  ink.order = null
  const R = rng(name)
  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip }
  function pose(t, q = {}) {
    const tt = t + phase
    const br = Math.sin(tt * 1.7)
    const lift = q.lift ?? 0
    rig.place({ x: st.x, y: st.y, flip: st.flip })
    rig.set('body', { sy: 1 + 0.018 * br, rot: -0.02 * lift })
    rig.set('tail', { rot: 0.1 * Math.sin(tt * 1.3) + 0.05 * Math.sin(tt * 3.1) - 0.08 * lift })
    rig.set('head', { rot: -0.34 * lift + 0.03 * Math.sin(tt * 0.8) + (q.nod ?? 0) })
  }
  return { ink, rig, layer, pose, state: st, s }
}
