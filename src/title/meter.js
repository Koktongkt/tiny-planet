// A single presentation value drives the fill, visible number and accessible
// value. Approach completed work only. A slow frame mustn't skip the animation.
export function loadingMeter(root, immediate) {
  const fill = root.querySelector('#fill')
  const track = root.querySelector('.track')
  const label = root.querySelector('#percent')
  let shown = 0, target = 0, last = 0, frame = null, previous = 0

  function paint(value) {
    shown = value
    fill.style.width = value + '%'
    const percent = Math.round(value)
    if (percent === previous) return
    previous = percent
    label.textContent = percent + '%'
    track.setAttribute('aria-valuenow', percent)
  }

  function step(now) {
    const elapsed = Math.min(50, Math.max(0, now - last))
    last = now
    const speed = Math.min(24, 1.8 + (target - shown) * 1.6)
    paint(Math.min(target, shown + elapsed * speed / 1000))
    frame = shown < target ? requestAnimationFrame(step) : null
  }

  return value => {
    target = Math.max(target, value)
    if (immediate || target === 100) {
      if (frame !== null) cancelAnimationFrame(frame)
      frame = null
      paint(target)
    } else if (frame === null && shown < target) {
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
  }
}
