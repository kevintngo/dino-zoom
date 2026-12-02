import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { dense, arc } from '../engine/geom.js'
import { tint } from './beast.js'

export function jelly(k, rig, name, o = {}) {
  const s = o.s ?? 1
  const x = o.x ?? 0
  const y = o.y ?? 0
  const colors = { bell: C.ivory, inner: C.rose, arm: C.peach, thread: C.ivory, ...(o.colors ?? {}) }
  const ink = o.ink ?? 'light'
  const R = rng('sea-jelly', name)
  const X = (px, py) => [x + px * s, y + py * s]
  rig.bone(name, { parent: o.parent ?? 'root', at: X(0, 4) })
  rig.bone(`${name}a`, { parent: name, at: X(0, 6), tip: X(0, 44) })
  rig.bone(`${name}b`, { parent: `${name}a`, at: X(0, 44), tip: X(0, 96) })
  const chain = rig.along([X(0, 6), X(0, 44), X(0, 96)], [`${name}a`, `${name}b`], 0.45)
  k.bind(chain, () => {
    const n = o.threads ?? 7
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1)
      const bx = lerp(-25, 25, t)
      const len = (62 + 44 * R()) * (1 - 0.3 * Math.abs(t - 0.5))
      const ph = R() * 6
      const pts = []
      for (let j = 0; j <= 7; j++) {
        const u = j / 7
        pts.push(X(bx * (1 - 0.3 * u) + Math.sin(u * 5 + ph) * 4 * u, 8 + len * u))
      }
      k.wax(pts, { color: i % 2 ? colors.thread : colors.arm, w: Math.max(2.2, 2.2 * s), p: 0.85, hand: 0.5, boil: 0.3 })
      if (i % 3 === 0) k.pen(pts, { ink, w: 1.9, p: 0.5, hand: 0.5 })
    }
    for (let i = 0; i < 3; i++) {
      const bx = (i - 1) * 9
      const len = 40 + 16 * R()
      const pts = []
      for (let j = 0; j <= 9; j++) {
        const u = j / 9
        pts.push(X(bx + Math.sin(u * 9 + i * 2) * 5 * (0.4 + u), 8 + len * u))
      }
      k.wax(pts, { color: i === 1 ? colors.inner : colors.arm, w: Math.max(3, 5 * s * (1 - 0.1 * i)), p: 0.95, hand: 0.6, boil: 0.3 })
    }
  })
  k.bind(rig.rigid(name), () => {
    const top = []
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI + (i / 14) * Math.PI
      top.push(X(Math.cos(a) * 34, 6 + Math.sin(a) * 30))
    }
    const hem = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      hem.push(X(lerp(34, -34, t), 6 + (i % 2 ? 5 : 0) + 2 * Math.sin(t * Math.PI)))
    }
    const bell = dense([...top, ...hem.slice(1, -1)], true, 4)
    tint(k, bell, colors.bell, { w: Math.max(5, 9 * s), p: 1.02, angle: 12, register: 0, gap: Math.max(3, 5 * s) })
    for (let i = 0; i < 4; i++) {
      const cx = (i - 1.5) * 12
      k.wax(arc(x + cx * s, y - 6 * s, 5.4 * s, Math.PI * 0.9, Math.PI * 2.1, 6, 7 * s), { color: colors.inner, w: Math.max(2.6, 3.4 * s), p: 0.9, hand: 0.4, boil: 0.3 })
    }
    k.wax(arc(x - 6 * s, y - 4 * s, 22 * s, Math.PI * 1.08, Math.PI * 1.5, 6, 20 * s), { color: '#FFFDF5', w: Math.max(3, 4.5 * s), p: 0.9, hand: 0.5 })
    k.pen(top, { ink, w: 2.3, p: 0.62 })
    k.pen(hem, { ink, w: 2.1, p: 0.55, hand: 0.4 })
    for (const a of [-0.9, -0.3, 0.3, 0.9]) k.pen([X(Math.sin(a) * 10, -20), X(Math.sin(a) * 30, 2)], { ink, w: 1.9, p: 0.36, hand: 0.4 })
  })
  const ph = R() * TAU
  const period = o.period ?? 3.4
  const pos = [x, y]
  return (t, q = {}) => {
    const u = (((t / period + ph) % 1) + 1) % 1
    const c = u < 0.28 ? Math.sin((u / 0.28) * Math.PI * 0.5) : Math.pow(1 - (u - 0.28) / 0.72, 1.6)
    const lift = u < 0.28 ? (u / 0.28) * (u / 0.28) : 1 - Math.pow((u - 0.28) / 0.72, 1.3)
    const dx = (o.rx ?? 16) * Math.sin(t * 0.13 + ph) + (q.dx ?? 0)
    const dy = (o.ry ?? 10) * Math.sin(t * 0.19 + ph * 1.7) - 9 * s * lift + (q.dy ?? 0)
    rig.set(name, { tx: dx, ty: dy, sx: 1 - 0.16 * c, sy: 1 + 0.12 * c, rot: (o.tilt ?? 0) + 0.06 * Math.sin(t * 0.4 + ph) })
    rig.set(`${name}a`, { rot: 0.1 * Math.sin(t * 1.4 + ph) - 0.05 * c, sx: 1 / (1 - 0.16 * c), sy: (1 + 0.16 * c) / (1 + 0.12 * c) })
    rig.set(`${name}b`, { rot: 0.2 * Math.sin(t * 1.4 + ph - 1.1) })
    pos[0] = x + dx
    pos[1] = y + dy
    return pos
  }
}
