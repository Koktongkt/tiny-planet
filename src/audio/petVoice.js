// Per pet, one breathing loop and one mouth. No shared cooldown between animals.
export function petVoice(ctx, out, attack, release) {
  let buffer, loop, disposed = false, free = 0, starts = 0, quietFrom = Infinity
  let lastLevel = 0, lastRate = 1
  const calls = new Set()
  function stop() {
    if (!loop) return
    loop.source.stop()
    loop.source.disconnect()
    loop.gain.disconnect()
    loop = null
    lastLevel = 0
    lastRate = 1
  }
  function update(level, rate, now) {
    if (!buffer || disposed) return
    if (level <= .002) {
      if (!loop) return
      quietFrom = Math.min(quietFrom, now)
      if (now - quietFrom > 6*release) return stop()
      level = 0
    } else quietFrom = Infinity
    if (!loop) {
      const source = ctx.createBufferSource(), gain = ctx.createGain()
      source.buffer = buffer
      source.loop = true
      gain.gain.value = 0
      source.connect(gain)
      gain.connect(out)
      source.start(now)
      loop = {source, gain}
    }
    const speaking = now >= starts && now < free
    if (speaking) level *= .32
    if (Math.abs(level - lastLevel) > .001 || (!level && lastLevel)) {
      loop.gain.gain.setTargetAtTime(level, now, speaking ? .035 : level > lastLevel ? attack : release)
      lastLevel = level
    }
    if (Math.abs(rate - lastRate) > .003) {
      loop.source.playbackRate.setTargetAtTime(rate, now, .3)
      lastRate = rate
    }
  }
  function say(clip, volume, rate, at) {
    if (disposed || at < free) return false
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    source.buffer = clip
    source.playbackRate.value = rate
    const end = at + clip.duration/rate
    starts = at
    free = end + .04
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(volume, Math.min(end, at+.003))
    gain.gain.setValueAtTime(volume, Math.max(at, end-.018))
    gain.gain.linearRampToValueAtTime(0, end)
    source.connect(gain)
    gain.connect(out)
    calls.add(source)
    source.onended = () => { calls.delete(source); source.disconnect(); gain.disconnect() }
    source.start(at)
    return true
  }
  function silence() {
    for (const source of calls) source.stop()
    calls.clear()
    stop()
    free = starts = 0
    quietFrom = Infinity
  }
  function dispose() {
    disposed = true
    silence()
    buffer = null
  }
  return { setLoop(b) { if (!disposed) buffer = b }, say, update, silence, dispose,
    get active() { return !!loop || calls.size > 0 } }
}
