// shared helpers for the smoke suite (logic adapted from the ad-hoc scripts in tiny-planet-perf: errs, facing, mobtest)
import { expect } from '@playwright/test'
import { withFastBoot } from '../../src/boot.js'
export const IGNORE = /KHR_parallel_shader_compile|GPU stall due to ReadPixels|WebGL: INVALID_|Automatic fallback to software WebGL/
// collect page errors + console errors; call check() at the end of a test
export function watchErrors(page) {
  const errs = []
  page.on('pageerror', e => errs.push('pageerror: ' + e.message))
  page.on('console', m => { if (m.type() === 'error' && !IGNORE.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)) })
  return { errs, check: () => expect(errs, errs.join('\n')).toEqual([]) }
}
export async function expectTitleOrder(page) {
  const expected = ['tp:title-visible', 'tp:garden-interactive', 'tp:world-start']
  const marks = await page.evaluate(names => performance.getEntriesByType('mark')
    .map(mark => mark.name).filter(name => names.includes(name)), expected)
  expect(marks).toEqual(expected)
}
// load a game URL and wait for the first scene frame, the loader gone and the game layer up
export async function boot(page, qs = '?enter&nosave&t=day') {
  // Request the same fastboot path on desktop and touch. The default touch startup
  // and the memory benchmark use page.goto directly so they exercise the real gate.
  await page.goto(withFastBoot(qs))
  // 300 s ceiling. The old 200 s limit fired before the first frame on a slow runner.
  await page.waitForFunction(() => window.__loadMarks?.frame && window.__loadMarks?.game && !document.getElementById('ld') && window.__home?.playerObj && window.__game?.L, null, { timeout: 300_000, polling: 500 })
  await page.waitForTimeout(2500)
}
export const hold = async (page, keys, ms) => { for (const k of keys) await page.keyboard.down(k); await page.waitForTimeout(ms); for (const k of [...keys].reverse()) await page.keyboard.up(k) }
// angle (deg) the outdoor traveller moved on the planet surface
export const playerN = (page) => page.evaluate(() => { const n = window.__player.n; return [n.x, n.y, n.z] })
export const angDeg = (a, b) => Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b))))) * 57.2958
// body heading vs velocity sampler (from round7/facing.mjs): run in the page, read window.__fs
export const startFacingSampler = (page) => page.evaluate(() => { window.__fs = []; let last = null; const gen = window.__fsI = (window.__fsI || 0) + 1
  const loop = () => { if (window.__fsI !== gen) return; requestAnimationFrame(loop); const o = window.__home.playerObj; if (!o) return; o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements
    const pos = { x: e[12], y: e[13], z: e[14] }, f = { x: e[8], y: e[9], z: e[10] }, up = { x: e[4], y: e[5], z: e[6] }
    if (last) { let v = { x: pos.x - last.x, y: pos.y - last.y, z: pos.z - last.z }; const fl = Math.hypot(f.x, f.y, f.z), ul = Math.hypot(up.x, up.y, up.z), u = { x: up.x / ul, y: up.y / ul, z: up.z / ul }
      const d = v.x * u.x + v.y * u.y + v.z * u.z; v = { x: v.x - u.x * d, y: v.y - u.y * d, z: v.z - u.z * d }; const vl = Math.hypot(v.x, v.y, v.z)
      if (vl > 1e-4) window.__fs.push({ ang: Math.acos(Math.max(-1, Math.min(1, (v.x * f.x + v.y * f.y + v.z * f.z) / (vl * fl)))) * 57.3, vl }) }
    last = pos }
  requestAnimationFrame(loop) })
