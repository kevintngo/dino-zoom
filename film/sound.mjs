import { readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const packs = process.env.SOUND_PACKS ?? join(homedir(), 'Film-Studio/library/code/sound-packs/node.mjs')
const { sample } = await import(pathToFileURL(packs).href)

export const RATE = 48000

const cache = new Map()

export function readWav(path) {
  let w = cache.get(path)
  if (w) return w
  const b = readFileSync(path)
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new Error(`not a wav: ${path}`)
  let p = 12
  let fmt = null
  let data = null
  while (p + 8 <= b.length) {
    const id = b.toString('ascii', p, p + 4)
    const size = b.readUInt32LE(p + 4)
    const body = p + 8
    if (id === 'fmt ') {
      let format = b.readUInt16LE(body)
      if (format === 0xfffe) format = b.readUInt16LE(body + 24)
      fmt = { format, channels: b.readUInt16LE(body + 2), rate: b.readUInt32LE(body + 4), bits: b.readUInt16LE(body + 14) }
    } else if (id === 'data') data = [body, Math.min(size, b.length - body)]
    p = body + size + (size & 1)
  }
  if (!fmt || !data) throw new Error(`bad wav: ${path}`)
  const { format, channels, bits } = fmt
  const bytes = bits / 8
  const frames = Math.floor(data[1] / (bytes * channels))
  const L = new Float32Array(frames)
  const R = new Float32Array(frames)
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < Math.min(2, channels); c++) {
      const o = data[0] + (i * channels + c) * bytes
      let v
      if (format === 3) v = bits === 64 ? b.readDoubleLE(o) : b.readFloatLE(o)
      else if (bits === 16) v = b.readInt16LE(o) / 32768
      else if (bits === 24) v = b.readIntLE(o, 3) / 8388608
      else if (bits === 32) v = b.readInt32LE(o) / 2147483648
      else v = (b.readUInt8(o) - 128) / 128
      if (c === 0) L[i] = v
      else R[i] = v
    }
    if (channels === 1) R[i] = L[i]
  }
  w = { L, R, rate: fmt.rate, frames }
  const m = Math.min(frames, Math.round(fmt.rate * 0.8))
  let sum = 0
  for (let i = 0; i < m; i++) sum += L[i] * L[i] + R[i] * R[i]
  w.rmsDb = 10 * Math.log10(sum / Math.max(1, 2 * m) + 1e-12)
  cache.set(path, w)
  return w
}

export function writeWav(path, L, R) {
  const n = L.length
  const b = Buffer.alloc(44 + n * 8)
  b.write('RIFF', 0)
  b.writeUInt32LE(36 + n * 8, 4)
  b.write('WAVE', 8)
  b.write('fmt ', 12)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(3, 20)
  b.writeUInt16LE(2, 22)
  b.writeUInt32LE(RATE, 24)
  b.writeUInt32LE(RATE * 8, 28)
  b.writeUInt16LE(8, 32)
  b.writeUInt16LE(32, 34)
  b.write('data', 36)
  b.writeUInt32LE(n * 8, 40)
  for (let i = 0; i < n; i++) {
    b.writeFloatLE(L[i], 44 + i * 8)
    b.writeFloatLE(R[i], 48 + i * 8)
  }
  writeFileSync(path, b)
}

const cubic = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))

export function createMix(seconds) {
  const n = Math.ceil(seconds * RATE)
  const bus = new Map()
  const busOf = (name) => {
    let b = bus.get(name)
    if (!b) {
      b = { L: new Float32Array(n), R: new Float32Array(n) }
      bus.set(name, b)
    }
    return b
  }

  function play(ev) {
    const pick = sample(ev.pack, { note: ev.note, dynamic: ev.dyn ?? ev.vel ?? 0.5, articulation: ev.art, take: ev.take })
    const w = readWav(pick.file)
    const ratio = (w.rate / RATE) * Math.pow(2, (pick.shift + (ev.detune ?? 0)) / 12)
    const start = Math.round(ev.t * RATE)
    const atk = Math.max(1, Math.round((ev.attack ?? 0.004) * RATE))
    const rel = Math.max(1, Math.round((ev.release ?? 0.25) * RATE))
    const hold = ev.dur == null ? Infinity : Math.round(ev.dur * RATE)
    const skip = Math.round((ev.offset ?? 0) * w.rate)
    const avail = Math.floor((w.frames - skip - 4) / ratio)
    const len = Math.min(avail, hold + rel)
    const tail = Math.round(0.012 * RATE)
    let g = ev.gain ?? 1
    if (ev.normTo != null) g *= Math.min(Math.pow(10, 18 / 20), Math.pow(10, (ev.normTo - w.rmsDb) / 20))
    const pan = ev.pan ?? 0
    const gl = g * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2
    const gr = g * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2
    const swell = ev.swell
    const b = busOf(ev.bus ?? ev.pack)
    for (let i = 0; i < len; i++) {
      const o = start + i
      if (o < 0) continue
      if (o >= n) break
      const x = skip + i * ratio
      const k = Math.floor(x)
      const f = x - k
      let e = 1
      if (i < atk) e = i / atk
      if (i > hold) e *= Math.max(0, 1 - (i - hold) / rel)
      if (len - i < tail) e *= (len - i) / tail
      if (swell) e *= swell(i / RATE)
      if (e <= 0) continue
      const k0 = Math.max(0, k - 1)
      b.L[o] += cubic(w.L[k0], w.L[k], w.L[k + 1], w.L[k + 2], f) * e * gl
      b.R[o] += cubic(w.R[k0], w.R[k], w.R[k + 1], w.R[k + 2], f) * e * gr
    }
  }

  return { n, bus, play, busOf }
}

