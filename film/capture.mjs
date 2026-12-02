import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { serve } from '../tools/serve.mjs'
import { at, LENGTH, FPS, SIZE, BAR, FRAMES } from './plan.mjs'

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const out = fileURLToPath(new URL('./out/', import.meta.url))
fs.mkdirSync(out, { recursive: true })
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')))
const fps = Number(args.fps ?? FPS)
const size = Number(args.size ?? SIZE)
const from = Number(args.from ?? 0)
const to = Number(args.to ?? LENGTH)
const file = path.join(out, args.out ?? 'silent.mp4')

function launch(profile) {
  return new Promise((resolve, reject) => {
    const child = spawn(CHROME, ['--headless=new', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size},${size}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
    let buf = ''
    const timer = setTimeout(() => reject(new Error('Chrome did not start')), 20000)
    child.stderr.on('data', (d) => {
      buf += d
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/)
      if (m) {
        clearTimeout(timer)
        resolve({ child, ws: m[1] })
      }
    })
  })
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    let id = 0
    const waiting = new Map()
    ws.addEventListener('open', () =>
      resolve({
        send(method, params = {}, sessionId) {
          const n = ++id
          ws.send(JSON.stringify({ id: n, method, params, sessionId }))
          return new Promise((res, rej) => waiting.set(n, { res, rej, method }))
        },
        close: () => ws.close()
      })
    )
    ws.addEventListener('error', reject)
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && waiting.has(msg.id)) {
        const w = waiting.get(msg.id)
        waiting.delete(msg.id)
        if (msg.error) w.rej(new Error(`${w.method}: ${msg.error.message}`))
        else w.res(msg.result)
      } else if (msg.method === 'Runtime.exceptionThrown') console.error('[page]', msg.params.exceptionDetails.exception?.description)
    })
  })
}

const { server, port } = await serve(0)
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'deep-time-film-'))
const { child, ws } = await launch(profile)
const enc = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] })
let code = 0
try {
  const cdp = await connect(ws)
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true })
  const S = (m, p) => cdp.send(m, p, sessionId)
  await S('Page.enable')
  await S('Runtime.enable')
  await S('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false })
  await S('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?shot=1` })
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }
  const t0 = Date.now()
  while (!(await evaluate('window.__ready === true').catch(() => false))) {
    if (Date.now() - t0 > 60000) throw new Error('page never became ready')
    await new Promise((r) => setTimeout(r, 100))
  }
  const first = Math.round(from * fps)
  const last = args.to == null && fps === FPS ? FRAMES : Math.round(to * fps)
  const start = Date.now()
  for (let f = first; f < last; f++) {
    const t = f / fps
    const s = at(t)
    await evaluate(`window.__set(${JSON.stringify({ pos: s.pos, intro: s.intro, time: t, loop: LENGTH, per: BAR })})`)
    const shot = await S('Page.captureScreenshot', { format: 'jpeg', quality: 95, captureBeyondViewport: false })
    const buf = Buffer.from(shot.data, 'base64')
    if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r))
    if ((f - first) % (fps * 5) === 0) {
      const done = (f - first + 1) / (last - first)
      const el = (Date.now() - start) / 1000
      console.log(`frame ${f} of ${last}  t=${t.toFixed(1)}s  pos=${s.pos.toFixed(2)}  ${el.toFixed(0)}s elapsed, ~${(el / done - el).toFixed(0)}s left`)
    }
  }
  cdp.close()
} catch (err) {
  console.error(String(err.stack || err))
  code = 1
} finally {
  enc.stdin.end()
  await new Promise((r) => enc.on('close', r))
  child.kill('SIGKILL')
  server.close()
  setTimeout(() => {
    fs.rmSync(profile, { recursive: true, force: true })
    console.log(code ? 'failed' : `wrote ${file}`)
    process.exit(code)
  }, 300)
}
