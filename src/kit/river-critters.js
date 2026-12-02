import { C } from './palette.js'
import { rng, lerp } from '../engine/rng.js'
import { dense, ellipse, spline } from '../engine/geom.js'
import { tube, coat, tint } from './beast.js'
import { limbShape } from './river-mangrove.js'

function turtle(ink, rig, i, x, y, s, R) {
  const P = (p) => [x + p[0] * s, y + p[1] * s]
  const PP = (pts) => pts.map(P)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: 2.1, p: 0.6, ...q })
  rig.bone(`t${i}`, { at: P([0, 0]) })
  rig.bone(`h${i}`, { parent: `t${i}`, at: P([-13, -5]) })
  ink.bind(rig.rigid(`t${i}`), () => {
    for (const [a, b] of [[[-9, -3], [-16, 1]], [[9, -3], [15, 1]]]) {
      const sh = limbShape(spline(PP([a, [lerp(a[0], b[0], 0.5), a[1] + 2], b]), false, 2), 5.6 * s, 4 * s)
      coat(ink, sh.poly, { color: C.moss, w: 3 * s })
      tint(ink, sh.poly, C.pine, { w: 2.6 * s, p: 0.5 })
    }
    const shell = dense(PP([[-15, -2.5], [-13, -10], [-6, -15.5], [4, -16], [11, -12], [15.5, -4], [14, -2], [0, -1]]), true, 3)
    coat(ink, shell, { color: C.pine, w: 5 * s, angle: 20 })
    tint(ink, dense(PP([[-12, -9], [-6, -14.5], [4, -15], [10, -11], [2, -9], [-6, -8]]), true, 3), C.moss, { w: 4 * s, p: 0.9, angle: -20, register: 0.1 })
    ink.wax(PP([[-14.5, -3], [-6, -1.6], [6, -1.6], [15, -3.5]]), { color: C.marigold, w: 3 * s, p: 1.05, hand: 0.3 })
    ink.wax(PP([[-11.5, -11], [-6, -14.6], [3, -15.4], [10, -12.4]]), { color: C.butter, w: 2.2 * s, p: 1, hand: 0.3 })
    pen(shell, { closed: true, p: 0.62 })
    pen(PP([[-6, -14], [-3, -8.5], [4, -8.5], [6, -14.4]]), { w: 1.8, p: 0.38, hand: 0.4 })
  })
  ink.bind(rig.rigid(`h${i}`), () => {
    const neck = limbShape(spline(PP([[-10, -4], [-15, -7.5], [-20, -10]]), false, 2), 5.8 * s, 5 * s)
    coat(ink, neck.poly, { color: C.moss, w: 3 * s })
    const head = dense(PP([[-18, -13.5], [-24, -14.5], [-29, -12.5], [-30.5, -9], [-26, -7], [-19, -7.5]]), true, 2)
    coat(ink, head, { color: C.moss, w: 3 * s })
    tint(ink, head, C.pine, { w: 2.4 * s, p: 0.45 })
    ink.wax(PP([[-14, -9], [-21, -12], [-28, -12]]), { color: C.butter, w: 1.8 * s, p: 1.05, hand: 0.1 })
    ink.wax(PP([[-15, -6.5], [-24, -8]]), { color: C.marigold, w: 1.6 * s, p: 1, hand: 0.1 })
    pen(head, { closed: true, w: 2, p: 0.62 })
    ink.dot(...P([-25.4, -11.4]), 0.9 + 0.35 * s, { ink: 'night' })
  })
}

