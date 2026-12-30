# Harbour and lighthouse

See [Water interactions](water-interactions.md) for shared vessel wakes, gull splashes and buoy response.

The approved harbour loads in normal play. Use `?enter&nosave&t=day&view=zone&z=coastwide` for the full layout. Change `z` to `headland`, `wharf` or `review`, or use `t=dusk` and `t=night` to inspect the lamp. Omit the zone camera for play.

## Coastal layout

The two landing edges taper to ground height. Leave the plank ends bare. Keep the fishing boats moored off the market side and both entrances open. The footbridge has a shallow bend between the two fixed landings. End the rails at the deck edges and keep the first mooring piles clear of the crossing. The train has its own trestle.

- [Layout and paths](../src/world/harbourPlan.js) supplies the deck and collision coordinates, clear walking routes, bench, plantings and skerries. The player and villagers share deck heights.
- [Timber](../src/world/coastalWood.js) uses the existing pier palette and follows the sphere. [Shoreline](../src/world/harbourTerrain.js) eases the west lawn into the natural coast. `liftCoast` in the same file raises the rest of the sea coast to this height.
- [Sea](../src/world/harbourWater.js) supplies a continuous wave field for the two water caps. The shallows use a sandy colour gradient. The wakes, reflections and light path are shader approximations. The lantern and water use the same clock and angular rate.
- [Keeper grounds](../src/world/Headland.jsx) batches the existing prop recipes. Both benches follow their local shoreline with about half a world unit to the water. They use the shared seat actions. The four harbour trees use puffy and rounded fir variants. The signal light activates at dusk.
- [Harbour](../src/world/HarbourScene.jsx) reuses the lake hull and house styles. The outer counter is a wet-market display with three ice trays. Preview the asset alone in `/propstudio.html?id=market-day-catch&her=0&spin=0&yaw=.38`. Keep the striped gear stall free of the lantern frame. [Villager routines](../src/npc/routines.js) give Mina and the dock boy distinct browsing and shore stops while keeping the fish delivery schedule.

## Shoreline and market revision

The harbour omits static sea foam beads and garden fences and stepping stones from both lawns. The paths in the layout still serve as clearance probes. [GraniteCoast](../src/world/GraniteCoast.jsx) draws small groups of pale granite below the lawn. The same granite carries on round the rest of the sea from the fixed list in [coastRocks](../src/world/coastRocks.js), drawn in stretches so only the near ones cost anything; every rock is in the coast blocker list and on the skiff's chart. The approved B and C sprays blend continuously on exposed granite and along the traced sea edge. [Tide timing](../src/world/harbourTide.js) follows the saved day phase with two cycles per day. Dawn and dusk give low spray, noon and midnight give high spray. A small visual swell moves the rendered surface while navigation and collision boundaries stay fixed. Six staggered groups keep the wash intermittent. Skip sandy entries and the boat channel. The water shader adds a darkened submerged edge and broken wash. Use the `tidal` camera to review the waterline, or `catch` to check the outer fish counter. This branch keeps the proposed granite, spray, counter and fish crates behind the review switch.

[Harbour planting](../src/world/harbourFlora.js) groups flowering shrubs against cottage corners. Cream and lilac flowers follow the bends in the paths. Short turf replaces the taller lawn plants on the lighthouse and market approaches. Keep the working strips by the doors, the view from each bench and the worn route to the tower clear.

Pink thrift grows on the sheltered side of the granite points and at both ends of the railway trestle. Three small groups trail over the cliff lip. The cushions share the coast meshes. Run `node --test tests/unit/coast-planting.test.mjs` to check the paths, quay edges, harvests and detail settings.

The mooring posts, beached boat and driftwood on the rest of the coast stay out of the harbour. [coastFinds](../src/world/coastFinds.js) holds the fixed sites as plain numbers, so the blocker list and the skiff's chart share them. [coastLife](../src/world/coastLife.js) grows the plant pockets from its own seed and [CoastLife](../src/world/CoastLife.jsx) bakes one body and one ink mesh for each eighth of the coast, placed at that stretch's own centre. [beachProps](../src/world/beachProps.js) shapes the boat, oar and driftwood. Check a new site with `tests/unit/coast-life.test.mjs`.

