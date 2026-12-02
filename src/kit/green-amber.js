import { C } from './palette.js'
import { TAU, lerp } from '../engine/rng.js'
import { arc, dense, spline } from '../engine/geom.js'
import { Ink } from '../engine/ink.js'
import { spiral } from './paint.js'
import { coat, tint } from './beast.js'

export function dropShape(at, r, n = 44, grow = 0) {
  const out = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const k = 1 + 0.07 * Math.pow(Math.max(0, Math.sin(a)), 2) - 0.02 * Math.pow(Math.max(0, -Math.sin(a)), 2)
    out.push([at[0] + Math.cos(a) * (r + grow) * k, at[1] + Math.sin(a) * (r + grow) * k])
  }
  return out
}

function midge(k, x, y, s, rot) {
  k.at({ x, y, s, rot }, () => {
    for (const side of [-1, 1]) {
      const wing = dense([[-1, side * 2], [-10, side * 7], [-22, side * 9], [-26, side * 6], [-14, side * 2.5]], true, 3)
      k.wax(wing, { closed: true, color: C.ivory, w: 3.2, p: 0.95, hand: 0.2 })
      k.pen(wing, { closed: true, ink: 'sepia', w: 2, p: 0.6, hand: 0.3 })
      k.pen([[-3, side * 2.5], [-20, side * 7]], { ink: 'sepia', w: 2, p: 0.35, hand: 0.2 })
    }
    for (const [lx, side, sp] of [[1, -1, -0.5], [3, -1, 0.2], [5, -1, 0.8], [1, 1, -0.5], [3, 1, 0.2], [5, 1, 0.8]]) k.pen([[lx, side * 2], [lx + 2 + sp * 3, side * 7], [lx + sp * 7, side * 11]], { ink: 'sepia', w: 2, p: 0.5, hand: 0.2 })
    k.wax([[-20, 0], [-10, 0.6], [0, 0]], { color: C.bark, w: 4.6, p: 1.15, hand: 0.2 })
    k.wax([[0, 0], [6, 0]], { color: C.black, w: 5.5, p: 1.15, hand: 0 })
    k.dot(9, 0, 3, { ink: 'night' })
    for (const x of [-17, -13, -9, -5]) k.pen([[x, -2], [x, 2]], { ink: 'sepia', w: 2, p: 0.55, hand: 0 })
    k.pen([[11, -1], [17, -6], [21, -6]], { ink: 'night', w: 2, p: 0.6, hand: 0.1 })
    k.pen([[11, 1], [17, 6], [21, 6]], { ink: 'night', w: 2, p: 0.6, hand: 0.1 })
  })
}

export function amberVeil(S, at, r, o = {}) {
  const [cx, cy] = at
  const marks = []
  const add = (when, fn) => marks.push([when, fn])
  const b = { boil: 0.22 }
  add(0.02, (k) => k.wax(spiral(cx, cy, r + 2, 6.4, { inward: true, core: 0.03, start: 0.4, per: 16 }), { color: C.marigold, w: 30, p: 1.15, hand: 0.8, ...b }))
  add(0.08, (k) => k.wax(arc(cx, cy, r - 10, 2.7, 5.9, 22), { color: C.tangerine, w: 22, p: 1.0, hand: 0.8, ...b }))
  add(0.1, (k) => k.wax(arc(cx, cy, r - 28, 3.0, 5.5, 16), { color: C.tangerine, w: 16, p: 0.7, hand: 1, ...b }))
  add(0.12, (k) => k.wax(arc(cx, cy, r - 4, 3.3, 5.0, 14), { color: C.umber, w: 9, p: 0.75, hand: 0.6, ...b }))
  add(0.3, (k) => k.wax(spiral(cx + 18, cy + 22, r * 0.52, 2.4, { inward: true, core: 0.08, start: 0.9, dir: -1 }), { color: C.butter, w: 22, p: 1.0, hand: 1.2, ...b }))
  add(0.34, (k) => k.wax(arc(cx, cy, r - 18, 0.0, 1.9, 14), { color: C.butter, w: 16, p: 1.0, hand: 0.8, ...b }))
  add(0.4, (k) => k.wax(arc(cx + 10, cy + 12, r * 0.4, -0.1, 1.9, 8), { color: C.ivory, w: 12, p: 0.9, hand: 0.8, ...b }))
  add(0.44, (k) => k.wax(arc(cx, cy, r - 8, 0.4, 1.5, 8), { color: C.ivory, w: 6, p: 0.8, hand: 0.6, ...b }))
  add(0.06, (k) => midge(k, cx + 6, cy + 6, o.midge ?? 1.15, -0.45))
  add(0.6, (k) => k.wax(arc(cx, cy, r - 5, 0.3, 2.7, 14), { color: C.marigold, w: 8, p: 0.7, hand: 0.6, ...b }))
  add(0.66, (k) => k.wax(arc(cx, cy, r - 12, 3.9, 5.3, 10), { color: C.mist, w: 7, p: 0.55, hand: 0.6, ...b }))
  add(0.7, (k) => k.pen(arc(cx, cy, r - 17, 3.5, 4.35, 9), { ink: 'white', w: 11, p: 1, ...b }))
  add(0.72, (k) => k.pen(arc(cx, cy, r - 30, 3.62, 4.05, 5), { ink: 'white', w: 7, p: 0.95, ...b }))
  add(0.74, (k) => k.dot(cx - r * 0.12, cy - r * 0.72, 4.4, { ink: 'white' }))
  add(0.76, (k) => k.pen(arc(cx, cy, r - 12, 0.55, 0.95, 4), { ink: 'white', w: 4, p: 0.8, ...b }))
  const dry = new Ink('dry')
  for (const [, fn] of marks) fn(dry)
  const total = dry.strokes
  const { ink: k, rig } = S.puppet(o.name ?? 'amber', { rho: 1, veil: true, undraw: o.undraw ?? [0.16, 0.6] })
  rig.bone('drop', { at: [cx, cy - r] })
  k.bind(rig.rigid('drop'), () => {
    for (const [when, fn] of marks) {
      k.order = when * total
      fn(k)
    }
    k.order = null
  })
  return rig
}

