// Every place the map names. Positions come from the modules that build the world, so the map follows when a place moves.
// n: where it stands, icon: drawn by icons.js, wash: [colour, radius in radians] tinted on the ground, p: which label wins when two
// would overlap (lower first). Pure data: tests/unit/minimap.test.mjs checks it against the world.
import { ZONES, dir, zv } from '../world.js'
import { OLD_WORLD } from '../world/flag.js'
import { SQUARE_C } from '../world/square.js'
import { FARM_C } from '../beefarm/layout.js'
import { MILL } from '../world/meadowLayout.js'
import { beacon, east } from '../world/harbourPlan.js'
import { hutNormal } from '../world/farmHut.js'
import { halts } from '../world/railReview.js'
import { railDir } from '../world/railway.js'

const at = (id) => zv(ZONES[id]).normalize()
const lake = { id: 'lake', name: 'Lake', n: at('lake'), icon: null, water: true, p: 3 }
export const PLACES = OLD_WORLD ? [lake,
  { id: 'forest', name: 'Forest', n: at('forest'), icon: 'tree', p: 2, wash: ['#5f9a4e', ZONES.forest.r] },
  { id: 'harbour', name: 'Harbour', n: at('harbour'), icon: 'boat', p: 2 },
  { id: 'meadow', name: 'Meadow', n: at('meadow'), icon: null, p: 3 },
] : [lake,
  { id: 'village', name: 'Village', n: SQUARE_C.clone(), icon: 'village', p: 1, wash: ['#e9d5a2', .27] },
  { id: 'beefarm', name: 'Bee farm', n: FARM_C.clone(), icon: 'hive', p: 2, wash: ['#c3a8dc', .22] },
  { id: 'meadow', name: 'Windmill Meadow', n: MILL.clone(), icon: 'mill', p: 2 }, // its ground is tinted from the grass field itself
  { id: 'forest', name: 'Camphor Forest', n: at('forest'), icon: 'tree', p: 2, wash: ['#5b9450', ZONES.forest.r * 1.35] },
  { id: 'terraces', name: 'Rice farm', n: hutNormal.clone(), icon: 'rice', p: 3, wash: ['#8fcbb0', .2] },
  { id: 'museum', name: 'Museum', n: at('museum'), icon: 'museum', p: 3 },
  { id: 'harbour', name: 'Harbour', n: east.n.clone(), icon: 'boat', p: 2 },
  { id: 'lighthouse', name: 'Lighthouse', n: beacon.n.clone(), icon: 'light', p: 4 },
  { id: 'peak', name: "Keepers' Peak", n: at('peak'), icon: 'peak', p: 1, wash: ['#c9bca5', .3] },
  { id: 'sea', name: 'The Sea', n: dir(-1.2, .6), icon: null, water: true, p: 5 },
]
/** railway halts, on the rails */
export const STATIONS = OLD_WORLD ? [] : halts.map(h => ({ name: h.name, n: railDir(h.lon) }))
