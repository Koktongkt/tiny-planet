# The village record

What all 29 villagers plan to do on each of 840 days, in dry and wet weather, written down in
[`tests/village/record`](../../tests/village/record). A unit test works it out again from the game's own code and
compares. If anyone's days changed, it names them, the day and what is different. This is step 1 of
[the village diary](../superpowers/specs/2026-12-28-village-diary-design.md).

## Changing someone's day
1. Make the change.
2. `npm run village:record` lists everyone whose days are now different.
3. If only the people you meant are listed, accept it by name: `npm run village:record -- --for "hana, ume"`.
   It writes nothing while anyone else has changed too. Find out why first, and never add a name just to pass.
4. Commit the record files with the change. The file list then shows whose days it touched.

A new villager is accepted the same way, with `shared` for the list order:
`npm run village:record -- --for "newname, shared"`. Add them at the **end** of the walker list. Greetings, pauses and
idle moves are timed from a villager's place in it, so someone new in the middle shifts everyone after them.

## What a record holds
- `days`: which page belongs to which day. `repeats: 12` means the calendar starts over after 12 days. `rolled` means
  the days come from dice (Sota, Ren, Masaru, Mitsuki, Koharu) and never repeat exactly.
- `pages`: a day from 06:00, as the time each plan starts. `lake:… then plan-…` is a visit first and then the usual day.
  Someone who rolls has their first 84 days in words and a fingerprint for the rest.
- `routines`: the stops in each plan, with place, direction and seconds. The short code after a plan's name changes when
  any of its stops does.
- `placeInList`, `round`, `offers`, `spots` and `invitations`: timing, a walked round, what the daybook can deal, and
  what the meadow scenes look like and what sellers can be called to at any moment.
- `booked`: the meadow visits someone has booked on dry days ([the village diary](village-diary.md)): how many in 840
  days, the first 40 in words and a fingerprint of all of them.
- `chance`: the [small things](village-moments.md) somebody may do and a fingerprint of when they come up in 840 days.
- `_shared.json`: the list order and the turns that everybody shares.

| Weather | Meaning |
|---|---|
| `dry` | Clear, cloudy or breezy |
| `drizzle` | A drizzle day. Nobody takes the forest or lake paths, and the harbour shelters |
| `showers` | The dry hours of a rainy day. Only kept for the harbour, which works on. For everyone else it is the same as drizzle |
| `rain` | Rain is falling |

## What it does not cover
It covers plans. Greetings, stepping aside, chats with the player and how long a walk takes happen live, so routine
changes still need `npm run audit:footprints`. Sota's and Ren's days are played from the start of each day with no time
spent walking, so in the game they fit in a little less. Poses, lines and sounds have their own tests.

## One place for the choices
[`src/npc/dayChoice.js`](../../src/npc/dayChoice.js) decides what comes first: harbour, delivery, repair, market, forest,
then the ordinary plan. Shared trips are tables, and new ones are added as [the village diary](village-diary.md) says. The shared walker follows it and the record reads it, so they can't disagree. Put a new
calendar rule there or in the module that owns the event, never inside the walker.

The record loads the real modules in Node through Vite ([`tests/village/world.mjs`](../../tests/village/world.mjs)).
Tests: `node --test tests/unit/village-record.test.mjs tests/unit/village-changes.test.mjs tests/unit/day-choice.test.mjs`.
