# Everyone in the Diary, Unchanged: Implementation Plan

> **For agentic workers:** use superpowers:executing-plans. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** each villager's day is written in one file of their own, the diary knows what all 29 have on, and adding someone
or something new cannot change anybody else's days.

**Architecture:** `src/npc/spots.js` holds the shared places. `src/npc/villagers/` holds one file per villager or family.
`src/npc/routines.js` only puts them in order. The shared walker reads what is special about a person from their file and
no longer asks for their name when it chooses where they go. `engagement` in `src/npc/diary.js` answers for everybody.

**Tech stack:** plain modules, three.js vectors, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-28-village-diary-design.md` (step 3)

## Global constraints
- Nobody's record changes: `npm run village:record` says so without accepting anyone.
- The list of walkers is the same to the last digit, in the same order, with the shared `rnd()` drawn the same way.
- Startup chunk at most 180 KB gz (179.76 now). No allocation in per-frame code, no save changes, no new poses or items.
- The rice farm, mill, harbour, bee family and Masaru's shop stay whole, as one block of booked time each.
- The old planet (`?world=old`) and the old figures (`?chibi=0`) keep working from a file of their own.

## Review focus
- Two people who share a stop object (Tanabe's and Sachi's stalls, the tea break) still share it: routes restart only when
  the object changes.
- A person with no walker of the shared kind (Masaru, Mitsuki, Koharu) is asked about in the diary.
- Somebody new at the end of the list, with a market day, a lake visit and a forest trip: nobody else moves.
- `?world=old` and `?chibi=0` still build their own lists.

### Task 1: shared places and one file per villager
**Files:** create `src/npc/spots.js`, `src/npc/villagers/*.js`; modify `src/npc/routines.js`.

**Produces:** each file exports a function returning what the walker needs (`mode`, `plan`, flags) without `key` or `cfg`.
- [x] Square and road: Daikichi, Kiko, Fuku, Ishi, Shizuka, Hana, Aiko, Tanabe, Hoshino
- [x] Forest: Ume, Natsu, Momo
- [x] Harbour and lake: Gonta, Oharu, Mina, Kenta, Jiro, Nagi, Mio
- [x] Farm and mill: Tetsuo, Sachi, Yui, Genji, Suzu
- [x] Sota and Ren: their day is dealt by `daybook.js`
- [x] After each group: the list is the same as before, digit for digit, and the record says nobody changed.

### Task 2: the walker and the diary read the files
**Files:** modify `src/App.jsx`, `src/npc/{dayChoice,diary}.js`, `src/world/lookoutEvents.js`, `src/KeeperLookout.jsx`;
test `tests/unit/village-diary.test.mjs`.

**Produces:** `keeps` (what holds a person: their stall, the harbour, the mill...) and `off(period, minute)` when it lets them
go; `engagement(key, day, minute)` for all 29.
- [x] Whenever the record says somebody is not following their usual habits, `engagement` names something.
- [x] Bookings stay the same for all 840 days.

### Task 3: somebody new
**Files:** test `tests/unit/new-villager.test.mjs`.
- [x] A villager added at the end, with a market day, a lake visit and trips at the end of the tables, changes no one's record.
- [x] Every villager in the game has a file, and every file is used.

### Task 4: checks and docs
- [x] Same stops at the same moments in the running game, before and after.
- [ ] Every check in `AGENTS.md`, `npm run audit:footprints`, guides, pull request with `[full regression]`.
