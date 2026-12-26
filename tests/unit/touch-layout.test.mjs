// Phone pad layout (glass.css): Gather + Jump are small discs with invisible >= 64 px hit areas that never overlap each other
// and stay on the right half, clear of the left-half stick start zone. Reads the CSS the phones actually get.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const css = readFileSync(new URL('../../src/ui/glass/glass.css', import.meta.url), 'utf8')
const px = (block, name, base = '') => { const m = new RegExp('--' + name + ':\\s*(\\d+)px').exec(block) || new RegExp('--' + name + ':\\s*(\\d+)px').exec(base); assert.ok(m, '--' + name + ' missing'); return +m[1] }
const portrait = /html\.tp-touch \.tp-pad\{([^}]*)\}/.exec(css)?.[1]
const landscape = /@media \(max-height:500px\)\{\s*html\.tp-touch \.tp-pad\{([^}]*)\}/.exec(css)?.[1]
const layout = (b) => { const A = px(b, 'act'), J = px(b, 'jump'), C = px(b, 'acts'), H = px(b, 'hit', portrait), X = px(b, 'act-x', portrait) // landscape only overrides the sizes
  const g = { x: X + A / 2, y: A / 2 }, j = { x: C - J / 2, y: C - J / 2 } // disc centres in the cluster box (Gather top-left, Jump bottom-right)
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
    const ia = px(block(), 'act-ic', portrait), ij = px(block(), 'jump-ic', portrait)
    assert.ok(ia / L.A >= 0.5 && ia / L.A <= 0.65 && ij / L.J >= 0.5 && ij / L.J <= 0.65, `glyphs ${ia}/${ij} px sit with comfortable padding in the ${L.A}/${L.J} px discs`)
    const gap = Math.hypot(L.g.x - L.j.x, L.g.y - L.j.y) - L.H // distance between the two round hit areas (negative = overlap)
    assert.ok(gap >= 0, `hit-area gap ${gap.toFixed(1)} px must be >= 0`)
    assert.ok(L.jh[1] - L.gh[3] >= 0, 'and the boxes are separated vertically too')
    assert.ok(L.g.x > L.A / 2 && L.g.x < L.j.x && L.g.y < L.j.y, 'Gather is nudged right toward Jump but stays above-left of it (diagonal)')
    assert.ok(L.gh[2] <= L.C + (L.H - L.J) / 2, 'Gather hit area stays inside the cluster span (right edge no further than Jump hit area)')
  })
}
test('pad buttons sit in the right half; the stick zone is the left half (no shared pixels)', () => {
  assert.match(css, /html\.tp-touch \.tp-pad \.tp-acts\{[^}]*right:calc\(var\(--sr\) \+ 14px\)/, 'the cluster is anchored to the right edge')
  assert.doesNotMatch(css, /html\.tp-touch \.tp-pad \.tp-acts\{[^}]*\bleft:/, 'and never to the left')
  for (const b of [portrait, landscape]) { const L = layout(b); assert.ok(L.C + 14 + L.H / 2 < 390 * 0.5, 'even the narrowest phone (390 px) leaves the left half to the stick') }
})
test('Gather glows only via the .can / .down classes (no per-frame React)', () => {
  assert.match(css, /\.tp-act\.can/); assert.match(css, /\.tp-act\.down/)
  const jsx = readFileSync(new URL('../../src/touchPad.jsx', import.meta.url), 'utf8')
  assert.match(jsx, /classList\.toggle\('can'/); assert.doesNotMatch(jsx, /setCan|useState\([^)]*can/i)
})

test('stick ring: 112 px portrait / 96 px landscape, the dot at the rim still sits inside the ring', () => {
  const dot = (b) => px(b, 'stick', portrait)
  assert.equal(dot(portrait), 112); assert.equal(dot(landscape), 96)
  for (const [b, i] of [[portrait, 22], [landscape, 20]]) { const w = dot(b); assert.ok(w * 0.38 + i / 2 <= w / 2, `rim travel ${w * 0.38} + dot radius ${i / 2} fits ${w / 2}`) }
  assert.match(css, /\.tps-knob i\{[^}]*width:22px;height:22px/); assert.match(css, /max-height:500px\)\{\.tps-knob i\{width:20px;height:20px/)
  for (const b of [portrait, landscape]) assert.ok(dot(b) + 18 < 390 * 0.5, 'the resting ring (18 px in from the edge) stays in the left half, the stick zone, even on a 390 px phone')
})
