import { C } from './palette.js'
import { rng, TAU } from '../engine/rng.js'
import { ellipse } from '../engine/geom.js'

export function dragonfly(S, name, o = {}) {
  const s = o.s ?? 1
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw })
  ink.boilPen = 0.6
  rig.bone('body', { at: [0, 0] })
  rig.bone('wingA', { parent: 'body', at: [2 * s, -2 * s] })
  rig.bone('wingB', { parent: 'body', at: [-4 * s, -2 * s] })
  const wing = (bone, x, len, tilt) => {
    ink.bind(rig.rigid(bone), () => {
      for (const side of [-1, 1]) {
        const cx = x + Math.cos(tilt) * len * 0.5 * 0.2
        const cy = side * len * 0.52
        const pts = ellipse(cx, cy, len * 0.17, len * 0.5, 12, tilt * side)
        ink.scribble(pts, { color: C.mist, w: 4 * s, p: 0.55, angle: 80, register: 0.2 })
        ink.pen(pts, { closed: true, ink: 'light', w: 2.2, p: 0.6 })
        ink.pen([[x, side * 2 * s], [cx, side * len * 0.9]], { ink: 'light', w: 2, p: 0.4, hand: 0.2 })
      }
    })
  }
  wing('wingB', -4 * s, 22 * s, -0.25)
  wing('wingA', 2 * s, 26 * s, 0.2)
  ink.bind(rig.rigid('body'), () => {
    ink.wax([[-30 * s, 0], [-10 * s, 0.5 * s], [6 * s, 0]], { color: o.color ?? C.tangerine, w: 4.4 * s, p: 1, hand: 0.3 })
    ink.wax([[4 * s, 0], [10 * s, 0]], { color: C.clay, w: 6.5 * s, p: 1, hand: 0 })
    ink.pen([[-30 * s, 0], [-10 * s, 0.5 * s], [6 * s, 0]], { ink: 'blue', w: 2.2, p: 0.5, hand: 0.3 })
    for (let i = 0; i < 5; i++) ink.pen([[-26 * s + i * 5 * s, -2 * s], [-26 * s + i * 5 * s, 2 * s]], { ink: 'blue', w: 2, p: 0.5, hand: 0 })
    ink.dot(12 * s, -1 * s, 2.4 * s, { ink: 'night' })
  })
  const R = rng(name)
  const ph = R() * TAU
  const c = o.center ?? [0, 0]
  const rx = o.rx ?? 90
  const ry = o.ry ?? 40
  const period = o.period ?? 9
  const pos = [c[0], c[1]]
  function fly(t) {
    const a = (t / period) * TAU + ph
    const x = c[0] + Math.sin(a) * rx + Math.sin(a * 3.1 + 1) * rx * 0.12
    const y = c[1] + Math.sin(a * 2) * ry + Math.sin(a * 5.3) * ry * 0.15
    const vx = Math.cos(a) * rx
    const vy = 2 * Math.cos(a * 2) * ry
    const flip = vx < 0
    rig.place({ x, y, flip, rot: Math.atan2(vy, Math.abs(vx)) * 0.5 * (flip ? -1 : 1) })
    const beat = Math.floor(t * 12) % 2
    rig.set('wingA', { sy: beat ? 1 : 0.35, rot: beat ? 0.1 : -0.1 })
    rig.set('wingB', { sy: beat ? 0.4 : 1, rot: beat ? -0.1 : 0.12 })
    pos[0] = x
    pos[1] = y
  }
  return { ink, rig, layer, fly, pos }
}
