export const TAU = Math.PI * 2

export function hash(a, b = 0, c = 0) {
  let h = (a | 0) ^ 0x9e3779b9
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h ^= (b | 0) + 0x7f4a7c15 + (h << 6) + (h >>> 2)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  h ^= (c | 0) + 0x165667b1 + (h << 6) + (h >>> 2)
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f)
  return (h ^ (h >>> 16)) >>> 0
}

export function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export const seedOf = (v) => (typeof v === 'string' ? hashStr(v) : v >>> 0)

export const rand2 = (seed, k) => hash(seed, k) / 4294967296

export function rng(...keys) {
  let a = 0x2f6e2b1
  for (const k of keys) a = hash(a, seedOf(k))
  const R = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  R.range = (lo, hi) => lo + (hi - lo) * R()
  R.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * R())
  R.pick = (arr) => arr[Math.floor(R() * arr.length)]
  R.sign = () => (R() < 0.5 ? -1 : 1)
  R.chance = (p) => R() < p
  R.gauss = () => {
    let u = 0
    for (let i = 0; i < 4; i++) u += R()
    return (u - 2) * 1.7320508
  }
  R.around = (v, spread) => v + (R() * 2 - 1) * spread
  return R
}

const lattice = (i, seed) => hash(i, seed) / 2147483648 - 1

export function noise1(x, seed = 0) {
  const i = Math.floor(x)
  const f = x - i
  const u = f * f * (3 - 2 * f)
  const a = lattice(i, seed)
  const b = lattice(i + 1, seed)
  return a + (b - a) * u
}

export function noise2(x, y, seed = 0) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy, seed) / 2147483648 - 1
  const b = hash(ix + 1, iy, seed) / 2147483648 - 1
  const c = hash(ix, iy + 1, seed) / 2147483648 - 1
  const d = hash(ix + 1, iy + 1, seed) / 2147483648 - 1
  return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy
}

export const clamp = (x, lo = 0, hi = 1) => (x < lo ? lo : x > hi ? hi : x)
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  sine: (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t)),
  outBack: (t, k = 1.7) => 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2),
  bump: (t) => Math.sin(Math.PI * clamp(t))
}
