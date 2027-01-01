// The sound of a fish on the line: water, reel and running line. The picture decides when (art/fish/waterView.js calls `hit`
// in the same frame as it draws each splash) and Handline.jsx tells `drive` how fast the reel turns, so nothing here
// keeps its own time. Water contacts use one recording. The reel, spray and moving line follow the simulation.
export const contacts = {
  plunge: ['splash', .46], breach: ['splash', .38], slap: ['wet', .31],
  drops:['drops',.12], drip:['drip',.11], click:['click',.09],
}
export const motionLevels = { whirr:.052, drag:.084, rush:.094 }
const MOST = 7
export function fishingSounds(ctx, out, on, recorded = () => null) {
  const live = new Set(), loops = {}
  function voice(buffer, gain, rate, pan, span) {
    const source = ctx.createBufferSource(), g = ctx.createGain(), side = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null
    source.buffer = buffer; source.playbackRate.value = rate; g.gain.value = gain
    source.connect(g); if (side) { side.pan.value = pan; g.connect(side); side.connect(out) } else g.connect(out)
    const one = { source, end() { live.delete(one); source.onended = null; source.disconnect(); g.disconnect(); side?.disconnect() } }
    source.onended = one.end; live.add(one)
    source.start(ctx.currentTime, span.offset, span.duration)
  }
  /** One sound, now. `size` 0..1 is how much water or how big a fish: larger is louder, lower and longer. */
  function hit(name, size = .5, vol = 1, pan = 0) {
    if (!on() || ctx.state !== 'running' || vol <= .01 || !Object.hasOwn(contacts,name)) return false
    const big = name === 'plunge' || name === 'breach'
    if (live.size >= (big ? MOST : MOST - 2)) return false
    const water = name !== 'click'
    const rate = (water ? 1.32 - .5 * size : 1) * (.96 + .08 * Math.random())
    const level = vol * (water ? .45 + .55 * size : 1)
    const [id, gain] = contacts[name], span = recorded(id)
    if (!span) return false
    voice(span.buffer, level * gain, rate, pan, span)
    return true
  }
  function loop(name, gain, rate) {
    let l = loops[name]
    if (!l) {
      if (gain <= .01) return
      const span = recorded(name)
      if (!span) return
      const source = ctx.createBufferSource(), g = ctx.createGain()
      source.loopStart = span.offset
      source.loopEnd = span.offset + span.duration
      source.buffer = span.buffer; source.loop = true; g.gain.value = 0; source.connect(g); g.connect(out); source.start(ctx.currentTime, span.offset)
      l = loops[name] = { source, g, quiet: 0, now: 0 }
    }
    const t = ctx.currentTime
    if (Math.abs(gain - l.now) > .01 || (!gain && l.now)) { l.g.gain.setTargetAtTime(gain * motionLevels[name], t, gain > l.now ? .04 : .07); l.now = gain }
    if (gain > .01) { l.quiet = t; l.source.playbackRate.setTargetAtTime(rate, t, .05) }
    else if (t - l.quiet > .6) { l.source.stop(); l.source.disconnect(); l.g.disconnect(); delete loops[name] }
  }
  /** Each frame. wind: how fast she winds, out: how fast line leaves the reel, rush: how hard the fish swims. All 0..1. */
  function drive(wind = 0, line = 0, rush = 0) {
    const k = on() && ctx.state === 'running' ? 1 : 0
    loop('whirr', k * wind, .7 + .7 * wind)
    loop('drag', k * line, .7 + .75 * line)
    loop('rush', k * rush, .8 + .45 * rush)
  }
  function stop() {
    for (const one of [...live]) { one.source.stop(); one.end() }
    for (const n in loops) { loops[n].source.stop(); loops[n].source.disconnect(); loops[n].g.disconnect(); delete loops[n] }
  }
  return { hit, drive, stop, get voices() { return live.size + Object.keys(loops).length },
    dispose:stop }
}
