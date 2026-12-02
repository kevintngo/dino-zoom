import { rng, clamp, TAU, lerp } from '../engine/rng.js'
import { ellipse, arc } from '../engine/geom.js'
import { C } from './palette.js'

const cr = (a, b, c, d, t) => {
  const t2 = t * t
  const t3 = t2 * t
  return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
}

export function tube(J, o = {}) {
  const step = o.step ?? 5
  const n = J.length
  const at = (i) => J[Math.max(0, Math.min(n - 1, i))]
  const mid = []
  const ra = []
  const rb = []
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const m = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step))
    for (let k = 0; k < m; k++) {
      const t = k / m
      mid.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t)])
      ra.push(Math.max(0, cr(p0[2], p1[2], p2[2], p3[2], t)))
      rb.push(Math.max(0, cr(p0[3] ?? p0[2], p1[3] ?? p1[2], p2[3] ?? p2[2], p3[3] ?? p3[2], t)))
    }
  }
  const L = J[n - 1]
  mid.push([L[0], L[1]])
  ra.push(L[2])
  rb.push(L[3] ?? L[2])
  const top = []
  const bot = []
  const m = mid.length
  const tan = []
  for (let i = 0; i < m; i++) {
    const a = mid[Math.max(0, i - 1)]
    const b = mid[Math.min(m - 1, i + 1)]
    let tx = b[0] - a[0]
    let ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    tx /= l
    ty /= l
    tan.push([tx, ty])
    top.push([mid[i][0] + ty * ra[i], mid[i][1] - tx * ra[i]])
    bot.push([mid[i][0] - ty * rb[i], mid[i][1] + tx * rb[i]])
  }
  const capEnd = []
  if (o.capEnd !== false && ra[m - 1] + rb[m - 1] > 3) {
    const [tx, ty] = tan[m - 1]
    const r = (ra[m - 1] + rb[m - 1]) / 2
    const c = [mid[m - 1][0] + ty * (ra[m - 1] - r), mid[m - 1][1] - tx * (ra[m - 1] - r)]
    for (let k = 1; k < 6; k++) {
      const a = (k / 6) * Math.PI
      capEnd.push([c[0] + ty * Math.cos(a) * r + tx * Math.sin(a) * r * (o.capK ?? 0.8), c[1] - tx * Math.cos(a) * r + ty * Math.sin(a) * r * (o.capK ?? 0.8)])
    }
  }
  const capStart = []
  if (o.capStart !== false && ra[0] + rb[0] > 3) {
    const [tx, ty] = tan[0]
    const r = (ra[0] + rb[0]) / 2
    const c = [mid[0][0] + ty * (ra[0] - r), mid[0][1] - tx * (ra[0] - r)]
    for (let k = 1; k < 6; k++) {
      const a = (k / 6) * Math.PI
      capStart.push([c[0] - ty * Math.cos(a) * r - tx * Math.sin(a) * r * (o.capK ?? 0.8), c[1] + tx * Math.cos(a) * r - ty * Math.sin(a) * r * (o.capK ?? 0.8)])
    }
  }
  const poly = [...top, ...capEnd, ...bot.slice().reverse(), ...capStart]
  const back = [...top, ...mid.slice().reverse()]
  const belly = [...mid, ...bot.slice().reverse()]
  const cut = (a, b) => {
    const i0 = Math.round(clamp(a) * (m - 1))
    const i1 = Math.round(clamp(b) * (m - 1))
    return { top: top.slice(i0, i1 + 1), bot: bot.slice(i0, i1 + 1), mid: mid.slice(i0, i1 + 1), poly: [...top.slice(i0, i1 + 1), ...bot.slice(i0, i1 + 1).reverse()], back: [...top.slice(i0, i1 + 1), ...mid.slice(i0, i1 + 1).reverse()], belly: [...mid.slice(i0, i1 + 1), ...bot.slice(i0, i1 + 1).reverse()] }
  }
  const pointAt = (t, v = 0) => {
    const f = clamp(t) * (m - 1)
    const i = Math.min(m - 2, Math.floor(f))
    const u = f - i
    const x = lerp(mid[i][0], mid[i + 1][0], u)
    const y = lerp(mid[i][1], mid[i + 1][1], u)
    const tx = lerp(tan[i][0], tan[i + 1][0], u)
    const ty = lerp(tan[i][1], tan[i + 1][1], u)
    const r = v < 0 ? lerp(ra[i], ra[i + 1], u) * -v : lerp(rb[i], rb[i + 1], u) * v
    const sgn = v < 0 ? 1 : -1
    return [x + ty * r * sgn, y - tx * r * sgn, Math.atan2(ty, tx)]
  }
  return { mid, top, bot, poly, back, belly, capEnd, capStart, cut, pointAt, ra, rb, tan }
}

export function shrink(poly, d) {
  let area = 0
  const n = poly.length
  for (let i = 0; i < n; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % n]
    area += a[0] * b[1] - b[0] * a[1]
  }
  const sgn = area > 0 ? -1 : 1
  const out = []
  for (let i = 0; i < n; i++) {
    const a = poly[(i - 1 + n) % n]
    const b = poly[(i + 1) % n]
    const tx = b[0] - a[0]
    const ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    out.push([poly[i][0] + (ty / l) * d * sgn, poly[i][1] - (tx / l) * d * sgn])
  }
  return out
}

