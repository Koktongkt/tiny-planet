import { createRegistry } from './registry.js'
import { createMonitor } from './monitor.js'
import { startupPolicy } from './scheduler.js'

// One manager per world. Studios and the separate title renderer do not
// configure an indoor start, so they never retain a scratch pool.
export function createMemoryManager() {
  const resources = createRegistry()
  const world = Symbol('world')
  const cast = Symbol('initial character preparation')
  const trimmers = new Map()
  let monitor, baking = false, active = false
  return {
    resources, world,
    get active() { return active },
    get preparingCast() { return baking },
    // Builders opt in only for scratch storage and expired, unborrowed entries.
    // A stable key prevents repeated invocations of one builder from piling up.
    onTrim(key, fn) {
      trimmers.set(key, fn)
      return () => { if (trimmers.get(key) === fn) trimmers.delete(key) }
    },
    trim(phase, now) {
      let bytes = 0
      for (const run of trimmers.values()) bytes += run(phase, now) || 0
      return bytes
    },
    start(options) {
      const policy = startupPolicy(options)
      active = true
      baking = policy.mobile
      if (options.query.has('memory')) monitor = createMonitor(() => performance.memory)
      return policy
    },
    scratch(key, create, dispose) {
      return baking ? resources.acquire(cast, key, create, dispose) : null
    },
    stage(name, ms) {
      if (name === 'villagers') {
        baking = false
        resources.releaseOwner(cast)
      }
      monitor?.record(name, ms, resources.size)
    },
    disposeWorld() {
      active = baking = false
      trimmers.clear()
      resources.releaseOwner(cast)
      resources.releaseOwner(world)
      monitor = undefined
    },
    snapshot() { return monitor?.snapshot() || [] }
  }
}
export const memory = createMemoryManager()
