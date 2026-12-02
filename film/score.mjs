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

  run('harp', ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'], 0, 0, 0.5, 2, 0.5, { cresc: 0.2 })
  chord('piano', ['F#4', 'D5'], 0, 0, 1.4, 0.46)
  chord('piano', ['A4', 'F#5'], 0, 1, 1.4, 0.46)
  chord('piano', ['D5', 'A5'], 0, 2, 1.4, 0.5)
  chord('piano', ['B4', 'G5'], 0, 3, 1.6, 0.48)
  note('piano', 'D2', 0, 0, 4, 0.42)
  note('cellos', 'D3', 0, 0, 4, 0.4, { attack: 0.35 })

  run('spic', ['G4', 'B4', 'D5', 'B4', 'G4', 'B4', 'D5', 'G5'], 1, 0, 0.5, 0.45, 0.62)
  note('cpizz', 'G2', 1, 0, 1, 0.7)
  note('cpizz', 'D2', 1, 2, 1, 0.65)
  note('piano', 'G2', 1, 0, 0.8, 0.5)
  note('piano', 'D3', 1, 2, 0.8, 0.45)
  run('piano', ['G5', 'F#5', 'E5', 'D5', 'C#5', 'B4', 'A4', 'G4'], 1, 2, 0.25, 0.4, 0.5)

  chord('cellos', ['B2', 'F#3'], 2, 0, 4, 0.55, { attack: 0.25 })
  note('violas', 'D4', 2, 0, 4, 0.5, { attack: 0.3 })
  run('spic', ['F#5', 'E5', 'F#5', 'D5', 'F#5', 'E5', 'F#5', 'C#5'], 2, 0, 0.5, 0.4, 0.5)
  note('timp', null, 2, 0, 2, 0.6, { take: 1 })
  note('timp', null, 2, 2, 2, 0.52, { take: 2 })
  run('piano', ['B4', 'D5', 'F#5', 'B5'], 2, 0.5, 1, 0.8, 0.36)

  chord('cellos', ['Bb1', 'F2'], 3, 0, 4, 0.72, { attack: 0.1 })
  chord('horn', ['F3', 'Bb3', 'D4'], 3, 0, 4, 0.62, { attack: 0.12 })
  chord('violins', ['D5', 'F5'], 3, 0, 4, 0.55)
  chord('piano', ['Bb1', 'Bb2'], 3, 0, 2, 0.72)
  for (const [b, v] of [[0, 0.82], [1.5, 0.62], [2, 0.75], [3, 0.66], [3.5, 0.72]]) note('timp', null, 3, b, 1.5, v)

  run('harp', ['G2', 'D3', 'G3', 'B3', 'D4', 'F#4', 'G4', 'B4', 'D5', 'B4', 'G4', 'F#4', 'D4', 'B3', 'G3', 'D3'], 4, 0, 0.25, 2, 0.46)
  note('flute', 'F#5', 4, 0, 2, 0.5, { attack: 0.18 })
  note('flute', 'E5', 4, 2, 2, 0.46, { attack: 0.12 })
  note('cellos', 'G2', 4, 0, 4, 0.36, { attack: 0.4 })
  chord('violas', ['B3', 'D4'], 4, 0, 4, 0.32, { attack: 0.5 })

  note('horn', 'A3', 5, 0, 1.5, 0.6)
  note('horn', 'D4', 5, 1.5, 0.5, 0.6)
  note('horn', 'F#4', 5, 2, 1, 0.64)
  note('horn', 'E4', 5, 3, 1.2, 0.6)
  chord('cellos', ['D2', 'A2'], 5, 0, 4, 0.52)
  chord('violas', ['F#3', 'A3'], 5, 0, 4, 0.46)
  note('violins', 'D5', 5, 0, 4, 0.42, { attack: 0.3 })
  chord('piano', ['D1', 'D2'], 5, 0, 3, 0.5)
  note('timp', null, 5, 0, 2, 0.5)
  note('timp', null, 5, 2, 2, 0.44)

  run('cpizz', ['B1', 'B1', 'F#2', 'B1', 'B1', 'B1', 'F#2', 'A2'], 6, 0, 0.5, 0.45, 0.68)
  run('vpizz', ['B4', 'D5', 'B4', 'F#5'], 6, 0.5, 1, 0.4, 0.55)
  chord('horn', ['B2', 'F#3'], 6, 0, 0.8, 0.56)
  chord('horn', ['B2', 'F#3'], 6, 2, 0.8, 0.5)
  note('timp', null, 6, 0, 2, 0.68)
  note('timp', null, 6, 2, 2, 0.6)
  note('solo', 'F#6', 6, 0, 4, 0.3, { attack: 0.5 })

  run('fstac', ['A4', 'C#5', 'E5', 'A5', 'C#5', 'E5', 'A5', 'C#6'], 7, 0, 0.5, 0.4, 0.6)
  chord('violins', ['A4', 'E5'], 7, 0, 4, 0.4, { attack: 0.25 })
  chord('harp', ['A2', 'E3', 'A3', 'C#4'], 7, 0, 3, 0.5, { roll: 0.04 })
  note('glock', 'E6', 7, 3, 2, 0.45)

  chord('piano', ['D3', 'A3'], 8, 0, 3, 0.55)
  chord('piano', ['F#4', 'D5'], 8, 0, 1.2, 0.56)
  chord('piano', ['A4', 'F#5'], 8, 1, 1.2, 0.56)
  chord('piano', ['D5', 'A5'], 8, 2, 1.2, 0.6)
  chord('piano', ['B4', 'G5'], 8, 3, 1.4, 0.58)
  note('glock', 'F#6', 8, 0.5, 1.5, 0.45)
  note('glock', 'A6', 8, 2.5, 1.5, 0.45)
  note('violins', 'F#5', 8, 0, 4, 0.42, { attack: 0.3 })
  note('cellos', 'D3', 8, 0, 4, 0.4)
  run('harp', ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'], 8, 1, 0.5, 1.5, 0.45)

  note('glock', 'C#6', 9, 0, 2, 0.32)
  note('glock', 'B5', 9, 1.5, 2, 0.3)
  note('glock', 'F#5', 9, 3, 2, 0.3)
  note('violins', 'F#5', 9, 0, 4, 0.22, { attack: 0.7 })
  note('cellos', 'B1', 9, 0, 4, 0.26, { attack: 0.6 })
  chord('piano', ['B5', 'C#6'], 9, 2, 2, 0.24)

  run('spic', ['E5', 'E5', 'G5', 'E5', 'B5', 'E5', 'G5', 'E5'], 10, 0, 0.5, 0.42, 0.6)
  run('cpizz', ['E2', 'B1', 'E2', 'B1'], 10, 0, 1, 0.6, 0.66)
  note('piano', 'E2', 10, 0, 1, 0.55)
  note('timp', null, 10, 2, 2, 0.82)
  note('timp', null, 10, 2.5, 1.5, 0.5)
  chord('horn', ['E3', 'B3'], 10, 2, 1.5, 0.62)

  note('solo', 'D6', 11, 0, 1.5, 0.6, { attack: 0.08 })
  note('solo', 'E6', 11, 1.5, 0.5, 0.6, { attack: 0.06 })
  note('solo', 'D6', 11, 2, 1, 0.62, { attack: 0.06 })
  note('solo', 'B5', 11, 3, 1.3, 0.58, { attack: 0.06 })
  note('cellos', 'G2', 11, 0, 4, 0.56)
  note('violas', 'D4', 11, 0, 4, 0.5)
  note('violins', 'B4', 11, 0, 4, 0.5)
  note('horn', 'G3', 11, 0, 4, 0.5)
  run('harp', ['G3', 'B3', 'D4', 'G4', 'B4', 'D5', 'G5', 'B5'], 11, 0, 0.5, 1.5, 0.48)
  note('timp', null, 11, 0, 2, 0.5)

  run('vpizz', motif, 12, 0, 1, 0.5, 0.66)
  run('vpizz', ['A5', 'F#5'], 12, 1.5, 2, 0.4, 0.5)
  for (const [n, b] of [['D3', 0], ['A2', 1], ['D3', 2], ['A2', 3]]) note('piano', n, 12, b, 0.4, 0.46, { release: 0.25 })
  for (const b of [0.5, 1.5, 2.5, 3.5]) chord('harp', ['D4', 'F#4'], 12, b, 0.6, 0.38)
  note('fstac', 'A5', 12, 1.5, 0.4, 0.5)
  note('fstac', 'F#5', 12, 3.5, 0.4, 0.5)

  for (const [b, v] of [[0, 0.86], [1, 0.66], [2, 0.86], [2.5, 0.66], [3, 0.78], [3.5, 0.84]]) note('timp', null, 13, b, 1.2, v)
  chord('horn', ['A3', 'E4'], 13, 0, 3.85, 0.72, { release: 0.45 })
  chord('cellos', ['A2', 'E3'], 13, 0, 3.85, 0.72, { attack: 0.08, release: 0.45 })
  chord('violas', ['C#4', 'A4'], 13, 0, 3.85, 0.68, { attack: 0.08, release: 0.45 })
  note('violins', 'E5', 13, 0, 3.85, 0.7, { attack: 0.08, release: 0.45 })
  note('solo', 'A5', 13, 0, 2, 0.72)
  note('solo', 'C#6', 13, 2, 1.85, 0.76, { release: 0.45 })
  chord('piano', ['A1', 'A2'], 13, 0, 1.6, 0.74)
  chord('piano', ['A1', 'A2'], 13, 2, 1.6, 0.78)

  run('piano', motif, 14, 0, 1, 1.8, 0.32)
  chord('piano', ['D3', 'A3'], 14, 0, 4, 0.3)
  note('cellos', 'D3', 14, 0, 4, 0.3, { attack: 0.5 })

  chord('harp', ['B1', 'F#2'], 15, 0, 4, 0.42, { roll: 0.06 })
  note('cellos', 'B1', 15, 0, 4, 0.34, { attack: 0.6 })
  note('solo', 'C6', 15, 1, 3.2, 0.3, { attack: 0.9 })
  note('piano', 'D4', 15, 2, 2, 0.24)

  chord('piano', ['D2', 'A2', 'E4', 'F#4', 'A4', 'D5'], 16, 0, 4, 0.34, { roll: 0.03 })
  chord('violins', ['A4', 'D5'], 16, 0, 4, 0.42, { attack: 1.2, release: 1.6 })
  note('violas', 'F#4', 16, 0, 4, 0.38, { attack: 1.2, release: 1.6 })
  note('cellos', 'D3', 16, 0, 4, 0.36, { attack: 1.2, release: 1.6 })
  note('glock', 'A6', 16, 0, 3, 0.3)

  note('piano', 'F#4', 17, 0, 2, 0.24)
  note('piano', 'D4', 17, 1.5, 2, 0.22)
  note('piano', 'B3', 17, 3, 2, 0.22)
  note('cellos', 'B1', 17, 0, 4, 0.2, { attack: 0.9 })

  run('harp', ['D3', 'A3', 'D4', 'E4', 'F#4', 'A4', 'D5', 'E5', 'F#5', 'A5', 'D6', 'E6'], 18, 0, 0.33, 1.6, 0.44, { cresc: 0.4 })
  note('flute', 'A5', 18, 2, 2, 0.46, { attack: 0.2 })
  chord('violins', ['F#4', 'D5'], 18, 2, 2, 0.5, { attack: 0.7 })
  note('cellos', 'G2', 18, 0, 2, 0.42)
  note('cellos', 'A2', 18, 2, 2, 0.46)
  chord('piano', ['G3', 'B3'], 18, 0, 2, 0.4)
  chord('piano', ['A3', 'C#4'], 18, 2, 2, 0.42)

  chord('piano', ['D2', 'A2'], 19, 0, 6, 0.42)
  run('piano', motif, 19, 0, 1, 1.6, 0.5)
  note('harp', 'D3', 19, 0, 4, 0.42)
  note('glock', 'D6', 19, 0, 3, 0.34)
  note('glock', 'A6', 19, 3, 0.4, 0.5, { exact: true })
  note('glock', 'F#6', 19, 3.25, 0.4, 0.46, { exact: true })
  note('glock', 'A6', 19, 3.5, 0.6, 0.5, { exact: true })
  return ev
}

const db = (v) => Math.pow(10, v / 20)
const velDb = (v) => -26 * Math.pow(1 - v, 1.1)

export const LOOP = Math.round(LENGTH * RATE)

export function render(events, o = {}) {
  const mix = createMix((3 * LOOP) / RATE)
  for (let copy = 0; copy < 3; copy++) {
    for (const e of events) {
      const I = INST[e.inst]
      mix.play({ ...e, t: e.t + copy * LENGTH, dyn: e.vel, gain: db(I.trim + velDb(e.vel)), normTo: -20, bus: e.inst })
    }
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
    stems[name] = stats(b.L, b.R, LOOP, 2 * LOOP)
  }
  const [wl, wr] = reverb(SL, SR, { room: 0.86, damp: 0.3, width: 0.95, predelay: 0.024 })
  const wet = db(o.wet ?? -6)
  const dry = stats(L, R, LOOP, 2 * LOOP)
  const wetStat = stats(wl, wr, LOOP, 2 * LOOP)
  for (let i = 0; i < n; i++) {
    L[i] += wl[i] * wet
    R[i] += wr[i] * wet
  }
  let peak = 0
  for (let i = LOOP; i < 2 * LOOP; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]))
  const pre = db(-6) / peak
  for (let i = 0; i < n; i++) {
    L[i] *= pre
    R[i] *= pre
  }
  const limited = limiter(L, R, db(-1.5))
  const mid = (a) => a.slice(LOOP, 2 * LOOP)
  const outL = mid(L)
  const outR = mid(R)
  const bars = []
  for (let b = 0; b < BARS; b++) bars.push({ bar: b, ...stats(outL, outR, Math.round(b * BAR * RATE), Math.round((b + 1) * BAR * RATE)) })
  return { L: outL, R: outR, stems, bars, limited: limited / 3, dry: dry.rms, wet: +(wetStat.rms + 20 * Math.log10(wet)).toFixed(1) }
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
