# Villager travel study

[Framework directory](../README.md) · [Animation guide](chibi-animation-guide.md) · [Outdoor blocking](../blocking-framework.md)

See [the eight-phase guide](villager-animation.md) for live behaviour across all 24 villagers. The six reference characters anchor the B walk with selected C accents. Use these scenes to compare the original and approved variants.

## Review

Run the development server and open [/travelstudio.html](../../travelstudio.html). Use the two cast buttons, pause, scrub or play at half and quarter speed. Each three-second segment shows the approved walk above the candidate with matching travel and heading. The incline is a 15% grade. To capture both groups at 20 fps run `node tools/travel-study.mjs /tmp/walks http://localhost:5190`. Verify baskets and sleeves, Ume's cane, sole pitch, shoulder motion and the stop. Check the two groups at the same speed before judging the contrast.

## Ownership

- [Studio](../../studios/travel.jsx) supplies elapsed seconds, movement weight, turn and braking signals. Travel is integrated from a trapezoidal speed curve in world units. This is a walk in place with a simulated turn. It cannot verify sliding through a real corner.
- [Gait solver](../../src/animation/villagerWalk.js) owns stride and the two-link leg solution. Without a travel layer it keeps the approved behaviour. The studio sets one [travel controller](../../src/animation/travel.js) per candidate. Its support pass adjusts the temporary ankle targets and computes the required hip drop. Its final pass adds shoulder weight, gaze, follow-through, foot pitch and cane correction before grip solving. Occupied arms remain under existing rig control.
- [Support query](../../src/physics/support.js) returns relative height in local rig units and foot pitch in radians at a forward offset. The flat and inclined planes are fixtures. For a world adapter, sample after routing and collision, transform offsets through the rig scale into the tangent frame and project surface deltas onto radial up. Include differences in lateral height and nonuniform scaling before approving stairs or cross-slopes. Keep the shared blocker list authoritative.
- [Contact tests](../../tests/unit/travel.test.mjs) check all 24 profiles with a reference skeleton on three grades. Run `node --test tests/unit/travel.test.mjs`. These are ankle and cane target checks, not mesh penetration tests. Current limitations include a generic ankle pivot, differences in boot thickness and the idle pose taking over for batch characters at rest. The studio has no planted pivot. Live turns use [pivot steps](shared-motion.md#turning-setting-off-and-stopping-approved-b-23-december-2026).

## Collision experiment

Run `node tools/travel-benchmark.mjs` using the locked dependencies. This isolated Node probe repeats one blocked movement against twelve obstacles, warming up twice and measuring ten batches of 100 groups of 24 queries. The existing spherical footprint correction and Rapier's local capsule sweep have different margins and capabilities. World creation, broad-phase updates, rendering and mobile costs are excluded. Rapier is transitive in the current lockfile and remains outside the game. A future adoption decision needs actual route, stair, phone and startup comparisons.

## Idle gesture study

The six-villager walk direction was accepted subject to fixing Ren's trousers. In [ChibiPath](../../src/characters/villagers/ChibiPath.jsx) the shin now has a rounded knee cap so the top of the lower leg does not project through the moving thigh. Check front, oblique and side views mid-stride. Keep his existing waistband, shoes and cuffs.

Select **Show idles** in the travel studio. The top row is the existing idle. The bottom row previews the [shared idle layer](../../src/animation/idle.js). The studio supplies elapsed idle seconds and one profile per actor. Sample the additive head and chest offsets once after posing the torso and before hand contacts. A gesture yields to dialogue, waves, work and held cart grips. Existing breathing and blink logic stays in place. Reduced motion scales offsets to a quarter. Run `node --test tests/unit/idle-profile.test.mjs`.

Ren checks his basket, Momo looks up, Shizuka inclines her head, Tetsuo surveys the distance, Sachi looks down to the side and Ume nods slowly. These timings are for side-by-side review only. In the world, choose moments using the routine and nearby subjects instead of repeating the six-second loop.

## Contextual idle integration

The six idle gestures are approved. The game installs the [idle controller](../../src/animation/idle.js) from both lazy loaders. [Walker](../../src/App.jsx) passes simulation seconds, availability, nearby player or tea guest, routine stage and daylight. The studio still plays each gesture on demand.

- Ren glances at his basket on path pauses. Ume keeps her normal stretch on most stops. At eligible stops she has a 45% chance of a nod instead.
- Momo looks up during stall browsing or while playing near the player. His existing gestures take priority. Shizuka bows only during quiet tea service with company.
- Tetsuo surveys the field at daylight look stops. Sachi can glance around at daylight stops, while browsing or near the player.
- Wait for a still pose, then draw once per opportunity, 55% normally and 78% with company. Ume uses the single pause draw above. A triggered gesture starts a 28–52 second cooldown. Action changes and competing visits interrupt it. The world placement random sequence is untouched.
- Run `node --test tests/unit/context-idle.test.mjs tests/unit/idle-profile.test.mjs`. Verify a nearby player cannot cause a continuous loop, and a request for tea immediately gives the host control.

## Phase 5 · shared actions approved

Open the studio and select **Phase 5**. Greetings compares existing waves and tea welcome above with a quieter exchange below. The approved variant is an additional greeting. Retain the signature welcome and farm gestures. Seating shows the new action from the front and side. A small listening nod is included. The seated pose compensates local hip translation for the rotated knee offset so the shins stay vertical. [Action samplers](../../src/animation/actions.js) run before Pilot hand contact or after batch character work. They are studio-only.

The three test seats are fitted to the rigs. Actual bench height, approach and turn, seating reservations, handling long skirts and interruption recovery need separate integration. Ren continues holding his basket. Basket pickup remains separate. Run `node --test tests/unit/villager-actions.test.mjs` for planted ankle and occupied arm checks.

Ume keeps her closed crescent eyes from the first frame through every greeting and expression. Run `node tools/check-ume.mjs http://localhost:5190/travelstudio.html` against the studio to check both rows.

## Phase 6 · work and tools approved

Open `/travelstudio.html?work` and switch between three-quarter and side views. Use **Accent** to compare 50%, 75% and 100% strength. The upper row uses the original action. The lower row uses [shared timing and pose accents](../../src/animation/work.js). The [studio fixtures](../../studios/WorkStation.jsx) provide the same visual targets in both rows.

- Tetsuo looks toward the soil as the hoe descends, then settles after the strike.
- Sachi follows two planting motions and lifts her gaze during recovery.
- Shizuka checks the cup and turns back to her guest after pouring.

Define timing windows in seconds between fixed events. Keep holds unmodified. Use the sampled clock for the original animation and props, and the original clock for pose accents. Leave hand placement to the character rig. Run `node --test tests/unit/work-motion.test.mjs` to check contact timing, monotonic playback and interruptions. The game loads the approved work profiles from BatchMember and Pilot. Use 100% for Tetsuo’s hoe and 75% for Sachi’s planting and Shizuka’s pour. Keep the original farm and host clocks for simulation, including orders and drink delivery. Sample motion once from those raw seconds wherever an animated prop needs the same time. Never accumulate a retimed value into the simulation clock.

## Phase 7 · family handoffs approved at 100%

Open `/travelstudio.html?handoff` for the [paired studio](../../studios/HandoffPair.jsx). The upper row uses the existing family actions and the lower row uses [paired hand targets](../../src/animation/handoff.js). Both rows use the same staged spacing for review. **Accent** changes posture and attention independently of grip placement.

- Sachi offers a seedling at 1.8 seconds. Yui receives it and plants it by 3.9 seconds.
- Yui offers Tetsuo a straw tie at 2.3 seconds, then lets her arms settle. Tetsuo leans away slightly to give her room under his hat.
- The studio adds 0.4 seconds of lead-in. Scrub to 2.2 or 2.7 seconds to inspect contact. Check both camera angles. One prop follows the two palms through a short shared hold. Both actors use the same clock and a common target with an offset for each hand.
- Run `node --test tests/unit/handoff.test.mjs` for transfer direction, continuity and interruption guards. This review uses fixed actor positions and a raised seedling bed. In the game, [family contact](../../src/animation/familyContact.js) builds a shared frame from the two actual foot positions. The child stands 0.298 units across from the parent, with a 0.45 radian adjustment along the contour by the scarecrow. Cancel on conversation or leaving the stop. The live seedling settles on the local terrain. The raised box belongs to the studio. Keep [family scheduling](../../src/npc/yuiFamily.js) authoritative.

## Phase 7B · uneven ground

Open `/travelstudio.html?terrain`. Compare the original walk above with the support pass below for both casts. The [rolling path](../../studios/TravelTerrain.jsx) is a controlled fixture that advances at each walker's own travel speed. The two rows follow the same centre height.

[Terrain support](../../src/physics/support.js) takes a height function in world units, the rig's three scale factors and half the stance width. Sample the height under each foot and the cane independently. Estimate pitch and roll across the sole, then let the existing leg solver compensate for reach. Preserve authored stride, arm ownership and cane swing. Use `node --test tests/unit/travel.test.mjs tests/unit/terrain-contact.test.mjs` to verify grades, cross-slopes and the three real family stops.

Live walkers use a sampled local slope on continuous ground. The rolling path is a studio exercise on smooth ground. Discontinuous stair edges and sole mesh clearance still require separate evaluation. The existing movement and blocker system remains authoritative.

## Phase 8 · secondary motion approved

Open `/travelstudio.html?secondary` to compare both groups. The upper row keeps the existing rig response. The lower row adds [damped springs](../../src/animation/secondary.js) driven by [studio cues](../../studios/secondary.js). Both rows share speed, heading and Momo’s hop. Switch Accent between 100%, 75% and 50%. Reduced motion starts paused and scales the additional motion to a quarter.

- Ren's basket moves before both grip targets are solved. Momo's cap lags on the turn and his knees bend on landing. Shizuka's sleeves follow through at different rates.
- Tetsuo's straw hat rocks independently of his face. Sachi's kerchief tails respond to the breeze and the apron lifts outward from the waist. Ume keeps a restrained head and upper body response, with the cane still under the grip solver.
- The studio samples six seconds at 120 Hz for repeatable scrubbing. Run `node --test tests/unit/secondary-motion.test.mjs` and review the stop, landing and breeze from both cast tabs. Live gameplay uses the same spring response with movement and weather inputs. Select groups 0–7 to review the full roster.
