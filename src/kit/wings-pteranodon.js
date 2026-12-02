import { C } from './palette.js'
import { rng, clamp, lerp } from '../engine/rng.js'
import { dense, ellipse } from '../engine/geom.js'
import { coat, tint } from './beast.js'

const WING_L_IN = [[-3, -5], [-26, -13], [-48, -17], [-52, 3], [-30, 9], [-9, 7]]
const WING_L_OUT = [[-48, -18], [-72, -14], [-90, -6], [-106, 4], [-84, 5], [-66, 5], [-51, 4]]
const LEAD_L = [[-3, -5], [-26, -13], [-48, -17], [-72, -14], [-90, -6], [-106, 4]]
const WING_R_IN = [[3, -7], [22, -15], [40, -21], [44, -1], [26, 5], [8, 3]]
const WING_R_OUT = [[40, -22], [60, -20], [76, -14], [92, -5], [74, -2], [58, -1], [43, -1]]
const LEAD_R = [[3, -7], [22, -15], [40, -21], [60, -20], [76, -14], [92, -5]]
const TORSO = [[-10, 2], [-6, -6], [4, -9], [12, -8], [14, -2], [8, 6], [-2, 9], [-9, 7]]
const SKULL = [[13, -15], [19, -20], [27, -20], [36, -17], [48, -13], [61, -9], [56, -7.5], [44, -7], [32, -7], [22, -7], [15, -9]]
const CREST = [[16, -17], [22, -21], [10, -25], [-4, -28], [-20, -31], [-14, -27], [0, -22], [10, -18]]
const BILL = [[22, -8], [34, -8], [46, -8.5], [57, -8]]

