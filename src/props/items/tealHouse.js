// The teal flower-box cottage, now one entry of the village house framework (props/houses/styles.js
// 'teal-flowerbox', built by props/houses/buildHouse.js). Kept as a named builder for callers and tests.
// DRAFT asset: only placed in the game behind ?dev=village-houses (world/villageHouses.js).
import { buildHouse } from '../houses/buildHouse.js'

// opts as buildHouse: { position, rotation, scale, colors }
export function buildTealHouse(opts = {}) { return buildHouse('teal-flowerbox', opts) }
