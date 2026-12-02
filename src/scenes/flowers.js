import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, spline, blob } from '../engine/geom.js'
import { lay, bands, ridge, heightAt, cloud, streak, grassLine, contour } from '../kit/paint.js'
import { horsetail, conifer, araucaria, bush, treeFern, cycad } from '../kit/plants.js'
import { coat, tint } from '../kit/beast.js'
import { dragonfly } from '../kit/bugs.js'
import { BLUSH, SPRING, leaf, bud, cupBloom, clump, drift, tuft, lily, blossomTree, heroPetals, heroVeil, heroRim, dewdrop } from '../kit/flowers-blooms.js'
import { iguanodon } from '../kit/flowers-iguanodon.js'
import { glider, climber, hunter, lizard, bee, beetle } from '../kit/flowers-critters.js'

const AT = [-90, 90]
const HR = 100
const R0 = rng('flowers-hole')
const hole = ellipse(AT[0], AT[1], HR, HR, 48).map((p, i) => {
  const k = 1 + 0.012 * Math.sin(i * 1.9) + 0.008 * (R0() - 0.5)
  return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
})
const HAZE = '#A9C7B4'
const POND = [350, -112]
const KT = 22
const SN = [3.95, 15.95]
const SNIFF = 0.55
const HUNT = [150, 236]
const STONE = [268, 232]
const MOM = [-140, -138]
const KID = [222, 55]

const key = (u, ks) => {
  if (u <= ks[0][0]) return ks[0][1]
  for (let i = 1; i < ks.length; i++) {
    if (u < ks[i][0]) {
      const a = ks[i - 1]
      const b = ks[i]
      const t = (u - a[0]) / (b[0] - a[0])
      return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t)
    }
  }
  return ks[ks.length - 1][1]
}

function sky(S) {
  const k = S.layer('sky', { rho: 0.15 })
  bands(k, -820, 820, [
    { y0: -800, y1: -560, color: C.sky, w: 56, p: 1.0 },
    { y0: -580, y1: -400, color: C.sky, w: 50, p: 0.95 },
    { y0: -420, y1: -250, color: C.sky, w: 44, p: 0.88 },
    { y0: -270, y1: -190, color: C.mist, w: 38, p: 0.95 },
    { y0: -200, y1: -110, color: C.mist, w: 40, p: 0.9 },
    { y0: -120, y1: 60, color: C.ivory, w: 50, p: 0.7 }
  ])
  bands(k, -820, 820, [
    { y0: -780, y1: -600, color: C.dusk, w: 34, p: 0.28, n: 3, len: 360 },
    { y0: -560, y1: -330, color: C.mist, w: 26, p: 0.35, n: 4, len: 300 },
    { y0: -330, y1: -250, color: C.mist, w: 26, p: 0.5, n: 2, len: 280 },
    { y0: -262, y1: -205, color: C.sky, w: 22, p: 0.5, n: 2, len: 260 },
    { y0: -200, y1: -165, color: C.ivory, w: 18, p: 0.5, n: 2, len: 240 }
  ])
  const clouds = [
    [70, -246, 44, 5],
    [-250, -272, 30, 4],
    [318, -262, 26, 3],
    [-110, -430, 60, 5],
    [250, -520, 70, 5],
    [-380, -610, 80, 5],
    [380, -700, 70, 4],
    [-640, -330, 50, 4],
    [640, -380, 56, 4]
  ]
  for (const [x, y, s, n] of clouds) {
    cloud(k, x, y, s, { n, color: C.ivory, p: 0.98, shade: C.mist })
    streak(k, x + s * 0.1, y + s * 0.18, s * 2.6, { color: C.ivory, under: C.mist, n: 3, h: s * 0.16, p: 0.9 })
  }
  const far = [
    [-820, -186],
    [-640, -200],
    [-500, -214],
    [-380, -198],
    [-240, -190],
    [-90, -204],
    [40, -216],
    [170, -200],
    [320, -192],
    [470, -208],
    [620, -196],
    [820, -190]
  ]
  ridge(k, far, 0, { colors: [C.sky, C.mist, C.lagoon], w: 24, p: 0.95, ps: [1.0, 0.5, 0.22], angle: 4, line: false })
  const mid = [
    [-820, -180],
    [-600, -186],
    [-420, -178],
    [-250, -184],
    [-60, -180],
    [120, -188],
    [300, -180],
    [500, -186],
    [820, -180]
  ]
  ridge(k, mid, 0, { colors: [HAZE, C.lagoon, C.mist], w: 22, p: 0.95, ps: [1.0, 0.4, 0.3], angle: -4, line: false })
}

