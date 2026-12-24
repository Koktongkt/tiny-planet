// The finer band of ground along every shore is on by default. `?shore=coarse` keeps the coarser mesh there instead; the
// legacy world (?world=old) never uses it. See docs/superpowers/specs/2026-11-25-ground-water-look-design.md
import { OLD_WORLD } from './flag.js'

const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
export const SHORE_FINE = !OLD_WORLD && q?.get('shore') !== 'coarse'

// every water surface is drawn this much below its gameplay level, so the carved bank stands proud of it and a
// band of bare earth shows (look A). Gameplay levels are unchanged. 0 in the legacy world.
export const WATER_DROP = OLD_WORLD ? 0 : 0.05
