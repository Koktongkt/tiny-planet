// Nobody is asked to be in two places, or to be somewhere they cannot reach. Guide: docs/characters/village-diary.md
import test from 'node:test'
import assert from 'node:assert/strict'
import { loadVillage } from '../village/world.mjs'

const DAYS = 840, R = 10.4, apart = (a, b) => a.distanceTo(b) * R
const game = await loadVillage(), { choice, lake, lookout, clock } = game, { phaseAt, minuteAt, parties, STAY } = game.diary
const book = game.diary.diary(game.walkers), by = key => game.walkers.find(w => w.key === key)
const visitDays = Array.from({ length: DAYS }, (_, day) => book.visitsOn(day))
const allVisits = parties.flatMap(p => p.visits.map(([name, walk]) => ({ name, walk, who: p.who, lone: p.visits.length === 1 })))
const travellers = game.walkers.filter(w => w.forestRound || w.follow || w.key in lake.stops)
/** the shared trip someone is on, as the stop where they stand, or null */
function tripStop(w, day, a, per) {
  const forest = choice.forestStop(w, w.key, day, per, a, false)
  if (forest || choice.marketDay(w, day, per)) return forest || null
  if (lake.lakeGuest(day, per, false) === w.key) return lake.stops[w.key]
  return lookout.courtStop(w.key, per, day, null, { courtDay: day, courtTime: 0 })
}

test('the minutes of a day and the planet clock agree', () => {
  for (const [day, m] of [[0, 0], [0, 700], [3, 1439], [839, 1]]) assert.ok(Math.abs(minuteAt(phaseAt(day, m + .01)) - m) < .02)
})
test('no visit is booked over anything else, and nobody is booked twice', () => {
  visitDays.forEach((list, day) => list.forEach((b, i) => {
    for (const key of b.who) for (let m = b.from; m <= b.back; m++) assert.equal(book.engagement(key, day, m), null, `${key}, ${b.name}, day ${day}, minute ${m}`)
    for (const o of list.slice(0, i)) assert.ok(!o.who.some(key => b.who.includes(key)), `day ${day}: ${o.name} and ${b.name}`)
  }))
})
test('an engagement is known for every shared trip', () => {
  for (const w of travellers) for (let day = 0; day < 84; day++) for (let m = 0; m < 1440; m += 12) {
    const a = phaseAt(day, m), per = clock.periodAt(a)
    if (tripStop(w, day, a, per)) assert.ok(book.engagement(w.key, day, m), `${w.key}, day ${day}, minute ${m}`)
  }
})
test('every visit comes round, and the same day always has the same ones', () => {
  for (const { name, lone } of allVisits) {
    let last = -1, longest = 0
    visitDays.forEach((list, day) => { if (list.some(b => b.name === name)) { longest = Math.max(longest, day - last); last = day } })
    assert.ok(last >= 0 && Math.max(longest, DAYS - last) <= (lone ? 9 : 20), `${name}: ${longest} days`)
  }
  assert.ok(visitDays.flat().length / DAYS > 2)
  assert.deepEqual(game.diary.diary(game.walkers).visitsOn(17), book.visitsOn(17), 'the same day, the same bookings')
})
test('there is time to walk there and back from wherever their day has them', () => {
  const sheep = game.meadow.outings.flowers()['miller girl'].at, WALK = .38 * 2.5 / 1.25 // units a minute, with a quarter more for going round things
  for (const b of allVisits) for (const key of b.who) {
    const w = by(key), to = game.meadow.outings[b.name](sheep)[key].n
    const from = [w.n, ...['morning', 'day', 'evening'].flatMap(per => w.plan?.[per] || [])].map(s => s?.n || s).filter(n => n?.isVector3)
    assert.ok(from.length, key)
    for (const n of from) assert.ok(apart(n, to) / WALK <= b.walk, `${key} to ${b.name}: ${(apart(n, to) / WALK).toFixed(1)} minutes`)
  }
  for (const b of visitDays.flat()) assert.ok(b.back - b.from >= 2 * b.walk + STAY)
})
test('a new party, or a change to one person, moves nobody else', () => {
  const others = (list, ...names) => list.filter(b => !b.who.some(key => names.includes(key)))
  const more = game.diary.diary(game.walkers, [{ who: ['tall teen'], keen: 5, visits: [['paint', 30]] }, ...parties])
  const moved = game.diary.diary(game.walkers.map(w => w.key === 'toddler' ? { ...w, visitOn: 0 } : w)); let added = 0, changed = 0
  visitDays.forEach((list, day) => {
    const with1 = more.visitsOn(day), with2 = moved.visitsOn(day)
    assert.deepEqual(others(with1, 'tall teen'), list, `day ${day}`); added += with1.length - list.length
    assert.deepEqual(others(with2, 'toddler'), others(list, 'toddler'), `day ${day}`); changed += JSON.stringify(with2) !== JSON.stringify(list)
  })
  assert.ok(added > 100 && changed > 100, `${added} ${changed}`)
})
test('every fixed trip happens, leaves time to get there, and no two people share a spot', () => {
  const seen = new Set()
  for (let day = 0; day < DAYS; day++) {
    const was = new Map()
    for (let m = 0; m < 1440; m += 6) {
      const a = phaseAt(day, m), per = clock.periodAt(a), here = []
      for (const w of travellers) {
        const stop = tripStop(w, day, a, per), p = was.get(w.key)
        if (stop) { here.push([w.key, stop]); seen.add(stop) }
        if (p?.stop === stop) { p.minutes += 6; continue }
        // On foot from one trip to the next: .28 units a second, with a third more for going round things.
        if (p?.need) assert.ok(p.minutes > p.need, `${w.key}, day ${day}: ${p.need.toFixed(0)} minutes to reach ${p.stop.stage}, ${p.minutes} there`)
        was.set(w.key, { stop, minutes: 6, need: p?.stop && stop ? apart(p.stop.n, stop.n) * 1.33 / .28 / 2.5 : 0 })
      }
      here.forEach(([key, s], i) => here.slice(0, i).forEach(([other, o]) => assert.ok(apart(s.n, o.n) > .19, `${key} and ${other}, day ${day}, minute ${m}`)))
    }
  }
  for (const trips of [game.forest.forestTrips, game.north.northTrips, game.lake.lakeTrips]) for (const t of trips) for (const [key, stop] of Object.entries(t[5])) assert.ok(seen.has(stop), `${t[0]}: ${key} never goes`)
})
test('shops keep their people, and everybody is home for the night', () => {
  const keepers = ['cook', 'baker', 'grandma', 'fishwife', 'fisherman', 'masaru', 'mitsuki', 'koharu']
  for (const list of visitDays) for (const b of list) {
    assert.ok(!b.who.some(key => keepers.includes(key)), b.name)
    assert.ok(b.from >= 90 && b.back <= 800, `${b.name}: ${b.from} to ${b.back}`)
  }
  for (const w of travellers) assert.ok(!keepers.includes(w.key))
})
