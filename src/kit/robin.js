import { C } from './palette.js'
import { rng, clamp, lerp, smooth } from '../engine/rng.js'
import { dense, ellipse, arc, offset } from '../engine/geom.js'
import { coat, tint, eye, blinkAt } from './beast.js'

export const OLIVE = '#7F6F47'

const BODY = [
  [-50, -60],
  [-58, -82],
  [-54, -106],
  [-40, -126],
  [-18, -140],
  [10, -140],
  [36, -124],
  [52, -102],
  [56, -80],
  [48, -58],
  [30, -44],
  [6, -38],
  [-18, -40],
  [-38, -48]
]
const BREAST = [
  [2, -126],
  [-6, -102],
  [-1, -80],
  [14, -64],
  [34, -57],
  [49, -66],
  [56, -84],
  [52, -104],
  [40, -122],
  [20, -132]
]
const BELLY = [
  [-8, -76],
  [10, -60],
  [32, -52],
  [48, -60],
  [44, -52],
  [30, -44],
  [6, -38],
  [-18, -40],
  [-38, -48],
  [-42, -62],
  [-26, -74]
]
const WING = [
  [-2, -120],
  [-28, -120],
  [-50, -100],
  [-60, -74],
  [-68, -50],
  [-50, -56],
  [-30, -64],
  [-12, -80],
  [2, -100]
]
const TAIL = [
  [-44, -70],
  [-58, -60],
  [-104, -35],
  [-110, -25],
  [-99, -22],
  [-52, -45],
  [-40, -54]
]
const FACE = [
  [52, -150],
  [44, -159],
  [30, -158],
  [15, -150],
  [5, -138],
  [3, -121],
  [15, -107],
  [38, -105],
  [52, -117],
  [55, -131],
  [54, -143]
]
const HEAD = [20, -138, 34]
const EYE = [31, -144]
const BEAK_U = [
  [52, -143.5],
  [63, -141.5],
  [76, -136],
  [63, -137.4],
  [52, -138.5]
]
const BEAK_L = [
  [52, -138.5],
  [63, -137.4],
  [74, -135.6],
  [62, -133.6],
  [52, -134]
]
const BEAK_TIP = [76, -136]

