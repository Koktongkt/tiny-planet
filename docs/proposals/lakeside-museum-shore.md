# Lakeside and Hoshino’s museum shore

The visual reference is **Sunlit Lake with Mossy Ruins**, approved December 15. The current design combines B’s broken ring with the shorter wave-carved stele and fallen lintel from C. A remains a concept. The harbour is unchanged.

## Playing

Approach the landward end of the timber landing. Choose **Row boat**, then steer with the movement stick or keyboard. **Return to dock** restores the exact bank position and facing saved at boarding. The ride is temporary and makes no changes to the save format. Approach the ruins to hear the Keeper resonance and see the ripple. The seal brightens at dusk, and the submerged stones become visible after dark.

## How it fits together

- The lake radius in `src/world/regions.js` grew from 0.20 to 0.30 radians. The southwest shift keeps the museum and loop path on dry ground. The bank profile in `src/world.js` is shared by terrain and water checks. Keep the dig site and visitor on dry ground.
- `src/world/Lakeside.jsx` assembles the lazily loaded lake. `lakeProps.js` batches the bank, skiff, oars and landing. The bow and stern have fitted planks and small end decks. Keep the angler's existing deck plane. The harbour still uses its own dock and boat.
- `lakeRide.js` owns the berth and hull clearance. The player controller uses its normal camera-relative input and seated pose. The dock return is immediate. Each oar carries a hand target. The rider follows the handles using the same arm solver as the trolley. Port uses the mirrored local X transform.
- `lookoutRuins.js` accepts optional placements for the existing Hidden Court and Lookout pieces. The lake builds its own ring in `lakeProps.js` and shares the Keeper disc, mist, motes and resonance sound. The lake material uses sky light, sparse charcoal and warm grey gravel, and view-dependent approximations of the dock and moving hull reflections. It runs in a single pass.
- `riverProps.jsx` uses the rice-terrace route’s wide timber bridge at the outlet, with capped square posts, double rails and layered stone piers on both crossings. Both decks remain 0.48 units wide with a 0.22 crest and two stone treads at each end. Keep the bridge's walking surface aligned with deckHeight.

## Review

Use `?enter&out&t=day&view=zone&z=lake-landing`, then change z to lake-boat, lake-gravel, lake-stone, lake-relics, lake-outlet and lake-terraces. Check the gateway again at dusk and at night. Use `node --test tests/unit/lake-ride.test.mjs`, the world unit tests and the footprint audit after layout changes. Reconcile shared files against main before integration, especially App.jsx and world.js.

## Dock and Keeper ring, phases 2 and 3

Use Sit on at the landward end to face the water from the two-plank seat. Stand up or move to return to the bank. The angler keeps the outer deck. The nearby fishing ripple uses the existing rod and catch interaction on the bank, separate from sitting. It retains the fish-lake-2 respawn key. The tackle chest and creel are scenery.

Boarding places the rider at the berth. The skiff pushes off for 0.65 seconds as the oars unfold, then takes steering input. Strokes ease in and out. Return to dock remains immediate.

Row within 1.9 units of the ring to trigger the Keeper chime. Three amber pulses follow the submerged causeway. Leave and reapproach after nine seconds to repeat. No quest or inventory state is added.

## Phase 4 • Restored Keeper sanctuary

Hoshino's museum reuses the Keeper wave seal and the lake's weathered limestone style. The broken west wall, repaired cracks and paired grooves survive around a timber and glass gallery. The ammonite marks the entrance. A full-width gallery with a wave medallion and paired windows faces the lake.

The exterior loads from `src/world/MuseumExterior.jsx`. Its steps and collision boundaries share `src/world/museumSite.js`. The original Visit prompt, interior, saved donations and dig IDs are unchanged. Use the lake-hall and lake-side review views. Check the three treads, the path in front, and the field station to the right of the doors when adjusting the footprint.

