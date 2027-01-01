// The small things villagers do by chance (src/npc/moments.js): the mix, the variety, and that nobody's luck touches anybody else.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SLOT, carrying, chance, momentAt, moments, rareOf, rares } from '../../src/npc/moments.js'
import { felt, heard, momentSounds, CARVE, CLICK } from '../../src/animation/moments.js'
import { hobbySounds, renderHobby, recordedHobbies } from '../../src/audio/hobbyClips.js'
import { banks, order } from '../../src/audio/reactionIndex.js'

const keys = Object.keys(moments), DAYS = 210, rowsOf = key => { const m = moments[key]; return [...(m.usual || []), ...(m.slip || []), ...(m.rare ? [m.rare] : [])] }
const stagesOf = key => [...new Set(rowsOf(key).flatMap(r => r[2]))]
const dayOf = (key, day, stage) => { const out = []; for (let m = SLOT / 2; m < 1440; m += SLOT) out.push(momentAt(key, day, m, stage)?.pose || carrying(key, day, m) || '-'); return out }
const poses = readFileSync(new URL('../../src/characters/rig/villagePoses.js', import.meta.url), 'utf8')

test('every moment has a pose, a place and a length', () => {
  let n = 0
  for (const key of keys) for (const [pose, secs, stages] of [...rowsOf(key), ...(moments[key].carry || []).map(c => [c[0], 1, ['walk']])]) {
    n++; assert.match(poses, new RegExp(`\\n    ${pose}: \\{`), pose); assert.ok(secs > 0 && stages.length)
    assert.ok(secs * 60 / 150 < SLOT * 2 || secs === 1e4, `${pose} fits between two chances`)
  }
  assert.equal(n, 95)
})
const file = { baker: 'kiko', cook: 'daikichi', grandma: 'fuku', grandpa: 'ishi', 'yukata lady': 'shizuka', 'basket girl': 'hana', mother: 'aiko', postman: 'tanabe', scholar: 'hoshino', 'old lady': 'ume', 'big sister': 'natsu', toddler: 'momo', fisherman: 'gonta', fishwife: 'oharu', 'sailor girl': 'mina', 'dock boy': 'kenta', angler: 'jiro', nagi: 'nagi', mio: 'mio', farmer: 'tetsuo', 'farm wife': 'sachi', yui: 'yui', genji: 'genji', 'miller girl': 'suzu' }
test('they really stop where their moments are', () => {
  for (const key of keys) if (file[key]) {
    const record = JSON.parse(readFileSync(new URL(`../village/record/${file[key]}.json`, import.meta.url), 'utf8'))
    const stops = [...Object.values(record.routines || {}).flat(), ...record.round?.stops || []].join('\n')
    for (const s of stagesOf(key)) if (key === 'postman' && s === 'bench') assert.match(stops, /sits on the bench/); else if (key === 'big sister' && s === 'stand') assert.match(JSON.stringify(record), /beside:toddler/); else if (s !== 'walk' && s !== 'pause') assert.match(stops, new RegExp(`^${s}\\b`, 'm'), `${key} at ${s}`)
  }
})
test('the bee family and the shopkeeper really have the jobs their moments come between', () => {
  const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
  const farm = read('beefarm/Residents.jsx').match(/spares\s*=\s*\{[^}]*\}/)[0], shop = read('npc/masaruDay.js') + read('npc/masaruCompany.js')
  for (const key of ['mitsuki', 'koharu']) for (const s of stagesOf(key)) assert.match(farm, new RegExp(`['"]${s}['"]`), `${key} ${s}`)
  for (const s of stagesOf('masaru')) assert.match(shop, new RegExp(`'${s}'`), s)
  // the bees are home by dusk and in the rain, so whoever needs one must ask by day and in the dry
  for (const key of ['mitsuki', 'koharu']) for (const [pose, , , rule] of rowsOf(key)) if (/h\.bee/.test(poses.split(`\n    ${pose}: {`)[1].split(/\n {4}\w+: \{/)[0])) assert.ok(rule?.dry && rule.to <= 720, pose)
})
test('the same minute always gives the same answer, and a stage they are not at gives nothing', () => {
  for (const key of keys) for (const s of stagesOf(key)) assert.deepEqual(momentAt(key, 12, 300, s), momentAt(key, 12, 300, s))
  assert.equal(momentAt('baker', 3, 300, 'browse'), null); assert.equal(momentAt('fisherman', 3, 300, 'look'), null)
})
test('no two days of a week are the same for anybody', () => {
  for (const key of keys) for (let from = 0; from < DAYS; from += 7) {
    const week = Array.from({ length: 7 }, (_, d) => stagesOf(key).map(s => dayOf(key, from + d, s).join()).join('|'))
    assert.equal(new Set(week).size, 7, `${key}, week from day ${from}`)
  }
})
test('about a third of their free time is something different, and a surprise stays a surprise', () => {
  for (const [key, stage, odds = stage] of [['baker', 'greet'], ['cook', 'eat', 'tout'], ['grandma', 'front'], ['grandpa', 'bench', 'chat'], ['yukata lady', 'teaIdle'], ['basket girl', 'idle']]) {
    const time = { usual: 0, slip: 0, rare: 0 }; let all = 0
    for (let day = 0; day < DAYS; day++) for (let m = SLOT / 2; m < 12 * 60; m += SLOT) { all += 60; for (const s of new Set([stage, odds])) { const x = momentAt(key, day, m, s); if (x) time[x.kind] += x.secs } }
    const usual = time.usual / all, odd = (time.slip + time.rare) / all
    assert.ok(usual > .2 && usual < .5, `${key} usual ${usual.toFixed(2)}`); assert.ok(odd > .002 && odd < .06, `${key} surprises ${odd.toFixed(3)}`)
  }
})
test('never the same thing three chances running when there is another', () => {
  for (const [key, stage] of [['cook', 'eat'], ['grandma', 'front'], ['grandpa', 'bench'], ['basket girl', 'idle']]) for (let day = 0; day < 60; day++) {
    const row = moments[key].usual.filter(r => r[2].includes(stage)).map(r => r[0]); if (row.length < 2) continue
    const d = dayOf(key, day, stage)
    for (let i = 2; i < 20; i++) assert.ok(!row.includes(d[i]) || !(d[i] === d[i - 1] && d[i] === d[i - 2]), `${key} day ${day}: ${d.slice(0, 20)}`)
  }
})
test('somebody with only one thing to do gives it a rest, most of all in the rain', () => {
  let alone = 0
  for (const key of keys) for (const stage of stagesOf(key)) for (const wet of [false, true]) for (let day = 0; day < 30; day++) {
    let running = 0
    for (let m = SLOT / 2; m < 1440; m += SLOT) {
      const fits = (moments[key].usual || []).filter(([, , at, rule]) => at.includes(stage) && m >= (rule?.from ?? 0) && m < (rule?.to ?? 1440) && !(rule?.dry && wet))
      const only = fits.length === 1 && momentAt(key, day, m, stage, wet)?.pose === fits[0][0]
      running = only ? running + 1 : 0; alone += only
      assert.ok(running <= (wet ? 1 : 2), `${key} ${stage} day ${day}: ${fits[0]?.[0]} ${running} times running`)
    }
  }
  assert.ok(alone > 1000)
})
test('one rare moment a day at most in each part of the village, not every day, and everybody has their turn', () => {
  const having = keys.filter(k => moments[k].rare)
  assert.deepEqual(rares.flat().sort(), having.sort(), 'everybody with a rare moment is in one part, once')
  for (const [part, people] of rares.entries()) {
    const days = Array.from({ length: 840 }, (_, d) => rareOf(d, part)), some = days.filter(Boolean)
    assert.ok(some.length > 200 && some.length < 504, `part ${part}: ${some.length} of 840`)
    for (const r of some) assert.ok(r.from >= 60 && r.to <= 720, 'while people are about')
    for (const key of people) {
      const n = some.filter(r => r.key === key).length; assert.ok(n > 25, `${key} ${n}`)
      for (let d = 0; d < 120; d++) for (const s of moments[key].rare[2]) for (let m = 5; m < 1440; m += SLOT) if (momentAt(key, d, m, s)?.kind === 'rare') { assert.equal(days[d].key, key); assert.ok(m >= days[d].from && m < days[d].to) }
    }
  }
})
test('another part of the village never changes who has the rare day in the first', () => {
  assert.deepEqual(rares[0], ['cook', 'grandpa', 'yukata lady', 'basket girl', 'postman', 'old lady', 'big sister', 'toddler'])
  assert.equal(Array.from({ length: 60 }, (_, d) => rareOf(d)?.key[0] || '-').join(''), 'b----c--b-btb-p--byc--y-g--p--gc---bcy-b-t---pp-g--cot-gbtgc')
})
test('rain keeps them from the things that need a dry day', () => {
  for (const key of keys) for (const [pose, , stages, rule] of rowsOf(key)) if (rule?.dry) for (let d = 0; d < 40; d++) for (let m = 5; m < 1440; m += SLOT) assert.notEqual(momentAt(key, d, m, stages[0], true)?.pose, pose)
  for (let d = 0; d < 40; d++) for (let m = 5; m < 1440; m += 30) assert.notEqual(carrying('mother', d, m, true), 'laundry')
})
test('Aiko carries different things, and sometimes nothing', () => {
  const seen = { null: 0, laundry: 0, groceries: 0 }
  for (let d = 0; d < DAYS; d++) for (let m = 30; m < 780; m += 150) seen[carrying('mother', d, m)]++
  for (const [k, n] of Object.entries(seen)) assert.ok(n > DAYS / 2, `${k} ${n}`)
})
test('chance is even', () => {
  const bins = Array(10).fill(0); for (let i = 0; i < 20000; i++) bins[Math.floor(chance('x', 'grandma', i) * 10)]++
  for (const b of bins) assert.ok(b > 1800 && b < 2200, bins.join())
})
test('recordings and custom cues follow the pose and stop for a talk', () => {
  for (const name of momentSounds) assert.ok(hobbySounds.includes(name) || recordedHobbies[name] || name === 'pour', name)
  for (const name of hobbySounds) for (let v = 0; v < 3; v++) { const x = renderHobby(name, v); assert.ok(x.every(Number.isFinite)); assert.ok(Math.max(...x) <= .81 && Math.abs(x.at(-1)) < 1e-6, name) }
  const count = (pose, secs) => { const marks = new Set(); for (let t = 0; t < secs; t += .02) { const s = heard({ pose, t }); if (s) marks.add(s.join()) } return marks.size }
  assert.equal(count('knit', CLICK * 10 - .01), 10); assert.equal(count('whittle', CARVE * 6 - .01), 6); assert.equal(count('burnt', 13), 1); assert.equal(count('bear', 11), 1)
  assert.equal(heard({ pose: 'knit', t: .1, talking: true }), undefined); assert.equal(felt({ pose: 'fan', t: 1, talking: true }), undefined)
  for (const key of keys) for (const [pose] of [...rowsOf(key), ...(moments[key].carry || [])]) {
    let any = false
    for (let t = 0; t < 12; t += .05) { any ||= !!heard({ pose, t }); const v = felt({ pose, t }); if (v) { any = true; assert.ok(banks[key] && order.includes(v)) } }
    assert.ok(any, `${pose} is heard`)
  }
})
test('Momo’s leaf patters in the rain and rustles in the dry, and his tower falls once', () => {
  const said = wet => { const s = new Set(); for (let t = 0; t < 24; t += .05) { const x = heard({ pose: 'umbrella', t, wet }); if (x) s.add(x[0]) } return [...s] }
  assert.deepEqual(said(true), ['drip']); assert.deepEqual(said(false), ['rustle'])
  const falls = []; for (let t = 0; t < 13; t += .02) { const x = heard({ pose: 'tower', t }); if (x && x.join() !== falls.at(-1)) falls.push(x.join()) }
  assert.deepEqual(falls, ['clack,0', 'clatter,0'])
})
test('Ume’s mortar is one thing: on her bench, or in her hands', () => {
  const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
  assert.match(read('world/ForestKeep.jsx'), /import \{ mortar, pestle \} from '..\/characters\/rig\/villageItems.js'/)
  assert.match(read('world/ForestKeep.jsx'), /pose !== 'grind'/)
  assert.doesNotMatch(read('world/apothecary.js'), /stoneDark/)
})
test('Oharu’s drying fish are the stall’s own four: hanging there, or in her hands', () => {
  const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')
  assert.match(read('world/StallKeep.jsx'), /what: 'dried', who: 'fishwife', pose: 'dry'/)
  const stock = read('props/items/market.js').split('\nfunction fishStock')[1]
  assert.ok(stock && !/driedFish\(k/.test(stock.split('\nfunction ')[0]), 'the stock does not hang a second set')
})
test('what they take up at the hut, the mill, the bee farm and the store is one thing: in its place, or in their hands', () => {
  const src = readFileSync(new URL('../../src/world/FarmKeep.jsx', import.meta.url), 'utf8')
  const kept = [...src.matchAll(/make: (\w+), who: '([^']+)', pose: '(\w+)'/g)].map(m => m.slice(1))
  assert.equal(kept.length, 13)
  for (const [make, who, pose] of kept) {
    assert.ok(rowsOf(who).some(r => r[0] === pose), `${who} has ${pose}`)
    assert.match(poses.split(`\n    ${pose}: {`)[1].split('\n')[0], new RegExp(`'${{ potted: 'honeypot', shelved: 'tins' }[make] || make}'`), `${pose} holds the same ${make}`)
  }
})

test('the windmill is heard only from its axle while Suzu listens', () => {
  for (let t = 0; t < 15; t += .05) assert.equal(heard({ pose:'listen', t }), undefined)
  assert.equal(felt({ pose:'listen', t:5 }), 'curious')
  assert.ok(!hobbySounds.includes('sails'))
})