export function robin(ink, rig, o = {}) {
  const s = o.s ?? 1
  const [ox, oy] = o.at ?? [0, 0]
  const P = (p) => [ox + p[0] * s, oy + p[1] * s]
  const PP = (pts) => pts.map(P)
  const lw = clamp(2.5 * Math.sqrt(s), 2.2, 3)
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: 0.62, ...q })
  ink.boilPen = 0.5
  ink.boilWax = 0.26
  rig.bone('perch', { at: P([0, 0]) })
  rig.bone('body', { parent: 'perch', at: P([0, -44]) })
  rig.bone('puff', { parent: 'body', at: P([-2, -88]) })
  rig.bone('tail', { parent: 'body', at: P([-46, -58]) })
  rig.bone('wing', { parent: 'puff', at: P([-6, -116]) })
  rig.bone('head', { parent: 'puff', at: P([14, -124]) })
  rig.bone('beakU', { parent: 'head', at: P([52, -141]) })
  rig.bone('beakL', { parent: 'head', at: P([52, -136]) })
  const iPerch = rig.index.perch
  const iBody = rig.index.body
  const legBind = (hip, foot) => {
    const y0 = P(foot)[1]
    const y1 = P(hip)[1]
    return (x, y) => [iPerch, iBody, smooth(0.1, 1, clamp((y - y0) / (y1 - y0)))]
  }
  const leg = (hip, knee, foot, far) => {
    ink.bind(legBind(hip, foot), () => {
      ink.wax(PP([hip, knee, foot]), { color: far ? C.umber : C.clay, w: 3.6 * s, p: 1.1, hand: 0.3 })
      pen(PP([[hip[0] + 2.4, hip[1]], [knee[0] + 2.4, knee[1]], [foot[0] + 2.4, foot[1]]]), { ink: far ? 'sepia' : 'blue', p: 0.55, w: lw * 0.85 })
    })
    ink.bind(rig.rigid('perch'), () => {
      for (const [dx, dy, back] of [[13, 5, 0], [9, 8, 0], [3, 9, 0], [-9, 5, 1]]) {
        const toe = PP([foot, [foot[0] + dx * 0.6, foot[1] + (back ? 1 : 0.5)], [foot[0] + dx, foot[1] + dy]])
        ink.wax(toe, { color: far ? C.umber : C.clay, w: 2.8 * s, p: 1.1, hand: 0.2 })
        if (!far) pen(toe.map((p) => [p[0], p[1] - 1.2]), { p: 0.5, w: lw * 0.8, hand: 0.3 })
      }
    })
  }

  ink.bind(rig.rigid('tail'), () => {
    const tail = dense(PP(TAIL), true, 5)
    coat(ink, tail, { color: OLIVE, w: 7 * s, angle: -28 })
    tint(ink, tail, C.umber, { w: 5 * s, p: 0.7, angle: -30, coverage: 0.8 })
    ink.wax(PP([[-56, -52], [-100, -27]]), { color: C.bark, w: 3.4 * s, p: 0.8, hand: 0.3 })
    pen(PP([[-46, -70], [-58, -60], [-104, -35], [-110, -25], [-99, -22]]), { p: 0.6 })
    pen(PP([[-99, -22], [-52, -45]]), { p: 0.6 })
    pen(PP([[-60, -53], [-103, -30]]), { ink: 'sepia', p: 0.5, w: lw * 0.85 })
  })
  leg([-10, -42], [-9, -22], [-8, -1], true)
  ink.bind(rig.rigid('puff'), () => {
    const body = dense(PP(BODY), true, 6)
    coat(ink, body, { color: OLIVE, w: 15 * s, angle: 30 })
    tint(ink, dense(PP([[-50, -60], [-58, -82], [-54, -106], [-40, -126], [-18, -140], [-10, -120], [-30, -96], [-36, -70]]), true, 6), C.umber, { w: 9 * s, p: 0.55, angle: 60, coverage: 0.8 })
    const belly = dense(PP(BELLY), true, 6)
    coat(ink, belly, { color: C.ivory, w: 9 * s, angle: 8 })
    tint(ink, dense(PP([[-38, -50], [-18, -42], [6, -39], [30, -45], [20, -50], [-10, -52]]), true, 6), C.sand, { w: 6 * s, p: 0.7, angle: 4 })
    tint(ink, dense(PP([[-40, -62], [-26, -74], [-8, -76], [-10, -62], [-34, -52]]), true, 6), C.stone, { w: 6 * s, p: 0.5, angle: 40 })
    const breast = dense(PP(BREAST), true, 6)
    coat(ink, breast, { color: C.tangerine, w: 11 * s, angle: 62 })
    tint(ink, breast, C.scarlet, { w: 9 * s, p: 0.78, angle: 70, register: 0.1 })
    tint(ink, dense(PP([[28, -116], [46, -112], [54, -92], [50, -74], [36, -70], [30, -92]]), true, 6), C.scarlet, { w: 7 * s, p: 0.6, angle: 40, register: 0.1 })
    for (const [x, y, a] of [[4, -70, 2.3], [16, -60, 2.0], [30, -54, 1.7], [42, -58, 1.3], [-4, -84, 2.6]]) ink.wax(PP([[x, y], [x + Math.cos(a) * 9, y + Math.sin(a) * 9]]), { color: (x + y) % 2 ? C.tangerine : C.scarlet, w: 4.4 * s, p: 0.9, hand: 0.3 })
    ink.wax(PP([[-3, -124], [-12, -102], [-8, -80], [6, -62]]), { color: C.stone, w: 7.5 * s, p: 1.0, hand: 0.5 })
    ink.wax(PP([[-5, -112], [-11, -98], [-7, -80]]), { color: C.dusk, w: 4 * s, p: 0.45, hand: 0.5 })
    pen(dense(PP([[-50, -60], [-58, -82], [-54, -106], [-40, -126], [-22, -138]]), false, 6), { p: 0.64 })
    pen(dense(PP([[44, -118], [53, -102], [57, -82], [49, -59], [30, -44], [6, -37.5], [-18, -40], [-38, -48], [-48, -58]]), false, 6), { p: 0.64 })
    ink.hatch(dense(PP([[-36, -50], [-18, -42], [6, -39], [28, -45], [20, -52], [-10, -53], [-32, -56]]), true, 6), { angle: 24, gap: 5.5, p: 0.5, w: 2.1, ink: 'light', len: 18 })
    for (const [x, y] of [[10, -52], [24, -49], [-6, -50]]) pen(PP([[x - 3, y - 3], [x, y], [x + 3.4, y - 3]]), { ink: 'light', p: 0.7, w: 2.1, hand: 0.3 })
  })
  ink.bind(rig.rigid('wing'), () => {
    const wing = dense(PP(WING), true, 6)
    coat(ink, wing, { color: OLIVE, w: 10 * s, angle: 52 })
    tint(ink, wing, C.bark, { w: 7 * s, p: 0.5, angle: 50, coverage: 0.85 })
    ink.wax(PP([[-14, -110], [-40, -92], [-56, -66]]), { color: C.umber, w: 6 * s, p: 0.85, hand: 0.4 })
    ink.wax(PP([[-22, -86], [-34, -78], [-46, -68]]), { color: C.sand, w: 3 * s, p: 0.7, hand: 0.3 })
    pen(dense(PP([[-4, -90], [-14, -78], [-30, -64], [-50, -56], [-68, -50], [-62, -70]]), false, 6), { p: 0.55 })
    pen(PP([[-18, -92], [-38, -74], [-60, -56]]), { ink: 'sepia', p: 0.5, w: lw * 0.85 })
    pen(PP([[-26, -100], [-46, -82], [-62, -64]]), { ink: 'sepia', p: 0.45, w: lw * 0.85 })
    pen(PP([[-8, -84], [-24, -72], [-44, -62]]), { ink: 'blue', p: 0.4, w: lw * 0.85 })
  })
  leg([8, -43], [10, -22], [10, -1], false)
  ink.bind(rig.rigid('head'), () => {
    const [hx, hy, hr] = HEAD
    const head = ellipse(...P([hx, hy]), hr * s, hr * s * 0.97, 22)
    coat(ink, head, { color: OLIVE, w: 12 * s, angle: 24 })
    tint(ink, dense(PP([[38, -168], [20, -172], [0, -164], [-12, -146], [-10, -126], [2, -140], [16, -156]]), true, 6), C.umber, { w: 7 * s, p: 0.5, angle: 30, coverage: 0.8 })
    const face = dense(PP(FACE), true, 5)
    coat(ink, face, { color: C.tangerine, w: 9 * s, angle: 58 })
    tint(ink, face, C.scarlet, { w: 7.5 * s, p: 0.78, angle: 66, register: 0.1 })
    ink.wax(PP([[40, -163], [26, -162], [11, -153], [1, -139], [-1, -122]]), { color: C.stone, w: 6 * s, p: 1.0, hand: 0.5 })
    ink.wax(PP([[8, -152], [0, -138], [-1, -126]]), { color: C.dusk, w: 3.4 * s, p: 0.42, hand: 0.5 })
    pen(arc(...P([hx, hy]), (hr - 2.2) * s, Math.PI * 0.86, Math.PI * 1.96, 16, (hr - 2.2) * s * 0.97), { p: 0.64 })
    pen(arc(...P([hx, hy]), (hr - 1.5) * s, Math.PI * 0.06, Math.PI * 0.3, 5, (hr - 1.5) * s * 0.97), { p: 0.6 })
    for (const f of [[25, -131], [32, -128], [39, -131]]) ink.dot(...P(f), 0.9 * s + 0.5, { ink: 'night' })
  })
  ink.bind(rig.rigid('beakL'), () => {
    const b = PP(BEAK_L)
    coat(ink, b, { color: C.bark, w: 3.4 * s, angle: 8 })
    pen([b[0], b[4], b[3], b[2]], { ink: 'night', p: 0.75, w: lw * 0.8, hand: 0.3 })
  })
  ink.bind(rig.rigid('beakU'), () => {
    const b = PP(BEAK_U)
    coat(ink, b, { color: C.bark, w: 3.6 * s, angle: 12 })
    ink.wax([b[0], b[1]], { color: C.umber, w: 2.6 * s, p: 0.8, hand: 0.2 })
    pen([b[0], b[1], b[2]], { ink: 'night', p: 0.8, w: lw * 0.85, hand: 0.3 })
    pen([b[2], b[3], b[4]], { ink: 'night', p: 0.7, w: lw * 0.75, hand: 0.3 })
  })
  const look = eye(ink, rig, { at: P(EYE), r: 7.2 * s, squash: 1, white: C.ivory, skin: C.scarlet, pupilR: 0.8, dark: C.black, lw: lw * 0.85, range: 260, travel: 0.3 })
  const R = rng('robin', ox, oy)
  const phase = R() * 10

  function pose(t, q = {}) {
    const tt = t + phase
    const breathe = Math.sin(tt * 2.6)
    const puff = q.puff ?? 0
    rig.set('perch', { tx: (q.dx ?? 0) * s, ty: -(q.up ?? 0) * s })
    rig.set('body', { rot: q.lean ?? 0, ty: (q.crouch ?? 0) * 7 * s, sy: 1 - (q.crouch ?? 0) * 0.07 })
    rig.set('puff', { sx: 1 + 0.08 * puff + 0.008 * breathe, sy: 1 + 0.05 * puff + 0.014 * breathe })
    rig.set('head', { rot: (q.cock ?? 0) + (q.nod ?? 0), ty: -(q.stretch ?? 0) * 5 * s + puff * 2 * s })
    rig.set('beakU', { rot: -(q.beak ?? 0) * 0.22 })
    rig.set('beakL', { rot: (q.beak ?? 0) * 0.5 })
    rig.set('tail', { rot: (q.flick ?? 0) * 0.5 + 0.03 * Math.sin(tt * 1.7) - (q.lean ?? 0) * 0.6 })
    rig.set('wing', { rot: (q.flutter ?? 0) * -0.3 + puff * -0.06 })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 3.1, phase)))
    rig.solve()
    if (q.look) {
      const h = rig.point('head', P(EYE))
      look.look(q.look[0] - h[0], q.look[1] - h[1])
    }
  }

  return { pose, P, beak: () => rig.point('beakU', P(BEAK_TIP)), eyeAt: () => rig.point('head', P(EYE)) }
}

