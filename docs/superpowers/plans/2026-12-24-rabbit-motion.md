# Rabbit Motion Implementation Plan

> **For agentic workers:** built natively in one session with superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Give the meadow and forest rabbits hops with footing, eased poses and a few new habits.

**Architecture:** `walk()` still moves a rabbit's ground point `a.n` as before. A new `rabbitMotion.js` makes the drawn
rabbit follow it in whole hops: fixed while grounded, moving and turning only in the air. Poses are damped targets, so
nothing snaps. The habit controllers only choose a mood; the motion file draws it.

**Tech Stack:** three.js 0.169, node:test

**Spec:** [the design](../specs/2026-12-24-rabbit-motion-design.md)

## Global constraints
- Commit no motion code until KT picks calm, medium or lively from side-by-side clips.
- Look, size, ink, homes, travel speed, routes, spacing and shared moments stay as they are.
- No new draw calls, lights, textures or save data. No allocation in per-frame code. Never touch the shared `rnd()`.

## Review focus (each has a test in Task 1 or 2)
- A slow frame (0.05 s or more) mid-hop: no overshoot, no NaN.
- A rabbit moved while out of sight: it appears there, it does not hop across the field.
- A stop or scare in the middle of a hop or habit: lands first, and never hangs.
- Being nudged by a neighbour while sitting: no jitter of tiny hops.
- Turning on the spot, including a full about-face: pivots that end on the ground.

### Task 1: Hops and poses
**Files:** create `src/meadow/rabbitMotion.js`, `tests/unit/rabbit-motion.test.mjs`; modify `src/meadow/meadowMotion.js`
(`step`), `src/meadow/meadowWildlife.js` (one `eyes` pivot, and a `nose` pivot in the draw call that saves).
**Produces:** `FEEL`, `hopAlong(a, dt, walking)` which owns `a.hop = {n, f, on, u, ...}`, and
`poseRabbit(a, t, dt, walking, tilt, food)`.
- [ ] Failing tests: planted while grounded at 30, 60 and 120 fps; on the ground for at least 35% of travel; at most 5
  hops a second at 1.24 units/s; down within 0.5 s of stopping; the drawn rabbit within 0.1 units of `a.n`; head and
  body pitch change under 0.2 radians a frame across every mood change; toes and paws never under the ground
- [ ] Implement, then pass

### Task 2: Habits
**Files:** modify `src/meadow/meadowHabits.js`, `src/meadow/meadowHomes.js` (`joy` on bold and racer),
`src/meadow/wildlife.js`, `src/world/forestWildlife.js`. Moods added: `tall`, `scratch`, `stretch`; `a.joyful` arms one leap.
- [ ] Failing tests: every mood appears in both places; `stretch` follows `rest`; leaps only from bold and racer, and rare
- [ ] Implement, then pass; run the existing meadow, forest and memory tests

### Task 3: Clips for KT
- [ ] Today, calm, medium and lively side by side: browsing, dash, turn, graze and each new habit
- [ ] **Stop for KT's pick**

### Task 4: Land the pick
- [ ] Reduce `FEEL` to the chosen values; update `docs/animals.md`, `docs/meadow.md`, `docs/camphor-forest.md`, the
  catalogue and the directory
- [ ] Lint, unit, build, startup budget, forest and meadow budgets, quick smoke, footprint audit, memory startup suite,
  and a look in the game at day, dusk and night; commit and push
