// Phone pad layout (glass.css): Gather + Jump are small discs with invisible >= 64 px hit areas that never overlap each other
// and stay on the right half, clear of the left-half stick start zone. Reads the CSS the phones actually get.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const css = readFileSync(new URL('../../src/ui/glass/glass.css', import.meta.url), 'utf8')
const px = (block, name, base = '') => { const m = new RegExp('--' + name + ':\\s*(\\d+)px').exec(block) || new RegExp('--' + name + ':\\s*(\\d+)px').exec(base); assert.ok(m, '--' + name + ' missing'); return +m[1] }
const portrait = /html\.tp-touch \.tp-pad\{([^}]*)\}/.exec(css)?.[1]
const landscape = /@media \(max-height:500px\)\{\s*html\.tp-touch \.tp-pad\{([^}]*)\}/.exec(css)?.[1]
const layout = (b) => { const A = px(b, 'act'), J = px(b, 'jump'), C = px(b, 'acts'), H = px(b, 'hit', portrait) // landscape only overrides the sizes
  const g = { x: A / 2, y: A / 2 }, j = { x: C - J / 2, y: C - J / 2 } // disc centres in the cluster box (Gather top-left, Jump bottom-right)
  return { A, J, C, H, g, j, gh: [g.x - H / 2, g.y - H / 2, g.x + H / 2, g.y + H / 2], jh: [j.x - H / 2, j.y - H / 2, j.x + H / 2, j.y + H / 2] } }
const boxesOverlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

for (const [name, block, act, jump] of [['portrait', () => portrait, 56, 48], ['landscape', () => landscape, 50, 44]]) {
  test(`pad buttons ${name}: visual sizes, >= 64 px hit areas, no overlap`, () => {
    const L = layout(block())
    assert.equal(L.A, act); assert.equal(L.J, jump)
    assert.ok(L.H >= 64, 'hit area >= 64 px')
    assert.ok(L.H >= L.A && L.H >= L.J, 'the hit area never shrinks a disc')
    assert.equal(boxesOverlap(L.gh, L.jh), false, 'Gather and Jump hit boxes must not touch')
    assert.ok(Math.hypot(L.g.x - L.j.x, L.g.y - L.j.y) >= L.H, 'and the round hit areas do not overlap either')
    assert.ok(L.C >= L.A && L.C >= L.J)
  })
}
test('pad buttons sit in the right half; the stick zone is the left half (no shared pixels)', () => {
  assert.match(css, /html\.tp-touch \.tp-pad \.tp-acts\{[^}]*right:calc\(var\(--sr\) \+ 14px\)/, 'the cluster is anchored to the right edge')
  assert.doesNotMatch(css, /html\.tp-touch \.tp-pad \.tp-acts\{[^}]*\bleft:/, 'and never to the left')
  for (const b of [portrait, landscape]) { const L = layout(b); assert.ok(L.C + 14 + L.H / 2 < 390 * 0.5, 'even the narrowest phone (390 px) leaves the left half to the stick') }
})
test('Gather glows only via the .can / .down classes (no per-frame React)', () => {
  assert.match(css, /\.tp-act\.can/); assert.match(css, /\.tp-act\.down/)
  const jsx = readFileSync(new URL('../../src/touch.jsx', import.meta.url), 'utf8')
  assert.match(jsx, /classList\.toggle\('can'/); assert.doesNotMatch(jsx, /setCan|useState\([^)]*can/i)
})
