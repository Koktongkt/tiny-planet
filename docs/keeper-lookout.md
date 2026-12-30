# Keeper’s Peak to the Meadow Lands

Walk behind the shrine to reach the Stone Window, Hidden Court and Whispering Lookout. For a high camera view use `?view=zone&z=lookout&enter`. The regular game loads the same landscape, pond cutout and collision boundaries.

Touch the standing stone to hear a three-second stone impact and bronze resonance at the court and see a light ripple. The projecting ledge has a player seat and a separate place for a guest. Pip can settle alongside the seated player when following.

## Visitors

On dry evenings Hoshino visits on game days 2, 6, 10 and so on. Ishi visits on days 4, 8, 12 and so on. The other evenings stay quiet. Rain cancels a visit without shifting the schedule. Both use their existing villager and resume their usual plans outside the visit. Hoshino also studies the court on mornings 3, 10, 17 and so on.

## Spring

A bird drinks on dry odd-numbered mornings. Wet ground after a shower increases the flow. Golden hour warms the water and stone, and luminous particles rise on nights 2, 5, 8 and so on. Occasional breezes carry seeds and petals toward the meadow. These events use the existing clock and weather without new save fields.

## Ishi in the Hidden Court

On dry mornings beginning on Day 5 and repeating weekly, Ishi stops at the sacred stone. He folds his hands behind him and bows once. On Days 5, 19, 33 and so on he also rests for a minute on the raised edge of the outer paving ring. His visit timer advances only at the destination and pauses for conversation. He then returns to his usual morning stretch. Rain and the change to daytime end the visit. Reloading the scene restarts the routine without adding save fields.

## Rear descent

Behind the shrine, eight stone steps surround one landing. Only the treads
and landing use the thin edge stroke. Each lantern sits on its own unoutlined
slab above the side rocks. The sandy trail resumes before the Stone Window
turn and lookout approach. Short grass and wildflowers break up the stone
border where the trail fades into the meadow.

Keep the visible treads and the collision raster on the same geometry in
`keeperDescent.js`. The player, Pip and villagers share the floor. Villager
routes use intermediate points through the turn. Run the keeper-floor and
keeper-descent unit tests after changing the slope, tread depth or blockers.

## Weathered columns

Two broken column pieces rest on the grass outside the Hidden Court paving.
The spring has a leaning shaft on the upper shelf and a fallen section on
the shelf beside the cascade. Their shared placement list in
`world/lookoutRuins.js` drives both the ruin batch and the four solid
footprints. Keep the seating ledge, stream and path through the Stone Window
clear when adjusting them.

Keep the high shelf shaft at 1.32 times its original height with a -0.085
radian lean. The court shaft uses 1.04 and 0.11 respectively. Both keep
their original width. Only the dressed stone, bases and collars carry the
Keeper outline. Moss and engraved discs stay outside the outline batch.
Each site has its own outline mesh centred on its stones so HorizonCull
measures the correct camera distance. Keep the stone fill shared.

## Meadow view

Whispering Lookout uses the approved elevated rear view B. It shares the bench entry and exit transition, with the camera 1.85 units behind, 0.56 to the side and 1.1 above the player. Only this slab uses that framing. Grass between the seat and windmill is up to 16% shorter with a gradual falloff, leaving the rest of the field unchanged.

## Slab collision

The slab entries in `KeeperLookout.jsx` provide oriented half-extents for the shared blocker list. Use the same turn as the stone mesh. Only the suspended lintel course has free space underneath. Test the low wall ends, both sides of the hidden stone, the lookout seat and the return path with Pip following.

## Planting the two approaches

[Keeper planting](../src/world/keeperFlora.js) uses the existing grass, fern and flower batches.
On the front climb, short tufts gather on the mossy waterfall shoulders. Taller grass and
a few pale flowers grow on the open western slope. Keep the shrine, stair treads, landing
and lip bare. The verge uses the same baked floor as the player because the waterfall
shoulders rise well above the hillside.

Behind the shrine, ferns gather beside the Stone Window, the broken columns and the spring.
Keep the two lantern bases and the paving ring visible. Lower cream and yellow flowers
lead past the seat into the meadow. Leave space in front of the seat and at the bird's
drinking spot. Each curved bed has its own seed. Preserve the camphors' original turns
when adjusting the woodland floor.

Walk up the front steps, then down the rear steps. Look back at the Stone Window from
the court and check the sightline to the mill from the seat. Run
`node --test tests/unit/keeper-*.test.mjs tests/unit/lookout-*.test.mjs` to check the
plants against the drawn rock, spring bank, visitors and walking routes.