function forest(S) {
  const k = S.layer('forest', { rho: 0.35 })
  const R = rng('flowers-forest')
  for (let i = 0; i < 46; i++) {
    const x = -800 + i * 35.5 + (R() - 0.5) * 20
    const d = clamp((Math.abs(x + 30) - 140) / 420)
    const h = (26 + 26 * R()) * (0.8 + 0.9 * d)
    const y = -176 + (R() - 0.5) * 5
    const r = R()
    if (r < 0.34) conifer(k, x, y, h * 1.3, { needles: false, line: false, colors: [C.lagoon, HAZE], trunk: C.lagoon, amp: 1 })
    else if (r < 0.6) blossomTree(k, x, y, h, { colors: [C.lagoon, HAZE, C.teal], trunk: C.teal, rim: C.mist, blossom: [C.ivory, BLUSH], amp: 1, n: 5, p: 0.9 })
    else bush(k, x, y + 4, h * 0.42, { colors: [C.lagoon, C.teal, HAZE], n: 4, p: 0.9, amp: 1 })
  }
  const tall = [
    [-448, -158, 430],
    [-610, -160, 540],
    [-730, -160, 400],
    [468, -158, 400],
    [628, -160, 500],
    [748, -160, 380]
  ]
  const side = []
  for (let i = 0; i < 26; i++) {
    const s = i % 2 ? 1 : -1
    const x = s * (318 + Math.floor(i / 2) * 38 + (R() - 0.5) * 24)
    side.push([x, -166 + (R() - 0.5) * 6, 70 + 120 * R() * clamp((Math.abs(x) - 280) / 200, 0.3, 1), R()])
  }
  side.sort((a, b) => a[2] - b[2])
  for (const [x, y, h] of tall.slice(0, 3).concat(tall.slice(3))) araucaria(k, x, y, h, { amp: 2.4, colors: [C.pine, C.deep, C.teal], wide: 0.2, n: 9 })
  for (const [x, y, h, r] of side) {
    if (r < 0.3) conifer(k, x, y, h * 1.25, { needles: false, line: false, colors: [C.pine, C.teal], amp: 2 })
    else if (r < 0.72) blossomTree(k, x, y, h, { colors: [C.deep, C.pine, C.teal], blossom: r < 0.5 ? [C.ivory, C.ivory, BLUSH] : [BLUSH, C.rose, C.ivory], amp: 2 })
    else araucaria(k, x, y, h * 1.2, { amp: 2, colors: [C.pine, C.deep, C.teal] })
  }
  const line = [
    [-820, -172],
    [-600, -178],
    [-400, -170],
    [-200, -176],
    [0, -172],
    [200, -178],
    [400, -170],
    [600, -178],
    [820, -172]
  ]
  const r = ridge(k, line, 60, { colors: [C.deep, C.pine, C.teal], w: 24, p: 0.95, ps: [1.0, 0.5, 0.3], angle: -6, line: false })
  for (let i = 0; i < 44; i++) {
    const x = -800 + i * 37 + (R() - 0.5) * 24
    const big = Math.abs(x + 30) > 300
    bush(k, x, heightAt(r.top, x) + 8 + R() * 4, (big ? 15 : 9) + 8 * R(), { colors: [C.deep, C.pine, C.leaf], n: 3, p: 0.92, amp: 1.5 })
    if (R() < 0.5) k.wax([[x - 10, heightAt(r.top, x) - 4 - R() * 6], [x + 2, heightAt(r.top, x) - 8 - R() * 6]], { color: R() < 0.5 ? SPRING : C.butter, w: 4, p: 0.7 })
    if (R() < 0.3) k.wax([[x + 6, heightAt(r.top, x) - 2], [x + 12, heightAt(r.top, x) - 3]], { color: R() < 0.5 ? C.ivory : BLUSH, w: 4.5, p: 1.1, hand: 0 })
  }
  cycad(k, -372, -160, 0.34)
  cycad(k, 300, -162, 0.3)
  treeFern(k, -520, -160, 86, { lean: 0.1 })
  treeFern(k, 548, -160, 78, { lean: -0.12 })
}

function meadow(S) {
  const { ink: k, rig } = S.puppet('meadow', { rho: 0.5 })
  k.boilWax = 0.14
  rig.bone('shade', { at: [0, 0] })
  const R = rng('flowers-meadow')
  const top = [
    [-860, -168],
    [-640, -174],
    [-430, -166],
    [-210, -172],
    [0, -167],
    [210, -173],
    [430, -167],
    [650, -173],
    [860, -167]
  ]
  const r = ridge(k, top, 260, { colors: [SPRING, C.leaf, C.butter], w: 30, p: 0.98, ps: [1.08, 0.5, 0.22], angle: 3, turn: 7, line: false })
  for (let i = 0; i < 46; i++) {
    const x = -840 + R() * 1680
    const y = -158 + Math.pow(R(), 1.3) * 300
    const len = 30 + R() * 70
    k.wax([[x - len, y], [x, y + (R() - 0.5) * 4], [x + len, y]], { color: R.pick([C.leaf, C.leaf, C.butter, SPRING, C.moss]), w: 5 + R() * 7, p: 0.4 + 0.3 * R() })
  }
  k.bind(rig.rigid('shade'), () => {
    for (const sx of [-1300, -650, 0, 650, 1300]) {
      const Rs = rng('flowers-shade', 0)
      const b = dense(blob(sx + 60, -84, 210, 34, Rs, { n: 10, wob: 0.2 }), true, 10)
      k.scribble(b, { color: C.deep, w: 22, p: 0.3, angle: 2, register: 0.8, boil: 0.1 })
      k.scribble(dense(blob(sx + 90, -78, 150, 22, Rs, { n: 9, wob: 0.2 }), true, 10), { color: C.teal, w: 16, p: 0.16, angle: -3, register: 0.8, boil: 0.1 })
    }
  })
  for (let i = 0; i < 34; i++) {
    const x = -820 + i * 50 + (R() - 0.5) * 44
    if (R() < 0.42) continue
    bush(k, x, heightAt(r.top, x) + 8 + R() * 9, 5 + 10 * R() * R(), { colors: [C.deep, C.leaf, C.pine], n: 3, p: 0.9, amp: 1.5 })
  }
  const [px, py] = POND
  const Rp = rng('flowers-pond')
  const pool = dense(blob(px, py, 186, 27, Rp, { n: 12, wob: 0.1 }), true, 8)
  k.scribble(dense(blob(px, py + 3, 196, 31, Rp, { n: 12, wob: 0.08 }), true, 8), { color: C.deep, w: 10, p: 0.8, angle: 2, register: 0.2 })
  lay(k, pool, [C.mist, C.sky], { w: 12, p: 1.05, ps: [1.12, 0.6], angle: 1, turn: 2, register: 0.1, cover: [1, 0.7] })
  for (let i = 0; i < 14; i++) {
    const x = px - 160 + R() * 320
    const y = py - 20 + R() * 12
    k.wax([[x - 12 - R() * 16, y], [x + 12 + R() * 16, y + (R() - 0.5) * 2]], { color: R() < 0.6 ? C.deep : C.teal, w: 4.5, p: 0.6, hand: 0.4 })
  }
  for (let i = 0; i < 12; i++) {
    const x = px - 150 + R() * 300
    const y = py - 8 + R() * 26
    k.wax([[x - 8 - R() * 12, y], [x + 8 + R() * 12, y]], { color: C.ivory, w: 3, p: 0.9, hand: 0.3 })
  }
  for (let i = 0; i < 34; i++) {
    const a = R() * TAU
    const d = 0.25 + 0.7 * Math.sqrt(R())
    const x = px + Math.cos(a) * 170 * d
    const y = py + 3 + Math.sin(a) * 21 * d
    lily(k, x, y, 0.9 + 0.5 * R() + (y - py) * 0.012, R, { bloom: R() < 0.36, color: R() < 0.5 ? C.ivory : BLUSH })
  }
  contour(k, pool.filter((_, i) => i % 3 === 0).slice(0, 26), { ink: 'light', p: 0.4, run: 8, gap: 9 })
  for (let i = 0; i < 9; i++) {
    const x = px + (i < 5 ? -196 + i * 16 : 150 + (i - 5) * 14) + (R() - 0.5) * 8
    horsetail(k, x, py + 14 + R() * 12, 20 + 14 * R(), { amp: 2, ink: 'light' })
  }
  const W = [C.ivory, C.ivory, '#FFFDF5']
  const Pk = [BLUSH, C.rose, BLUSH, C.ivory]
  const Y = [C.butter, C.butter, C.marigold]
  drift(k, -520, -146, 230, 9, 80, { colors: W, size: 2.6, dabs: true })
  drift(k, -120, -150, 200, 7, 60, { colors: Y, size: 2.4, dabs: true })
  drift(k, 250, -152, 240, 8, 70, { colors: Pk, size: 2.6, dabs: true })
  drift(k, 640, -140, 200, 12, 70, { colors: W, size: 2.8, dabs: true })
  drift(k, -660, -112, 190, 16, 70, { colors: Pk, size: 3.4, dabs: true })
  drift(k, -330, -126, 170, 12, 60, { colors: Y, size: 3.2, dabs: true })
  drift(k, 30, -120, 150, 13, 50, { colors: W, size: 3.4, dabs: true })
  drift(k, 620, -84, 220, 20, 80, { colors: Y, size: 4, dabs: true })
  drift(k, -480, -62, 260, 22, 90, { colors: W, size: 4.4, grow: 0.01 })
  drift(k, 120, -52, 230, 22, 70, { colors: Pk, size: 4.6, grow: 0.01 })
  drift(k, 420, -30, 200, 20, 60, { colors: W, size: 5, grow: 0.01 })
  drift(k, -700, -10, 200, 26, 60, { colors: Y, size: 5.4, grow: 0.01 })
  for (let i = 0; i < 60; i++) {
    const x = -830 + R() * 1660
    const y = -150 + R() * 190
    const h = 4 + (y + 160) * 0.05
    k.wax([[x, y], [x + (R() - 0.5) * 3, y - h]], { color: R() < 0.6 ? C.leaf : C.deep, w: 2.4, p: 0.7, hand: 0.2 })
  }
  return rig
}

