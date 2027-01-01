import { railwayCues } from '../world/railLife.js'
import { directional } from './spatial.js'

// Shared carriage position and distance filter for the rolling wheels and the
// short contacts. The railway clock owns every cue, even on a cold audio bank.
export function railAudio(ctx, amb, take, rolling) {
  const pan = directional(ctx, amb)
  const tone = ctx.createBiquadFilter(), train = ctx.createGain()
  tone.type = 'lowpass'
  tone.Q.value = .5
  tone.frequency.value = 750
  train.gain.value = 0
  train.connect(tone)
  tone.connect(pan.input)
  const wheels = rolling(train)
  const voices = new Set()
  let previous, lastSpeed, disposed = false

  function play(name, level, delay = 0) {
    const clip = take?.(name)
    if (!clip) return
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    source.buffer = clip.buffer
    gain.gain.value = level
    source.connect(gain)
    gain.connect(train)
    source.onended = () => {
      voices.delete(source)
      source.disconnect()
      gain.disconnect()
      source.onended = null
    }
    voices.add(source)
    source.start(ctx.currentTime + delay, clip.offset, clip.duration)
  }

  function tick(mix) {
    if (disposed) return
    const t = ctx.currentTime, rail = mix.rail, speed = mix.trainSpeed || 0
    const nearby = Math.min(1, (mix.train || 0) * (mix.attention ?? 1) * (mix.riding ? 1.6 : 1))
    const night = rail?.night || 0
    pan.move(mix.riding ? 0 : mix.trainPan || 0)
    // The passenger hears the line through the cabin walls. Over the
    // trestle, the weight of the carriages brings up the lower wheel noise.
    const bridge = rail?.bridge || 0
    const high = mix.riding ? 5100 : 11250
    tone.frequency.setTargetAtTime(750 + high * Math.sqrt(nearby) * (1 - .38 * bridge), t, .24)
    train.gain.setTargetAtTime(.9 * nearby * (1 - .2 * night), t, .7)
    // The recording contains the rail joints. Stop turning it at a platform.
    wheels.update(nearby > .002 && speed > .04 ? speed * (1 + .16 * bridge) : 0, 0, .52 + .48 * speed)

    if (nearby > .02 && rail) {
      const quiet = 1 - .38 * night
      if (lastSpeed > .31 && speed <= .31 && previous && rail.time > previous.time && rail.time - previous.time < .6)
        play('brake', .16 * quiet, .02)
      for (const cue of railwayCues(previous, rail)) {
        if (cue === 'depart') play('whistle', .12 * quiet, .02)
        if (cue === 'chuff' && speed > .04) play('chuff', .1 * quiet * (rail.beat % 4 === 0 ? 1 : .78))
        if (cue === 'open') {
          play('rail_open', .2 * quiet)
          play('bell', .1 * quiet, .08)
        }
        if (cue === 'close') play('rail_close', .2 * quiet)
      }
    } else if (nearby > .02 && !rail && !previous && lastSpeed !== undefined) {
      // The old comparison map only exposes speed. Never treat joining a
      // moving train as a departure or use a second whistle on approach.
      if (lastSpeed <= .02 && speed > .02) play('whistle', .12, .05)
      if (lastSpeed >= .6 && speed < .6) play('bell', .1, .05)
      if (lastSpeed >= .3 && speed < .3) play('brake', .16, .05)
    }
    previous = rail
    lastSpeed = speed
  }

  function stop() {
    if (disposed) return
    previous = lastSpeed = undefined
    wheels.stop()
    for (const source of voices) {
      source.stop()
      source.onended?.()
    }
  }

  function dispose() {
    if (disposed) return
    stop()
    disposed = true
    wheels.dispose()
    train.disconnect()
    tone.disconnect()
    if (pan.input !== amb) pan.input.disconnect()
  }
  return { tick, stop, dispose, get bytes() { return wheels.bytes || 0 } }
}