The rear gallery extends over the shallow bank on stepped stone courses. Both halves are solid. The gallery blockers in `museumSite.js` also set rowing clearance. Use the lake-wing camera to check the side windows and waterline. The shared limestone finish in `keeperPatina.js` follows the Peak steps' dry fringe and deeper moss core. It is applied in local space to the ring and the hall, leaving their silhouettes intact.

## Outdoor excavation

Facing the doors, follow the path right up the rise away from the dock. Approach the open edge of the fossil bed beside the survey level and illustrated sign. The original site 5 prompt, daily dig limit, loot and journal records remain in use. The exposed skeleton, survey pegs, specimen case, measuring staff, level, sieve and brush are scenery. The trench sits above the waterline, with the sign and case lower on the slope. The old bank is clear for rowing. Keep the front steps free of planted clumps.

Review the whole shoreline with `?enter&out&t=day&view=zone&z=lake-whole`. The other views are lake-canopy, lake-approach, lake-grove, lake-yard, lake-dig, lake-field, lake-rear and lake-hall.

The lake bank uses fewer stones and no cattails. The tree groups use the shared puffy tree and trunk collisions. The lake pockets use vegGrass, vegTallGrass and vegFlower in the regular vegetation layer on both desktop and mobile.

## Outdoor fieldwork (phase 6)

Three fixed, unevenly spaced fragments mark the shore. A fallen section lies beyond the museum, a broken column faces Hoshino's west-bank stop and a narrow remnant stands along the open bank. They use the Hidden Court geometry and share their placement data with the solid blockers. See `src/world/lakeField.js`. The museum interior is unchanged.

Hoshino works at the uphill end of Dig 05 in the morning, faces the west-bank fragment by day, watches the ring in the evening and studies the exterior ammonite at night. Existing market, tea and Keeper visits still take priority. The shared walker handles travel. Once he is standing at a field stop, `src/npc/fieldNotes.js` selects his existing gestures. Conversation, walking and greeting take precedence. Jiro keeps his dock.

### Occasional guests

The calendar in `src/npc/lakeVisits.js` allows at most one visiting group per game day. A missed window stays empty. Rain cancels the detour. Existing walks and conversations take priority.

| Guest | Dry window | Outdoor activity |
| --- | --- | --- |
| Ishi | Daytime, day 1 of each six-day cycle counting from zero, subject to both tea calendars | Study the west column for 35 seconds and exchange observations if Hoshino is nearby. |
| Momo and Natsu | Daytime, day 4 of each six-day cycle, away from market days | Momo points at the dig for 30 seconds. Natsu follows and watches from alongside. |
| Sota | Morning, day 5 of each six-day cycle | Watch the dragonflies for 22 seconds. |
| Ren | Evening every fourth day except sibling days | Sketch the broken ring for 39 seconds. |

Ren and Sota take a detour only when their route brings them within reach. They resume at the departure point. The existing walker and obstacle routing own all movement.

## Lake wildlife and light (phase 7)

The approved duck pair crosses with two narrow wakes for 32 seconds per 197 seconds of eligible daylight, avoiding a nearby boat and skipping every fourth day. The approved soft fireflies glow for up to 29 seconds per 106 seconds at dusk and night, skipping every third day. The shore also has morning birds, fish leaps, passing shoals that scatter near the boat, dragonflies over the lily pads, brief gusts carrying leaves, and dripping branches after rain. Pip sometimes settles beside the seated player on the dock. No new persistent state is needed.

The central ring uses Keeper’s Peak mist and warm ascending motes. Only the lake uses the `overWater` variant in `src/KeeperCourt.jsx`. The outer haze follows the water surface and the lights rise through the opening. These follow daylight independently of fireflies. Sunset warms the water and shore fragments. On selected clear nights the submerged steps glow in sequence. The player’s seal pulse takes priority, with a delayed west-bank response on selected days.

