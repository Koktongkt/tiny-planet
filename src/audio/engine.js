import { connectLayers, applyOutput, getLayers } from './layers.js'
import { fieldLoop } from './fieldLoop.js'
import { railAudio } from './railAudio.js'

// Source levels are linear gains on isolated mono recordings. Location,
// weather and attention come from the same listener tick as gameplay.
export function buildGraph(ctx, dest = ctx.destination, take) {
  const gain = value => { const g = ctx.createGain(); g.gain.value = value; return g }
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.ratio.value = 6
  limiter.attack.value = .01
  limiter.release.value = .3
  const trim = gain(1), master = gain(0), amb = gain(1), music = gain(0), sfx = gain(1)
  const muffle = ctx.createBiquadFilter()
  muffle.type = 'lowpass'
  muffle.frequency.value = 18000
  muffle.Q.value = .5
  const { buses, wildlife, apply } = connectLayers(ctx, master, muffle, sfx, amb)
  amb.connect(muffle)
  muffle.connect(master)
  music.connect(master)
  sfx.connect(master)
  master.connect(limiter)
  limiter.connect(trim)
  trim.connect(dest)
  function applyLayers() { apply(); applyOutput(master, limiter, trim) }
  applyOutput(master, limiter, trim)

  const wind = fieldLoop(ctx, amb, new URL('./field/air.mp3', import.meta.url), .095)
  const leaves = fieldLoop(ctx, amb, new URL('./field/leaves.mp3', import.meta.url), .12)
  const grass = fieldLoop(ctx, amb, new URL('./field/grass.mp3', import.meta.url), .082)
  const river = fieldLoop(ctx, amb, new URL('./field/river.mp3', import.meta.url), .18)
  const falls = fieldLoop(ctx, amb, new URL('./field/falls.mp3', import.meta.url), .25)
  const dock = fieldLoop(ctx, amb, new URL('./field/dock.mp3', import.meta.url), .15)
  const rain = fieldLoop(ctx, amb, new URL('./field/rain.mp3', import.meta.url), .23)
  // Interior patter bypasses the outdoor low-pass. Crickets follow Animals.
  const roof = fieldLoop(ctx, buses.ambience, new URL('./field/roof.mp3', import.meta.url), .23)
  const insects = fieldLoop(ctx, wildlife, new URL('./field/crickets.mp3', import.meta.url), .019)
  const rail = railAudio(ctx, amb, take, bus =>
    fieldLoop(ctx, bus, new URL('./field/rails.mp3', import.meta.url), .21))
  const beds = [wind, leaves, grass, river, falls, dock, rain, roof, insects, rail]
  function setMix(m) {
    const levels = getLayers()
    const a = levels.ambience > 0 ? 1 : 0
    wind.update(a * m.wind, 0, .88 + .2 * m.windTone)
    leaves.update(a * m.leaves, m.leavesPan)
    grass.update(a * m.grass)
    river.update(a * m.river, m.riverPan)
    falls.update(a * m.falls, m.fallsPan)
    dock.update(a * m.dock, m.dockPan)
    rain.update(a * m.rain * m.attention)
    roof.update(a * m.roof * m.attention)
    insects.update(levels.animals > 0 ? m.insects : 0, m.insectsPan, 1, m.phrase)
    if (a) rail.tick(m)
    else rail.stop()
    muffle.frequency.setTargetAtTime(500 + 17500 * m.muffle ** 2, ctx.currentTime, .35)
  }
  function stop() { for (const bed of beds) bed.stop() }
  function dispose() {
    for (const bed of beds) bed.dispose()
    master.disconnect()
    limiter.disconnect()
    trim.disconnect()
  }
  return { ctx, master, amb, buses, wildlife, applyLayers, music, sfx, setMix, stop, dispose,
    get fieldBytes() { return beds.reduce((n, bed) => n + (bed.bytes || 0), 0) } }
}