const REX = [
  [110, -156.5],
  [111.5, -169],
  [100, -177.5],
  [83, -176],
  [68, -186.5],
  [51, -191],
  [34, -187],
  [22, -174],
  [17, -157],
  [7, -138],
  [-8, -114],
  [-22, -90],
  [-34, -70],
  [-54, -58],
  [-80, -44],
  [-104, -30],
  [-124, -18],
  [-134, -10],
  [-122, -9],
  [-100, -16],
  [-78, -24],
  [-58, -30],
  [-44, -34],
  [-30, -38],
  [-20, -30],
  [-5, -26],
  [-13, -17],
  [-8, -9],
  [-2, -1],
  [10, 0],
  [34, 0],
  [40, -3],
  [30, -7],
  [16, -8],
  [6, -13],
  [14, -22],
  [28, -30],
  [34, -42],
  [30, -52],
  [40, -60],
  [50, -76],
  [54, -94],
  [50, -110],
  [44, -124],
  [41, -136],
  [44, -146],
  [64, -149],
  [87, -151.5],
  [108, -153]
]
const REX_JAW = [
  [42, -145.5],
  [64, -146.5],
  [87, -148.5],
  [104, -150.5],
  [108, -144],
  [97, -136],
  [74, -130],
  [53, -127.5],
  [41, -135]
]
const REX_FAR = [
  [36, -42],
  [32, -27],
  [24, -17],
  [30, -9],
  [36, -1],
  [48, 0],
  [72, 0],
  [78, -3],
  [68, -7],
  [54, -8],
  [44, -13],
  [52, -22],
  [62, -30],
  [60, -42],
  [48, -52]
]