export function flyer(ink, rig, tag, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const lw = clamp(2.5 * Math.sqrt(s), 2, 2.7)
  const lp = o.lp ?? 0.6
  const pen = (pts, q = {}) => ink.pen(pts, { ink: o.ink ?? 'blue', w: lw, p: lp, ...q })
  const n = (k) => `${k}${tag}`
  rig.bone(n('body'), { at: [0, 0] })
  rig.bone(n('armR'), { parent: n('body'), at: P([3, -7]) })
  rig.bone(n('tipR'), { parent: n('armR'), at: P([40, -21]) })
  rig.bone(n('armL'), { parent: n('body'), at: P([-3, -5]) })
  rig.bone(n('tipL'), { parent: n('armL'), at: P([-48, -17]) })
  rig.bone(n('head'), { parent: n('body'), at: P([12, -10]) })
  const membrane = (inner, outer, lead, side) => {
    const io = dense(PP(inner), true, Math.max(2.5, 4 * s))
    const oo = dense(PP(outer), true, Math.max(2.5, 4 * s))
    ink.bind(rig.rigid(n(side === 'L' ? 'armL' : 'armR')), () => {
      coat(ink, io, { color: C.ivory, w: clamp(6 * s, 3, 8), angle: 70, tight: 0.38, inset: 0.6 })
      tint(ink, dense(PP([inner[3], inner[4], inner[5], [inner[5][0], inner[5][1] - 4], [inner[3][0], inner[3][1] - 6]]), true, 3), o.under ?? C.peach, { w: clamp(4 * s, 2.6, 6), p: 0.55, angle: 10, register: 0.1 })
      ink.wax(PP(lead.slice(0, 3)), { color: o.edge ?? C.slate, w: clamp(4.4 * s, 2.4, 6), p: 0.9, hand: 0.4 })
    })
    ink.bind(rig.rigid(n(side === 'L' ? 'tipL' : 'tipR')), () => {
      coat(ink, oo, { color: C.ivory, w: clamp(5 * s, 2.6, 7), angle: 60, tight: 0.38, inset: 0.6 })
      tint(ink, dense(PP([outer[0], outer[1], outer[2], outer[3], outer[4], outer[5], outer[6]].map((p, i) => (i < 4 ? [p[0], p[1] + 3] : p))), true, 3), o.tipTone ?? C.dusk, { w: clamp(3.6 * s, 2.4, 5), p: 0.4, angle: 20, register: 0.1, coverage: 0.8 })
      ink.wax(PP(lead.slice(2)), { color: o.edge ?? C.slate, w: clamp(3.2 * s, 2.2, 4.6), p: 0.9, hand: 0.4 })
    })
    const along = rig.along(PP([lead[0], lead[2], lead[5]]), [n(side === 'L' ? 'armL' : 'armR'), n(side === 'L' ? 'tipL' : 'tipR')], 0.2)
    ink.bind(along, () => {
      pen(PP(lead), { p: lp * 1.05 })
      pen(PP([...outer.slice(3), ...inner.slice(3)]), { p: lp * 0.8, w: lw * 0.9 })
      if (s > 0.6) {
        const w = P(lead[2])
        for (const d of [-1, 0, 1]) pen([w, [w[0] + d * 2.4 * s, w[1] - 4 * s]], { w: 2, p: lp * 0.8, hand: 0 })
      }
    })
  }
  membrane(WING_R_IN, WING_R_OUT, LEAD_R, 'R')
  ink.bind(rig.rigid(n('body')), () => {
    const t = dense(PP(TORSO), true, Math.max(2, 3 * s))
    coat(ink, t, { color: C.ivory, w: clamp(5 * s, 2.6, 7), angle: 30 })
    tint(ink, dense(PP([[-9, 4], [-2, 8], [8, 5], [10, 0], [-6, 0]]), true, 3), C.sand, { w: clamp(4 * s, 2.4, 5), p: 0.6, angle: 10, register: 0 })
    pen(dense(PP(TORSO), true, 3), { closed: true, p: lp * 0.9 })
    pen(PP([[-6, 7], [-10, 16], [-8, 22]]), { w: lw * 0.9, p: lp * 0.9 })
    pen(PP([[4, 6], [5, 16], [8, 21]]), { w: lw * 0.9, p: lp * 0.9 })
    pen(PP([[-10, 22], [-6, 23]]), { w: 2, p: lp * 0.8, hand: 0 })
    pen(PP([[6, 22], [10, 22]]), { w: 2, p: lp * 0.8, hand: 0 })
    pen(PP([[8, -6], [14, -10]]), { w: lw, p: lp })
  })
  membrane(WING_L_IN, WING_L_OUT, LEAD_L, 'L')
  ink.bind(rig.rigid(n('head')), () => {
    const cr = dense(PP(CREST), true, Math.max(2, 3 * s))
    coat(ink, cr, { color: o.crest ?? C.tangerine, w: clamp(4 * s, 2.4, 6), angle: 70 })
    tint(ink, dense(PP([[10, -21], [-4, -26], [-16, -29], [-8, -26], [6, -21]]), true, 3), C.marigold, { w: clamp(3 * s, 2.2, 4), p: 0.7, register: 0 })
    pen(cr, { closed: true, p: lp })
    const sk = dense(PP(SKULL), true, Math.max(2, 3 * s))
    coat(ink, sk, { color: C.ivory, w: clamp(4 * s, 2.4, 6), angle: 10 })
    tint(ink, dense(PP([[30, -9], [44, -10], [60, -9], [56, -7.6], [30, -7.4]]), true, 3), C.butter, { w: clamp(3 * s, 2.2, 4), p: 0.7, register: 0 })
    pen(sk, { closed: true, p: lp })
    pen(PP(BILL), { w: lw * 0.85, p: lp * 0.8 })
    ink.dot(...P([24, -15]), Math.max(1.3, 2.2 * s), { ink: 'night' })
    if (s > 0.6) ink.dot(...P([24.8, -15.8]), 0.8, { ink: 'white' })
  })
  const st = { x: 0, y: 0, rot: 0 }
  function pose(q = {}) {
    st.x = q.x ?? st.x
    st.y = q.y ?? st.y
    st.rot = q.rot ?? 0
    const dir = q.dir ?? 1
    rig.set(n('body'), { tx: st.x, ty: st.y, rot: st.rot, sx: dir * (q.sx ?? 1), sy: q.sy ?? 1 })
    const flap = q.flap ?? 0
    const fold = q.fold ?? 0
    rig.set(n('armL'), { rot: 0.42 * flap + 0.5 * fold + (q.tiltL ?? 0), sx: 1 - 0.45 * fold })
    rig.set(n('tipL'), { rot: 0.38 * flap - 0.9 * fold + (q.droop ?? 0), sx: 1 - 0.3 * fold })
    rig.set(n('armR'), { rot: -0.42 * flap - 0.5 * fold - (q.tiltR ?? 0), sx: 1 - 0.45 * fold })
    rig.set(n('tipR'), { rot: -0.38 * flap + 0.9 * fold - (q.droop ?? 0), sx: 1 - 0.3 * fold })
    rig.set(n('head'), { rot: q.head ?? 0 })
  }
  return { pose, state: st, n }
}

