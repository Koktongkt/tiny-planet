// Where the talk box goes: beside the two people on a computer, along the bottom on a phone.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dockDialogue, placeDialogue } from '../../src/talk/placement.js'

const desktop = { w: 1280, h: 800 }, card = { bw: 378, bh: 290 }
const at = (x, y, behind = false) => ({ x, y, behind })
const inside = (p, size, box) => {
  assert.ok(p.left >= 12 && p.left + box.bw <= size.w - 12, `left ${p.left}`)
  assert.ok(p.top >= 12 && p.top + box.bh <= size.h - 12, `top ${p.top}`)
}
const clears = (p, box, x, by) => assert.ok(p.left >= x + by || p.left + box.bw <= x - by, `${p.left} to ${p.left + box.bw} over ${x}`)

test('the box stands beside both people and covers neither', () => {
  for (const [them, her] of [[600, 640], [640, 600], [500, 700], [760, 560], [400, 380], [900, 930]]) {
    const p = placeDialogue(at(them, 330), desktop, card, { her: at(her, 360), clear: 48 })
    clears(p, card, them, 48); clears(p, card, her, 48); inside(p, desktop, card)
    assert.ok(['left', 'right'].includes(p.side))
  }
})
test('with room on both sides it stands on the neighbour’s side, so its tail points at them', () => {
  const right = placeDialogue(at(680, 330), desktop, card, { her: at(600, 360) })
  assert.equal(right.side, 'left'); assert.ok(right.left > 680)
  const left = placeDialogue(at(600, 330), desktop, card, { her: at(680, 360) })
  assert.equal(left.side, 'right'); assert.ok(left.left + card.bw < 600)
  assert.equal(right.top + right.tail, 330)
})
test('it keeps to one side while that side has room, and gives way when it does not', () => {
  const them = at(600, 330), her = at(680, 360)
  assert.equal(placeDialogue(them, desktop, card, { her, side: 'left' }).side, 'left')
  assert.equal(placeDialogue(at(1000, 330), desktop, card, { her: at(1040, 360), side: 'left' }).side, 'right')
})
test('its top stays where it is while the words and answers come in', () => {
  const tops = [150, 220, 290, 330].map(bh => placeDialogue(at(600, 330), desktop, { bw: 378, bh }, { her: at(680, 360) }).top)
  assert.equal(new Set(tops).size, 1, tops.join())
})
test('with no room beside them it goes above both heads, and then to the bottom', () => {
  const narrow = { w: 700, h: 900 }, low = { bw: 378, bh: 250 }
  const over = placeDialogue(at(350, 420), narrow, low, { her: at(400, 380) })
  assert.equal(over.side, 'down'); assert.ok(over.top + low.bh < 380); inside(over, narrow, low)
  const under = placeDialogue(at(350, 200), narrow, low, { her: at(400, 260) })
  assert.equal(under.side, 'none'); assert.ok(under.top > 260); inside(under, narrow, low)
})
test('off the screen or behind the camera there is no misleading tail', () => {
  for (const pt of [at(-20, 70), at(1300, 300), at(700, 400, true)]) {
    const p = placeDialogue(pt, desktop, card, { her: at(640, 420) })
    assert.equal(p.side, 'none'); inside(p, desktop, card)
  }
  const alone = placeDialogue(at(600, 330), desktop, card, { her: at(-400, 300) })
  clears(alone, card, 600, 48); assert.notEqual(alone.side, 'none', 'she is out of sight, so only they count')
})
test('it stays on the screen from edge to edge, and in a small window', () => {
  for (const size of [desktop, { w: 900, h: 420 }]) for (const x of [0, size.w / 2, size.w]) for (const y of [0, 200, size.h]) {
    const box = { bw: 378, bh: 330 }
    inside(placeDialogue(at(x, y), size, box, { her: at(x + 40, y) }), size, box)
  }
})
test('on a phone it lies at the bottom, and on its side it leaves the neighbour in view', () => {
  assert.equal(dockDialogue(at(195, 280), { w: 390, h: 664 }), 'low')
  assert.equal(dockDialogue(at(420, 280), { w: 820, h: 1180 }), 'low')
  assert.equal(dockDialogue(at(300, 150), { w: 844, h: 390 }), 'right')
  assert.equal(dockDialogue(at(560, 150), { w: 844, h: 390 }), 'left')
  assert.equal(dockDialogue(at(0, 0, true), { w: 844, h: 390 }), 'right')
})
