// Where the stories of the lake's dock and the harbour happen (sites.js puts them with the others). Whatever is new there stands
// in the water, hangs on something solid, or is carried.
import { R, SEA_W, around, dir } from '../../world.js'
import { landing, forward } from '../../world/walkDeck.js'
import { lake, waterRadius } from '../../world/lakeRide.js'
import { beacon, east, stalls, west } from '../../world/harbourPlan.js'
import { normal } from '../../world/seaHelm.js'
import { THIRD } from '../../world/thirdBuoy.js'
import { merchants } from '../../npc/harbourLife.js'
import { yardGate } from '../../home/yard.js'
import { onHouse } from '../../world/village.js'
import { SLOTS } from '../../world/square.js'

const side = landing.clone().cross(forward), [gx, gz] = yardGate().c
/** on and off the lake's dock: x to the right as she looks out, z along the boards from the land */
export const dock = (x, z) => landing.clone().multiplyScalar(waterRadius).addScaledVector(side, x).addScaledVector(forward, z).normalize()
/** round the lighthouse: how far from the middle of it, and which way, in degrees from its door */
const light = (d, turn) => { const a = turn * Math.PI / 180, s = beacon.n.clone().cross(beacon.fwd); return beacon.n.clone().addScaledVector(beacon.fwd, Math.cos(a) * d / R).addScaledVector(s, Math.sin(a) * d / R).normalize() }
const [nagi, mio] = merchants.map(m => m.work.n), e = east.at
/** where the Mayor comes up, and the lamp at the end of the dock */
export const LILY = dock(-.25, 1.86), LAMP = dock(-.367, 1.375)
/** the wide sand below the meadow, along the edge of the water and out into it */
const sand = (lat, lon) => dir(lat, lon)
/** the lake's own edge, for a heron */
const bank = d => around(lake, d / R, 2.92)

export const SHORES = {
  // Jiro: the good board, which is oiled
  board: { n: dock(-.18, 1.03), at: LILY, jiro: dock(.155, .98), place: 'Lake', reach: .42, up: .5 },
  // Gonta: the bow of his boat, from the pier. Oharu comes down it in the morning
  bow: { n: e(.63, -.36), at: e(.5, -.8), gonta: e(.96, -.37), oharu: e(1.24, -.16), place: 'Harbour', reach: .55, up: .5 },
  // Oharu: where Margaret goes home. `water` is where she goes in. At the pier's end, and clear of Gonta's chair
  'margaret pier': { n: e(1.64, .66), at: e(2.2, .66), water: e(2.24, .66), place: 'Harbour', reach: .6, up: .4 },
  'margaret rocks': { n: light(.9, -14), at: light(1.6, -14), water: light(1.06, -14), place: 'By the lighthouse', reach: .6, up: .4 },
  'margaret sea': { n: normal(-3.4, 4.35), at: normal(-3.4, 5), place: 'Past the second buoy', reach: 1.25, up: .5, sea: true },
  // Mina: out where the sound changes, and the other end of it
  'bottle sea': { n: normal(-3.4, 4.35), at: normal(-3.4, 5), place: 'Past the second buoy', reach: 1.25, up: .5, sea: true },
  'bottle shore': { n: sand(-.787, -1.62), at: sand(-.804, -1.613), water: sand(-.86, -1.62), place: 'The wide sand', reach: .6, up: .3 },
  // Nagi: three of the four floats have people. One of them is a heron
  heron: { n: bank(4.02), at: bank(3.66), place: 'Lake', reach: .7, up: .5 },
  hook: { n: e(-.64, .2), at: e(-.42, .6), nagi: e(-.06, .24), place: 'Harbour', reach: .6, up: .5 },
  // Mio: the front of the counter, and the queue
  counter: { n: e(.71, .3), at: mio, mio, nagi: e(.42, .24), jiro: e(.4, .26), place: 'Harbour', reach: .55, up: .5 },
  // Tanabe, on the other side of her gate
  post: { n: onHouse(0, gx, gz - .3), at: onHouse(0, gx, gz + .32), bend: onHouse(0, gx + .42, gz + 1.25), place: 'Your garden gate', reach: .6, up: .34 },
  // once the stories are over: Mina's list on its board, and her bell
  list: { n: west.at(.2, -.12), at: west.at(.2, -.42), place: 'Harbour', reach: .5, up: .4 },
  hooks: { n: e(-.72, .2), at: e(-.72, .52), place: 'Harbour', reach: .45, up: .5 },
  tray: { n: SLOTS.oharu.n.clone().addScaledVector(SLOTS.oharu.fwd, .8 / R).normalize(), at: SLOTS.oharu.n, place: 'Square', reach: .6, up: .5 },
  quay: { n: lake.clone(), at: lake, place: 'Harbour', reach: .6, up: .5 }, // wherever she stands still on the boards (coastwork.js moves it)
  bucket: { n: lake.clone(), at: lake, place: 'By the water', reach: .3, up: .5, sea: true }, // wherever she stands with it (coastwork.js moves it)
  buoy: { n: THIRD.n, at: THIRD.n, place: 'The third buoy', reach: 1.1, up: .6, sea: true },
}
/** how far out she is, past the end of the pier, for what she stops hearing on the way (world units from Oharu's stall) */
export const OUT = n => n.angleTo(e(.9, -.5)) * R
export const seaLevel = R + SEA_W
export { nagi, stalls }
