// Draft-only Keeper's Peak comparison. Apply the review patch in an isolated
// checkout before running. Only the capture build gets the frame callback.
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { build, preview } from 'vite'
import { chromium } from 'playwright'

const mode = process.argv[2]
if (!['budget', 'zoom'].includes(mode)) throw Error('Expected budget or zoom')
const outDir = 'dist/keeper-' + mode
const url = 'http://127.0.0.1:4184/'
const capture = {
  name: 'keeper-comparison', enforce: 'pre',
  transform(source, id) {
    if (id.endsWith('/src/KeeperLookout.jsx')) {
      return source + '\nwindow.__keeper = {grassPasses,setGrassDetail,edgePlants,track,bend,get far(){return distantGrass}}'
    }
    if (!id.endsWith('/src/App.jsx')) return
    const find = 'useFrame((_, dt) => COMPOSER.current?.render(dt), 1)'
    if (!source.includes(find)) throw Error('Missing post-processing hook')
    return source.replace(find, `useFrame((_, dt) => {
      const post=COMPOSER.current
      if(post && window.__pair)window.__pair({post,gl,camera,spin,P,VIEW,CAM,dt})
      else post?.render(dt)
    }, 1)`)
  },
}
await build({ logLevel: 'error', build: { outDir }, plugins: mode === 'zoom' ? [capture] : [] })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 4184, strictPort: true } })
try {
  if (mode === 'budget') {
    const child = spawn(process.execPath, ['tests/perf/budget.mjs', url, '--only', 'desktop', '--view', 'orbit'], { stdio: 'inherit' })
    process.exitCode = await new Promise((resolve, reject) => {
      child.on('error', reject)
      child.on('exit', code => resolve(code ?? 1))
    })
  } else await zoom()
} finally { server.httpServer.close() }

async function zoom() {
  fs.mkdirSync('keeper-review', { recursive: true })
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    const errors = []
    p.on('pageerror', e => { errors.push(e.message); console.error(e.message) })
    await p.exposeFunction('saveKeeper', (record, before, after) => {
      const base = 'keeper-review/' + record.id
      if (before) fs.writeFileSync(base + '-before.png', Buffer.from(before.split(',')[1], 'base64'))
      if (after) fs.writeFileSync(base + '-after.png', Buffer.from(after.split(',')[1], 'base64'))
      fs.writeFileSync(base + '.json', JSON.stringify(record))
      console.log(record)
    })
    await p.addInitScript(() => { window.__snap = 1 })
    await p.goto(url + '?enter&nosave&t=day&view=orbit&nogame&z=lookout&q=fixed')
    await p.waitForFunction(() => window.__keeper && window.__groundReady && window.__shoreReady &&
      window.__loadMarks?.villagers && window.__calls > 0, null, { timeout: 45*60_000, polling: 1000 })
    await p.evaluate(sequence)
    await p.waitForFunction(() => window.__keeperDone, null, { timeout: 48*60_000, polling: 1000 })
    if (errors.length) throw Error('Browser errors during comparison')
  } finally { await browser.close() }
}

function sequence() {
  const k = window.__keeper
  const writes = []
  let frame = -2
  window.__pair = ({post,gl,camera,spin,P,VIEW,dt}) => {
    const far = k.far
    const render = (time) => {
      const r = gl.info.render, c = r.calls, t = r.triangles
      post.render(time)
      return { calls: r.calls-c, tris: r.triangles-t }
    }
    const after = render(dt)
    const save = frame === 0 || frame === 3 || (frame >= 10 && frame <= 80)
    if (save) {
      const image = gl.domElement.toDataURL()
      const v = k.edgePlants.localToWorld(k.track(4.4,k.bend(4.4)).clone().multiplyScalar(12)).project(camera)
      const record = {id:frame, mode:VIEW.mode, far, radius:camera.position.length(), x:v.x, y:v.y, after}
      // Use a second draw whenever geometry differs, plus near and return
      // controls. Hold simulation time, post effects and camera fixed.
      let original
      if (far || [0,3,10,80].includes(frame)) {
        k.setGrassDetail(false)
        record.before = render(0)
        original = gl.domElement.toDataURL()
        k.setGrassDetail(far)
      }
      writes.push(window.saveKeeper(record, original, image))
    }
    if (frame === 0) window.__setView('zone')
    if (frame === 3) {
      P.n.copy(k.track(4.4,k.bend(4.4)))
      P.target=null
      P.fwd.copy(k.track(1.6,k.bend(1.6))).projectOnPlane(P.n).normalize()
      P.face.copy(P.fwd)
      window.__camBehind()
      spin.a = -Math.atan2(P.n.x,P.n.z)
      spin.v = 0
      window.__setView('follow')
    }
    if (frame === 10) { window.__snap=0; window.__setView('orbit') }
    if (frame === 42) window.__setView('follow')
    if (frame++ === 80) {
      delete window.__pair
      Promise.all(writes).then(() => { window.__keeperDone = true })
    }
  }
}
