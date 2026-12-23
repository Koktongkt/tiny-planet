# Forest climbers, tree-living monkeys and meadow spread: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the approved ivy, vines, climbing trees, agile monkeys (six capuchins and Silver) and spread-out meadow
animals into the game at or under today's forest budget.

**Architecture:** The drafts in `studios/` already hold the approved shapes and motion, so each task ports one piece
into `src/`, tests it, then deletes the draft code it replaces. One rig and one set of moves serve ground, bark, bough
and vine. A pure layout module chooses climbing trees and owns perches. Each monkey runs its own small planner.

**Tech stack:** three.js 0.169, React Three Fiber, node:test, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-23-forest-meadow-life-design.md`

## Global constraints
- First-party geometry only. Ink `#4a3a35`. No new lights, textures, sounds, rewards or save version.
- No added, removed or moved call to the shared `rnd()`. New seeds only: 5101 ivy, 5102 vines, 20261241 climbing trees.
- `desktop.forest` stays at or under 1,670k triangles. No cap or override is raised.
- No allocation in per-frame code: the drafts allocate freely, the ported code uses scratch vectors.
- Faces, coats and sizes of the monkeys do not change. Silver stays id 4. New capuchins are 5 and 6.
- Tempo (share of the first draft's speed): calm .55 for everyday acts, lively .75 for dash, play, chase and trees.
  Silver .45 calm, .6 in trees. Each monkey varies by up to 8%.
- Bough roots never move. The tip dips 0.013 at most.

## Review focus
1. The player walks away, or rain or night starts, while a monkey is on a bough or mid-swing: it frees its perch and vine
   and is hidden or brought down, never frozen in the air (task 5).
2. Two monkeys want the same bough tip or vine: one waits, nobody overlaps (tasks 2 and 5).
3. No valid climbing pair exists (`?northwood=0`, or a unit test with no trees): monkeys live on the ground (task 5).
4. A long frame or a hidden tab: springs stay finite and hands stay on their grips (task 3).
5. The player stands in one meadow corner, far from most animals: shared moments pick only animals in reach, and
   none crosses the field (task 6).

---

### Task 1: Ivy and vines
**Files:** create `src/art/trees/ivy.js`, `src/art/trees/vines.js`; modify `src/art/trees/climbers.js`,
`src/world/ForestDensity.jsx`; test `tests/unit/forest-density.test.mjs`
**Produces:** `ivyGeo(tier)`, `vineGeo(tier, touch)`, `climbMaterial()` with the `rim` ink; `buildClimbers(close, touch)`
keeps `{ ivy, vine, crown, crownInk, mats }`, and `mats.climbInk` is gone.
- [x] Merge `origin/main` first and run the unit suite, so later failures are ours.
- [x] Change the climber test: close ivy ≤ 3,900 and vine ≤ 1,200 triangles; medium at most half of close; far at most a
      quarter; vines carry `rim`, 0 on each leaf's edge and above 0 at its middle; no `climbInk`. See it fail.
- [x] Port step 2 ivy and version 1 vines. Medium tier drops moss and half the leaves, far keeps a quarter, larger.
- [x] Remove both `hull` props in `ForestDensity.jsx`. Tests pass. Commit.

### Task 2: Climbing trees
**Files:** create `src/art/trees/boughs.js`, `src/world/climbTrees.js`; replace `src/world/monkeyBranches.js`; delete
`src/world/monkeyFork.js`; test `tests/unit/climb-trees.test.mjs`
**Produces:** `climbTrees(trees, { solid, avoid }) -> { pairs, trees }`; each climbing tree has `lanes` with
`at(u, lift, out)` and `length`; each pair has `vine: { hook, length }`; `perches()` with `claim(owner, laneId, u)`,
`claimVine(owner, pairId)`, `free(owner)`; `boughGeo(seed, reach, tier)`.
- [x] Tests: same input gives the same pairs; at most 8 trees; pairs 1.3 to 1.9 apart; boughs and vine arc clear every
      other trunk by .1 and stay above .55 over paths; perches closer than .2 or a held vine refuse a second owner;
      `free` releases everything. An empty tree list gives no pairs.
- [x] Implement, with boughs drawn as one merged body and one ink mesh per tier in the shared tree materials.
- [x] Tests pass. Look at every pair in the game by day. Commit.

### Task 3: The rig
**Files:** create `src/world/monkeyRig.js`; modify `src/world/forestMonkey.js`; delete `src/world/monkeyMotion.js`; test
`tests/unit/monkey-rig.test.mjs`, `tests/unit/forest-monkey.test.mjs`
**Produces:** `monkeyRig(kind) -> { root, set(pose, dt, t), reset() }`. A pose is `{ p, q, look, lookUp, hand[2], foot[2],
plant[4], fours, tail, tailDir, squash, open, shut, fruit, leaf, pale }` in planet space.
- [x] Tests: planted hands and feet land within .002 of their goal at 30, 60 and 120 fps; limbs never pass 106% of their
      length; a 1-second frame leaves every matrix finite; two rigs share geometry but not poses; the seated legs and arms are gone; Silver's
      wrapped tail shows only while seated and the travelling tail only while moving.
- [x] Port with scratch vectors, drop the unused seated meshes, tests pass, commit.

### Task 4: Moves and actions
**Files:** create `src/world/monkeyMoves.js`, `src/world/monkeyActs.js`; delete `src/world/monkeyActivities.js` (its day
lists and `monkeyDay` move to `monkeyActs.js`); test `tests/unit/monkey-moves.test.mjs`, `tests/unit/monkey-family.test.mjs`
**Produces:** `moves` with `gait, leap, crouch, underswing, vine, scramble, tailHang, roll`, and
`act(name, spot, u, seed) -> pose` for every name in the current `perform` switch plus `lookout`, `roll` and `idle`.
- [x] Tests: every old action name returns a finite pose from 0 to its end; the right prop shows only for `eat`, `leaf`,
      `mischief` and `moonleaf`; in the walk each paw's contact is centred under its shoulder or hip within .01; hind
      legs measure longer than front legs on all fours; a bough and the ground accept the same action.
- [x] Port the approved ones, then build the rest in the same style (yawn, listen, peek, tail, inspect, acorn, catch,
      distracted, gust, shake, mischief, companion, friendship, bow, copycat). Tests pass. Commit.

### Task 5: Behaviour
**Files:** create `src/world/monkeyMind.js`; modify `src/world/monkeyFamily.js`, `src/world/forestRhythm.js`,
`src/world/forestSocial.js`, `src/world/monkeyPrompts.js`; test `tests/unit/monkey-mind.test.mjs` and the existing suites
**Consumes:** tasks 2 to 4. **Produces:** `mind(id, seed) -> { next(state) }`; monkeys gain `aloft` (true off the ground).
- [x] Tests: over a simulated dry day the capuchins spend 60 to 80% of awake time aloft; six different sequences;
      no two monkeys overlap; rain, night, hiding and distance free all perches and the vine; at most two in a chase;
      with no climbing pairs all stay on the ground; ids 5 and 6 remember visits without touching old ledger keys;
      a persimmon held under a perched, friendly monkey brings it down; a startle sends it up.
- [x] Implement the planner, then the family changes. Social scenes, prompts and Pip skip monkeys with `aloft`.
- [x] Silver: ground acts, slow climbing, bough rests and the vine, on the present visiting days only.
- [x] All monkey, forest and north-days tests pass. Watch ten minutes in the game. Commit.

### Task 6: Meadow
**Files:** modify `src/meadow/wildlife.js`, `src/meadow/meadowMotion.js`, `src/meadow/meadowCompany.js`,
`src/world/MeadowField.jsx`, `studios/checkWildlife.js`; test `tests/unit/meadow-animals.test.mjs`
**Produces:** `MEADOW_HOMES` (5 rabbits, 6 birds, positions from the draft map) and `nearest(kind, n, reach)`.
- [x] Tests: homes clear blockers, paths, hollows and one another by at least 1 unit between rabbits; each stays within .8
      of home when idle; ride, sniff, chase, grain and siblings pick only animals in reach, or skip the moment;
      15 grass slots, 4 for sheep.
- [x] Implement habits and timing per animal. Run `studios/testWildlife.mjs`. Commit.

### Task 7: Finish
**Files:** docs `camphor-forest.md`, `meadow.md`, `animals.md`, `animal-directory.md` (generated), `README.md`,
`src/animals/catalogue.js`; `monkeytrail.html`, `monkeydays.html`, `monkeystudio.html`; delete the three draft files
- [x] Point the review pages at the new rig. Record KT's picks and update the "no tree-to-tree shortcuts" rule.
- [x] Lint, unit, build, startup budget, forest and meadow budgets against `origin/main`, quick smoke, footprint audit,
      memory suites `startup` and `regions`. Trim far tiers if the forest view is over; stop and ask KT if that shows.
- [x] Before and after pictures at the same spots by day, at dusk and in orbit. Send to KT. Commit and push.