Outside the harbour the shore has a thin edge of sand that widens into dunes at three places. It fades out where the harbour begins. See the [sandy coast](sandy-coast.md).

## Harbour architecture

These exteriors are part of the harbour. They keep all three existing wall footprints, the two counters, both deck entrances and the sightline from the benches. No new ground props are needed.

- **5A** — [Harbour house styles](../src/props/houses/harbour.js) reuse the terracotta lantern cottage for the keeper and the flower-box cottage for the fisher. The keeper shares the tower’s teal trim. The fisher’s net and cork floats face the west landing.
- **5B** — The storehouse reuses the mill cottage frame with its gable turned towards the quay. Loading doors, a brass latch on each leaf, a warm high window and two shuttered side hatches replace the residential entrance and chimney. These are visual details only.
- **5C** — The [gear counter](../src/props/items/market.js) takes its canopy and dimensions from Oharu’s stall. Small coils, floats, thread spools and folded netting replace the duplicate catch. The village still uses Oharu’s original fish stock. The indigo counter retains its ice trays and weighing scale.
- **5D** — Lifebuoys, painted paddles, anchor signs and amber wall lanterns are baked into the corresponding building or stall. No new light sources or individual prop draw calls are introduced.

Use the cameras `headland`, `keeperHome`, `fisher`, `cargo`, `tackle`, `marketFront` and `wharf` for the views. To inspect individual assets use the prop studio with IDs `house-harbour-keeper`, `house-harbour-fisher`, `house-harbour-store` and `market-harbour-supplies`. The buildings keep the existing harbour preview's three solid passes plus a shared glow pass per building.

## Coastal railway and work yards

The coastal railway moves the entire train loop inland. [The rail profile](../src/world/railway.js) keeps a level section at each station. The extra room tapers at the lake outlet and around the village platform to protect the dry path and river crossing. Sleeper spacing, carriage offsets, station locations and trestle endpoints follow this profile. The footbridge, village path and bench coordinates stay fixed.

The west yard has a drying net with floats and mooring line. The east yard has a cargo pallet, crates, barrel and folded net. Their footprints are in the shared coast blocker list. The supply counter carries two suspended rods. A local material effect warms the goods under both awnings at dusk without adding point lights. Review with `z=coastwide`, `z=dockside`, `z=drying` or `z=freight` and compare `t=day` and `t=night`.

## Verification

Run `node --test tests/unit/harbour-layout.test.mjs tests/unit/harbour-architecture.test.mjs` for the paths, bench return and coast profile. Use `?footprints&enter&nosave` for the movement audit. Check both directions on foot, step from the grass onto each quay, sit and stand at the bench, and inspect the dusk sweep in motion before release.

## Market net yard

The second rack reuses the west drying net at 85% scale. It sits on grass behind the striped gear stall, toward the freight pallet, clear of the bridge approach. Leave the working strip on its quay side free. Check the close view with `z=netyard` and the approach with `z=marketYard`.

## Phases 6 and 7 — main wharf, fishing market and fleet

Open `?enter&nosave&t=day&view=zone&z=fleet` for the completed harbour layout. Use `t=night` for an identical view after dark. The fleet now loads with the D layout. The base world and the lake retain their original assets.

- **Boats** — Use `z=cutter` for the teal wheelhouse boat and `z=launch` for the open vermilion boat. Both use the lake skiff hull with different scales, paint and fittings. The boat ends of the ropes follow heave, roll and pitch. The pole ends stay on the quay. Use `z=channel` for the markers.
- **Wharf** — Use `z=baskets` for the catch, `z=pots` for the traps, `z=porter` or `z=cartside` for the cart and `z=goods` for the unloading area. The baskets take the folded net’s spot. The net still appears on the gear counter and in the small boat. Use `z=cargo` for the hanging sign and `z=dockside` for the pennants.
- **Checks** — Run `node --test tests/unit/harbour-*.test.mjs`. The marine tests sample the actual prop footprints, both boat envelopes and the moving line endpoints. Run the full-day movement audit again before release.

