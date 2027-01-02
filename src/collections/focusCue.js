import { Vector3 } from 'three'

// Match the active field's loading radius. The map leads to a region beyond it.
// This selector only borrows real positions from this frame's live offers.
export const FOCUS_RANGE = 4.6

export function createFocusCue(element, item, area) {
  const point = new Vector3(), player = new Vector3()
  let origin, target, previous, height, best, priority
  let lastX, lastY, lastAngle

  function begin(pos) {
    origin = pos
    target = null
    best = Infinity
    priority = -1
  }

  // A fallen persimmon should come before shaking another tree. Keep the current
  // source when two matching targets are almost exactly the same distance away.
  function offer(pos, lift = .17, rank = 0) {
    if (rank < priority) return
    const d = origin.distanceTo(pos)
    if (d > FOCUS_RANGE) return
    const cost = d - (pos === previous ? .12 : 0)
    if (rank === priority && cost >= best) return
    best = cost
    target = pos
    height = lift
    priority = rank
  }

  function hide() {
    previous = null
    if (!element.hidden) element.hidden = true
  }

  function draw(camera, world, prompt, width, viewHeight) {
    // The existing interaction chip takes over on arrival. A different find,
    // pet or villager passing nearby must not steal the tracked marker.
    if (!target || (prompt && (
      (prompt.spot?.item === item && item !== 'fish') || prompt.find?.item === item ||
      prompt.icon === item || prompt.extra?.icon === item || prompt.alt?.icon === item ||
      (item === 'dig' && prompt.icon === 'shard') || (item === 'remedy' && prompt.id?.startsWith('wood-')) ||
      (item === 'seedpack' && prompt.kind === 'bench') || (item === 'skyseed' && prompt.id === 'errands-board')
    ))) {
      hide()
      return
    }
    previous = target
    point.copy(target).setLength(target.length() + height).applyMatrix4(world).project(camera)
    if (point.z > 1 || point.z < -1) return hide()

    // Keep the pointer clear of the top-left quest and bottom touch controls.
    // Off screen it points outwards. On screen its tip sits over the source.
    const cx = width / 2, cy = viewHeight / 2
    const dx = point.x * cx, dy = -point.y * cy
    const top = Math.min(viewHeight * .34, width > 740 && viewHeight > 520 ? 236 : 202)
    const limit = Math.max(1, Math.abs(dx) / (cx - 28),
      dy < 0 ? -dy / (cy - top - 20) : dy / (cy * .53))
    let x = cx + dx / limit, y = cy + dy / limit
    let angle = 0
    if (limit > 1) {
      angle = Math.atan2(-dx, dy)
    } else {
      y -= 23
      player.copy(origin).setLength(origin.length() + .29).applyMatrix4(world).project(camera)
      const px = x - (player.x + 1) * cx, py = y - (1 - player.y) * cy
      if (item === 'fish' && prompt?.spot?.water) {
        // The cast bubble sits directly above the ring. Point from the side.
        const side = x < cx ? 1 : -1
        x += side * 36
        y += 23
        angle = side * Math.PI / 2
      } else if (Math.abs(px) < 42 && Math.abs(py) < 54) {
        const side = px < 0 ? -1 : 1
        x += side * 48
        y += 23
        angle = side * Math.PI / 2
      }
    }
    x = Math.round(x)
    y = Math.round(y)
    const degrees = Math.round(angle * 180 / Math.PI)
    if (x !== lastX || y !== lastY || degrees !== lastAngle) {
      lastX = x
      lastY = y
      lastAngle = degrees
      element.style.transform = `translate3d(${x}px,${y}px,0) rotate(${degrees}deg)`
      element.toggleAttribute('data-direction', limit > 1)
    }
    if (element.hidden) element.hidden = false
  }
  return { item, area, begin, offer, draw, hide }
}