function near(S) {
  const k = S.layer('near', { rho: 0.7 })
  const R = rng('flowers-near')
  const top = [
    [-860, 34],
    [-620, 16],
    [-400, 24],
    [-180, 8],
    [0, 0],
    [180, -8],
    [380, 2],
    [600, 20],
    [860, 8]
  ]
  const r = ridge(k, top, 900, { colors: [C.leaf, SPRING, C.deep], w: 36, p: 0.98, ps: [1.08, 0.5, 0.26], angle: -3, turn: 8, line: false })
  for (let i = 0; i < 70; i++) {
    const x = -840 + R() * 1680
    const y = heightAt(r.top, x) + 14 + Math.pow(R(), 1.2) * 720
    const len = 26 + R() * 60
    k.wax([[x - len, y], [x, y + (R() - 0.5) * 6], [x + len, y]], { color: R.pick([C.deep, C.leaf, SPRING, C.butter, C.moss]), w: 6 + R() * 8, p: 0.38 + 0.3 * R() })
  }
  const edge = spline(top, false, 14)
  for (let i = 0; i < edge.length - 3; i += 3) if (R() < 0.55) k.wax([edge[i], edge[i + 1], edge[i + 2]].map((p) => [p[0], p[1] + 3]), { color: C.butter, w: 4.5, p: 0.7, hand: 0.6 })
  grassLine(k, top, { h: 12, density: 0.85, colors: [C.leaf, C.deep, SPRING], pen: 'blue' })
  const W = [C.ivory, '#FFFDF5']
  const Pk = [BLUSH, C.rose, BLUSH]
  const Y = [C.butter, C.marigold, C.butter]
  drift(k, 330, 40, 170, 16, 46, { colors: W, size: 5.5, stems: 0.4, heart: C.marigold })
  drift(k, 520, 96, 150, 26, 40, { colors: Pk, size: 6.5, stems: 0.5, heart: C.butter })
  drift(k, 260, 150, 150, 26, 40, { colors: Y, size: 6.5, stems: 0.5, heart: C.tangerine })
  drift(k, 440, 230, 170, 34, 44, { colors: W, size: 8.5, stems: 0.6, heart: C.marigold })
  drift(k, -440, 70, 150, 20, 40, { colors: Y, size: 6, stems: 0.5, heart: C.tangerine })
  drift(k, -560, 160, 160, 30, 40, { colors: Pk, size: 7.5, stems: 0.5, heart: C.butter })
  drift(k, -700, 60, 130, 20, 30, { colors: W, size: 6, stems: 0.4, heart: C.marigold })
  drift(k, 700, 200, 130, 40, 30, { colors: Y, size: 8, stems: 0.5, heart: C.tangerine })
  drift(k, -360, 420, 220, 60, 34, { colors: W, size: 11, stems: 0.6, heart: C.marigold })
  drift(k, 260, 430, 240, 70, 36, { colors: Pk, size: 11, stems: 0.6, heart: C.butter })
  drift(k, 0, 620, 420, 80, 40, { colors: Y, size: 13, stems: 0.6, heart: C.tangerine })
  for (let i = 0; i < 24; i++) {
    const x = -800 + R() * 1600
    const y = heightAt(r.top, x) + 30 + R() * 260
    if (Math.hypot(x - AT[0], y - AT[1]) < 150) continue
    tuft(k, x, y, 16 + (y + 20) * 0.07 + R() * 10, { colors: [C.deep, C.leaf, SPRING], n: 5, pen: R() < 0.4 ? 'blue' : null })
  }
  clump(k, 204, 112, { n: 5, h: 34, r: 8, colors: Pk, heart: C.butter })
  clump(k, 372, 150, { n: 6, h: 40, r: 9, colors: W, heart: C.marigold, after: (tops) => beetle(k, tops[1][0] + 2, tops[1][1] - 4, -2.4, 0.8, { color: C.teal, dark: C.navy }) })
  clump(k, 300, 262, { n: 5, h: 50, r: 11, colors: Y, heart: C.tangerine, after: (tops) => beetle(k, tops[2][0] - 1, tops[2][1] - 5, -0.7, 0.9, { color: C.marigold, dark: C.umber }) })
  clump(k, 492, 176, { n: 4, h: 44, r: 10, colors: Pk, heart: C.butter })
  clump(k, -420, 130, { n: 5, h: 40, r: 9, colors: W, heart: C.marigold })
  clump(k, -500, 250, { n: 5, h: 52, r: 11, colors: Y, heart: C.tangerine })
  const shrub = (x, y, s, blooms) => {
    k.sway({ root: [x, y], height: 120 * s, amp: 2.5, phase: R() }, () => {
      for (let i = 0; i < 16; i++) {
        const a = -Math.PI / 2 + (R() - 0.5) * 2.6
        const d = (20 + 60 * R()) * s
        leaf(k, x + Math.cos(a) * d * 0.5, y + Math.sin(a) * d * 0.4, a + (R() - 0.5) * 0.6, (34 + 18 * R()) * s, (11 + 4 * R()) * s, { pen: i % 3 === 0, glint: true })
      }
      for (const [dx, dy, br, ba] of blooms) {
        k.wax([[x + dx * s * 0.4, y + dy * s * 0.3], [x + dx * s, y + dy * s + br * s * 0.4]], { color: C.bark, w: 3, p: 0.9, hand: 0.4 })
        cupBloom(k, x + dx * s, y + dy * s, br * s, { ang: ba, ink: 'sepia', lp: 0.55 })
      }
    })
  }
  shrub(456, 96, 1, [[-34, -52, 20, -1.9], [22, -70, 23, -1.3], [48, -28, 16, -0.9], [-4, -24, 12, -1.6]])
  shrub(-450, 66, 0.9, [[30, -56, 20, -1.2], [-30, -64, 22, -1.9], [-52, -22, 15, -2.2]])
  const rock = dense([[STONE[0] - 22, STONE[1] + 8], [STONE[0] - 18, STONE[1] - 1], [STONE[0] - 4, STONE[1] - 5], [STONE[0] + 14, STONE[1] - 4], [STONE[0] + 24, STONE[1] + 2], [STONE[0] + 22, STONE[1] + 9]], true, 4)
  k.scribble(ellipse(STONE[0] + 4, STONE[1] + 10, 30, 5, 14), { color: C.deep, w: 6, p: 0.7, angle: 2, register: 0.2 })
  coat(k, rock, { color: C.stone, w: 5, angle: 10 })
  tint(k, [[STONE[0] - 18, STONE[1]], [STONE[0] - 4, STONE[1] - 5], [STONE[0] + 14, STONE[1] - 4], [STONE[0] + 20, STONE[1] + 1], [STONE[0] - 16, STONE[1] + 3]], C.ivory, { w: 4, p: 0.8, angle: 4, register: 0 })
  k.pen([[STONE[0] - 22, STONE[1] + 8], [STONE[0] - 18, STONE[1] - 1], [STONE[0] - 4, STONE[1] - 5], [STONE[0] + 14, STONE[1] - 4], [STONE[0] + 24, STONE[1] + 2], [STONE[0] + 22, STONE[1] + 9]], { ink: 'sepia', w: 2.2, p: 0.6, hand: 0.5 })
  k.hatch([[STONE[0] + 4, STONE[1] + 2], [STONE[0] + 22, STONE[1] + 1], [STONE[0] + 22, STONE[1] + 9], [STONE[0] + 2, STONE[1] + 9]], { angle: 60, gap: 4, p: 0.4, w: 2, ink: 'sepia', len: 10 })
  return r
}

