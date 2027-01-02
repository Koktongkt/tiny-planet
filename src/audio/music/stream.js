// A recording only becomes eligible for a crossfade after play succeeds.
// Connect a silent gate first: a pending element must never leak to speakers.
export function openStream(ctx, url, onFailure, make = () => new Audio(), loop = true, slots, startAt = 0) {
  const slot = slots?.take()
  const media = slot?.media ?? make()
  const source = slot?.source ?? ctx.createMediaElementSource(media)
  const gate = ctx.createGain()
  gate.gain.value = 0
  source.connect(gate)
  gate.connect(ctx.destination)
  let dead = false, started = false, desired = true, timer
  const clear = () => clearTimeout(timer)
  function close() {
    if (dead) return
    dead = true
    clear()
    media.onerror = media.onwaiting = media.onplaying = null
    media.pause()
    source.disconnect()
    gate.disconnect()
    media.removeAttribute('src')
    media.load()
    if (slot) slot.used = false
  }
  function fail() {
    if (dead || !desired) return
    close()
    if (slot) slot.armed = false // the next tap asks the browser for this player again
    onFailure()
  }
  // Twelve seconds to start or recover, counted one at a time. A page that freezes (a slow phone going
  // through a door) runs a late timer once, so the freeze costs the song one second and not all twelve.
  function watchdog(left = 12) {
    clear()
    if (!desired || dead) return
    timer = setTimeout(() => left > 1 ? watchdog(left - 1) : fail(), 1000)
  }
  function start() {
    watchdog()
    try {
      Promise.resolve(media.play()).then(() => {
        if (dead || !desired) return
        clear()
        started = true
      }, fail)
    } catch { fail() }
  }
  media.loop = loop
  media.preload = 'auto'
  media.onerror = fail
  media.onwaiting = () => watchdog()
  media.onplaying = clear
  media.src = url
  if (startAt) media.currentTime = startAt
  start()
  return {
    get ended() { return media.ended },
    get ready() { return started && !dead },
    get remaining() { return (media.duration || Infinity) - media.currentTime },
    connect(output) { gate.disconnect(); gate.connect(output); gate.gain.value = 1 },
    pause(value) {
      if (dead || desired === !value) return
      desired = !value
      if (value) { clear(); media.pause() }
      else if (!media.ended) start()
    },
    close,
  }
}
