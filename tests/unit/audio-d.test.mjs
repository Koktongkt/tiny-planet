// node --test tests/unit — audio-d: SFX render finite + peak-safe, and the hooks fire the right sounds. Music: music-*.test.mjs.
import test from 'node:test'; import assert from 'node:assert/strict'
import { materials } from '../../src/audio/objects.js'
import { DEF, ACT_SFX, render } from '../../src/audio/sfx.js'
import { hookGame } from '../../src/audio/hooks.js'

test('sfx: every recipe renders finite audio, peak-normalised, short', () => {
  for (const name of Object.keys(DEF)) { const x = render(name); let pk = 0; for (const v of x) { assert.ok(Number.isFinite(v)); pk = Math.max(pk, Math.abs(v)) }
    assert.ok(pk > 0.5 && pk <= 0.851, `${name} peak ${pk}`); assert.ok(DEF[name][0] <= 3, name + ' ≤ 3 s') }
  for (const n of Object.values(ACT_SFX)) assert.ok(DEF[n] || materials[n], 'act.js kind maps to ' + n)
})

test('hooks: dialogue, panels, bag, coins, train and footsteps fire the right sounds', () => {
  const heard = [], w = { __player: { phase: 0, move: 1, h: 0 }, __talk: { open: null, page: 0 }, __game: { G: { ui: { panel: null, fish: null }, s: { inv: { coin: 2 }, tutorial: { done: {} } } } } }
  const boots = [], speakers = []
  const H = hookGame({
    play: n => { heard.push(n); return true },
    steps: { play: surface => boots.push(surface) },
    dialogue: { tick: talk => speakers.push(talk.open?.key) }
  }, w), L = { mode: 'follow' }, Z = { village: 0, rain: 0 }
  let t = 0; const tick = () => { t += 0.1; w.__player.phase += 0.74; H.tick(L, Z, t) }
  tick(); tick(); tick()
  assert.ok(boots.includes('grass'))
  w.__talk.open = { key: 'scholar' }; tick(); assert.equal(speakers.at(-1), 'scholar')
  w.__talk.open = { key: 'baker' }; tick(); assert.equal(speakers.at(-1), 'baker')
  assert.deepEqual(heard, [], 'the dialogue and footstep banks own these contacts')
  w.__game.G.ui.panel = 'journal'; tick(); assert.ok(heard.includes('page'))
  w.__game.G.s.inv.minnow = 1; w.__game.G.s.inv.coin = 3; tick(); assert.ok(heard.includes('bag') && heard.includes('coin'))
  w.__scRide = { riding: true }; tick(); assert.ok(heard.includes('bell'))
  assert.equal(H.act('door'), false)
  assert.equal(H.act('museum_close'), false, 'the museum cut has no sound')
  for (const name of ['door_open','door_close','museum_open','gate_open','gate_close','gate_fixed_open','gate_fixed_close']) {
    assert.equal(H.act(name), true)
    assert.equal(heard.at(-1), name)
  }
})

test('a missed pet, voice or step never falls back to a synthesized call', t => {
  t.mock.timers.enable({apis:['setTimeout']})
  const w = { __player:{phase:0,move:1,h:0}, __talk:{open:{key:'scholar'}} }
  const heard = [], replies = []
  const hooks = hookGame({ play:n=>heard.push(n), steps:{ play:()=>false, wet:()=>false } },w)
  hooks.tick({}, {}, .1)
  w.__talk.open = null
  for(let i=2;i<8;i++) { w.__player.phase+=.74; hooks.tick({}, {rain:1}, i*.1) }
  const pet = kind => {
    hooks.act('pet')
    w.__lastAct = {kind,t:performance.now()}
    t.mock.timers.tick(0)
  }
  pet('dog')
  w.__tpAudio = {pip:(...args)=>replies.push(args)}
  pet('cat')
  pet('dog')
  assert.deepEqual(replies,[['woof',{delay:.25}]])
  assert.deepEqual(heard,[])
})
