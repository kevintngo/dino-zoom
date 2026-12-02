import { C } from './palette.js'
import { rng, TAU, clamp, lerp, smooth } from '../engine/rng.js'
import { arc } from '../engine/geom.js'
import { curl } from './duel-dust.js'

function puff(k, x, y, r, a, seed, o = {}) {
  if (a <= 0.03 || r < 2) return
  const R = rng('fxp', seed)
  const base = o.color ?? (R() < 0.5 ? C.ivory : C.sand)
  const lobes = [[0, 0, 1], [-0.55, 0.22, 0.72], [0.6, 0.2, 0.66]]
  for (let i = 0; i < 3; i++) {
    const [dx, dy, kk] = lobes[i]
    const rr = r * kk
    const ang = R() * TAU
    const cx = x + dx * r
    const cy = y + dy * r
    k.wax([[cx - Math.cos(ang) * rr * 0.35, cy - Math.sin(ang) * rr * 0.3], [cx + Math.cos(ang) * rr * 0.35, cy + Math.sin(ang) * rr * 0.3]], { color: i === 0 ? base : R() < 0.5 ? C.ivory : C.sand, w: rr * 1.5, p: clamp(a * (o.p ?? 0.95)), hand: 0.3, seed: seed + i * 31, boil: 0.35 })
  }
  if (r > 7) k.wax(arc(x + r * 0.05, y + r * 0.2, r * 0.95, 0.25, Math.PI - 0.25, 6, r * 0.5), { color: o.under ?? C.peach, w: Math.max(3, r * 0.3), p: clamp(a * 0.75), hand: 0.6, seed: seed + 7000, boil: 0.4 })
  if (o.pen && r > 12) k.pen(arc(x, y, r * 1.05, Math.PI * 1.08, Math.PI * 1.62, 6, r * 0.9), { ink: 'blue', w: 2.2, p: 0.5 * a, hand: 0.4, seed: seed + 9000, boil: 0.4 })
}

function ticks(k, x, y, u, seed) {
  if (u < 0 || u > 1) return
  const R = rng('fxt', seed)
  const hop = Math.sin(Math.PI * u)
  for (let i = 0; i < 3; i++) {
    const side = i - 1
    const bx = x + side * (10 + 6 * R())
    const h = hop * (8 + 6 * R())
    k.wax([[bx - 3, y - h], [bx + 3 + side * 2, y - h - 2]], { color: R() < 0.5 ? C.umber : C.clay, w: 3.4, p: 0.9 * (1 - u * 0.6), hand: 0.3, seed: seed + i, boil: 0.3 })
  }
  for (const side of [-1, 1]) puff(k, x + side * (10 + 18 * u), y - 4 - 6 * u, 6 + 12 * u, (1 - u) * 0.8, seed + 50 + side, { color: C.sand })
}

function clods(k, x, y, u, dir, seed, n = 4) {
  if (u < 0 || u > 1) return
  const R = rng('fxc', seed)
  for (let i = 0; i < n; i++) {
    const vx = dir * (40 + 70 * R())
    const vy = -(50 + 60 * R())
    const tt = u * 0.9
    const px = x + vx * tt
    const py = y + vy * tt + 160 * tt * tt
    if (py > y + 4) continue
    k.wax([[px - 2, py], [px + 2, py + 1]], { color: R() < 0.5 ? C.umber : C.bark, w: 3 + 2 * R(), p: 1, hand: 0, seed: seed + i, boil: 0.2 })
  }
}

