# Camphor Forest · extended woodland and sacred clearing

The first Keepers planted the camphor. The uphill road faces the gate while the lower loop branches towards the original dig on the far side of the tree. Keep the end of that spur open for future Keeper stonework. The approved crown, dig coordinates, saves and villager routines are unchanged.

## Land allocation

The painted oval in `src/world/forestGround.js` measures 10.4 × 8.4 in tangent-plane units, centred 0.5 west of the forest centre. This increases its area by 45% over the 8.6 × 7 draft. The soft paint edge and some tree crowns extend beyond the oval. At its closest the nominal boundary leaves 4.19 units to the reserved plot and 4.72 to the railway latitude. Both cottages now face the road on the eastern fringe.

Leave the forage region at 0.30 radians. The original house centres in `SCATTER_HOUSES` seed world placement, including the gathering exclusions. Moving these changes tree and navigation layouts as far away as the harbour. Use `HOUSES` for current doors, roofs, chimneys, colliders and woodland clearance.

The lower path joins the road at fractions 223/500 and 268/500. Its centreline measures about 13.6 units over the ground, with another 2.94 on the spur. Both reuse the original sand material. The shelf is 0.58 above the reference sphere, with curvature compensated to a radius of 1.48 and a smooth transition to the hill outside.

## Tree and gate

The ten groups in `src/world/forestLayout.js` set candidate east, north and scale values. Trees adjust around forage spots, roads and houses, keeping trunks at least 2.18 units from the giant. Replace the old camphors only after seeded placement in `src/App.jsx`. The new trees use the shared instanced tree layer, and the ferns use an independent seed.

The giant trunk and seven roots form one continuous mesh in `src/art/trees/elder.js`. The tree kit scales room units by 1.25. The lowest ring sinks into the shelf. Only the raised shoulders extend the original trunk blocker. The opening faces local +z. The gate, folded paper and engraved wave disc come from `src/KeeperAssets.jsx`. The forest adds post caps and a braided rope around the tree. Keep the two post blockers aligned with KeeperGate at scale 2.5.

## Verification

Run `node --test tests/unit/forest-layout.test.mjs`, the footprint audit and the desktop footprint smoke test. Inspect `?enter&nosave&t=day&out&at=forest` and `?enter&nosave&t=day&view=zone&z=forest-giant`. Check the road, both gate posts, the front gap, root tips and rear dig. Review future ruins, lighting and character changes separately.
