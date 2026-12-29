# Village diary implementation plan

> **For agentic workers:** use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** every shared trip is written in one calendar, and a new kind of trip is booked around it, so that it never
interrupts what is already there.

**Architecture:** the forest, northern, lake, train and lookout calendars become short tables read by one function
(`src/npc/trips.js`). `src/npc/diary.js`, loaded with the meadow, asks the walker's own choices what each person has on
at any minute, and books the meadow visits into the time that is left, walking included. The meadow follows those
bookings by the clock.

**Tech stack:** plain modules, three.js vectors, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-28-village-diary-design.md` (step 2)

## Global constraints
- Nobody's record changes except: Ishi (one lookout evening in 20 days moves to the next evening) and the eight people who
  visit the meadow, whose visits are now written into their days.
- Startup chunk at most 180 KB gz (179.27 now). The diary is not in it.
- No calls to the shared `rnd()`, no allocation in per-frame code, no save changes, no new poses or items.
- The rice farm, mill, harbour, bee family and Masaru's shop stay whole.

## Review focus
- The player is far away, or arrives in the middle of a visit: the visit runs by the clock either way.
- The game loads, or the clock jumps, into the middle of a booked visit: join only if there is time to walk there and back.
- Rain starts during a visit: everyone goes home, and the rest of that day's visits wait.
- A visitor is talking to the player when it is time to leave: leave late, still be back on time.
- No sheep is free for a visit that needs one: the visit waits for one while there is still time.
- The mill's cart is out in the village: neither miller is called back to the meadow.

### Task 1: the calendar tables
**Files:** create `src/npc/trips.js`; modify `src/npc/{forestDays,northDays,lakeVisits,railVisits}.js`,
`src/world/lookoutEvents.js`; test `tests/unit/trips.test.mjs`.

**Produces:** `due(trips, key, day, period, at)` -> the first trip's stop for this person, or null. A trip is
`[name, period, day => bool, from, until, { person: stop }]`. `moved(wish, taken)` -> a calendar that goes a day later
when the day is taken.
- [x] Turn each ladder of conditions into a table in the same order. `npm run village:record` must say nobody changed.
- [x] `lookoutVisitor`: Ishi's evening moves a day when it is his quiet evening. Accept `ishi` only.

### Task 2: the diary
**Files:** create `src/npc/diary.js`; test `tests/unit/diary.test.mjs`.

**Produces:** `engagement(person, day, minute)` -> what this person has on, or null; `visitsOn(day)` -> bookings
`{ name, who, walk, day, from, back }` in minutes after 06:00, earliest first.
- [x] No booking overlaps an engagement or another booking of the same person. Walking there and back fits.
- [x] Every party books only for itself, so a change to one person's day moves nobody else's visits.
- [x] Every visit keeps coming round (within nine days, or twenty for the siblings' three). The same day always gives the same bookings.

### Task 3: the meadow follows the diary
**Files:** modify `src/meadow/{meadowCompany,wildlife,CloudFlock}.js(x)`, `src/world/MeadowLife.jsx`;
test `tests/unit/meadow-visits.test.mjs`.
- [x] Mill outings stay as they are, except while the cart is out and at night. Visitors come by booking.
- [x] Unit tests drive the company through a whole visit, rain, a late start, a jump of the clock and no free sheep.

### Task 4: record, checks and docs
- [x] The record writes bookings into the days. Accept only the eight visitors and `shared`.
- [x] Village checks over 840 days: nobody booked twice, no shared spots, every trip happens, every trip can be reached,
  shops staffed.
- [x] Watch booked visits in the running game, run every check in `AGENTS.md`, update the guides and open the pull request.
