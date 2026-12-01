# Kiko the Baker: Tables and Actions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two bakery tables in the village square, the draft Kiko working at them in the game (behind the draft
flag), and her own knead, sell, call-customers, happy-wave and chat actions.

**Architecture:** Table geometry and placement are plain JS (`src/world/bakeryTables.js`, testable in node) drawn by
a small component in `App.jsx` next to the bench. Kiko's actions are pure pose functions in
`src/art/chibi/kikoActs.js` applied from `KIKO.ext.post` on top of the shared life layer (as Ishi's smoke/laugh);
her props (dough, bun) are her own meshes, shown only while an action runs.

**Tech Stack:** three.js, react-three-fiber, node:test.

**Spec:** `docs/superpowers/specs/2026-11-30-kiko-baker-motion-design.md`

## Global Constraints

- The shipped game keeps the old baker unless `?dev=chibi-drafts` is set; the tables ship for everyone (they sit at
  the baker's existing `OVEN` / `STALL` spots).
- Kiko stays at about 22 draw calls; each table is one merged mesh plus its outline (like the bench).
- Motion is additive and frame-rate independent; scaled down under `prefers-reduced-motion` like the life layer.
- Weight over bounce; rare things stay rare (cooldowns); every action is specific (no generic crouch / one arm out).
- `npm run build` and `node --test tests/unit/*.test.mjs` pass after every task.
- Review with `tools/chibi-clip.mjs` (studio and game camera) and show KT before moving to the next action.

## Review Focus

1. Player walks into a table: tables need colliders so the player and walkers do not pass through them.
2. Kiko arrives at her spot from another direction: she must face the table (the routine already faces `SQ`; the table
   must sit on the `SQ` side of her spot).
3. Action interrupted mid-way (routine moves on, player talks to her): props (dough, bun) must hide, no pose left stuck.
4. Night / rain: tables stay readable (same toon material and outline as the bench); props do not glow or vanish.
5. Low-end touch devices: tables add no per-frame work (static merged meshes, no `useFrame`).

---

### Task 1: The two tables in the square

**Files:**
- Modify: `src/npc/routines.js:61` (export `OVEN`, `STALL` at module level instead of local consts)
- Create: `src/world/bakeryTables.js`
- Modify: `src/App.jsx` (draw `<BakeryTables />` beside `<Bench />`; add table colliders to `COLLIDERS`)
- Test: `tests/unit/bakery-tables.test.mjs`

**Interfaces:**
- Produces (`src/world/bakeryTables.js`):
  - `tableSpot(anchor: Vector3, toward: Vector3, dist: number): { n: Vector3, fwd: Vector3 }`: a point `dist` world
    units from `anchor` towards `toward` on the sphere (radius `R`), with `fwd` pointing back at `anchor` (the table's
    working side faces the baker).
  - `TABLE_TOP = number` (table-top height above ground, world units).
  - `kneadTableGeo(): BufferGeometry` (vertex colours): wooden table, floured top patch, rolling pin, small flour sack.
  - `breadTableGeo(): BufferGeometry` (vertex colours): wooden table, woven basket with 5 to 7 buns and loaves, small
    standing price board.
  - `TABLE_R = number` (collider radius, radians on the sphere).
- Consumes: `R` from `src/world.js`; `OVEN`, `STALL`, `SQ` from `src/npc/routines.js` only in `App.jsx` (the test does
  not import routines, which pulls in JSX).

- [ ] **Step 1: Write the failing test** `tests/unit/bakery-tables.test.mjs`:
  - `tableSpot` puts the table at `dist` from the anchor (great-circle distance × R within 1e-4) and on the `toward`
    side (closer to `toward` than the anchor is); `fwd` is tangent (dot with `n` ≈ 0) and points at the anchor.
  - Both geometries have `position` and `color` attributes, a bounding box top within 0.03 of `TABLE_TOP` for the table
    surface (the basket and sack may rise above it, but stay under `TABLE_TOP + 0.08`), and fewer than 6000 triangles.
- [ ] **Step 2:** Run `node --test tests/unit/bakery-tables.test.mjs`; expect FAIL (module missing).
- [ ] **Step 3:** Implement `src/world/bakeryTables.js` with boxes/cylinders merged by `mergeGeometries` and coloured
  per part like the bench (wood `#a8744c` / legs `#6e4a33`, flour `#f4ede0`, basket `#c89a5a`, buns `#d9984f` with
  lighter tops). Set `TABLE_TOP` to Kiko's standing wrist height: in the studio
  (`?view=charstudio&dev=chibi-drafts&char=kiko&still`) her hands rest on a test plank at that height.
- [ ] **Step 4:** Export `OVEN`, `STALL` from `routines.js`; in `App.jsx` render both tables with `Basis` at
  `tableSpot(OVEN, SQ, 0.10)` and `tableSpot(STALL, SQ, 0.10)` (same toon `paint` material and `Outlines` as the
  bench), under the same `k >= 3 && NEWCHAR` condition; append `{ n, r: TABLE_R }` for both to `COLLIDERS`.
- [ ] **Step 5:** Run the test (PASS), `npm run build`, the full unit suite.
- [ ] **Step 6:** Screenshots from the game (`?t=day&at=...` near the square, follow camera) and a close 3/4 view;
  check the old baker stands behind each table (not inside it). Send to KT. **Stop for KT's review.**
- [ ] **Step 7:** Commit `feat: bakery tables in the square`.

### Task 2: Draft Kiko in the game behind the flag

**Files:**
- Modify: `src/App.jsx` (`Walker`, line ~432)
- Test: `tests/unit/chibi-drafts.test.mjs`

**Interfaces:**
- Consumes: `chibiDraftName(name, search)` from `src/art/chibi/drafts.js`; the lazy `ChibiVillagerDraft` chunk already
  used by `src/debug/Studio.jsx`.

- [ ] **Step 1: Failing test:** the App source's `Walker` calls `chibiDraftName(` and renders the lazy draft villager
  (string checks with the existing `src()` helper, as the file already does); `draftsEnabled('')` stays false.
- [ ] **Step 2:** Run it; FAIL.
- [ ] **Step 3:** In `Walker`, when `chibiDraftName(w.cfg.name, location.search)` is set, render
  `<Suspense fallback={null}><ChibiVillagerDraft name={draft} st={st} scale={0.8} res={TOUCH ? 36 : 44} /></Suspense>`
  instead of `<Character>`.
- [ ] **Step 4:** Test PASS, build, suite.
- [ ] **Step 5:** Film 6 s of Kiko at each table in the game with `chibi-clip.mjs`
  (`t=day&at=<square>&enter&dev=chibi-drafts`), check she stands behind the table and faces the square.
- [ ] **Step 6:** Commit `feat: draft Kiko in the game behind the chibi-drafts flag`.

### Task 3: Knead

**Files:**
- Create: `src/art/chibi/kikoActs.js`
- Modify: `src/art/chibi/ChibiKiko.jsx` (`ext.post`, a dough mesh)
- Test: `tests/unit/kiko-acts.test.mjs`

**Interfaces:**
- Produces: `knead(B: Bones, t: number, e: number): { push: number, mood: 'focus' }` where `B` holds the rig bones
  (`root, chest, head, upL, upR, foL, foR`), `e` is the 0..1 blend in/out, `push` is 0..1 (0 = dough rounded, 1 =
  pressed flat). Push-fold-turn cycle 1.8 s: heels of both hands press forward and down (chest leans in), fold back,
  a quarter turn of the shoulders; head tilts down to the dough.
- Produces: `KIKO_DOUGH` mesh in `ChibiKiko.jsx`, scaled each frame from `push` (flatter and wider at 1), hidden
  when `st.act !== 'knead'`; a small flour puff (alpha sprite) on 1 cycle in 4.

- [ ] **Step 1: Failing test:** with fake bones (`THREE.Object3D`s), `knead` at `e = 0` leaves every bone rotation at
  0; at `e = 1` over one cycle `push` spans at least 0.8 of 0..1, both arms rotate forward (`up*.rotation.x < 0`) by
  the same amount ±0.05 at the press, and no rotation exceeds 1.4 rad.
- [ ] **Step 2:** Run; FAIL.
- [ ] **Step 3:** Implement `knead`; in `ext.post` blend it in with an `approach()`ed weight while `st.act === 'knead'`
  (enter rate 1.5, leave rate 6), drive the dough and the focus face (`L.mood = 'focus'`, eyes on the dough).
- [ ] **Step 4:** Test PASS, build, suite.
- [ ] **Step 5:** Film knead in the studio (`act=knead`) front, 3/4, side and from the game camera; send to KT.
- [ ] **Step 6:** Commit `feat: Kiko kneads real dough`.

### Task 4: Sell

**Files:** `src/art/chibi/kikoActs.js`, `src/art/chibi/ChibiKiko.jsx` (`ext.HandR` bun), `tests/unit/kiko-acts.test.mjs`

**Interfaces:**
- Produces: `sell(B, t, e): { bun: number, mood: 'happy' }`: an 8 s loop: reach into the basket (lean, right hand down),
  lift a bun (`bun` goes 0 → 1), hold it out with both hands towards the square at chest height with a warm smile and
  a small nod, return it (`bun` → 0), then a gentle sway with hands clasped until the next offer.
- Produces: `ext.HandR`: a bun mesh in the right hand, scaled by `bun` (hidden at 0).

- [ ] **Step 1: Failing test:** `sell` at `e = 1` has `bun > 0.9` for at least 2 s of the loop and `bun = 0` for at
  least 2 s; while `bun > 0.9` both forearms point forward (`fo*.rotation.x < -0.5`); at `e = 0` bones are untouched.
- [ ] **Step 2:** Run; FAIL.
- [ ] **Step 3:** Implement; blend while `st.act === 'sell'`; the bun hides as soon as the act ends.
- [ ] **Step 4:** Test PASS, build, suite.
- [ ] **Step 5:** Film and send to KT.
- [ ] **Step 6:** Commit `feat: Kiko offers bread from the basket`.

### Task 5: Call customers, happy wave, warmer chat

**Files:** `src/art/chibi/kikoActs.js`, `src/art/chibi/ChibiKiko.jsx`, `src/art/chibi/motion.js`,
`tests/unit/kiko-acts.test.mjs`, `tests/unit/chibi-motion.test.mjs`

**Interfaces:**
- Produces: `call(B, t, e)`: 3.2 s: left hand cupped beside the mouth, a lean forward and a happy open mouth, then the
  right hand beckons twice; `mood: 'excited'`.
- Produces: `wave2(B, t, e)`: 2.6 s: both arms up and out beside the hair (not above it), hands waving out of phase,
  a small heel lift (≤ 0.004), eyes happy (`L.arc`); `mood: 'excited'`.
- Produces: `chat(B, t, e)`: nods every 1.5 to 2.5 s and an open right hand that rises with the talk; `mood: 'happy'`.
- `KIKO_MOTION` gains fidgets `call: 3.2, wave2: 2.6`; `sets.day: ['look', 'call', 'hum', 'wave2', 'look', 'hands']`,
  `indoor` without `call`; `waveEvery: [25, 45]`.

- [ ] **Step 1: Failing tests:** each pose leaves bones untouched at `e = 0`; `wave2` keeps both hands below the hair
  (`upL/upR rotation.z` within ±1.75, the template's yawn limit) and lifts the root at most 0.004; `call` and `wave2`
  are in `KIKO_MOTION.fidgets` with those durations and in `sets.day`; every name in every set has a duration.
- [ ] **Step 2:** Run; FAIL.
- [ ] **Step 3:** Implement the poses; run `call` / `wave2` from the life layer's fidget slot (`L.fid`) as Ishi's
  smoke/laugh do; `chat` while `st.act === 'chat'`.
- [ ] **Step 4:** Tests PASS, build, suite.
- [ ] **Step 5:** Film each (studio and game camera), send to KT.
- [ ] **Step 6:** Update `docs/characters/chibi-animation-guide.md` with a "Kiko" section (what each action does, the
  numbers, what KT approved or rejected); commit `feat: Kiko calls customers, waves and chats`.
