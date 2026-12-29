// node --test tests/unit — audio-d: SFX render finite + peak-safe, and the hooks fire the right sounds. Music: music-*.test.mjs.
import test from 'node:test'; import assert from 'node:assert/strict'
import { DEF, ACT_SFX, render } from '../../src/audio/sfx.js'
import { hookGame } from '../../src/audio/hooks.js'

test('sfx: every recipe renders finite audio, peak-normalised, short', () => {
  for (const name of Object.keys(DEF)) { const x = render(name); let pk = 0; for (const v of x) { assert.ok(Number.isFinite(v)); pk = Math.max(pk, Math.abs(v)) }
    assert.ok(pk > 0.5 && pk <= 0.851, `${name} peak ${pk}`); assert.ok(DEF[name][0] <= 3, name + ' ≤ 3 s') }
  for (const n of Object.values(ACT_SFX)) assert.ok(DEF[n], 'act.js kind maps to ' + n)
})

test('hooks: dialogue, panels, bag, coins, train and footsteps fire the right sounds', () => {
  const heard = [], w = { __player: { phase: 0, move: 1, h: 0 }, __talk: { open: null, page: 0 }, __game: { G: { ui: { panel: null, fish: null }, s: { inv: { coin: 2 }, tutorial: { done: {} } } } } }
  const H = hookGame({ play: (n) => { heard.push(n); return true } }, w), L = { mode: 'follow' }, Z = { village: 0, rain: 0 }
  let t = 0; const tick = () => { t += 0.1; w.__player.phase += 0.74; H.tick(L, Z, t) }
  tick(); tick(); tick()
  assert.ok(heard.filter(n => n === 'step_grass').length >= 1, 'footsteps on grass')
  w.__talk.open = { key: 'scholar' }; tick(); assert.ok(heard.some(n => n.startsWith('hmm')), 'Hoshino hums')
  w.__talk.open = { key: 'baker' }; tick(); assert.ok(heard.includes('talk'))
  w.__game.G.ui.panel = 'journal'; tick(); assert.ok(heard.includes('page'))
  w.__game.G.s.inv.minnow = 1; w.__game.G.s.inv.coin = 3; tick(); assert.ok(heard.includes('bag') && heard.includes('coin'))
  w.__scRide = { riding: true }; tick(); assert.ok(heard.includes('bell'))
  assert.equal(H.act('door'), true); assert.ok(heard.includes('door'))
})