export function rexShadow(ink, rig, o = {}) {
  const s = o.s ?? 1
  const [ox, oy] = o.at ?? [0, 0]
  const P = (p) => [ox + p[0] * s, oy + p[1] * s]
  const PP = (pts) => pts.map(P)
  const color = o.color ?? C.slate
  const tone = o.tone ?? C.dusk
  rig.bone('sPerch', { at: P([0, 0]) })
  rig.bone('sBody', { parent: 'sPerch', at: P([-6, -46]) })
  rig.bone('sHead', { parent: 'sBody', at: P([26, -150]) })
  rig.bone('sJaw', { parent: 'sHead', at: P([44, -147]) })
  rig.bone('sTail0', { parent: 'sBody', at: P([-42, -52]) })
  rig.bone('sTail1', { parent: 'sTail0', at: P([-86, -32]) })
  rig.bone('sArm', { parent: 'sBody', at: P([50, -106]) })
  const I = rig.index
  const bind = (x, y) => {
    const lx = (x - ox) / s
    const ly = (y - oy) / s
    if (ly > -33 && lx > -36) return [I.sBody, I.sPerch, smooth(-33, -10, ly)]
    const hu = ((lx - 18) * 16 + (ly + 130) * -30) / 1156
    if (hu > 0.3) return [I.sBody, I.sHead, smooth(0.3, 0.8, hu)]
    const tu = ((lx + 40) * -96 + (ly + 52) * 42) / 10980
    if (tu > 0.52) return [I.sTail0, I.sTail1, smooth(0.52, 0.74, tu)]
    if (tu > 0.02) return [I.sBody, I.sTail0, smooth(0.02, 0.3, tu)]
    return [I.sBody, I.sBody, 0]
  }
  const fill = (pts, q = {}) => {
    const poly = dense(PP(pts), true, 4)
    ink.wax(offset(poly, 2.6, true), { closed: true, color, w: 5.5, p: (q.p ?? 0.58) * 0.9, hand: 0.5, boil: 0.2 })
    ink.scribble(poly, { color, w: 8.5, p: q.p ?? 0.58, gap: 5.6, angle: -52, register: 0, inset: 0.36, rows: 40, boil: 0.2 })
    ink.scribble(poly, { color: tone, w: 7, p: 0.26, gap: 8, angle: 24, register: 0.1, inset: 0.4, rows: 30, boil: 0.2 })
    ink.hatch(poly, { angle: -52, gap: 6.6, p: q.hp ?? 0.32, w: 2.1, ink: 'blue', len: 44, boil: 0.35, coverage: 0.9 })
  }
  ink.bind(rig.rigid('sPerch'), () => fill(REX_FAR, { p: 0.5, hp: 0.28 }))
  ink.bind(bind, () => fill(REX))
  ink.bind(rig.rigid('sJaw'), () => {
    fill(REX_JAW)
    for (let i = 0; i < 5; i++) {
      const x = 60 + i * 8.6
      ink.pen(PP([[x, -146.6 - i * 0.5], [x + 1.6, -151 - i * 0.5]]), { ink: 'blue', w: 2.1, p: 0.45, hand: 0 })
    }
  })
  ink.bind(rig.rigid('sHead'), () => {
    for (let i = 0; i < 6; i++) {
      const x = 56 + i * 8.6
      ink.pen(PP([[x, -149.4 - i * 0.4], [x + 1.4, -144.6 - i * 0.4]]), { ink: 'blue', w: 2.1, p: 0.45, hand: 0 })
    }
  })
  ink.bind(rig.rigid('sArm'), () => {
    for (const [dx, dy, p] of [[6, 5, 0.55], [0, 0, 0.8]]) {
      ink.wax(PP([[49 + dx, -107 + dy], [61 + dx, -94 + dy]]), { color, w: 6.5, p, hand: 0.2 })
      ink.wax(PP([[61 + dx, -94 + dy], [72 + dx, -98 + dy]]), { color, w: 5, p, hand: 0.2 })
      ink.pen(PP([[71 + dx, -98.5 + dy], [78 + dx, -104 + dy]]), { ink: 'blue', w: 2.2, p: 0.5, hand: 0 })
      ink.pen(PP([[71 + dx, -97 + dy], [79 + dx, -96 + dy]]), { ink: 'blue', w: 2.2, p: 0.5, hand: 0 })
    }
  })

  function pose(q = {}) {
    rig.set('sPerch', { tx: (q.dx ?? 0) * s, ty: -(q.up ?? 0) * s })
    rig.set('sBody', { rot: q.lean ?? 0, ty: (q.crouch ?? 0) * 7 * s, sy: 1 - (q.crouch ?? 0) * 0.07 })
    rig.set('sHead', { rot: (q.cock ?? 0) + (q.nod ?? 0), ty: -(q.stretch ?? 0) * 5 * s })
    rig.set('sJaw', { rot: 0.2 + (q.beak ?? 0) * 0.46 })
    rig.set('sTail0', { rot: (q.flick ?? 0) * 0.3 - (q.lean ?? 0) * 0.5 })
    rig.set('sTail1', { rot: (q.flick ?? 0) * 0.35 + 0.04 * Math.sin((q.t ?? 0) * 1.7) })
    rig.set('sArm', { rot: 0.12 * Math.sin((q.t ?? 0) * 2.3) - (q.flutter ?? 0) * 0.5 })
  }

  return { pose, P }
}

