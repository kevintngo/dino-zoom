import { C } from './palette.js'
import { rng, clamp } from '../engine/rng.js'
import { dense, ellipse, arc } from '../engine/geom.js'
import { tube, coat, tint, stripes, eye, blinkAt, spineRig, legRig, wave } from './beast.js'

const KINDS = {
  adult: {
    spine: [
      [-262, -124, 1.5, 1.5],
      [-220, -130, 6, 7],
      [-176, -137, 11, 13],
      [-128, -145, 18, 21],
      [-78, -153, 26, 31],
      [-24, -159, 34, 44],
      [36, -155, 37, 56],
      [92, -142, 32, 50],
      [130, -129, 24, 32],
      [160, -126, 18, 21],
      [188, -130, 15, 16],
      [210, -138, 13.5, 13.5]
    ],
    hip: 5,
    neck: 3,
    skull: [
      [200, -151],
      [218, -161],
      [240, -161],
      [262, -154],
      [280, -143],
      [294, -131],
      [300, -119],
      [296, -111],
      [282, -111],
      [262, -114],
      [238, -119],
      [214, -127],
      [202, -137]
    ],
    brow: [
      [202, -150],
      [218, -161],
      [240, -161],
      [262, -154],
      [280, -143],
      [262, -141],
      [240, -144],
      [220, -142]
    ],
    beak: [
      [284, -140],
      [295, -130],
      [301, -118],
      [297, -110],
      [287, -111],
      [290, -126]
    ],
    jaw: [
      [206, -129],
      [230, -119],
      [258, -113],
      [284, -110],
      [292, -104],
      [276, -98],
      [246, -101],
      [220, -109]
    ],
    jawAt: [208, -127],
    mouth: [
      [297, -111],
      [282, -112],
      [262, -115],
      [242, -119],
      [226, -123]
    ],
    nostril: [272, -138, 6, 3.4],
    eye: [233, -146],
    eyeR: 7.5,
    cheek: [236, -128],
    tip: [297, -112],
    hind: { joints: [[-22, -136], [16, -88], [-14, -30], [12, -3]], radii: [33, 23, 12.5, 10] },
    fore: { joints: [[104, -118], [94, -72], [110, -24], [120, -4]], radii: [23, 16.5, 12, 10.5] },
    farLeg: [20, -5],
    graze: [0.3, 0.26, 0.2, -0.36],
    stripes: 11,
    spike: 50
  },
  young: {
    spine: [
      [-144, -114, 1.5, 1.5],
      [-116, -117, 5, 6],
      [-88, -121, 10, 12],
      [-56, -126, 17, 20],
      [-18, -130, 26, 34],
      [30, -126, 29, 41],
      [70, -116, 25, 36],
      [98, -109, 18, 23],
      [118, -109, 14, 15],
      [136, -117, 12.5, 12.5]
    ],
    hip: 4,
    neck: 3,
    skull: [
      [128, -128],
      [140, -145],
      [160, -152],
      [180, -149],
      [196, -140],
      [208, -128],
      [214, -116],
      [211, -108],
      [200, -106],
      [184, -107],
      [164, -110],
      [144, -114],
      [132, -120]
    ],
    brow: [
      [130, -128],
      [140, -145],
      [160, -152],
      [180, -149],
      [194, -141],
      [178, -140],
      [160, -145],
      [144, -138]
    ],
    beak: [
      [200, -137],
      [209, -127],
      [214, -116],
      [211, -108],
      [203, -109],
      [205, -124]
    ],
    jaw: [
      [136, -116],
      [156, -110],
      [180, -106],
      [204, -104],
      [206, -97],
      [188, -93],
      [164, -95],
      [146, -102]
    ],
    jawAt: [138, -113],
    mouth: [
      [211, -108],
      [198, -107],
      [180, -108],
      [164, -111]
    ],
    nostril: [197, -128, 4, 2.8],
    eye: [160, -134],
    eyeR: 10.5,
    cheek: [156, -119],
    freckles: [
      [148, -120],
      [155, -117.5],
      [162, -119.5]
    ],
    tip: [212, -110],
    hind: { joints: [[-16, -112], [10, -70], [-10, -26], [10, -3]], radii: [27, 19.5, 12.5, 10.5] },
    fore: { joints: [[80, -98], [74, -60], [86, -20], [95, -3]], radii: [17, 14, 11, 9.5] },
    farLeg: [15, -4],
    graze: [0.38, 0.32, -0.3],
    stripes: 8,
    spike: 32
  }
}

const TAGS = ['hindF', 'foreF', 'hindN', 'foreN']

