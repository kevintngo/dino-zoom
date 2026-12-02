import { C } from './palette.js'
import { rng, clamp, TAU } from '../engine/rng.js'

function bird(ink, rig, tag, x, y, R) {
  rig.bone(`bb${tag}`, { at: [x, y] })
  rig.bone(`bw${tag}`, { parent: `bb${tag}`, at: [x, y - 1] })
  ink.bind(rig.rigid(`bw${tag}`), () => {
    for (const side of [-1, 1]) {
      const pts = [[x, y - 1], [x + side * 5, y - 6], [x + side * 11, y - 4]]
      ink.wax(pts, { color: side < 0 ? C.umber : C.bark, w: 3.2, p: 1, hand: 0.3 })
      ink.pen(pts, { ink: 'blue', w: 2, p: 0.55, hand: 0.3 })
    }
  })
  ink.bind(rig.rigid(`bb${tag}`), () => {
    ink.wax([[x - 6, y + 1], [x, y], [x + 5, y - 1]], { color: C.ivory, w: 4.4, p: 1.15, hand: 0.2 })
    ink.wax([[x - 9, y + 2], [x - 5, y + 1]], { color: C.umber, w: 2.6, p: 1, hand: 0.2 })
    ink.dot(x + 5, y - 2, 1.2, { ink: 'night' })
  })
}

export function watchers(S, o = {}) {
  const { ink, rig, layer } = o.into ?? S.puppet('watchers', { rho: o.rho ?? 0.5 })
  const R = rng('duel-birds')
  const perches = []
  const [tx, ty, tr] = o.tree
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (1.15 + 0.7 * (i / 5))
    const px = tx + Math.cos(a) * tr * 0.8
    const py = ty - tr * 0.6 + Math.sin(a) * tr * 0.55
    perches.push([px, py])
    bird(ink, rig, i, px, py, R)
  }

  function pose(t, q = {}) {
    const tt = ((t % 16) + 16) % 16
    for (let i = 0; i < 6; i++) {
      const go = 5.4 + i * 0.06
      const back = 12.4 + i * 0.25
      const u = clamp((tt - go) / (back - go))
      const [px, py] = perches[i]
      let dx = 0
      let dy = 0
      let flap = 0
      if (u > 0 && u < 1) {
        const a = u * TAU
        const lift = Math.sin(Math.PI * u)
        dx = Math.sin(a) * (120 + i * 18) * (i % 2 ? -1 : 1) + (i - 2.5) * 14 * lift
        dy = -lift * (130 + i * 14) - Math.sin(a * 2) * 12
        flap = 1
      }
      const beat = Math.floor(t * 12 + i) % 2
      rig.set(`bb${i}`, { tx: dx, ty: dy, sx: u > 0 && u < 1 && Math.cos(u * TAU) * (i % 2 ? -1 : 1) < 0 ? -1 : 1 })
      rig.set(`bw${i}`, { sy: flap ? (beat ? 1 : -0.6) : 0.25 })
    }
  }

  return { ink, rig, layer, pose }
}
