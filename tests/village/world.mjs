// Loads the game's real routine modules in Node, JSX and all, so the village record reads what the game reads.
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

// Modules draw their canvas textures and look up the page as they load. Nothing here is ever shown.
function pretendPage() {
  const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop() {} }), set: (t, k, v) => { t[k] = v; return true } })
  const nothing = () => {}, el = () => ({ width: 0, height: 0, style: {}, getContext: () => ctx, setAttribute: nothing, appendChild: nothing, addEventListener: nothing, classList: { contains: () => false, add: nothing }, relList: { supports: () => false } })
  Object.assign(globalThis, {
    window: globalThis, innerWidth: 1200, innerHeight: 800, location: { search: '?nosave', href: 'http://localhost/', hostname: 'localhost', hash: '' },
    document: { createElement: el, createElementNS: el, documentElement: el(), head: el(), body: el(), addEventListener: nothing, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
    matchMedia: () => ({ matches: false, addEventListener: nothing }), addEventListener: nothing, dispatchEvent: nothing, requestAnimationFrame: () => 0,
    localStorage: { getItem: () => null, setItem: nothing, removeItem: nothing }, HTMLElement: class {}, Image: class {},
  })
  if (!globalThis.navigator) globalThis.navigator = { userAgent: 'node', platform: '', maxTouchPoints: 0 } // Node 21 and later bring their own
}

const MODULES = {
  world: 'world', routines: 'npc/routines', choice: 'npc/dayChoice', forest: 'npc/forestDays', north: 'npc/northDays', lake: 'npc/lakeVisits', rail: 'npc/railVisits', harbour: 'npc/harbourLife',
  harbourEvents: 'npc/harbourEvents', field: 'world/lakeField', rice: 'world/riceCycle', mill: 'npc/millFamily', yui: 'npc/yuiFamily', daybook: 'npc/daybook',
  masaru: 'npc/masaruDay', masaruSpots: 'npc/masaruRoute', bees: 'beefarm/daily', beeVisits: 'beefarm/visits', beeSquare: 'beefarm/squareVisits', beeFamily: 'beefarm/together',
  beeGuests: 'beefarm/company', diary: 'npc/diary', moments: 'npc/moments', meadow: 'meadow/meadowCompany', clock: 'talk/state', profiles: 'talk/profiles',
}
export async function loadVillage() {
  pretendPage()
  const warn = console.warn; console.warn = () => {} // drei carries its own three.js; nothing is drawn, so it does not matter
  const server = await createServer({
    configFile: false, root: fileURLToPath(new URL('../../', import.meta.url)), appType: 'custom', logLevel: 'error', esbuild: { jsx: 'automatic' },
    optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  })
  try {
    const game = {}
    for (const [name, path] of Object.entries(MODULES)) game[name] = await server.ssrLoadModule(`/src/${path}.js`)
    game.lookout = await server.ssrLoadModule('/src/KeeperLookout.jsx')
    game.sky = (await server.ssrLoadModule('/src/common.jsx')).T
    game.walkers = game.routines.buildNewWalkers({ chibiCook: true, pilotDock: true })
    await Promise.all(game.walkers.flatMap(w => [w.loadMill?.(), w.loadDay?.()]))
    return game
  } finally { await server.close(); console.warn = warn }
}