export function turtleLog(S, name, o = {}) {
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1.08 })
  ink.boilPen = 0.35
  const R = rng(name, 'log')
  const [lx0, ly0] = o.a
  const [lx1, ly1] = o.b
  const th = o.th ?? 15
  const spots = o.turtles
  rig.bone('still', { parent: null })
  spots.forEach((sp, i) => turtle(ink, rig, i, sp[0], sp[1], sp[2], R))
  ink.bind(rig.rigid('still'), () => {
    const dx = lx1 - lx0
    const dy = ly1 - ly0
    const L = Math.hypot(dx, dy)
    const nx = dy / L
    const ny = -dx / L
    const top = []
    const bot = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      const bump = Math.sin(t * 11) * 1.2
      top.push([lx0 + dx * t + nx * (th + bump), ly0 + dy * t + ny * (th + bump)])
      bot.push([lx0 + dx * t - nx * th * 0.6, ly0 + dy * t - ny * th * 0.6])
    }
    const body = [...top, ...bot.slice().reverse()]
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9
      const y = ly0 + dy * t + th * 1.2 + i * 0
      for (let j = 0; j < 3; j++) {
        const yy = lerp(ly0, ly1, t) + th * 0.9 + j * 7
        const xx = lerp(lx0, lx1, t) + (R() - 0.5) * 10
        ink.wax([[xx - 14, yy], [xx + 14, yy + (R() - 0.5) * 2]], { color: j === 0 ? C.bark : C.umber, w: 5, p: 0.5 - j * 0.12, hand: 0.4 })
      }
    }
    coat(ink, body, { color: C.umber, w: 9, angle: 8 })
    tint(ink, body, C.bark, { w: 8, p: 0.7, angle: -6, register: 0.2 })
    ink.wax(top.map((p) => [p[0] - nx * 4, p[1] - ny * 4]), { color: C.peach, w: 4, p: 0.8, hand: 0.4 })
    ink.wax(top.map((p) => [p[0] - nx * 9, p[1] - ny * 9]).slice(1, 11), { color: C.clay, w: 4, p: 0.6, hand: 0.5 })
    for (let i = 0; i < 6; i++) {
      const t = 0.1 + R() * 0.8
      const p = [lerp(lx0, lx1, t) - nx * (th * 0.2), lerp(ly0, ly1, t) - ny * (th * 0.2)]
      ink.pen([[p[0] - 12, p[1] + 1], [p[0] + 12, p[1] - 1]], { ink: 'sepia', w: 2, p: 0.5, hand: 0.6 })
    }
    ink.pen(top, { ink: 'blue', w: 2.5, p: 0.62 })
    const end = ellipse(lx0 + nx * th * 0.2, ly0 + ny * th * 0.2, th * 0.45, th * 0.82, 14)
    coat(ink, end, { color: C.sand, w: 5 })
    for (let r = 0.3; r < 1; r += 0.3) ink.ellipse(lx0 + nx * th * 0.2, ly0 + ny * th * 0.2, th * 0.45 * r, th * 0.82 * r, { ink: 'sepia', w: 1.8, p: 0.5, n: 10 })
    ink.pen(end, { closed: true, ink: 'blue', w: 2.4, p: 0.6 })
    const stub = [[lerp(lx0, lx1, 0.95), lerp(ly0, ly1, 0.95) - th * 0.8], [lerp(lx0, lx1, 0.97) + 10, lerp(ly0, ly1, 0.97) - th - 20], [lerp(lx0, lx1, 0.98) + 20, lerp(ly0, ly1, 0.98) - th - 27]]
    const sh = limbShape(stub, 7, 4)
    coat(ink, sh.poly, { color: C.umber, w: 4 })
    ink.pen(sh.L, { ink: 'blue', w: 2.2, p: 0.55 })
    ink.pen(sh.R, { ink: 'blue', w: 2.2, p: 0.45 })
    for (let i = 0; i < 7; i++) {
      const t = 0.05 + i * 0.14
      const p = [lerp(lx0, lx1, t) + (R() - 0.5) * 8, lerp(ly0, ly1, t) + th * 0.35]
      ink.wax([[p[0] - 12, p[1]], [p[0] + 12, p[1] + (R() - 0.5) * 2]], { color: R() < 0.5 ? C.lagoon : C.ivory, w: 4.4, p: 0.9, hand: 0.4 })
    }
    ink.pen(bot.slice(1, 12).map((p) => [p[0], p[1] - 2]), { ink: 'light', w: 2.2, p: 0.5, hand: 0.6 })
  })
  return { ink, rig, layer, spots }
}

