import { createRegistry } from './registry.js'
import { createMonitor } from './monitor.js'
import { startupPolicy } from './scheduler.js'

// One manager per world. Studios and the separate title renderer do not
// configure an indoor start, so they never retain a scratch pool.
export function createMemoryManager() {
  const resources = createRegistry()
  const cast = Symbol('initial character preparation')
  let monitor, baking = false
  return {
    resources,
    get preparingCast() { return baking },
    start(options) {
      const policy = startupPolicy(options)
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
    snapshot() { return monitor?.snapshot() || [] }
  }
}
export const memory = createMemoryManager()
