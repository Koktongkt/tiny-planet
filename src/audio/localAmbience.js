import { directional } from './spatial.js'

// Only the dominant close source needs recorded detail.
const files = {
  fire: new URL('./hearth.mp3', import.meta.url),
  lake: new URL('./lapping.mp3', import.meta.url),
  surf: new URL('./shorebreak.mp3', import.meta.url),
}

export function fireLevel(home) {
  if (!home?.inside || !home.hp || !home.stoveFire || home.alt || !home.fire || !(home.heat > .025)) return 0
  const [x,z] = home.stoveFire
  const distance = Math.hypot(x - home.hp.x, z - home.hp.z)
  return home.heat / (1 + (distance / 1.3) ** 2)
}

export function localAmbience(ctx, graph, load = async (name, signal) => {
  const res = await fetch(files[name], {signal})
  if (!res.ok) throw Error('Local ambience unavailable')
  return ctx.decodeAudioData(await res.arrayBuffer())
}) {
  let selected, request, active, latest, disposed = false, retry = 0

  function stop() {
    request?.abort()
    request = selected = null
    retry = 0
    retire(.026)
  }

  function retire(fade) {
    if (!active) return
    const {source, gain} = active
    active = null
    gain.gain.setTargetAtTime(0, ctx.currentTime, fade)
    source.stop(ctx.currentTime + 6 * fade)
  }

  async function start(name) {
    const r = request = new AbortController()
    try {
      const buffer = await load(name, r.signal)
      if (r.signal.aborted) return
      const source = ctx.createBufferSource(), gain = ctx.createGain()
      const bus = name === 'fire' ? graph.buses.ambience : graph.amb
      const pan = directional(ctx, bus)
      gain.gain.value = 0
      source.buffer = buffer
      source.loop = true
      source.connect(gain)
      gain.connect(pan.input)
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
        if (pan.input !== bus) pan.input.disconnect()
      }
      source.start(ctx.currentTime, Math.random() * buffer.duration)
      retire(.18)
      active = {name, source, gain, pan}
      update()
    } catch {
      if (!r.signal.aborted) retry = ctx.currentTime + 10
    } finally {
      if (request === r) request = null
    }
  }

  function update() {
    const { name, pan, gain } = active
    const { home, heat, mix } = latest
    if (name === 'fire') {
      pan.move(.7 * Math.tanh(home.stoveFire[0] - home.hp.x))
      gain.gain.setTargetAtTime(.36 * heat * mix.attention, ctx.currentTime, .1)
    } else {
      pan.move(name === 'lake' ? mix.lakePan : mix.surfPan)
      gain.gain.setTargetAtTime((name === 'lake' ? .48 : .32) * mix[name], ctx.currentTime, .18)
    }
  }

  function tick(listener, home, mix, enabled) {
    if (disposed || !enabled || listener.mode === 'orbit') return stop()
    const heat = listener.loc === 'house' && home?.stoveFire ? fireLevel(home) : 0
    latest = {home, heat, mix}
    let name
    if (heat) name = 'fire'
    else if (!listener.inside && listener.loc !== 'train') {
      const water = mix.lake > mix.surf ? 'lake' : 'surf'
      // Keep the current shore through small level changes at the boundary.
      if (selected && selected !== 'fire' && mix[selected] > .035 &&
          mix[water] < mix[selected] + .085) name = selected
      else if (mix[water] > .09) name = water
    }
    if (!name) return stop()
    if (name !== selected) {
      request?.abort()
      request = null
      retry = 0
      if (name === 'fire' || selected === 'fire') retire(.026)
      selected = name
    }
    // Keep audible water while a different shore decodes. Never keep it
    // through a scene change or after leaving both bodies of water.
    if (active && active.name !== name && !(mix[active.name] > .01)) retire(.05)
    if (active) update()
    if (active?.name !== name && !request && ctx.currentTime >= retry) return start(name)
  }
  return {
    tick, stop,
    get playing() { return active?.name },
    dispose() { disposed = true; stop() },
  }
}
