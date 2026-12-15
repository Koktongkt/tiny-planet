# Cottage furniture

[Framework index](README.md) · [Shared movement](characters/shared-motion.md)

## Review status

On 15 December 2026, KT approved Phases 1–4 for merge, including the shared furniture controller, side entry, interactive quilt and bed tidying.

## Player controls

| Place | E or main button | F or second button | G or third button |
| --- | --- | --- | --- |
| Bed | Sleep until morning | Nap for two hours | Rest |
| Armchair | Read | Sit | |
| Table | Make tea | | |
| Bath | Take a bath | | |

From the foot of the bed she walks around to the nearer reachable side. She sits facing out, swings her legs onto the bed and returns to the same side when she gets up. A new movement input cancels the approach.

Rest and Sit hold until Get up. Normal time continues. Only Sleep and Nap skip time.

## Quilt

Use **T** or tap **Tidy bed** while the quilt is rumpled. She walks to either side, turns towards the mattress, lifts the edge, spreads it and pats it flat. This is optional. Sleep, Nap and Rest are still available on an unmade bed.

A full night leaves the deeper folds. A nap leaves lighter folds unless the bed was already more rumpled. Rest preserves the previous arrangement. The optional `home.quilt` save field stores the amount, signed by the side she used. Missing or invalid values mean a made bed. Only the settled result is saved. Tidying does not advance time.

## Implementation

1. [Room](../src/home/Room.jsx) owns walking and camera movement. [Interior](../src/home/interior.jsx) supplies the layout and collision footprints. Use room coordinates and keep the standing target on free floor.
2. [Activities](../src/home/Activities.jsx) uses the walk and turn helper before starting an action. The furniture runner keeps the action locked during entry, a timed or interactive middle, and exit. The middle can wait for the tea recipe, Get up, or the sleep fade. Keep save and inventory effects in this runner.
3. [Furniture](../src/home/furniture.js) samples elapsed seconds on the same clock as the player rig. The room samples once per step. The camera, limb targets, expression and props read the same pose. The standing position remains the return point. Keep the continuous part of a new pose independent of frame count.
4. [Quilt](../src/props/items/quilt.js) owns the fabric shape and saved state rules. The [bed recipe](../src/props/items/home.js) uses `liveQuilt` to omit all rigid quilt panels in the room. [Bedding](../src/home/Bedding.jsx) renders one dynamic mesh named `bed.quilt` at the bed transform, outside the static batch. The hem, side skirts and foot move with the top. Both poses sample the same surface. The renderer skips unchanged frames.
5. [Room batching](../src/home/kit.jsx) groups static furniture, matching contact shadows and compatible ink geometry. Preserve individual glow materials for switchable lamps. Leave movable parts out of static groups. Stop room-only effects when outside.

## Verification

Run `node --test tests/unit/furniture.test.mjs` and the sleep persistence smoke test. Visit `?enter&nosave&t=day&fastboot` on desktop and repeat with `&touch=1` on a portrait viewport. Use the house view for interior performance measurements. The home view measures the yard.

- Sleep from one side and nap from the other. Check the turned-down corner changes sides, reload and verify the state, then tidy with T and touch. Verify the prompt disappears and the day stays unchanged.
- Check the bed entry, legs, head contact, quilt clearance and wake sequence from both camera orientations. Repeat Get up after resting. Check the day stays unchanged during a short Rest.
- Sit and get up, then read through both page turns. Check movement returns after each action.
- Try barley tea with no ingredients and herbal tea through the recipe panel. Only a completed recipe should consume ingredients.
- Check bath entry, water level, partition visibility and exit. Walk outside and return to check lights and room effects.