### Platform and water

The market and keeper platforms share a weathered timber palette. Each plank has fasteners and short streaks of grain. The visible piles carry metal collars, bound rope and crossed timber supports. Two lower boarding treads occupy the opening between moorings. They are scenery and do not allow water entry or sailing. The transition at each bridge landing uses the same surface function for rendering and walking. Inspect with `z=approach`, `z=timber` and `z=braces`.

The wheelhouse panes use one mesh and the dusk factor shared with the market. A vertex shader moves the pennants below the cord. Both channel markers share their positions with the sea shader, which approximates expanding ripples, hull colours and the cabin reflection without a second scene pass. The handcart and traps stay in the freight area. The baskets leave a walkable strip round the outer corner.

## Phase 8 review · railway and coastal connectivity

Open `?enter&nosave&t=day&view=zone&z=inlet` for the two crossings. Use `westJoint` and `eastJoint` to inspect the landings. The shallow footbridge meets the widened deck shoulders at boards 4 and 37. The approach stays level, with the same worn planks, fasteners and rope-bound piles on each side. Keep the path between the rails free of props.

Use `railShore` to inspect the bank below the railway. The seabed tint stops at the water, grass fades into a narrow sandy lip and three pairs of pale granite rocks sit offshore. The existing rail alignment stays in place.

[Harbour swell](../src/world/harbourSwell.js) advances one wave clock per frame. The sea, bay, two boats and buoys sample a travelling crest at their own positions. Hulls roll less than the markers. At selected crests the wash reaches its impact frame at age 0.53, with softer spray on the sheltered inlet rocks. Check `fleet` and `tidal` at dawn and noon under clear skies and rain. Weather and tide affect speed, amplitude and spray without restarting the waves.

### 8A and 8E

The two rail ribbons face upward along the D loop. The train still follows the same profile, gauge, stops and timing. Across the river, the planks and handrails follow short chords between sampled track positions. Continuous timber beams and three bays of side bracing sit between stepped stone abutments. Inspect with `z=inlet&trainAt=1.58` and `z=railShore`.

One shielded cap light sits on each inland footbridge end post. Both use the market dusk value and shade only the merged timber mesh. The sea-facing rail remains low and clear. Compare `z=westJoint` and `z=eastJoint` with `t=day` and `t=night`. No path or collision change.

### 8B through 8D

At the river mouth, [the water shader](../src/world/waterLook.js) blends the river ribbon and harbour cap through the same patch of green and turquoise water. Their ripples share planet coordinates and the swell clock. The downstream current spreads into the bay, slows near the banks and meets the incoming swell. Irregular glints fade beneath the trestle. The river mesh follows the bay displacement only at the mouth. Inspect the join at `z=inlet` and `z=railShore`. The museum lake keeps its own shader.

[Coastal walks](../src/world/coastWalk.js) supplies the curves for ground colour and route tests. Follow the worn ground from the west platform to the cottages, lighthouse and overlook. The market has separate short approaches from the planks to the storehouse and net yard. These paths add no collision surfaces or new villager schedules.

Low flowering shrubs and sprouts use the existing garden batch on both railway approaches. Keep the river view, track and access to the drying yard clear. Use `z=keeperWalk`, `z=quayWalk` and `z=coastwide` to review the two sides.

### Release scope

The branch keeps the original world as the default until world integration. Before changing that default, reconcile the existing arrivals, lighthouse dig site, market slot, rail stops, shoreline and harbour coordinates with the new layout. Villager schedules are separate.

## Phase 9 village life

Use `?enter&nosave&view=zone&z=coastwide` with the clock running. For inspection, add `&phase=1.45` for evening or `&phase=0.35` for daytime. A fixed phase holds the itinerary while the characters and water keep moving. Walkers still need time to reach a new stop after jumping the clock.

