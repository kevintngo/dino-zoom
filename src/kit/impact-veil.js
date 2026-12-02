import { Ink } from '../engine/ink.js'
import { Rig } from '../engine/rig.js'

export function fit(layer, a, b, c = 1) {
  const q = (1 - c) / 1.45
  layer.veil = true
  layer.undraw = [(a - q * b) / (1 - q), b]
  return layer
}

export function spread(S, name, o, draw) {
  const probe = new Ink(`${S.def.id}/${name}`)
  const top = draw(probe, 1)
  const k = S.layer(name, o)
  draw(k, (probe.strokes - 1) / Math.max(1, top))
  k.order = null
  return k
}

export function reversed(S, make) {
  const fake = { def: S.def, puppet: (name) => ({ ink: new Ink(`${S.def.id}/${name}`), rig: new Rig(), layer: {} }) }
  const total = make(fake).ink.strokes
  let made = null
  const own = Object.prototype.hasOwnProperty.call(S, 'puppet')
  const puppet = S.puppet
  S.puppet = (name, o) => {
    made = puppet.call(S, name, o)
    const ink = made.ink
    Object.defineProperty(ink, 'order', { configurable: true, get: () => Math.max(0, total - ink.strokes), set() {} })
    return made
  }
  const out = make(S)
  if (own) S.puppet = puppet
  else delete S.puppet
  delete made.ink.order
  made.ink.order = null
  return out
}
