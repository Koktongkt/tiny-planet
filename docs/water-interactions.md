# Water interactions

[Shared frameworks](README.md) · [Memory checklist](memory-framework.md#memory-checklist)

## Adding a contact

Mount one [WaterInteractions](../src/world/WaterInteractions.jsx) around the emitters in a lazy region. It lives in the planet frame, outside any local actor transform. Supply the actual surface radius after the shore drop. At sea, also supply the same [wave height](../src/world/harbourSwell.js) used by the boats. The two regions have independent storage and use the same [implementation](../src/world/waterTrail.js).

1. Obtain the regional field with `useWater()`. Use the shared simulation clock in seconds. For a local duck or pond position, convert to a planet-local unit normal with `pointOnLake`. For an articulated object, transform the contact through its local matrices before normalizing.
2. Call `impact(normal, time, radius, strength, seconds, splashHeight)` once on a contact transition. Do not repeat it every frame while submerged. The fixed pool recycles the oldest of 24 events.
3. For continuous motion, create a private `useTrail(halfWidth, bowLength, lifetime, spread)` per actor. Lengths are world units. Call `move(trail, normal, forward, time, strength)` while in contact. Reverse the tangent for astern motion. Speed comes from actual displacement. Past directions stay fixed through turns. Large jumps and clock gaps reset the emitter. Stop submitting to let the old wake expire.
4. Use `lift(normal, time, ownTrail)` for small secondary reactions on nearby floats and resting hulls. This is a local visual approximation. Collision checks, docking, AI and sea navigation retain their own controllers.

## Current owners

- [Duck family](../src/world/LakeDucks.jsx), [pond wildlife](../src/world/PondNeighbours.jsx) and [fish](../src/world/LakeLife.jsx) share the lake with the [rowboat](../src/world/Lakeside.jsx). The oar contact uses the blade near its tip. Keep it aligned with the [paddle geometry](../src/world/lakeProps.js) and [stroke phase](../src/world/lakeRide.js).
- [HarbourScene](../src/world/HarbourScene.jsx) owns both vessel trails, contact splashes for gulls and passing wake responses. Preserve the independent mooring and navigation rules in the [harbour guide](harbour.md).
- Each trail stores 40 reusable samples. Each region owns one indexed geometry and one transparent, single-pass material. The lake allows 4,600 vertices and the harbour 3,800. Recheck worst-case simultaneous impacts before adding emitters. No full-screen pass or additional render target is needed. React releases the material, the batch disposes its geometry and each hook unregisters its trail on unmount.

## Verification

Run `node --test tests/unit/water-trail.test.mjs tests/unit/lake-*.test.mjs tests/unit/harbour-*.test.mjs`. Run the [production checks](memory-framework.md#regression-checks) and the touch boarding test. Compare day and night at `?out&at=lake` and `?out&at=harbour`, with touch and orbit views. Turn, stop, reverse at sea, dock and revisit. Check both blades, fading after a stop, individual duck trails, frog impacts, submerged turtles, fish re-entry, buoy motion and the absence of trails across fast travel. Compare real Safari and Home Screen play separately.

The lake skiff uses `rowboatScale` in [lakeRide.js](../src/world/lakeRide.js) for its horizontal footprint. Scale the hull, oars, grip positions, reflection and wake together. Keep the seat height and vertical stroke in world units. The harbour shares the hull builder and retains its own dimensions.

For a directional water contact use `sweep(normal, forward, side, time, radius, strength, seconds, drift, splashHeight)`. The sign of the side mirrors the curl. A positive drift travels aft. Use an entry and release for an oar, a foot beat for a duck, a flipper reversal for a turtle and a wet landing for a frog. The harbour uses alternating stern curls. These borrow the existing impact slots and keep the contact tangent independent of subsequent turns.

The compact boat adds four small droplets when a blade enters and two on release. The last optional argument to `sweep` selects this short spray. Leave it unset for wildlife. The spray uses the same contact and vertex buffer as the curl.

[Harbour swell](../src/world/harbourSwell.js) supplies extra vessel heave only above .016 wave amplitude. The player boat and [seat](../src/world/seaRide.js) use the same sample. The cabin boat responds more gently. Keep the unmodified sea surface for the wake and buoys. The [helm](../src/world/seaHelm.js) limits forward speed to 1.04 world units per second offshore and .55 in the harbour. Verify with the sea and harbour unit tests and compare calm water with high-tide storm swell.

Each vessel owns one `hullSpray` sampler. The rising wave face can throw a short outward fan at the exposed side of the hull. The weather and tide amplitude controls the likelihood, height and droplet count. Clear water through .013 stays quiet. Each wave has a repeatable variation per vessel, so turning through the same crest cannot retrigger the spray. One fan and its foam share one existing event slot. Check the harbour in clear weather and high storm swell, including moored boats and turns.

## Damp footprints (approved B, 23 December 2026)

[Footprints](../src/world/Footprints.jsx) leaves prints on the path and the market square while the ground is wet: hers, nearby villagers' and Pip's paws. [Footfall](../src/world/footfall.js) finds each step from the walk cycle the rig already runs, so a new gait needs no extra events.

- KT compared strengths of .4, .65 and .9 and picked **.65**. `printStrength` scales it with the drying ground and fades it in a downpour.
- One instanced mesh of 144 prints, one draw call. It is hidden in dry weather, indoors and in orbit. The shader ages each print over 17 seconds and the CPU writes one instance per step.
- `printable` limits prints to the path and the square, off bridges. Villagers and Pip count within 4.5 units of her.

Run `node --test tests/unit/footprints.test.mjs`. In the game, walk the path just after a shower. The first rain day in a new world is day 3, with the rain ending at 14:00.

## Water rendering

[Shore distances](../src/world/shore.js) use sparse rows. Skip empty slices and
visit occupied cells in expanding shells, preserving the original order and
the sign of the nearest bank. The [shore index test](../tests/unit/shore-index.test.mjs)
checks both sides of the waterline against an exhaustive search.

[Wake batches](../src/world/waterTrail.js) share the centre and age of each
point between the two sides of one trail for one draw. Keep the complete
vertex and colour updates. Upload changed index spans when a strip moves,
including any pending span from a culled frame. Keep existing capacity,
impact timing and registration. Run the [buffer tests](../tests/unit/water-trail-updates.test.mjs)
with the contact checks above.

In [lake and river water](../src/world/waterLook.js), skip a local contribution
only where its existing mask or uniform is exactly zero. Keep the shared sky,
rain and surface shading outside those branches. In [harbour water](../src/world/harbourWater.js)
the added wake noise is nonnegative. The outer mask is already zero at a
scaled radius of 0.51, so the shader can stop before sampling either noise
field beyond that radius. Keep boat and lighthouse lighting active whenever
the lantern uniform contributes.

Compare identical camera, time and weather samples at the lake causeway,
river mouth, harbour and open sea in daylight, rain, dusk and at night.
Check both sides of each seam and the water close to the hulls. Never change
the physical swell, wake lifetime or navigation to save fragment work.
