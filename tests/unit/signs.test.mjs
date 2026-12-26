// The menu, prompt and settings pictures (src/ui/bag/signs.webp): every id the game asks for has one, so no prompt shows "?".
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { slot } from '../../src/ui/bag/artIndex.js'
import signs from '../../src/ui/bag/signs.json' with { type: 'json' }
import finds from '../../src/ui/bag/finds.json' with { type: 'json' }
import goods from '../../src/ui/bag/goods.json' with { type: 'json' }
import { TUTORIAL_STEPS } from '../../src/ui/tutorial/steps.js'
import { insects } from '../../src/collections/insects.js'

const root = new URL('../../src/', import.meta.url), read = f => fs.readFileSync(new URL(f, root), 'utf8')
const sources = fs.readdirSync(root, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => /\.jsx?$/.test(f))

test('the sheet holds each picture once and takes no item\'s id', () => {
  assert.equal(new Set(signs).size, signs.length)
  assert.ok(signs.length <= 36, 'the sheet is 6 by 6')
  for (const id of signs) { assert.equal(slot(id).sheet, 'signs', id); assert.ok(!finds[id] && !goods.includes(id), id) }
})

test('every action near her names a picture', () => {
  let n = 0
  for (const f of sources) for (const line of read(f).split('\n')) {
    if (!/\bverb\b/.test(line)) continue
    for (const [, id] of line.matchAll(/\bicon: ?'(\w+)'/g)) { n++; assert.ok(slot(id), `${f}: ${id}`) }
  }
  assert.ok(n > 40, 'found only ' + n)
})

test('the phone menu, corner buttons, settings, first-day note and insects have pictures', () => {
  const ids = [...read('game/UI.jsx').matchAll(/<(?:Tile)?Pic id="(\w+)"/g)].map(m => m[1])
  assert.ok(ids.length >= 13)
  const art = read('ui/settings/SettingsPanel.jsx').match(/const ART = \{([^}]+)\}/)[1]
  ids.push(...[...art.matchAll(/: '(\w+)'/g)].map(m => m[1]), ...TUTORIAL_STEPS.map(s => s.icon), ...Object.keys(insects))
  for (const id of ids) assert.ok(slot(id), id)
})
