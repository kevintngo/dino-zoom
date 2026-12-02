import { STROKE_VS, STROKE_FS, FLAT_VS, FLAT_FS, BONES } from './shaders.js'
import { makePaper } from './paper.js'

export const STRIDE = 52

function compile(gl, type, src) {
  const sh = gl.createShader(type)
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh)
    throw new Error(`shader: ${log}`)
  }
  return sh
}

function program(gl, vs, fs) {
  const p = gl.createProgram()
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs))
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs))
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`link: ${gl.getProgramInfoLog(p)}`)
  const u = {}
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i)
    const name = info.name.replace(/\[0\]$/, '')
    u[name] = gl.getUniformLocation(p, info.name)
  }
  return { p, u }
}

export const IDENTITY_BONES = (() => {
  const a = new Float32Array(BONES * 6)
  for (let i = 0; i < BONES; i++) {
    a[i * 6] = 1
    a[i * 6 + 4] = 1
  }
  return a
})()

export function hex(c) {
  if (Array.isArray(c)) return c
  const v = parseInt(c.slice(1), 16)
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

export function createRenderer(canvas, o = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, stencil: true, alpha: false, depth: false, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false })
  if (!gl) return null
  const stroke = program(gl, STROKE_VS, o.lite ? STROKE_FS.replace('#version 300 es\n', '#version 300 es\n#define LITE 1\n') : STROKE_FS)
  const flat = program(gl, FLAT_VS, FLAT_FS)
  const paper = makePaper(512)
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, paper.size, paper.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, paper.pixels)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
  gl.disable(gl.DEPTH_TEST)
  gl.disable(gl.CULL_FACE)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  const state = { time: 0, boilK: 0, boil: 1, wind: 1, grainPx: 0.8, penGamma: 0.7, paper: [245 / 255, 240 / 255, 227 / 255] }

  function mesh(data, dynamic = false) {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    const vbo = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, data.vertices, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW)
    const F = gl.FLOAT
    const B = gl.UNSIGNED_BYTE
    const attr = (loc, size, type, norm, off) => {
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, size, type, norm, STRIDE, off)
    }
    attr(0, 2, F, false, 0)
    attr(1, 2, F, false, 8)
    attr(2, 2, F, false, 16)
    attr(3, 4, F, false, 24)
    attr(4, 4, B, true, 40)
    attr(5, 4, B, true, 44)
    attr(6, 4, B, true, 48)
    const ibo = gl.createBuffer()
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    const m = { vao, vbo, ibo, count: data.indices.length, strokes: data.strokes, vcap: data.vertices.byteLength, icap: data.indices.byteLength }
    m.update = (d) => {
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      if (d.vertices.byteLength > m.vcap) {
        gl.bufferData(gl.ARRAY_BUFFER, d.vertices, gl.DYNAMIC_DRAW)
        m.vcap = d.vertices.byteLength
      } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.vertices)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
      if (d.indices.byteLength > m.icap) {
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.indices, gl.DYNAMIC_DRAW)
        m.icap = d.indices.byteLength
      } else gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, d.indices)
      gl.bindVertexArray(null)
      m.count = d.indices.length
      m.strokes = d.strokes
    }
    m.free = () => {
      gl.deleteBuffer(vbo)
      gl.deleteBuffer(ibo)
      gl.deleteVertexArray(vao)
    }
    return m
  }

  function shape(points) {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    const vbo = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    let cx = 0
    let cy = 0
    for (const p of points) {
      cx += p[0]
      cy += p[1]
    }
    cx /= points.length
    cy /= points.length
    const v = [cx, cy]
    for (const p of points) v.push(p[0], p[1])
    v.push(points[0][0], points[0][1])
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0)
    gl.bindVertexArray(null)
    return { vao, n: points.length + 2 }
  }

  let current = null
  function use(prog) {
    if (current === prog) return
    current = prog
    gl.useProgram(prog.p)
  }

  function begin(w, h) {
    gl.viewport(0, 0, w, h)
    gl.stencilMask(0xff)
    gl.clearStencil(0)
    gl.clearColor(state.paper[0], state.paper[1], state.paper[2], 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT)
    gl.enable(gl.STENCIL_TEST)
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP)
    gl.stencilFunc(gl.LEQUAL, 0, 0xff)
    current = null
    use(stroke)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniform1i(stroke.u.uTooth, 0)
    gl.uniform1f(stroke.u.uTime, state.time)
    gl.uniform1f(stroke.u.uBoilK, state.boilK)
    gl.uniform1f(stroke.u.uBoil, state.boil)
    gl.uniform1f(stroke.u.uWind, state.wind)
  }

  const view = new Float32Array(9)
  function setView(prog, X, w, h) {
    view[0] = (X[0] * 2) / w
    view[1] = (-X[1] * 2) / h
    view[2] = 0
    view[3] = (X[2] * 2) / w
    view[4] = (-X[3] * 2) / h
    view[5] = 0
    view[6] = (X[4] * 2) / w - 1
    view[7] = 1 - (X[5] * 2) / h
    view[8] = 1
    gl.uniformMatrix3fv(prog.u.uView, false, view)
  }

  function draw(m, X, w, h, o = {}) {
    if (!m || !m.count) return
    use(stroke)
    setView(stroke, X, w, h)
    const px = Math.hypot(X[0], X[1])
    const g = px / state.grainPx
    const lg = Math.log2(Math.max(g, 1e-6))
    const k = Math.floor(lg)
    const sa = Math.pow(2, k) / 512
    gl.uniform3f(stroke.u.uGrain, sa, sa * 2, lg - k)
    gl.uniform1f(stroke.u.uPx, px)
    gl.uniform1f(stroke.u.uPenLaw, Math.pow(Math.max(o.zoom ?? 1, 1e-4), state.penGamma - 1))
    const paper = o.paper ?? state.paper
    gl.uniform3f(stroke.u.uPaper, paper[0], paper[1], paper[2])
    gl.uniform2f(stroke.u.uReveal, o.reveal ?? 1, o.span ?? 0.25)
    gl.uniform1f(stroke.u.uCount, m.strokes || 1)
    gl.uniform1f(stroke.u.uFade, o.fade ?? 1)
    gl.uniform1f(stroke.u.uWind, (o.wind ?? 1) * state.wind)
    gl.uniform1f(stroke.u.uTime, o.time ?? state.time)
    gl.uniform1f(stroke.u.uBoilK, o.time == null ? state.boilK : Math.floor(o.time * 6))
    gl.uniform3fv(stroke.u.uBones, o.bones ?? IDENTITY_BONES)
    gl.bindVertexArray(m.vao)
    gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0)
  }

  function fill(sh, X, w, h, color) {
    use(flat)
    setView(flat, X, w, h)
    gl.uniform4f(flat.u.uColor, color[0], color[1], color[2], 1)
    gl.bindVertexArray(sh.vao)
    gl.drawArrays(gl.TRIANGLE_FAN, 0, sh.n)
  }

  function cut(sh, X, w, h, level) {
    use(flat)
    setView(flat, X, w, h)
    gl.colorMask(false, false, false, false)
    gl.stencilFunc(gl.EQUAL, level, 0xff)
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR)
    gl.bindVertexArray(sh.vao)
    gl.drawArrays(gl.TRIANGLE_FAN, 0, sh.n)
    gl.colorMask(true, true, true, true)
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP)
    gl.stencilFunc(gl.LEQUAL, level + 1, 0xff)
  }

  function level(n) {
    gl.stencilFunc(gl.LEQUAL, n, 0xff)
  }

  function only(n) {
    gl.stencilFunc(gl.EQUAL, n, 0xff)
  }

  return { gl, state, mesh, shape, begin, draw, fill, cut, level, only, lite: !!o.lite }
}