export function robinAct(t, f = 0, o = {}) {
  const tt = Math.floor(t * 12) / 12
  const beat = 1.25
  const i = Math.floor(tt / beat)
  const u = (tt - i * beat) / beat
  const headAt = (n) => {
    const r = rng('robin-head', n)
    return [(r() - 0.5) * 0.46, (r() - 0.5) * 0.16]
  }
  const a = headAt(i - 1)
  const b = headAt(i)
  const e = smooth(0, 0.16, u)
  let cock = lerp(a[0], b[0], e)
  let nod = lerp(a[1], b[1], e)
  const fl = (tt % 3.7) / 3.7
  let flick = fl > 0.5 && fl < 0.58 ? Math.sin(((fl - 0.5) / 0.08) * Math.PI) : 0
  const hopT = 9.5
  const hk = Math.floor((tt + 4) / hopT)
  const hu = (tt + 4 - hk * hopT) / hopT
  const from = hk % 2 ? 18 : 0
  const to = hk % 2 ? 0 : 18
  const air = clamp((hu - 0.62) / 0.045)
  const dx = hu < 0.62 ? from : lerp(from, to, air)
  let up = hu > 0.62 && air < 1 ? Math.sin(air * Math.PI) * 15 : 0
  let crouch = smooth(0.585, 0.62, hu) * (1 - smooth(0.62, 0.63, hu)) + smooth(0.66, 0.67, hu) * (1 - smooth(0.67, 0.71, hu)) * 0.7
  let flutter = hu > 0.62 && air < 1 ? Math.sin(air * Math.PI) : 0
  const su = ((tt + 9) % 13) / 13
  let sing = su > 0.2 && su < 0.38 ? 1 : 0
  let beak = sing ? 0.45 + 0.55 * (Math.floor(tt * 12) % 3 === 0 ? 0.2 : 1) : 0
  const pu = ((tt + 2) % 11) / 11
  let puff = smooth(0.74, 0.78, pu) * (1 - smooth(0.9, 0.95, pu))
  let stretch = 0
  let blink = 0
  let lean = 0.03 * Math.sin(tt * 0.7)
  if (sing) {
    cock = -0.3 + 0.04 * Math.sin(tt * 9)
    nod = 0
    stretch = 1
    puff = Math.max(puff, 0.5)
  }
  const sk = (tt + 10.2) % 23
  const sn = sk < 1.4 && !sing ? sk / 1.4 : -1
  let sneezed = -1
  if (sn >= 0) {
    nod = 0
    if (sn < 0.5) {
      const k = smooth(0, 1, sn / 0.5)
      cock = lerp(cock, -0.42, k)
      puff = Math.max(puff, 0.8 * k)
      blink = k
      beak = 0.25 * k
      stretch = 0.6 * k
    } else if (sn < 0.62) {
      const k = (sn - 0.5) / 0.12
      cock = lerp(-0.42, 0.55, k)
      crouch = k
      beak = 1
      blink = 1
      lean = 0.12 * k
      puff = 0.8 * (1 - k)
    } else {
      const k = (sn - 0.62) / 0.38
      cock = lerp(0.55, cock, smooth(0, 1, k))
      crouch = 1 - k
      beak = 0.6 * (1 - k)
      blink = 1 - k
      lean = 0.12 * (1 - k)
      flick = Math.max(flick, Math.sin(Math.min(1, k * 2.5) * Math.PI))
    }
  }
  if (sk >= 0.7 && sk < 3.6 && !sing) sneezed = sk - 0.7
  const st = o.startle ?? -1
  if (st >= 0 && st < 0.9) {
    const k = clamp(st / 0.42)
    up = Math.max(up, Math.sin(k * Math.PI) * 22)
    flutter = Math.max(flutter, Math.sin(k * Math.PI))
    beak = Math.max(beak, st < 0.5 ? 0.8 : 0)
    puff = Math.max(puff, 1 - st / 0.9)
    crouch = st > 0.42 ? Math.max(crouch, 0.8 * (1 - (st - 0.42) / 0.48)) : crouch
  }
  const att = smooth(0.012, 0.11, f)
  if (att > 0) {
    cock = lerp(cock, 0.5 + 0.05 * Math.sin(tt * 2.2), att)
    nod = lerp(nod, 0, att)
    lean = lerp(lean, 0.2, att)
    beak *= 1 - att
    sing = att > 0.3 ? 0 : sing
    stretch = lerp(stretch, 0.6, att)
    puff *= 1 - att
    up *= 1 - att
    crouch = lerp(crouch, 0.3, att)
    flick *= 1 - att
    blink *= 1 - att
    sneezed = att > 0.3 ? -1 : sneezed
  }
  return { t: tt, dx, up, crouch, lean, cock, nod, beak, flick, puff, stretch, flutter, sing, att, blink, sneezed }
}