function bloom(S) {
  const k = S.layer('bloom', { rho: 1 })
  const [cx, cy] = AT
  const branch = [
    [-560, 760],
    [-430, 540],
    [-310, 380],
    [-200, 240],
    [-130, 150],
    [cx, cy]
  ]
  k.wax(branch, { color: C.bark, w: 22, p: 1.1, hand: 0.6 })
  k.wax(branch.map((p) => [p[0] - 5, p[1] - 4]), { color: C.umber, w: 8, p: 0.7, hand: 0.6 })
  k.pen(branch.map((p) => [p[0] + 11, p[1] + 5]), { ink: 'blue', w: 2.6, p: 0.5 })
  k.pen(branch.map((p) => [p[0] - 11, p[1] - 6]), { ink: 'blue', w: 2.6, p: 0.45 })
  const twig = [
    [-330, 404],
    [-372, 330],
    [-366, 268]
  ]
  k.wax(twig, { color: C.bark, w: 9, p: 1.1, hand: 0.5 })
  k.pen(twig.map((p) => [p[0] - 5, p[1]]), { ink: 'blue', w: 2.3, p: 0.45 })
  const leaves = [
    [3.72, 204, 44, -0.1],
    [3.1, 238, 56, 0.12],
    [2.52, 262, 62, -0.1],
    [1.96, 246, 58, 0.1],
    [1.28, 232, 56, -0.12],
    [0.62, 206, 48, 0.1],
    [0.06, 176, 40, -0.08]
  ]
  for (const [a, len, wid, bend] of leaves) leaf(k, cx + Math.cos(a) * 66, cy + Math.sin(a) * 66, a, len, wid, { bend, glint: true })
  leaf(k, -356, 330, 2.7, 120, 30, { bend: 0.1, glint: true })
  leaf(k, -362, 310, -0.5, 96, 26, { bend: -0.1, glint: true })
  bud(k, -366, 272, -1.75, 84)
  leaf(k, -330, 430, 2.1, 170, 44, { glint: true })
  leaf(k, -250, 330, 0.9, 190, 46, { bend: 0.1, glint: true })
  k.wax([[-290, 350], [-250, 440], [-232, 500]], { color: C.bark, w: 8, p: 1.1, hand: 0.5 })
  cupBloom(k, -228, 520, 60, { ang: -1.2 })
  return heroPetals(k, AT, HR)
}

function heart(S) {
  const veil = S.layer('heart', { rho: 1, veil: true, undraw: [0.16, 0.6] })
  heroVeil(veil, AT, HR)
  const rim = S.layer('rim', { rho: 1 })
  const lips = heroRim(rim, AT, HR)
  dewdrop(rim, AT[0] + 150, AT[1] + 40, 7)
  dewdrop(rim, AT[0] + 138, AT[1] + 58, 4)
  dewdrop(rim, AT[0] - 30, AT[1] + 156, 5)
  return { veil, rim, lips }
}

