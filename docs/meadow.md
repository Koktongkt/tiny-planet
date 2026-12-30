# Windmill Meadow

Phase 1 combines the Windmill Highlands terrain with the wide, tree-free heart of Gentle Pastures. The grass extends to 0.82 radians, with a tapered edge before the railway and both reserved plots. The [bee farm](bee-farm.md) stands on the eastern one and draws the last stretch of thinning grass beside it. Keep the inner 0.69 radians free of trees. The road, kite, hollows and mill yard have their own clearances.

The ground and the walking surface share the height function in `src/world/meadowRelief.js`. The mill and well sit on a 0.93-unit terrace. When adjusting the rise, check the silhouette from the Whispering Lookout slab and the walk up from the main path. The sails face the sea. The back of the tower faces the lookout.

Use `node --test tests/unit/meadow-relief.test.mjs` to verify the clearances and mill yard.

Phase 2 introduced six flower families. Grass and flowers use the shared wind clock, and the sails respond to the same gust at the hub. Retain the clear road verges, kite stake and hollows. The sightline from Whispering Lookout uses a local grass height adjustment in meadowLayout.js.

## Planting from Wildflower Valley to Sunset Ridge

The [planting guide](planting.md) applies to all four approaches. In the valley, salvia follows one side of the mown trail and cornflowers occupy the opposite bank. Leave grass around the broken stone ring and along the view from the Wind Compass to the sails. Blue cornflowers repeat the colour by the orchard hay bales, with a break between the two groups. Climbing the ridge, look for buttercups below the trail and low daisies near the bell tree. On the descent from Whispering Lookout, let the colour end before the mill apron.

Each row in [meadowBloom.js](../src/world/meadowBloom.js) gives two ends in `millYard` coordinates, a half-width, a bend and a flower family. On the map with positive x to the right and positive y up, the bend is positive to the left of the line from the first end to the second. [MeadowField.jsx](../src/world/MeadowField.jsx) checks the existing grass samples against these curves after mowing. Reuse their seeds, positions and shading. Stems get shorter uphill while grass remains tall between the groups.

Run `node --test tests/unit/meadow-{bloom,planting,destinations}.test.mjs` in Bash. Compare the walk uphill with the view back into the valley. Check the approaches to the orchard, resting hollows, picking positions and stone ring on both desktop and touch.

