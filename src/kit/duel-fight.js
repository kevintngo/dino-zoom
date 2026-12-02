import { clamp, lerp, smooth, ease } from '../engine/rng.js'

export const LOOP = 16

const seg = (t, a, b) => clamp((t - a) / (b - a))
const mixP = (A, B, u) => {
  const o = {}
  for (const k in A) o[k] = typeof A[k] === 'number' ? lerp(A[k], B[k] ?? A[k], u) : A[k]
  return o
}

export function stepper(u, a, b, c, off, sw, lift) {
  if (c <= 0) return u >= 1 ? [b[0], b[1], 0] : [a[0], a[1], 0]
  if (u <= 0) return [a[0], a[1], 0]
  const v = u * (c + 1) - off
  if (v <= 0) return [a[0], a[1], 0]
  const i = Math.floor(v)
  if (i >= c) return [b[0], b[1], 0]
  const w = v - i
  const P = (j) => [lerp(a[0], b[0], j / c), lerp(a[1], b[1], j / c)]
  if (w < sw) {
    const e = smooth(0, 1, w / sw)
    const p0 = P(i)
    const p1 = P(i + 1)
    return [lerp(p0[0], p1[0], e), lerp(p0[1], p1[1], e), Math.sin(Math.PI * (w / sw)) * lift]
  }
  const p = P(i + 1)
  return [p[0], p[1], 0]
}

const REX = {
  stalk: { lean: 0.05, drop: 4, neck: 0.16, head: 0, jaw: 0.08, tail: 0.04, wag: 0.4, arms: 0.1, brow: 0.6, breath: 0.4 },
  brace: { lean: 0.1, drop: 14, neck: 0.34, head: 0.06, jaw: 0.24, tail: 0.12, wag: 0.25, arms: 0.45, brow: 1, breath: 0.6 },
  lunge: { lean: 0.12, drop: 6, neck: 0.28, head: 0.06, jaw: 0.34, tail: 0.18, wag: 0.1, arms: 0.7, brow: 1, breath: 0.7 },
  lock: { lean: 0.12, drop: 6, neck: 0.28, head: 0.06, jaw: 0.2, tail: 0.2, wag: 0.3, arms: 0.8, brow: 1, breath: 1 },
  reel: { lean: -0.1, drop: 2, neck: -0.2, head: -0.12, jaw: 0.4, tail: -0.06, wag: 0.7, arms: 0.3, brow: 0.5, breath: 1 },
  roar: { lean: -0.13, drop: 0, neck: -0.5, head: -0.28, jaw: 1, tail: 0.24, wag: 0.4, arms: 1, brow: 1, breath: 0.8 },
  pant: { lean: 0.03, drop: 6, neck: 0.1, head: 0, jaw: 0.26, tail: 0.04, wag: 0.3, arms: 0.15, brow: 0.5, breath: 1 }
}

const TRI = {
  stalk: { lean: 0, drop: 2, chest: 0, neck: 0.12, head: 0.06, jaw: 0, tail: 0, wag: 0.5, brow: 0.5, breath: 0.4 },
  lower: { lean: 0.05, drop: 8, chest: 0.04, neck: 0.28, head: 0.12, jaw: 0, tail: 0.18, wag: 0.9, brow: 1, breath: 0.6 },
  charge: { lean: 0.08, drop: 8, chest: 0.05, neck: 0.3, head: 0.12, jaw: 0.1, tail: 0.1, wag: 0.3, brow: 1, breath: 0.8 },
  lock: { lean: 0.06, drop: 12, chest: 0.06, neck: 0.2, head: 0.08, jaw: 0.06, tail: 0.2, wag: 0.4, brow: 1, breath: 1 },
  rear: { lean: -0.16, drop: 0, chest: -0.06, neck: -0.22, head: -0.12, jaw: 0.45, tail: -0.12, wag: 0.7, brow: 0.6, breath: 1 },
  pant: { lean: 0, drop: 4, chest: 0, neck: 0.1, head: 0.04, jaw: 0.3, tail: 0, wag: 0.4, brow: 0.4, breath: 1 }
}