export function duelFx(k, t, ctx) {
  const { now, past, rex, tri, z, G, AT, bellow } = ctx
  const live = 1 - z
  if (live <= 0.02) return
  const tc = now.t
  const rx = now.rex
  const cx = now.tri

  for (let j = 1; j <= 6; j++) {
    const a = past(j / 12)
    const b = past((j - 1) / 12)
    const age = (j - 0.5) / 12
    for (const who of ['rex', 'tri']) {
      for (const tag in a[who].feet) {
        const la = a[who].feet[tag][2] ?? 0
        const lb = b[who].feet[tag][2] ?? 0
        if (la > 2 && lb <= 0.5) {
          const f = b[who].feet[tag]
          ticks(k, f[0], f[1], age / 0.5, Math.floor((tc - age) * 12) * 31 + tag.length * 7 + (who === 'rex' ? 0 : 500) + tag.charCodeAt(0))
        }
      }
    }
  }

  if (tc >= 4.3 && tc < 5.6) {
    const fN = cx.feet.HN
    const fF = cx.feet.HF
    for (let i = 0; i < 6; i++) {
      const born = 4.3 + i * 0.18
      const u = (tc - born) / 0.9
      if (u < 0 || u > 1) continue
      const base = i % 2 ? fN : fF
      puff(k, base[0] + 20 + u * 40, base[1] - 6 - u * 26, 8 + u * 20, (1 - u) * 0.85 * live, 300 + i)
    }
  }

  const contact = [lerp(rex.state.mouth[0], tri.state.horn[0], 0.5), lerp(rex.state.mouth[1], tri.state.horn[1], 0.5)]
  if (tc >= 5.4 && tc < 6.8) {
    const u = (tc - 5.4) / 1.4
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1
      const k2 = Math.floor(i / 2)
      const d = 40 + k2 * 34 + 120 * Math.pow(u, 0.6)
      const x = contact[0] + side * d
      const y = G - 10 - k2 * 6 - 30 * u * (k2 % 2)
      puff(k, x, y, 12 + 24 * u + k2 * 3, (1 - smooth(0.4, 1, u)) * live, 400 + i, { pen: k2 === 1 })
    }
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI * (0.3 + 0.13 * i)
      const d = 110 + 70 * Math.pow(u, 0.7)
      puff(k, contact[0] + Math.cos(a) * d * 0.9, contact[1] - 30 + Math.sin(a) * d, 14 + 16 * u, (1 - smooth(0.35, 1, u)) * 0.9 * live, 430 + i, { pen: i === 1 })
    }
    const ul = clamp((tc - 5.4) / 0.55)
    if (ul < 1) {
      const on = Math.min(1, ul * 4) * (1 - smooth(0.5, 1, ul))
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI * (0.1 + 0.8 * (i / 6))
        const r0 = 26 + 18 * ul
        const r1 = r0 + 22 + (i % 2) * 10
        k.pen([[contact[0] + Math.cos(a) * r0, contact[1] + Math.sin(a) * r0], [contact[0] + Math.cos(a) * r1, contact[1] + Math.sin(a) * r1]], { ink: 'blue', w: 2.6, p: 0.75 * on * live, hand: 0.2, seed: 450 + i, boil: 0.3 })
      }
    }
    clods(k, contact[0] - 20, G - 4, clamp((tc - 5.4) / 0.8), -1, 470, 5)
    clods(k, contact[0] + 20, G - 4, clamp((tc - 5.45) / 0.8), 1, 480, 5)
  }

  if (tc >= 5.7 && tc < 9.2) {
    const fade = smooth(5.7, 6.0, tc) * (1 - smooth(8.6, 9.2, tc)) * live
    const feet = [rx.feet.N, rx.feet.F, cx.feet.HN, cx.feet.HF, cx.feet.FN]
    const dirs = [-1, -1, 1, 1, 1]
    for (let f = 0; f < feet.length; f++) {
      const ft = feet[f]
      for (let i = 0; i < 3; i++) {
        const period = 0.95
        const ph = ((tc - 5.7) / period + i / 3 + f * 0.21) % 1
        const u = ph
        const x = ft[0] + dirs[f] * (10 + u * 46)
        const y = ft[1] - 4 - u * 44
        puff(k, x, y, 7 + u * 22, (1 - u) * 0.85 * fade, 500 + f * 10 + i + Math.floor((tc - 5.7) / period - i / 3 - f * 0.21 + 10) * 100)
      }
      k.wax([[ft[0] + dirs[f] * 6, ft[1] + 1], [ft[0] + dirs[f] * 34, ft[1] + 3]], { color: C.umber, w: 5, p: 0.7 * fade, hand: 0.4, seed: 600 + f, boil: 0.2 })
      clods(k, ft[0], ft[1] - 2, ((tc - 5.7) % 0.7) / 0.7, dirs[f], 620 + f * 13 + Math.floor((tc - 5.7) / 0.7) * 3, 2)
    }
    for (let i = 0; i < 5; i++) {
      const period = 1.7
      const ph = ((tc - 5.7) / period + i / 5) % 1
      const a = Math.PI * (1.2 + 0.6 * (i / 4))
      const x = contact[0] + Math.cos(a) * (100 + ph * 50)
      const y = contact[1] - 40 + Math.sin(a) * (60 + ph * 60)
      puff(k, x, y, 14 + ph * 18, Math.sin(Math.PI * ph) * 0.75 * fade, 700 + i + Math.floor((tc - 5.7) / period - i / 5 + 10) * 50, { pen: i === 2 })
    }
  }

  const arcsFrom = (m, dir, amt, u, seed) => {
    if (amt <= 0.02) return
    for (let i = 0; i < 4; i++) {
      const v = (u * 2.4 + i * 0.25) % 1
      const rad = 16 + v * 70
      const half = 0.6 - v * 0.16
      k.pen(arc(m[0], m[1], rad, dir - half, dir + half, 8), { ink: 'blue', w: 2.6, p: (0.75 * (1 - v) + 0.05) * amt * live, hand: 0.6, seed: seed + i, boil: 0.5 })
    }
  }
  const rexAim = Math.atan2(rex.state.snout[1] - rex.state.eye[1], rex.state.snout[0] - rex.state.eye[0])
  const rm = [lerp(rex.state.mouth[0], rex.state.snout[0], 0.4), lerp(rex.state.mouth[1], rex.state.snout[1], 0.4)]
  if (rx.roar > 0) arcsFrom(rm, rexAim - 0.25, rx.roar, rx.roarU ?? 0, 800)
  if (bellow.rex > 0) arcsFrom(rm, rexAim - 0.25, bellow.rex, bellow.rexU, 820)
  const triAim = Math.atan2(tri.state.beak[1] - tri.state.eye[1], tri.state.beak[0] - tri.state.eye[0])
  if (bellow.tri > 0) arcsFrom(tri.state.mouth, triAim, bellow.tri, bellow.triU, 840)

  if (cx.paw >= 0 && cx.paw !== undefined) {
    const f = cx.feet.FN
    for (let i = 0; i < 4; i++) {
      const v = clamp(cx.paw * 1.2 - i * 0.12)
      if (v <= 0) continue
      k.wax(arc(f[0] + 12 + v * 26 + i * 6, f[1] - 3 - v * 12 - i * 3, 4 + v * 6, Math.PI * 1.05, Math.PI * 1.9, 5), { color: i % 2 ? C.ivory : C.sand, w: 5, p: 0.9 * (1 - v) * live, hand: 0.5, seed: 860 + i, boil: 0.5 })
    }
    clods(k, f[0] + 8, f[1] - 2, cx.paw, 1, 880 + Math.floor(tc * 1.5), 3)
    puff(k, f[0] + 20 + cx.paw * 30, f[1] - 8 - cx.paw * 16, 8 + cx.paw * 14, (1 - cx.paw) * 0.8 * live, 890 + Math.floor(tc * 1.5))
  }

  if (cx.snort !== undefined && cx.snort >= 0 && cx.snort <= 1) {
    const n = tri.state.nose
    for (let i = 0; i < 2; i++) {
      const u = (cx.snort * 2 + i * 0.5) % 1
      puff(k, n[0] - 14 - u * 30, n[1] + 14 + u * 8, 4 + u * 10, (1 - u) * 0.8 * live, 900 + i + Math.floor(cx.snort * 2 + i * 0.5) * 10, { color: C.ivory })
    }
  }
}