Review the ring with `?enter&out&nosave&view=zone&z=lake-stone&phase=1.57&weather=clear` and the shore with `?enter&out&nosave&view=zone&z=lake-survey&phase=-.91&weather=clear`. Run the footprint audit and `node --test tests/unit/lake-field.test.mjs tests/unit/lake-visits.test.mjs`.

## Final outdoor integration

The cottage supplies the player’s furniture pose indoors. The skiff supplies the seat height and two oar targets while rowing. The trolley keeps its own hand targets. Pip’s dock rest is limited to outdoor follow states. The lake uses the current main branch’s save schema and introduces no migration.

Run the mobile launch and return check with `npm run test:smoke -- --project=mobile --grep 'launch from the pier'`. The test taps both boat buttons and uses the shared movement input between them. Check all dig prompts, the existing museum donation flow and the relic journal with `npm run test:smoke -- --project=desktop --grep 'ruins: dig'`. Phase 5 interior design remains deferred.

## Lake expansion, December 20

KT selected B. The lake now has a .365 radian radius and an inset museum bank. The west dig, visitor viewpoints and finds belong to the dry shore. The intact gameplay boundary around the broken ring now admits a complete rowing circuit at 1.71 units. The coast and railway stay fixed.
For wildlife later, KT approved one warm ivory mother with three small yellow ducklings.

Use `?enter&out&nosave&t=day&view=zone&z=wide` and switch z to pier, hall and row for comparison. The last view is a fixed camera over water.

## Phase 2 water review

The lake uses the existing shore distance and an additional radial gradient for deep water. Only the two river openings blend into the channel. The two crossings and their downstream tangents are derived from the river curve at material creation. The search brackets assume station .52 is inside the lake. Recheck the opening width and station after any river or basin change. The material uses the Keeper ring's tangent frame for an approximate reflection and contact ripples. Weather attenuates the highlights. No extra scene pass, texture or per-frame geometry is required. Compare wide, hall, pier, row and lake-gravel under the same daylight.

The sea is the colour reference. Keep the mountain stream lighter over visible gravel, the falls aerated, and the lake calmer with a jade centre. Ocean swells and breaking foam stay on the coast. Shared linear colour values live in `src/world/waterPalette.js`. The lake and river evaluate their joining current in planet coordinates. Keep rain, gameplay and time-of-day inputs independent of the palette.

## Phase 3 review

The lake outlet bridge spans the natural channel. Keep the outlet clear of jump narrows. The road continues to the house platform, crosses the bay on the existing timber walkway and leaves through the market apron. The railway trestle remains rail-only. The road and harbour share the deck coordinates in `world/harbourSpan.js`. The detour uses local speed compensation so landmark parameters elsewhere remain stable.

The stone ring, seal, steps, collision boundary and rowing clearance retain their original dimensions. Two trailing sprigs grow on the joints. The lake shader draws submerged paving, fallen shafts and wave engravings in the ring's tangent frame. They respond to the existing chime and moon event without extra scene passes or lights.

## Phase 4 • Living shoreline

Nine pockets of white and pink lilies, cattails, swaying reeds, mossy stones and meadow flowers frame a clearing on the south bank. Preserve the open view to the ring and the rowing lane. The trees use the existing trunk blockers.

At the water, sitting triggers alternating foot kicks and two timed ripple sources. On the grass, lying down uses the meadow rest pose. Movement or the matching action ends either rest. In dry weather, following Pip can sniff the bank and watch the fish. Ren or Sota can share the bank if the player is resting when their scheduled lake visit starts and the guest spot is free. The visitor resumes the same route afterward.

## Phase 5 • Duck family and bank refinements

