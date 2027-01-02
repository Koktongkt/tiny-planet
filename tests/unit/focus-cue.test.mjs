import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, OrthographicCamera, Vector3 } from 'three'
import { createFocusCue, FOCUS_RANGE } from '../../src/collections/focusCue.js'
import { triesLeft, shakeApple } from '../../src/world/orchardWork.js'

const origin = new Vector3(0, 0, -10)
const pos = (x, y = 0) => new Vector3(x, y, -10)
const world = new Matrix4()
const camera = new OrthographicCamera(-2, 2, 3, -3, .1, 20)

function setup(item, width = 390, height = 664) {
  const el = { hidden: true, style: {}, toggleAttribute(name, on) { this[name] = on } }
  const guide = createFocusCue(el, item, 'meadow')
  function render(prompt = null) {
    guide.draw(camera, world, prompt, width, height)
    if (el.hidden) return null
    const [x, y, angle] = el.style.transform.match(/-?[0-9]+(?=px|deg)/g).map(Number)
    return { x, y, angle, edge: el['data-direction'] }
  }
  guide.begin(origin)
  return { guide, render }
}

test('the golden bookmark selects one live source and lets the actual prompt take over', () => {
  const { guide, render } = setup('apple')
  const trees = [pos(-1), pos(1.3)]
  const taken = {}
  const seek = prompt => {
    guide.begin(origin)
    trees.forEach((p, i) => { if (triesLeft(taken, i, 0)) guide.offer(p, .72) })
    return render(prompt)
  }
  assert.ok(seek({ icon: 'wood' }).x < 195)
  assert.equal(seek({ icon: 'apple' }), null)
  shakeApple(taken, 0, 0)
  assert.ok(seek().x < 195)
  shakeApple(taken, 0, 0)
  assert.ok(seek().x > 195)
  shakeApple(taken, 1, 0)
  shakeApple(taken, 1, 0)
  assert.equal(seek(), null)
})

test('an offscreen find gives a direction, tracking follows it in and stops on pickup', () => {
  for (const [width, height] of [[320, 568], [390, 664], [844, 390], [1280, 800]]) {
    const { guide, render } = setup('wheat', width, height)
    const target = pos(FOCUS_RANGE + .1)
    guide.offer(target)
    assert.equal(render(), null)
    target.x = 3
    guide.offer(target)
    const edge = render()
    assert.ok(edge.edge && edge.x <= width - 24 && edge.angle === -90)
    target.x = 1
    guide.begin(origin)
    guide.offer(target)
    const near = render({ spot: { item: 'wood' } })
    assert.ok(!near.edge && near.x < edge.x && near.angle === 0)
    assert.equal(render({ spot: { item: 'wheat' } }), null)
    guide.begin(origin)
    assert.equal(render(), null)
  }
})

test('a moving target remains steady across ties, then switches to a closer source', () => {
  const { guide, render } = setup('wool')
  const a = pos(1), b = pos(-1.03)
  const seek = prompt => {
    guide.begin(origin)
    guide.offer(a)
    guide.offer(b)
    return render(prompt)
  }
  const first = seek()
  b.x = -.98
  assert.deepEqual(seek(), first)
  b.x = -.7
  assert.ok(seek().x < 195)
  assert.equal(seek({ extra: { icon: 'wool' } }), null)
})

test('fallen fruit comes before shaking a nearer tree and the cue can be hidden immediately', () => {
  const { guide, render } = setup('persimmon')
  guide.offer(pos(1.2), .12, 1)
  guide.offer(pos(-.5), .72)
  assert.ok(render().x > 195)
  guide.hide()
  guide.begin(origin)
  assert.equal(render(), null)
})

test('the fishing bookmark points from beside the cast ring, clear of the bubble', () => {
  const { guide, render } = setup('fish')
  guide.offer(pos(-1), .05)
  const cast = render({ spot: { item: 'fish', water: true } })
  assert.equal(cast.angle, 90)
  assert.ok(cast.x > 98 && cast.x < 195)
})
