import { spline, simplify } from './geom.js'
import { noise1, rand2, hash, clamp } from './rng.js'

const NX = 0x51ed27
const NY = 0x3a7c15

let bx = new Float32Array(4096)
let by = new Float32Array(4096)
let bs = new Float32Array(4096)

function room(n) {
  if (bx.length >= n) return
  const m = Math.max(n, bx.length * 2)
  bx = new Float32Array(m)
  by = new Float32Array(m)
  bs = new Float32Array(m)
}

function hesitations(seed, L) {
  if (L < 150) return null
  const out = []
  let pos = 40 + 260 * rand2(seed, 501)
  let k = 0
  while (pos < L - 25 && out.length < 24) {
    out.push({ pos, amp: (0.55 + 0.75 * rand2(seed, 510 + k)) * (rand2(seed, 530 + k) < 0.5 ? -1 : 1), hw: 4 + 5 * rand2(seed, 550 + k) })
    pos += 280 + 520 * rand2(seed, 520 + k)
    k++
  }
  return out.length ? out : null
}

export function draw(aim, o = {}) {
  const seed = o.seed >>> 0
  const step = o.step ?? 2
  const handAmp = o.hand ?? 1
  let closed = !!o.closed && aim.length >= 3
  const pts = []
  for (const p of aim) {
    const q = pts[pts.length - 1]
    if (q && Math.abs(q[0] - p[0]) < 0.02 && Math.abs(q[1] - p[1]) < 0.02) continue
    pts.push(p)
  }
  if (closed && pts.length > 3) {
    const a = pts[0]
    const b = pts[pts.length - 1]
    if (Math.abs(a[0] - b[0]) < 0.5 && Math.abs(a[1] - b[1]) < 0.5) pts.pop()
  }
  if (pts.length < 3) closed = false
  if (pts.length < 2) {
    const p = pts[0] ?? [0, 0]
    bx[0] = p[0]
    by[0] = p[1]
    bs[0] = 0
    bx[1] = p[0] + 0.3
    by[1] = p[1] + 0.15
    bs[1] = 0.34
    return { x: bx, y: by, s: bs, n: 2, L: 0.34, dot: true }
  }
  const base = spline(pts, closed, step)
  const m = base.length
  const S0 = new Float32Array(m)
  for (let i = 1; i < m; i++) S0[i] = S0[i - 1] + Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1])
  const loop = S0[m - 1]
  if (!(loop > 0)) return null
  let full = loop
  let over = 0
  let overSide = 1
  let overG = 0
  if (closed && loop > 14) {
    const r = rand2(seed, 11)
    const rr = rand2(seed, 12)
    if (r < 0.55) {
      over = clamp(loop * (0.025 + 0.05 * rr), 3, 26)
      full = loop + over
      overSide = rand2(seed, 13) < 0.5 ? -1 : 1
      overG = 0.9 + 1.1 * rand2(seed, 14)
    } else full = loop - clamp(loop * (0.012 + 0.03 * rr), 1.5, 10)
  }
  const lenFac = clamp(loop / 50, 0.25, 1)
  const K = handAmp * lenFac
  const amp = (0.8 + 1.4 * rand2(seed, 1)) * K * 1.25
  const lam = 40 + 120 * rand2(seed, 2)
  const ph = 100 * rand2(seed, 3)
  const sx = hash(seed, NX)
  const sy = hash(seed, NY)
  const hes = K > 0 ? hesitations(seed, loop) : null
  const count = Math.max(2, Math.ceil(full / step) + 1)
  room(count + 2)
  let cur = 0
  let n = 0
  for (let i = 0; i < count; i++) {
    const s = Math.min(full, i * step)
    let sb = s
    if (closed && sb > loop) sb -= loop
    if (sb > loop) sb = loop
    while (cur > 0 && S0[cur] > sb) cur--
    while (cur < m - 2 && S0[cur + 1] < sb) cur++
    const d = S0[cur + 1] - S0[cur]
    const t = d > 1e-9 ? (sb - S0[cur]) / d : 0
    const a = base[cur]
    const b = base[cur + 1]
    let x = a[0] + (b[0] - a[0]) * t
    let y = a[1] + (b[1] - a[1]) * t
    const tx = d > 1e-9 ? (b[0] - a[0]) / d : 1
    const ty = d > 1e-9 ? (b[1] - a[1]) / d : 0
    if (K > 0) {
      const q = s / lam + ph
      x += amp * (0.8 * noise1(q, sx) + 0.35 * noise1(q * 2.3 + 17, sx + 1))
      y += amp * (0.8 * noise1(q + 31.7, sy) + 0.35 * noise1(q * 2.3 + 5, sy + 1))
    }
    if (hes) {
      for (const e of hes) {
        const u = (s - (e.pos - e.hw)) / (2 * e.hw)
        if (u > 0 && u < 1) {
          const g = Math.sin(Math.PI * u) * e.amp * K
          x += ty * g
          y -= tx * g
        }
      }
    }
    if (over > 0 && s > loop) {
      const u = (s - loop) / over
      const g = overSide * overG * u * u * (3 - 2 * u)
      x += ty * g
      y -= tx * g
    }
    bx[n] = x
    by[n] = y
    n++
    if (s >= full) break
  }
  bs[0] = 0
  for (let i = 1; i < n; i++) bs[i] = bs[i - 1] + Math.hypot(bx[i] - bx[i - 1], by[i] - by[i - 1])
  if (n > 3 && o.tol !== 0) n = simplify(bx, by, bs, n, o.tol ?? 0.12)
  return { x: bx, y: by, s: bs, n, L: bs[n - 1], dot: false }
}
