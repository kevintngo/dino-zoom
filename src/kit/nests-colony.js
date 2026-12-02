import { C } from './palette.js'
import { rng, clamp, lerp, TAU } from '../engine/rng.js'
import { ellipse } from '../engine/geom.js'
import { tube, coat, tint } from './beast.js'
import { pterosaur } from './kings-pterosaur.js'

const BODY = [
  [-60, -26, 0.8, 0.8],
  [-42, -28, 3, 3.6],
  [-24, -31, 6.4, 7.4],
  [-6, -34, 10.5, 13.5],
  [10, -32, 10.5, 14.5],
  [24, -27, 7.5, 9]
]
const NECK = [
  [22, -28, 6, 6],
  [30, -32, 4.4, 4.4],
  [36, -33, 3.8, 3.8],
  [41, -31, 3.4, 3.4]
]
const HEAD = [
  [39, -35],
  [44, -37],
  [49, -35],
  [55, -31],
  [58, -28],
  [56, -26],
  [47, -27],
  [40, -29]
]

export function colony(S, name, list, o = {}) {
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 0.6, draw: o.draw })
  ink.boilPen = 0.4
  ink.boilWax = 0.2
  const colors = { base: C.peach, back: C.moss, dark: C.umber, light: C.butter, ...(o.colors ?? {}) }
  const animals = list.map((a, i) => {
    const s = a.s ?? 1
    const P = (p) => [p[0] * s, p[1] * s]
    const PP = (pts) => pts.map(P)
    const body = `b${i}`
    const neck = `n${i}`
    const hind = `h${i}`
    const fore = `f${i}`
    rig.bone(body, { at: P([0, -30]) })
    rig.bone(neck, { parent: body, at: P([22, -28]) })
    rig.bone(hind, { parent: body, at: P([0, -26]) })
    rig.bone(fore, { parent: body, at: P([20, -22]) })
    const lw = clamp(2.2 * Math.sqrt(s), 2, 2.6)
    const detail = s > 0.9
    const leg = (bone, pts, w, col) => ink.bind(rig.rigid(bone), () => {
      ink.wax(PP(pts), { color: col, w: w * s, p: 1.1, hand: 0.3 })
      if (detail) ink.pen(PP(pts), { ink: 'blue', w: lw * 0.9, p: 0.4, hand: 0.3 })
    })
    rig.bone(`${hind}x`, { parent: body, at: P([4, -26]) })
    rig.bone(`${fore}x`, { parent: body, at: P([24, -22]) })
    leg(`${hind}x`, [[4, -26], [10, -14], [4, -3], [8, 0]], 7, colors.dark)
    leg(`${fore}x`, [[24, -22], [22, -10], [25, 0]], 4.2, colors.dark)
    ink.bind(rig.rigid(body), () => {
      const sh = ellipse(...P([6, 1]), 40 * s, 3.5 * s, 12)
      ink.scribble(sh, { color: C.umber, w: Math.max(4, 6 * s), p: 0.45, angle: 2, register: 0.2 })
    })
    const T = tube(BODY.map((p) => [...P(p), p[2] * s, p[3] * s]), { step: 3, capStart: false })
    ink.bind(rig.rigid(body), () => {
      const ww = Math.max(3.6, 5 * s)
      coat(ink, T.poly, { color: colors.back, w: ww, angle: 12, inset: 0 })
      tint(ink, T.back, C.deep, { w: ww * 0.8, p: 0.45, angle: -20, register: 0, coverage: 0.8 })
      tint(ink, T.cut(0.35, 1).belly, colors.base, { w: ww * 0.8, p: 0.85, angle: 6, register: 0.1 })
      for (let k = 0; k < 4; k++) {
        const q = T.pointAt(0.3 + k * 0.14, -1)
        const r = T.pointAt(0.31 + k * 0.14, 0)
        ink.wax([[q[0], q[1]], [r[0], r[1]]], { color: colors.dark, w: Math.max(2.4, 3 * s), p: 0.8, hand: 0.3 })
      }
      ink.wax(T.top.filter((_, k) => k % 2 === 0 && k > 4).map((p) => [p[0], p[1] + 1.6 * s]), { color: colors.light, w: Math.max(2, 2.4 * s), p: 0.9, hand: 0.3 })
      ink.pen(T.top, { ink: detail ? 'blue' : 'light', w: lw, p: detail ? 0.55 : 0.6 })
      if (detail) ink.pen(T.bot, { ink: 'blue', w: lw, p: 0.4 })
    })
    leg(hind, [[0, -26], [6, -14], [0, -3], [4, 0]], 8, colors.back)
    leg(fore, [[20, -22], [18, -10], [21, 0]], 4.6, colors.back)
    const N = tube(NECK.map((p) => [...P(p), p[2] * s, p[3] * s]), { step: 2, capStart: false, capEnd: false })
    ink.bind(rig.rigid(neck), () => {
      const ww = Math.max(3, 3.6 * s)
      coat(ink, N.poly, { color: colors.back, w: ww, angle: 50, inset: 0 })
      const h = PP(HEAD)
      coat(ink, h, { color: colors.base, w: ww, angle: 10, inset: 0 })
      tint(ink, h.slice(0, 4).concat([[h[3][0] - 6 * s, h[3][1] + 2 * s]]), colors.back, { w: Math.max(2.4, 3 * s), p: 0.9, register: 0 })
      ink.wax(PP([[53, -30], [58, -28], [56, -26]]), { color: C.sand, w: Math.max(2.2, 2.6 * s), p: 1, hand: 0 })
      ink.pen([...h, h[0]], { ink: 'blue', w: lw, p: detail ? 0.55 : 0.45 })
      ink.dot(...P([45, -33]), Math.max(0.9, 1.1 * s), { ink: 'night' })
      if (a.food) {
        for (const [ang, len] of [[1.9, 12], [1.3, 14], [2.5, 10], [0.8, 9]]) {
          const m = P([52, -27])
          const tip = [m[0] + Math.cos(ang) * len * s, m[1] + Math.sin(ang) * len * s]
          ink.wax([m, [lerp(m[0], tip[0], 0.5) + 1, lerp(m[1], tip[1], 0.5)], tip], { color: C.leaf, w: Math.max(2.4, 3 * s), p: 1, hand: 0.3 })
        }
        ink.dot(...P([52, -24]), Math.max(1.4, 1.8 * s), { tool: 'wax', color: C.rose, p: 1 })
      }
    })
    return { ...a, i, s, body, neck, hind, fore, phase: rng(name, i)() * 10 }
  })

  function pose(t) {
    for (const a of animals) {
      const tt = t + a.phase
      let x = a.x
      const sp = a.walk ?? 0
      let stride = 0
      if (sp) {
        const span = a.span ?? 1700
        x = ((((a.x + sp * t + span / 2) % span) + span) % span) - span / 2
        stride = Math.sin(tt * (a.cadence ?? 3.2))
      }
      const dir = a.flip ? -1 : 1
      const off = [x - a.x, 0]
      const bob = sp ? Math.abs(Math.cos(tt * (a.cadence ?? 3.2))) * 1.2 * a.s : 0
      const peck = a.peck ? Math.max(0, Math.sin(tt * 1.1)) : 0
      rig.set(a.body, { tx: 0, ty: 0, rot: 0, sx: 1, sy: 1 })
      const placeBone = (name, extra = {}) => rig.set(name, extra)
      const pivot = rig.get(a.body)
      pivot.tx = off[0] * 1 + a.x
      pivot.ty = a.y - bob
      pivot.sx = dir
      pivot.rot = 0.01 * Math.sin(tt * 1.3)
      placeBone(a.neck, { rot: peck * 0.9 + (sp ? 0.05 * Math.sin(tt * 3.2) : 0.04 * Math.sin(tt * 0.9)) })
      placeBone(a.hind, { rot: stride * 0.35 })
      placeBone(`${a.hind}x`, { rot: -stride * 0.35 })
      placeBone(a.fore, { rot: -stride * 0.3 })
      placeBone(`${a.fore}x`, { rot: stride * 0.3 })
    }
  }

  return { ink, rig, layer, pose, animals }
}