function cone(c, ang, len, half, bend = 0.1) {
  const d = [Math.cos(ang), Math.sin(ang)]
  const n = [-d[1], d[0]]
  const at = (t, v) => {
    const w = half * (1 - t) * (1 - 0.15 * t)
    const side = bend * len * t * t
    return [c[0] + d[0] * len * t + n[0] * (v * w + side), c[1] + d[1] * len * t + n[1] * (v * w + side)]
  }
  const left = []
  const right = []
  for (let i = 0; i <= 6; i++) {
    left.push(at(i / 6, -1))
    right.push(at(i / 6, 1))
  }
  return { poly: [...left, ...right.slice(0, 6).reverse()], left, right, at }
}

export function iguanodon(S, name, o = {}) {
  const K = KINDS[o.kind ?? 'adult']
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const J = K.spine.map((j) => j.map((v) => v * s))
  const colors = { base: C.sand, back: C.clay, stripe: C.umber, belly: C.ivory, dark: C.clay, shadow: C.deep, beak: C.umber, iris: C.marigold, rim: C.butter, ...(o.colors ?? {}) }
  const detail = o.detail ?? 1
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw, hold: o.hold })
  ink.boilPen = 0.4
  ink.boilWax = 0.2
  const hip = K.hip
  rig.bone('body', { at: [J[hip][0], J[hip][1]] })
  const sp = spineRig(rig, J, hip)
  const last = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [last[0], last[1]] })
  rig.bone('jaw', { parent: 'head', at: P(K.jawAt) })
  const legs = {}
  const mk = (tag, spec, dx, dy, k, parent) => {
    const joints = spec.joints.map((p) => P([p[0] + dx, p[1] + dy]))
    const radii = spec.radii.map((r) => r * s * k)
    legs[tag] = { joints, radii, names: legRig(rig, tag, joints, parent) }
  }
  const shoulder = sp.back[K.neck - 1]
  mk('hindF', K.hind, K.farLeg[0], K.farLeg[1], 0.92, 'body')
  mk('foreF', K.fore, K.farLeg[0], K.farLeg[1], 0.92, shoulder)
  mk('hindN', K.hind, 0, 0, 1, 'body')
  mk('foreN', K.fore, 0, 0, 1, shoulder)
  const lw = clamp(2.5 * Math.sqrt(s), 2.1, 2.8)
  const lp = o.lp ?? 0.62
  const pen = (pts, q = {}) => ink.pen(pts, { ink: 'blue', w: lw, p: lp, ...q })
  const step = 3.5 * Math.max(0.6, s)

  if (o.shadow !== false) {
    ink.bind(rig.rigid('root'), () => {
      const x0 = legs.hindN.joints[3][0] - 34 * s
      const x1 = legs.foreF.joints[3][0] + 26 * s
      const sh = ellipse((x0 + x1) / 2, 3 * s, (x1 - x0) * 0.62, 9 * s + 2, 20)
      ink.scribble(sh, { color: colors.shadow, w: clamp(9 * s, 5, 12), p: o.shadowP ?? 0.62, angle: 2, register: 0.2 })
      if (detail > 0.6) ink.hatch(sh, { angle: 12, gap: clamp(5 * s, 4.5, 7), p: 0.34, w: 2.1, ink: 'blue', len: 34, coverage: 0.8 })
    })
  }

  const spike = (tag, far) => {
    const L = legs[tag]
    const w0 = L.joints[2]
    const sh = cone([w0[0] + 4 * s, w0[1] - 5 * s], -0.92, K.spike * s * (far ? 0.75 : 1), 12 * s + 1.5, -0.12)
    ink.bind(rig.rigid(L.names[2]), () => {
      coat(ink, sh.poly, { color: far ? C.sand : C.ivory, w: Math.max(3, 4.6 * s), inset: 0, angle: -60 })
      ink.wax([sh.at(0.04, 0), sh.at(0.5, 0), sh.at(0.86, 0)], { color: far ? C.sand : C.ivory, w: Math.max(3, 9 * s), p: 1.15, hand: 0.2 })
      if (!far) tint(ink, [...sh.right.slice(0, 5), ...sh.left.slice(0, 3).reverse()], C.butter, { w: Math.max(2.6, 3.4 * s), p: 0.7, angle: 30, register: 0 })
      if (!far) ink.wax([sh.at(0.1, 0.55), sh.at(0.7, 0.3)], { color: C.sand, w: Math.max(2.4, 3 * s), p: 0.8, hand: 0.2 })
      if (!far) pen([...sh.left.slice(1), ...sh.right.slice(1, 6).reverse()], { p: lp * 1.05, w: lw * 0.92, hand: 0.3 })
    })
  }

  const foot = (tag, far, fore) => {
    const L = legs[tag]
    const a = L.joints[2]
    const b = L.joints[3]
    const r = L.radii[3]
    ink.bind(rig.rigid(L.names[2]), () => {
      if (fore) {
        const hoof = dense([[b[0] - r * 1.1, b[1] - r * 1.2], [b[0] + r * 0.6, b[1] - r * 1.3], [b[0] + r * 1.4, b[1] - r * 0.2], [b[0] + r * 1.2, b[1] + r * 0.45], [b[0] - r * 1.1, b[1] + r * 0.45]], true, 3)
        coat(ink, hoof, { color: far ? colors.dark : colors.base, w: Math.max(3, r * 0.7), inset: 0, angle: 10 })
        if (!far) {
          pen([[b[0] - r * 1.1, b[1] + r * 0.42], [b[0] + r * 1.15, b[1] + r * 0.42], [b[0] + r * 1.4, b[1] - r * 0.2], [b[0] + r * 0.7, b[1] - r * 1.2]], { p: lp, w: lw * 0.9, hand: 0.4 })
          pen([[b[0] + r * 0.2, b[1] - r * 0.6], [b[0] + r * 0.5, b[1] + r * 0.4]], { p: lp * 0.6, w: lw * 0.8, hand: 0.2 })
        }
        return
      }
      const pad = dense([[a[0] - r * 0.9, a[1] - r * 0.4], [b[0] + r * 0.4, b[1] - r * 1.1], [b[0] + r * 2.2, b[1] - r * 0.4], [b[0] + r * 2.5, b[1] + r * 0.45], [a[0] - r * 1.2, b[1] + r * 0.45]], true, 3)
      coat(ink, pad, { color: far ? colors.dark : colors.base, w: Math.max(3, r * 0.75), inset: 0, angle: 0 })
      if (!far) {
        tint(ink, [[a[0] - r * 1.2, b[1] - r * 0.1], [b[0] + r * 2.4, b[1] - r * 0.1], [b[0] + r * 2.4, b[1] + r * 0.45], [a[0] - r * 1.2, b[1] + r * 0.45]], colors.back, { w: Math.max(2.6, r * 0.5), p: 0.6, angle: 0, register: 0 })
        pen([[a[0] - r * 1.2, b[1] + r * 0.42], [b[0] + r * 2.5, b[1] + r * 0.42]], { p: lp, w: lw * 0.9, hand: 0.3 })
        for (let i = 0; i < (detail > 0.6 ? 3 : 0); i++) {
          const x = b[0] + r * (0.6 + i * 0.85)
          pen(arc(x, b[1] + r * 0.2, r * 0.42, Math.PI * 1.05, Math.PI * 1.95, 4, r * 0.5), { p: lp * 0.85, w: lw * 0.85, hand: 0.2 })
        }
      }
    })
  }

  const drawLeg = (tag, far) => {
    const L = legs[tag]
    const fore = tag.startsWith('fore')
    const J4 = L.joints.map((p, i) => [p[0], p[1], L.radii[i], L.radii[i]])
    const T = tube(J4, { step, capStart: true, capEnd: false })
    ink.bind(rig.along(L.joints, L.names, 0.3), () => {
      coat(ink, T.poly, { color: far ? colors.dark : colors.base, w: clamp(L.radii[1] * 0.8, 4, 13), angle: 72 })
      const k0 = fore ? 0.2 : 0.36
      if (!far) tint(ink, T.cut(0, k0 + 0.12).poly, colors.back, { w: clamp(L.radii[0] * 0.5, 3.4, 11), p: 0.42, angle: -22, register: 0.1, coverage: 0.9 })
      tint(ink, T.cut(far ? 0 : k0, 0.97).belly, far ? colors.stripe : colors.back, { w: clamp(L.radii[1] * 0.55, 3.4, 10), p: far ? 0.55 : 0.6, angle: 64, register: 0.1, coverage: 0.9 })
      if (!far && detail > 0.6) ink.hatch(T.cut(k0 + 0.08, 0.95).belly, { angle: 58, gap: clamp(5 * s, 4.4, 7), p: 0.28, w: 2, ink: 'blue', len: 16, coverage: 0.7 })
      if (!far) {
        pen(T.top.slice(Math.round(T.top.length * k0)), { p: lp, hand: 0.6 })
        pen(T.bot.slice(Math.round(T.bot.length * (k0 + 0.1))), { p: lp * 0.95, hand: 0.6 })
      } else if (detail > 0.6) {
        pen(T.bot.slice(Math.round(T.bot.length * 0.45)), { ink: 'light', p: 0.5, w: lw * 0.9, hand: 0.6 })
      }
    })
    foot(tag, far, fore)
    if (fore) spike(tag, far)
  }

  drawLeg('hindF', true)
  drawLeg('foreF', true)

  const T = tube(J, { step, capStart: false })
  const nJ = J.length - 1
  const tHip = hip / nJ
  const tSh = (hip + K.neck) / nJ
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: clamp(13 * s, 5, 16), angle: 16 })
    tint(ink, T.back, colors.back, { w: clamp(11 * s, 4.5, 14), p: o.backP ?? 0.72, angle: -22 })
    tint(ink, T.cut(tHip - 0.22, 0.96).belly, colors.belly, { w: clamp(10 * s, 4.5, 12), p: 0.78, angle: 8, coverage: 0.9 })
    stripes(ink, T, { color: colors.stripe, n: K.stripes, from: 0.06, to: tSh + 0.06, w: 7 * s, p: 0.7, reach: -0.25 })
    const rimPts = T.top.filter((_, i) => i % 3 === 0).map((p) => [p[0] + 1.5 * s, p[1] + 5 * s])
    ink.wax(rimPts.slice(Math.round(rimPts.length * 0.12), Math.round(rimPts.length * 0.9)), { color: colors.rim, w: 4.4 * s + 1, p: 0.85, hand: 0.5 })
    pen(T.top, { p: lp })
    pen(T.bot.slice(0, Math.round(T.bot.length * 0.97)), { p: lp * 0.95 })
    if (detail > 0) {
      ink.hatch(T.cut(tHip + 0.02, tSh - 0.02).belly, { angle: 34, gap: clamp(6 * s, 5, 8), p: 0.26, w: 2, ink: 'blue', len: 16, coverage: 0.6, tone: (x, y) => 0.2 + 0.8 * clamp((y - T.pointAt(0.5, 0)[1]) / (40 * s)) })
      const R = rng(name, 'fold')
      for (let i = 0; i < 3; i++) {
        const t = tSh + 0.04 + i * 0.04
        const a = T.pointAt(t, 0.92)
        const b = T.pointAt(t + 0.01, 0.3 + 0.2 * R())
        pen([[a[0], a[1]], [b[0], b[1]]], { p: lp * 0.55, w: lw * 0.85, hand: 0.5 })
      }
    }
  })

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(PP(K.jaw), true, 4)
    coat(ink, jaw, { color: colors.base, w: Math.max(3.4, 6 * s), angle: 6 })
    tint(ink, jaw, colors.belly, { w: Math.max(3, 5 * s), p: 0.75, coverage: 0.85, register: 0.1 })
    tint(ink, dense(PP(K.jaw.slice(3, 6)), true, 3), colors.beak, { w: Math.max(2.6, 3.6 * s), p: 0.9, register: 0, angle: 40 })
    pen(dense(PP(K.jaw.slice(3)), false, 4), { p: lp })
  })
  ink.bind(rig.rigid('head'), () => {
    const skull = dense(PP(K.skull), true, 4)
    coat(ink, skull, { color: colors.base, w: Math.max(4, 9 * s), angle: 14 })
    tint(ink, dense(PP(K.brow), true, 4), colors.back, { w: Math.max(3.2, 6 * s), p: 0.75, angle: -18, register: 0.1 })
    tint(ink, ellipse(...P(K.cheek), 13 * s, 7 * s, 10), colors.belly, { w: Math.max(3, 5 * s), p: 0.55, register: 0 })
    const beak = dense(PP(K.beak), true, 3)
    coat(ink, beak, { color: colors.beak, w: Math.max(3, 4.5 * s), angle: 60, inset: 0 })
    ink.wax(PP([K.beak[0], K.beak[1], K.beak[2]]).map((p) => [p[0] - 2 * s, p[1] + 1 * s]), { color: C.ivory, w: Math.max(2.2, 2.6 * s), p: 0.8, hand: 0.3 })
    pen(dense(PP(K.skull.slice(0, 8)), false, 4), { p: lp })
    pen(PP([K.beak[0], K.beak[5], K.beak[4]]), { p: lp * 0.9, w: lw * 0.9, hand: 0.4 })
    pen(PP(K.mouth), { p: lp * 0.85, w: lw * 0.9, hand: 0.4 })
    const [nx, ny, nrx, nry] = K.nostril
    ink.ellipse(nx * s, ny * s, nrx * s + 0.6, nry * s + 0.5, { ink: 'blue', p: lp * 0.9, w: lw * 0.85, rot: -0.5 })
    ink.dot(nx * s - 0.5 * s, ny * s + 0.4 * s, 0.9 * s + 0.6, { ink: 'night' })
    if (K.freckles) {
      tint(ink, ellipse(...P(K.cheek), 7 * s, 4.6 * s, 10), C.rose, { w: Math.max(3, 4 * s), p: 0.4, register: 0 })
      for (const f of K.freckles) ink.dot(...P(f), 0.9 * s + 0.6, { ink: 'blue' })
    }
  })
  const look = eye(ink, rig, { at: P(K.eye), r: K.eyeR * s, skin: colors.back, iris: colors.iris, pupilR: 0.6, lw: Math.min(lw, 2.4) })
  if (detail > 0) ink.bind(rig.rigid('head'), () => pen(arc(...P(K.eye), K.eyeR * s * 1.5, Math.PI * 1.15, Math.PI * 1.75, 5), { p: lp * 0.7, w: lw * 0.85, hand: 0.3 }))

  drawLeg('hindN', false)
  ink.bind(rig.rigid('body'), () => {
    const h = legs.hindN.joints[0]
    pen(arc(h[0] + 4 * s, h[1] + 10 * s, K.hind.radii[0] * s * 1.1, Math.PI * 1.62, Math.PI * 2.12, 6, K.hind.radii[0] * s * 1.3), { p: lp * 0.6, w: lw * 0.9 })
  })
  drawLeg('foreN', false)

  const R = rng(name)
  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, flip: !!o.flip, nose: [0, 0], eye: [0, 0] }
  const neck = sp.back.slice(K.neck)

  function pose(t, q = {}) {
    const tt = t + phase
    const g = q.graze ?? 0
    const squash = q.squash ?? 1
    const nod = q.nod ?? 0
    rig.place({ x: st.x + (q.dx ?? 0), y: st.y + (q.dy ?? 0), flip: st.flip })
    rig.set('body', { tx: (q.shift ?? 0) * s, ty: ((q.crouch ?? 0) * 9 - (q.bob ?? 0)) * s, rot: (q.pitch ?? 0) + Math.max(0, g) * 0.09, sy: squash * (1 + 0.012 * Math.sin(tt * 1.7)), sx: 1 / Math.sqrt(squash) })
    wave(rig, sp.tail, tt, { amp: 0.025 + (q.wag ?? 0) * 0.12, speed: 1.1 + (q.wag ?? 0) * 6, lag: 0.7, grow: 1.22, bias: (q.tailUp ?? 0) - Math.max(0, g) * 0.06 })
    for (let i = 0; i < neck.length; i++) rig.set(neck[i], { rot: g * K.graze[i] + nod * 0.22 + 0.012 * Math.sin(tt * 0.7 - i * 0.6) })
    rig.set('head', { rot: g * K.graze[neck.length] + (q.tilt ?? 0) + nod * 0.4 + 0.02 * Math.sin(tt * 0.9 + 1) })
    rig.set('jaw', { rot: (q.jaw ?? 0) * 0.5 })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 4.1, phase)))
    rig.set('pupil', { sx: q.wide ?? 1, sy: q.wide ?? 1 })
    rig.solve()
    if (q.look) {
      const h = rig.point('head', P(K.eye))
      look.look((q.look[0] - h[0]) * (st.flip ? -1 : 1), q.look[1] - h[1])
    } else look.look(1, 0.3)
    const br = rig.get('body').rot
    for (const tag of TAGS) {
      const L = legs[tag]
      const lift = q.lift?.[tag] ?? q.hop ?? 0
      const fwd = q.stride?.[tag] ?? 0
      const a = L.joints[2]
      const target = rig.point('root', [a[0] + fwd * s, a[1] - lift * s])
      rig.ik(L.names[0], L.names[1], target, tag.startsWith('fore') ? 1 : -1)
      const th = rig.get(L.names[0])
      const sh = rig.get(L.names[1])
      const up = tag.startsWith('fore') ? rig.get(shoulder).rot + rig.get('back0').rot : 0
      rig.set(L.names[2], { rot: -(th.rot + sh.rot) - br - up + lift * 0.03 })
    }
    rig.solve()
    const n = rig.point('head', P(K.tip))
    st.nose[0] = n[0]
    st.nose[1] = n[1]
    const e = rig.point('head', P(K.eye))
    st.eye[0] = e[0]
    st.eye[1] = e[1]
  }

  return { ink, rig, layer, pose, state: st, look, P, kind: K, s }
}