// hold keys for a number of rendered frames, not seconds: the game clamps dt to 50 ms, so on a slow software-GL runner
// (~1 fps) a turn takes many more wall-clock seconds. Needs startFacingSampler running (counts moving frames).
export async function holdFrames(page, keys, frames, maxMs = 150_000) {
  for (const k of keys) await page.keyboard.down(k)
  await page.waitForFunction((n) => (window.__fs?.length || 0) >= n, frames, { timeout: maxMs, polling: 250 }).catch(() => {})
  for (const k of [...keys].reverse()) await page.keyboard.up(k)
}
// Pets clamp each frame to 0.05 s (Dog.jsx's useFrame, follow.js, motor.js, gait.js). On SwiftShader
// (~0.2–0.3 fps) a 30–90 s wall-clock wait is only ~0.5–1.4 s of game time, so a motion the logic
// already got right never shows up. Read `pred` immediately and then once per rendered frame, and
// return on the frame it becomes true. `frames` is that budget (frames × 0.05 s of game time).
// `maxMs` is only a hang cap for a renderer that stops painting. It defaults to 8 s per frame
// (slower than CI) and at least 3 min, so a slow paint can still spend the whole frame budget.
// Use at least 360 frames: a fast machine draws 60 a second, and some waits (her acts, loading a page) are real time.
// An async predicate runs in the test process so it can use Node helpers; every other function
// runs in the page, like waitForFunction.
export async function waitFrames(page, pred, frames, maxMs = Math.max(180_000, frames * 8_000)) {
  if (pred.constructor?.name === 'AsyncFunction') {
    await waitFramesInNode(page, pred, frames, maxMs)
    return
  }
  await page.evaluate(() => { window.__smokeFrames = { n: 0 } })
  const fn = new Function('bound', [
    'const w = window.__smokeFrames',
    'if (!w) return "throw:frame clock missing"',
    'let ok = false',
    'try { ok = !!(',
    pred.toString(),
    ')() } catch (e) { return "throw:" + (e && e.message ? e.message : e) }',
    'if (ok) return "ok"',
    'w.n += 1',
    'if (w.n >= bound.frames) return "frames"',
    'return false',
  ].join('\n'))
  let handle
  try {
    handle = await page.waitForFunction(fn, { frames }, { timeout: maxMs, polling: 'raf' })
  } catch (e) {
    const timedOut = /Timeout/i.test(e && e.message || '')
    if (!timedOut) throw e
    const seen = await page.evaluate(() => window.__smokeFrames?.n || 0).catch(() => 0)
    const why = seen > 1
      ? `waitFrames: condition still false after ${maxMs} ms (${seen} frames)`
      : `waitFrames: no animation frame within ${maxMs} ms`
    throw new Error(why, { cause: e })
  }
  try {
    const result = await handle.jsonValue()
    if (typeof result === 'string' && result.startsWith('throw:')) throw new Error(`waitFrames: ${result.slice(6)}`)
    const why = result === 'frames'
      ? `waitFrames: condition still false after ${frames} rendered frames`
      : `waitFrames: ${result}`
    expect(result, why).toBe('ok')
  } finally {
    await handle.dispose()
  }
}
async function waitFramesInNode(page, pred, frames, maxMs) {
  const t0 = Date.now()
  for (let seen = 0; seen < frames; seen++) {
    if (await pred()) return
    const left = maxMs - (Date.now() - t0)
    if (left <= 0) throw new Error(`waitFrames: condition still false after ${maxMs} ms (${seen + 1} checks)`)
    if (seen + 1 >= frames) break
    let timer
    try {
      await Promise.race([
        page.evaluate(() => new Promise((resolve) => { requestAnimationFrame(() => resolve(true)) })),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`waitFrames: no animation frame within ${maxMs} ms`)), left) }),
      ])
    } finally { clearTimeout(timer) }
  }
  throw new Error(`waitFrames: condition still false after ${frames} rendered frames`)
}
// Wait until nothing in `root` is mid-animation, so sizes are read at rest (items tumble in when a page opens).
// Endless ones (a waving find, a bobbing bubble) don't count.
export const settled = (page, root) => page.waitForFunction(sel => {
  const el = document.querySelector(sel)
  return el && !el.getAnimations({ subtree: true }).some(a => a.playState !== 'finished' && a.effect?.getComputedTiming().endTime !== Infinity)
}, root, { timeout: 60_000, polling: 100 })
export async function facingStats(page, skip = 20) {
  const arr = await page.evaluate(() => { window.__fsI++; return window.__fs })
  // skip the turn-in (20 frames = 1 s of game time)
  const tail = arr.slice(Math.min(skip, Math.floor(arr.length / 2))), vm = tail.map(s => s.vl).sort((a, b) => a - b)[tail.length >> 1] || 0
  const a = tail.filter(s => s.vl > vm * 0.4).map(s => s.ang).sort((x, y) => x - y)
  return { n: a.length, med: a.length ? a[a.length >> 1] : null, p90: a.length ? a[Math.floor(a.length * 0.9)] : null }
}

