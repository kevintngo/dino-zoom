import { BONES } from './shaders.js'

const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]]
const apply = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]]
function invert(M) {
  const d = M[0] * M[3] - M[1] * M[2] || 1e-9
  const a = M[3] / d
  const b = -M[1] / d
  const c = -M[2] / d
  const e = M[0] / d
  return [a, b, c, e, -(a * M[4] + c * M[5]), -(b * M[4] + e * M[5])]
}

export class Rig {
  constructor() {
    this.bones = []
    this.index = {}
    this.mats = new Float32Array(BONES * 6)
    this.world = []
    this.bone('root', { at: [0, 0], parent: null })
  }

  bone(name, o = {}) {
    const i = this.bones.length
    if (i >= BONES) throw new Error('too many bones')
    const parent = o.parent === null ? -1 : this.index[o.parent ?? 'root']
    this.bones.push({ name, parent, at: o.at ?? [0, 0], tip: o.tip ?? null, rot: 0, tx: 0, ty: 0, sx: 1, sy: 1 })
    this.index[name] = i
    this.world.push([1, 0, 0, 1, 0, 0])
    return i
  }

  chainBones(prefix, pts, parent) {
    const names = []
    for (let i = 0; i < pts.length - 1; i++) {
      const name = `${prefix}${i}`
      this.bone(name, { at: pts[i], tip: pts[i + 1], parent: i === 0 ? parent : `${prefix}${i - 1}` })
      names.push(name)
    }
    return names
  }

  get(name) {
    return this.bones[this.index[name]]
  }

  set(name, o) {
    const b = this.bones[this.index[name]]
    if (!b) return this
    if (o.rot != null) b.rot = o.rot
    if (o.tx != null) b.tx = o.tx
    if (o.ty != null) b.ty = o.ty
    if (o.sx != null) b.sx = o.sx
    if (o.sy != null) b.sy = o.sy
    return this
  }

  place(o = {}) {
    const b = this.bones[0]
    b.tx = o.x ?? 0
    b.ty = o.y ?? 0
    b.rot = o.rot ?? 0
    b.sx = (o.s ?? 1) * (o.flip ? -1 : 1) * (o.sx ?? 1)
    b.sy = (o.s ?? 1) * (o.sy ?? 1)
    return this
  }

  local(b) {
    const c = Math.cos(b.rot)
    const s = Math.sin(b.rot)
    const a = c * b.sx
    const bb = s * b.sx
    const cc = -s * b.sy
    const d = c * b.sy
    const px = b.at[0]
    const py = b.at[1]
    return [a, bb, cc, d, px + b.tx - (a * px + cc * py), py + b.ty - (bb * px + d * py)]
  }

  solveBone(i) {
    const b = this.bones[i]
    const L = this.local(b)
    this.world[i] = b.parent < 0 ? L : mul(this.world[b.parent], L)
  }

  solve() {
    const m = this.mats
    for (let i = 0; i < this.bones.length; i++) {
      this.solveBone(i)
      const W = this.world[i]
      m[i * 6] = W[0]
      m[i * 6 + 1] = W[2]
      m[i * 6 + 2] = W[4]
      m[i * 6 + 3] = W[1]
      m[i * 6 + 4] = W[3]
      m[i * 6 + 5] = W[5]
    }
    for (let i = this.bones.length; i < BONES; i++) {
      m[i * 6] = 1
      m[i * 6 + 1] = 0
      m[i * 6 + 2] = 0
      m[i * 6 + 3] = 0
      m[i * 6 + 4] = 1
      m[i * 6 + 5] = 0
    }
    return m
  }

  point(name, p) {
    return apply(this.world[this.index[name]], p)
  }

  rigid(name) {
    const i = this.index[name]
    const r = [i, i, 0]
    return () => r
  }