The current visual draft follows the illustrated ivory mother and three yellow chicks. The broad heads have tucked chins, paired swept crown feathers, curved cheek patches, and small orange bills with raised corners. A scalloped bib and three overlapping wing feathers break up each body. The second chick briefly smiles as the mother looks back. All three chicks briefly close their eyes as they shake. Keep these expressions on the existing encounter clock. The softer shading is local to the birds. Each head pivots independently of the torso. Glances, tilts, nods and buoyancy use the existing wind clock. All three chicks share geometry and materials with separate transforms. Keep the boat avoidance and weather rules unchanged.

Each cove mixes five low rounded leaf fans with two taller pointed tufts and sparse cattails. Keep the original flowering shrubs on either side of the resting spot and leave the centre open toward the railway. The resting pose lies nearly parallel to the railway with a clear view over the water.

The daylight pass now features an ivory mother and three smaller yellow ducklings. They follow the same bend at staggered distances, with individual paddling and short wakes. Keep the existing daylight, weather and day restrictions. The three chicks share one baked model and fade materials. The lane is separated from the fish jump and gives the boat space to pass.

The inland bend of the market path has five groups of low shrubs and scattered flowers. They share the headland batch and the vegetation recipes. Keep the gaps beside the river, rail line and sandy path. Placement uses fixed local offsets and leaves the world seed alone.

## Phase 6 • Duck family routines

The live family shares a single 32-second encounter clock in `world/duckRoutine.js`. The clock uses the existing daylight passes and skips wet weather and quiet days. It chooses between a route farther out and one along the lilies. A seated player can bring forward an encounter during a quiet interval. A cooldown prevents repeated sitting from restarting it.

- **6A–6B** — The mother leads three separate swimmers. On selected passes the last chick lingers by a pad, then paddles faster to regain its place.
- **6C–6D** — The birds tip forward to feed in turn. The mother slows and looks back. The family rests by the lilies, preens and sometimes shakes water off together.
- **6E–6F** — A quiet seated player draws the family closer early in a pass. Following Pip faces the mother from his usual spot, tilts his head and wags, then resumes watching fish.
- **6G–6H** — Moving quickly near the brood or getting up makes it pull away. A boat steers the line aside as a group with a second clearance check for turns. The family rests closer together for longer under cloud cover. It shelters in wet weather.

The flock owns the shared body and head meshes and their materials. Each bird has independent transforms, a wake material and a local ripple. No new save fields, timers, lights or scene passes are needed. Verify the route, pauses, interactions, weather and crossing clearance with the lake family unit tests. Use the lake bank smoke test to check the seat and lawn prompts.

## Phase 7 • Frog and turtle review

Keep the approved darker leaf green and rounded frog head. The turtle's cream chin is a feathered colour on the face mesh. Both use the duck family's local shading and warm outline. The frog pads share the lake’s existing lily batch. The lake owns the rigs and disposes their geometry and materials on unmount.

The review places both animals in the shallows by the grassy seat. The frog crouches, springs between pads and crouches on landing. It finishes a jump before retreating. The turtle basks, slides into the water, paddles a short circuit and climbs back. It tucks in on a sudden approach, at night or in rain. Passing ducks glance across in sequence. The frog follows the line while the turtle pauses and peeks out again.

The seat and lawn trigger a quiet visit. The seated player and accompanying Pip first watch the frog and then the turtle. Pip must reach his usual bank spot to join in. He returns to watching the ducks or fish when the visit ends. No additional action prompt or save field is required. Check paths and interruptions in `tests/unit/lake-pond.test.mjs` alongside the lake family tests.

### Shoreline review

Three frogs share the approved round head, with independent poses and three leaf-green tints. The middle frog stays near the seat for the player and Pip. The other two hop between unflowered pads in separate coves and occasionally visit dry grass. All six pads are drawn by the lake's lily batch. Keep the top at .021 above the water and show the impact in the frog's crouch and outward ripple so the pad remains visible.

The adult turtle and smaller juvenile share a rig with independent swim clocks. The large ledges use broad, rounded stone shoulders with a scalloped moss cap. Smaller faceted stones continue to the bank using the garden palette. The resting surfaces are outside the oar lane.