export function coat(ink, shape, o = {}) {
  const w = o.w ?? 12
  const inner = o.inset === 0 ? shape : shrink(shape, o.inset ?? w * 0.3)
  ink.scribble(inner, { color: o.color, w, p: o.p ?? 1.15, gap: w * (o.tight ?? 0.5), angle: o.angle ?? 24, register: 0, inset: 0.55, boil: o.boil ?? 0.12, rows: 30 })
}

export function tint(ink, shape, color, o = {}) {
  const w = o.w ?? 9
  ink.scribble(shape, { color, w, p: o.p ?? 0.7, gap: o.gap ?? w * 0.7, angle: o.angle ?? -30, register: o.register ?? 0.25, coverage: o.coverage ?? 1, boil: o.boil ?? 0.14, rows: o.rows ?? 14 })
}

export function stripes(ink, T, o = {}) {
  const R = rng(ink.seed, 'stripes', o.n ?? 8)
  const n = o.n ?? 8
  const t0 = o.from ?? 0.1
  const t1 = o.to ?? 0.9
  for (let i = 0; i < n; i++) {
    const t = lerp(t0, t1, (i + 0.5) / n) + (R() - 0.5) * 0.02
    const a = T.pointAt(t, -1)
    const b = T.pointAt(t + (o.lean ?? 0.012), o.reach ?? -0.15 + R() * 0.25)
    const mid = T.pointAt(t + (o.lean ?? 0.012) * 0.4, -0.5)
    ink.wax([[a[0], a[1]], [mid[0], mid[1]], [b[0], b[1]]], { color: o.color, w: (o.w ?? 7) * (0.8 + 0.4 * R()), p: o.p ?? 0.8, hand: 0.5, boil: 0.14 })
  }
}

export function eye(ink, rig, o) {
  const [x, y] = o.at
  const r = o.r
  const head = o.bone ?? 'head'
  const R = rng(ink.seed, 'eye', x, y)
  ink.bind(rig.rigid(head), () => {
    const white = ellipse(x, y, r, r * (o.squash ?? 0.92), 18)
    coat(ink, white, { color: o.white ?? '#FFFDF5', w: Math.max(3, r * 0.7), angle: 10 })
    if (o.iris) tint(ink, ellipse(x, y, r * 0.86, r * 0.8, 16), o.iris, { w: Math.max(3, r * 0.55), p: 0.9, register: 0 })
    ink.ellipse(x, y, r, r * (o.squash ?? 0.92), { ink: o.ink ?? 'blue', p: 0.7, w: o.lw ?? 2.8, boil: 0.3 })
  })
  rig.bone(o.pupil ?? 'pupil', { parent: head, at: [x, y] })
  ink.bind(rig.rigid(o.pupil ?? 'pupil'), () => {
    const pr = r * (o.pupilR ?? 0.52)
    if (o.slit) {
      const slit = ellipse(x, y, pr * 0.38, pr * 1.5, 12)
      coat(ink, slit, { color: C.black, w: Math.max(2.4, pr * 0.5), angle: 80 })
    } else {
      coat(ink, ellipse(x, y, pr, pr, 12), { color: o.dark ?? '#1C2450', w: Math.max(2.6, pr * 0.8), angle: 30 })
      ink.ellipse(x, y, pr, pr, { ink: 'night', p: 0.9, w: 2.6, boil: 0.2 })
    }
    const g = [x + pr * 0.42, y - pr * 0.46]
    ink.pen([[g[0] - pr * 0.22, g[1] + pr * 0.1], [g[0] + pr * 0.16, g[1] - pr * 0.12]], { ink: 'white', w: Math.max(2.4, pr * 0.62), p: 1, hand: 0, boil: 0.1 })
    if (pr > 4) ink.dot(x - pr * 0.38, y + pr * 0.42, pr * 0.16, { ink: 'white', boil: 0.1 })
  })
  rig.bone(o.lid ?? 'lid', { parent: head, at: [x, y - r * 1.02] })
  ink.bind(rig.rigid(o.lid ?? 'lid'), () => {
    const lid = []
    for (const q of arc(x, y, r * 1.08, Math.PI * 1.0, Math.PI * 2.0, 10, r * 1.02)) lid.push(q)
    lid.push([x + r * 1.08, y + r * 1.0], [x - r * 1.08, y + r * 1.0])
    coat(ink, lid, { color: o.skin, w: Math.max(3, r * 0.7), angle: 0 })
    ink.pen([[x - r * 1.08, y + r * 0.98], [x, y + r * 1.06], [x + r * 1.08, y + r * 0.98]], { ink: o.ink ?? 'blue', p: 0.7, w: o.lw ?? 2.8, boil: 0.3 })
  })
  rig.set(o.lid ?? 'lid', { sy: 0.02 })
  return {
    look(dx, dy) {
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / (o.range ?? 220)) * r * (o.travel ?? 0.36)
      rig.set(o.pupil ?? 'pupil', { tx: (dx / d) * k, ty: (dy / d) * k })
    },
    blink(v) {
      rig.set(o.lid ?? 'lid', { sy: 0.02 + 0.98 * clamp(v) })
    }
  }
}