export function stalker(S, name, o = {}) {
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 0.6, draw: o.draw })
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  ink.boilPen = 0.45
  rig.bone('walker', { parent: null, at: [0, 0] })
  rig.bone('body', { parent: 'walker', at: P([0, -48]) })
  rig.bone('neck', { parent: 'body', at: P([6, -56]) })
  rig.bone('head', { parent: 'neck', at: P([24, -112]) })
  rig.bone('armN', { parent: 'body', at: P([4, -50]) })
  rig.bone('armF', { parent: 'body', at: P([8, -50]) })
  rig.bone('legN', { parent: 'body', at: P([-12, -44]) })
  rig.bone('legF', { parent: 'body', at: P([-8, -44]) })
  const lw = 2.2
  const pen = (pts, q = {}) => ink.pen(PP(pts), { ink: 'blue', w: lw, p: 0.55, ...q })
  const limbOf = (bone, pts, w, col) => ink.bind(rig.rigid(bone), () => {
    ink.wax(PP(pts), { color: col, w: w * s, p: 1.1, hand: 0.2 })
    pen(pts, { p: 0.45 })
  })
  ink.bind(rig.rigid('body'), () => {
    const sh = ellipse(...P([4, 2]), 34 * s, 3 * s, 10)
    ink.scribble(sh, { color: C.umber, w: 5 * s, p: 0.45, angle: 2, register: 0.2 })
  })
  limbOf('armF', [[8, -50], [22, -30], [24, 0]], 3.4, C.slate)
  limbOf('legF', [[-8, -44], [-12, -24], [-8, 0]], 3, C.slate)
  ink.bind(rig.rigid('body'), () => {
    const b = PP([[-20, -42], [-14, -56], [4, -63], [16, -58], [14, -44], [-6, -36]])
    ink.scribble(b, { color: C.stone, w: 5 * s, p: 1.15, gap: 2.4 * s, angle: 20, register: 0, inset: 0.3, rows: 20 })
    tint(ink, b, C.slate, { w: 4 * s, p: 0.7, coverage: 0.8, register: 0 })
    ink.wax(PP([[-6, -56], [16, -58], [26, -46], [24, -36]]), { color: C.navy, w: 5 * s, p: 1, hand: 0.3 })
    ink.pen([...b, b[0]], { ink: 'blue', w: lw, p: 0.55 })
  })
  limbOf('legN', [[-12, -44], [-16, -24], [-12, 0]], 3.4, C.stone)
  limbOf('armN', [[4, -50], [18, -30], [20, 0]], 4, C.stone)
  ink.bind(rig.rigid('neck'), () => {
    ink.wax(PP([[6, -56], [14, -86], [24, -112]]), { color: C.ivory, w: 8 * s, p: 1.15, hand: 0.3 })
    ink.wax(PP([[9, -58], [16, -86], [25, -110]]), { color: C.stone, w: 3 * s, p: 0.8, hand: 0.3 })
    pen([[3, -56], [11, -86], [21, -112]])
    pen([[10, -56], [17, -86], [27, -111]], { p: 0.4 })
  })
  ink.bind(rig.rigid('head'), () => {
    const h = PP([[18, -112], [24, -122], [34, -120], [72, -104], [34, -110], [24, -106]])
    coat(ink, h, { color: C.ivory, w: 3.4 * s, angle: 10, inset: 0 })
    ink.wax(PP([[34, -119], [70, -104]]), { color: C.sand, w: 3 * s, p: 1, hand: 0 })
    ink.wax(PP([[22, -121], [14, -134], [10, -140]]), { color: C.tangerine, w: 4 * s, p: 1.1, hand: 0.2 })
    ink.pen([...h, h[0]], { ink: 'blue', w: lw, p: 0.6 })
    ink.dot(...P([27, -116]), 1.2, { ink: 'night' })
  })
  const st = { x: o.x ?? 0, y: o.y ?? 0 }
  const flyers = (o.flyers ?? []).map((f, i) => {
    rig.bone(`air${i}`, { parent: null, at: [0, 0] })
    return pterosaur(ink, rig, `f${i}`, { ...f, color: C.slate, dark: C.dusk, rim: C.butter, crest: C.tangerine })
  })
  function pose(t) {
    for (const f of flyers) f.fly(t)
    const cyc = (t % 9) / 9
    const walking = cyc < 0.55
    const u = walking ? cyc / 0.55 : 1
    const sway = Math.sin(u * Math.PI)
    const dir = Math.floor(t / 9) % 2 === 0 ? 1 : -1
    const base = o.x ?? 0
    const travel = o.travel ?? 60
    const k = Math.floor(t / 9)
    const from = k % 2 === 0 ? -travel / 2 : travel / 2
    const x = base + from + dir * travel * (walking ? u : 1)
    rig.set('walker', { tx: x, ty: o.y ?? 0, sx: dir < 0 ? -1 : 1 })
    const step = walking ? Math.sin(t * 6) : 0
    rig.set('body', { ty: walking ? -Math.abs(step) * 1.2 : 0, rot: 0.02 * step })
    rig.set('legN', { rot: step * 0.25 })
    rig.set('legF', { rot: -step * 0.25 })
    rig.set('armN', { rot: -step * 0.2 })
    rig.set('armF', { rot: step * 0.2 })
    const peck = walking ? 0 : Math.max(0, Math.sin((cyc - 0.55) / 0.45 * Math.PI * 3))
    rig.set('neck', { rot: peck * 0.9 + 0.05 * Math.sin(t * 1.4) })
    rig.set('head', { rot: peck * 0.5 })
    st.x = x
  }
  return { ink, rig, layer, pose, state: st }
}

