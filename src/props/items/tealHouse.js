// The teal flower-box cottage, one entry of the village house framework (props/houses/styles.js
// 'teal-flowerbox', built by props/houses/buildHouse.js). Kept as a named builder for callers and tests.
// Pure draft asset: the game does not import or place it. Review at /propstudio.html?id=house-teal-flowerbox&her=0.
import { buildHouse } from '../houses/buildHouse.js'

// opts as buildHouse: { position, rotation, scale, colors }
export function buildTealHouse(opts = {}) { return buildHouse('teal-flowerbox', opts) }
