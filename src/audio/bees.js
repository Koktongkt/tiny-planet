import { fieldLoop } from './fieldLoop.js'

// The live farm simulation owns daylight, weather and listener distance.
export function beeHum(ctx, destination, load) {
  return fieldLoop(ctx, destination, new URL('./field/bees.mp3', import.meta.url), .1, load)
}