function front(S) {
  const k = S.layer('front', { rho: 1.15 })
  const dark = [C.pine, C.deep, C.pine]
  tuft(k, 520, 380, 150, { colors: dark, n: 9 })
  tuft(k, 400, 430, 120, { colors: [C.deep, C.pine, C.leaf], n: 8 })
  k.sway({ root: [470, 640], height: 380, amp: 5, phase: 0.3 }, () => {
    k.wax([[480, 660], [452, 470], [432, 330]], { color: C.deep, w: 7, p: 1.1, hand: 0.5 })
    leaf(k, 458, 500, -0.5, 120, 30, { glint: true })
    leaf(k, 446, 430, -2.5, 110, 28, { glint: true })
    cupBloom(k, 430, 322, 46, { ang: -1.75 })
    k.wax([[452, 470], [500, 380], [512, 300]], { color: C.deep, w: 5, p: 1.1, hand: 0.5 })
    bud(k, 512, 304, -1.4, 60)
  })
  tuft(k, -540, 380, 170, { colors: dark, n: 10 })
  tuft(k, -440, 470, 130, { colors: [C.deep, C.pine, C.leaf], n: 8 })
  for (const side of [-1, 1]) {
    tuft(k, side * 640, 520, 220, { colors: dark, n: 10 })
    tuft(k, side * 300, 700, 200, { colors: dark, n: 10 })
    tuft(k, side * 560, 760, 240, { colors: dark, n: 10 })
  }
  tuft(k, 40, 800, 220, { colors: dark, n: 12 })
  k.sway({ root: [170, 780], height: 300, amp: 5, phase: 0.6 }, () => {
    k.wax([[170, 800], [190, 640], [176, 540]], { color: C.deep, w: 7, p: 1.1, hand: 0.5 })
    cupBloom(k, 174, 532, 50, { ang: -1.5 })
    leaf(k, 186, 660, -0.4, 110, 28, { glint: true })
  })
}

function gliders(S) {
  const routes = [
    { a: [-440, -282], b: [458, -236], T: 15, ph: 1, s: 1.15, climb: 44 },
    { a: [-602, -486], b: [620, -400], T: 17, ph: 8, s: 1.2, climb: 84 },
    { a: [460, -446], b: [-440, -378], T: 13.5, ph: 4, s: 1.15, climb: 84 }
  ]
  const path = (u, p0, p1) => [lerp(p0[0], p1[0], Math.pow(u, 0.94)), p0[1] + (p1[1] + 14 - p0[1]) * Math.pow(u, 1.5) - 14 * smooth(0.8, 1, u)]
  S.live('gliders', { rho: 0.35 }, (k, t) => {
    routes.forEach((r, i) => {
      const u = ((t + r.ph) % r.T) / r.T
      const dir = Math.sign(r.b[0] - r.a[0])
      const a2 = [r.a[0], r.a[1] + r.climb]
      const b2 = [r.b[0], r.b[1] - r.climb]
      if (u < 0.3 || (u >= 0.5 && u < 0.8)) {
        const back = u >= 0.5
        const v = back ? (u - 0.5) / 0.3 : u / 0.3
        const p0 = back ? b2 : r.a
        const p1 = back ? a2 : r.b
        const p = path(v, p0, p1)
        const q = path(Math.min(1, v + 0.02), p0, p1)
        const ang = v > 0.97 ? Math.atan2(-0.3, back ? -dir : dir) : Math.atan2(q[1] - p[1], q[0] - p[0])
        glider(k, p[0], p[1] + Math.sin(t * 2.3 + i) * 1.5, ang, { s: r.s, id: i, flare: smooth(0.8, 1, v) + 0.25 * (1 - smooth(0, 0.1, v)) })
      } else {
        const atB = u < 0.5
        const v = atB ? (u - 0.3) / 0.2 : (u - 0.8) / 0.2
        const from = atB ? r.b : a2
        const to = atB ? b2 : r.a
        const hop = Math.floor(v * 7) / 7 + smooth(0, 0.5, (v * 7) % 1) / 7
        climber(k, from[0], lerp(from[1], to[1], hop), atB ? -dir : dir, { s: r.s, id: i, t })
      }
    })
  })
}

const sneezeAt = (u) => (u >= SN[1] ? [1, u - SN[1]] : u >= SN[0] ? [0, u - SN[0]] : [-1, -1])

