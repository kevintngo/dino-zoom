import { C } from './palette.js'
import { ellipse } from '../engine/geom.js'

export function dragonflies(S, name, specs, o = {}) {
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1 })
  ink.boilPen = 0.6
  const flies = specs.map((sp, i) => {
    const s = sp.s ?? 1
    const body = `fly${i}`
    const wa = `fly${i}a`
    const wb = `fly${i}b`
    rig.bone(body, { parent: null, at: [0, 0] })
    rig.bone(wa, { parent: body, at: [2 * s, -2 * s] })
    rig.bone(wb, { parent: body, at: [-4 * s, -2 * s] })
    const wing = (bone, x, len, tilt) => {
      ink.bind(rig.rigid(bone), () => {
        for (const side of [-1, 1]) {
          const cx = x + Math.cos(tilt) * len * 0.1
          const cy = side * len * 0.52
          const pts = ellipse(cx, cy, len * 0.17, len * 0.5, 12, tilt * side)
          ink.scribble(pts, { color: C.mist, w: 4 * s, p: 0.6, angle: 80, register: 0.2 })
          ink.pen(pts, { closed: true, ink: 'light', w: 2.2, p: 0.62 })
          ink.pen([[x, side * 2 * s], [cx, side * len * 0.9]], { ink: 'light', w: 2, p: 0.4, hand: 0.2 })
        }
      })
    }
    wing(wb, -4 * s, 22 * s, -0.25)
    wing(wa, 2 * s, 26 * s, 0.2)
    ink.bind(rig.rigid(body), () => {
      ink.wax([[-30 * s, 0], [-10 * s, 0.5 * s], [6 * s, 0]], { color: sp.color ?? C.tangerine, w: 4.4 * s, p: 1, hand: 0.3 })
      ink.wax([[4 * s, 0], [10 * s, 0]], { color: sp.thorax ?? C.clay, w: 6.5 * s, p: 1, hand: 0 })
      ink.pen([[-30 * s, 0], [-10 * s, 0.5 * s], [6 * s, 0]], { ink: 'blue', w: 2.2, p: 0.5, hand: 0.3 })
      for (let j = 0; j < 5; j++) ink.pen([[-26 * s + j * 5 * s, -2 * s], [-26 * s + j * 5 * s, 2 * s]], { ink: 'blue', w: 2, p: 0.5, hand: 0 })
      ink.dot(12 * s, -1 * s, 2.4 * s, { ink: 'night' })
    })
    const pos = [0, 0]
    return {
      pos,
      place(x, y, flip, rot) {
        rig.set(body, { tx: x, ty: y, rot, sx: flip ? -1 : 1, sy: 1 })
        pos[0] = x
        pos[1] = y
      },
      wings(beat, rest) {
        if (rest) {
          rig.set(wa, { sy: 1, rot: 0.06 })
          rig.set(wb, { sy: 1, rot: -0.06 })
        } else {
          rig.set(wa, { sy: beat ? 1 : 0.35, rot: beat ? 0.1 : -0.1 })
          rig.set(wb, { sy: beat ? 0.4 : 1, rot: beat ? -0.1 : 0.12 })
        }
      }
    }
  })
  return { ink, rig, layer, flies }
}
