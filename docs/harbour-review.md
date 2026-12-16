# Harbour and lighthouse review

This branch preview is opt-in. Use `?coast=D&enter&nosave&t=day&view=zone&z=coastwide` for the full layout. Change `z` to `headland`, `wharf` or `review`, or use `t=dusk` and `t=night` to inspect the lamp. Omit the zone camera for play. The released layout remains the default.

## Coastal layout

The two landing edges taper to ground height. Leave the plank ends bare. Keep the fishing boats moored off the market side and both entrances open. Use the curved footbridge for crossing. The train has its own trestle.

- [Layout and paths](../src/world/harbourPlan.js) supplies the deck and collision coordinates, clear walking routes, bench, plantings and skerries. The player and villagers share deck heights.
- [Timber](../src/world/coastalWood.js) uses the existing pier palette and follows the sphere. [Shoreline](../src/world/coastReview.js) eases the west lawn into the natural coast.
- [Sea](../src/world/harbourWater.js) supplies a continuous wave field for the two water caps. The shallows use a sandy colour gradient. The wakes, reflections and light path are shader approximations. The lantern and water use the same clock and angular rate.
- [Keeper grounds](../src/world/Headland.jsx) batches the existing prop recipes. Both ocean-facing benches use the shared seat actions. The signal light activates at dusk. Keep the lighthouse model in review until approved.
- [Harbour](../src/world/HarbourDraft.jsx) reuses the lake skiffs and house styles. The outer counter is a wet-market display with three ice trays. Preview the asset alone in `/propstudio.html?id=market-day-catch&her=0&spin=0&yaw=.38`. Keep the inner fish stall free of the lantern frame. [Villager routines](../src/npc/routines.js) give Mina and the dock boy distinct browsing and shore stops while keeping the fish delivery schedule.

## Shoreline and market revision

The review disables the old sea foam beads across the full coast and removes garden fences and stepping stones from both lawns. The paths in the layout still serve as clearance probes. [GraniteCoast](../src/world/GraniteCoast.jsx) draws small groups of pale granite below the lawn. Only exposed rocks generate droplets. The water shader adds a darkened submerged edge and broken wash. Use the `tidal` camera to review the waterline, or `catch` to check the outer fish counter. This branch keeps the proposed granite, spray, counter and fish crates behind the review switch.

## Verification

Run `node --test tests/unit/harbour-preview.test.mjs` for the paths, bench return and coast profile. Use `?coast=D&footprints&enter&nosave` for the movement audit. Check both directions on foot, step from the grass onto each quay, sit and stand at the bench, and inspect the dusk sweep in motion before release.
