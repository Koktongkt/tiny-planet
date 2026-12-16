# Old Forest layout review · phases 1 and 2

The first Keepers planted the giant camphor. The uphill road still faces the torii. The new lower walk passes the forest cottages and branches toward the existing dig on the other side of the tree. Leave the end of that branch free for the later stonework review. The shrine tree, rope, gate, dig coordinates and saves are unchanged.

## Space and ground

The gameplay region in `src/world/regions.js` remains a radius of 0.30 radians. Changing that radius also changes forage placement and the shared random sequence used by other regions. The visual boundary in `src/world/forestGround.js` uses an oval 8.6 units east to west by 7.0 north to south, centred 0.6 west and 0.1 north of the original centre. Those are tangent-plane dimensions. Planting extends past the soft edge in places to frame the road.

Three low banks and a shallow hollow use the shared terrain height function. The road joins are on the existing path at fractions 223/500 and 268/500. The winding walk measures about 11.7 world units over the ground and the dig spur about 2.25. Both reuse the sand material in `src/riverProps.jsx`.

## Planting

Edit the six stand groups in `src/world/forestLayout.js`. Each entry gives east, north and scale. Candidates step aside around the trail, houses and gathering spots or drop out if there is no space. Keep the original scatter in `src/zones.jsx` for the deterministic layout pass. In `src/App.jsx` the new trees enter the shared tree renderer and blocker list after that pass. Their original counterparts are excluded from the live zone blockers. `src/world/VegLayer.jsx` clears the trail after seeding.

## Review

Run `node --test tests/unit/forest-layout.test.mjs` and the footprint audit. Inspect `?enter&nosave&t=day&out&at=forest` and `?enter&nosave&t=day&view=zone&z=forest-giant`. Walk the lower loop both ways and inspect the cottage gap and the spur end. Future work covers shrine details, Keeper masonry, undergrowth and lighting. Character behaviour is separate.
