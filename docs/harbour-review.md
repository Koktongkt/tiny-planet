# Harbour and lighthouse review

This local draft is opt-in. Use `?coast=D&enter&nosave&t=day&view=zone&z=coastwide` for the full layout. Change `z` to `headland`, `wharf` or `review`, or use `t=dusk` and `t=night` to inspect the lamp. Omit the zone camera for play. The released layout remains the default.

## Coastal layout

The two landing edges taper to ground height. Leave the plank ends bare. Keep the fishing boats moored off the market side and both entrances open. Use the curved footbridge for crossing. The train has its own trestle.

- [Layout and paths](../src/world/harbourPlan.js) supplies the deck and collision coordinates, keeper's stepping stones, bench, plantings and skerries. The player and villagers share deck heights.
- [Timber](../src/world/coastalWood.js) uses the existing pier palette and follows the sphere. [Shoreline](../src/world/coastReview.js) eases the west lawn into the natural coast.
- [Sea](../src/world/harbourWater.js) supplies a continuous wave field for the two water caps. The shallows use a sandy colour gradient. The wakes, reflections and light path are shader approximations. The lantern and water use the same clock and angular rate.
- [Keeper grounds](../src/world/Headland.jsx) batches the existing prop recipes. The bench uses the shared seat actions. The signal light activates at dusk. Keep the lighthouse model in review until approved.
- [Harbour](../src/world/HarbourDraft.jsx) reuses the lake skiffs and house styles. The bread baskets are opt-in for the indigo kiosk. [Villager routines](../src/npc/routines.js) give Mina and the dock boy distinct browsing and shore stops while keeping the fish delivery schedule.

## Verification

Run `node --test tests/unit/harbour-preview.test.mjs` for the paths, bench return and coast profile. Use `?coast=D&footprints&enter&nosave` for the movement audit. Check both directions on foot, step from the grass onto each quay, sit and stand at the bench, and inspect the dusk sweep in motion before release.
