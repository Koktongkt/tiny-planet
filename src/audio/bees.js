import { R } from '../world.js'
import { beeHomes, HUM_FAR } from '../beefarm/rhythm.js'
import { spatial } from './spatial.js'
import { fieldLoop } from './fieldLoop.js'

// Keep the existing maximum hum at the nearest hive. Weight only direction
// by the active sources so crossing between them never doubles the volume.
export function beePan(n, right) {
  let sum = 0, side = 0
  for (const home of beeHomes) {
    const { pan, gain } = spatial(n,home.n,right,R,HUM_FAR)
    const weight = (gain*home.k)**2
    side += weight*pan
    sum += weight
  }
  return sum ? .67*side/sum : 0
}

// The live farm simulation owns daylight, weather and listener distance.
export function beeHum(ctx, destination, load) {
  return fieldLoop(ctx, destination, new URL('./field/bees.mp3', import.meta.url), .1, load)
}
