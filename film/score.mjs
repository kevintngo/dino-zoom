import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createMix, reverb, limiter, stats, writeWav, RATE } from './sound.mjs'
import { BEAT, BAR, BARS, LENGTH, time } from './plan.mjs'

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const M = (s) => {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(s)
  return (Number(m[3]) + 1) * 12 + NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)
}

export const INST = {
  piano: { pack: 'vcsl-grand-piano-steinway-b', trim: 0, pan: 0, release: 0.7, send: 0.8 },
  harp: { pack: 'vcsl-concert-harp', trim: -4, pan: -0.3, release: 1.4, send: 1.2 },
  violins: { pack: 'vsco-violin-section', art: 'susVib', trim: -5, pan: -0.35, attack: 0.14, release: 0.7, send: 1 },
  spic: { pack: 'vsco-violin-section', art: 'Spic', trim: -8, pan: -0.35, release: 0.12, send: 0.8 },
  vpizz: { pack: 'vsco-violin-section', art: 'Pizz', trim: -7, pan: -0.3, release: 0.25, send: 1 },
  violas: { pack: 'vsco-viola-section', art: 'susvib', trim: -7, pan: 0.15, attack: 0.16, release: 0.7, send: 1 },
  cellos: { pack: 'vsco-cello-section', art: 'susvib', trim: -5, pan: 0.35, attack: 0.16, release: 0.8, send: 1 },
  cpizz: { pack: 'vsco-cello-section', art: 'pizzT', trim: -5, pan: 0.3, release: 0.35, send: 0.9 },
  horn: { pack: 'vsco-f-horn', art: 'sus', trim: -4, pan: 0.2, attack: 0.09, release: 0.6, send: 1.1 },
  flute: { pack: 'vsco-flute', art: 'susvib', trim: -3, pan: -0.15, attack: 0.09, release: 0.45, send: 1.1 },
  fstac: { pack: 'vsco-flute', art: 'stac', trim: -6, pan: -0.15, release: 0.2, send: 1.1 },
  solo: { pack: 'vsco-solo-violin', art: 'Arco Vib', trim: -6, pan: -0.1, attack: 0.12, release: 0.7, send: 1.15 },
  glock: { pack: 'vcsl-glockenspiel', trim: -5, pan: 0.25, release: 1.8, send: 1.3 },
  timp: { pack: 'vsco-timpani', trim: -6, pan: 0, release: 1.6, send: 0.9 }
}