export function fight(G) {
  const RX = {
    A: [-360, G + 26],
    M: [-400, G],
    B: [-350, G - 26],
    lock: [-180, G],
    hit: [-196, G],
    apart: [-300, G],
    off: [-362, G]
  }
  const TX = {
    A: [350, G - 26],
    M: [382, G],
    B: [330, G + 26],
    lock: [202, G],
    hit: [196, G],
    apart: [300, G],
    off: [358, G]
  }
  const depthK = (y) => 1 + (y - G) * 0.0028
  const arcPath = (A, M, B, u) => {
    const a = lerp(A[0], B[0], u)
    const b = lerp(A[1], B[1], u)
    const bulge = Math.sin(Math.PI * u)
    const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]
    return [a + (M[0] - mid[0]) * bulge, b + (M[1] - mid[1]) * bulge]
  }
  const shove = (t) => {
    const u = seg(t, 5.75, 8.6)
    return 26 * Math.sin(Math.PI * 2 * 1.5 * u) * Math.sin(Math.PI * Math.min(1, u * 1.2 + 0.1))
  }

  function at(t0, rexRest, triRest) {
    const t = ((t0 % LOOP) + LOOP) % LOOP
    const tc = t < 3.2 ? t + LOOP : t
    const r = { pose: null, x: 0, y: G, feet: {}, phase: '' }
    const c = { pose: null, x: 0, y: G, feet: {}, phase: '' }
    const rf = (x, y, dx = {}) => ({ N: rexRest('N', x, y, dx.N ?? 0), F: rexRest('F', x, y, dx.F ?? 0) })
    const cf = (x, y, dx = {}) => ({ FN: triRest('FN', x, y, dx.FN ?? 0), FF: triRest('FF', x, y, dx.FF ?? 0), HN: triRest('HN', x, y, dx.HN ?? 0), HF: triRest('HF', x, y, dx.HF ?? 0) })
    const walk = (u, A, B, fa, fb, c2, offs, sw, lift) => {
      const o = {}
      for (const k in fa) o[k] = stepper(u, fa[k], fb[k], c2, offs[k], sw, lift)
      return o
    }

    if (tc >= 14.6) {
      const u = ease.sine(seg(tc, 14.6, 19.2))
      const p = arcPath(RX.A, RX.M, RX.B, u)
      r.x = p[0]
      r.y = p[1]
      r.pose = mixP(REX.pant, REX.stalk, smooth(0, 0.4, u))
      r.feet = walk(u, RX.A, RX.B, rf(...RX.A), rf(...RX.B), 4, { N: 0, F: 0.5 }, 0.5, 16)
      const q = arcPath(TX.A, TX.M, TX.B, u)
      c.x = q[0]
      c.y = q[1]
      c.pose = mixP(TRI.pant, TRI.stalk, smooth(0, 0.4, u))
      c.feet = walk(u, TX.A, TX.B, cf(...TX.A), cf(...TX.B), 4, { HN: 0, FN: 0.25, HF: 0.5, FF: 0.75 }, 0.32, 14)
      r.phase = c.phase = 'circle'
    } else if (tc < 4.6) {
      const u = seg(tc, 3.2, 4.6)
      r.x = RX.B[0]
      r.y = RX.B[1]
      r.pose = mixP(REX.stalk, REX.brace, smooth(0, 0.6, u))
      r.feet = walk(smooth(0.1, 0.7, u), RX.B, RX.B, rf(...RX.B), rf(...RX.B, { N: 20, F: -18 }), 1, { N: 0, F: 0.6 }, 0.6, 12)
      r.phase = 'brace'
    } else if (tc < 5.4) {
      const u = seg(tc, 4.6, 5.4)
      const e = ease.inOut(u)
      r.x = lerp(RX.B[0], RX.lock[0], e)
      r.y = lerp(RX.B[1], RX.lock[1], e)
      r.pose = mixP(REX.brace, REX.lunge, smooth(0, 0.5, u))
      r.feet = walk(e, RX.B, RX.lock, rf(...RX.B, { N: 20, F: -18 }), rf(...RX.lock, { N: 24, F: -34 }), 2, { N: 0.5, F: 0 }, 0.6, 22)
      r.phase = 'advance'
    } else if (tc < 5.75) {
      const u = seg(tc, 5.4, 5.75)
      const e = ease.out(u)
      r.x = lerp(RX.lock[0], RX.hit[0], e)
      r.y = G
      const jolt = Math.sin(Math.PI * u)
      r.pose = mixP(REX.lunge, REX.lock, e)
      r.pose.neck -= 0.12 * jolt
      r.pose.head -= 0.1 * jolt
      r.pose.jaw += 0.3 * jolt
      r.feet = rf(r.x, r.y, { N: 24, F: -34 })
      r.phase = 'impact'
    } else if (tc < 8.6) {
      const d = shove(tc)
      r.x = RX.hit[0] + d
      r.y = G
      const u = seg(tc, 5.75, 8.6)
      r.pose = { ...REX.lock }
      const push = Math.cos(Math.PI * 2 * 1.5 * u)
      r.pose.lean += 0.04 * push
      r.pose.head += 0.05 * Math.sin(tc * 7.3)
      r.pose.tail += 0.06 * push
      r.pose.jaw += 0.08 * Math.max(0, Math.sin(tc * 5.1))
      r.feet = rf(r.x, r.y, { N: 24 - 4 * push, F: -34 - 6 * push })
      r.phase = 'shove'
    } else if (tc < 9.4) {
      const u = seg(tc, 8.6, 9.4)
      const e = ease.out(u)
      r.x = lerp(RX.hit[0] + shove(8.6), RX.apart[0], e)
      r.y = G
      r.pose = mixP(REX.lock, REX.reel, smooth(0, 0.5, u))
      r.feet = walk(e, RX.hit, RX.apart, rf(RX.hit[0] + shove(8.6), G, { N: 24, F: -34 }), rf(...RX.apart, { N: 12, F: -14 }), 2, { N: 0, F: 0.5 }, 0.55, 14)
      r.phase = 'break'
    } else if (tc < 12.6) {
      const u = seg(tc, 9.4, 12.6)
      r.x = RX.apart[0]
      r.y = G
      const lift = u < 0.12 ? -0.3 * ease.sine(u / 0.12) : u < 0.3 ? lerp(-0.3, 1, ease.out((u - 0.12) / 0.18)) : u < 0.78 ? 1 : 1 - ease.sine((u - 0.78) / 0.22)
      const roar = smooth(0.18, 0.32, u) * (1 - smooth(0.7, 0.86, u))
      const base = mixP(REX.reel, REX.pant, smooth(0, 0.2, u))
      r.pose = mixP(base, REX.roar, clamp(lift))
      if (lift < 0) {
        r.pose.neck += -lift * 0.4
        r.pose.drop += -lift * 20
      }
      r.pose.jaw = Math.max(r.pose.jaw * 0.5, roar) + 0.04 * Math.sin(tc * 31) * roar
      r.roar = roar
      r.roarU = u
      r.feet = rf(r.x, r.y, { N: 12, F: -14 })
      r.phase = 'roar'
    } else {
      const u = seg(tc, 12.6, 14.6)
      const e = ease.inOut(u)
      r.x = lerp(RX.apart[0], RX.A[0], e)
      r.y = lerp(RX.apart[1], RX.A[1], e)
      r.pose = mixP(REX.pant, REX.pant, u)
      r.feet = walk(e, RX.apart, RX.A, rf(...RX.apart, { N: 12, F: -14 }), rf(...RX.A), 2, { N: 0.3, F: 0 }, 0.5, 12)
      r.phase = 'back'
    }

    if (tc >= 14.6) {
    } else if (tc < 4.2) {
      const u = seg(tc, 3.2, 4.2)
      c.x = TX.B[0] + 8 * Math.sin(Math.PI * u)
      c.y = TX.B[1]
      c.pose = mixP(TRI.stalk, TRI.lower, smooth(0, 0.5, u))
      c.pose.lean -= 0.05 * Math.sin(Math.PI * u)
      const scrape = u > 0.35 && u < 0.85 ? (u - 0.35) / 0.5 : -1
      c.feet = cf(c.x, c.y)
      if (scrape >= 0) {
        const f = c.feet.FN
        const sw = scrape < 0.4 ? scrape / 0.4 : 1 - (scrape - 0.4) / 0.6
        c.feet.FN = [f[0] - 24 * (scrape < 0.4 ? -sw * 0.6 : sw), f[1], scrape < 0.4 ? Math.sin(Math.PI * sw) * 12 : 0]
        c.paw = scrape >= 0.4 ? (scrape - 0.4) / 0.6 : -1
      }
      c.phase = 'lower'
    } else if (tc < 5.4) {
      const u = seg(tc, 4.2, 5.4)
      const e = ease.in(u) * 0.55 + u * 0.45
      c.x = lerp(TX.B[0], TX.lock[0], e)
      c.y = lerp(TX.B[1], TX.lock[1], e)
      c.pose = mixP(TRI.lower, TRI.charge, smooth(0, 0.3, u))
      c.pose.drop += 5 * Math.abs(Math.sin(u * Math.PI * 5))
      c.pose.lean += 0.03 * Math.sin(u * Math.PI * 5)
      c.feet = walk(e, TX.B, TX.lock, cf(...TX.B), cf(...TX.lock, { FN: 10, FF: 4, HN: -12, HF: -18 }), 3, { FN: 0.1, FF: 0.25, HN: 0.55, HF: 0.7 }, 0.62, 22)
      c.phase = 'charge'
    } else if (tc < 5.75) {
      const u = seg(tc, 5.4, 5.75)
      const e = ease.out(u)
      c.x = lerp(TX.lock[0], TX.hit[0], e)
      c.y = G
      const jolt = Math.sin(Math.PI * u)
      c.pose = mixP(TRI.charge, TRI.lock, e)
      c.pose.neck -= 0.1 * jolt
      c.pose.lean -= 0.04 * jolt
      c.feet = cf(c.x, c.y, { FN: 10, FF: 4, HN: -12, HF: -18 })
      c.phase = 'impact'
    } else if (tc < 8.6) {
      const d = shove(tc)
      c.x = TX.hit[0] + d
      c.y = G
      const u = seg(tc, 5.75, 8.6)
      const push = -Math.cos(Math.PI * 2 * 1.5 * u)
      c.pose = { ...TRI.lock }
      c.pose.lean += 0.03 * push
      c.pose.head += 0.05 * Math.sin(tc * 6.1 + 1)
      c.pose.tail += 0.08 * push
      c.feet = cf(c.x, c.y, { FN: 10 + 3 * push, FF: 4 + 3 * push, HN: -12 - 8 * push, HF: -18 - 8 * push })
      c.phase = 'shove'
    } else if (tc < 9.4) {
      const u = seg(tc, 8.6, 9.4)
      const e = ease.out(u)
      c.x = lerp(TX.hit[0] + shove(8.6), TX.apart[0], e)
      c.y = G
      const rear = Math.sin(Math.PI * smooth(0, 0.9, u))
      c.pose = mixP(TRI.lock, TRI.pant, smooth(0.3, 1, u))
      c.pose = mixP(c.pose, TRI.rear, rear)
      c.feet = walk(e, TX.hit, TX.apart, cf(TX.hit[0] + shove(8.6), G, { FN: 10, FF: 4, HN: -12, HF: -18 }), cf(...TX.apart), 2, { FN: 0, FF: 0.15, HN: 0.45, HF: 0.6 }, 0.5, 10)
      for (const k of ['FN', 'FF']) c.feet[k][2] += rear * 22
      c.phase = 'break'
    } else if (tc < 12.6) {
      c.x = TX.apart[0]
      c.y = G
      c.feet = cf(c.x, c.y)
      if (tc < 10.6) {
        const u = seg(tc, 9.4, 10.6)
        c.pose = mixP(TRI.pant, TRI.lower, 0.3)
        const toss = Math.sin(u * Math.PI * 4) * Math.sin(Math.PI * u)
        c.pose.neck += -0.62 * toss
        c.pose.head += -0.3 * toss
        c.pose.jaw = 0.25 + 0.3 * Math.max(0, toss)
        c.pose.wag = 1
        c.snort = u
        c.phase = 'toss'
      } else {
        const u = seg(tc, 10.6, 12.6)
        c.pose = mixP(TRI.pant, { ...TRI.lower, neck: 0.04, head: -0.04, lean: -0.03 }, smooth(0, 0.15, u) * (1 - smooth(0.85, 1, u)))
        const k = clamp((u - 0.1) / 0.75)
        const cyc = (k * 3) % 1
        const on = k > 0 && k < 1
        const sw = on ? (cyc < 0.35 ? lerp(-0.6, 1, cyc / 0.35) : lerp(1, -0.6, (cyc - 0.35) / 0.65)) : 0
        const lift = on && cyc < 0.35 ? Math.sin((cyc / 0.35) * Math.PI) : 0
        const f = c.feet.FN
        c.feet.FN = [f[0] - 22 * sw, f[1], lift * 18]
        c.paw = on && cyc >= 0.35 ? (cyc - 0.35) / 0.65 : -1
        c.phase = 'paw'
      }
    } else {
      const u = seg(tc, 12.6, 14.6)
      const e = ease.inOut(u)
      c.x = lerp(TX.apart[0], TX.A[0], e)
      c.y = lerp(TX.apart[1], TX.A[1], e)
      c.pose = { ...TRI.pant }
      c.feet = walk(e, TX.apart, TX.A, cf(...TX.apart), cf(...TX.A), 2, { HN: 0, FN: 0.2, HF: 0.45, FF: 0.65 }, 0.4, 10)
      c.phase = 'back'
    }
    r.k = depthK(r.y)
    c.k = depthK(c.y)
    return { rex: r, tri: c, t, shove: tc >= 5.75 && tc < 8.6 ? shove(tc) : 0 }
  }

  const stand = (rexRest, triRest) => ({
    rex: { x: RX.off[0], y: RX.off[1], k: 1, pose: { ...REX.pant, jaw: 0.12, brow: 0.8 }, feet: { N: rexRest('N', ...RX.off, 10), F: rexRest('F', ...RX.off, -12) } },
    tri: { x: TX.off[0], y: TX.off[1], k: 1, pose: { ...TRI.pant, jaw: 0.05, brow: 0.8, neck: 0.2, head: 0.1 }, feet: { FN: triRest('FN', ...TX.off, 0), FF: triRest('FF', ...TX.off, 0), HN: triRest('HN', ...TX.off, 0), HF: triRest('HF', ...TX.off, 0) } }
  })

  return { at, stand, RX, TX, depthK, mixP }
}

export function blendState(A, B, u, mixP) {
  if (u <= 0) return A
  const o = { ...A, x: lerp(A.x, B.x, u), y: lerp(A.y, B.y, u), k: lerp(A.k, B.k, u), pose: mixP(A.pose, B.pose, u), feet: {} }
  const keys = Object.keys(A.feet)
  keys.forEach((k, i) => {
    const a = A.feet[k]
    const b = B.feet[k]
    const w0 = (i / keys.length) * 0.55
    const e = smooth(w0, w0 + 0.45, u)
    const far = Math.min(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 12)
    o.feet[k] = [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2] ?? 0, 0, e) + Math.sin(Math.PI * e) * 16 * far]
  })
  if (u > 0.5) {
    o.roar = 0
    o.paw = -1
    o.snort = undefined
  }
  return o
}
