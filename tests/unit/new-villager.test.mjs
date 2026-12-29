// Somebody new, or something new for somebody, must leave everyone else's days as they were. Every villager's day is in
// npc/villagers/, and the diary can say what any of them has on. Guide: docs/characters/village-diary.md
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { loadVillage } from '../village/world.mjs'
import { villageRecord, clockTime } from '../village/record.mjs'

const DAYS = 84, game = await loadVillage(), { phaseAt } = game.diary
const before = villageRecord(game, DAYS), book = game.diary.diary(game.walkers)
const minutes = text => { const [h, m] = text.split(':'); return (h * 60 + +m + 1080) % 1440 }

test('the diary knows about everything that takes somebody away from their habits', () => {
  const usual = /^(plan|farm|closing|round|beside|family)$/, seen = new Set()
  let asked = 0
  for (const [file, { villager: key, days, pages }] of before) {
    if (file === '_shared') continue
    const ids = days.dry.days.split(' ')
    for (let day = 0; day < DAYS; day++) {
      const page = pages[ids[day % ids.length]].split(' | ').map(line => [minutes(line.slice(0, 5)), line.slice(6)])
      page.forEach(([from, plan], i) => {
        const sources = plan.split(' then ').map(part => /^if called over/.test(part) ? 'bee garden' : part.split(/[:-]/)[0]).filter(s => !usual.test(s))
        const m = Math.floor((from + (page[i + 1]?.[0] ?? 1440)) / 2)
        if (key === 'tall teen' || key === 'cap boy') { if (sources[0] !== 'forest' && sources[0] !== 'lake') return }
        if (!sources.length) return
        const on = book.engagement(key, day, m); asked++; seen.add(`${key} ${on}`)
        assert.ok(on, `${key}, day ${day}, ${clockTime(m)}: ${plan}`)
        if (game.clock.periodAt(phaseAt(day, m)) !== 'night' && sources[0] === 'forest') assert.equal(on, 'forest', `${key}, day ${day}, ${clockTime(m)}`)
      })
    }
  }
  assert.ok(asked > 5000 && seen.size > 25, `${asked} ${seen.size}`)
})
test('whoever keeps a stall, the harbour, the mill or a farm is never free to be booked away', () => {
  const kept = ['cook', 'yukata lady', 'baker', 'grandma', 'fishwife', 'fisherman', 'sailor girl', 'dock boy', 'nagi', 'mio', 'genji', 'miller girl', 'farmer', 'mother', 'postman', 'masaru', 'mitsuki', 'koharu']
  for (const key of kept) for (let day = 0; day < 12; day++) for (let m = 0; m < 1440; m += 20) assert.ok(book.engagement(key, day, m), `${key}, day ${day}, ${clockTime(m)}`)
  for (const w of game.walkers) if (!kept.includes(w.key)) assert.ok(Array.from({ length: 12 * 72 }, (_, i) => book.engagement(w.key, Math.floor(i / 72), i % 72 * 20)).includes(null), `${w.key} never has a free moment`)
})
test('somebody new, with trips and visits of their own, changes nobody else', () => {
  const { forest, north, lake, diary } = game, at = game.world.dir(.4, 1), stop = stage => ({ n: at, at: game.walkers[0].plan.night[0].at, act: 'look', stage, dur: 20 })
  const tables = [[forest.forestTrips, ['new walk', 'day', () => true, -2, 2, { newcomer: stop('walk') }]], [north.northTrips, ['new climb', 'evening', () => true, 0, 2, { newcomer: stop('climb') }]],
    [lake.lakeTrips, ['new swim', 'morning', () => true, 0, 7, { newcomer: stop('swim') }]], [diary.parties, { who: ['newcomer'], keen: 9, visits: [['herbs', 20]] }]]
  const plan = { morning: stop('wake'), day: [stop('work'), stop('eat')], evening: stop('sit'), night: stop('sleep') }
  const newcomer = { key: 'newcomer', cfg: { name: 'newcomer', zone: 'path' }, mode: 'anchor', plan, marketVisit: [stop('shop')], visitEvery: 2, visitOn: 0, forestRound: [plan.day[0]] }
  forest.forestRounds.newcomer = newcomer.forestRound
  for (const [table, row] of tables) table.push(row)
  let after
  try { after = villageRecord({ ...game, walkers: [...game.walkers, newcomer] }, DAYS) } finally {
    delete forest.forestRounds.newcomer
    for (const [table] of tables) table.pop()
  }
  assert.equal(after.size, before.size + 1)
  assert.match(JSON.stringify(after.get('newcomer').pages), /forest:walk/)
  for (const [name, was] of before) if (name !== '_shared') assert.deepEqual(after.get(name), was, name)
})
test('every villager on the shared walker with a day of their own has a file', () => {
  const dir = new URL('../../src/npc/villagers/', import.meta.url), text = readdirSync(dir).filter(f => f !== 'index.js' && f !== 'oldWorld.js').map(f => readFileSync(new URL(f, dir), 'utf8')).join('\n')
  for (const name of ['daikichi', 'hana', 'fuku', 'ishi', 'kiko', 'shizuka', 'hoshino', 'ume', 'natsu', 'momo', 'gonta', 'oharu', 'mina', 'kenta', 'jiro', 'sellers', 'tetsuo', 'sachi', 'yui']) assert.match(text, new RegExp(`export const ${name} = `), name)
  assert.equal(game.walkers.length, 26)
})