| Phase | Behaviour to review |
| --- | --- |
| 9A | One itinerary per existing walker. Travellers enter through the market gate and use opposite sides of the wooden footbridge. |
| 9B | Gonta pulls in a line, unloads the catch, works at the drying rack and fishes from the outer end. |
| 9C | Oharu receives the basket, tends the fish counter, then leaves for her village stall. The couple can share food, tend the net or sit together. The existing delivery takes priority every third evening. |
| 9D | Mina practises knots, studies the lighthouse and scans the coast with her spyglass. On selected clear nights she stays out to watch the stars. |
| 9E | Kenta carries a crate between stops, balances, pretends to steer, looks for shells and skips a pebble. Mina shows him a knot and watches his throw. |
| 9F | Nagi runs the tackle shop and Mio tends the seafood counter. Daikichi and Shizuka keep their village square schedules. Jiro alternates between a west-side and east-side fishing trip with a lake day in between. |
| 9G | Sea phase, breezes, rain and the passing train affect the routines. Heavy rain sends the harbour crew to shelter outside protected work windows. |
| 9H | Check arrival, interruptions, seat priority and the handoff clock. The player keeps a claimed seat. Paired actions wait for both walkers. |

The shared controller and character rigs remain in charge of walking, facial movement, sitting and hand contact. The harbour layer is in `src/npc/harbourLife.js`, `src/animation/harbourWork.js` and `src/characters/villagers/HarbourTools.jsx`. Long trips use a brisk cadence of at least 0.15 world units per second. Local movements retain each villager's normal pace. Oharu still lives by the harbour and carries the catch to her town stall. Mio and Nagi were approved on 17 December 2026. Both share the existing adult rigs, with separate model configurations, faces, work clothes, shop dialogue and customer greetings.

The tackle shop opens first and closes last. Mio takes over the ice trays while Oharu works from the customer side. The shops close in heavy rain. Both sellers use the rear of the market as their off-duty exit. Jiro leaves from his lake pier, follows the road to the lighthouse, and uses the footbridge for the east platform. For a fixed-clock test use `&phase=-.31` on save days divisible by four for the lighthouse, or days with remainder two for the wharf. At the default day speed the first trip ends before the knot lesson and the second ends before Gonta resumes fishing. On wet days Jiro stays by the lake.

Run `node --test tests/unit/harbour-life.test.mjs` for six days of scheduled work positions, guest conflicts, bridge journeys, weather and interruptions. With the game served locally, run `npm run audit:footprints -- --harbour --days 1` to include the registered world obstacles and sample live movement. This accelerated audit jumps between periods. It cannot prove that every scene plays out over six uninterrupted days.

## Phase 10 • Sailing and shore life

Board the striped skiff from the market platform with the regular interaction prompt. Cast off, then steer with the walking stick on mobile or WASD and arrows on desktop. Release to coast. Hold back to slow through neutral and reverse. At either platform, approach slowly alongside the landing until Dock appears. Only the two registered landings accept a transfer. A reload returns the skiff to its last completed berth.

The [helm and dock registry](../src/world/seaHelm.js) are shared by the [trial](sea-trial.md) and [regular play](../src/world/seaRide.js). The trial uses a repeating trip for review. Regular play sends Gonta to the cabin boat on alternate clear days during his second fishing block. He must reach the landing before the trip can start. His land actor stays hidden while away. The boat yields to the skiff, sets its floats and comes back through the buoy channel.

See [harbour wildlife and lighting](harbour-gulls.md) for gull routes, the sanctuary, gestures, wind and the beacon. At low tide two small crabs can emerge on the lighthouse rocks in dry daylight. The [crab controller](../src/world/tideCrabs.js) samples the actual rock mesh once, then interpolates across the surface. Existing blue waves remain a separate night effect.

