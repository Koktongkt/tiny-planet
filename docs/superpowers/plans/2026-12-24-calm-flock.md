# Calm flock implementation plan

**Goal:** Four sheep that graze, drift and rest as a loose, natural flock, with no pose glitches.

**Architecture:** Keep the flock controller (`src/meadow/cloudFlock.js`) and the pose function
(`src/meadow/cloudMotion.js`). The pose gains a smoothed gait, turning steps and a short blend between actions. The
controller gains pastures, changing formations, staggered departures and longer grazes. Every caller keeps working.

**Spec:** [calm flock design](../specs/2026-12-24-calm-flock-design.md)

## Global constraints

- Model, colours, ink, care, wool, Pip's visits, outings and rain shelter stay the same.
- No new meshes, lights, sounds, save fields or per-frame allocation. The shared `rnd()` is untouched.
- Sheep never come closer than 0.389 units, enter a blocker or leave the field.
- Nothing is committed until KT picks from the clips.

## Review focus

- The tab sleeps or a frame is long: no leap, no spinning legs.
- Rain starts mid-graze or mid-route: everyone heads for shelter without waiting for a turn.
- She pets a grazing or walking sheep: it blends to standing and takes no graze steps while held.
- The world loads at night: they are already at the tree, not walking there.
- A pasture spot lands on a tree or path: the sheep takes the nearest clear spot.

## Task 1: Pose

**Files:** `src/meadow/cloudMotion.js`, `tests/unit/cloud-flock.test.mjs`

**Produces:** `pose(action, t, clock, travel, speed, wind, shorn, span, turn)`. `span` is the action's length in seconds
(default `duration[action]`) and `turn` the signed yaw rate in rad/s (default 0). `chewing = 2.8`, the tail of a graze.

- [x] Test: replaying the pose through walk, stop, eat, sleep, rise and look at 30 fps never moves the head, torso or
  legs faster than the action itself does. Jump at an action change is under 0.1 rad.
- [x] Test: with `turn` 1.5 and speed 0 the legs move; with both at 0 they come to rest within 0.6 s.
- [x] Test: in a 10 s graze the head stays down from 1.2 s until `span - chewing`, then comes up.
- [x] Implement, run, pass.

## Task 2: Routine

**Files:** `src/meadow/cloudFlock.js`, `src/meadow/CloudFlock.jsx`, `src/meadow/meadowVisits.js`,
`src/meadow/pipVisits.js`, `tests/unit/cloud-flock.test.mjs`

**Consumes:** `duration`, `chewing` and the pose signature. **Produces:** `makeFlock(sheep, { spacing, graze })` and
`turning(s, dt)`, the signed yaw rate for the pose.

- [x] Tests over one simulated day: sleep is never replayed; heads down for at least 20% of daytime outside midday;
  mean distance to the nearest neighbour while out on the pasture is at least 1.1 units; formations differ between
  pastures; departures are spread over at least 5 s; at midday at least one sheep is up for most of the rest; the
  minimum gap, blockers and field edge hold.
- [x] Tests for each review focus line above.
- [x] Implement, run, pass.

## Task 3: Clips for KT

**Files:** `studios/cloudPlayback.js`

- [x] Film the previous build beside the new one, plus a three-step ladder for spacing and for grazing.
- [x] KT picks.

## Task 4: Record and ship

- [x] Set the picked values. Update `docs/meadow.md`, `studios/CloudSheep.md` and the catalogue row.
- [x] Lint, unit tests, build, startup budget, `@quick` smoke tests, `studios/checkFlock.mjs`, `studios/testVisits.mjs`.
- [x] Commit and push.