function critters(S, F, act, ground) {
  const spots = [
    [204, 82, 1.9],
    [378, 112, 1.9],
    [372, 238, 2.1],
    [-424, 92, 1.8]
  ]
  S.live('critters', { rho: 0.7 }, (k, t) => {
    const u = (((t - act.off) % KT) + KT) % KT
    k.wax([[F[0] + 5, ground + 6], [F[0] + 1, lerp(ground, F[1], 0.5)], [F[0], F[1] + 3]], { color: C.deep, w: 3.4, p: 1.1, hand: 0.4, seed: 1 })
    k.wax([[F[0] + 2, lerp(ground, F[1], 0.5)], [F[0] - 9, lerp(ground, F[1], 0.62)], [F[0] - 15, lerp(ground, F[1], 0.5) - 2]], { color: C.leaf, w: 4.6, p: 1.05, hand: 0.4, seed: 2 })
    k.wax([[F[0] + 3, lerp(ground, F[1], 0.3)], [F[0] + 12, lerp(ground, F[1], 0.46)], [F[0] + 17, lerp(ground, F[1], 0.34)]], { color: C.leaf, w: 4.2, p: 1.05, hand: 0.4, seed: 3 })
    const [ev, age] = sneezeAt(u)
    const shake = ev >= 0 && age < 0.9 ? Math.sin(age * 30) * (4 + 2 * ev) * (1 - age / 0.9) : 0
    const N = 12
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU + 0.3
      const flying = i % 4 !== 1
      const col = i % 2 ? BLUSH : C.rose
      const hx = F[0] + shake
      const hy = F[1]
      const regrow = u - (ev === 1 ? 19.4 : 8.5) - i * 0.2
      const r0 = [hx + Math.cos(a) * 4, hy + Math.sin(a) * 3]
      if (!flying || ev < 0) {
        k.wax([r0, [hx + Math.cos(a) * 15, hy + Math.sin(a) * 11.5]], { color: col, w: 7.6, p: 1.15, hand: 0.2, seed: 10 + i })
        continue
      }
      if (regrow > 0) {
        const g = smooth(0, 0.3, regrow)
        k.wax([r0, [hx + Math.cos(a) * (4 + 11 * g), hy + Math.sin(a) * (3 + 8.5 * g)]], { color: col, w: 7.6, p: 1.15, hand: 0.2, seed: 10 + i })
      }
      const fade = 1 - smooth(4.2, 5.4, age)
      if (fade <= 0.02) continue
      const R = rng('flowers-petal', i, ev)
      const big = 1 + 0.35 * ev
      const vx = (Math.cos(a) * 30 - 24 - 40 * R()) * big
      const vy = -(80 + 80 * R()) * big
      const e = (1 - Math.exp(-1.5 * age)) / 1.5
      const x = F[0] + Math.cos(a) * 10 + vx * e + 8 * Math.sin(age * 3.6 + i) * Math.min(1, age)
      const y = Math.min(ground + 4 + 10 * R(), F[1] + Math.sin(a) * 7 + vy * e + 17 * age + 0.8 * age * age)
      const landed = y >= ground + 3
      const rot = landed ? i : i + age * (4 + 3 * R())
      const l = 6.2
      k.wax([[x - Math.cos(rot) * l, y - Math.sin(rot) * l * 0.7], [x + Math.cos(rot) * l, y + Math.sin(rot) * l * 0.7]], { color: col, w: 7.4 * fade, p: 1.15, hand: 0, seed: 40 + i })
    }
    k.dot(F[0] + shake, F[1], 4.6, { tool: 'wax', color: C.butter, p: 1.2, seed: 30 })
    k.dot(F[0] + shake + 0.5, F[1] + 0.4, 1.6, { ink: 'sepia', seed: 31 })
    if (ev >= 0 && age < 0.6) {
      const g = age / 0.6
      const nose = [F[0] + 8, F[1] - 6]
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * 0.8 + i * 0.32
        const d0 = 14 + 26 * g
        k.pen([[nose[0] + Math.cos(a) * d0, nose[1] + Math.sin(a) * d0], [nose[0] + Math.cos(a) * (d0 + 9 * Math.sin(Math.PI * g)), nose[1] + Math.sin(a) * (d0 + 9 * Math.sin(Math.PI * g))]], { ink: 'blue', w: 2.2, p: 0.6, hand: 0.2, seed: 70 + i })
      }
    }
    if (ev >= 0 && age < 0.8) {
      const g = age / 0.8
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i - 4) * 0.26
        const d = 8 + (34 + 10 * ev) * Math.sqrt(g)
        k.dot(F[0] + Math.cos(a) * d, F[1] - 4 + Math.sin(a) * d * 0.7 - 10 * g, 2.6 * Math.sin(Math.PI * g) + 0.4, { tool: 'wax', color: i % 2 ? C.butter : C.marigold, p: 1.1, seed: 60 + i })
      }
    }
    for (let i = 0; i < 9; i++) {
      const R = rng('flowers-drift', i)
      const sp = 9 + 6 * R()
      const x = 640 - ((t * sp + i * 163 + R() * 90) % 1300)
      const y = -150 + ((t * (5 + 3 * R()) + i * 97) % 430) + 10 * Math.sin(t * 0.9 + i)
      const rot = i + t * (0.8 + R()) + Math.sin(t * 1.7 + i)
      const l = 3.6 + (y + 150) * 0.004
      k.wax([[x - Math.cos(rot) * l, y - Math.sin(rot) * l * 0.6], [x + Math.cos(rot) * l, y + Math.sin(rot) * l * 0.6]], { color: i % 3 === 0 ? C.rose : i % 3 === 1 ? BLUSH : '#FFFDF5', w: 4.4 + (y + 150) * 0.004, p: 1.15, hand: 0, seed: 80 + i })
    }
    spots.forEach(([cx, cy, bs], i) => {
      const ph = i * 2.1
      const rest = smooth(0.6, 0.9, Math.sin(t * 0.37 + ph))
      const x = cx + (1 - rest) * (18 * Math.sin(t * 1.1 + ph) + 3 * Math.sin(t * 6.3 + ph))
      const y = cy - 12 * (1 - rest) + (1 - rest) * 7 * Math.sin(t * 2.2 + ph * 1.3)
      bee(k, x, y, { id: i, flip: Math.cos(t * 1.1 + ph) < 0, beat: rest > 0.9 ? 0 : Math.floor(t * 12) % 2, rest: rest > 0.9, s: bs })
    })
    const h = (((t + 5) % 12) + 12) % 12
    const hx = key(h, [[0, 0], [1.0, 22], [1.7, 22], [2.7, 46], [3.5, 46], [4.4, 70], [5.0, 72], [5.35, 104], [7.4, 104], [10.6, 0], [12, 0]])
    const hop = h > 5 && h < 5.35 ? Math.sin(((h - 5) / 0.35) * Math.PI) * 13 : 0
    const backing = h > 7.4 && h < 10.9
    const moving = (h < 5 && Math.abs(((h + 0.3) % 1.7) - 0.85) > 0.35) || (h > 7.6 && h < 10.6)
    const low = key(h, [[0, 0.8], [4.6, 1], [5.0, 0.6], [5.4, 0.3], [6.2, 0.7], [7.2, 0.2], [10.6, 0.2], [11.4, 0.8], [12, 0.8]])
    const gone = h > 5.12 && h < 9.2
    const lz = key(h, [[0, 0], [5.1, 0], [5.4, 70], [9.2, 70], [10.9, 0], [12, 0]])
    k.wax([[STONE[0] - 13, STONE[1] + 5], [STONE[0], STONE[1] + 7], [STONE[0] + 14, STONE[1] + 5]], { color: C.deep, w: 5, p: 0.6, hand: 0.3, seed: 300 })
    if (!gone || h < 5.4) lizard(k, STONE[0] + lz, STONE[1] - 8 - (lz > 0 && lz < 70 ? 2 : 0), { t, run: lz > 0 && lz < 70 ? 1 : 0, flip: h > 9, bob: h < 5 ? Math.max(0, Math.sin(t * 2.2)) * 0.8 : 0, id: 700, s: 1.3 })
    hunter(k, HUNT[0] + hx, HUNT[1] - hop, { t, flip: backing, low, step: (hx / 15) % 1, walk: moving ? 1 : 0, paw: h < 5 && !moving ? 0.6 : 0, flick: h > 5.4 && h < 7.4 ? 1 : h < 5 && !moving ? 0.5 : 0.1, headLow: h > 5.3 && h < 6.1 ? smooth(5.3, 5.5, h) * (1 - smooth(5.9, 6.1, h)) : 0, reach: h < 5 ? 1 : 0, tailUp: hop > 0 ? 0.3 : 0, s: 1.4 })
  })
}

