function context(kind, o) {
  try {
    return document.createElement('canvas').getContext(kind, o) || null
  } catch {
    return null
  }
}

function release(gl) {
  if (!gl) return
  const lose = gl.getExtension('WEBGL_lose_context')
  if (lose) lose.loseContext()
}

function gpu(gl) {
  const dbg = gl.getExtension('WEBGL_debug_renderer_info')
  const name = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  return String(name).replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 48)
}

export function capabilities(live) {
  const gl2 = live || context('webgl2')
  const gl1 = gl2 ? null : context('webgl') || context('experimental-webgl')
  const gl = gl2 || gl1
  const out = {
    webgl2: !!gl2,
    webgl1: !!(gl2 || gl1),
    caveat: false,
    gpu: gl ? gpu(gl) : '',
    maxTexture: gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 0,
    port: gl1 ? ['OES_standard_derivatives', 'OES_element_index_uint', 'OES_vertex_array_object'].filter((e) => !gl1.getExtension(e)) : [],
    view: [window.innerWidth, window.innerHeight],
    screen: [window.screen.width, window.screen.height],
    dpr: window.devicePixelRatio || 1,
    browser: (navigator.userAgent.match(/Chrome\/[\d]+/) || navigator.userAgent.match(/Version\/[\d.]+/) || [''])[0],
    worker: typeof Worker !== 'undefined',
    sdk: typeof window.PluginMessageHandler !== 'undefined' || !!window.creationStorage
  }
  if (gl2) {
    const strict = context('webgl2', { failIfMajorPerformanceCaveat: true })
    out.caveat = !strict
    release(strict)
  }
  if (!live) release(gl2)
  release(gl1)
  return out
}

const yes = (v) => (v ? 'yes' : 'no')

export function lines(cap) {
  const [w, h] = cap.view
  const rows = [
    ['webgl 2', cap.webgl2 ? `yes${cap.caveat ? ', slow path' : ''}` : 'no'],
    ['webgl 1', yes(cap.webgl1)],
    ['gpu', cap.gpu || 'none'],
    ['window', `${w} × ${h} at ${+cap.dpr.toFixed(2)}x`],
    ['pixels', `${Math.round(w * cap.dpr)} × ${Math.round(h * cap.dpr)}`],
    ['screen', `${cap.screen[0]} × ${cap.screen[1]}`],
    ['browser', cap.browser || 'unknown'],
    ['worker', yes(cap.worker)],
    ['r1 sdk', yes(cap.sdk)]
  ]
  if (!cap.webgl2 && cap.webgl1) rows.push(['missing', cap.port.length ? cap.port.join(', ').replaceAll('OES_', '') : 'nothing for a port'])
  if (cap.error) rows.push(['error', cap.error.slice(0, 120)])
  return rows
}

export function table(el, rows) {
  el.replaceChildren()
  for (const [k, v] of rows) {
    const row = document.createElement('div')
    const a = document.createElement('span')
    const b = document.createElement('span')
    a.textContent = k
    b.textContent = v
    row.append(a, b)
    el.append(row)
  }
}

export function report(el, cap) {
  const head = document.createElement('p')
  head.className = 'head'
  head.textContent = cap.webgl2 ? 'WebGL 2 is here, but the drawing failed to start.' : cap.webgl1 ? 'This screen has WebGL 1 but not WebGL 2.' : 'This screen has no WebGL, so the drawing cannot run here.'
  const body = document.createElement('div')
  body.className = 'rows'
  table(body, lines(cap))
  el.replaceChildren(head, body)
  el.hidden = false
}

export function meter(el, cap) {
  let frames = 0
  let t0 = performance.now()
  let worst = 0
  let js = 0
  let live = 0
  let tick = 0
  el.hidden = false
  return (dt, cost, extra) => {
    const x = extra()
    frames++
    worst = Math.max(worst, dt * 1000)
    js += cost
    live += x.live
    tick += x.tick
    const now = performance.now()
    if (now - t0 < 1000) return
    const fps = (frames * 1000) / (now - t0)
    const [w, h] = cap.view
    const rows = [
      `${fps.toFixed(1)} fps · slowest frame ${worst.toFixed(0)} ms`,
      `js ${(js / frames).toFixed(0)} ms · live ${(live / frames).toFixed(0)} · pose ${(tick / frames).toFixed(0)}`,
      `drawing ${x.canvas} on ${w}×${h} at ${+cap.dpr.toFixed(2)}x · ${cap.browser}`,
      `${x.builds} · ${x.scene}`
    ]
    el.replaceChildren(...rows.map((r) => Object.assign(document.createElement('div'), { textContent: r })))
    frames = 0
    t0 = now
    worst = 0
    js = 0
    live = 0
    tick = 0
  }
}
