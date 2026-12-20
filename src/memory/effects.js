import { memory } from './index.js'

// Only finite, immutable game presets belong here. Each user owns its Three
// attribute wrappers, so dropping one geometry cannot delete another's GPU
// buffers. Releasing the world drops the registry's last CPU references.
const releaseData = () => {}
export function effectData(key, create) {
  return memory.active
    ? memory.resources.acquire(memory.world, 'effects:' + key, create, releaseData)
    : create()
}
