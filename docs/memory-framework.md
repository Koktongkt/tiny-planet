# Mobile startup and shared memory management

Milestone A covers the baseline, shared ownership and startup scheduling. The playable
world stays resident. Changing the distance at which scenery unloads, reducing geometry,
changing lighting and lowering render resolution are outside this milestone.

## Ownership

Use the [world manager](../src/memory/index.js) for a resource with an explicit lifetime.
Call `memory.resources.acquire(owner, key, create, dispose)` with one stable owner per
lifetime and a key that distinguishes all incompatible options. Reads by the same owner
are idempotent. Call `release(owner, key)` for one item or `releaseOwner(owner)` at
teardown. Cleanup runs once after the final owner releases the resource. The first
creator supplies the disposer. Keep cache entries out of component state after release.
Do not register a Three object here if React Three Fiber also owns its disposal.

[Registry](../src/memory/registry.js) stores owners and values in one map. The cache
and disposal rules live together. The world manager owns the initial character
workspaces. The [character builder](../src/GhibliPerson.jsx) uses synchronous,
non-overlapping Marching Cubes scratch at the two common mobile resolutions, 36 and
40. Reset before use, copy the generated positions into independent arrays and release
the workspaces on the final `villagers` mark. Keep final geometry and the skeleton
independent. A studio, worker or later standalone bake uses its own workspace.

## Startup sequence

1. [App](../src/App.jsx) snapshots the start location and device. The
   [scheduler](../src/memory/scheduler.js) selects staged preparation on ordinary
   touch starts in the current-world house. Desktop, explicit outdoor or placed
   starts, legacy worlds and special views retain their gates. Explicit
   `?fastboot` selects the existing test path. `?fastboot=0` keeps the full cast gate.
2. Load the real interactive title. Prepare the room, player, cat and activities.
   Build the final shoreline terrain once on the staged path, without the temporary
   coarse mesh. Limit parallel shader preparation on this path. Keep the first-frame
   and critical readiness gates including the dog, shores, vegetation and game systems.
3. [Boot](../src/boot.js) holds the non-negative villager jobs until `tp:revealed`.
   One committed model at a time runs through the idle queue. A schedule can advance
   independently of mesh readiness. A pending mesh cannot offer a talk prompt.
4. On a touch Continue or Start, [title boot](../src/title/boot.js) checks the
   expanding cover, stops the worker or local renderer, removes the frame and releases
   the effects canvas before resuming the world. Reduced motion keeps the garden for
   its quick crossfade. Teardown is the fallback if CSS events never arrive.
5. Prepare the models nearest the cottage exit first. Re-rank as the player moves.
   An immediate [door exit](../src/home/Room.jsx) prioritizes the queue. The
   [outdoor frame check](../src/home/exitFrame.js) verifies model commits for visible
   villagers and waits for a freshly composed, culled frame and its GPU fence.
   A hidden villager across the planet cannot hold the door closed.

## Measurement and verification

Use `?memory` on a test build and call `window.__memorySnapshot()` for the last
96 completed startup stages, including time in milliseconds, managed entry count
and optional heap bytes. [Monitor](../src/memory/monitor.js) stores numbers and
names only. Missing counters appear as null. There is no polling or remote reporting
in normal play. The entry count covers managed resources only.

Serve each production build separately and use the same checkout of the
[comparison script](../tests/perf/mobile-memory.mjs) for both. Run each in a fresh
browser context. Set PW_CHROMIUM to select a local Chromium executable if needed.

```sh
npm run build
npx vite preview --port 4173
# In a second terminal
node tests/perf/mobile-memory.mjs http://127.0.0.1:4173/ screenshots/memory
node --test tests/unit/memory.test.mjs tests/unit/exit-frame.test.mjs
npm run test:smoke -- --grep '@quick|touch garden releases'
```

Compare the same named milestones in samples.json and marks.json. The region samples
measure the heap of the **whole loaded world** at different viewpoints. They cannot
be added together or attributed to a single region. Compare the room, doorway and
settled outdoor captures as well as the title, allowing for moving pets, light and
wind. Check real iPhone Safari and Home Screen cold launches separately, including
immediate Continue, walking, rapid exits, re-entry and a longer traversal. Browser
emulation cannot determine iOS process limits or reproduce the phone's GPU accounting.
