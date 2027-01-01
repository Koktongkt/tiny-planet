// Load one recording at a time, only while the listener is near the market.
const tracks = Object.values(import.meta.glob('./market/*.mp3', { eager: true, import: 'default' }))

export function marketAmbience(ctx, destination) {
  const gain = ctx.createGain()
  gain.gain.value = 0
  gain.connect(destination)
  let index = 0, source = null, controller = null, retryAt = 0, disposed = false

  async function play() {
    const request = new AbortController()
    controller = request
    try {
      const response = await fetch(tracks[index], { signal: request.signal })
      if (!response.ok) throw new Error('Market recording unavailable')
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
      if (disposed || request.signal.aborted) return
      const voice = ctx.createBufferSource()
      voice.buffer = buffer
      voice.connect(gain)
      voice.onended = () => { voice.disconnect(); source = null }
      voice.start()
      source = voice
      index = (index + 1) % tracks.length
    } catch {
      if (!request.signal.aborted) {
        retryAt = ctx.currentTime + 3
        index = (index + 1) % tracks.length
      }
    } finally {
      if (controller === request) controller = null
    }
  }

  function stop() {
    controller?.abort()
    if (source) {
      source.onended = null
      source.stop()
      source.disconnect()
      source = null
    }
  }
  return {
    update(weight) {
      gain.gain.setTargetAtTime(weight * 0.13, ctx.currentTime, 0.3)
      if (weight > 0.005 && !source && !controller && ctx.currentTime >= retryAt) play()
      if (!weight) {
        controller?.abort()
        if (gain.gain.value < 0.001) stop()
      }
    },
    dispose() { disposed = true; stop(); gain.disconnect() },
  }
}