export function amberRim(S, at, r, o = {}) {
  const [cx, cy] = at
  const { ink: k, rig } = S.puppet(o.name ?? 'rim', { rho: 1 })
  rig.bone('drop', { at: [cx, cy - r] })
  rig.bone('bark', { parent: null })
  const neck = o.neck
  k.bind(rig.rigid('bark'), () => {
    if (!neck) return
    const n = neck.length
    const wd = (i) => lerp(6, o.flare ?? 34, Math.pow(i / (n - 1), 2.4))
    const runL = spline(neck.map((p, i) => [p[0] - wd(i), p[1]]), false, 4)
    const runR = spline(neck.map((p, i) => [p[0] + wd(i), p[1]]), false, 4)
    const run = [...runL, ...runR.slice().reverse()]
    coat(k, run, { color: C.marigold, w: 7, angle: 80 })
    tint(k, runR.length > 3 ? [...runR, ...neck.slice().reverse()] : run, C.tangerine, { w: 5, p: 0.7, angle: 76 })
    k.wax(spline(neck.map((p, i) => [p[0] - wd(i) * 0.45, p[1]]), false, 4).slice(0, -2), { color: C.butter, w: 3.6, p: 0.9, hand: 0.4 })
    k.pen(runL.slice(0, -1), { ink: 'sepia', w: 2.2, p: 0.62 })
    k.pen(runR.slice(0, -1), { ink: 'sepia', w: 2.2, p: 0.62 })
    k.pen(spline(neck.map((p, i) => [p[0] - wd(i) * 0.4, p[1]]), false, 4).slice(1, -3), { ink: 'white', w: 2.6, p: 0.9, hand: 0.3 })
  })
  k.bind(rig.rigid('drop'), () => {
    const ring = dropShape(at, r, 48, 2.5)
    k.wax(dropShape(at, r, 48, 4.5), { closed: true, color: C.tangerine, w: 8, p: 0.95, hand: 0.4 })
    k.wax(arc(cx, cy + 6, r + 4, -0.5, 2.6, 22), { color: C.umber, w: 7, p: 0.85, hand: 0.5 })
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * TAU + 0.2
      k.pen(arc(cx, cy, r + 2.5, a0, a0 + TAU / 6 - 0.12, 8), { ink: 'sepia', w: 2.6, p: 0.6 + 0.2 * Math.cos(a0 - 3.9) })
    }
    k.pen(arc(cx, cy + 5, r + 5.5, 0.1, 2.9, 22), { ink: 'blue', w: 2.6, p: 0.6 })
    k.wax(arc(cx, cy + 4, r - 1, 0.35, 1.9, 12), { color: C.butter, w: 4, p: 0.9, hand: 0.4 })
  })
  const g = [cx - r * 0.36, cy - r * 0.5]
  rig.bone('glint', { parent: null, at: g })
  k.bind(rig.rigid('glint'), () => {
    k.pen([[g[0] - 14, g[1]], [g[0] + 14, g[1]]], { ink: 'white', w: 3, p: 1, hand: 0, boil: 0 })
    k.pen([[g[0], g[1] - 14], [g[0], g[1] + 14]], { ink: 'white', w: 3, p: 1, hand: 0, boil: 0 })
    k.pen([[g[0] - 5, g[1] - 5], [g[0] + 5, g[1] + 5]], { ink: 'white', w: 2.4, p: 0.9, hand: 0, boil: 0 })
    k.pen([[g[0] - 5, g[1] + 5], [g[0] + 5, g[1] - 5]], { ink: 'white', w: 2.4, p: 0.9, hand: 0, boil: 0 })
  })
  rig.set('glint', { ty: 9999 })
  rig.solve()
  return rig
}

export function castShadow(k, at, r) {
  const [cx, cy] = at
  const sh = dense([...arc(cx + 10, cy + 12, r + 4, -0.6, 2.3, 16), ...arc(cx, cy, r - 2, 2.3, -0.6, 16).slice(1)], true, 4)
  tint(k, sh, C.bark, { w: 10, p: 0.85, angle: 60, coverage: 1, register: 0 })
  k.hatch(sh, { angle: 62, gap: 4.5, p: 0.42, w: 2.1, ink: 'blue', len: 16, coverage: 0.8 })
  const caustic = dense([...arc(cx + 8, cy + 9, r + 1, 0.3, 1.4, 8), ...arc(cx, cy, r, 1.4, 0.3, 8).slice(1)], true, 4)
  tint(k, caustic, C.tangerine, { w: 5, p: 0.8, angle: 30, register: 0 })
}
