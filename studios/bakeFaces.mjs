/* global process, console, Buffer, URL, window, document, Image */
// Neighbour portraits for the phone journal, taken from the models that walk the planet.
//   npm run dev, then:
//   node studios/bakeFaces.mjs shoot [name,name]   four tries of each neighbour (default everyone) into /tmp/faces
//   node studios/bakeFaces.mjs sheet nagi=1 yui=3  packs src/ui/pocket/faces.webp and faces.json (try 0 unless named;
//                                                  mother=0@60 also moves the crop 60 px right, clear of her parasol).
//                                                  Anyone without a shot in /tmp/faces keeps the portrait they have.
import fs from 'node:fs'
import { chromium } from 'playwright'
import { PROFILES } from '../src/talk/profiles.js'

const [, , step, ...rest] = process.argv, dir = process.env.FACES || '/tmp/faces', base = process.env.BASE || 'http://localhost:5173'
const out = new URL('../src/ui/pocket/', import.meta.url), file = (id, i) => `${dir}/${id.replaceAll(' ', '_')}.${i}.png`
const COLUMNS = 6, CELL = 128
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 256, height: 256 } })
if (step === 'shoot') await shoot(rest[0]?.split(',') || Object.keys(PROFILES))
else if (step === 'sheet') await sheet(Object.fromEntries(rest.map(x => { const [id, pick] = x.split('='), [i, dx] = pick.split('@'); return [id, { i, dx: +dx || 0 }] })))
else console.log('Say "shoot" or "sheet"; see the top of this file.')
await browser.close()

async function shoot(ids) {
  await page.goto(base + '/?enter&nosave&t=day&out&at=store&fastboot')
  await page.waitForFunction(() => window.__scReady && window.__scene && window.__game?.L, null, { timeout: 200_000, polling: 500 })
  await page.evaluate(() => { window.__who = id => [...window.__npcs, ...window.__talk.locals, window.__talk.keeper].find(n => n?.key === id) })
  for (const id of ids) {
    // Faces are only drawn up close, so she stands beside each neighbour first.
    const beside = () => page.evaluate(id => { const n = window.__who(id)?.n, P = window.__player; if (n) P.n.copy(n).addScaledVector(n.clone().set(n.y, -n.x, 0).normalize(), .045).normalize() }, id)
    await page.waitForFunction(id => { let k = 0; window.__who(id)?.obj?.traverse(m => m.isMesh && k++); return k > 8 }, id, { timeout: 200_000, polling: 500 })
    await beside(); await page.waitForTimeout(2500); await beside(); await page.waitForTimeout(1500)
    for (let i = 0; i < 4; i++) {
      const url = await page.evaluate(portrait, id)
      fs.writeFileSync(file(id, i), Buffer.from(url.split(',')[1], 'base64')); await page.waitForTimeout(900)
    }
    console.log(id)
  }
}

/** In the page: the neighbour alone on a plain ground, lit by the game's own lights. */
async function portrait(id) {
  const T = await import('/@id/three'), { gl } = window.__scene.__r3f.root.getState(), n = window.__who(id), o = n.obj, h = n.h || .5
  const scene = new T.Scene(), size = gl.getSize(new T.Vector2()), ratio = gl.getPixelRatio()
  scene.background = new T.Color('#fdeccb')
  window.__scene.traverse(l => { if (l.isLight) scene.add(l.clone()) })
  const { parent, visible } = o, at = o.position.clone(), turn = o.quaternion.clone(), culled = []
  scene.add(o); o.position.set(0, 0, 0); o.quaternion.identity(); o.visible = true
  o.traverse(m => { if (m.isMesh) { culled.push([m, m.frustumCulled]); m.frustumCulled = false } })
  // Gonta's rod and line cross their face.
  const tackle = [], hide = m => { tackle.push([m, m.visible]); m.visible = false }
  if (n.st?.gRod) hide(n.st.gRod)
  o.traverse(m => { if (m.isLine) hide(m) })
  scene.updateMatrixWorld(true)
  const cam = new T.OrthographicCamera(-h / 2, h / 2, h / 2, -h / 2, .01, 20); cam.position.set(0, .66 * h, 3); cam.updateMatrixWorld()
  gl.setPixelRatio(1); gl.setSize(720, 720, false); gl.setRenderTarget(null); gl.render(scene, cam)
  const url = gl.domElement.toDataURL('image/png')
  tackle.forEach(([m, x]) => { m.visible = x })
  culled.forEach(([m, x]) => { m.frustumCulled = x }); parent.add(o); o.position.copy(at); o.quaternion.copy(turn); o.visible = visible
  gl.setPixelRatio(ratio); gl.setSize(size.x, size.y, false)
  return url
}

