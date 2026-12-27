// A recording only becomes eligible for a crossfade after play succeeds.
// Connect a silent gate first: a pending element must never leak to speakers.
export function openStream(ctx, url, onFailure, make = () => new Audio(), loop = true) {
  const media = make()
  const source = ctx.createMediaElementSource(media)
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
  }
  function fail() {
    if (dead || !desired) return
    close()
    onFailure()
  }
  function watchdog() {
    clear()
    if (desired && !dead) timer = setTimeout(fail, 12000)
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
  media.onwaiting = watchdog
  media.onplaying = clear
  media.src = url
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
