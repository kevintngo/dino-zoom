import { C } from './palette.js'
import { rng, TAU, lerp, clamp } from '../engine/rng.js'
import { dense, spline, ellipse, arc } from '../engine/geom.js'
import { coat, tint } from './beast.js'

export function turtleTracks(k, x, y, s, len, o = {}) {
  const R = rng('star-tracks', x, y)
  const dark = o.color ?? '#0E1428'
  const lit = o.lit ?? C.clay
  const step = 13 * s
  const n = Math.round(len / step)
  let yy = y + 8 * s
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const sc = 1 + t * 0.6
    yy += step * sc * (0.85 + 0.3 * R())
    const xx = x + Math.sin(t * 2.2 + (o.wiggle ?? 0)) * 12 * s * t
    const fade = 1 - t * 0.5
    for (const side of [-1, 1]) {
      if (R() < 0.15) continue
      const bx = xx + side * (15 + 3 * R()) * s * sc
      const dy = (side > 0 ? 3 : 0) * s
      const a = [bx - side * 2 * s * sc, yy - 5 * s * sc + dy]
      const b = [bx + side * 7 * s * sc, yy + 2 * s * sc + dy]
      k.wax([a, b], { color: dark, w: 3.6 * s * sc, p: 0.9 * fade, hand: 0.4 })
      k.wax([a, b].map((p) => [p[0] + side * 1.6 * s, p[1] + 2.6 * s * sc]), { color: R() < 0.5 ? lit : C.tangerine, w: 1.4 * s * sc, p: 0.65 * fade, hand: 0.4 })
    }
    if (R() < 0.6) k.wax([[xx, yy - 6 * s * sc], [xx + (R() - 0.5) * 2, yy + 4 * s * sc]], { color: R() < 0.5 ? C.dusk : lit, w: 1.6 * s, p: 0.4 * fade, hand: 0.3 })
  }
}