function croc(ink, rig, i, x, y, s) {
  const P = (p) => [x + p[0] * s, y + p[1] * s]
  const PP = (pts) => pts.map(P)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: 2.2, p: 0.62, ...q })
  rig.bone(`c${i}`, { at: P([0, 0]) })
  const J = [
    [-132, -1, 1.5, 1.5],
    [-100, -3, 4, 3],
    [-62, -6, 7, 5],
    [-24, -9, 10, 7],
    [14, -9, 10, 7],
    [40, -8, 8, 6],
    [58, -7, 6, 5]
  ].map((j) => [...P(j), j[2] * s, j[3] * s])
  const T = tube(J, { step: 3 * s })
  const head = dense(PP([[50, -12], [58, -14], [63, -18], [69, -18.5], [74, -14], [86, -10.5], [102, -8.5], [114, -7], [119, -5], [116, -1.5], [98, -1.5], [76, -1], [58, -1], [48, -4]]), true, 2)
  ink.bind(rig.rigid(`c${i}`), () => {
    for (const [a, b, c] of [[[-24, -3], [-34, 3], [-40, 3]], [[34, -3], [42, 3], [50, 3]]]) {
      const sh = limbShape(spline(PP([a, b, c]), false, 2), 7 * s, 4.4 * s)
      coat(ink, sh.poly, { color: C.moss, w: 4 * s })
      tint(ink, sh.poly, C.pine, { w: 3 * s, p: 0.8 })
      pen(sh.R, { w: 1.9, p: 0.5 })
      for (let k = 0; k < 3; k++) pen([P(c), P([c[0] + 3 + k * 2.4, c[1] + 0.6 + k * 0.6])], { w: 1.6, p: 0.55, hand: 0 })
    }
    coat(ink, T.poly, { color: C.moss, w: 6 * s, angle: 10 })
    tint(ink, T.back, C.pine, { w: 6 * s, p: 1.05, angle: -20 })
    ink.wax(T.cut(0.12, 0.98).bot.map((p) => [p[0], p[1] - 2 * s]), { color: C.sand, w: 3 * s, p: 0.95, hand: 0.3 })
    coat(ink, head, { color: C.moss, w: 4 * s, angle: 4 })
    tint(ink, PP([[52, -11], [60, -13], [70, -16], [86, -9.5], [114, -6], [100, -5], [70, -6], [54, -6]]), C.pine, { w: 3.4 * s, p: 0.95, angle: 0 })
    ink.wax(PP([[56, -2.6], [80, -2.8], [112, -3]]), { color: C.sand, w: 2.4 * s, p: 0.95, hand: 0.2 })
    const crest = []
    for (let k = 0; k <= 26; k++) {
      const t = 0.04 + (k / 26) * 0.86
      const p = T.pointAt(t, -1)
      const q = T.pointAt(t + 0.016, -1)
      crest.push(p, [lerp(p[0], q[0], 0.5), lerp(p[1], q[1], 0.5) - (t < 0.45 ? 3.6 : 2.2) * s])
    }
    ink.wax(T.top.slice(Math.round(T.top.length * 0.3)).map((p) => [p[0], p[1] + 1.4 * s]), { color: C.butter, w: 1.8 * s, p: 0.8, hand: 0.3 })
    pen(crest, { w: 1.9, p: 0.6, hand: 0.2 })
    pen(T.bot.slice(Math.round(T.bot.length * 0.15)), { p: 0.5 })
    ink.wax(PP([[60, -15], [66, -19], [72, -15.5]]), { color: C.butter, w: 1.8 * s, p: 0.85, hand: 0.2 })
    pen(head, { closed: true, w: 2, p: 0.62 })
    coat(ink, ellipse(...P([67, -15.5]), 2.4 * s, 2 * s, 8), { color: C.marigold, w: 2 * s })
    ink.dot(...P([67.6, -15.6]), 0.7 + 0.35 * s, { ink: 'night' })
    pen(PP([[60, -2], [80, -2.4], [100, -2.8], [114, -3.4]]), { w: 1.7, p: 0.5 })
    for (let k = 0; k < 7; k++) pen(PP([[64 + k * 7, -2.2], [65 + k * 7, 0.6]]), { w: 1.5, p: 0.5, hand: 0 })
    ink.dot(...P([112, -6.8]), 0.9, { ink: 'night' })
  })
}

