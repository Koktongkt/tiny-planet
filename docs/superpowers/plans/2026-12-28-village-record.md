# Village record implementation plan

> **For agentic workers:** use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a checked-in record of all 29 villagers' plans for 840 days, and a unit test that names anyone whose days changed.

**Architecture:** the calendar choices inside the shared walker move, unchanged, into one pure module that both the game
and the record call. The record loads the game's real modules in Node through Vite, works out each villager's page for
each day and weather, and compares it with one JSON file per villager.

**Tech stack:** Node test runner, Vite `ssrLoadModule`, three.js vectors.

**Spec:** `docs/superpowers/specs/2026-12-28-village-diary-design.md` (step 1)

## Global constraints
- Nothing visible changes. No new or moved calls to the shared `rnd()`. Startup chunk at most 180 KB gz.
- No allocation in per-frame code beyond what the walker already does.
- 840 days, three kinds of weather: dry, drizzle (a grey day, no rain falling) and rain.
- The record reads plans. Live things (greetings, stepping aside, the player) stay with `npm run audit:footprints`.

## Review focus
- A villager added in the middle of the list shifts others' timing: the record holds each one's place.
- A moved stop with the same name and time: stops are compared by position too.
- An event moved to another day: named with the day and the clock time.
- A villager removed or renamed: reported, never skipped.
- Someone re-records everybody to get to green: the tool only accepts named villagers and refuses while others differ.

### Task 1: one place for the calendar choices
**Files:** create `src/npc/dayChoice.js`; modify `src/App.jsx`, `src/beefarm/{together,company,squareVisits}.js`,
`src/meadow/meadowCompany.js`, `src/npc/harbourEvents.js`; test `tests/unit/day-choice.test.mjs`.

**Produces:** `isWet(rain, kind)`, `harbourRain(rain, kind)`, `coastDay(per, a, day)`, `forestStop(w, key, day, per, a, wet, remedy)`,
`marketDay(w, day, per)`, `repairDay(w, day, per)`, `deliveryEvening(w, day, per)`, `seaTripTime(day, per, f)`,
`itinerary(w, per, { farmDay, forest, dock, visiting, repair, delivery })`; `familySlot(day)`, `guestSlot(day)`,
`marketRolls(day, kid)`, `turns` (meadow), `eventOrder` (harbour).
- [ ] Test the order of the choices: dock, Oharu's stall, delivery, repair, market, forest, farm day, plan.
- [ ] Move the expressions out of the walker as they are. Run the unit tests that cover each area.

### Task 2: the record
**Files:** create `tests/village/{world,record,compare}.mjs`, `tools/village-record.mjs`, `tests/village/record/*.json`;
modify `package.json` (`village:record`).

**Produces:** `loadVillage()`, `villageRecord(game, days)` -> `Map<key, page file>`, `compare(old, new)` -> `[line]`.
- [ ] `compare` tests: an equal record gives no lines; a moved stop, a changed day and a missing villager are each named.
- [ ] Write the record. Check that 29 villagers are in it and that a second run gives identical files.
- [ ] `npm run village:record` lists differences. `-- --for "basket girl"` updates only that file and refuses if others differ.

### Task 3: the check
**Files:** create `tests/unit/village-record.test.mjs`; docs `docs/characters/village-record.md`, `docs/README.md`, `AGENTS.md`.
- [ ] The test compares the game with the record. Prove it by moving one of Hana's stops, adding a villager in the
  middle and shifting one market day: each must fail and name the right people only.
- [ ] Compare the record with the running game at sampled days and times.
- [ ] Run every check in `AGENTS.md` and open the pull request with `[full regression]`.
