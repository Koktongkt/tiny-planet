import { gardenContext } from './context.js'
import { paintGarden } from './paint.js'

let api, surface, hovered, loading = true, clouds = []
const send = (type, data) => self.postMessage({ type, ...data })
const fail = error => send('error', { message: String(error?.stack || error) })
function resize({ width, height }) {
  if (!width || !height) return
  self.innerWidth = width
  self.innerHeight = height
  self.dispatchEvent(new Event('resize'))
}

async function init(data) {
  surface = data.surface
  resize(data)
  // Shared character art builds procedural canvas textures. Keep these browser
  // adapters local to this worker and install them before importing that art.
  self.window = self
  self.devicePixelRatio = 1
  self.matchMedia = query => ({ matches: query.includes('reduced-motion') ? data.reduced : data.touch })
  self.document = Object.assign(new EventTarget(), {
    hidden: false,
    documentElement: {
      classList: { contains: () => data.touch },
      hasAttribute: name => name === 'data-title-garden'
    },
    createElement(name) {
      if (name === 'canvas') return new OffscreenCanvas(1, 1)
      return { style: {} }
    }
  })

  surface.style = { set filter(value) { send('filter', { value }) } }
  surface.dataset = { set reaction(value) { send('reaction', { value }) } }
  surface.matches = () => hovered
  surface.getBoundingClientRect = () => ({ left: 0, top: 0, width: innerWidth, height: innerHeight })
  const start = performance.now()
  let motion
  const host = {
    get loading() { return loading },
    worker: true, standalone: data.standalone, touch: data.touch, fx: data.fx, theme: data.theme, skies: data.skies,
    paintGarden, skyTime: () => data.reduced ? 0 : data.time + (performance.now() - start) / 1000,
    float: active => send('float', { active }),
    get clouds() { return clouds },
    driftClouds(_, time, width, height, theme, zoom, push, x) {
      const key = zoom + '/' + push + '/' + x
      if (motion === key) return
      motion = key
      send('clouds', { args: [time, width, height, theme, zoom, push, x] })
    },
    connect(scene) {
      api = scene
      api.start()
      send('live')
    },
    fallback: () => fail('WebGL context lost')
  }
  send('importing')
  // Start the download first. Bring up WebGL on the actual surface while
  // the module is in flight. Three reuses this context on the same canvas.
  const scene = import('./scene.jsx')
  let gl
  try {
    gl = surface.getContext('webgl2', gardenContext(data.standalone))
  } catch { /* Let Three attempt normal initialization on unsupported workers. */ }
  const { mount } = await scene
  if (gl?.isContextLost()) throw new Error('Garden context lost during import')
  send('building')
  await mount(surface, host)
}

self.onmessage = ({ data }) => {
  switch (data.type) {
    case 'init': init(data).catch(fail); break
    case 'resize': resize(data); break
    case 'ready': loading = false; break
    case 'enter': api?.enter(); break
    case 'blur': self.dispatchEvent(new Event('blur')); break
    case 'visibility':
      document.hidden = data.hidden
      if (!data.hidden) resize(data)
      break
    case 'pointer': {
      const { type, ...fields } = data.event
      hovered = type !== 'pointerleave' && type !== 'pointercancel'
      if (data.clouds) clouds = data.clouds.map(rect => ({ getBoundingClientRect: () => rect }))
      surface.dispatchEvent(Object.assign(new Event(type), fields))
      break
    }
  }
}
