function paperTexture() {
  let seed = 13;
  const paper = document.createElement('canvas');
  paper.width = paper.height = 120;
  const ctx = paper.getContext('2d', { willReadFrequently: true }),
    im = ctx.createImageData(paper.width, paper.height);
  for (let i = 0; i < im.data.length; i += 4) {
    im.data[i] = im.data[i + 1] = im.data[i + 2] = (seed = seed * 16807 % 2147483647) / 2147483647 * 255;
    im.data[i + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  parent.document.querySelector('#ld #paper').style.backgroundImage = 'url(' + paper.toDataURL() + ')';
}

// Input belongs to the iframe. Only serializable event fields cross the worker boundary.
const host = parent.__loader
const main = document.querySelector('main')
const size = () => ({ width: innerWidth, height: innerHeight })
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const touch = matchMedia('(pointer:coarse)').matches
let worker, live = false
const handlers = new AbortController()
function stop() {
  handlers.abort()
  worker?.terminate()
  worker = null
}
async function fallback(error) {
  if (handlers.signal.aborted) return
  stop()
  if (live && !host.retryGarden()) return
  host.watchGarden('importing')
  host.float(false)
  if (error) console.warn('Using local garden renderer', error)
  // Keep the last composited frame until its replacement has drawn.
  if (!live) main.replaceChildren()
  const canvas = document.createElement('canvas')
  main.append(canvas)
  canvas.dataset.renderer = 'local'
  try {
    const { mount } = await import('./scene.jsx')
    if (!canvas.isConnected || !window.frameElement) return
    host.watchGarden('building')
    host.stage('garden', 2 / 3)
    const local = Object.create(host)
    local.connect = api => {
      for (const child of [...main.children]) if (child !== canvas) child.remove()
      host.connect(api)
    }
    await mount(canvas, local)
  } catch (err) {
    console.warn('Garden unavailable', err)
    host.fallback()
  }
}

function launch() {
  host.watchGarden('worker')
  host.stage("garden", 1 / 3)
  const canvas = document.createElement('canvas')
  if (!canvas.transferControlToOffscreen || !window.Worker) return fallback()
  main.append(canvas)
  // Keep the parent's effects canvas available for a local retry.
  const overlay = document.createElement('canvas')
  overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none'
  main.append(overlay)
  canvas.dataset.renderer = 'worker'
  worker = new Worker(new URL('./garden.worker.js', import.meta.url), { type: 'module' })
  const send = (type, data) => worker?.postMessage({ type, ...data })
  const listen = (target, type, fn) => target.addEventListener(type, fn, { signal: handlers.signal })
  worker.onerror = e => { e.preventDefault(); fallback(e.message) }
  worker.onmessage = ({ data }) => {
    if (!worker) return
    switch (data.type) {
      case 'importing':
        host.watchGarden('importing')
        break
      case 'building':
        host.watchGarden('building')
        host.stage('garden', 2 / 3)
        host.preloadWorld()
        break
      case 'live':
        live = true
        host.connect({
          start() { if (!host.loading) send('ready') },
          ready() { send('ready') },
          enter() { send('enter') },
          dispose: stop
        })
        break
      case 'reaction': canvas.dataset.reaction = data.value; break
      case 'float': host.float(data.active); break
      case 'filter': canvas.style.filter = data.value; break
      case 'clouds': host.driftClouds(null, ...data.args); break
      case 'error': fallback(data.message); break
    }
  }
  for (const type of ['pointerdown', 'pointerup', 'pointermove', 'pointerleave', 'pointercancel']) {
    listen(canvas, type, ({ clientX, clientY, pointerId, pointerType, isPrimary, button, buttons }) => {
      const clouds = type === 'pointerdown' || (type === 'pointermove' && pointerType === 'mouse' && !buttons)
        ? host.clouds.map(img => img.getBoundingClientRect().toJSON()) : null
      send('pointer', { event: { type, clientX, clientY, pointerId, pointerType, isPrimary, button, buttons }, clouds })
    })
  }
  listen(window, 'resize', () => send('resize', size()))
  listen(window, 'blur', () => send('blur'))
  listen(window, 'keydown', e => host.key(e))
  const visibility = () => send('visibility', { hidden: document.hidden, ...size() })
  listen(document, 'visibilitychange', visibility)
  listen(window, 'pageshow', e => { if (e.persisted) visibility() })
  const surface = canvas.transferControlToOffscreen()
  const fx = overlay.transferControlToOffscreen()
  worker.postMessage({ type: 'init', surface, fx, touch, reduced, standalone: host.standalone, theme: host.theme,
    skies: host.skies, time: host.skyTime(), ...size() }, [surface, fx])
}
// A cached page can return with the same iframe. Terminating its worker
// here would leave a dead canvas when the installed app resumes.
addEventListener('pagehide', e => { if (!e.persisted) stop() }, { signal: handlers.signal })
try { launch() } catch (error) { fallback(error) }
// Never put a canvas readback or PNG encoding ahead of the scene request.
requestAnimationFrame(() => {
  if (window.frameElement) paperTexture()
})