export function turtle(ink, rig, tag, o = {}) {
  const s = o.s ?? 1
  const X = o.x ?? 0
  const Y = o.y ?? 0
  const P = (p) => [X + p[0] * s, Y + p[1] * s]
  const PP = (pts) => pts.map(P)
  const R = rng('star-turtle', tag)
  const line = o.ink ?? 'night'
  const lw = clamp(2.3 * Math.sqrt(s), 2, 2.6)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: line, w: lw, p: 0.68, ...q })
  const shellC = o.shell ?? '#17203A'
  const body = `${tag}`
  const head = `${tag}Head`
  const fl = `${tag}FL`
  const fr = `${tag}FR`
  rig.bone(body, { at: P([0, -8]) })
  rig.bone(head, { parent: body, at: P([1, -20]) })
  rig.bone(fl, { parent: body, at: P([-14, -15]) })
  rig.bone(fr, { parent: body, at: P([14, -15]) })
  const flip = (bone, pts, side) => {
    ink.bind(rig.rigid(bone), () => {
      const f = dense(PP(pts), true, 2)
      coat(ink, f, { color: '#121A2E', w: 3 * s, angle: 40 * side })
      tint(ink, f, C.navy, { w: 2.6 * s, p: 0.5, angle: -30 * side, register: 0.1 })
      pen(spline(PP(pts.slice(0, -1)), false, 2), { p: 0.6, w: lw * 0.9 })
      ink.wax(PP(pts.slice(0, 3)).map((p) => [p[0], p[1] - 0.8 * s]), { color: o.rim ?? C.tangerine, w: 1.8 * s, p: 0.8, hand: 0.3 })
    })
  }
  flip(fl, [[-14, -15], [-24, -18], [-34, -16], [-38, -11], [-28, -10], [-16, -11]], -1)
  flip(fr, [[14, -15], [24, -18], [34, -16], [38, -11], [28, -10], [16, -11]], 1)
  ink.bind(rig.rigid(head), () => {
    const hd = dense(PP([[-5, -18], [-5, -23], [-3, -28], [1, -31], [5, -29], [6, -24], [5, -18]]), true, 2)
    coat(ink, hd, { color: '#121A2E', w: 3 * s, angle: 70 })
    tint(ink, hd, C.navy, { w: 2.6 * s, p: 0.55, angle: 20, register: 0.1 })
    pen(spline(PP([[-5, -18], [-5, -23], [-3, -28], [1, -31], [5, -29], [6, -24], [5, -18]]), false, 2), { p: 0.62, w: lw * 0.9 })
    ink.wax(PP([[-4, -23], [-2.4, -28], [1, -30.5]]).map((p) => [p[0] + 0.4 * s, p[1] + 0.4 * s]), { color: o.rim ?? C.tangerine, w: 1.6 * s, p: 0.95, hand: 0.2 })
  })
  ink.bind(rig.rigid(body), () => {
    for (const side of [-1, 1]) {
      const back = dense(PP([[side * 12, -4], [side * 20, -3], [side * 24, 1], [side * 17, 2], [side * 11, 0]]), true, 2)
      coat(ink, back, { color: '#121A2E', w: 2.6 * s, angle: 20 })
      pen(back, { closed: true, p: 0.55, w: lw * 0.85 })
    }
    const shell = ellipse(...P([0, -10]), 21 * s, 12 * s, 26)
    coat(ink, shell, { color: shellC, w: 5 * s, angle: 12 })
    tint(ink, ellipse(...P([0, -14]), 16 * s, 6 * s, 20), C.bark, { w: 4 * s, p: 0.35, angle: -20, register: 0.1 })
    tint(ink, ellipse(...P([0, -6]), 19 * s, 5 * s, 16), '#0E1428', { w: 3.6 * s, p: 0.8, angle: 4, register: 0.1, coverage: 0.9 })
    pen(shell, { closed: true, p: 0.7 })
    pen(spline(PP([[0, -21.5], [0.5, -14], [0, -3]]), false, 2), { p: 0.45, w: lw * 0.8 })
    for (const side of [-1, 1]) {
      pen(spline(PP([[side * 4, -20], [side * 9, -13], [side * 5, -4]]), false, 2), { p: 0.4, w: lw * 0.8 })
      pen(spline(PP([[side * 9, -13], [side * 17, -12]]), false, 2), { p: 0.36, w: lw * 0.75 })
    }
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * (1.08 + (i / 7) * 0.84)
      const q = P([Math.cos(a) * 18, -10 + Math.sin(a) * 10])
      ink.wax([[q[0] - 1.5 * s, q[1] + 0.5 * s], [q[0] + 1.5 * s, q[1] - 0.3 * s]], { color: C.umber, w: 2.2 * s, p: 0.4, hand: 0.2 })
    }
    ink.wax(arc(...P([0, -10]), 20.5 * s, Math.PI * 1.12, Math.PI * 1.88, 10, 11.6 * s), { color: o.rim ?? C.tangerine, w: 2.2 * s, p: 0.95, hand: 0.4 })
    ink.wax(arc(...P([0, -10]), 20 * s, Math.PI * 1.3, Math.PI * 1.6, 6, 11.4 * s), { color: C.scarlet, w: 1.6 * s, p: 0.9, hand: 0.3 })
  })
  const ph = R() * 10
  function pose(t, q = {}) {
    const tt = t + ph
    const br = Math.sin(tt * 0.9)
    rig.set(body, { sy: 1 + 0.01 * br })
    rig.set(head, { rot: (q.turn ?? 0) + 0.05 * Math.sin(tt * 0.31), ty: -(q.lift ?? 0) * 3 * s })
    const pad = Math.max(0, Math.sin(tt * 0.23) - 0.85) * 4
    rig.set(fl, { rot: -0.04 * br - pad * 0.15 })
    rig.set(fr, { rot: 0.04 * br + pad * 0.12 })
  }
  return { pose, P, s }
}
