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
