import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compose, render } from './score.mjs'
import { writeWav, limiter, stats } from './sound.mjs'

const out = fileURLToPath(new URL('./out/', import.meta.url))
mkdirSync(out, { recursive: true })

function measure(path) {
  let txt = ''
  try {
    execFileSync('ffmpeg', ['-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] })
  } catch (e) {
    txt = String(e.stderr)
  }
  if (!txt) txt = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "${path}" -af ebur128=peak=true -f null - 2>&1`], { encoding: 'utf8' })
  const I = Number(/I:\s+(-?[\d.]+) LUFS/.exec(txt.slice(txt.lastIndexOf('Summary')))?.[1])
  const LRA = Number(/LRA:\s+(-?[\d.]+) LU/.exec(txt.slice(txt.lastIndexOf('Summary')))?.[1])
  const TP = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(txt.slice(txt.lastIndexOf('Summary')))?.[1])
  return { I, LRA, TP }
}

const target = Number(process.env.LUFS ?? -17)
const r = render(compose())
const raw = out + 'score-raw.wav'
writeWav(raw, r.L, r.R)
const m0 = measure(raw)
const gain = Math.pow(10, (target - m0.I) / 20)
for (let i = 0; i < r.L.length; i++) {
  r.L[i] *= gain
  r.R[i] *= gain
}
const twice = (a) => {
  const b = new Float32Array(a.length * 2)
  b.set(a)
  b.set(a, a.length)
  return b
}
const L2 = twice(r.L)
const R2 = twice(r.R)
const squeezed = limiter(L2, R2, Math.pow(10, -2 / 20), { look: 0.006, release: 0.18 }) / 2
r.L.set(L2.subarray(r.L.length))
r.R.set(R2.subarray(r.R.length))
const final = out + 'score.wav'
writeWav(final, r.L, r.R)
const m1 = measure(final)
console.log(JSON.stringify({ before: m0, gainDb: +(target - m0.I).toFixed(1), limiterSeconds: +squeezed.toFixed(2), after: m1, whole: stats(r.L, r.R) }))
