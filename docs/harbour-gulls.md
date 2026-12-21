# Harbour wildlife and the tide sanctuary

The approved gull uses a 5% larger head, two crown feathers, orange feet, cream plumage, layered blue-grey wings and spotted slate tips. The model scale is 0.068. Shared meshes in src/world/gull.js are cloned for independent poses.

HarbourScene starts one gull on a post, one on the water and one in flight. Their individual preferences are long perches, longer swims and extended solo flights. Only one bird at a time uses or approaches either platform. It can perch on a market-side post or land for short hops by the fish counter, tackle counter or west lighthouse deck. The gulls have no blockers. They check for nearby villagers and the player, avoid occupied landings, and lift off when approached. During daylight the middle bird occasionally leads a loose V with staggered takeoffs and landings. Dusk and heavy rain suppress new excursions.

## Sea navigation

The sanctuary is located at east.at(6.66, -4.65), facing the bay. Its centre is about 2.99 world units from the nearest drawn coastline. Leave the water between the two channel markers clear. The small decorative arches do not admit boats. Use the footprint of the entire structure including the submerged steps. Reserve at least 0.80 world units from the centre plus the moving hull envelope.

The sample route in tests/unit/harbour-passage.test.mjs casts off one boat at a time, shifts it sideways from the berth with its long axis parallel to the dock, then takes it to the channel. The route passes between the buoys before joining a circuit around the structure. The tests measure horizontal footprints, including a 0.04 allowance around the larger boat's half diagonal during turns. The circuit is a 1.56-unit radius in the local tangent plane. Future helm controls should also check the swept hull during steering, draft over the shallow berth shelf at low tide, other vessels, and release of the mooring ropes. The live helm checks the hull against the sanctuary, land, piers and other vessels.

## Keeper gate and lighthouse

The gate faces the beacon. Its centre and tested shipping route stay fixed. The double-wave seal and paired arches are visible from the lighthouse shore. The gate has chipped inner edges, fine cracks and small patches of moss and ivy alongside the old limestone lookout. The working tower retains its red bands, teal door, light sweep and collision footprint.

Gulls can settle on the lookout cap and on the upper lighthouse rail. The radius of each landing follows the local geometry, including the lighthouse scale. Longer approaches reserve enough time for a pause before the next flock flight. Keep the route test in bay coordinates even if the gate turns again.

## Phase 10D • Coastal breeze

The world clock advances one filtered coastal amplitude in src/world/wind.js. The weather sets its range. The harbour uses the same signal for foliage and grass, pennants, awning hems, drying nets, mooring ropes, gull banking and patches of whitecaps. Mina leans into gusts during her lookout pause. The sea retains its existing wave phase and tide. Trees outside the coastal band retain their original sway.

The cloth weights in src/world/harbourCloth.js are computed once for each prop. When moving a stall or changing its canvas shape, check the painted edge and ink outline together. Keep knots, upper net seams and wooden posts fixed. Run the coastal-breeze and harbour-passage unit tests after changes.

## Phase 10E • Harbour moments

Keep the existing stops and avoid extra actors. At the end of a market hop Mio can shoo the visitor once her greeting finishes. Jiro can receive one visitor on an unlit post per uninterrupted sea cast. Mina looks up at the working beacon during her evening stop. Every third evening Gonta and Oharu can exchange a glance once both reach the market bench. The player keeps priority. The moment stops when either villager leaves.

## Phases 10F and 10G • Dusk and beacon

The original tower geometry and paint stay unchanged. Only its own glass material warms. The beam and the sea use the same clock, rotation rate and light level. The existing sleeping behaviour settles the gulls at dusk. The sea shader reuses the swell and ripple field for the broken amber and silver paths, counter and cabin reflections and brief blue surf on clear nights. No boat controls or new colliders are introduced.

Run node --test tests/unit/harbour-evening.test.mjs tests/unit/harbour-passage.test.mjs for the interactions, lamp curve, landings and shipping clearance.

Swimming gulls watch both live hulls, including the fishing boat. A nearby hull triggers a climb into the bird's own circuit. Keep the landing clear until the hull leaves, even at dusk. The shared water contact emits the takeoff splash. Check both hulls in the harbour passage tests.