Run `node --test tests/unit/harbour-*.test.mjs tests/unit/sea-*.test.mjs` to check paths, vessel interactions, transfers, the crab habitat and the shoreline.

## Walking on the waterfront

Pip uses the same deck level as the player. The sea boundary follows the terrain height around the planet, with dry exceptions for the mapped wharves and connecting bridge. Travel by boat suspends Pip's ground movement and collision registration. He returns at a free point near the player at the arrival dock.

At the lake, `walkDeck.js` measures the pier in its local frame. Keep the planks, outboard posts, bench, tackle and mooring aligned when changing its width. The boardwalk extends through the lake blocker only inside the playable strip. Test both sides of Jiro's approach, a sideways step off the pier and a boat return.

### Talking across the counters

The counters keep the player 0.77 units from Mio and 0.94 from Nagi, and a chat needs 0.62. While either is at work, [`talkReach`](../src/talk/reach.js) also measures from the front of their counter. A customer standing beside the player still comes first. If a counter moves or changes size, run `node --test tests/unit/harbour-sellers.test.mjs` and try the bubble on a phone-sized screen.

### Seller animation review, phases 1–3

Mio and Nagi use [merchant entries](../src/npc/harbourLife.js) with their own [cast profiles](../src/characters/villagers/cast.js), shared travel and secondary motion. The [seller layer](../src/animation/sellerMotion.js) times gaze and arm contact together. The original fallback uses an eight-second sweep for Mio and a 9.6-second two-handed cycle for Nagi. During live shop work the phase 4–6 action sampler below supplies the pose. Greetings, conversations and Mio’s gull response interrupt contact.

If a counter changes, check the rear boards in [market props](../src/props/items/market.js) at the installed scales of 0.83 for seafood and 0.72 for tackle. Inspect palms from behind, then check the eyes and greeting from the aisle. Use `?enter&nosave&out&t=day&view=zone&z=watch&npc=mio&wa=.89&wh=.87&wd=1.32` and repeat with `npc=nagi`. Run `node --test tests/unit/seller-motion.test.mjs tests/unit/fitted-routes.test.mjs tests/unit/live-motion.test.mjs tests/unit/walk-personality.test.mjs`.

### Harbour sellers, phases 4–6 (review draft)

Keep the approved seller geometry and adaptive ink. The [shop routine](../src/npc/shopRoutine.js) picks a task when the previous one ends. Schedules still belong to [harbour life](../src/npc/harbourLife.js). [Arm and head poses](../src/animation/shopActions.js) and [counter stock](../src/characters/villagers/CounterStock.jsx) sample the same progress. The rear working stock is separate from the baked customer display. Hand positions come from the live forearm bones. On leaving work the goods return to the stall.

| Seller | Signature actions | Other behaviours |
| --- | --- | --- |
| Mio | Present a fish, arrange fish and prawns, scatter ice, weigh on the sliding pan, wipe the counter, call to passers-by, protect the catch from a gull | Wave, point out stock, look to sea, hold the apron, check the catch and pack up |
| Nagi | Flex a rod, wind line, tie a knot, polish a reel, sort floats, examine a float, adjust his beanie | Nod, demonstrate gear, lean on the counter, secure his cap, shelter tackle and close |

The existing market gull triggers the shoo. A customer arrival returns the held item before the welcome, pointing gesture and demonstration. The nearest counter handles the player. Neighbours can turn to each other when both are free. Talking and travelling release the seller pose. Use the original closing times, including early closure in heavy rain.

| Visitor | Window as a fraction of the period | Stop |
| --- | --- | --- |
| Oharu | Morning, following the handoff and before her village shift | Existing fish counter |
| Gonta | Day 0.31–0.34, after net work and before his stretch | Tackle |
| Jiro | Day 0.39–0.45 on his east fishing days, weather permitting | Tackle on the return to the lake |
| Gonta | Day 0.65–0.71, after the sailing window | Seafood |

