// Frame-exact contact sheets of the paddy farmers (farmerstudio.html) or Shizuka, for reviewing motion.
// Needs the dev server (npm run dev, port 5190).
//
//   node tools/farmer-clip.mjs <out.png> "<query>" <seconds> <frames> [cols] [w h] [page]
//
// e.g. node tools/farmer-clip.mjs /tmp/walk.png "only=sachi&walk=1#yaw=60" 1 8 4
//      node tools/farmer-clip.mjs /tmp/hoe.png "only=tetsuo&act=hoe&dur=6#yaw=70" 6 12 6
// <page> defaults to farmerstudio.html. Frames are taken evenly across <seconds>, after a short warm-up.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
const [,, out, qs = '', secs = 2, frames = 8, cols = 4, W = 320, H = 420, page = 'farmerstudio.html'] = process.argv
const dir = fs.mkdtempSync(path.join(path.dirname(path.resolve(out)), '.clip-'))
const exe = fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}
const b = await chromium.launch({ ...exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: +W, height: +H } }); const errs = []; p.on('pageerror', e => errs.push(e.message))
await p.addInitScript(() => { let vt = 0, q = [], id = 0; const rr = window.requestAnimationFrame.bind(window), free = { on: true }
  window.requestAnimationFrame = (cb) => free.on ? rr(cb) : (q.push(cb), ++id); window.cancelAnimationFrame = () => {}
  const pn = performance.now.bind(performance); performance.now = () => free.on ? pn() : vt
  window.__lock = () => { vt = pn(); free.on = false }; window.__step = (dt) => { vt += dt; const c = q; q = []; c.forEach(f => f(vt)) } })
const [search, hash = ''] = qs.split('#')
await p.goto(`http://localhost:5190/${page}?${search}${hash ? '#' + hash : ''}`)
await p.waitForSelector('canvas', { timeout: 120000 })
await p.waitForTimeout(4000)
await p.evaluate(() => window.__lock())
const step = (ms) => p.evaluate((ms) => { const n = Math.ceil(ms / 20); for (let j = 0; j < n; j++) window.__step(ms / n) }, ms)
await step(200)
const gap = (+secs * 1000) / +frames
for (let i = 0; i < +frames; i++) {
  await p.screenshot({ path: `${dir}/f${String(i).padStart(3, '0')}.png` })
  await step(gap)
}
await b.close()
const rows = Math.ceil(+frames / +cols)
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', `${dir}/f%03d.png`, '-vf', `tile=${cols}x${rows}`, '-frames:v', '1', out])
fs.rmSync(dir, { recursive: true, force: true })
console.log(out, frames, 'frames', errs.length ? errs.slice(0, 3) : '')
