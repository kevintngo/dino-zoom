export const BPM = 96
export const BEAT = 60 / BPM
export const BAR = BEAT * 4
export const BARS = 22
export const LENGTH = BAR * BARS
export const FPS = 60
export const SIZE = 1080

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function at(t) {
  const b = t / BAR
  if (b < 1) return { pos: 0, intro: 0.32 + 0.68 * smooth(0.0, 0.94, b) }
  if (b >= BARS - 1) return { pos: BARS - 2, intro: 1 }
  const k = Math.floor(b)
  const u = b - k
  const e = u - (0.62 * Math.sin(2 * Math.PI * u)) / (2 * Math.PI)
  return { pos: k - 1 + e, intro: 1 }
}

export const time = (bar, beat = 0) => bar * BAR + beat * BEAT