  chain(names, soft = 0.38) {
    const idx = names.map((n) => this.index[n])
    const segs = idx.map((i) => {
      const b = this.bones[i]
      const tip = b.tip ?? [b.at[0] + 1, b.at[1]]
      return { i, a: b.at, d: [tip[0] - b.at[0], tip[1] - b.at[1]] }
    })
    return (x, y) => {
      let best = 0
      let bu = 0
      let bd = Infinity
      for (let k = 0; k < segs.length; k++) {
        const s = segs[k]
        const l2 = s.d[0] * s.d[0] + s.d[1] * s.d[1] || 1
        const ur = ((x - s.a[0]) * s.d[0] + (y - s.a[1]) * s.d[1]) / l2
        const u = ur < 0 ? 0 : ur > 1 ? 1 : ur
        const ex = x - s.a[0] - s.d[0] * u
        const ey = y - s.a[1] - s.d[1] * u
        const d = ex * ex + ey * ey
        if (d < bd) {
          bd = d
          best = k
          bu = u
        }
      }
      if (bu < soft && best > 0) return [segs[best - 1].i, segs[best].i, 0.5 + (0.5 * bu) / soft]
      if (bu > 1 - soft && best < segs.length - 1) return [segs[best].i, segs[best + 1].i, (0.5 * (bu - (1 - soft))) / soft]
      return [segs[best].i, segs[best].i, 0]
    }
  }

  along(joints, names, soft = 0.36) {
    const idx = names.map((n) => this.index[n])
    const segs = []
    for (let i = 0; i < joints.length - 1; i++) segs.push({ i: idx[i], a: joints[i], d: [joints[i + 1][0] - joints[i][0], joints[i + 1][1] - joints[i][1]] })
    return (x, y) => {
      let best = 0
      let bu = 0
      let bd = Infinity
      for (let k = 0; k < segs.length; k++) {
        const s = segs[k]
        const l2 = s.d[0] * s.d[0] + s.d[1] * s.d[1] || 1
        const ur = ((x - s.a[0]) * s.d[0] + (y - s.a[1]) * s.d[1]) / l2
        const u = ur < 0 ? 0 : ur > 1 ? 1 : ur
        const ex = x - s.a[0] - s.d[0] * u
        const ey = y - s.a[1] - s.d[1] * u
        const d = ex * ex + ey * ey
        if (d < bd) {
          bd = d
          best = k
          bu = u
        }
      }
      if (bu < soft && best > 0 && segs[best - 1].i !== segs[best].i) return [segs[best - 1].i, segs[best].i, 0.5 + (0.5 * bu) / soft]
      if (bu > 1 - soft && best < segs.length - 1 && segs[best + 1].i !== segs[best].i) return [segs[best].i, segs[best + 1].i, (0.5 * (bu - (1 - soft))) / soft]
      return [segs[best].i, segs[best].i, 0]
    }
  }

  ik(upper, lower, target, bend = 1, stretch = 1) {
    const ui = this.index[upper]
    const li = this.index[lower]
    const U = this.bones[ui]
    const Lo = this.bones[li]
    const parentW = U.parent < 0 ? [1, 0, 0, 1, 0, 0] : this.world[U.parent]
    const t = apply(invert(parentW), target)
    const hip = [U.at[0] + U.tx, U.at[1] + U.ty]
    const knee0 = Lo.at
    const foot0 = Lo.tip ?? [Lo.at[0], Lo.at[1] + 1]
    const l1 = Math.hypot(knee0[0] - U.at[0], knee0[1] - U.at[1]) * stretch
    const l2 = Math.hypot(foot0[0] - knee0[0], foot0[1] - knee0[1]) * stretch
    let dx = t[0] - hip[0]
    let dy = t[1] - hip[1]
    let d = Math.hypot(dx, dy) || 1e-6
    const max = (l1 + l2) * 0.999
    if (d > max) {
      dx *= max / d
      dy *= max / d
      d = max
    }
    const min = Math.abs(l1 - l2) * 1.02 + 1e-3
    if (d < min) d = min
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a))
    const ux = dx / (Math.hypot(dx, dy) || 1)
    const uy = dy / (Math.hypot(dx, dy) || 1)
    const kx = hip[0] + ux * a - uy * h * bend
    const ky = hip[1] + uy * a + ux * h * bend
    const rest1 = Math.atan2(knee0[1] - U.at[1], knee0[0] - U.at[0])
    const rest2 = Math.atan2(foot0[1] - knee0[1], foot0[0] - knee0[0])
    const a1 = Math.atan2(ky - hip[1], kx - hip[0])
    const fx = hip[0] + dx
    const fy = hip[1] + dy
    const a2 = Math.atan2(fy - ky, fx - kx)
    U.rot = a1 - rest1
    Lo.rot = a2 - rest2 - U.rot
    return this
  }
}
