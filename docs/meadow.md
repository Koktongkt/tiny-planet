# Windmill Meadow

Phase 1 combines the Windmill Highlands terrain with the wide, tree-free heart of Gentle Pastures. The grass extends to 0.82 radians, with a tapered edge before the railway and both reserved plots. Keep the inner 0.69 radians free of trees. The road, kite, hollows and mill yard have their own clearances.

The ground and the walking surface share the height function in `src/world/meadowRelief.js`. The mill and well sit on a 0.93-unit terrace. When adjusting the rise, check the silhouette from the Whispering Lookout slab and the walk up from the main path. The sails face the sea. The back of the tower faces the lookout.

Use `node --test tests/unit/meadow-relief.test.mjs` to verify the clearances and mill yard.

Phase 2 keeps six flower families in 18 groups. Grass and flowers use the shared wind clock, and the sails respond to the same gust at the hub. Retain the clear road verges, kite stake and hollows. The sightline from Whispering Lookout uses a local grass height adjustment in meadowLayout.js.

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

COUNTRYSIDE in meadowLayout.js places two signs, two groups of rolled bales and a disused handcart. The frames feed countryside.js and the shared meadow blockers. The handcart is separate from the millers’ working carts. Leave the meadow unfenced. Short grass trails retain 34% of blade height at the centre. Steep camera angles tip the grass cards so they remain visible from overhead. Preserve all three resting hollows. Keep the path from the lookout clear and leave the main field open. Check with node --test tests/unit/meadow-countryside.test.mjs, the mill tests and the live footprint audit. Compare the approach from the road, the western rise and the seated lookout view.
