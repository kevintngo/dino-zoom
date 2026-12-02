export const BPM = 90
export const BEAT = 60 / BPM
export const BAR = BEAT * 4
export const BARS = 20
export const LENGTH = BAR * BARS
export const FPS = 60
export const FRAMES = Math.round(LENGTH * FPS)
export const SIZE = 1080

export function at(t) {
  const b = (((t / BAR) % BARS) + BARS) % BARS
  const k = Math.floor(b)
  const u = b - k
  return { pos: k + u - (0.62 * Math.sin(2 * Math.PI * u)) / (2 * Math.PI), intro: 1 }
}

export const time = (bar, beat = 0) => bar * BAR + beat * BEAT