const hashf = (a, b) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function compose() {
  const ev = []
  let id = 0
  const note = (inst, name, bar, beat, beats, vel, o = {}) => {
    const I = INST[inst]
    const k = id++
    const jitter = o.exact ? 0 : (hashf(k, 1) - 0.5) * 0.014
    ev.push({
      inst,
      pack: I.pack,
      art: I.art,
      note: name == null ? undefined : M(name),
      t: Math.max(0, time(bar, beat) + jitter + (o.delay ?? 0)),
      dur: beats * BEAT,
      vel: Math.min(1, Math.max(0.05, vel + (o.exact ? 0 : (hashf(k, 2) - 0.5) * 0.05))),
      attack: o.attack ?? I.attack,
      release: o.release ?? I.release,
      pan: o.pan ?? I.pan,
      take: o.take ?? 1 + (k % 2),
      swell: o.swell
    })
  }
  const chord = (inst, names, bar, beat, beats, vel, o = {}) => names.forEach((n, i) => note(inst, n, bar, beat, beats, vel * (o.top && i === names.length - 1 ? 1.12 : 1), { ...o, delay: (o.delay ?? 0) + i * (o.roll ?? 0) }))
  const run = (inst, names, bar, beat, step, beats, vel, o = {}) => names.forEach((n, i) => note(inst, n, bar, beat + i * step, beats, vel * (o.cresc ? 1 + (o.cresc * i) / names.length : 1), o))
  const motif = ['D5', 'F#5', 'A5', 'G5']

  chord('piano', ['D2', 'A2'], 0, 0, 6, 0.42)
  run('piano', motif, 0, 0, 1, 1.6, 0.5)
  note('harp', 'D3', 0, 0, 4, 0.42)
  note('glock', 'D6', 0, 0, 3, 0.34)

  run('harp', ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'], 1, 0, 0.5, 2, 0.5, { cresc: 0.2 })
  chord('piano', ['F#4', 'D5'], 1, 0, 1.4, 0.46)
  chord('piano', ['A4', 'F#5'], 1, 1, 1.4, 0.46)
  chord('piano', ['D5', 'A5'], 1, 2, 1.4, 0.5)
  chord('piano', ['B4', 'G5'], 1, 3, 1.6, 0.48)
  note('piano', 'D2', 1, 0, 4, 0.42)
  note('cellos', 'D3', 1, 0, 4, 0.4, { attack: 0.35 })

  run('spic', ['G4', 'B4', 'D5', 'B4', 'G4', 'B4', 'D5', 'G5'], 2, 0, 0.5, 0.45, 0.62)
  note('cpizz', 'G2', 2, 0, 1, 0.7)
  note('cpizz', 'D2', 2, 2, 1, 0.65)
  note('piano', 'G2', 2, 0, 0.8, 0.5)
  note('piano', 'D3', 2, 2, 0.8, 0.45)
  run('piano', ['G5', 'F#5', 'E5', 'D5', 'C#5', 'B4', 'A4', 'G4'], 2, 2, 0.25, 0.4, 0.5)

  chord('cellos', ['B2', 'F#3'], 3, 0, 4, 0.55, { attack: 0.25 })
  note('violas', 'D4', 3, 0, 4, 0.5, { attack: 0.3 })
  run('spic', ['F#5', 'E5', 'F#5', 'D5', 'F#5', 'E5', 'F#5', 'C#5'], 3, 0, 0.5, 0.4, 0.5)
  note('timp', null, 3, 0, 2, 0.6, { take: 1 })
  note('timp', null, 3, 2, 2, 0.52, { take: 2 })
  run('piano', ['B4', 'D5', 'F#5', 'B5'], 3, 0.5, 1, 0.8, 0.36)

  chord('cellos', ['Bb1', 'F2'], 4, 0, 4, 0.72, { attack: 0.1 })
  chord('horn', ['F3', 'Bb3', 'D4'], 4, 0, 4, 0.62, { attack: 0.12 })
  chord('violins', ['D5', 'F5'], 4, 0, 4, 0.55)
  chord('piano', ['Bb1', 'Bb2'], 4, 0, 2, 0.72)
  for (const [b, v] of [[0, 0.82], [1.5, 0.62], [2, 0.75], [3, 0.66], [3.5, 0.72]]) note('timp', null, 4, b, 1.5, v)

  run('harp', ['G2', 'D3', 'G3', 'B3', 'D4', 'F#4', 'G4', 'B4', 'D5', 'B4', 'G4', 'F#4', 'D4', 'B3', 'G3', 'D3'], 5, 0, 0.25, 2, 0.46)
  note('flute', 'F#5', 5, 0, 2, 0.5, { attack: 0.18 })
  note('flute', 'E5', 5, 2, 2, 0.46, { attack: 0.12 })
  note('cellos', 'G2', 5, 0, 4, 0.36, { attack: 0.4 })
  chord('violas', ['B3', 'D4'], 5, 0, 4, 0.32, { attack: 0.5 })

  note('horn', 'A3', 6, 0, 1.5, 0.6)
  note('horn', 'D4', 6, 1.5, 0.5, 0.6)
  note('horn', 'F#4', 6, 2, 1, 0.64)
  note('horn', 'E4', 6, 3, 1.2, 0.6)
  chord('cellos', ['D2', 'A2'], 6, 0, 4, 0.52)
  chord('violas', ['F#3', 'A3'], 6, 0, 4, 0.46)
  note('violins', 'D5', 6, 0, 4, 0.42, { attack: 0.3 })
  chord('piano', ['D1', 'D2'], 6, 0, 3, 0.5)
  note('timp', null, 6, 0, 2, 0.5)
  note('timp', null, 6, 2, 2, 0.44)

  run('cpizz', ['B1', 'B1', 'F#2', 'B1', 'B1', 'B1', 'F#2', 'A2'], 7, 0, 0.5, 0.45, 0.68)
  run('vpizz', ['B4', 'D5', 'B4', 'F#5'], 7, 0.5, 1, 0.4, 0.55)
  chord('horn', ['B2', 'F#3'], 7, 0, 0.8, 0.56)
  chord('horn', ['B2', 'F#3'], 7, 2, 0.8, 0.5)
  note('timp', null, 7, 0, 2, 0.68)
  note('timp', null, 7, 2, 2, 0.6)
  note('solo', 'F#6', 7, 0, 4, 0.3, { attack: 0.5 })

  run('fstac', ['A4', 'C#5', 'E5', 'A5', 'C#5', 'E5', 'A5', 'C#6'], 8, 0, 0.5, 0.4, 0.6)
  chord('violins', ['A4', 'E5'], 8, 0, 4, 0.4, { attack: 0.25 })
  chord('harp', ['A2', 'E3', 'A3', 'C#4'], 8, 0, 3, 0.5, { roll: 0.04 })
  note('glock', 'E6', 8, 3, 2, 0.45)

  chord('piano', ['D3', 'A3'], 9, 0, 3, 0.55)
  chord('piano', ['F#4', 'D5'], 9, 0, 1.2, 0.56)
  chord('piano', ['A4', 'F#5'], 9, 1, 1.2, 0.56)
  chord('piano', ['D5', 'A5'], 9, 2, 1.2, 0.6)
  chord('piano', ['B4', 'G5'], 9, 3, 1.4, 0.58)
  note('glock', 'F#6', 9, 0.5, 1.5, 0.45)
  note('glock', 'A6', 9, 2.5, 1.5, 0.45)
  note('violins', 'F#5', 9, 0, 4, 0.42, { attack: 0.3 })
  note('cellos', 'D3', 9, 0, 4, 0.4)
  run('harp', ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'], 9, 1, 0.5, 1.5, 0.45)

  note('glock', 'C#6', 10, 0, 2, 0.32)
  note('glock', 'B5', 10, 1.5, 2, 0.3)
  note('glock', 'F#5', 10, 3, 2, 0.3)
  note('violins', 'F#5', 10, 0, 4, 0.22, { attack: 0.7 })
  note('cellos', 'B1', 10, 0, 4, 0.26, { attack: 0.6 })
  chord('piano', ['B5', 'C#6'], 10, 2, 2, 0.24)

  run('spic', ['E5', 'E5', 'G5', 'E5', 'B5', 'E5', 'G5', 'E5'], 11, 0, 0.5, 0.42, 0.6)
  run('cpizz', ['E2', 'B1', 'E2', 'B1'], 11, 0, 1, 0.6, 0.66)
  note('piano', 'E2', 11, 0, 1, 0.55)
  note('timp', null, 11, 2, 2, 0.82)
  note('timp', null, 11, 2.5, 1.5, 0.5)
  chord('horn', ['E3', 'B3'], 11, 2, 1.5, 0.62)

  note('solo', 'D6', 12, 0, 1.5, 0.6, { attack: 0.08 })
  note('solo', 'E6', 12, 1.5, 0.5, 0.6, { attack: 0.06 })
  note('solo', 'D6', 12, 2, 1, 0.62, { attack: 0.06 })
  note('solo', 'B5', 12, 3, 1.3, 0.58, { attack: 0.06 })
  note('cellos', 'G2', 12, 0, 4, 0.56)
  note('violas', 'D4', 12, 0, 4, 0.5)
  note('violins', 'B4', 12, 0, 4, 0.5)
  note('horn', 'G3', 12, 0, 4, 0.5)
  run('harp', ['G3', 'B3', 'D4', 'G4', 'B4', 'D5', 'G5', 'B5'], 12, 0, 0.5, 1.5, 0.48)
  note('timp', null, 12, 0, 2, 0.5)

  run('vpizz', motif, 13, 0, 1, 0.5, 0.66)
  run('vpizz', ['A5', 'F#5'], 13, 1.5, 2, 0.4, 0.5)
  for (const [n, b] of [['D3', 0], ['A2', 1], ['D3', 2], ['A2', 3]]) note('piano', n, 13, b, 0.4, 0.46, { release: 0.25 })
  for (const b of [0.5, 1.5, 2.5, 3.5]) chord('harp', ['D4', 'F#4'], 13, b, 0.6, 0.38)
  note('fstac', 'A5', 13, 1.5, 0.4, 0.5)
  note('fstac', 'F#5', 13, 3.5, 0.4, 0.5)

  for (const [b, v] of [[0, 0.86], [1, 0.66], [2, 0.86], [2.5, 0.66], [3, 0.78], [3.5, 0.84]]) note('timp', null, 14, b, 1.2, v)
  chord('horn', ['A3', 'E4'], 14, 0, 3.85, 0.72, { release: 0.45 })
  chord('cellos', ['A2', 'E3'], 14, 0, 3.85, 0.72, { attack: 0.08, release: 0.45 })
  chord('violas', ['C#4', 'A4'], 14, 0, 3.85, 0.68, { attack: 0.08, release: 0.45 })
  note('violins', 'E5', 14, 0, 3.85, 0.7, { attack: 0.08, release: 0.45 })
  note('solo', 'A5', 14, 0, 2, 0.72)
  note('solo', 'C#6', 14, 2, 1.85, 0.76, { release: 0.45 })
  chord('piano', ['A1', 'A2'], 14, 0, 1.6, 0.74)
  chord('piano', ['A1', 'A2'], 14, 2, 1.6, 0.78)

  run('piano', motif, 15, 0, 1, 1.8, 0.32)
  chord('piano', ['D3', 'A3'], 15, 0, 4, 0.3)
  note('cellos', 'D3', 15, 0, 4, 0.3, { attack: 0.5 })

  chord('harp', ['B1', 'F#2'], 16, 0, 4, 0.42, { roll: 0.06 })
  note('cellos', 'B1', 16, 0, 4, 0.34, { attack: 0.6 })
  note('solo', 'C6', 16, 1, 3.2, 0.3, { attack: 0.9 })
  note('piano', 'D4', 16, 2, 2, 0.24)

  chord('piano', ['D2', 'A2', 'E4', 'F#4', 'A4', 'D5'], 17, 0, 4, 0.34, { roll: 0.03 })
  chord('violins', ['A4', 'D5'], 17, 0, 4, 0.42, { attack: 1.2, release: 1.6 })
  note('violas', 'F#4', 17, 0, 4, 0.38, { attack: 1.2, release: 1.6 })
  note('cellos', 'D3', 17, 0, 4, 0.36, { attack: 1.2, release: 1.6 })
  note('glock', 'A6', 17, 0, 3, 0.3)

  note('piano', 'F#4', 18, 0, 2, 0.24)
  note('piano', 'D4', 18, 1.5, 2, 0.22)
  note('piano', 'B3', 18, 3, 2, 0.22)
  note('cellos', 'B1', 18, 0, 4, 0.2, { attack: 0.9 })

  run('harp', ['D3', 'A3', 'D4', 'E4', 'F#4', 'A4', 'D5', 'E5', 'F#5', 'A5', 'D6', 'E6'], 19, 0, 0.33, 1.6, 0.44, { cresc: 0.4 })
  note('flute', 'A5', 19, 2, 2, 0.46, { attack: 0.2 })
  chord('violins', ['F#4', 'D5'], 19, 2, 2, 0.5, { attack: 0.7 })
  note('cellos', 'G2', 19, 0, 2, 0.42)
  note('cellos', 'A2', 19, 2, 2, 0.46)
  chord('piano', ['G3', 'B3'], 19, 0, 2, 0.4)
  chord('piano', ['A3', 'C#4'], 19, 2, 2, 0.42)

  chord('piano', ['F#4', 'D5'], 20, 0, 1.4, 0.56)
  chord('piano', ['A4', 'F#5'], 20, 1, 1.4, 0.56)
  chord('piano', ['D5', 'A5'], 20, 2, 1.4, 0.58)
  chord('piano', ['B4', 'G5'], 20, 3, 1.4, 0.56)
  chord('piano', ['D3', 'A3'], 20, 0, 4, 0.46)
  note('cellos', 'D3', 20, 0, 4, 0.48)
  chord('violas', ['A3', 'F#4'], 20, 0, 4, 0.44)
  note('violins', 'D5', 20, 0, 4, 0.44)
  note('glock', 'A6', 20, 3, 0.4, 0.5, { exact: true })
  note('glock', 'F#6', 20, 3.25, 0.4, 0.46, { exact: true })
  note('glock', 'A6', 20, 3.5, 0.6, 0.5, { exact: true })

  chord('piano', ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4', 'F#4', 'A4', 'D5'], 21, 0, 4, 0.66, { roll: 0.018, top: true })
  chord('cellos', ['D2', 'A2'], 21, 0, 4, 0.6, { release: 1.4 })
  chord('violas', ['F#3', 'D4'], 21, 0, 4, 0.56, { release: 1.4 })
  chord('violins', ['A4', 'F#5'], 21, 0, 4, 0.56, { release: 1.4 })
  chord('horn', ['D3', 'A3'], 21, 0, 4, 0.52, { release: 1.2 })
  run('harp', ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'], 21, 0, 0.12, 3, 0.5)
  chord('glock', ['D6', 'A6'], 21, 0.5, 3, 0.42)
  note('timp', null, 21, 0, 2, 0.5)
  return ev
}

const db = (v) => Math.pow(10, v / 20)
const velDb = (v) => -26 * Math.pow(1 - v, 1.1)

export function render(events, o = {}) {
  const seconds = LENGTH + 0.4
  const mix = createMix(seconds)
  for (const e of events) {
    const I = INST[e.inst]
    mix.play({ ...e, dyn: e.vel, gain: db(I.trim + velDb(e.vel)), normTo: -20, bus: e.inst })
  }
  const n = mix.n
  const L = new Float32Array(n)
  const R = new Float32Array(n)
  const SL = new Float32Array(n)
  const SR = new Float32Array(n)
  const stems = {}
  for (const [name, b] of mix.bus) {
    const s = INST[name].send
    for (let i = 0; i < n; i++) {
      L[i] += b.L[i]
      R[i] += b.R[i]
      SL[i] += b.L[i] * s
      SR[i] += b.R[i] * s
    }
    stems[name] = stats(b.L, b.R)
  }
  const [wl, wr] = reverb(SL, SR, { room: 0.86, damp: 0.3, width: 0.95, predelay: 0.024 })
  const wet = db(o.wet ?? -6)
  const dry = stats(L, R)
  const wetStat = stats(wl, wr)
  for (let i = 0; i < n; i++) {
    L[i] += wl[i] * wet
    R[i] += wr[i] * wet
  }
  const fadeFrom = Math.round((LENGTH - 1.6) * RATE)
  const end = Math.round(LENGTH * RATE)
  for (let i = fadeFrom; i < n; i++) {
    const k = i >= end ? 0 : Math.cos(((i - fadeFrom) / (end - fadeFrom)) * (Math.PI / 2))
    L[i] *= k
    R[i] *= k
  }
  let peak = 0
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]))
  const pre = db(-6) / peak
  for (let i = 0; i < n; i++) {
    L[i] *= pre
    R[i] *= pre
  }
  const limited = limiter(L, R, db(-1.5))
  const bars = []
  for (let b = 0; b < BARS; b++) bars.push({ bar: b, ...stats(L, R, Math.round(b * BAR * RATE), Math.round((b + 1) * BAR * RATE)) })
  return { L: L.subarray(0, end), R: R.subarray(0, end), stems, bars, limited, dry: dry.rms, wet: +(wetStat.rms + 20 * Math.log10(wet)).toFixed(1) }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = new URL('./out/', import.meta.url)
  mkdirSync(out, { recursive: true })
  const t0 = Date.now()
  const events = compose()
  const r = render(events)
  writeWav(fileURLToPath(new URL('score.wav', out)), r.L, r.R)
  console.log(`dry ${r.dry} dB, wet ${r.wet} dB`)
  console.log(`${events.length} notes, ${((Date.now() - t0) / 1000).toFixed(1)} s to render, limiter active ${r.limited.toFixed(2)} s`)
  console.log('stems', JSON.stringify(r.stems))
  for (const b of r.bars) console.log(`bar ${String(b.bar).padStart(2)}  rms ${String(b.rms).padStart(6)}  peak ${b.peak}`)
}
