import { C } from './palette.js'
import { rng, clamp, lerp, ease } from '../engine/rng.js'
import { dense, ellipse } from '../engine/geom.js'
import { tube, coat, tint, limb, spineRig, legRig, wave, blinkAt } from './beast.js'

const KINDS = {
  brachio: {
    spine: [
      [-300, -66, 1.5, 1.5],
      [-256, -80, 5, 5],
      [-208, -98, 10, 11],
      [-160, -120, 17, 20],
      [-116, -142, 26, 34],
      [-74, -158, 36, 52],
      [-8, -170, 41, 66],
      [54, -186, 40, 60],
      [92, -222, 30, 40],
      [118, -266, 22, 26],
      [138, -312, 17.5, 19],
      [154, -356, 15, 15],
      [166, -396, 13, 13]
    ],
    hip: 5,
    neck: 2,
    skull: [
      [156, -391],
      [153, -407],
      [160, -422],
      [172, -432],
      [186, -430],
      [197, -420],
      [208, -412],
      [224, -409],
      [237, -403],
      [241, -395],
      [236, -388],
      [220, -385],
      [200, -383],
      [182, -383],
      [168, -386]
    ],
    crest: [
      [160, -420],
      [172, -432],
      [186, -430],
      [197, -420],
      [186, -416],
      [172, -416]
    ],
    mouth: [
      [239, -394],
      [224, -391],
      [208, -391]
    ],
    nostril: [192, -424],
    eye: [189, -408],
    eyeR: 4.6,
    hind: { joints: [[-70, -128], [-52, -70], [-66, -16], [-50, -6]], radii: [32, 25, 19, 9] },
    fore: { joints: [[50, -150], [37, -84], [50, -18], [63, -6]], radii: [26, 20, 16.5, 8] },
    farLeg: [20, -5],
    stride: 100,
    lift: 15,
    length: 560
  },
  diplo: {
    spine: [
      [-440, -70, 1, 1],
      [-372, -76, 2.4, 2.4],
      [-300, -88, 5, 5],
      [-232, -104, 10, 11],
      [-168, -122, 18, 22],
      [-106, -138, 28, 40],
      [-36, -138, 30, 48],
      [34, -132, 27, 40],
      [86, -144, 19, 24],
      [136, -166, 14.5, 16],
      [186, -192, 12, 12.5],
      [234, -216, 10.5, 10.5],
      [274, -234, 9.5, 9.5]
    ],
    hip: 5,
    neck: 2,
    skull: [
      [264, -226],
      [262, -240],
      [274, -250],
      [292, -249],
      [310, -241],
      [324, -232],
      [323, -224],
      [304, -221],
      [284, -220],
      [270, -222]
    ],
    crest: null,
    mouth: [
      [323, -227],
      [308, -226],
      [296, -227]
    ],
    nostril: [296, -246],
    eye: [283, -238],
    eyeR: 4,
    hind: { joints: [[-100, -112], [-84, -62], [-96, -16], [-80, -6]], radii: [28, 21, 16, 8] },
    fore: { joints: [[30, -104], [20, -58], [30, -16], [42, -6]], radii: [20, 15, 13, 7] },
    farLeg: [18, -4],
    stride: 96,
    lift: 13,
    length: 780
  },
  near: {
    spine: [
      [-1560, -640, 5, 5],
      [-1300, -700, 30, 32],
      [-1040, -770, 70, 80],
      [-800, -850, 120, 150],
      [-600, -910, 170, 230],
      [-420, -950, 200, 320],
      [-70, -990, 220, 380],
      [270, -1040, 210, 340],
      [470, -1200, 160, 200],
      [600, -1420, 120, 130]
    ],
    hip: 5,
    neck: 2,
    skull: null,
    hind: { joints: [[-410, -700], [-360, -372], [-396, -66], [-338, -24]], radii: [98, 58, 47, 22] },
    fore: { joints: [[270, -760], [236, -396], [270, -66], [326, -24]], radii: [82, 52, 43, 20] },
    farLeg: [150, -34],
    z: 4.4,
    stride: 430,
    lift: 60,
    length: 2200
  }
}

