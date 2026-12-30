# Village Square planting

The lantern entrance keeps a matched pair of flowering shrubs on either side. Beyond
the gate, a longer bed bends along one fence. Smaller groups settle behind the
benches and along the bakery pond. At the turn by Oharu’s stall, three shrubs lead
towards the grey and pink cottages. The opening between them stays grassy so the
[apple orchard](orchard.md) comes into view.

[The studio layout](../src/world/studioLayout.json) holds all 44 flowering bushes
and their 142 blossoms. Each position is in the square’s local frame.
[StudioGarden](../src/world/Square.jsx) draws the same layout on desktop and touch.
Keep the existing props, their flower counts and the 16 occupied garden cells when
adjusting the beds. The bushes are low scenery. The [delivery trolley](../src/world/GateDelivery.jsx)
already reads their positions and allows a radius of 0.16 times each bush’s scale.

Run `node --test tests/unit/market-planting.test.mjs tests/unit/market-square.test.mjs`.
Walk through the gate in both directions, check the trolley handles, cat landing,
letterboxes and seats, then leave through the cottage gap. Check the sakura,
persimmon and sunflower finds near the fences, including where the player stands
to collect them.
