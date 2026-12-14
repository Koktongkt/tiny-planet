// Render all study steps from the running development server.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fits } from '../studios/bodyProfiles.js'

const [out = 'body-study', url = 'http://localhost:5190', study = 'body'] = process.argv.slice(2)
const parameters = { body: 'step', clothing: 'trim', tailoring: 'finish', surface: 'surface', outline: 'ink' }
if (!Object.hasOwn(parameters, study)) throw new Error('Use body, clothing, tailoring, surface or outline')
const outline = study === 'outline'
const surface = study === 'surface' || outline
const parameter = parameters[study]
const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const stats = []
const errors = []
try {
  const page = await browser.newPage({
    viewport: surface ? { width: 600, height: 912 } : { width: 500, height: 760 },
  })
  page.on('pageerror', (error) => errors.push(error.message))
  for (const [step, label] of (outline ? ['original'] : ['baseline', 'A', 'B']).entries()) {
    const dir = join(out, label)
    mkdirSync(dir, { recursive: true })
    const shot = new URL('/bodystudio.html?still&face=happy', url)
    if (study === 'body') shot.searchParams.set('trim', '0')
    if (study === 'clothing' || study === 'body') shot.searchParams.set('finish', '0')
    shot.searchParams.set(parameter, outline ? label : step)
    if (!surface) shot.searchParams.set('surface', '0')
    if (study === 'surface') shot.searchParams.set('ink', 'original')
    await page.goto(shot.href)
    await page.waitForFunction(() => typeof window.captureBody === 'function', null, { timeout: 120000 })
    for (const [view, angle, grip = 0] of [
      ['front', 0],
      ['three', -35],
      ['walk', -35],
      ...(study === 'tailoring'
        ? [
            ['holdA', 0, 1],
            ['holdB', 0, 2],
            ['angleA', -35, 1],
            ['angleB', -35, 2],
          ]
        : []),
      ...(study === 'surface' || study === 'clothing'
        ? [
            ['side', -90],
            ['back', 180],
          ]
        : []),
    ]) {
      for (const name of Object.keys(fits)) {
        const renders = await page.evaluate(
          async ({args, outline, label}) => {
            const frame = await window.captureBody(...args)
            return outline ? window.captureInk() : [[label, ...frame]]
          },
          {args:[name, angle, view === 'walk', surface && view !== 'walk' ? 'approved' : grip], outline, label},
        )
        if (errors.length) throw Error(errors.join('\n'))
        for (const [variant, image, calls, triangles] of renders) {
          if (!calls || !triangles || !image.startsWith('data:image/png;base64,'))
            throw Error('Empty render for ' + name)
          const target = join(out, variant)
          mkdirSync(target, { recursive: true })
          writeFileSync(join(target, name + '-' + view + '.png'), Buffer.from(image.split(',')[1], 'base64'))
          stats.push({ label:variant, name, view, calls, triangles })
        }
      }
    }
  }
  writeFileSync(join(out, 'metrics.json'), JSON.stringify(stats, null, 2))
} finally {
  await browser.close()
}
