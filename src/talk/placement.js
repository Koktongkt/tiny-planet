// Where the talk box goes (docs/characters/village-talk.md, "The box"). Pure: screen pixels in, screen pixels out.
import { placeBubble } from '../game/prompt/logic.js'

const MARGIN = 12, GAP = 12
const FACE = 24 // the face stands this far above the box
const HOTBAR = 100 // and the item bar takes this much at the bottom
const HEAD = 96 // from the box's top to the height of their head
const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b))

/** On a computer: beside the two people and over neither. `pt` is the neighbour's head and `her` the player's (x, y in
 *  pixels, `behind` the camera), `clear` how much room to leave beside a head, `side` where the box stood a moment ago.
 *  -> { left, top, tail, side }: the side its tail is on ('none' when it would point at nobody). */
export function placeDialogue(pt, size, box, { her, clear = 48, side } = {}) {
  const { w, h } = size, { bw, bh } = box
  const top = MARGIN + FACE, floor = h - HOTBAR - bh < top ? h - MARGIN - bh : h - HOTBAR - bh
  const seen = p => p && !p.behind && p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h
  if (seen(pt)) {
    const both = seen(her) ? [pt, her] : [pt], xs = both.map(p => p.x)
    const right = Math.max(...xs) + clear, left = Math.min(...xs) - clear - bw
    const room = { left: right + bw <= w - MARGIN, right: left >= MARGIN } // by the side the tail would be on
    const near = seen(her) && her.x > pt.x ? 'right' : 'left', other = near === 'left' ? 'right' : 'left'
    const on = [side, near, other].find(s => room[s])
    if (on) {
      const y = clamp(pt.y - HEAD, top, floor)
      return { left: on === 'left' ? right : left, top: y, tail: clamp(pt.y - y, 16, bh - 16), side: on }
    }
    const head = Math.min(...both.map(p => p.y))
    if (head - GAP - bh >= top) return { ...placeBubble({ ...pt, y: head - GAP }, size, box, MARGIN), side: 'down' }
  }
  return { left: clamp(w / 2 - bw / 2, MARGIN, w - MARGIN - bw), top: Math.max(top, floor), tail: bw / 2, side: 'none' }
}

/** On touch the box lies along the bottom (talk.css): across an upright screen, or in the corner away from the neighbour. */
export const dockDialogue = (pt, { w, h }) => h >= 500 || h > w ? 'low' : !pt.behind && pt.x > w / 2 ? 'left' : 'right'
