import { FARM_C } from '../beefarm/layout.js'
import { spatial } from './spatial.js'
import {passenger,railTour} from '../world/railway.js'
import {railwayMix} from '../world/railLife.js'
// Where is she, acoustically? Reads existing world data (src/world.js) + globals the game already exposes
// (window.__player, window.__home, T/VIEW from common.jsx, VILLAGE_POS from world/village.js).
import { WATERFALL } from '../world/zoneLayout.js'
import { coastalWind, forestWind } from '../world/wind.js'
import { ZONES, R, height, streamDir, streamNear, SEA_LAT } from '../world.js'
import { region } from '../world/regions.js'
import { OLD_WORLD } from '../world/flag.js'
import { T, VIEW, planetRef } from '../common.jsx'
import { beesAwake, humAt } from '../beefarm/rhythm.js'
import { VILLAGE_POS as VILLAGE, TRAIN } from '../world/village.js'
const c = (x) => x < 0 ? 0 : x > 1 ? 1 : x
const ang = (n, z) => Math.acos(Math.max(-1, Math.min(1, n.x * z.x + n.y * z.y + n.z * z.z)))
const near = (n, z, r, fall) => c(1 - Math.max(0, ang(n, z) - r) * R / fall) // 1 inside the zone, fading over `fall` world units
const _n = { x: 0, y: 1, z: 0 }
const PEAK = OLD_WORLD ? null : region('peak') // (reworked planet only: Keepers' Peak and the southern sea)
// Camera and planet matrices are world-space. Convert the right axis once per audio tick.
const right = [0, 0, 0]
function cameraRight() {
  const a = window.__camera?.matrixWorld?.elements, b = planetRef.current?.matrixWorld?.elements
  if (!a || !b) return null
  for (let i = 0; i < 3; i++) right[i] = a[0]*b[i*4] + a[1]*b[i*4+1] + a[2]*b[i*4+2]
  return right
}
export function defaultListener() {
  const P = window.__player, H = window.__home, M = window.__museum, R = window.__scRide, L = window.__layout
  let n = P && P.n ? P.n : _n
  if (H && H.inside && L && L.homeN) n = L.homeN
  // where she is, for the score: her house (HOME.inside), the museum hall (museumC MU.inside), aboard the train, or out
  const house = !!(H && H.inside), museum = !!(M && M.inside), loc = house ? 'house' : museum ? 'museum' : (passenger.current?.mode==='riding'||R?.riding) ? 'train' : 'outdoor'
  return { n, wet:T.wet||0, phase: T.phase, sailing: !!P?.sailing, sleeping: H?.pose?.kind === 'sleep', right: cameraRight(), mode: VIEW.mode, inside: house || museum, loc, night: T.night, season: T.season }
}
/** zone weights 0..1: bees (the bee farm's hum), river, lake (lake + harbour sea), forest, village, meadow, hill, peak (Keepers' Peak), sea (the
 *  southern shore), night */
export function zonesAt(L) {
  const n = L.n, len = Math.hypot(n.x, n.y, n.z) || 1, u = { x: n.x / len, y: n.y / len, z: n.z / len }
  const s = streamNear(u), bank = Math.max(0, s.d - s.half)
  const river = c(1 - bank / 2.6) ** 2
  const lake = near(u, ZONES.lake, ZONES.lake.r * .95, 2.6) ** 1.5
  const harbour = near(u, ZONES.harbour, ZONES.harbour.r, 2.4)
  const falls = spatial(u, WATERFALL?.foot, L.right, R, 4.6)
  const riverPan = river ? spatial(u, streamDir(s.t), L.right, R).pan : 0
  const [x,y,z,force] = forestWind.value
  const gust = force ? spatial(u, {x,y,z}, L.right, R, 3.2) : null
  const forest = Math.max(near(u, ZONES.forest, ZONES.forest.r, 2.5), near(u, ZONES.giant, ZONES.giant.r, 2))
  const village = near(u, VILLAGE, 0.1, 3), meadow = Math.max(near(u, ZONES.meadow, ZONES.meadow.r, 2.5), 0.7 * near(u, ZONES.terraces, ZONES.terraces.r, 2))
  const hill = c((height(u) - 0.12) / 0.7)
  // reworked planet: the Peak's summit (wind + birds) and the sea shore (surf), fading over 3 units; 0 under ?world=old
  const peak = PEAK ? near(u, PEAK, PEAK.r, 3) : 0
  const coast = (Math.asin(Math.max(-1, Math.min(1, u.y))) - SEA_LAT) * R
  const sea = OLD_WORLD ? 0 : c(1 - coast / 3) ** 1.5
  const surf = OLD_WORLD ? 0 : c(1 - Math.abs(coast) / 3) ** 1.5
  // Stage C: rain 0..1 from the weather hooks (__T.kind / __T.rain; Codor), read defensively
  const rain = L.rain ?? (typeof T.rain === 'number' ? T.rain : T.kind === 'rain' ? 1 : 0)
  // Stage C train: distance to the nearest car (TRAIN.cars, zones.jsx), speed from liveC's TS, riding from liveC's RIDE
  const tr = trainNear(u, L)
  const hives = OLD_WORLD ? 0 : humAt(u)
  const bees = hives * beesAwake({ night: L.night ?? T.night, dusk: L.dusk ?? T.dusk, rain: c(rain) })
  // Resolve the actual shore and paddies separately from their shared ambient beds.
  const district = !OLD_WORLD && near(u, FARM_C, .15, 1.5) > .5 ? 'farm' : peak > .65 ? 'peak' :
    near(u, ZONES.terraces, ZONES.terraces.r, 1) > .6 ? 'terraces' :
    near(u, ZONES.harbour, ZONES.harbour.r, 1.8) > .55 ? 'harbour' :
    near(u, VILLAGE, 2.5 / R, 1.7) > .5 || village > .7 ? 'village' :
    forest > .65 ? 'forest' : lake > .55 ? 'lake' : meadow > .65 ? 'meadow' : null
  return { region: district, harbour, surf, riverPan, falls: falls.gain ** 1.4, fallsPan: falls.pan,
    breeze: c(coastalWind.value), gust: gust ? c(gust.gain * force) : 0, gustPan: gust?.pan || 0,
    bees, marketPan: spatial(u, VILLAGE, L.right, R).pan, market: OLD_WORLD ? 0 : near(u, VILLAGE, 2.5 / R, 1.7), river, lake, forest, village, meadow, hill, peak, sea, night: c(L.night ?? T.night), rain: c(rain), ...tr }
}
/** {train 0..1 (1 within ~0.6 units, fading over 4), trainSpeed 0..1, riding} — L.train / L.trainSpeed / L.riding override */
export function trainNear(u, L = {}) {
  const w = typeof window !== 'undefined' ? window : {}, cars = L.cars || (TRAIN.cars || []), RIDE = w.__scRide, TS = w.__sc && w.__sc.TS
  let d = Infinity
  for (const g of cars) { if (!g || !g.position) continue; const p = g.position, l = Math.hypot(p.x, p.y, p.z) || 1; d = Math.min(d, ang(u, { x: p.x / l, y: p.y / l, z: p.z / l }) * R) }
  const j=passenger.current
  const riding = L.riding ?? (j?j.mode==='riding':!!RIDE?.riding)
  return { train: L.train ?? (riding ? 1 : c(1 - Math.max(0, d - 0.6) / 4) ** 1.5), trainSpeed: c(L.trainSpeed ?? (TS && typeof TS.speed === 'number' ? TS.speed : 0)), riding, ...(j?railwayMix(railTour,j.time,L.night??T.night):{}) }
}