export default {
  id: 'flowers',
  ma: 125,
  ratio: 7,
  center: [0, 0],
  alt: 'A bright spring noon, 125 million years ago. The first flowers have opened and a meadow at the edge of a forest is full of them. A family of beaked, thumb-spiked Iguanodon grazes among the blossom; the youngster sniffs a pink flower, sneezes its petals into the air, looks astonished, and later does it again. Tiny four-winged Microraptors glide from tree to tree, bees and beetles work the flowers, and in front one big cup-shaped bloom faces us with a dragonfly resting on its petal.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    forest(S)
    gliders(S)
    const land = meadow(S)
    const pale = { base: C.sand, back: C.peach, stripe: C.clay, belly: C.ivory, dark: C.peach, shadow: C.teal, beak: C.clay }
    const dad = iguanodon(S, 'far', { kind: 'adult', s: 0.46, rho: 0.5, x: 476, y: -140, flip: true, detail: 0, colors: pale, shadowP: 0.4 })
    const mom = iguanodon(S, 'mother', { kind: 'adult', s: 0.58, rho: 0.5, detail: 0.5, x: MOM[0], y: MOM[1] })
    near(S)
    const kid = iguanodon(S, 'kid', { kind: 'young', s: 0.5, rho: 0.7, detail: 0.5, x: KID[0], y: KID[1], flip: true, colors: { base: C.butter, back: C.peach, stripe: C.clay, belly: C.ivory, dark: C.peach, beak: C.clay } })
    kid.pose(0, { graze: SNIFF })
    const F = [kid.state.nose[0] - 7, kid.state.nose[1] + 5]
    const act = { off: 0, seen: -1 }
    critters(S, F, act, KID[1])
    const petals = bloom(S)
    S.portal()
    heart(S)
    let perch = petals.outer[0]
    for (const sh of petals.outer) if (Math.cos(sh.ang) * -0.74 + Math.sin(sh.ang) * -0.67 > Math.cos(perch.ang) * -0.74 + Math.sin(perch.ang) * -0.67) perch = sh
    const seat = perch.at(0.7, 0.1)
    const fly = dragonfly(S, 'dragonfly', { rho: 1, s: 1.25 })
    let crawl = petals.outer[0]
    for (const sh of petals.outer) if (Math.cos(sh.ang - 0.55) > Math.cos(crawl.ang - 0.55)) crawl = sh
    const B0 = crawl.at(0.62, -0.1)
    fly.rig.bone('beetle', { parent: null, at: B0 })
    fly.ink.bind(fly.rig.rigid('beetle'), () => beetle(fly.ink, B0[0], B0[1], crawl.ang + Math.PI, 1.3, { color: C.teal }))
    const BEE = [AT[0] + Math.cos(-0.62) * (HR + 12), AT[1] + Math.sin(-0.62) * (HR + 12)]
    fly.rig.bone('bee', { parent: null, at: BEE })
    fly.rig.bone('beeWings', { parent: 'bee', at: [BEE[0], BEE[1] - 3] })
    fly.ink.bind(fly.rig.rigid('beeWings'), () => bee(fly.ink, BEE[0], BEE[1], { s: 2.3, part: 'wings', id: 20 }))
    fly.ink.bind(fly.rig.rigid('bee'), () => bee(fly.ink, BEE[0], BEE[1], { s: 2.3, part: 'body', id: 21 }))
    front(S)
    const hum = [
      [0, 0, 0],
      [3.6, 0, 0],
      [4.4, 34, -46],
      [5.4, -6, -104],
      [6.6, -84, -96],
      [7.6, -60, -40],
      [8.4, -14, -10],
      [8.9, 0, 0],
      [11, 0, 0]
    ]
    const along = (u, i) => key(u, hum.map((r) => [r[0], r[i]]))
    S.tick((t, env) => {
      land.set('shade', { tx: ((t * 7) % 650) - 325 })
      if (env.poke && env.poke.age >= 0 && env.poke.age < 0.2 && env.poke.age !== act.seen && Math.hypot(env.poke.x - (KID[0] - 20), env.poke.y - (KID[1] - 50)) < 110) {
        const now = (((t - act.off) % KT) + KT) % KT
        if (now < 2.6 || (now > 9.6 && now < 13.4) || now > 20.4) act.off = t - env.poke.age - 3.0
        act.seen = env.poke.age
      }
      const u = (((t - act.off) % KT) + KT) % KT
      const sniffing = 1 - smooth(2.8, 3.2, u) + smooth(10.7, 11, u) - smooth(13.8, 14.1, u) + smooth(21.2, 21.5, u)
      const amazed = smooth(4.5, 4.9, u) * (1 - smooth(7.2, 7.8, u)) + smooth(16.5, 16.9, u) * (1 - smooth(19, 19.5, u))
      const watch = u < 12 ? [F[0] - 70, F[1] - 90 + 40 * smooth(5, 7.4, u)] : [F[0] - 90, F[1] - 110 + 50 * smooth(17, 19, u)]
      const toMom = (u > 7.6 && u < 9.6) || (u > 19.3 && u < 20.4)
      const lookAt = amazed > 0.5 ? watch : toMom ? (env.pointing ? env.pointer : [mom.state.eye[0], mom.state.eye[1]]) : F
      const brr = u > 17.3 && u < 18 ? Math.sin((u - 17.3) * 40) * (1 - (u - 17.3) / 0.7) : 0
      kid.pose(t, {
        graze: key(u, [[0, SNIFF], [3.0, SNIFF], [3.8, SNIFF - 0.8], [3.95, SNIFF + 0.32], [4.3, SNIFF - 0.3], [5.0, -0.45], [7.4, -0.45], [8.6, -0.1], [9.6, 0], [10.9, SNIFF], [14.0, SNIFF], [14.6, SNIFF - 0.55], [15.1, SNIFF - 0.6], [15.35, SNIFF - 0.15], [15.55, SNIFF - 0.25], [15.82, SNIFF - 0.95], [15.95, SNIFF + 0.38], [16.3, SNIFF - 0.3], [17.0, -0.5], [19.2, -0.5], [20.2, -0.05], [21.4, SNIFF], [22, SNIFF]]),
        nod: sniffing * 0.05 * Math.sin(t * 10) + (u > 14.6 && u < 15.1 ? 0.04 * Math.sin(t * 30) : 0) + brr * 0.25,
        tilt: brr * 0.2,
        jaw: key(u, [[0, 0], [3.0, 0.05], [3.8, 0.8], [3.95, 1.1], [4.4, 0.3], [5.0, 0.5], [6.6, 0.45], [7.2, 0.05], [14.0, 0], [14.6, 0.6], [15.1, 0.7], [15.35, 0.1], [15.55, 0.15], [15.82, 0.95], [15.95, 1.2], [16.4, 0.3], [17.0, 0.55], [18.8, 0.5], [19.3, 0.05], [22, 0]]),
        blink: key(u, [[0, 0], [3.2, 0], [3.75, 1], [4.35, 1], [4.7, 0], [5.9, 0], [6.0, 1], [6.1, 0], [6.3, 0], [6.4, 1], [6.5, 0], [14.0, 0], [14.5, 1], [15.1, 1], [15.3, 0], [15.5, 0], [15.7, 1], [16.45, 1], [16.8, 0], [18.2, 0], [18.3, 1], [18.4, 0], [22, 0]]),
        squash: key(u, [[0, 1], [3.0, 1], [3.8, 1.09], [3.95, 0.84], [4.25, 1.05], [4.6, 1], [14.0, 1], [14.6, 1.06], [15.1, 1.07], [15.35, 1], [15.55, 1], [15.82, 1.11], [15.95, 0.8], [16.3, 1.06], [16.7, 1], [22, 1]]),
        crouch: key(u, [[0, 0], [3.0, 0], [3.8, -0.35], [3.95, 1], [4.4, 0], [14.0, 0], [14.6, -0.3], [15.35, 0], [15.82, -0.4], [15.95, 1.1], [16.5, 0], [22, 0]]),
        shift: key(u, [[0, 0], [3.0, 0], [3.8, -7], [3.95, 9], [4.5, -9], [7.4, -9], [9.2, 0], [14.0, 0], [14.6, -5], [15.35, -2], [15.82, -9], [15.95, 11], [16.6, -14], [19.2, -14], [20.6, 0], [22, 0]]),
        tailUp: 0.14 + key(u, [[0, 0], [3.0, 0], [3.8, 0.3], [3.95, 0.9], [5, 0.6], [7.4, 0.5], [9, 0.05], [14, 0], [14.6, 0.2], [15.82, 0.35], [15.95, 1.0], [17, 0.7], [19.2, 0.5], [20.5, 0.05], [22, 0]]),
        wag: key(u, [[0, 0.25], [3, 0.25], [3.8, 0], [5, 0], [7.4, 0.1], [9.6, 0.5], [11, 0.3], [14, 0.25], [14.6, 0], [17, 0], [19.2, 0.1], [20.4, 0.6], [21.5, 0.3], [22, 0.25]]),
        hop: key(u, [[0, 0], [3.95, 0], [4.12, 7], [4.3, 0], [15.95, 0], [16.14, 11], [16.36, 0], [22, 0]]),
        bob: key(u, [[0, 0], [3.95, 0], [4.12, 9], [4.32, 0], [15.95, 0], [16.14, 13], [16.38, 0], [22, 0]]),
        wide: 1 - 0.4 * amazed,
        look: lookAt
      })
      const up = smooth(4.0, 4.7, u) * (1 - smooth(7.6, 9.4, u)) + smooth(16.0, 16.7, u) * (1 - smooth(19.4, 21, u))
      const laugh = u > 17.4 && u < 18.8 ? Math.sin((u - 17.4) * 13) * Math.sin(((u - 17.4) / 1.4) * Math.PI) : 0
      mom.pose(t, {
        graze: 1 - 1.15 * up,
        nod: (1 - up) * 0.06 * Math.sin(t * 5.5) * (0.5 + 0.5 * Math.sin(t * 0.9)) + laugh * 0.12,
        jaw: up * 0.3 * Math.max(0, Math.sin(t * 7)) + (1 - up) * 0.2 * Math.max(0, Math.sin(t * 3.1)) + Math.max(0, laugh) * 0.4,
        tilt: up * 0.1,
        blink: key(u, [[0, 0], [4.5, 0], [4.6, 1], [4.75, 0], [16.6, 0], [16.7, 1], [16.85, 0], [22, 0]]),
        wag: 0.1 + 0.5 * up * (1 - smooth(5, 6.5, u)) + 0.4 * Math.abs(laugh),
        tailUp: 0.1 * up,
        look: up > 0.4 ? [kid.state.eye[0], kid.state.eye[1]] : null
      })
      const v = t % 17
      const drink = 1 - smooth(6, 7.4, v) * (1 - smooth(11, 12.6, v))
      dad.pose(t, { graze: 1.05 * drink - 0.1 * (1 - drink), nod: drink * 0.04 * Math.sin(t * 4), jaw: drink * 0.3 * Math.max(0, Math.sin(t * 4)), wag: 0.1 })
      const w = t % 6.5
      const beat = w < 0.7 ? Math.floor(t * 12) % 2 : 0
      fly.rig.place({ x: seat[0], y: seat[1], rot: perch.ang + 0.2 + 0.03 * Math.sin(t * 0.8) })
      fly.rig.set('wingA', { sy: beat ? 0.5 : 1, rot: 0.1 + 0.05 * Math.sin(t * 0.7) })
      fly.rig.set('wingB', { sy: beat ? 1 : 0.94, rot: -0.12 - 0.05 * Math.sin(t * 0.7 + 1) })
      const c = (t + 2) % 14
      const cr = smooth(0, 3, c) * (1 - smooth(7, 10, c))
      const stepper = Math.floor(cr * 10) / 10 + smooth(0, 0.4, (cr * 10) % 1) / 10
      const tgt = crawl.at(0.62 + 0.2 * stepper, -0.1 + 0.25 * Math.sin(stepper * 3))
      fly.rig.set('beetle', { tx: tgt[0] - B0[0], ty: tgt[1] - B0[1], rot: 0.25 * Math.sin(stepper * 3 + 0.4) })
      const hb = (t + 1) % 11
      const airborne = hb > 3.7 && hb < 8.8
      fly.rig.set('bee', { tx: along(hb, 1) + (airborne ? 3 * Math.sin(t * 7) : 0), ty: along(hb, 2) + (airborne ? 4 * Math.sin(t * 5.3) : 0), rot: airborne ? 0.12 * Math.sin(t * 3) : 0 })
      fly.rig.set('beeWings', { sy: airborne ? (Math.floor(t * 12) % 2 ? 0.35 : 1) : 0.85, rot: airborne ? 0 : -0.5 })
    })
  }
}
