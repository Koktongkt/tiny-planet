import { directional } from './spatial.js'

// Each habitat owns at most one request and one player. The edit repeats a
// short handle around the seam so MP3 padding stays outside the loop.
export const handle = .12
export function fieldLoop(ctx, output, url, level, load = async signal => {
  const res = await fetch(url, { signal })
  if (!res.ok) throw Error('Field recording unavailable')
  return ctx.decodeAudioData(await res.arrayBuffer())
}) {
  let request, active, disposed = false, retry = 0
  let weight = 0, side = 0, speed = 1
  function move() {
    const t = ctx.currentTime
    active.pan.move(side)
    active.gain.gain.setTargetAtTime(weight * level, t, .22)
    active.source.playbackRate.setTargetAtTime(speed, t, .16)
  }
  function stop() {
    request?.abort()
    request = null
    if (!active) return
    const { source, gain } = active
    active = null
    gain.gain.setTargetAtTime(0, ctx.currentTime, .027)
    source.stop(ctx.currentTime + .16)
  }
  async function start() {
    const r = request = new AbortController()
    try {
      const buffer = await load(r.signal)
      if (r.signal.aborted) return
      if (buffer.duration <= 2 * handle) throw Error('Field recording too short')
      const source = ctx.createBufferSource(), gain = ctx.createGain()
      const pan = directional(ctx, output)
      gain.gain.value = 0
      source.buffer = buffer
      source.loopStart = handle
      source.loopEnd = buffer.duration - handle
      source.loop = true
      source.playbackRate.value = speed
      source.connect(gain)
      gain.connect(pan.input)
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
        if (pan.input !== output) pan.input.disconnect()
      }
      source.start(ctx.currentTime, handle + Math.random() * (buffer.duration - 2 * handle))
      active = { source, pan, gain }
      move()
    } catch {
      if (!r.signal.aborted) retry = ctx.currentTime + 10
    } finally {
      if (request === r) request = null
    }
  }
  // Brief rests mute a still-nearby source without repeatedly fetching it.
  // Distance, mute and weather still release the recording immediately.
  function update(value, pan = 0, rate = 1, envelope = 1) {
    if (disposed) return
    if (!(value > (active || request ? .006 : .018))) return stop()
    weight = value * envelope
    side = pan
    speed = rate
    if (active) move()
    else if (!request && ctx.currentTime >= retry) return start()
  }
  return {
    update, stop,
    get bytes() { return active ? active.source.buffer.length * 4 : 0 },
    dispose() { disposed = true; stop() },
  }
}
