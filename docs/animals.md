# Pets and wildlife

[Animal directory](animal-directory.md) · [Framework index](README.md) · [Character directory](characters/README.md) · [Project instructions](../AGENTS.md)

Use this guide when adding or revising an animal, its habitat or an interaction. The [directory](animal-directory.md) covers pets, wildlife, ambient animals, title visitors, encounter variants and every catchable fish. A row represents a family or role, so three ducklings can share one record and still have separate poses. Props, food, shells and recorded ambient calls are outside this roster.

## Where to start

Codex uses the root project instructions. Claude Code imports those instructions. Gemini, Cursor and GitHub Copilot point to the same instructions and framework index. In any other editor, open the root instructions and the index from the current checkout. All use this guide. Follow the same rules on desktop, mobile web and installed apps. Check the [A–D memory checklist](memory-framework.md#memory-checklist) before starting and before release.

Use [the catalogue](../src/animals/catalogue.js) for discovery and [the shared profiles](../src/animals/profiles.js) for runtime dimensions, colours and contact radii. Keep the catalogue in tooling and tests. Import only the specific runtime data or function a scene needs. This keeps descriptions, model dependencies and the full fishing table out of unrelated bundles.

For [cat tails](../src/pets/catBody.jsx), refresh the anchor and then each joint
in parent order every frame. Refresh ancestors when a joint has a different
parent. Only the fixed ring angles are shared across frames. Check both Mochi
and Kinako for the same curve, seam, normals and coat markings in motion.

The [forest contact check](../src/world/forestContact.js) uses a separate nearby
list for each ground animal. Keep its pad below the shared search margin of 0.6
units. If there is contact, run the complete push-out from the original position.
Later passes can reach scenery outside the first list. The [contact tests](../tests/unit/forest-contact.test.mjs)
cover these cases and changes to registered scenery.

## The ten phases

| Phase | What to do | Verify |
| --- | --- | --- |
| 1. Register | Give the animal a stable ID, name, habitat, implementation links, owner and check in the catalogue. Reuse the same ID across locations when the rig is shared. | Regenerate the directory. Check the new row and links. |
| 2. Model | Match a reference at gameplay scale. Define the origin, forward axis and feet, perch or waterline. Share immutable geometry and keep articulation pivots private. | Check front, profile and rear views and contact with the ground or water. |
| 3. Finish | Reuse a profile for a matching scale. Preserve coat masks, eyes, whiskers, feather tips, glow and translucent membranes. | Compare the same pose close up, at follow distance and wide. Check joins and shadows. |
| 4. Animate | Let the family rig own transforms. Use seconds for time and the family’s travel units for stride. Keep independent offsets for ears, tails, breathing, wingbeats and paddling. | Compare poses at several times and frame rates. Check takeoff, landing and return to idle. |
| 5. Schedule | Keep the existing routine, seed, priorities, cooldowns and personality. Put mutable state on the animal or its existing family controller. | Observe a normal cycle, an interruption and recovery. Check that one actor cannot reset another. |
| 6. Interact | Retain existing input prompts, proximity, facing, occupied slots and reactions. Ambient sightings stay passive. | Check the player, Pip, villagers and other wildlife. Check cancellation, repeat visits and leaving the area. |
| 7. Navigate | Use the [blocking framework](blocking-framework.md) for solid ground. Preserve habitat lanes, pads, perches, shore landings and boat clearance. | Check feet and shadows through landing and lift. Run the footprint audit for changed routes or layouts. |
| 8. Apply conditions | Read [shared encounter rules](../src/animals/encounters.js) and the habitat clock. Keep special tides, seasons, weather transitions and rare visits local to their owners. | Test both sides of each threshold, including drizzle, dawn, dusk, wet ground and the end of a visit. |
| 9. Manage resources | Follow [wildlife ownership](memory-framework.md#memory-checklist). Reuse art and release resources through their owner. Keep timers and routes alive as required by the existing simulation. | Compare call and triangle counts, run memory checks and return to previously visited regions. |
| 10. Review | Record each approved visual change here. Link the implementation, supporting code and test from the catalogue. | Run the checks below and review the matching scenes. Distinguish emulation from physical device testing. |

## Extension points

### Companions

[Pip](../src/pets/dogConfig.js), [Mochi](../src/pets/catConfig.js) and [Kinako](../src/pets/calicoConfig.js) supply separate configurations to [Quadruped](../src/pets/Quadruped.jsx). A routine writes goals and the rig blends poses. Keep the [yard](../src/pets/dogYard.js), [indoor routes](../src/pets/catNav.js), [house visits](../src/pets/houseVisit.js) and [market rail](../src/world/MarketCalico.jsx) under their current controllers. The title and photo studios may supply poses without starting another gameplay routine. Kinako and Mochi share the same recorded mews and purr with separate playback. Follow the [audio guide](living-soundscape.md) for hand contact, chase and distance checks.

The [shape samplers](../src/pets/shapeSampling.js) prepare the fixed dimensions once per
template. Preserve vertex positions, normals, indices, face projections and the shared pet
rig when optimizing the build. Only the isolated [title scene](../src/title/scene.jsx)
defers the cat template and the visiting bird until their first visit. The game and studios
prepare their own cat templates on import. A first encounter in the world must never have to
build a deferred title asset.

Use [petOutline](../src/animals/ink.js) once per shared body or head material. It uses the [human adaptive shader](../src/art/chibi/outlineStudy.js). At grazing edges the approved B preset adds 25% on the body and 20% on the head, with a 2.35× compensation cap. Use CSS height from the active renderer, independent of pixel ratio. If cloning a leg hull, preserve the render callback and upper-leg cut. Painted details and toy outlines stay separate.

#### Approved Pip running revision · 22 December 2026

Pip opts into distance-based cadence in [gait](../src/pets/gait.js) through [his profile](../src/pets/dogConfig.js). The reviewed pass peaks near 0.98 units/s and 4.4 cycles/s. Retain navigation speed, the slow walk, a bounded swing and the paw-driven torso motion in [Quadruped](../src/pets/Quadruped.jsx). Other pets retain their profiles. Check trot, gallop, fetch sprint and settling at 30, 60 and 120 fps with `node --test tests/unit/pip-run.test.mjs`.

#### Pip rest study · phases 1–4 · approved 21 December 2026

The outdoor dog and indoor visitor opt into [Pip’s rest pose](../src/pets/pipRest.js) on the shared quadruped. Keep the existing routines in charge of where he goes, his gaze and when to wake. The title sequence has its own choreography. Photo poses, rolls and rides retain their own controls. The cats use the original leg geometry.

Each participating rig owns two bendable copies of the leg geometry, one per pair, released on unmount. The coat and ink share the bent surface. The solver aligns each rounded sole with the local ground during rest. A staggered reach leads into the chin drop. A long nap adds a small shift onto one hip and a brief double paw twitch. Waking while still lying raises the head first. Existing movement or stretch goals can interrupt immediately.

The [expression controller](../src/pets/pipExpression.js) owns independent ear springs, eyelid and jaw targets, and the lag between the tail root and tip. Drive sleep from the routine, never a blink or yawn. Keep the chest, neck and tail on one respiratory phase. The coat and ink use identical vertex bends in rest coordinates. Each rig releases its private materials. Keep the painted atlas, head and tail geometry shared. These layers do not choose who Pip looks at.

Run the [expression tests](../tests/unit/pip-expression.test.mjs), the [rest tests](../tests/unit/pip-rest.test.mjs) and the kennel smoke test. Inspect the transition from sitting and standing, the paw contact at full rest and the return to following. Review the indoor mat, yard bed and open ground from both the front and side.

#### Pip movement and attention · phases 5–9 · approved 21 December 2026

The outdoor and indoor controllers share [motion inputs](../src/pets/pipMotion.js) and [idle attention](../src/pets/gaze.js). Keep them on simulation time across desktop, mobile web and installed apps. No new textures, models, listeners or timers are needed.

| Phase | What to preserve |
| --- | --- |
| 5 · Posture | Shift weight over the haunches and adjust a forepaw while sitting. Let the rest controller own the fold and chin when lying down. |
| 6 · Travel | Supply local speed, signed turn and elapsed seconds to the [gait solver](../src/pets/gait.js). Substep fast strides. Keep route selection, gate crossings and collisions in the game controllers. |
| 7 · Play | Sweep the nose between scent samples, pause digging between bursts, ease onto the back, then let the head lead the shake. |
| 8 · Interaction | Greet with a diminishing bounce, lean into a stroke and ease back out. The stick follows the muzzle. Pickup and delivery must trigger before the stopping radius. |
| 9 · Independence | No obligatory player glance on settling. Sample a reachable bearing once for 0.72–1.10 seconds, with 9–14 idle seconds between starts. A nearby step need not end a rest. Direct greetings, games, food and story cues keep their own intent. |

Run [motion checks](../tests/unit/pip-motion.test.mjs) and the animal suite. Compare the same village stop with the previous build. Check a nearby pass, departure, a sniff stop, a turn with the stick, a return to rest and a visit indoors. The measured glance share counts deliberate check-ins only. A scan may pass across the player.

#### Pip integration · phase 10

KT approved the village comparison, independent walk, play and interaction clips on 21 December 2026. Keep the same motion and attention rules on every platform. The outdoor and indoor rigs hand off through the existing visit state. When entering a visit, boat, bicycle crate or photo pose, release the previous ground gait and cached gaze. Preserve the glance cooldown. Rebuild foot targets from the rig on the next stride. Never transfer a held stick, active turn or braking impulse between rigs.

For regression checks, run `npm run test:animals` and the kennel and mobile smoke tests. Verify return to standing after a visit or ride, the first step out of rest and the absence of a compulsory player glance. Check both Safari and the installed app on a physical phone when available. Browser emulation cannot establish the device memory limit.

### Wildlife and local effects

The [meadow models](../src/meadow/meadowWildlife.js) author in thousandths with +Y up and +Z forward. The sheep and squirrel builders apply their own final scale. For example, the [squirrel](../src/world/forestSquirrel.js) borrows small mammal ink and clones a [world template](../src/memory/wildlife.js). Its acorn pose and trunk escape stay private. Supply private materials to the template owner once. Leave common toon and shadow materials with the prop kit.

#### Rabbits · 24 December 2026

KT picked **B, medium**, from side-by-side clips of the old motion, A calm, B medium and C lively, together with the new
habits. [rabbitMotion.js](../src/meadow/rabbitMotion.js) moves every rabbit in the meadow and the forest.

- `walk()` slides the ground point `a.n`, which routes, spacing and blockers use. The drawn rabbit, `a.hop.n`, follows it
  in whole hops. It never slides or turns while it is down, and it always finishes a hop on the ground. Keep it within
  0.1 units of `a.n`.
- A browsing hop is short, about 2.4 a second. A dash is longer and lower, about 3.7 a second, and never over 5.
- The habit controllers only set `a.mood`: `graze`, `watch`, `rest`, `stretch`, `wash`, `tall` or `scratch`. `a.joyful` arms
  one happy leap on the next fast hop. `a.asleep` and `a.heed` come from the forest's weather and visitors. Every pose is
  a target the rabbit eases towards, so set a mood instead of writing over the pivots.
- In the forest they stop in the open, clear of bushes. See
  [where the rabbits stop](camphor-forest.md#where-the-rabbits-stop--24-december-2026).
- Both eyes share one pivot. The draw call that saves pays for the nose, which twitches.

Run `node --test tests/unit/rabbit-motion.test.mjs tests/unit/meadow-animals.test.mjs tests/unit/north-days.test.mjs`.

#### Songbirds · 24 December 2026

KT picked **B, medium**, from side-by-side clips of the old motion, A calm, B medium and C lively.
[birdMotion.js](../src/meadow/birdMotion.js) moves every songbird in the meadow and the forest. `FEEL` holds the pick.

- A bird with its wings spread is always on its way somewhere. Never hold one in the air. To make it wait, land it: on a
  bough, on the leaves, or on the ground. `bird-motion.test.mjs` fails if one with spread wings covers less than 0.15
  units in a second.
- Plan a flight with `planFlight`, step it with `alongFlight` and place the bird where that says. Set it as `a.flight`, so
  the crouch, glides, flare and touchdown follow the same clock. The crouch is the time before `flight.t` reaches 0.
- A visitor placed by hand, such as the second bird in a duet, sets `a.coming` from 0 to 1 as it gets near its landing.
- Both places peck the same way: three quick taps, then up for a look round (`food` in `step()`).

Run `node --test tests/unit/bird-motion.test.mjs tests/unit/meadow-animals.test.mjs tests/unit/monkey-mind.test.mjs`.

The forest's monkeys share one rig, one set of moves and one register of perches. Start with [The monkeys](camphor-forest.md#the-monkeys--23-december-2026).

Use the shared adaptive shader for solid animals. Choose a base width by silhouette size in [profiles](../src/animals/profiles.js). The shader adjusts for camera projection and CSS viewport height every draw. Use the head role for separate heads and ears. Keep a single body outline on merged models such as songbirds. Visiting robins and Pip’s chase bird use the songbird profile. Keep painted details out of the hull. Retain the fine dragonfly stroke and transparent wings, butterfly membranes, grasshopper shell, sky and pond silhouettes, firefly glow and specialised fish materials.

For a new rigid hull, use the existing factory, for example `animalOutline('gull', mkOutline)`. For an existing private material use `styleAnimalHull(mat, 'duckling', 'head')` after cloning. Preserve the independent fade and the [brood clock](../src/world/duckRoutine.js). The [duck pose](../src/world/duckFamily.js) uses offsets in the lake tangent plane. Only the grounded part of a shore outing uses [ground contact](../src/world/useGroundBody.js). The adult and junior turtles and the frog colonies keep separate routes.

Use the original visibility rule for each habitat. For instance, rain sends sheep to shelter, suppresses forest visits and can increase frog croaking. Dragonfly flight also depends on residual wetness. Reserve the special lake gathering for the existing day and seating conditions. There are no fixed firefly spots: every firefly she catches is one that is flying past, taken from the swarm that draws it ([liveFlies.js](../src/world/liveFlies.js), [liveCatch.js](../src/collections/liveCatch.js)). The old `SPAWNS` rows only set the nightly allowance of 13. A caught fly leaves the air until she releases it or the next day. Keep the title butterflies and Pip's chase targets on their existing clocks.

### Fish

The [species table](../src/game/fishTable.js) supplies IDs, catch sizes in centimetres, habitats, seasons, weather and weights. Add matching [art](../src/art/fish/art.js) and [labels](../src/game/itemsC.js) with that ID. The directory reads these directly. Fish are length one, nose +X, soft and round, with cushion fins, a cream belly and a big shiny eye (KT, 25 December 2026: every fish in one style, no angular models or thick-outline drawings). [Geometry](../src/art/fish/geometry.js) has three levels: `fine` for the one fish on her line and the pictures, `hi` and `lo` for the museum tank. The pictures in the satchel, guide and catch card are renders of the same models: after changing a fish, run `studios/fishArt.js` in an empty Vite page and save `window.baked` as `src/ui/bag/catches.webp`. The [swim material](../src/art/fish/material.js) moves the body and masked hull together. Preserve the high and low detail caches and [museum instances](../src/art/museum/MuseumInterior.jsx). Pond silhouettes and the lake jump have separate routes and never add catch records.

## Checks

Run from the repository root. The commands work from any editor with the project dependencies installed.

```sh
node tools/animal-guide.mjs
npm run test:animals
npm run lint
npm run test:unit
npm run build
npm run perf:budget -- --startup-only
npm run test:smoke -- --grep @quick
```

The [directory check](../tests/unit/animal-contracts.test.mjs) compares the generated file with the catalogue, checks implementation links, verifies weather transitions and checks both geometry levels of every fish. The regular unit suite also covers [template reuse](../tests/unit/wildlife-memory.test.mjs), [actor spacing](../tests/unit/actor-space.test.mjs), [lake visits](../tests/unit/lake-family.test.mjs) and [wildlife behaviour](../tests/unit/forest-life.test.mjs). Follow the [production checks](memory-framework.md#regression-checks) for startup and regional revisits.

With the development server running, use the following views.

| View | Check |
| --- | --- |
| `/petstudio.html?lineup` | Player, Pip, Mochi, rabbit and songbird at gameplay scale. Add `&wide` for distance or `&cats` for Kinako. |
| `/petstudio.html?one&pet=kinako&yaw=.63` | Substitute `pip` or `mochi`. Add `&pose=sit`, `&pose=lie` or `&closed` to inspect the face and legs. |
| `/preview.html?m=fish&q=fine`, `/preview.html?m=fishicons` and `/preview.html?m=school&fish=koi` | Species silhouettes, markings and instance motion. |
| `/?out&at=lake&t=day` | Compare ordinary visits and boat avoidance. Repeat at the meadow, forest and harbour. Include dusk, night, touch and orbit views. |

## Approved decisions

On 21 December 2026 KT selected **B, medium**, from the pet comparison against `9a99efd`. The base width is 0.0019 world units with warm brown `#4a3a35`. The alternatives were 0.0016 and 0.0022. The migration uses `fe112d6` as the gameplay baseline. KT subsequently approved **Option 1, medium adaptive wildlife**, against `78472c4`. Rabbits and squirrels use 0.001475 and songbirds use 0.00092, with the same warm ink as Pip. Larger species use their own size profiles. Preserve coat colours, size differences, face paint, silhouettes, schedules, rewards and interactions. Future visual changes follow the [review rules](../AGENTS.md).
