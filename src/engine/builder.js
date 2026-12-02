import { load } from '../scenes/index.js'
import { layout, envOf, runBuild } from './stage.js'

let scenes = null

self.onmessage = async (e) => {
  const msg = e.data
  if (msg.kind === 'init') {
    scenes = load(msg.only).then((defs) => layout(defs))
    return
  }
  if (msg.kind !== 'build' || !scenes) return
  const list = await scenes
  const i = msg.i
  try {
    const t0 = performance.now()
    const B = runBuild(list[i].def, envOf(list, i), false)
    const transfer = []
    const layers = B.layers.map((l) => {
      if (l.live) return null
      const d = l.ink.data()
      const out = { vertices: d.vertices.slice(), indices: d.indices.slice(), strokes: d.strokes }
      transfer.push(out.vertices.buffer, out.indices.buffer)
      return out
    })
    self.postMessage({ kind: 'built', i, layers, ms: Math.round(performance.now() - t0) }, transfer)
  } catch (err) {
    self.postMessage({ kind: 'failed', i, error: String(err && err.message) })
  }
}
