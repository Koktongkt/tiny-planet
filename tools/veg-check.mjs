// Vegetation layer checks (dev tool, not a build input).
//   node tools/veg-check.mjs layout <baseURL> [query]   prints a hash of every non-plant instanced layout (trees, rocks,
//                                                     zone props, ...) once the late layers have mounted. With LIST=1 it
//                                                     also prints per-mesh hashes. Animated instances (birds, boats ...)
//                                                     differ run to run, so: run main twice, keep the meshes identical in
//                                                     both, and check every one appears unchanged with ?veg=old and with
//                                                     the new plants (Nov 2026: 166 stable meshes, 0 missing in both).
//   node tools/veg-check.mjs shots <baseURL> <outDir>  old vs new screenshots of the walk views + orbit.
// Chromium via PW_CHROMIUM (as tests/perf/budget.mjs), SwiftShader; late layers mount after ~1.5 min there.
import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'

const [mode, base = 'http://localhost:5191/', arg] = process.argv.slice(2)
// ready once the late layers mounted (main has no `veg` mark: run it with ?veg=old, which main ignores)
const READY = () => window.__loadMarks && window.__loadMarks.shore && window.__loadMarks.edgeveg && (location.search.includes('veg=old') || window.__loadMarks.veg)
const OLD_PLANT = /^(wind6_0|wind9_0|wind3_|wind4_0|foliage1\.5_0\.02)/ // old lawn tufts, flower stems, forest/edge ferns + tall grass, edge shrubs

async function open(b, url) {
  const p = await b.newPage({ viewport: { width: 1100, height: 700 } })
  p.on('pageerror', e => console.error('PAGEERR', e.message))
  await p.goto(url); await p.waitForFunction(READY, null, { timeout: 240000 }); await p.waitForTimeout(3000)
  return p
}
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
if (mode === 'layout') {
  const p = await open(b, base + '?' + (arg || 'enter&nosave&t=day&out&at=home'))
  const list = await p.evaluate((src) => { const re = new RegExp(src), out = []
    window.__scene.traverse(o => { if (!o.isInstancedMesh) return; let k = ''; try { k = String(o.material.customProgramCacheKey()) } catch { /* default key */ }
      if (k.startsWith('plant') || k.startsWith('tree') || re.test(k)) return
      // old trees (?trees=old): crowns, firs, camphor / giant crowns, and the two trunk cylinders
      if (/^(foliage0\.08_0\.4|foliage0\.06_0\.3|wind0\.0[24]_-0\.3)/.test(k)) return
      const gp = o.geometry.parameters; if (o.geometry.type === 'CylinderGeometry' && gp && ((gp.radiusTop === 0.05 && gp.radiusBottom === 0.1) || (gp.radiusTop === 0.075 && gp.radiusBottom === 0.13))) return
      const isOldFlowerHead = o.geometry.type === 'IcosahedronGeometry' && o.geometry.parameters.radius <= 0.04 // old ball-head flowers (lawn, wildflowers, meadow)
      if (isOldFlowerHead) return
      out.push(o.count + ':' + Array.from(o.instanceMatrix.array.slice(0, o.count * 16), x => x.toFixed(4)).join(',')) })
    return out }, OLD_PLANT.source)
  const hashes = list.map(s => createHash('sha1').update(s).digest('hex').slice(0, 10)).sort()
  console.log(JSON.stringify({ meshes: hashes.length, hash: createHash('sha1').update(hashes.join()).digest('hex').slice(0, 16), ...(process.env.LIST ? { list: list.map((s, i) => s.split(':')[0] + ':' + createHash('sha1').update(s).digest('hex').slice(0, 10)).sort() } : {}) }))
} else if (mode === 'shots') {
  mkdirSync(arg, { recursive: true })
  for (const v of ['home', 'village', 'forest']) for (const veg of ['', process.env.OLD || '&veg=old']) {
    const p = await open(b, `${base}?enter&nosave&t=day&out&at=${v}${veg}`)
    await p.keyboard.press('Escape').catch(() => {})
    await p.screenshot({ path: `${arg}/${v}${veg ? '-old' : ''}.png` }); console.log(v, veg || 'new', 'calls', await p.evaluate(() => window.__calls)); await p.close()
  }
  for (const veg of ['', process.env.OLD || '&veg=old']) { const p = await open(b, `${base}?enter&nosave&t=day&view=orbit&nogame${veg}`); await p.screenshot({ path: `${arg}/orbit${veg ? '-old' : ''}.png` }); await p.close() }
} else console.log('usage: node tools/veg-check.mjs layout|shots <baseURL> [query|outDir]')
await b.close()