Check the schedule, interruptions and walking routes with `node --test tests/unit/harbour-life.test.mjs tests/unit/harbour-sellers.test.mjs tests/unit/seller-motion.test.mjs` and the live footprint audit. Review the working items from behind the counters. The awnings and front displays obscure parts of the hands from the customer side.

### Stall-side visits and shared events (6B and 7A–7G)

[The harbour scheduler](../src/npc/harbourEvents.js) uses simulation seconds. One seller can leave at a time. The walker uses the regular harbour route and starts the break timer only on arrival. Allow 13–20 seconds for a visit, with one greeting for a passing player or walker. A customer, conversation, occupied landing, rain, sailing or closing time ends the visit. Mio waits for Oharu to finish her morning work. The shared controller handles walking and the seller pose handles the stationary gesture.

| Phase | Trigger and behaviour |
| --- | --- |
| 7A | A gust lifts the awnings, cork line and nets, raises spray and prompts the flock and sellers to react. |
| 7B | Two fish breach in sequence. Each disturbs the surface at takeoff and landing. |
| 7C | The gull reserves the market visit. A clear landing and an available Mio let it hop up to the stall and get shooed away. |
| 7D | On selected evenings a seller pauses by the stall while the light changes and birds settle. |
| 7E | A low-tide crab crosses the boards. Nagi bends forward and the crab retreats if approached. |
| 7F | Leaves and petals drift past the moorings. |
| 7G | A night window aligned with the blue swell adds glowing fish trails and rings at the moorings and gate. |

Only one event runs at a time. A customer has priority over ambient gestures. Reuse [the harbour effects pool](../src/world/harbourMoments.js) for transient details and keep bird landings in [the flock controller](../src/world/harbourGulls.js). Test the six-day schedule, interruptions, tide windows and both return paths in the harbour life suite.

### Seller motion integration (Phase 8, 19 December 2026)

KT approved the outdoor gestures and seven harbour events. Keep the approved shapes, silhouettes, shared adaptive B outlines and hand targets. The harbour gust envelope feeds the shared secondary motion driver. Mio’s hair, apron and sleeves respond at full profile strength. Nagi’s beanie stays attached to the hair and his profile uses 75% strength. Reduced motion scales the response to a quarter and conversations suppress it. Check walking, braking, gust and return to rest in `/travelstudio.html?secondary&group=8` beside Oharu. Run the [live motion tests](../tests/unit/live-motion.test.mjs) alongside the harbour suite.

The inner helm target is 0.55 units per second, with 1.04 offshore. Straight cast-off assistance leaves more room when the fishing boat is nearby. An empty slip is navigable. The deck footprint, posts, bridge, buoys, shallows and live cabin boat still constrain the route. Passing alongside the cabin boat uses its heading and lateral clearance. See the sea helm tests for occupied and vacant approaches.

A touch never freezes the helm (KT, 23 December 2026: the skiff stuck fast between the buoy and Gonta's boat). `fend` moves the hull off by the small overlap and keeps the turn where it can, and throttle against an obstacle still swings the bow. The cabin boat's clearance is measured along both of its axes, so the gap between its bow and the buoy is as wide as it looks. After moving a buoy, berth or rock, check that no position is a trap with the test of that name.

## Open sea

The player can cross the southern ocean and follow the coast around the planet. Only the fish market and lighthouse allow docking. The [helm](../src/world/seaHelm.js) keeps the authored approach coordinates near the piers. Beyond the channel it advances along the water sphere and transports the bow direction across each step, including over the south pole. The outer chart extends by arc length. Use `normal`, `project` and `heading` for positions and orientations. Do not calculate offshore distances by subtracting chart coordinates.

Use the same sea cap and bay boundary as [the water meshes](../src/zones.jsx). Test the hull against actual depth and spherical obstacle distances. The pier and scenery can leave view while the skiff and shared wake stay visible. Keep the boat, seat, reflection and wake in the same frame. Check a full circuit, a pole crossing, reverse off the far shoal and docking at both platforms with the [sea tests](../tests/unit/sea-helm.test.mjs).