Phase 3A retains the original teal wall colour (#4f8a80), the Dutch mill proportions and open lattice. The approved detail includes the stone plinth, teal shutters, framed windows on the lookout side, entry steps and brass fittings.

## Approved Windmill Hill (3B–3E)

The narrow canvas strips follow the actual four sail frames. Alternate rows are fixed to the crossbars and only the spans between them flex. The load sound follows the angle of the axle through the shared effects bus. The sound fades from full local volume at 0.8 world units to silence at 3.8 units. It stays off indoors. Calm evenings ease the rotation down.

The rack, loaded cart, millstone and barrel share placement, mowing and collision data in `MILL_EQUIPMENT`. Their details are drawn together by `buildYardEquipment` in `src/art/chibi/MillProps.jsx`. The smaller equipment sits within its parent footprint. The parked cart shares Genji’s cart geometry. The worktable and bench remain at their original positions. The chosen blue-roof cottage (Option A) uses the millWorkshop extra in the shared house builder. Keep the single rack inside the right-hand lean-to and the spare stone beside its outer post. The grain barrel stays behind the workshop. The parked cart sits on the right of the packing bench. The cottage grass follows the walls. Keep the porch and the millers’ carrying route clear.

The walk to the cottage uses the same points for thinning grass and tinting the terrain. Five small flower groups frame the yard. The central meadow stays open.

Run `node --test tests/unit/mill-*.test.mjs tests/unit/meadow-*.test.mjs` and the live footprint audit after moving any equipment. Check that the shared bench is available to the player and that neither miller is displaced when approaching the worktable, well or porch.

The approved cottage has a blue slate lean-to, honey timber, stone footings and flowering window box. Use the same gathered linen wheat sack in MillProps for the rack, table, carts, handoff and carry poses. The smaller bakery decoration is independent. Keep the sack origin at the centre of its flat base and the tie at 0.139 before scaling.

The packing bench is separate from the evening seat. Its top is 0.19 above the table origin. Keep the back edge free for Suzu’s stamp and Genji’s scoop. Review at 0.66 seconds for the dip, 1.21 for the press and 2.42 for the pour. The parked and moving carts use the same body and wheels. The moving axle rotates by distance travelled divided by the wheel radius. Check the handoff at 4 seconds and the shoulder carry at 6 seconds before changing the sack or grips.

## Miller’s Homestead (Phase 4 approved)

The kitchen beds, tools, laundry line, firewood and tea stump use the HOMESTEAD placements in meadowLayout.js. millHomestead.js batches the stationary pieces, with the washing pivoted at the rope and driven by the meadow gust clock. The garden terrace in meadowRelief.js supports the same terrain for feet and scenery. Keep the rear slope and meadow open. The existing well and its bucket are unchanged.

Suzu walks via the corner beside the round well before watering KITCHEN_BED. In millFamily.js preserve the approach from the fill stop and the shared clock. The drops in MillProps follow the spout only while sprinkling. The evening seat uses the same MILL_BENCH as the player prompt, with the original seat height and two reserved family offsets. The player takes priority. Check garden access, occupancy and return to standing with the mill tests and the three-day footprint audit.

## Countryside paths and details (Phase 5 approved)

The sandy road keeps its existing surface. MILL_APPROACH and the short well spur tint the terrain through yardWear, which takes the strongest wear at each junction. MEADOW_PATHS supplies the mown routes to the kite stake, western rise, hollow and Keeper descent. The western trail ends above the old cart for the future Sunset Ridge pass. Ground tint, mowing and the road stone filter use the same samples. Remove stones only after their seeded placement.

COUNTRYSIDE in meadowLayout.js places two signs, two groups of rolled bales and a disused handcart. The bale itself is the planet's shared one ([the hay](orchard.md#the-hay)). Birds that perch on a pile land on the top of its last bale (perchOf in meadowHomes.js). The frames feed countryside.js and the shared meadow blockers. The handcart is separate from the millers’ working carts. Leave the meadow unfenced. Short grass trails retain 34% of blade height at the centre. Steep camera angles tip the grass cards so they remain visible from overhead. Preserve all three resting hollows. Keep the path from the lookout clear and leave the main field open. Check with node --test tests/unit/meadow-countryside.test.mjs, the mill tests and the live footprint audit. Compare the approach from the road, the western rise and the seated lookout view.

## Wildflower Valley, Kite Hill, Sunset Ridge and the Forgotten Field (Phases 6–7 approved)

Keep FIELD_R at .82 radians. The valley follows the southern hollow and the raised kite stake keeps the original fly prompt. Leave the middle open. The former second resting hollow now holds the Forgotten Field. Preserve all three rest IDs, with hollow-1 at RIDGE_REST near the edge of the lone tree’s canopy. Keep the old cart and rolled bales in place.

Sunset Ridge gives the player a place to lie down at golden hour. The ridge tree uses shared puff foliage on a curved, forked trunk with exposed roots. Only this tree grows inside the seeded tree exclusion. The bronze bell and red streamer swing in gusts and the bell chimes nearby.

The Forgotten Field sits on a low knoll at east 3.34, north −2.37. Share COMPASS_X and COMPASS_Y between terrain and placement. The Wind Compass faces MILL along local positive Z. Keep the sightline between the two broken Keeper shafts clear and let grass grow through the broken outer ring. The descent from Keeper’s Peak needs no special planting exclusions. DESTINATION_BLOCKERS covers both shafts and the ridge trunk.

Run node --test tests/unit/meadow-destinations.test.mjs, the meadow and mill suites and the footprint audit. Check the mill from .38 above the compass and .54 above the lookout slab. The equal-area grid estimates clearance around meadow blockers with a .12 margin. It excludes the outer tree belt and unrelated scenery. Check the overhead view separately for perceived openness. Test lying down and getting up under the ridge tree.

## Wind Awakening, resting and weather (Stages E–F and Phase 8)

The compass uses the standard proximity prompt. Awaken plays the Wind Compass’s own spatial stone and air response and sends an eight-second ripple through grass and flowers. The spiral glows on gusts even without interaction. No save flag or reward is involved. The kite uses meadowGust for lift, banking and bow flutter. The ridge bell uses the same wind clock, with a 17-second minimum interval and a 2.65-unit outdoor listening radius. Keep the shared tree material and ink together when the bough moves.

Each hollow uses the same player rest pose. The camera eases from the reclining pose into a higher view after dark. Get up and movement cancel rest. Keep automatic idle and villager timings independent of the player's explicit rest.

meadowWeather.js derives dawn and evening from the signed solar phase. meadowAir.js draws ten low mist ribbons and 62 drifting petals and seeds in a single transparent batch. Rain suppresses mist and airborne litter, bends vegetation and darkens grass. Wet tips retain dew. The compass and moonlit tips add no lights. Check tests/unit/meadow-weather.test.mjs, then try the compass, all three hollows and kite launch, loop and reel in regular play.

## Cloud Sheep and actor spacing (Phase 9A–9F)

The selected flock uses four copies of one soft-blush model. There are no names or alternate breeds. Grazing uses the existing grass. The player can pet, hand-feed, brush for daily wool and sit with the flock. Pip can greet, play, guide a stray and rest beside a sheep. The nap requires room for his snout as well as the fleece.

### The calm flock · approved 24 December 2026

KT asked for a calm flock whose sheep don't read as one unit, then picked **spacing B** (1.5 units) and **grazing B** (0.75) from a three-step ladder of each. The spacing alternatives were 1.1 and 1.9, and the grazing ones 0.5 and 1. Both are the defaults of `makeFlock` in [cloudFlock](../src/meadow/cloudFlock.js).

- Six pastures and the ridge tree fill a dry day. Each move deals a new, uneven arrangement, so the outline never repeats. The leader sets off first and the sleepy one last. By day the nearest neighbour is about 1.4 units away (0.7 before). Pairs meet, then part.
- A graze keeps the head down for 6 to 12 seconds with small steps forward, then a look up to chew. Heads are down for about 27% of the grazing day (5% before).
- At midday and in rain they rest under the tree while one keeps watch, taking turns. At night they all sleep. A world that opens at any hour finds them already in place.
- Extend a sleep by raising `span`. Never replay the action, which lifts her head. If the way to her spot stays shut, a sheep settles where she is.
- A sheep picks a spot clear of every actor, not only of the flock: rabbits and birds rest in the pastures. If one sits down
  there while she is on her way, she stops beside it. Aiming for a taken spot made her circle it for minutes.
- [cloudMotion](../src/meadow/cloudMotion.js) eases speed and turning, steps the feet round in a turn and blends each change of action from the last pose shown. Pass it `span` and `turning(s, dt)`.

Check with `node --test tests/unit/cloud-flock.test.mjs`.

Regular play and the [review build](../studios/CloudSheep.md) use the same flock, daily wool IDs and [actor spacing rules](blocking-framework.md#moving-characters).

## Wildlife and company • 9G–10D

- meadowWildlife.js and meadowMotion.js own the small animals, their shared model templates, articulated parts, contact shadows and ground footprints. A bird in flight leaves the ground collision set. The passenger lands on and follows the sheep's animated coat.
- wildlife.js coordinates the five encounters with sheep reservations, Pip's follow controller, weather and the clock. Rain cancels outdoor encounters. At night look by the Wind Compass. A visitor cannot borrow a sheep already in use.
- meadowCompany.js supplies the mill family and visiting parties. The mill family takes turns while the player is in the meadow. Visitors come by booking ([the village diary](characters/village-diary.md)) and several parties can be there at once. They borrow the existing walkers, then return to their previous positions. The family outing pairs Yui with Sachi. The siblings share a visit. The player can join grain scattering, sheep brushing, watching Momo and sitting with Ishi. Brushing uses the normal daily wool limit.

### Five rabbits and six songbirds · 23 December 2026

KT approved the map of home patches. `MEADOW_HOMES` in [meadowHomes.js](../src/meadow/meadowHomes.js) holds them:
bold, shy, sleepy, curious and racer rabbits, two pairs of songbirds and two loners with a lookout on the hay.
[meadowHabits.js](../src/meadow/meadowHabits.js) gives each its own clock, moods and flights. Rabbits sometimes call on a
neighbour. Spots stay off solids, mown paths, the resting hollows and other animals. Between trips they graze, watch,
wash and doze, sit up tall to look round, scratch an ear, and stretch after a doze. `joy` in `MEADOW_HOMES` is how often
a dash ends in a happy leap: only the bold rabbit and the racer have it. How they move is in
[Rabbits](animals.md#rabbits--24-december-2026).

Now and then a songbird rides a sheep (KT, 24 December 2026). It stays 11 to 20 seconds, looks about and pecks at the
wool. The sheep is not reserved and does as it likes. The bird leaves if the sheep trots, hops, shakes or is being cared
for, by her or by a villager. A gust carries each bird on a curved flight downwind to a clear spot nearby. How they fly is in
[Songbirds](animals.md#songbirds--24-december-2026).

Shared moments never call an animal across the field. The sheep ride and the grain take birds within 4 units, Pip sniffs
the nearest rabbit, and a chase needs two rabbits that are already together. A moment with nobody in reach is skipped
for the next. The siblings and the millers still look at the bold rabbit's patch, which has not moved. The grass keeps five places
for small animals and gives them to the five nearest to her.

Run `node --test tests/unit/meadow-animals.test.mjs tests/unit/bird-motion.test.mjs` and `node studios/testWildlife.mjs`.

## Phase 11 • Regular play

[World](../src/game/World.jsx) loads [CloudFlock](../src/meadow/CloudFlock.jsx) as a separate chunk. Its [runtime modules](../src/meadow/) register care prompts, drive Pip and follow the visitors' bookings. Far sheep retain routes, grazing schedules and collision footprints while skipping pose and slope work. Small animals leave the collision set outside the active area. Grass bends around grounded animals and gusts affect the windmill sails.

The studio config enables a camera for selecting scenes. Normal builds ignore flockCam. The family visit looks for a clear pair of spots around the sheep before setting off. Check Sachi's footing when a second sheep grazes nearby.

Run PW_CHROMIUM=/path/to/chromium node studios/testWildlife.mjs for the deterministic browser checks. They step the animal controller and stage each destination. They do not simulate every walking route from the village or measure device frame rate. Use the existing checkFlock.mjs and testVisits.mjs for sheep motion, player care and Pip.

## December playtest changes

The six flower families in `meadowPlants.js` use instanced stems and folded petals. Shorter winter stems retain their heads. Low cover and three-dimensional blades share the same wind and foot trail. The three rest spots have short growth and the road stays clear. Sunset Ridge's tree casts a shadow without receiving its own moving shadow pattern.

The weather check in `wildlifeWeather.js` uses current precipitation. Meadow wildlife releases encounters and collision reservations during rain. Check both the onset of rain and the return to clear weather. The roof, feeder, sky, harbour, lake, lookout and forest also use this check.

### Orbit rendering

Keep full folded grass and flowers in walking views. At planet scale the grass cards remain, and each flower uses a five-triangle crown with its original instance transform and wind. Returning from orbit restores the close meshes.

## Who parts the grass

Her trail bends the grass and springs back behind her. The four nearest villagers and Pip part it too, through `uWalk` in [MeadowField](../src/world/MeadowField.jsx), filled each frame by `fillWalkers` in [footfall](../src/world/footfall.js). The shader loop ends at `uWalkN`, so an empty field costs nothing. The sheep keep their own `uFlock` slots. Drawing the meadow with four walkers in it measured the same as before within normal variation.