const GAIT = { hindN: 0, foreN: 0.25, hindF: 0.5, foreF: 0.75 }
const DUTY = 0.74

export function sauropod(S, name, o = {}) {
  const K = KINDS[o.kind ?? 'brachio']
  const s = o.s ?? 1
  const z = s * (K.z ?? 1)
  const P = (p) => [p[0] * s, p[1] * s]
  const J = K.spine.map((j) => j.map((v) => v * s))
  const colors = { base: C.ivory, back: C.lagoon, belly: C.marigold, dark: C.teal, shadow: C.teal, ...(o.colors ?? {}) }
  const detail = o.detail ?? 1
  const penInk = o.ink ?? 'blue'
  const { ink, rig, layer } = o.into ?? S.puppet(name, { rho: o.rho ?? 1, draw: o.draw, hold: o.hold })
  ink.boilPen = 0.4
  ink.boilWax = 0.2
  const hip = K.hip
  rig.bone('body', { at: [J[hip][0], J[hip][1]] })
  const sp = spineRig(rig, J, hip)
  const last = J[J.length - 1]
  if (K.skull) rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [last[0], last[1]] })
  const legs = {}
  const mk = (tag, spec, dx, dy, k) => {
    const joints = spec.joints.map((p) => P([p[0] + dx, p[1] + dy]))
    const radii = spec.radii.map((r) => r * s * k)
    legs[tag] = { joints, radii, names: legRig(rig, tag, joints) }
  }
  mk('hindF', K.hind, K.farLeg[0], K.farLeg[1], 0.94)
  mk('foreF', K.fore, K.farLeg[0], K.farLeg[1], 0.94)
  mk('hindN', K.hind, 0, 0, 1)
  mk('foreN', K.fore, 0, 0, 1)
  const lw = clamp(2.5 * Math.sqrt(z), 2.2, 3.4)
  const lp = o.lp ?? 0.58
  const pen = (pts, q = {}) => ink.pen(pts, { ink: penInk, w: lw, p: lp, ...q })
  const ground = 2 * z
  const span = [legs.hindN.joints[2][0], legs.foreF.joints[2][0]]

  if (o.shadow !== false) {
    ink.bind(rig.rigid('root'), () => {
      const sh = ellipse((span[0] + span[1]) / 2 + 20 * z, ground + 3 * z, (span[1] - span[0]) * 0.72, 9 * z + 2, 20)
      ink.scribble(sh, { color: colors.shadow, w: clamp(8 * z, 5, 30), p: o.shadowP ?? 0.45, angle: 2, register: 0.2 })
      if (detail > 1) ink.hatch(sh, { angle: 14, gap: clamp(4.5 * z, 4.5, 20), p: 0.34, w: 2.2, ink: penInk, len: 46 * Math.max(1, z) })
    })
  }
  if (o.mirror) {
    ink.bind(rig.rigid('root'), () => {
      const R = rng(name, 'mirror')
      for (let i = 0; i < 9; i++) {
        const y = ground + o.mirror[0] + (i / 8) * (o.mirror[1] - o.mirror[0])
        const half = (span[1] - span[0]) * (0.56 - i * 0.03) * (0.8 + 0.4 * R())
        const cx = (span[0] + span[1]) / 2 + (R() - 0.5) * 30 * z
        ink.wax([[cx - half, y], [cx, y + (R() - 0.5) * 2], [cx + half, y]], { color: i % 3 === 2 ? colors.back : colors.shadow, w: clamp(5 * z, 4, 9), p: 0.5 - i * 0.03, hand: 0.6 })
      }
    })
  }

  const drawLeg = (tag, far) => {
    const L = legs[tag]
    const Tl = limb(ink, rig, L.names, L.joints, L.radii, {
      base: far ? colors.dark : colors.base,
      tone: detail > 1 ? null : far ? colors.shadow : colors.back,
      tp: far ? 0.5 : 0.55,
      cover: far ? 0.9 : 0.7,
      lw,
      lp: far ? lp * 0.8 : lp,
      ink: penInk,
      shade: false,
      step: 4 * Math.max(0.6, Math.min(3, z)),
      bw: clamp(L.radii[0] * 0.8, 4, 24)
    })
    if (detail < 1) return
    ink.bind(rig.along(L.joints, L.names, 0.3), () => {
      if (detail > 1) {
        tint(ink, far ? Tl.poly : Tl.cut(0, 1).back, far ? colors.shadow : colors.back, { w: 20, p: far ? 0.8 : 0.62, angle: 74, register: 0, rows: 30 })
        const lit = Tl.cut(0.16, 0.9)
        ink.wax(lit.bot.map((q, i) => [q[0] + (lit.mid[i][0] - q[0]) * 0.22, q[1] + (lit.mid[i][1] - q[1]) * 0.22]), { color: far ? colors.back : colors.light ?? colors.base, w: clamp(L.radii[2] * 0.36, 5, 18), p: far ? 0.5 : 0.8, hand: 0.8 })
        ink.hatch(Tl.cut(0.06, 0.9).back, { angle: 64, gap: clamp(4 * z, 7, 22), p: far ? 0.24 : 0.32, w: 2.2, ink: penInk, len: 16 * Math.max(1, z), coverage: 0.85 })
        const edge = (side, mid, c) => ink.wax(side.map((q, i) => [q[0] + (mid[i][0] - q[0]) * 0.1, q[1] + (mid[i][1] - q[1]) * 0.1]), { color: c, w: 13, p: 1.1, hand: 0.5 })
        edge(Tl.top, Tl.mid, far ? colors.shadow : colors.back)
        edge(Tl.bot, Tl.mid, far ? colors.shadow : colors.base)
        pen(Tl.top, { p: far ? lp * 0.8 : lp })
        pen(Tl.bot, { p: far ? lp * 0.8 : lp })
        pen([Tl.top[Tl.top.length - 1], ...Tl.capEnd, Tl.bot[Tl.bot.length - 1]], { p: far ? lp * 0.8 : lp })
      }
      if (!far && detail === 1) ink.hatch(Tl.cut(0.1, 0.7).belly, { angle: 64, gap: clamp(9 * z, 7, 30), p: 0.24, w: 2.1, ink: 'light', len: 20 * Math.max(1, z), coverage: 0.7 })
      if (!far && detail > 1) {
        const R = rng(name, tag, 'wrinkle')
        for (let i = 0; i < 10; i++) {
          const u = 0.2 + 0.75 * R()
          const cy = lerp(L.joints[1][1], L.joints[2][1], u)
          const cx = lerp(L.joints[1][0], L.joints[2][0], u)
          const r = lerp(L.radii[1], L.radii[2], u) * (0.3 + 0.5 * R())
          const off = (R() - 0.2) * r
          pen([[cx + off - r * 0.5, cy], [cx + off, cy + r * 0.12], [cx + off + r * 0.5, cy - r * 0.04]], { p: lp * 0.7, hand: 0.6 })
        }
      }
    })
    ink.bind(rig.rigid(L.names[2]), () => {
      const a = L.joints[2]
      const t = L.joints[3]
      const r = L.radii[2]
      const n = tag.startsWith('hind') ? 3 : 2
      for (let i = 0; i < n; i++) {
        const u = i / Math.max(1, n - 1)
        const bx = lerp(a[0] + r * 0.25, t[0] + r * 0.2, u)
        const by = ground - 1.5 * z
        pen([[bx - r * 0.15, by], [bx, by - r * 0.3], [bx + r * 0.15, by]], { p: lp * (far ? 0.6 : 0.85), w: lw * 0.85, hand: 0.3 })
      }
    })
  }

  drawLeg('hindF', true)
  drawLeg('foreF', true)

  const T = tube(J, { step: 4 * Math.max(0.6, Math.min(3, z)), capStart: false, capEnd: !!K.skull })
  const nJ = J.length - 1
  const tHip = hip / nJ
  const tSh = (hip + K.neck) / nJ
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: clamp(13 * z, 5, 30), angle: 16 })
    tint(ink, T.back, colors.back, { w: clamp(11 * z, 4.5, 28), p: o.backP ?? 0.72, angle: -22, rows: 30 })
    tint(ink, T.cut(tHip - 0.16, tSh + 0.06).belly, colors.belly, { w: clamp(10 * z, 4.5, 26), p: o.bellyP ?? 0.55, angle: 8, coverage: 0.85, rows: 30 })
    if (detail > 0) {
      const R = rng(name, 'blotch')
      const n = o.blotches ?? 13
      for (let i = 0; i < n; i++) {
        const t = lerp(0.12, 0.94, (i + 0.5) / n) + (R() - 0.5) * 0.02
        const a = T.pointAt(t, -0.96)
        const b = T.pointAt(t + 0.012, -0.2 - 0.3 * R())
        ink.wax([[a[0], a[1]], [(a[0] + b[0]) / 2 + (R() - 0.5) * 3 * z, (a[1] + b[1]) / 2], [b[0], b[1]]], { color: colors.stripe ?? colors.dark, w: clamp(6 * z, 3.6, 30) * (0.7 + 0.6 * R()), p: o.stripeP ?? 0.55, hand: 0.6, boil: 0.14 })
      }
    }
    pen(T.top, { p: lp })
    pen(T.bot, { p: lp * 0.95 })
    if (detail > 0) ink.hatch(T.cut(tHip - 0.1, tSh + 0.08).belly, { angle: 58, gap: clamp((detail > 1 ? 5 : 7.5) * z, 4.6, 24), p: detail > 1 ? 0.34 : 0.28, w: 2.2, ink: penInk, len: 30 * Math.max(1, z), coverage: detail > 1 ? 0.8 : 0.65 })
    if (detail > 0) {
      const R = rng(name, 'fold')
      for (let i = 0; i < 6; i++) {
        const t = tSh + 0.03 + i * 0.045
        const a = T.pointAt(t, 0.95)
        const b = T.pointAt(t + 0.01, 0.3 + 0.2 * R())
        pen([[a[0], a[1]], [b[0], b[1]]], { p: lp * 0.6, w: lw * 0.85, hand: 0.5 })
      }
    }
  })

  let lid = null
  if (K.skull) {
    ink.bind(rig.rigid('head'), () => {
      const skull = dense(K.skull.map(P), true, Math.max(2.5, 4 * s))
      coat(ink, skull, { color: colors.base, w: clamp(9 * s, 3.6, 30), angle: 12 })
      if (K.crest) tint(ink, dense(K.crest.map(P), true, 3), colors.back, { w: clamp(6 * s, 3.2, 20), p: 0.75, angle: -16, register: 0.1 })
      else tint(ink, dense(K.skull.slice(1, 6).map(P), true, 3), colors.back, { w: clamp(5 * s, 3.2, 20), p: 0.7, angle: -16, register: 0.1 })
      pen(skull, { closed: true, p: lp })
      if (detail > 0) {
        pen(K.mouth.map(P), { p: lp * 0.85, w: lw * 0.9, hand: 0.4 })
        ink.dot(...P(K.nostril), 0.8 * s + 0.5, { ink: penInk })
        const e = P(K.eye)
        const r = K.eyeR * s
        ink.dot(e[0], e[1], r + 0.6, { ink: 'night', p: 0.95 })
        ink.pen([[e[0] + r * 0.1, e[1] - r * 0.5], [e[0] + r * 0.5, e[1] - r * 0.2]], { ink: 'white', w: Math.max(2.2, r * 0.6), p: 1, hand: 0 })
      } else ink.dot(...P(K.eye), Math.max(1.4, K.eyeR * s * 0.8), { ink: penInk, p: 0.8 })
    })
    if (detail > 0) {
      const e = P(K.eye)
      const r = K.eyeR * s + 1.6
      rig.bone('lid', { parent: 'head', at: [e[0], e[1] - r] })
      ink.bind(rig.rigid('lid'), () => {
        ink.scribble(ellipse(e[0], e[1], r, r, 10), { color: colors.back, w: Math.max(3, r * 0.9), p: 1.15, gap: 2.4, angle: 0, register: 0, inset: 0.3 })
      })
      rig.set('lid', { sy: 0.02 })
      lid = 'lid'
    }
  }

  drawLeg('hindN', false)
  drawLeg('foreN', false)

  const R = rng(name)
  const phase = R() * 10
  const st = { x: o.x ?? 0, y: o.y ?? 0, x0: o.x ?? 0, speed: o.speed ?? 0, wrap: o.wrap ?? [-1200, 1200], head: [0, 0] }
  const stride = K.stride * s * (o.strideK ?? 1)
  const half = (DUTY * stride) / 2
  const neckBones = sp.back.slice(K.neck)

  function at(t) {
    const [w0, w1] = st.wrap
    const raw = st.x0 + st.speed * t
    return w0 + ((((raw - w0) % (w1 - w0)) + (w1 - w0)) % (w1 - w0))
  }

  function walk(t, q = {}) {
    const x = q.x ?? at(t)
    const moving = q.moving ?? 1
    st.x = x
    const cyc = x / stride
    const tt = t + phase
    const bob = Math.sin(cyc * Math.PI * 4) * 1.6 * z + 0.5 * z * Math.sin(tt * 1.1)
    rig.place({ x, y: st.y })
    rig.set('body', { ty: bob, rot: 0.006 * Math.sin(cyc * Math.PI * 2) })
    wave(rig, sp.tail, tt, { amp: o.tailAmp ?? 0.03, speed: 0.9, lag: 0.7, grow: 1.28, bias: q.tailUp ?? 0 })
    const notice = q.notice ?? 0
    const browse = q.browse ?? 0
    let sum = 0
    for (let i = 0; i < neckBones.length; i++) {
      const u = i / Math.max(1, neckBones.length - 1)
      const r = (o.neckAmp ?? 0.022) * Math.sin(tt * 0.55 - i * 0.55) + 0.008 * Math.sin(cyc * Math.PI * 4 - i * 0.6) + notice * 0.05 * (0.5 + u) + browse * 0.19 * (0.55 + 0.9 * u)
      rig.set(neckBones[i], { rot: r })
      sum += r
    }
    if (K.skull) {
      rig.set('head', { rot: -sum * 0.62 + notice * 0.16 + 0.03 * Math.sin(tt * 0.8 + 1) })
      if (lid) rig.set('lid', { sy: 0.02 + 0.98 * Math.max(q.blink ?? 0, blinkAt(tt, 4.6, phase)) })
    }
    rig.solve()
    for (const tag of ['hindF', 'foreF', 'hindN', 'foreN']) {
      const L = legs[tag]
      const ph = (((cyc + GAIT[tag]) % 1) + 1) % 1
      let fx
      let lift = 0
      if (ph < DUTY) fx = half - (ph / DUTY) * 2 * half
      else {
        const u = (ph - DUTY) / (1 - DUTY)
        fx = -half + ease.sine(u) * 2 * half
        lift = Math.sin(Math.PI * u) * K.lift * s * moving
      }
      const a = L.joints[2]
      const target = rig.point('root', [a[0] + fx, a[1] - lift])
      const fore = tag.startsWith('fore')
      rig.ik(L.names[0], L.names[1], target, fore ? 1 : -1)
      const th = rig.get(L.names[0])
      const sh = rig.get(L.names[1])
      rig.set(L.names[2], { rot: -(th.rot + sh.rot) - rig.get('body').rot + (lift > 0 ? 0.3 * moving * Math.sin((Math.PI * (ph - DUTY)) / (1 - DUTY)) : 0) })
    }
    if (K.skull) {
      rig.solve()
      const h = rig.point('head', P(K.eye))
      st.head[0] = h[0]
      st.head[1] = h[1]
    }
  }

  return { ink, rig, layer, walk, at, state: st, P, kind: K }
}