export function blinkAt(t, period = 4.3, seed = 0) {
  const k = Math.floor(t / period)
  const h = Math.sin((k + seed) * 91.7) * 43758.5453
  const at = (h - Math.floor(h)) * (period - 0.4)
  const u = (t - k * period - at) / 0.22
  if (u < 0 || u > 1) return 0
  return Math.sin(Math.PI * u)
}

export function limb(ink, rig, names, joints, radii, o = {}) {
  const J = joints.map((p, i) => [p[0], p[1], radii[i], radii[i]])
  const T = tube(J, { step: o.step ?? 4, capStart: true, capEnd: true })
  const bindFn = rig.along(joints, names, 0.3)
  ink.bind(bindFn, () => {
    coat(ink, T.poly, { color: o.base, w: o.bw ?? Math.max(4, radii[0] * 0.9), angle: o.angle ?? 70 })
    if (o.tone) tint(ink, T.poly, o.tone, { w: Math.max(3.5, radii[0] * 0.7), p: o.tp ?? 0.6, angle: 60, coverage: o.cover ?? 0.9 })
    if (o.shade) ink.hatch(T.belly, { angle: o.hatch ?? 60, gap: o.gap ?? 5, p: 0.4, w: 2.2, ink: o.ink ?? 'blue', len: 30 })
    ink.pen(T.top, { ink: o.ink ?? 'blue', p: o.lp ?? 0.6, w: o.lw ?? 3 })
    ink.pen(T.bot, { ink: o.ink ?? 'blue', p: o.lp ?? 0.6, w: o.lw ?? 3 })
    if (o.cap !== false) ink.pen([T.top[T.top.length - 1], ...T.capEnd, T.bot[T.bot.length - 1]], { ink: o.ink ?? 'blue', p: 0.6, w: o.lw ?? 3 })
  })
  return T
}

export function toes(ink, rig, bone, at, dir, len, o = {}) {
  ink.bind(rig.rigid(bone), () => {
    const n = o.n ?? 3
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) - 0.5 : 0
      const a = dir + u * (o.spread ?? 0.7)
      const tip = [at[0] + Math.cos(a) * len * (1 - Math.abs(u) * 0.3), at[1] + Math.sin(a) * len * 0.5 + Math.abs(u) * len * 0.1]
      if (o.color) ink.wax([at, tip], { color: o.color, w: o.w ?? 4, p: 1, hand: 0.2 })
      ink.pen([at, [lerp(at[0], tip[0], 0.6), lerp(at[1], tip[1], 0.5) - len * 0.12], tip], { ink: o.ink ?? 'blue', p: 0.65, w: o.lw ?? 2.8, hand: 0.3 })
    }
  })
}

export function spineRig(rig, J, hip, parent = 'body') {
  const tail = []
  for (let i = hip; i > 0; i--) {
    const name = `tail${hip - i}`
    rig.bone(name, { parent: i === hip ? parent : `tail${hip - i - 1}`, at: [J[i][0], J[i][1]], tip: [J[i - 1][0], J[i - 1][1]] })
    tail.push(name)
  }
  const back = []
  for (let i = hip; i < J.length - 1; i++) {
    const name = `back${i - hip}`
    rig.bone(name, { parent: i === hip ? parent : `back${i - hip - 1}`, at: [J[i][0], J[i][1]], tip: [J[i + 1][0], J[i + 1][1]] })
    back.push(name)
  }
  const seg = []
  for (let i = 0; i < J.length - 1; i++) seg.push(i < hip ? tail[hip - 1 - i] : back[i - hip])
  const bind = rig.along(
    J.map((j) => [j[0], j[1]]),
    seg,
    0.4
  )
  return { tail, back, bind }
}

export function legRig(rig, tag, joints, parent = 'body') {
  rig.bone(`thigh${tag}`, { parent, at: joints[0], tip: joints[1] })
  rig.bone(`shin${tag}`, { parent: `thigh${tag}`, at: joints[1], tip: joints[2] })
  rig.bone(`foot${tag}`, { parent: `shin${tag}`, at: joints[2], tip: joints[3] })
  return [`thigh${tag}`, `shin${tag}`, `foot${tag}`]
}

export function wave(rig, names, t, o = {}) {
  const amp = o.amp ?? 0.12
  const speed = o.speed ?? 1.6
  const lag = o.lag ?? 0.7
  const grow = o.grow ?? 1.25
  for (let i = 0; i < names.length; i++) rig.set(names[i], { rot: (o.bias ?? 0) / names.length + amp * Math.pow(grow, i) * Math.sin(t * speed - i * lag + (o.phase ?? 0)) })
}

export const scaleSpec = (pts, s) => pts.map((p) => p.map((v) => v * s))
export { TAU }
