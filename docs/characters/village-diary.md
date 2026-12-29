# The village diary

Who has something on, when, and how a new trip is added without touching anyone else's day. This is step 2 of
[the village diary design](../superpowers/specs/2026-12-28-village-diary-design.md). [The village record](village-record.md)
shows what a change does to everybody's days.

## Fixed trips
The forest, northern, lake and train trips are short tables read by one function, `due` in
[`src/npc/trips.js`](../../src/npc/trips.js):

```js
// [name, part of the day, which days, from, until, {person: stop}]
['carving', 'day', d => d % 6 === 2, .75, 1.22, { 'old lady': guide, scholar: sketch }],
```

`from` and `until` are positions of the planet's clock within that part of the day (0 is noon, `Math.PI / 2` is sunset).
The first line that names a person wins, so add a new trip at the **end** of its table. It can then only take time that
nothing older uses.

| Trips | Table |
|---|---|
| Camphor forest | `forestTrips` in [`forestDays.js`](../../src/npc/forestDays.js) |
| Northern woods | `northTrips` in [`northDays.js`](../../src/npc/northDays.js) |
| Lake and museum | `lakeTrips` in [`lakeVisits.js`](../../src/npc/lakeVisits.js) |
| Station | `railTrips` in [`railVisits.js`](../../src/npc/railVisits.js) |
| Lookout | `lookoutVisitor` in [`lookoutEvents.js`](../../src/world/lookoutEvents.js) |
| Market, repairs and deliveries | [`dayChoice.js`](../../src/npc/dayChoice.js), which also decides what comes first |

When two trips of one person fall on the same day, `moved(wish, taken)` makes up the lost one on the next day. Ishi's
lookout evening does this when it falls on their quiet evening by the great tree (one evening in twenty).

## Booked visits
[`src/npc/diary.js`](../../src/npc/diary.js) books the meadow visits. It loads with the meadow, not at startup.

- `engagement(person, day, minute)` says what somebody already has on, or `null` when they only follow their usual habits.
- `visitsOn(day)` gives the day's bookings: who, which visit, when they set off and when they are back. The same day
  always gives the same bookings, so a reload changes nothing and no save data is needed.

A party (the siblings, Hana, Ume, Hoshino, Sachi with Yui, Ishi) comes on up to `keen` days in ten, at an hour that is
free for everyone in it, walking there and back included. Every party books only for itself, so a new party or a change
to one person's day moves nobody else's visits. Ume waits if somebody is expecting a remedy.

The meadow ([`meadowCompany.js`](../../src/meadow/meadowCompany.js)) follows the bookings by the village clock, whether
or not the player is there. Visitors busy themselves for 15 seconds, take a 9 second breath, and so on until it is time
to go. Rain or a drizzle day sends them home. After a reload partway through they come only if there is still time.
Genji and Suzu keep their own turns while the player is in the meadow, never on a spot a visitor is using. With a pinned
time of day (`?t=`, `?phase=`) nobody is booked.

[`visitRoute.js`](../../src/meadow/visitRoute.js) picks the way: straight over the grass when that is dry, otherwise by
the road and its bridges. Sachi and Yui leave the paddies by the farm road.

## Adding a visit or a party
1. Add the scene and its spots to `outings` in `meadowCompany.js`, at least 0.8 units from any other visitor's spot.
2. Add the visit to its party in `parties` (`diary.js`), or a new party, with the minutes it takes to walk there.
3. Teach `engagement` about anything new that keeps the person busy.
4. Run the checks below, then `npm run village:record` and accept only the people it is meant for.

## Checks
| Check | Where |
|---|---|
| Nobody is booked twice or over something else, every trip happens, fixed trips leave time to walk, no shared spots, shops staffed, everyone home at night | `node --test tests/unit/village-diary.test.mjs` (840 days) |
| A whole visit: setting off, staying, rain, a reload, a jump of the clock, a late start, no free sheep, several parties | `node --test tests/unit/meadow-visits.test.mjs` |
| The way there and back from every stop of the visitors' days: nothing solid, no water, no fence, and inside the booked minutes | `__planAudit()`, part of `npm run audit:footprints` and `tests/smoke/footprints.spec.js` |
| Whose days changed | `npm run village:record` |

## Not booked yet
Bee garden guests still start live while the day allows it, and their day counts as busy. Routines themselves move in
step 3, and chance and variety come in step 4.