export function crocBank(S, name, o = {}) {
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1.04 })
  ink.boilPen = 0.35
  const R = rng(name, 'bank')
  rig.bone('still', { parent: null })
  const wl = o.wl
  ink.bind(rig.rigid('still'), () => {
    const top = o.top
    const line = spline(top, false, 8)
    const bank = [...line, [top[top.length - 1][0] + 30, wl + 6], [top[0][0] - 30, wl + 6]]
    coat(ink, bank, { color: C.sand, w: 12, angle: 4 })
    tint(ink, bank, C.clay, { w: 12, p: 0.75, angle: -4, register: 0.3 })
    tint(ink, [...line.map((p) => [p[0], p[1] + 12]), [top[top.length - 1][0] + 30, wl + 6], [top[0][0] - 30, wl + 6]], C.umber, { w: 10, p: 0.85, angle: 8, coverage: 0.9 })
    ink.wax(line.map((p) => [p[0], p[1] + 3]), { color: C.peach, w: 5, p: 0.85, hand: 0.5 })
    for (let i = 0; i < 12; i++) {
      const p = line[Math.floor(R() * line.length)]
      const y = lerp(p[1] + 10, wl, R())
      ink.wax([[p[0] - 14, y], [p[0] + 14, y + (R() - 0.5) * 3]], { color: R() < 0.75 ? C.bark : C.peach, w: 3.4, p: 0.55, hand: 0.5 })
    }
    for (let i = 0; i < 9; i++) {
      const p = line[Math.floor(R() * line.length)]
      const h = 6 + R() * 9
      ink.wax([[p[0], p[1] + 2], [p[0] + (R() - 0.5) * 4, p[1] - h]], { color: C.bark, w: 3.2, p: 0.9, hand: 0.3 })
      ink.pen([[p[0], p[1] + 2], [p[0] + (R() - 0.5) * 4, p[1] - h]], { ink: 'sepia', w: 1.8, p: 0.5, hand: 0.3 })
    }
    ink.pen(line.slice(1, line.length - 1), { ink: 'sepia', w: 2.3, p: 0.55, hand: 0.6 })
  })
  o.crocs.forEach((c, i) => croc(ink, rig, i, c[0], c[1], c[2]))
  ink.bind(rig.rigid('still'), () => {
    const x0 = o.top[0][0] - 90
    const x1 = o.top[o.top.length - 1][0] + 60
    const band = [[x0 + 50, wl], [x1 - 50, wl], [x1, wl + 14], [x1 - 50, wl + 30], [x0 + 50, wl + 30], [x0, wl + 14]]
    coat(ink, band, { color: C.lagoon, w: 10, angle: 2 })
    tint(ink, band, C.teal, { w: 10, p: 0.45, angle: -2, coverage: 0.7 })
    for (let i = 0; i < 16; i++) {
      const x = lerp(x0 + 30, x1 - 30, R())
      const y = wl + 2 + R() * 26
      ink.wax([[x - 18, y], [x + 18, y + (R() - 0.5) * 2]], { color: R.pick([C.mist, C.teal, C.teal, C.umber]), w: 4, p: 0.6, hand: 0.4 })
    }
    for (let i = 0; i < 5; i++) {
      const x = lerp(o.top[0][0], o.top[o.top.length - 1][0], (i + 0.5) / 5) + (R() - 0.5) * 30
      ink.wax([[x - 20, wl + 1], [x + 20, wl + 1 + (R() - 0.5) * 2]], { color: C.ivory, w: 3.4, p: 0.75, hand: 0.4 })
    }
  })
  return { ink, rig, layer }
}