export function brooder(ink, rig, o = {}) {
  const s = o.s ?? 1
  const [x0, y0] = o.at
  const flip = o.flip ? -1 : 1
  const P = (p) => [x0 + p[0] * s * flip, y0 + p[1] * s]
  const PP = (pts) => pts.map(P)
  rig.bone('brStill', { parent: null, at: [0, 0] })
  rig.bone('brNeck', { parent: null, at: P([30, -26]) })
  rig.bone('brKids', { parent: null, at: P([-20, -8]) })
  const lw = 2.3
  const pen = (pts, q = {}) => ink.pen(PP(pts), { ink: 'blue', w: lw, p: 0.58, ...q })
  ink.bind(rig.rigid('brStill'), () => {
    o.under?.(ink)
    const body = PP([[-74, -6], [-66, -24], [-40, -40], [-6, -46], [24, -40], [40, -24], [36, -6], [0, 2], [-40, 2]])
    coat(ink, body, { color: C.moss, w: 9 * s, angle: 12 })
    tint(ink, PP([[-66, -22], [-40, -40], [-6, -46], [24, -40], [10, -32], [-30, -28]]), C.deep, { w: 7 * s, p: 0.5, angle: -20, register: 0 })
    tint(ink, PP([[10, -16], [36, -14], [36, -6], [10, -4]]), C.peach, { w: 6 * s, p: 0.7, register: 0 })
    for (const xx of [-50, -30, -10, 10]) ink.wax(PP([[xx, -40 - (xx > -40 && xx < 20 ? 5 : 0)], [xx + 3, -26]]), { color: C.umber, w: 5 * s, p: 0.8, hand: 0.4 })
    ink.wax(PP([[-60, -26], [-36, -40], [-6, -45], [18, -40]]).map((q) => [q[0], q[1] + 3]), { color: C.butter, w: 3.6 * s, p: 0.8, hand: 0.4 })
    ink.wax(PP([[-74, -6], [-96, -2], [-118, 2]]), { color: C.moss, w: 9 * s, p: 1.1, hand: 0.4 })
    pen([[-118, 2], [-96, -4], [-74, -10], [-66, -24], [-40, -40], [-6, -46], [24, -40], [40, -24]])
    pen([[-44, -12], [-30, -4], [-12, -6]], { p: 0.42 })
    o.lip?.(ink)
  })
  ink.bind(rig.rigid('brKids'), () => {
    for (const [dx, sc] of [[-34, 1], [-8, 0.9]]) {
      const H = (p) => P([dx + p[0] * sc, p[1] * sc])
      const head = [[-6, 0], [-8, -12], [-2, -20], [8, -22], [16, -18], [22, -12], [20, -6], [8, -4], [0, 0]].map(H)
      coat(ink, head, { color: C.sand, w: 4 * s, angle: 20, inset: 0 })
      tint(ink, [[-8, -12], [-2, -20], [8, -22], [14, -18], [4, -14]].map(H), C.moss, { w: 3.6 * s, p: 0.85, register: 0 })
      ink.pen([...head, head[0]], { ink: 'blue', w: 2.1, p: 0.6 })
      ink.dot(...H([6, -13]), 2.6 * s, { tool: 'wax', color: '#FFFDF5', p: 1.1 })
      ink.dot(...H([7, -13]), 1.4 * s, { ink: 'night' })
      for (const f of [[1, -7], [4, -6], [7, -7]]) ink.dot(...H(f), 0.7, { ink: 'blue', p: 0.8 })
    }
  })
  ink.bind(rig.rigid('brNeck'), () => {
    const neck = PP([[12, -34], [26, -58], [40, -76], [60, -80], [64, -64], [50, -44], [40, -22]])
    coat(ink, neck, { color: C.moss, w: 7 * s, angle: 60, inset: 0 })
    tint(ink, PP([[40, -30], [50, -50], [60, -66], [46, -48]]), C.peach, { w: 5 * s, p: 0.7, register: 0 })
    const head = PP([[38, -80], [50, -90], [60, -92], [64, -99], [69, -90], [86, -84], [102, -78], [105, -68], [94, -64], [72, -64], [54, -66], [40, -70]])
    coat(ink, head, { color: C.peach, w: 5 * s, angle: 10, inset: 0 })
    tint(ink, PP([[40, -80], [50, -90], [64, -96], [86, -84], [70, -80], [52, -78]]), C.moss, { w: 4.4 * s, p: 0.9, register: 0 })
    const bill = PP([[88, -83], [102, -78], [105, -68], [94, -64], [88, -72]])
    coat(ink, bill, { color: C.ivory, w: 3.4 * s, angle: 60, inset: 0 })
    ink.pen([...head, head[0]], { ink: 'blue', w: lw, p: 0.6 })
    pen([[12, -34], [26, -58], [40, -75]])
    pen([[40, -22], [50, -44], [60, -64]], { p: 0.48 })
    pen([[88, -83], [87, -72], [90, -65]], { p: 0.42, w: 2 })
    ink.dot(...P([56, -82]), 3 * s, { tool: 'wax', color: '#FFFDF5', p: 1.1 })
    ink.dot(...P([57, -82]), 1.6 * s, { ink: 'night' })
    pen([[51, -86], [56, -87], [61, -85]], { p: 0.5, w: 2 })
  })
  return {
    pose(t) {
      const look = Math.sin(t * 0.45) * 0.12 + Math.max(0, Math.sin(t * 0.9 + 1)) * 0.06
      rig.set('brNeck', { rot: flip * (look - 0.04) })
      const pop = Math.max(0, Math.sin(t * 0.7 + 2))
      rig.set('brKids', { ty: (1 - pop) * 10 * s })
    }
  }
}
