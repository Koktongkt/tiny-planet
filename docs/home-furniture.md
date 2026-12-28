# Cottage furniture

[Framework index](README.md) · [Shared movement](characters/shared-motion.md)

## Review status

On 15 December 2026, KT approved Phases 1–4 for merge, including the shared furniture controller, side entry, interactive quilt and bed tidying.
KT approved Phases 5–7 with cooking animation removed, a cold stove until fuel is added, flowers clear of the bed, occasional visits from Pip and weather-responsive window light.
KT approved Phase 8 for merge with the three wardrobe palettes, bedside storage, selectable books, daily journal and decorating controls. Door, drawer, book retrieval and writing animations are deferred for a later pass.
On 25 December 2026 KT picked the picture mats and the softer furniture (below).
On 26 December 2026 KT picked the wall rim with round posts, with the plants, logs, desk and window views (below).
On 28 December 2026 KT asked for truer water, one bedtime animation with pyjamas, lamplight, a bubble bath and a reading view ([bedtime, bath and reading](#bedtime-bath-and-reading)).

## Player controls

| Place | E or main button | F or second button | G or third button |
| --- | --- | --- | --- |
| Bed | Sleep until morning | Nap for two hours | Rest |
| Armchair | Read | Sit | Books |
| Wardrobe | Change outfit | Decorate | |
| Bookshelf | Choose book | | |
| Desk | Toggle lamp | Write | |
| Nightstand | Toggle lamp | Drawer | |
| Table | Make tea | | |
| Either round-table cushion | Sit at the table | | |
| Seated at the table | Get up | Drink tea | |
| Bath | Take a bath | | |

She gets in at the nearest of three places: either side, or the foot. At a side she sits facing out and swings her legs onto the bed. At the foot she hops over the footboard. She gets up where she got in. Tidy still uses the sides. A new movement input cancels the approach.

Rest and Sit hold until Get up. Normal time continues. Only Sleep and Nap skip time.
At either cushion she faces the table and returns to her approach point. Drink tea is a repeatable barley tea sip. It leaves inventory untouched and returns to the seated controls after the cup is down. Make tea remains the separate recipe action.

## Quilt

Use **T** or tap **Tidy bed** while the quilt is rumpled. She walks to either side, turns towards the mattress, lifts the edge, spreads it and pats it flat. This is optional. Sleep, Nap and Rest are still available on an unmade bed.

A full night leaves the deeper folds. A nap leaves lighter folds unless the bed was already more rumpled. Rest preserves the previous arrangement. The optional `home.quilt` save field stores the amount, signed by the side she used. Missing or invalid values mean a made bed. Only the settled result is saved. Tidying does not advance time.

## Implementation

1. [Room](../src/home/Room.jsx) owns walking and camera movement. [Interior](../src/home/interior.jsx) supplies the layout and collision footprints. Use room coordinates and keep the standing target on free floor.
2. [Activities](../src/home/Activities.jsx) uses the walk and turn helper before starting an action. The furniture runner keeps the action locked during entry, a timed or interactive middle, and exit. The middle can wait for the tea recipe, Get up, or the sleep fade. Keep save and inventory effects in this runner.
3. [Furniture](../src/home/furniture.js) samples elapsed seconds on the same clock as the player rig. The room samples once per step. The camera, limb targets, expression and props read the same pose. The standing position remains the return point. Keep the continuous part of a new pose independent of frame count.
4. [Quilt](../src/props/items/quilt.js) owns the fabric shape and saved state rules. The [bed recipe](../src/props/items/home.js) uses `liveQuilt` to omit all rigid quilt panels in the room. [Bedding](../src/home/Bedding.jsx) renders one dynamic mesh named `bed.quilt` at the bed transform, outside the static batch. The hem, side skirts and foot move with the top. Both poses sample the same surface. The renderer skips unchanged frames.
5. [Room batching](../src/home/kit.jsx) groups static furniture, matching contact shadows and compatible ink geometry. Preserve individual glow materials for switchable lamps. Leave movable parts out of static groups. Stop room-only effects when outside.

## Phase 5 household activities

The [household timings](../src/home/household.js) link the gesture and prop. Keep interaction effects in the activity runner so a rendering frame never consumes an item or changes a save.

| Action | Motion and state |
| --- | --- |
| Cook | Cooking animation is paused for review. The pot stays closed. The existing recipe panel and auto-cook still call `finishDish` once on success. |
| Water | [Watering](../src/art/chibi/watering.js) solves each jet from the rose to a spot on the soil. Seven thin jets arc out, join near the can, break into drops and throw small splashes, with a last few fat drips as the can comes up. Outdoor beds use the same water. For the kitchen plant she steps onto a small stool (`stepStool`). Leaves and flowers bend from the soil (see [plants](#plants-and-watering)). The day stamp is written once the stream reaches the pot. |
| Curtains | The pair of pleated panels shares one opening fraction with the window sunlight. Closed panels stay still. |
| Lamp | The brass button depresses at the switch event and the light fades to the saved setting. Check both the desk and the nightstand. |
| Firewood | Walk to the shared reach point beside the pile and turn in place. Cancel an interrupted route. The solid flame layers start cold. Add a log is available all day. F tidies the pile without lighting it. The fuel timer begins when the log clears the opening and lasts three minutes of play. Sleep and Nap clear it, Rest does not. |

## Phase 6 companionship

[Mochi](../src/pets/Cat.jsx) uses the existing join state to approach the bed. She waits for leg clearance, jumps up, curls against the quilt and can remain asleep afterwards. A meal, petting or a held ball takes priority. She joins on the armrest for 90% of Read actions and jumps down when the player gets up. She comes to bed for half of Sleep, Nap and Rest actions (KT: not always), once the player is tucked in. The bowl, ankle rub and kitchen behaviours remain available.

[Pip’s yard controller](../src/pets/Dog.jsx) owns the decision to enter. [Visit timing](../src/pets/houseVisit.js) gives him a 35% chance once per eligible porch stop after three seconds. Play in the garden, feeding, fetch, gate waiting and sleep in his kennel stay outside. During a visit the yard controller pauses at the porch. [Indoor navigation](../src/pets/HousePip.jsx) uses [the same rig settings](../src/pets/dogConfig.js) and floor navigation as Mochi. Pip can settle by the bed, armchair, table or stove. After 35–50 seconds he heads back to the door. There is a ten-second fallback for a blocked route. Between activities Pip chooses a floor spot, naps or follows briefly. If the player leaves during the visit he rejoins her outside before the iris opens. The next visit requires a new porch stop and 150 seconds outside.

On 45% of visits, the pets can meet once near the rug. They both have to reach their marks before Pip gives two licks. Mochi taps his nose and Pip hops into a play bow. Meals, a held toy, a player action or walking between them ends the exchange. Sleeping and busy pets keep their routines. Use `?enter&fastboot&nosave&dogyard=visit` to select a visit and a playful mood for review. Availability and path checks still apply. Keep the player clear of the rug.

## Phase 7 atmosphere

[Hearth](../src/home/Hearth.jsx) masks three flickering flames and the coal bed inside the brass frame. The same heat value controls the floor decal in [Room](../src/home/Room.jsx) and chimney smoke. No point light is needed.

The room clock moves the window patch and tilts the beam around the sill. Dust drifts within the beam. Clouds and rain soften direct sunlight. [Rain on the glass](../src/home/RainGlass.jsx) uses one instance batch per arched window, hidden when dry. The tied curtains move at the hem while open. No indoor weather or pet state is persisted.

## Phase 8 · furniture and personal choices

The [activity prompts](../src/home/Activities.jsx) reuse the approach and facing logic. [CottagePanel](../src/home/CottagePanel.jsx) opens a native dialog after arrival. The room stays visible and the game blocks movement while the dialog has focus. The wardrobe changes the player's fabric colours through the existing rig. Everyday denim keeps the approved default. Meadow walk and Plum blossom are the approved alternatives.

[Personal choices](../src/home/personal.js) use stable outfit and book ids. A book selection changes the passage at the armchair. Surprise me restores random reading. Writing saves one editable page of up to 320 characters per game day. The bedside drawer transfers one unit at a time. Only base items known at load time can enter the drawer, excluding tools, unlocks and treasure. Decorate uses the existing placement controls and inventory. Save v9 keeps these choices separate from the quilt, lighting and room layout.

Run `node --test tests/unit/home-personal.test.mjs`. In the room try all three palettes, visit the bookshelf and read, transfer an item both ways, type game shortcuts into a journal page, and rotate or cancel decor. Reload without `nosave` to check persistence.

## Picture mats and softer furniture

KT's picks, 25 December 2026, from drafts shown beside the room as it was:

- **Mats:** B, "little pictures", over A (scalloped felt with daisies) and C (chunky braided wool). A ten-petal flower lies under the round table, Mochi's sleepy face in the kitchen and on the doorstep, the clover from the outside wall at the desk, and a cloud by the bed and in the bath. The beige mats they replace had no ink line and faded into the floor.
- **Furniture:** all of the draft. Flower poufs, a pink cushion on the stool, a round scalloped tablecloth, puffy kitchen drawers with daisy knobs and a tea towel, a pink kettle on the stove, a round-topped wardrobe with heart cut-outs, a chunkier desk lamp with a green shade, and Mochi's portrait in a round frame.
- **Room:** the timbers along the wall top were rounded (replaced a day later by one smooth rim, below), and the wall uses the props' warm ramp so its shaded side goes peach instead of brown.
- **Kept as they were:** the bed, fridge, armchair and Mochi's cushion.

The mats are in [softMats.js](../src/props/items/softMats.js). `flat(k, outline, y, h, colour)` cuts any outline into a soft flat piece, and `oval`, `petals`, `blobs` and `heart` draw the outlines. For a new mat, add a picture to `PICTURES` and place `<Prop id="pictureMat" opts={{ picture, w, d }} />`. Keep the ink line on the outside only, the height at or under 0.02 so feet stay on top, and small dots on the light sphere (`lo`). The doorstep mat belongs to the `steps` prop, so it also shows outside the cottage and on the title screen. The pouf's top stays at 0.103, where she and Mochi sit.

`flat` shares its vertices and has no underside, the drawer fronts are rounded boxes instead of puffs, and the timbers share vertices before the room batch copies them. The first build used extruded mats and puffed drawers and took the startup suite's `sceneMiB` to 269.37, over its 265 limit. This one measures 264.86 (main was 264.38), with the same look. That leaves 0.14 MiB, so measure `npm run perf:memory` before adding more to the room.

Run `node --test tests/unit/soft-mats.test.mjs`.

## Wall rim, plants, desk and window views

KT asked for these on 26 December 2026 and picked the wall top from three drafts:

- **Wall top:** B, one smooth rim with round-topped posts over the wall timbers, over A (the rim alone) and C (B with a scalloped cream trim). The old rim was a row of separate blocks, so its ink line kept breaking.
- **Armchair:** the gingham pillow leans on the seat and no longer sinks into the back and arm.
- **Plants:** domed soil with crumbs, pebbles and moss, a saucer, ribbed leaves on arching stems, and flowers with separate petals. The small pot beside Mochi's portrait is gone, at KT's request.
- **Logs:** growth rings, bark grooves, a round-post rack and two toadstools.
- **Desk:** heart drawer pulls, a scalloped felt mat with a sketchbook, a cat pen pot, books with a mug of cocoa, a flower jar, and a pegboard with bunting, a photo of Mochi and candy-handled tools.
- **Windows:** a small modelled landscape instead of a painted picture.

`RIM` in [interior.jsx](../src/home/interior.jsx) follows the wall from one side of the front door round to the other, and `sweep` rolls one rounded profile along it. `TIMBERS` places both the wall timbers' posts and the rim's.

### Plants and watering

[plants.js](../src/props/items/plants.js) holds the pots, soil, flowers and the three plants. `opts.part` splits a plant: the room bakes the `pot` into its static batch and [Activities](../src/home/Activities.jsx) draws the `leaves`. Each leaf carries a `hinge` attribute (the direction it leans and how freely it moves), which the fill and the ink both read in [leafBend.js](../src/home/leafBend.js). Thirsty plants droop. When the water lands the soil darkens, and the leaves ripple and lift. `besidePot` stands her on the nearest clear floor facing the pot. `flowerPot` is also used outside the cottage and on the title screen.

### Window views

[Outlook.jsx](../src/home/Outlook.jsx) models a village view (kitchen window and porthole) and a meadow with the windmill (left window) at real depth behind the wall. The shader keeps only what is seen through the opening, and leans the scene back so the high camera still sees the horizon. Time of day and rain tint it. Each window costs three draws, and none when it is off screen. The shapes are built once and owned by `memory.resources` as `cottage:outlook`. It loads with the activities, so it stays out of the startup download, and the loading cover waits for it.

### Room cost

Props marked `fit` in [kit.js](../src/props/kit.js) give small round parts only the facets their size can show. A single daisy had cost about 4,000 triangles. The alcove, bath walls, pots, pan and curtain rod now join the static batches. The room went from 144 draws and 888,000 triangles to 101 draws and about 658,000. Use `fit` for new small indoor pieces, and compare them close up beside the unfitted version.

Run `node --test tests/unit/cottage-details.test.mjs`. In the room, water all three pots, sit in the armchair, and look through each window by day, at dusk and at night.

## Bedtime, bath and reading

- **Sleep and Nap** share one animation and one camera. How she gets in and out depends on where she was when she chose the bed (Rest too). From either side she sits on the edge and swings her legs in. From the foot (`entrySign: 0`) she hops over the footboard, turns in the air and lands sitting, and hops out the same way. The view slides over (`p.pan`) to keep her in the picture at the foot. KT tried a separate view for each side and asked for the single view back. She changes in place with a puff of sparkles, climbs in, yawns, and is tucked up to the chin. The quilt rises and falls with her breath. She is back in her day clothes once she is up. Only Sleep and Nap change her clothes, Rest does not.
- **Home wear:** the pose names what she wears in `p.wear` ([furniture.js](../src/home/furniture.js)) and `HOME.wear` carries it to her. `homewear` in [personal.js](../src/home/personal.js) holds the colours, print and hat. Her body painter draws pyjamas and the towel on the same mesh as her day clothes, so there is no second body. Her satchel is out of sight meanwhile (KT did not want it standing on the floor). Nothing is saved, and her chosen outfit is untouched.
- **Pyjamas:** KT picked B, "Mochi": cream with brown paw prints, rose trim and a cat-ear cap. Not chosen: A, blue with stars and a drooping nightcap, and C, pink hearts with a sleep mask.
- **Bath:** KT asked for no climbing in or out, and foam up to just below her head. `cut: true` on the pose fades the screen over both changes, so she is either soaking or back on her feet. The white foam (`bathFoam`, in its own cool `FOAM` material so it stands out from the cream tub) meets her chin, with a rubber duck beside her. She lifts a handful, blows it away as bubbles and sways.
- **Reading:** the camera sits in front of the chair, so her face, the book and Mochi all show. A blanket covers her lap (`lapBlanket`) and the book sits low enough to leave her face clear.
- **Lamplight:** indoors at night, people and pets take the warm `LAMPLIGHT` tint in [GhibliPerson.jsx](../src/GhibliPerson.jsx) instead of moonlight. It is a colour on the shared character light, not a new light.

On a portrait phone a pose with `follow` moves the camera back by 1.35 so both sides still fit.

## Verification

Run `node --test tests/unit/furniture.test.mjs tests/unit/household.test.mjs tests/unit/house-visit.test.mjs` and the sleep persistence smoke test. Visit `?enter&nosave&t=day&fastboot` on desktop and repeat with `&touch=1` on a portrait viewport. Use the house view for interior performance measurements. The home view measures the yard.

- Sleep from one side and nap from the other. Check the turned-down corner changes sides, reload and verify the state, then tidy with T and touch. Verify the prompt disappears and the day stays unchanged.
- Check the bed entry, legs, head contact, quilt clearance and wake sequence from both camera orientations. Repeat Get up after resting. Check the day stays unchanged during a short Rest.
- Sit and get up, then read through both page turns. Check movement returns after each action.
- Try barley tea with no ingredients and herbal tea through the recipe panel. Only a completed recipe should consume ingredients.
- Check the screen fades before and after the bath, the foam meets her chin without covering her mouth, and the partition is see-through. Walk outside and return to check lights and room effects.

- Check manual and auto-cook with enough ingredients for two servings. Verify exactly two deductions and two rewards. Water all three pots, reverse both lamp switches and the curtains, then test the stove by day and at dusk.
- Try Tidy at a cold stove, then Add a log. Check that light appears only on insertion, stays inside the arch apart from the floor light, and fades to zero. Nap and check that no flame, floor glow or chimney smoke remains.
- Try Sleep and Rest from both sides. Check Mochi clears the player's legs and visiting Pip settles on free floor. Read and get up, check both pets leave room. Repeat while Mochi is eating.
- Compare morning, noon and evening. Check both windows in rain and clear weather, then close the curtains. The kitchen patch should disappear and the left window should remain independent.

## Front door exit

Keep the black iris fully closed while switching to the outdoor camera. The follow rig snaps to the cottage, then HorizonCull refreshes visibility from that position before the next composed frame. WorldFx checks GPU completion without blocking the browser. If a fence fails, wait for another rendered frame. Only then release movement and begin the normal opening animation. The room entry, sleep, bath and museum transitions are separate.

Run the delayed-frame regression with `npm run test:smoke -- --project=desktop --grep "cottage iris"`.
