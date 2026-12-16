# Camphor Forest · extended woodland and sacred clearing

The first Keepers planted the camphor. The uphill road looks directly onto the trunk. The lower loop passes remnants of an earlier settlement and branches to the far roots. The gate has been removed for this review to keep the roots visible. The Peak still uses KeeperGate. The approved crown and villager routines are unchanged.

## Land allocation

The painted oval in `src/world/forestGround.js` measures 10.4 × 8.4 in tangent-plane units, centred 0.5 west of the forest centre. This increases its area by 45% over the 8.6 × 7 draft. The soft paint edge and some tree crowns extend beyond the oval. At its closest the nominal boundary leaves 4.19 units to the reserved plot and 4.72 to the railway latitude. Both cottages now face the road on the eastern fringe.

Leave the forage region at 0.30 radians. The original house centres in `SCATTER_HOUSES` seed world placement, including the gathering exclusions. Moving these changes tree and navigation layouts as far away as the harbour. Use `HOUSES` for current doors, roofs, chimneys, colliders and woodland clearance.

The lower path joins the road at fractions 223/500 and 268/500. Its centreline measures about 13.6 units over the ground, with another 2.94 on the spur. Both reuse the original sand material. The shelf is 0.58 above the reference sphere, with curvature compensated to a radius of 1.48 and a smooth transition to the hill outside.

## Tree and foundations

The ten groups in `src/world/forestLayout.js` set candidate east, north and scale values. Trees adjust around forage spots, roads and houses, keeping trunks at least 2.18 units from the giant. Replace the old camphors only after seeded placement in `src/App.jsx`. The new trees use the shared instanced tree layer, and the ferns use an independent seed.

The giant trunk and seven roots form one continuous mesh in `src/art/trees/elder.js`. The tree kit scales room units by 1.25. The lowest ring sinks into the shelf. Only the raised shoulders extend the original trunk blocker. The opening faces local +z. The folded paper and engraved wave disc come from `src/KeeperAssets.jsx`. The braided rope and seal remain visible from both approaches.

The old foundation now survives as two broken arcs around the roots. Raised blocks and their collisions share the same coordinates in `src/world/forestLayout.js`. In `src/world/forestRuins.js`, the Keeper stone helpers build the broken column, its base and weathered blocks. The approach stones are low enough to walk across. Preserve that open strip if a gate returns. The rear approach ends on grass.

## Settlement along the lower loop

A roadside post leads into a western house foundation. Two column bases frame its threshold, broken courses turn the corners and scattered paving suggests a floor. The bend leads to a southern court with a fallen shaft, then an eastern threshold near the cottages. Keep the buildings incomplete and the old road visible between them. The shared wave carving links the settlement to the Keepers. The role of the buildings is a visual interpretation.

Use the four approved fragments from `lookoutRuins` in their original materials and outlines. The fragment positions and wall courses in `forestLayout.js` feed both the rendered geometry and the shared blocker list. Paving under 0.05 stays walkable. Keep the higher stones clear of both paths and picking spots.

Slot 1 is retired. Keep its coordinate in `DIG_SITES` for deterministic scatter and old save keys. Region metadata and live interaction prompts use `ACTIVE_DIG_SITES` with the original IDs 0, 2, 3, 4 and 5. Never compact the old slots. The legacy world keeps its independent layout.

## Planting Stones and Rain Basin

The main landmark is the western planting relief (B). Its three tablets tell the story of the first Keepers planting the sacred tree. The southern Rain Basin (A) retains its full study scale and suggests how the community might have gathered water. The shallow pool and leaves are static. The eastern threshold stays open.

The visible geometry in `forestLandmarks.js` and the shared blockers use the same anchors in `forestLayout.js`. A row of overlapping circles follows the tablet base. Both sites share one body, one outline and one carving pass. Leave the approach to the giant clear.

## Phase 4 · Forest floor

Keep the woodland boundary. Two smaller camphors inside the lower loop bring the grove to 36 trees. The final grove feeds the independent understory seed in `vegLayer.js`. Check the trail, stone and timber clearances in `VegLayer.jsx` before adding a shrub. This uses the existing seasonal plants and touch detail levels. Forest dressing loads with the outdoor scenery. The legacy tree and world modes skip it.

The western bank, southern edge and eastern slope each have a fallen log. Edit the endpoints and radii in `forestLayout.js` so the wood and shared collision circles move together. Short branches, leaves, earth stains and seven fragments of paving stay walkable. Three roots follow the western house wall, the court and the eastern corner. Recheck their contact points in `forestFloor.js` whenever the masonry moves.

## Phase 5 · Light under the trees

`ForestFloor.jsx` batches the ground colours, leaf litter and wood. The feathered sun patches under the canopy follow the shared daylight and weather shadow strength. They fade out at night. The base of the sacred tree reuses Keeper mist and motes at the height of the level shelf. Keep the approach and rope visible in all three clock presets. There are no additional scene lights.

## Verification

Run `node --test tests/unit/forest-layout.test.mjs`, the footprint audit and the desktop footprint smoke test. Inspect `?enter&nosave&t=day&out&at=forest` and `?enter&nosave&t=day&view=zone&z=forest-giant`. Check the road, the former gate positions, paving, root tips and rear clearing. Compare day, dusk and night at the roots. Check the broken paving and fallen wood from the lower loop. Character routines are a separate pass.