On a separate daytime outing between passes, the three chicks climb onto the grass in staggered order, peck, turn and waddle back. Their feet and wakes follow the height of the bank. The mother waits in the shallows. A seated encounter takes priority before the outing begins. Rain, darkness and quiet days still suppress visits. See `shoreWildlife.js` and `tests/unit/lake-pond.test.mjs`.

### Dragonfly review

The teal dragonfly rests on the plain pad. The blue one settles in the pink blossom, lifting its abdomen above the petals. Keep both small, with four translucent wings, gold wing marks, a striped tail and glossy eyes. The approved variant reduces head size by 10% and alternates 0.18–0.24 second dashes with stationary hovers. The forewings and hindwings beat at 12.6–13.15 Hz with different phases and ease open as the feet touch down. The head can look around while the body stays still. Both respect daylight, weather and boat clearances. Only the teal one responds to insect watching. The model owns its outline, membranes, shadow material and geometry. Keep the shared prop material and shadow texture alive. See `dragonflyFlight.js`, `dragonflyModel.js` and `lake-dragonfly.test.mjs`.

## Phase 8 • Rowing and lake activities

Use **Row boat** at the landing. The stick controls stroke strength. Keyboard and tap steering share the same projected heading. Release the controls to coast, stop and bring the oars in. All travel, including the coast, checks the same museum, pier, bank and ruin clearances. Tap travel brakes before its target. **Return to dock** retains the saved entry position.

At rest, the wave seal offers an inspection between the protected ring and the outer resonance radius. The carving answers with the existing sound and light sequence. Allow nine seconds between inspections. Within casting distance of an available lake fishing spot, use the existing rod and catch interface. The same spot ID, tool check and catch limit apply from shore and boat.

Sit on the grassy bank in dry weather to **Skip a stone**. The two seats share one throw at a time. Each throw has three successively smaller impacts, timed from the wind clock. Hold throws while ducks occupy the lane. The button belongs to the lake chunk and is removed with it.

## Phase 9 • Shared visits

Keep the original lake guest slots, interruptions, weather and daily limits. When Ren joins the player he sketches from the grass. Sota puts his bug box away and can throw a single pebble during the middle of his stay. The other sitter follows the throw. The glade fireflies gather by the bank on quiet fourth evenings or with Ren, reusing the same eleven sprites. The other glade appearances retain their schedule.

Resting near the swimming lane for three seconds can bring forward a family encounter. The same cooldown, shelter and quiet days apply. The chicks glance toward the skiff in turn without changing the hull exclusion zone.

## Phase 10 • Checks

Run the lake unit tests including lake-activities, lake-family, lake-visits and lake-ride. The mobile lake-activities smoke test covers the seat, touch actions, skiff, inspection prompt, fishing prompt and dock return. Follow the shared memory checklist and compare the startup report with the previous approved build. Validate the bank and seal in daylight and the glow at dusk. A Chromium touch profile does not measure physical iPhone memory or frame pacing.

### Independent wildlife and the rare gathering

The grassy seat overlooks one frog and the adult turtle. The other two frogs live in separate lily coves at bearings 1.51 and 3.08. The juvenile has a separate mossy ledge at .79 and its own 37-second swim and retreat response. The adult sometimes dives under the surface. The teal dragonfly keeps its plain pad on a 92-second cycle. The blue one uses the pink flower in the 2.56 cove on a 117-second cycle.

On day 6 of each 16-day cycle, sitting on the grassy bank in dry daylight can start a special encounter during a quiet interval between duck passes. It uses the existing family cooldown. The outer frogs and juvenile change coves out of sight and the two dragonflies arrive at different times. They disperse by 26 seconds or when the player leaves or conditions change. This uses the live lake encounter state and adds no save fields. Ordinary visits retain the quiet days, shore outings and boat clearance checks.