export function perched(ink, x, y, s, o = {}) {
  const f = o.flip ? -1 : 1
  const P = (p) => [x + p[0] * s * f, y + p[1] * s]
  const PP = (pts) => pts.map(P)
  const BODY = [[-16, -8], [-12, -15], [-2, -22], [8, -26], [12, -21], [6, -13], [-6, -6]]
  const body = dense(PP(BODY), true, 2.5)
  coat(ink, body, { color: C.ivory, w: clamp(4.4 * s, 2.4, 5), angle: 40, tight: 0.4, inset: 0.4 })
  tint(ink, dense(PP([[-14, -9], [-4, -8], [4, -14], [-4, -12]]), true, 2.5), C.peach, { w: 2.6, p: 0.6, angle: 20, register: 0 })
  ink.pen(dense(PP(BODY), true, 3), { closed: true, ink: 'blue', w: 2, p: 0.55 })
  ink.pen(PP([[-12, -9], [-14, -2], [-12, 1], [-8, 1]]), { ink: 'blue', w: 2, p: 0.6, hand: 0 })
  ink.wax(PP([[6, -22], [12, -10], [14, 0]]), { color: C.slate, w: clamp(3.6 * s, 2.4, 4.4), p: 1.1, hand: 0.2 })
  ink.wax(PP([[12, -9], [0, -16], [-16, -20]]), { color: C.slate, w: clamp(3 * s, 2.2, 4), p: 1.05, hand: 0.2 })
  ink.pen(PP([[6, -22], [12, -10], [14, 0], [17, 1]]), { ink: 'blue', w: 2, p: 0.6, hand: 0.2 })
  ink.pen(PP([[12, -9], [0, -16], [-16, -20]]), { ink: 'blue', w: 2, p: 0.5, hand: 0.2 })
  ink.wax(PP([[8, -25], [12, -32], [15, -36]]), { color: C.ivory, w: clamp(3.4 * s, 2.2, 4), p: 1.1, hand: 0.2 })
  ink.pen(PP([[7, -25], [11, -32], [14, -36]]), { ink: 'blue', w: 2, p: 0.55, hand: 0.2 })
  const sk = dense(PP([[11, -37], [16, -41], [23, -40], [48, -35], [23, -33.5], [14, -33]]), true, 2.5)
  coat(ink, sk, { color: C.ivory, w: 2.6, angle: 10, inset: 0.3 })
  tint(ink, dense(PP([[26, -37], [46, -35], [26, -34]]), true, 2.5), C.butter, { w: 2.4, p: 0.8, register: 0 })
  ink.pen(sk, { closed: true, ink: 'blue', w: 2, p: 0.6 })
  const cr = dense(PP([[15, -40], [8, -43], [-8, -48], [-2, -42], [10, -37]]), true, 2.5)
  coat(ink, cr, { color: C.tangerine, w: 2.6, angle: 70, inset: 0.2 })
  ink.pen(cr, { closed: true, ink: 'blue', w: 2, p: 0.55 })
  ink.dot(...P([19, -37.5]), 1.2, { ink: 'night' })
}

export function chick(ink, rig, tag, x, y, s, o = {}) {
  const P = (p) => [x + p[0] * s * (o.flip ? -1 : 1), y + p[1] * s]
  const PP = (pts) => pts.map(P)
  const n = (k) => `${k}${tag}`
  rig.bone(n('ch'), { parent: o.parent ?? null, at: P([0, 0]) })
  rig.bone(n('cw'), { parent: n('ch'), at: P([-4, -8]) })
  rig.bone(n('chead'), { parent: n('ch'), at: P([2, -14]) })
  rig.bone(n('cbill'), { parent: n('chead'), at: P([6, -18]) })
  ink.bind(rig.rigid(n('ch')), () => {
    const b = dense(ellipse(...P([0, -7]), 9 * s, 8 * s, 10), true, 3)
    coat(ink, b, { color: C.ivory, w: 3.6, angle: 40 })
    tint(ink, dense(ellipse(...P([-1, -4]), 7 * s, 4 * s, 8), true, 3), C.sand, { w: 3, p: 0.5, register: 0 })
    ink.pen(b, { closed: true, ink: 'blue', w: 2, p: 0.5 })
  })
  ink.bind(rig.rigid(n('cw')), () => {
    ink.wax(PP([[-4, -8], [-12, -10], [-16, -6]]), { color: C.ivory, w: 3.4 * s, p: 1.1, hand: 0.2 })
    ink.pen(PP([[-4, -8], [-12, -10], [-16, -6]]), { ink: 'blue', w: 2, p: 0.5, hand: 0.2 })
  })
  ink.bind(rig.rigid(n('cbill')), () => {
    ink.wax(PP([[6, -16], [16, -15]]), { color: C.butter, w: 2.6 * s, p: 1.1, hand: 0 })
    ink.pen(PP([[6, -16], [16, -15]]), { ink: 'blue', w: 2, p: 0.55, hand: 0 })
  })
  ink.bind(rig.rigid(n('chead')), () => {
    const h = dense(ellipse(...P([3, -18]), 6 * s, 5.4 * s, 9), true, 3)
    coat(ink, h, { color: C.ivory, w: 3.2, angle: 20 })
    ink.pen(h, { closed: true, ink: 'blue', w: 2, p: 0.5 })
    ink.wax(PP([[6, -20], [16, -19.5]]), { color: C.butter, w: 2.6 * s, p: 1.1, hand: 0 })
    ink.pen(PP([[6, -20], [16, -19.5], [6, -17.5]]), { ink: 'blue', w: 2, p: 0.55, hand: 0 })
    ink.wax(PP([[-1, -21], [-5, -24]]), { color: C.tangerine, w: 2.6 * s, p: 1, hand: 0 })
    ink.dot(...P([4, -19.5]), 1.2, { ink: 'night' })
  })
  return {
    pose(gape, flap, look = 0) {
      rig.set(n('chead'), { rot: -0.35 * gape * (o.flip ? -1 : 1) + look })
      rig.set(n('cbill'), { rot: 0.7 * gape * (o.flip ? -1 : 1) })
      rig.set(n('cw'), { rot: flap * 0.7 * (o.flip ? -1 : 1) })
    }
  }
}