async function sheet(picks) {
  const old = JSON.parse(fs.readFileSync(new URL('faces.json', out))), shot = id => fs.existsSync(file(id, picks[id]?.i || 0))
  const ids = Object.keys(PROFILES).filter(id => shot(id) || old.ids.includes(id))
  const shots = ids.map(id => shot(id) ? 'data:image/png;base64,' + fs.readFileSync(file(id, picks[id]?.i || 0), 'base64') : old.ids.indexOf(id))
  const before = 'data:image/webp;base64,' + fs.readFileSync(new URL('faces.webp', out), 'base64')
  const url = await page.evaluate(async ({ shots, before, was, moved, COLUMNS, CELL }) => {
    const sheet = document.createElement('canvas'); sheet.width = COLUMNS * CELL; sheet.height = Math.ceil(shots.length / COLUMNS) * CELL
    const to = sheet.getContext('2d'); to.imageSmoothingQuality = 'high'
    const kept = new Image(); kept.src = before; await kept.decode()
    for (const [i, src] of shots.entries()) {
      if (typeof src === 'number') { to.drawImage(kept, src % was * CELL, (src / was | 0) * CELL, CELL, CELL, i % COLUMNS * CELL, (i / COLUMNS | 0) * CELL, CELL, CELL); continue }
      const img = new Image(); img.src = src; await img.decode()
      const S = 720, one = Object.assign(document.createElement('canvas'), { width: S, height: S }), c = one.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0)
      const px = c.getImageData(0, 0, S, S).data, bg = px.slice(0, 3), solid = (x, y) => { const k = (y * S + x) * 4; return Math.abs(px[k] - bg[0]) + Math.abs(px[k + 1] - bg[1]) + Math.abs(px[k + 2] - bg[2]) > 40 }
      // The head: from the first wide row down, centred on what it covers. Rods, poles and pompoms are too thin to count.
      const width = y => { let n = 0; for (let x = 0; x < S; x += 2) n += solid(x, y); return n * 2 }
      let top = 0; while (width(top) < 90) top += 2
      const xs = []; for (let y = top; y < top + 190; y += 4) for (let x = 0; x < S; x += 2) if (solid(x, y)) xs.push(x)
      xs.sort((a, b) => a - b)
      const side = 460, mid = (xs[xs.length * .04 | 0] + xs[xs.length * .96 | 0]) / 2 + moved[i]
      to.fillStyle = '#fdeccb'; to.fillRect(i % COLUMNS * CELL, (i / COLUMNS | 0) * CELL, CELL, CELL)
      const x0 = Math.max(0, Math.min(S - side, mid - side / 2)), y0 = Math.max(0, top - 74)
      to.drawImage(one, x0, y0, side, side, i % COLUMNS * CELL, (i / COLUMNS | 0) * CELL, CELL, CELL)
    }
    return sheet.toDataURL('image/webp', .95)
  }, { shots, before, was: old.columns, moved: ids.map(id => picks[id]?.dx || 0), COLUMNS, CELL })
  fs.writeFileSync(new URL('faces.webp', out), Buffer.from(url.split(',')[1], 'base64'))
  fs.writeFileSync(new URL('faces.json', out), JSON.stringify({ ids, columns: COLUMNS }) + '\n')
  console.log(ids.length + ' portraits')
}
