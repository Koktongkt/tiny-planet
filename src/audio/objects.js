import { objects } from './objectIndex.js'

// Short contacts share one decode after audio unlock. A missed one-shot never
// fires late. The session owns the buffer, including the train's short cues.
export function objectBank(ctx, load = async signal => {
  const r = await fetch(new URL('./field/objects.mp3', import.meta.url), { signal })
  if (!r.ok) throw Error('Object sounds unavailable')
  return ctx.decodeAudioData(await r.arrayBuffer())
}, index = objects, preload = true) {
  let request, buffer, disposed = false, retry = 0, lastUse = 0
  function release() {
    request?.abort()
    request = buffer = null
  }
  function tick(wanted) {
    if (disposed) return
    if (!wanted) {
      // Do not thrash the decoder on a short indoor or camera transition.
      if (ctx.currentTime - lastUse >= 8) release()
      return
    }
    lastUse = ctx.currentTime
    if (request || buffer || ctx.currentTime < retry) return
    const r = request = new AbortController()
    return load(r.signal).then(b => {
      if (request === r) buffer = b
    }).catch(() => {
      if (!r.signal.aborted) retry = ctx.currentTime + 10
    }).finally(() => { if (request === r) request = null })
  }
  function take(name) {
    if (!buffer || !Object.hasOwn(index, name)) return
    const [offset, duration] = index[name]
    return { buffer, offset, duration }
  }
  return { take, tick, ready: preload ? tick(true) : undefined, release,
    get bytes() { return buffer ? buffer.length * buffer.numberOfChannels * 4 : 0 },
    dispose() { disposed = true; release() } }
}

// Recording, gain and optional rate. Keep the museum's heavier leaf distinct
// from the small garden gate. A repaired latch no longer squeaks.
export const materials = {
  door_open: ['door_open', .29], door_close: ['door_close', .22],
  museum_open: ['hall', .225], lamp_click: ['switch_click',.13], curtain:['cloth',.135],
  fire_log:['log',.19], yarn:['wool',.12], knock:['knock',.21], chair:['log',.105,.74],
  ceramic:['cup',.14], pulley:['pulley',.113], dip:['splash',.125], drip:['drip',.12],
  hall:['hall',.225], soil_touch:['soil',.2],
  gate_open: ['gate_open', .23], gate_close: ['gate_close', .17],
  gate_fixed_open: ['gate_fixed_open', .17], gate_fixed_close: ['gate_fixed_close', .15],
  skip:['skip',.22], rope:['rope',.076,.81], harbour_knock:['bridge',.105,.8],
  kite_cloth:['sail',.095], net_swish:['cloth',.13,1.32], paddle:['paddle',.125],
  bark_split:['split',.235], paws:['paws',.099,1.15], landing:['wool',.135],
  fur:['cloth',.063,.86], branch_flex:['twig',.10,.78], leaf_rustle:['leaf',.135],
  mill_axle_b:['axle_b',.029,.86],
  mill_axle: ['mill_axle', .042], tea_chime: ['bell', .092, .92],
  bell: ['bell', .17], buoy_bell: ['bell', .15, .86], tune: ['flute', .2], alight: ['bridge', .2],
  step_grass: ['grass', .11], step_stone: ['gravel', .16], step_cap: ['fruit', .14, 1.29],
  tree_rustle: ['leaf', .19, .85], chop: ['chop', .32, .87],
  place: ['place', .2], pick: ['leaf', .17], bag: ['bag', .21], page: ['paper', .21],
  feed: ['feed', .19], munch: ['munch', .16], shutter: ['shutter', .25],
  dig: ['soil', .3], cast: ['cast', .27], splash: ['splash', .3],
  water: ['pour', .22], bath: ['water', .24], tea: ['pour', .2, .84],
  craft: ['mallet', .24], cook: ['sizzle', .21], cook_stir: ['stir', .19],
  cook_sizzle: ['sizzle', .16], cook_pour: ['pour', .18], cook_press: ['dough', .19],
  keeper_resonance: ['stone', .32, .8],
}