function comb(size, feedback, damp) {
  const buf = new Float32Array(size)
  let i = 0
  let store = 0
  return (x) => {
    const y = buf[i]
    store = y * (1 - damp) + store * damp
    buf[i] = x + store * feedback
    if (++i >= size) i = 0
    return y
  }
}

function allpass(size) {
  const buf = new Float32Array(size)
  let i = 0
  return (x) => {
    const b = buf[i]
    const y = -x + b
    buf[i] = x + b * 0.5
    if (++i >= size) i = 0
    return y
  }
}

export function reverb(L, R, o = {}) {
  const k = RATE / 44100
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617]
  const alls = [556, 441, 341, 225]
  const room = o.room ?? 0.84
  const damp = o.damp ?? 0.32
  const spread = 23
  const fb = 0.28 + 0.7 * room
  const cl = combs.map((c) => comb(Math.round(c * k), fb, damp))
  const cr = combs.map((c) => comb(Math.round((c + spread) * k), fb, damp))
  const al = alls.map((a) => allpass(Math.round(a * k)))
  const ar = alls.map((a) => allpass(Math.round((a + spread) * k)))
  const pre = Math.round((o.predelay ?? 0.022) * RATE)
  const n = L.length
  const outL = new Float32Array(n)
  const outR = new Float32Array(n)
  const low = o.lowcut ?? 180
  const a = Math.exp((-2 * Math.PI * low) / RATE)
  let hl = 0
  let hr = 0
  for (let i = 0; i < n; i++) {
    const j = i - pre
    let x = j >= 0 ? (L[j] + R[j]) * 0.015 : 0
    hl = a * hl + (1 - a) * x
    x -= hl
    let yl = 0
    let yr = 0
    for (const c of cl) yl += c(x)
    for (const c of cr) yr += c(x)
    for (const p of al) yl = p(yl)
    for (const p of ar) yr = p(yr)
    outL[i] = yl
    outR[i] = yr
  }
  const width = o.width ?? 0.9
  for (let i = 0; i < n; i++) {
    const l = outL[i]
    const r = outR[i]
    outL[i] = l * (0.5 + width / 2) + r * (0.5 - width / 2)
    outR[i] = r * (0.5 + width / 2) + l * (0.5 - width / 2)
  }
  return [outL, outR]
}

export function limiter(L, R, ceiling = 0.89, o = {}) {
  const n = L.length
  const look = Math.round((o.look ?? 0.005) * RATE)
  const relK = Math.exp(-1 / ((o.release ?? 0.12) * RATE))
  const need = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const p = Math.max(Math.abs(L[i]), Math.abs(R[i]))
    need[i] = p > ceiling ? ceiling / p : 1
  }
  const minAhead = new Float32Array(n)
  const dq = []
  for (let i = n - 1; i >= 0; i--) {
    while (dq.length && need[dq[dq.length - 1]] >= need[i]) dq.pop()
    dq.push(i)
    while (dq[0] > i + look) dq.shift()
    minAhead[i] = need[dq[0]]
  }
  let g = 1
  let reduced = 0
  for (let i = 0; i < n; i++) {
    const target = minAhead[i]
    g = target < g ? target : target + (g - target) * relK
    if (g < 0.999) reduced++
    L[i] *= g
    R[i] *= g
  }
  return reduced / RATE
}

export function stats(L, R, from = 0, to = L.length) {
  let peak = 0
  let sum = 0
  for (let i = from; i < to; i++) {
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]))
    sum += L[i] * L[i] + R[i] * R[i]
  }
  const rms = Math.sqrt(sum / Math.max(1, 2 * (to - from)))
  const db = (v) => (v > 0 ? +(20 * Math.log10(v)).toFixed(1) : -120)
  return { peak: db(peak), rms: db(rms) }
}
