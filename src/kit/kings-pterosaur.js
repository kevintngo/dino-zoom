import { C } from './palette.js'
import { rng, TAU } from '../engine/rng.js'
import { dense } from '../engine/geom.js'

export function pterosaur(ink, rig, tag, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const body = `body${tag}`
  const near = `near${tag}`
  const far = `far${tag}`
  rig.bone(body, { at: [0, 0] })
  rig.bone(far, { parent: body, at: P([3, -1]) })
  rig.bone(near, { parent: body, at: P([1, -1]) })
  const skin = o.color ?? C.slate
  const dark = o.dark ?? C.navy
  const lw = 2.2
  const wing = (bone, pts, lead, col, p) => {
    ink.bind(rig.rigid(bone), () => {
      ink.scribble(dense(PP(pts), true, 4), { color: col, w: 4.4 * s, p, gap: 2.6 * s, angle: 60, register: 0, rows: 30 })
      ink.wax(PP(lead), { color: dark, w: 2.6 * s, p: 0.9, hand: 0.4 })
      ink.wax(PP(lead.slice(1)).map((q) => [q[0] - 1.4 * s, q[1] - 1.2 * s]), { color: o.rim ?? C.butter, w: 1.6 * s, p: 0.9, hand: 0.3 })
      ink.pen(PP(lead), { ink: 'blue', w: lw, p: 0.5, hand: 0.5 })
    })
  }
  wing(far, [[3, -1], [10, -11], [9, -21], [27, -34], [16, -18], [8, -5], [2, 1]], [[3, -1], [10, -11], [9, -21], [27, -34]], C.dusk, 0.85)
  ink.bind(rig.rigid(body), () => {
    ink.wax(PP([[-17, 3], [-7, 1]]), { color: dark, w: 1.8 * s, p: 0.9, hand: 0.3 })
    ink.wax(PP([[-7, 1], [0, -0.5], [7, -1.5]]), { color: skin, w: 5 * s, p: 1.1, hand: 0.3 })
    ink.wax(PP([[6, -1.5], [12, -5], [17, -8]]), { color: skin, w: 2.8 * s, p: 1.1, hand: 0.3 })
    ink.wax(PP([[16, -8.5], [25, -7], [37, -4]]), { color: dark, w: 2.4 * s, p: 1.05, hand: 0.2 })
    ink.wax(PP([[15, -9], [18, -13]]), { color: o.crest ?? C.clay, w: 2.6 * s, p: 1.05, hand: 0.1 })
    ink.pen(PP([[7, -2.5], [12, -6], [17, -9.5], [26, -8], [37, -4.6]]), { ink: 'blue', w: lw, p: 0.5, hand: 0.4 })
  })
  wing(near, [[1, -1], [-5, -14], [-1, -26], [-24, -45], [-15, -23], [-9, -7], [-7, 1]], [[1, -1], [-5, -14], [-1, -26], [-24, -45]], skin, 1.0)
  const R = rng('ptero', tag)
  const ph = R() * TAU
  const span = o.span ?? 760
  const st = { x: 0, y: 0 }
  function fly(t) {
    const speed = o.speed ?? 9
    const dir = o.dir ?? 1
    const u = ((((o.x ?? 0) + dir * speed * t + span) % (2 * span)) + 2 * span) % (2 * span) - span
    const y = (o.y ?? 0) + Math.sin(t * 0.23 + ph) * 12 + Math.sin(t * 0.61 + ph * 2) * 4
    const bank = 0.08 * Math.sin(t * 0.23 + ph + 1.2)
    rig.set(body, { tx: u, ty: y, rot: dir * bank, sx: dir, sy: 1 })
    const cyc = (t * 0.16 + ph) % 1
    const flap = cyc < 0.22 ? Math.sin((cyc / 0.22) * TAU * 2) : 0
    const glide = 0.05 * Math.sin(t * 0.9 + ph)
    rig.set(near, { rot: glide + flap * 0.3, sy: 1 - Math.max(0, -flap) * 0.3 })
    rig.set(far, { rot: -glide - flap * 0.3, sy: 1 - Math.max(0, -flap) * 0.3 })
    st.x = u
    st.y = y
  }
  return { fly, state: st }
}