// Follow-camera bubbles move with the camera. Tap their visible centre
// without waiting for two identical frames on a software renderer.
export async function tapWorldBubble(page,name){
  const button=page.getByRole('button',{name,exact:true})
  await expect(button).toBeVisible()
  // Teleporting to the pier can move the bubble hundreds of pixels in a
  // frame. Allow its idle bob, but wait for the camera pan to settle.
  await expect.poll(()=>button.evaluate(async el=>{
    // A clamped bubble can pause at the screen edge mid-pan.
    const {x,y}=window.__prompt.pt
    const a=el.getBoundingClientRect()
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const b=el.getBoundingClientRect()
    const pt=window.__prompt.pt
    return Math.hypot(x-pt.x,y-pt.y)<5 && Math.hypot(a.x-b.x,a.y-b.y)<5 &&
      el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
  }),{timeout:120_000}).toBe(true)
  const box=await button.boundingBox()
  expect(box).toBeTruthy()
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
}
// Work the float the way a player does until a fish takes it: one twitch when none has come or one stops to look.
// A wary fish can take a minute of game time, and software rendering draws 3 s of it in one real minute. So once a
// twitch has reached the float, the nearest fish comes over with its looks and false bites already spent. How long each
// kind takes to tempt is tests/unit/shoal.test.mjs. The limit counts rendered frames, never seconds.
export function helpBite(page = globalThis) {
  const s = page.__fishSt, l = s?.lure, shoal = page.__game.G.shoal
  if (s?.state === 'bite') return 'bite'
  if (!l?.on || s.state !== 'wait') return ''
  if (l.twitched < l.landed) {
    if (!l.near) {
      const f = shoal.fish.filter(f => f.state === 'roam').sort((a, b) => a.n.distanceTo(l.n) - b.n.distanceTo(l.n))[0]
      if (f) { f.state = 'come'; f.t = 0; l.near = f }
    }
    if (l.near) { l.near.interest = 1; l.near.looks = l.near.bluffs = 0; if (l.near.state === 'look') { l.near.state = 'come'; l.near.t = 0 } }
    return ''
  }
  return ['none', 'look'].includes(l.mood) && l.twitched > 1.1 && l.landed > 1 ? 'twitch' : ''
}
export async function temptBite(page, twitch, frames = 600) {
  await page.evaluate(() => {
    const w = window.__biteFrames = { n: 0 }
    const tick = () => { if (window.__biteFrames === w) { w.n++; requestAnimationFrame(tick) } }
    requestAnimationFrame(tick)
  })
  let n = 0
  while (n < frames) {
    const now = await page.evaluate(helpBite)
    if (now === 'bite') { await page.evaluate(() => { window.__biteFrames = null }); return }
    if (now) await twitch()
    await page.waitForTimeout(150)
    n = await page.evaluate(() => window.__biteFrames.n)
  }
  const end = await page.evaluate(() => { const s = window.__fishSt, l = s?.lure; return { state: s?.state, mood: l?.mood, landed: l?.landed, twitched: l?.twitched, fish: window.__game.G.shoal?.fish.map(f => f.state) } })
  throw new Error(`no fish took the float in ${n} frames: ${JSON.stringify(end)}`)
}
