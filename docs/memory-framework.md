# Mobile startup and shared memory management

[Shared frameworks](README.md) · [Project instructions](../AGENTS.md)

## Memory checklist

Apply this checklist to new features and changes on every target. Preserve the
approved artwork, animation timing, controls, simulation and saves. If a budget
fails, trace the allocation or lifetime responsible. Keep quality and limits intact.

| Milestone | Phases | What to do |
| --- | --- | --- |
| **A** | 0–2 | Record a baseline with a repeatable save and route. Assign each resource an [owner](#ownership). Stage [startup](#startup-sequence) and reveal each view only when its first frame is ready. |
| **B** | 3–4 | Reuse [shared builders and immutable data](#sharing-geometry-and-materials). Keep poses and other mutable state private. [Release resources](#releasing-resources) when the last owner finishes. |
| **C** | 5–8 | Manage [regions, characters, wildlife and effects](#memory-during-play) together. Trim scratch data and expired caches first. Retire only eligible hidden graphics buffers. Keep full detail available and gameplay running. |
| **D** | 9–10 | Run the [production checks](#regression-checks), compare memory and matched views, and test interactions on return. Record the device, results and any untested cases. [Update the shared guides](#adding-or-changing-content) when rules change. |

For a new outfit, for example, share its immutable geometry, keep the pose on
the wearer and release private attachments on replacement. Run `startup` and
`lifecycle` and compare the original outfit after switching back.

The [browser budgets](#budgets-and-comparisons) apply to the measured web
profile. On other targets use the same scenarios and the target's profiler.
Report [device checks](#device-validation) separately from emulation.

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

[Body mesh preparation](../src/memory/bodyMesh.js) sizes temporary output for
12,288 triangles through resolution 44 and 32,768 through 80. These are starting
capacities only. A larger body repeats triangulation from the same sampled field
with room for every triangle. Keep the field resolution unchanged. The two
pooled position and normal pairs use 1.69 MiB total, down from 12.36 MiB.
Scale the scratch positions in place, then use `weld` at the original 1e-6
tolerance. The final mesh must never refer to storage reused by the next bake.

The [static batch builder](../src/memory/staticBatch.js) keeps source indices during
initial mobile preparation. It copies and transforms positions and normals, and
preserves colors and hair flags. A mixed batch gives flat parts sequential indices.
The merged mesh owns its arrays. Do not weld seams or share transformed arrays
between instances. The unit test expands the result and checks every attribute
against the original triangle stream.

## Sharing geometry and materials

- The [prop kit](../src/props/kit.js) keeps one template per recipe and options
  in the world. Give each placement its own transform. For newly merged, static
  painted geometry, [indexPaintedBatch](../src/memory/paintedBatch.js) replaces
  duplicate vertices with indices only when storage shrinks. Every float in all
  attributes must match bit for bit. The original draw order, hard edges, UVs,
  colours, triangle count and [orbit cutoff](../src/world/orbitDetail.js) survive.
  Dynamic, grouped, morphing and already indexed inputs are ineligible.
  The [old stone ruins](../src/world/lookoutRuins.js) of the forest, the lake and the Peak use it too.
- [Trees and plants](../src/art/vegetation/shared.js) can share individual
  identical attributes between the colour and outline geometries. Keep both
  objects together for their entire lifetime. Wind, seasonal masks and ink
  remain part of the material choice. Keep separate variants when they differ.
- [Kit props](../src/props/kit.js) whose body and ink are only drawn, moved and
  freed together can lend the body's vertices to the ink: `composeStatic`, or an
  id prefix in `PAIRED` (houses, market props, letterboxes, washing lines, the windmill,
  still cottage furniture). Residency keeps both layers once they share. A body with moving
  leaves lends its ink the `hinge` attribute too, or the ink stays behind.
- [The cottage batch](../src/home/kit.jsx) merges furniture bodies and their ink with
  `mergeWithInk`: the ink is an index into the merged body, and only ink that has no
  body in the batch keeps its own vertices, at the end. Outlines look the same.
- [Repeated props](../src/props/instances.js) such as street lamps draw as
  instances of one build.
- [Village pennant poles](../src/world/Square.jsx) use one instanced draw per
  string. The flags still deform independently. Clock-driven glows share by base
  colour. Keep water materials with different currents, centres or boat uniforms
  separate. Reuse kit finishes for wood, stone and printed fabric.
- [Character batches](../src/characters/rig/costume.js) borrow unchanged parts
  and own the merged result. Clone before sculpting. Expand a piece before a
  warp that recomputes per-face normals. [Cel finishes](../src/art/chibi/surface.js)
  share by source material, role and finish. Rig pose, adaptive ink, faces and
  skeletons have their own lifetimes.

## Releasing resources

The root calls `memory.disposeWorld()` on teardown. Entering a house, hiding
the tab and switching cameras keep world assets alive. Release short-lived
resources with the component or operation that created them.

- A replacement rig frees its predecessor's bone texture. Detach old
  [costume references](../src/characters/rig/lifetime.js) when a portal closes.
- [Season patches](../src/art/season/patch.js) retain a material classification
  instead of a mesh hierarchy. Restore the previous shader on disposal, cancel
  warm-up timers on teardown and release the temporary render target.
- [Harbour batches](../src/world/harbourResources.js) release their own geometry,
  cloth, particles and instance buffers. Keep borrowed kit materials and fire
  quads alive. The [world renderer](../src/memory/renderWorld.js) owns its
  postprocessing passes and disposes them with the scene.
- [Photo capture](../src/ui/photo/capture.js) settles a superseded or cancelled
  shutter request, frees temporary canvas backing stores after encoding and
  revokes the download URL. Saved album entries remain user-owned.

## Memory during play

### Phase 5 · Regions

[Regions](../src/memory/regions.js) overlap so crossing a boundary never reloads
the world. Home, village, agriculture, mountain, meadow, forest, lakeside and
harbour use four states. Position determines the active areas. Direction, speed,
destination, camera, train travel and sailing can prepare other areas ahead.
Distant areas keep hidden buffers twice as long as dormant areas. A different
threshold on the way back prevents churn at a boundary.

[Residency](../src/memory/residency.js) checks all current users of each
[registered geometry](../src/memory/visual.js) after visibility updates.
Tag a stationary parent with `userData.memoryRegion` or a moving villager with
`userData.memoryActor`. Call `visualGeometry` on the finished geometry.
Only opt in independently owned static attributes. Visible users, instanced
meshes, unscoped users and borrowed attributes veto retirement. The manager
does not change visibility. It skips camera overviews, active photos and door
transitions. [Orbit indices](../src/world/orbitDetail.js) expire separately,
leaving the close mesh's attributes intact.

### Phase 6 · People and wildlife

For species and ownership details, see the [animal framework](animals.md) and [animal directory](animal-directory.md).

Track a villager at their current position. Keep schedules, navigation,
collisions, quests, relationships, interactions and saves independent from
graphics storage. [Costumes](../src/characters/rig/costume.js) share immutable
data when possible. Keep pose and expression data private. The
[millers](../src/characters/villagers/millPose.js) store the changing parts of
their aprons separately. [Wildlife templates](../src/memory/wildlife.js)
share geometry across matching animals, each with its own animated pivots.
The world releases the templates at teardown. Each pet keeps its own rig.

### Phase 7 · Rendering and effects

The world uses one multisampled half-float scene target and composites directly
to the screen. The current colour effects do not read depth. Revisit this
assumption before adding a depth-reading effect or another full-screen pass.
Preserve the layout-based scene sizing and the existing shadow map. Reuse
touch day and night shaders and shrink unused bloom targets at dawn.
[Effect data](../src/memory/effects.js) shares immutable patterns. Each
[mist and mote site](../src/world/keeperParticles.js) sets its own uniforms
before every draw. Keep site-specific water, wind and weather state separate.

### Phase 8 · Adaptive scheduling

[Pressure policy](../src/memory/pressure.js) uses soft thresholds for tracked
geometry uploads only (64 MiB on touch, 192 MiB on desktop). They are scheduling
choices, not estimates of the browser's limit. Builders register `memory.onTrim`
handlers for scratch storage and expired caches. These run in that order before
the first retirement pass and periodically thereafter. Backgrounding also
trims caches. Resume resets timers so time away cannot trigger mass eviction.

The manager releases only eligible hidden graphics buffers, in bounded batches.
Original CPU arrays stay available for immediate upload on a real draw. When
there is headroom, prepare previously released attributes ahead of a visit.
Slow frames or pressure pause this optional work. Repeated trips can trade
lower retained memory for additional uploads. Check frame pacing on hardware.

### Travel and vegetation

The [residency queue](../src/memory/residency.js) ranks previously released
geometry by placement along the route and any tap destination. The next
rail stop has priority among eligible regions. The lake stop maps to lakeside.
Use movement between scans because the seated player's stride is zero.
Ignore large jumps, long gaps and suspended motion. Keep visibility, alias
checks and first draws independent of prediction. Each scan still offers
at most one upload on touch or four on desktop. Reserve their combined size
within the existing pressure threshold. Keep unscoped assets protected.

The [forest pass](../src/world/forestVisibility.js) rejects a whole batch
only when its padded bounds miss the camera. Retain individual tests for
intersecting batches. Reuse results only for identical viewing transforms,
core radius and compatible detail state. Rebuild shared medium draws every
pass. The [instance writer](../src/world/vegetationUpdates.js) keeps one
range of changed components, including pending swaps and tree leans.
Every writer sharing an attribute must include its changed slots until
Three consumes the range. Keep shadow casters, close ink and wind unchanged.

Run `node --test tests/unit/{approach,residency,forest-reuse,forest-visibility,vegetation-updates}.test.mjs`.
Check turns, travel, pressure, forest re-entry, leaning trees and
[water rendering](water-interactions.md#water-rendering). Compare actual WebGL
updates separately from queue selection when the policy pauses uploads.

## Startup sequence

The [inline title](../src/title/boot.js) shows the [styled sky and real progress](../src/title/title.css)
before starting the cottage. The [driver](../src/title/driver.js) launches the worker before
generating the paper texture. Vite preloads its small helper modules in the iframe. Once the
[worker](../src/title/garden.worker.js) has imported the scene, low-priority world preloads
can overlap the first draw. Data Saver skips these speculative downloads. The world entry
still waits for the interactive cottage or a confirmed fallback.

The worker requests WebGL2 on the transferred canvas during scene import. The
[context settings](../src/title/context.js) match the local renderer. Three reuses
the same context, which is released with the worker. Standalone launches keep
the title drawing buffer between idle frames. This setting never applies to
the world. Resume and resize request a fresh draw. Keep the worker through
a cached page hide. On a worker failure, stop it before one local attempt,
including after the first frame. Keep the existing iframe, progress and world
startup promise. Never start the game a second time. Test live recovery and
touch after resume in the [mobile title checks](../tests/smoke/title-targets.mobile.spec.js).

The [garden scheduler](../src/title/idleFrames.js) polls a WebGL fence without
blocking. During loading, wait for the previous draw to finish before submitting
another idle frame. Measure its latency separately from planned pauses. On touch, CSS moves the live
island and effects from the first interactive frame, including during world
construction and shader preparation. Desktop uses the same float under load.
Check for recovery at bounded intervals without requiring input. A tap, resize
or resume clears the idle delay. Keep the entire tap reaction on the normal
animation path so a late fence cannot suppress all but its first pose.
Check real watercolour passes during a stalled load in the
[title test](../tests/smoke/title-loading.spec.js).

The [title yard](../src/title/yard.js)
opts into `Builder`'s `keepIndices` for the cottage and trees. It paints transformed
copies, retaining indices through the body and ink batches. Parts without normals
and patterned surfaces use the original face and UV preparation. Leave editable
game props on the default path. The [island base](../src/title/scene.jsx) reuses
one rock and one shrub source shape. Both are private to the title. Verify the
triangle stream with [painted batch tests](../tests/unit/painted-batch.test.mjs).

The title gives a silent driver and worker eight seconds each, scene import 16 seconds and
the first draw 20 seconds, all within a 25-second foreground deadline. Suspending the page
pauses recovery and resuming gives the outstanding step fresh time. An unavailable worker
or early failure gets one local attempt within the same deadline. On timeout, remove the
iframe and continue with the sky and meter. Dispose late connections. Start and Continue
still depend on the real game gates below.

For a cold launch, compare the first paint with `tp:title-visible` (the first title render
opportunity), `tp:garden-interactive` or `tp:garden-fallback`, `tp:world-start` and
`window.__loadMarks.ready`. Measure iOS Home Screen launch images separately. Verify
the [driver and failure paths](../tests/smoke/title-loading.spec.js) and
[portrait and touch behaviour](../tests/smoke/title-targets.mobile.spec.js) with a production build.

1. [App](../src/App.jsx) snapshots the start location and device. The
   [scheduler](../src/memory/scheduler.js) selects staged preparation on ordinary
   touch starts in the current-world house. Desktop, explicit outdoor or placed
   starts, legacy worlds and special views retain their gates. Explicit
   `?fastboot` selects the existing test path. `?fastboot=0` keeps the full cast gate.
2. Load the real interactive title. Prepare the room, player, cat and activities.
   Build the final shoreline terrain once on the staged path, without the temporary
   coarse mesh. Limit parallel shader preparation on this path. Keep the first-frame
   and critical readiness gates including the dog, shores, vegetation and game systems.
   Once they commit, tag the room and player for camera layer 5 and wait for their
   composed frame. This covers late mounts before the periodic room traversal.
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

## Mobile walking benchmark

Serve each production build separately. Run the same [walking script](../tests/perf/walking.mjs)
against both, with the same browser, frame count and host load. This optional diagnostic leaves
the existing startup, render budgets, smoke coverage and memory limits unchanged.

```sh
node tests/perf/walking.mjs http://127.0.0.1:4173/ --out before.json
node tests/perf/walking.mjs http://127.0.0.1:4174/ --out after.json
```

The touch profile waits for terrain, shore, the full villager queue and a live outdoor frame.
It uses a disposable daytime session. Each leg starts at its review position, allows 12 frames
for the camera, then drives normal forward and right inputs with collisions enabled. The five
legs cover Home, Rice Terraces, Birch Grove, Camphor Forest and Harbour. Repositioning is
outside the sample. Compare movement and draw counts as well as timing. Use `--frames 180`
for 180 frames per leg (the default). A page error, lost context, missing frame, empty render
or stationary leg invalidates the run.

Add `--revisit` to both runs to append Forest, Grove and Forest again. The same
settling period applies to every leg. During measured frames the script also
records each synchronous `navRoute` call, including obstacle selection. Inspect
`routing.slowest` and the matching raw `paths` alongside field work and frame
times. These durations are already included in the frame. The hook records
only the mover category, obstacle and waypoint counts and elapsed milliseconds.
The router keeps at most 1 MiB of projection data per search and discards it
when the search returns. Check [route parity](blocking-framework.md#route-calculations)
before interpreting a speedup.

- Compare the median, 95th and 99th percentiles, worst frame and counts over 50 ms.
  `busyMs` measures the mobile world update and submission. `frameMs` covers intervals
  between rendered animation callbacks. SwiftShader timings describe the test host only.
- With `--cpu`, the browser suppresses WebGL draws and replays animation timestamps in
  1/30 second steps during movement. Use this to isolate CPU changes on software GL.
  It still runs the simulation and scene traversal. It cannot measure FPS or visual quality.
- `peakHeapMiB` samples the page heap during movement. `beforeMiB` and `afterMiB`
  are collected heap sizes outside the timed section. These exclude native and GPU memory.
  Repeat runs, alternate the order, and inspect raw rows for rare pauses. Check full renders
  separately and confirm frame pacing on Safari and the installed app before making device claims.

The horizon pass rebuilds its rigid mesh list and scene-wide ink list together. Preserve the
original list order, layer ownership, rebuild triggers and fading. A residency scan checks
shared geometry attributes once per scan, while evaluating every placement before retiring
anything. Its weak records do not own meshes. Recheck aliases after attribute and outfit changes.

### Walking through gathering areas

The [field pass](../src/collections/fieldPass.js) rejects distant spots before running
calendar checks. The existing 4.6-unit display and 5.1-unit release distances still
apply. In the margin, an approaching player can trigger idle preparation of an
eligible item after the world and villagers are ready. The [model bank](../src/collections/fieldArt.js)
prepares the item and base separately. If there is no idle time, borrowing completes
the model immediately. Each placement has its own pose, animation and pickup state.
The bank parks at most two unused templates with a combined geometry budget of
1,152 KiB for up to 2.5 seconds of active play. Expiry, memory trimming and
teardown release unused resources. The prop kit owns its original eight studies.
Only an actual placement can create those studies. The bank counts only its
own geometry in the spare budget and the number of bytes it releases.

The walking report records field preparation and borrowing separately on frames
with activity. A cold borrow builds at least one part during the game update.
Preparation may run between frames, so also inspect rendered intervals and heap
usage. Older builds do not emit these events. A missing field report is no evidence
of zero builds. At Birch Grove check the lotus, reeds and fossil shell as they come
into range. Run `node --test tests/unit/field-streaming.test.mjs tests/unit/walking.test.mjs`
for buffer equivalence, loan cleanup and measurements.

### Static scenery and shadows

[Keeper’s Court](../src/world/keeperBatches.js) instances repeated opaque parts only
while all source layers, geometry and lighting agree. The dressing owns the instance
buffers, and the original meshes still own their geometry, materials and independent
ink. [Rice plants](../src/world/RiceCrop.jsx) reuse fixed row transforms between
growth updates. Compare the gate, lanterns, guardians and shrine from near and far,
then check the terraces across a harvest. Verify [static shadow ranges](outdoor-lighting.md)
from the walking camera and in overview. Run
`node --test tests/unit/keeper-batches.test.mjs tests/unit/shadow-ranges.test.mjs`.

## Regression checks

The [memory runner](../tests/perf/memory-check.mjs) exercises the production
game with Chromium, SwiftShader and an iPhone 13 touch profile. Each suite
opens a fresh browser and disposable save. Use a local preview. The
[CI guide](ci-architecture.md) covers the job matrix and artifacts.

```sh
npm run build
npx vite preview --port 4173 --strictPort
# In another terminal
npm run perf:memory -- http://localhost:4173/ --suite startup
npm run perf:memory -- http://localhost:4173/ --suite journey
npm run perf:memory -- http://localhost:4173/ --suite regions
npm run perf:memory -- http://localhost:4173/ --suite lifecycle
```

| Run | Checks |
| --- | --- |
| [PR and main browser checks](ci-architecture.md#which-changes-need-a-browser), overnight and manual runs | `startup` waits for the real Continue button, taps once, verifies the title release, room reveal and first exit, then checks the fully prepared outdoor world. |
| Overnight and manual | `journey` repeats startup, enters and exits twice more, samples eleven island views, turns the camera, enters orbit, resumes follow, rides the bike, boards and exits the train, changes the weather and time, crosses a seasonal boundary and tests pause and resume. |
| Overnight and manual | `regions` tracks WebGL storage while revisiting five areas. It compares two village and cottage views with the same camera, lighting and fixed pixel ratio. |
| Overnight and manual | `lifecycle` compares four indoor returns after twelve wardrobe changes, four photos and four skiff trips. Increase `--laps` for a longer soak. |

The [journey](../tests/perf/memory-journey.mjs) uses the real movement and
travel controllers. It places the player at waypoints and advances the
train schedule to avoid waiting for a full route. It respects the current
summer-only setting. The visibility simulation sends browser events and checks
that rendering pauses, caches trim and controls resume. It cannot suspend the
iOS process. [Browser checks](../tests/perf/memory-browser.mjs) fail on page
errors, a second navigation, a lost world context or an incomplete frame.
During an early exit they watch for on-screen villagers still waiting for
models. At settled checkpoints all 26 villagers must have a rig, geometry
and material. Inspect individual costume parts and brief transitions on the phone.

### Budgets and comparisons

The [limits and C measurements](../tests/perf/memory-budget.json) and
[evaluation](../tests/perf/memory-policy.mjs) are separate from runtime memory
management. No budget changes the game. The existing [render limits](../tests/perf/budget.json)
still check draw calls, triangles and startup gzip independently.

| Counter | Limit | How to interpret it |
| --- | ---: | --- |
| Kept at Continue (`retainedReadyMiB`) | 345 MiB | Set on 25 December 2026 (KT). Read at 100% after a forced collection. The startup job taps immediately in its first load, so it takes this reading from a second cold load. |
| Kept outside (`settledMiB`) | 445 MiB | Set on 25 December 2026 (KT). Read after a forced collection, once all villagers are prepared. |
| Kept in longer play (`keptMiB`) | 515 MiB | Highest collected reading in `regions` and `lifecycle`. The number carries over from the old gameplay limit. |
| Sampled peak heap | 600 MiB | Maximum across boot marks, checkpoints and a 250 ms page sampler. Long frames can hide short spikes. |
| Scene and villager geometry | 265 and 78 MiB | 264.53 on 25 December 2026, so new scenery has to save its own room first. Compare with C's roughly 251 and 74 MiB. Villagers are part of the scene total. Raised from 260 on 21 December 2026 (KT) for the north wood: 259.0 before, 261.6 after. |
| Live WebGL buffer peak | 160 MiB | C measured 137.10 MiB over two laps. Cumulative uploads are reported separately. |
| Retained heap and geometry spread | 8 and 1 MiB | Compare the largest and smallest equivalent indoor returns. The first return includes the full route. |
| Extra wardrobe textures | 0 | Each group of three changes returns to the initial outfit. |

`startupMiB` (at Continue) and `gameplayMiB` (highest later checkpoint) are read before collection. They are reported
without a limit of their own, and `peakMiB` still bounds them. Both include temporary memory that the browser has not
cleared yet, so they depend on when it last cleaned up.
For a spike, compare the sampler's `peakMs` in `health.json` with the timeline
in `marks.json` and the values in `samples.json`. A boot mark or checkpoint
between sampler ticks can also supply the reported maximum.

Compare like-for-like rows in `memory-results/<suite>/summary.md` and
`summary.json`. The default changes use the recorded C measurements.
A dash indicates no matching historical number. Use `--baseline <path>`
with a passing summary from the same suite for a previous-run comparison.
This changes the reported differences only. Keep evidence outside the next
output directory. The legacy measurement commands below are diagnostic
and do not change CI thresholds.

### Limits on kept memory and a lighter ground build · 25 December 2026

The startup check failed after #256 with 443.58 MiB at Continue. The same commit had read 379.56 minutes before.
Across 52 CI runs since 23 December that reading ranged from 324 to 476 MiB with no upward trend, while the collected
reading outside stayed between 424 and 429. The limits now apply to collected readings (table above).

The ground build left the most temporary memory. `refine` ([groundGeo.js](../src/world/groundGeo.js)) and `chunkGround`
([spatialChunks.js](../src/world/spatialChunks.js)) kept growing lists and maps with a key per edge or vertex. They now
use sized arrays, and the seed mesh uses `weld`. Positions, normals, colours, bank data and indices match bit for bit
in all 24 pieces of the running game. In Node, with a sampling profiler (which leaves out the contents of typed arrays):

| Building the fine ground once | Before | After |
| --- | ---: | ---: |
| JavaScript objects allocated | 589 MiB | 265 MiB |
| Still there after quick clean-ups | 81 MiB | 4 MiB |

### Welding without text keys · 23 December 2026

`Builder.geos()` welds plants and trees with `weld` ([paintedBatch.js](../src/memory/paintedBatch.js)) in place of
three's `mergeVertices`, which writes a text key for every vertex. The geometry is identical bit for bit. In Node,
building the trees went from 107 to 57 MiB of short-lived allocations. The meadow animals' painter also reads each
colour's text once. This made room for the climbing trees, whose build had pushed the uncollected gameplay reading
over its limit while the collected reading stayed level.

### Visual review

[Visual checks](../tests/perf/memory-visual.mjs) read the finished game canvas
before the browser discards it, excluding the HUD. Inspect the before, after
and red difference images in the region artifacts. Compare the player, roof,
market stalls, vegetation, shadows and ink edges. Local movement is expected.
The two visits must match camera and lens matrices, heading, position, time,
season and weather. The check also measures the player area separately.
Run with `--reference-dir <older-regions-output>` for an additional
comparison to another build's actual captures.

The checked-in [cottage reference](../tests/perf/visual/home.json) captures
tile colours and roof edge contrast so a persistent change on both visits can
still fail. Review the full images before accepting an intentional art change.
KT's reworked letterbox and yard became the reference on 26 December 2026.
The runner writes a separate candidate and never updates the reference. A
passing comparison cannot prove every animation or lighting condition is identical.

### Device validation

For each release candidate record the commit, iPhone model, iOS version,
launch mode and observations. Repeat separately in Safari and the installed app.

1. Close the game, launch with an existing save and tap Continue immediately.
   Repeat with a short pause at 100%. Check for a reload, missing controls
   or a blank frame.
2. Move immediately, leave the house, re-enter and exit again. Check the
   first visible outdoor frame and note any pause, missing model or pop-in.
3. Rotate, use orbit and travel across the island. Try a conversation,
   gathering, the bicycle, train and skiff. Revisit the same areas, including
   during lighting changes. Look for missing effects and unexpected resets.
4. Background and resume during an extended session. Check progress, controls
   and the ability to save and reload. Record any termination separately.

Aim for a total footprint below 1 GiB where device profiling is available.
Heap, scene and graphics counters overlap and must never be summed. The
browser cannot confirm this goal or the operating system's termination limit.

## Adding or changing content

Start at the [framework index](README.md). Follow the
[builder guide](world-asset-framework.md) and [character guide](characters/README.md).
Reuse shared constructors, identify the owner of every allocation and test
cleanup when switching away and returning. Add representative coverage for
new resource types. If a check fails, locate the retained data or visual
change and fix its cause. Preserve the artwork, movement rules and simulation.

## Measurement and verification

Use `?memory` on a test build and call `window.__memorySnapshot()` for the last
96 completed startup stages, including time in milliseconds, managed entry count
and optional heap bytes. [Monitor](../src/memory/monitor.js) stores numbers and
names only. Missing counters appear as null. There is no polling or remote reporting
in normal play. The entry count covers managed resources only.

Serve each production build separately and use the same checkout of the
[comparison script](../tests/perf/mobile-memory.mjs) for both. Run each in a fresh
browser context. Set `PW_CHROMIUM` to select a local Chromium executable if needed.
Use `MEMORY_VIEWS=forest,lake,museum,harbour` to narrow the final sweep.

```sh
npm run build
npx vite preview --port 4173
# In a second terminal
node tests/perf/mobile-memory.mjs http://127.0.0.1:4173/ screenshots/memory
node tests/perf/region-memory.mjs http://127.0.0.1:4173/ screenshots/regions
node tests/perf/memory-lifecycle.mjs http://127.0.0.1:4173/ screenshots/lifecycle
node --test tests/unit/{residency,actor-resources,wildlife-memory,render-memory,effect-memory,bake-cache}.test.mjs
node --test tests/unit/memory.test.mjs tests/unit/exit-frame.test.mjs
node --test tests/unit/{painted-batch,vegetation-memory,character-memory,world-fx-lifetime,photo-lifecycle}.test.mjs
npm run test:smoke -- --grep '@quick|touch garden releases'
```

Compare the same named milestones in samples.json and marks.json. The region samples
measure the heap of the **whole loaded world** at different viewpoints. They cannot
be added together or attributed to a single region. Compare the room, doorway and
settled outdoor captures as well as the title, allowing for moving pets, light and
wind. Check real iPhone Safari and Home Screen cold launches separately, including
immediate Continue, walking, rapid exits, re-entry and a longer traversal. Browser
emulation cannot determine iOS process limits or reproduce the phone's GPU accounting.

With `?memory`, inspect `window.__residencySnapshot()` for region states, policy,
estimated bytes, releases and completed warm-ups. The [region test](../tests/perf/region-memory.mjs)
independently tracks WebGL buffer allocations, overwrites and explicit deletes.
It uses automatic entry, exits the cottage, visits five waypoints twice, then
re-enters. It places the player directly and waits for rendered frames at each
waypoint. Compare matching checkpoints with all 26 villagers prepared.
Use `REGION_FRAMES` and `MEMORY_LAPS` to extend the run.

The [lifecycle test](../tests/perf/memory-lifecycle.mjs) starts indoors after
automatic entry with a fresh temporary save. Each lap changes outfits three
times, takes and removes a test photo, exits, visits the meadow and forest,
boards the skiff, casts off, docks and returns home. The harness places the
player and advances the production boat controller in fixed steps. It forces
collection only at the final indoor checkpoint of each lap. Compare equivalent
checkpoints in `summary.json` and inspect `samples.json` for individual steps.
Use `MEMORY_LAPS=4` for a longer run. When reproducing the older build's known
wardrobe leak, set `MEMORY_BASELINE=1` to record its texture deltas without
failing the wardrobe assertion. Geometry and heap checks still run.

## Milestone D verification

The checks use the unchanged Milestone C production game at `952ba9b`.
The new startup and journey references were recorded in separate cold
Chromium 158 sessions with SwiftShader and an iPhone 13 touch profile.
The page heap at Continue was 336.97 MiB for the immediate tap and
280.94 MiB for the journey. Both readings precede any forced collection.
The journey also samples after collection and takes screenshots before
the tap and exit. Compare future runs to the same suite. The difference
between these runs reflects scheduling and collection variability.

Across two region laps the peak tracked WebGL buffers were 136.02 MiB.
The village and cottage comparisons flagged 1.76% and 1.05% of pixels
respectively as changed. Both passed with the player visible. Four
returns home measured 401.13, 401.89, 402.17 and 402.91 MiB after
collection. Backing storage for the scene stayed at 251.34 MiB. The
renderer picked up one texture and five programs between the first two
returns. Counts held steady on the next two. Each group of three outfit
changes had zero net texture growth. These observations cover a short
test and do not establish long-term stability on iOS.

### Lists that outlive their meshes

`HorizonCull` lists the scene's meshes and rebuilds the lists every 240 frames. On 28 December 2026 heap snapshots
showed those lists still holding an outfit she had already taken off (about 2.5 MiB). Whether an indoor return was
read before or after the refresh moved `heapGrowthMiB` by that much, before and after the conversation voices.
`Character` now calls `meshesReleased()` in `src/hull.js` when it rebuilds its meshes, and the next pass renews the
lists. Three lifecycle runs then grew by 3.1 to 5.0 MiB, against 4.9 and 6.6 MiB before.

Outdoor props that unmount, such as finds and stall goods, can still stay listed until the next refresh (about
2 MiB, up to 240 frames). Checking every listed mesh on each pass would cost more than it saves.

## Milestone C measurements

The baseline is Milestone B on main (`fb5dfe7`). Both production builds ran
in fresh Chromium contexts with an iPhone 13 touch profile, daytime lighting
and SwiftShader. All figures below are MiB. They describe separate counters
with overlapping coverage. Never add them to estimate total memory.

### Two laps of the island

The region test collects garbage before each sample. Both runs completed
one page navigation with all 26 models, no page errors and no WebGL context
loss. The first indoor frame sampled in each run had 167 draw calls and
941,181 triangles. Compare the same rows only.

| Measurement | B | C |
| --- | ---: | ---: |
| Page heap indoors before exiting | 418.33 | 378.90 |
| Page heap after returning indoors | 425.53 | 385.27 |
| Villager geometry before exiting | 80.30 | 73.52 |
| Scene geometry including villagers before exiting | 261.18 | 250.86 |
| WebGL buffers before exiting | 103.25 | 103.22 |
| WebGL buffers after returning indoors | 158.41 | 137.10 |
| Peak live WebGL buffers over both laps | 158.41 | 137.10 |

C trimmed 17.48 MiB of builder scratch. The region manager released
309 hidden geometry uploads, including 86 for moving actors. The trade-off
was more upload work on revisits. Across both laps WebGL allocated
239.05 MiB cumulatively and freed 101.95 MiB on C, compared with
158.41 MiB allocated and zero explicit frees on B. These cumulative
numbers include repeat uploads and are separate from the live totals.
Slow software-rendered frames paused speculative uploads in this run.
Actual phone timing will change how long hidden buffers stay resident.

The probe counts stores on the world context through `bufferData` and
`deleteBuffer`. It excludes textures, render targets, driver overhead and
the time the GPU takes to release memory. These results do not measure iOS
process memory, frame pacing or a safe limit for Safari.

### Repeated play

Compare the first three indoor checkpoints of the B verification below with
the three C checkpoints after garbage collection. Each lap ends with the
player in denim, ashore and out of photo mode, with all 26 villagers present.

| Retained at home | B | C |
| --- | ---: | ---: |
| Page heap after lap 1 | 440.57 | 402.39 |
| Page heap after lap 2 | 442.61 | 402.47 |
| Page heap after lap 3 | 441.94 | 402.54 |
| Scene geometry on each return | 261.99 | 251.34 |

Nine outfit changes produced zero net texture growth in their own checks.
Across the entire C route the renderer still picked up two textures and ten
programs between laps one and three. Its geometry count varied from 786 to
833 at home as buffers were released and uploaded. The 0.15 MiB increase in
retained heap is a short-run observation. Test longer sessions on the phone.

## Milestone B measurements

The paired production runs used Milestone A on main (`3f76fdc`) as the baseline,
Chromium's iPhone 13 touch profile and SwiftShader. All sizes are MiB. The
normal startup comparison used the same save and daytime setting, one Continue
tap, and automatic garbage collection. Timing and collection vary between runs.

| Page JavaScript heap | A | B | Saved |
| --- | ---: | ---: | ---: |
| Highest sampled startup stage through reveal | 645 | 422 | 223 |
| Continue enabled at 100% | 585 | 402 | 183 |
| First room sample after title removal | 596 | 305 | 291 |
| Outside with all 26 villagers prepared | 872 | 460 | 412 |
| First re-entry | 829 | 438 | 391 |
| First repeat exit | 830 | 442 | 388 |
| Second re-entry | 835 | 442 | 393 |
| Second repeat exit | 833 | 443 | 390 |

At the first exit A had 17 prepared villagers and B had 19. The table uses
the next fully loaded outdoor checkpoint. Both room reveals had 167 draw calls
and 941,181 triangles. The heap values exclude other processes, workers and GPU
allocations. These measurements establish neither an iOS budget nor a change
in transition smoothness.

| Distinct scene buffers with 26 villagers | A | B | Saved |
| --- | ---: | ---: | ---: |
| Villagers | 158.00 | 80.30 | 77.70 |
| Whole scene including villagers | 609.44 | 261.18 | 348.26 |

Count each backing store once across index, attribute and instance data. These
figures overlap the page heap. Keep the rows and the two tables separate.

The repeated-play comparison used a second pair of fresh contexts. All three
laps ended indoors in denim, ashore and out of photo mode with 26 villagers.

| After collection at home | A | B |
| --- | ---: | ---: |
| Heap after lap 1 | 831.68 | 440.66 |
| Heap after lap 2 | 833.46 | 441.51 |
| Heap after lap 3 | 833.96 | 441.83 |
| Scene buffer storage on every return | 610.25 | 261.99 |

Nine wardrobe changes added nine renderer textures on A and zero on B. This
counts the difference immediately before and after each group of changes.
Across the wider route, B's renderer still uploaded one more texture and five
more programs between laps one and three. The 1.17 MiB heap increase over
those laps is a short-run observation. Check longer sessions separately.

A four-lap verification after the final plant and lighting teardown changes
retained 440.57, 442.61, 441.94 and 442.88 MiB at home. Scene buffers stayed
at 261.99 MiB and all 12 outfit changes had zero net texture growth. Overall
texture counts were 26, 28, 28 and 28. Renderer geometry counts rose from
874 to 893 and program counts from 234 to 245. These counts include first
use of assets along the route. A longer run is needed to establish a plateau.

Isolated SwiftShader renders of a cottage, Fuku's seed stall, a harbour loading
stage, a potted plant, a gingham bed, a Keeper column fixture and the pier
were identical for the full, colour-only and ink-only passes. The 21 comparisons
cover these fixtures. Live scenes include moving pets, people and foliage.

## Milestone A measurements

Main `f1f7148` and the Milestone A production build used Chromium with the iPhone 13
touch profile, SwiftShader, precise memory counters and the same fresh save at
daytime. Both ran the interactive title, one Continue tap and the game’s door
transition, then two further trips through the door. Neither used fastboot or
forced garbage collection. The benchmark records the main page’s JavaScript heap
in MiB. These single-run readings vary with collection and scheduling.

| Checkpoint | Main | Milestone A | Saved |
| --- | ---: | ---: | ---: |
| Highest sampled startup stage through reveal | 950 | 645 | 305 |
| Continue enabled at 100% | 944 | 585 | 359 |
| First room sample after title removal | 935 | 596 | 339 |
| First exit complete | 932 | 805 | 127 |
| Outside with all 26 villagers prepared | 934 | 872 | 62 |
| First re-entry | 938 | 829 | 109 |
| First repeat exit | 943 | 830 | 113 |
| Second re-entry | 939 | 835 | 104 |
| Second repeat exit | 940 | 833 | 107 |

The first exit had 17 committed models on the branch and 26 on main. Use the next
row for a fully loaded comparison. Both room reveals had 167 draw calls and
941,181 triangles. Inspect moving pets and people separately from static details.
The sampled maximum can miss brief spikes. Worker, browser, driver and GPU memory
are outside these counters. The comparison does not establish a safe iOS limit,
frame rate or the cause of any particular Safari reload.

### Fully populated world

A second main run repeated the normal indoor Continue flow to count geometry
after all 26 models committed. The probe counts distinct backing buffers for
indices, vertex attributes and instance data once, including hidden geometry.
The villager row is part of the scene total. These numbers overlap the heap
measurements and should never be added to them.

| Geometry buffers in MiB | Main | Milestone A | Saved |
| --- | ---: | ---: | ---: |
| Villagers | 204.73 | 158.00 | 46.73 |
| Whole scene including villagers | 657.63 | 609.44 | 48.19 |

The branch reached all 11 viewpoints in one page navigation with all 26 models
prepared. Whole-page heap samples ranged from 829 to 843 MiB. The first main run
stopped after the meadow when Chromium crashed during concurrent tests. Use the
startup and door results above for the paired comparison. The supplementary main
run skipped the repeated doors and sampled the remaining viewpoints separately.
