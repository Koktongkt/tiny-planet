# Bee farm

A small farm on the level ground between her house and Windmill Meadow (open plot B, `OPEN_PLOTS[1]`). It turns the hard edge between
lawn and tall grass into a walk: her gate, rose arch, flower sea, nest trees, open meadow. KT approved the look on 22 December 2026.
[Design](superpowers/specs/2026-12-22-bee-farm-design.md) · [Build plan](superpowers/plans/2026-12-22-bee-farm.md)

## Where things live

| File | What it holds |
| --- | --- |
| [layout.js](../src/beefarm/layout.js) | Every position, the trail, ground colour, blockers and the scatter filters. Pure data, loaded at startup |
| [planting.js](../src/beefarm/planting.js) | The flower sea, the lawn tufts and the thinning edge of the meadow's grass, from one seed |
| [BeeFarm.jsx](../src/beefarm/BeeFarm.jsx) | The scene: baked props, trees, plants and flowers. A lazy chunk with its own culling |
| [BeeLife.jsx](../src/beefarm/BeeLife.jsx) | Evening glow, fireflies, and drawing the bees |
| [bees.js](../src/beefarm/bees.js) | Where every bee is: its door, its flowers, its flight, and `callBee` for whoever needs one. Pure |
| [rhythm.js](../src/beefarm/rhythm.js) | When bees are out, how loud they hum and how a shaken tree leans. Pure, shared by picture, sound and pose |
| [TreeShake.jsx](../src/beefarm/TreeShake.jsx) | Which trees can be shaken. The prompt, her step in, the leaning tree and the falling leaves are [shakeTrees.jsx](../src/world/shakeTrees.jsx), shared with the [apple orchard](orchard.md) |
| [work.js](../src/beefarm/work.js) | The daily rules: tries, chances, which hive is ready, the honey table. Pure |
| [FarmWork.jsx](../src/beefarm/FarmWork.jsx) | Shows today's fruit, jars and coins, and offers their prompts |
| [bees.js](../src/audio/bees.js) | One recorded hum on Animals, loaded within earshot |
| [beefarm.js](../src/props/items/beefarm.js) · [honeyCottage.js](../src/props/houses/honeyCottage.js) | The props and the cottage's house style |

Positions are world units in the plot's own frame: x east toward her house, y north uphill. Use `pt(x, y)` for a point and
`frame(x, y, fx, fy)` for a placed prop facing `(fx, fy)`. Review a prop alone at `/propstudio.html?id=bee-hive-box`,
`bee-tree-wild`, `bee-arch` or `house-honey-cottage`.

## KT's choices

- **Hives:** three, one classic shape, in teal, gold and rose. No other shapes.
- **Nests:** the wild honey nest only, in eight trees: five persimmons, the blossom tree and two trees of the grove that already stood
  here. Three persimmons stand in an even row along the main path. None stands beside the arch.
- **Flowers:** the flower sea, in the meadow's own six flowers, growing from the short lawn all round the hives. Keep them low in front
  of the hive doors and round the bench. Don't collect them into tidy borders. No tall meadow grass on the farm, and no farm flowers
  out in the meadow.
- **Shrubs, tufts and leaves:** only the approved vegetation (`vegBush`, `vegFlowerBush`, `vegGrass`, `vegTallGrass`) with its ink, and the
  camphor forest's ivy leaf on the arch. The old mossy rocks are filtered off the farm.
- **Entrance:** the rose arch alone, without fences. **Bench:** faces the hives, clear of the branches.
- **The lone meadow tree stands alone.** Keep everything at least 2.3 units from it.
- **Evening:** warm panes, lantern glass, halos and ground pools on the market lanterns' dusk curve. No lights. Bees go in at dusk and in rain.
- **Bees:** one set of 36, four to a hive and three to a nest. Each flies out of its own door to as many as four flowers near
  each other, sits a moment on every one, and goes home for a rest indoors. KT found them too big (30 December 2026) and picked
  **half** out of today's size, three quarters, half and a third: `BEE_SIZE` .74, about a tenth of Mitsuki's height.
  Nobody draws a second bee: a pose, a lesson or a shared scene calls one of these with `callBee`, every frame for as
  long as it should stay (`SLOTS` says whose calls are whose).

## Cottage to meadow planting study

In [her yard](../src/home/yard.js), two flowering bushes flank the garden rock. Three more follow the crop side of the fence
outside the gate. Leave the mailbox and Pip’s run open. At the meadow end of the [bee farm](../src/beefarm/planting.js),
let the shorter daisy patch by the honey cottage end before the salvia behind the hives. Both taper to lawn before the tall
grass. Shape accepted flowers after the seeded pass and recheck moved positions against the trail, road and fruit landings.
Use the final gathering spots from `findBeds`, as the apricot moves west of its seed point near the ladder. The
[planting checks](../tests/unit/bee-farm-planting.test.mjs) cover those pockets, the gate and all 36 bees’ four stops.

## Living details (stage 2)

- **Hum:** full within 0.8 units of a hive, silent beyond 3.5, and a little over half as loud at a nest. It follows the same dusk and rain
  rule as the bees (`beesAwake`). One loop follows the strongest nearby hive or nest, drops to 35% during dialogue and fades out of range.
  The separate night cricket patch follows [local vegetation and weather](living-soundscape.md#field-recordings-and-habitats).
- **Shaking:** at any of the five persimmons. She steps in, rocks the trunk with both palms, then looks up (`shake` in
  [acts.js](../src/characters/player/acts.js), 1.9 seconds). The tree's instance leans about its foot in time with her, and leaves drift down.
  The nests stay still, and the crown keeps its fruit. Change the timing in `SHAKE`; her pose uses the same beat.
- **Bench:** she sits facing the hives with the lookout camera behind her shoulder.
- Don't film these by running the clock backwards: the shared wind blows up and every tree leaves the screen.

## Daily work (stage 3)

- **Persimmons come by chance** (KT, 22 December 2026: only a few tries per tree each day, so they never pile up). Each of the five trees
  gives `TRIES` = 3 shakes a day, and each has a `FRUIT_CHANCE` = 1 in 4 chance of one persimmon: under four a day on average if she shakes
  everything. The prompt counts the tries left. Then the tree rests until morning.
- A result is fixed for its day, tree and try, so reloading never rerolls it. Fruit waits in the grass until she picks it up and is
  cleared overnight. Only picking up costs energy; an empty shake is free. *Lucky* can add one, as for any gathering.
- **Honey:** one hive fills each day, in turn, and shows a jar on its bench. A missed jar keeps, but a hive never holds two. In rain the bees
  are home and she is asked to come back.
- **Honey table:** one jar left today is `JAR_COINS` = 3 coins from tomorrow, waiting as long as she likes.
- **Honey** is liked by most and loved by Kiko, and Kiko or Fuku may ask for a jar on the errands board from day 3. Two persimmons and a jar make
  a **honey persimmon** (stirred; 30 energy and the Cozy effect).
- Everything is stored in the save's `taken` record: `farm-tree-<tree>-<try>`, `farm-fruit-<tree>-<try>`, `farm-hive-<hive>`, `farm-table`.
- Keep loose persimmons off the ground as decoration: they read as fruit she can pick up.

## Rules for changing it

- Keep the plot in `OPEN_PLOTS` and out of `REGIONS`. Every seeded layer steers round it, so moving it would reshuffle the planet's trees.
- `moveGrove` and the `inFarm` / `plantClear` filters run after generation. Don't add `rnd()` calls.
- Add solid things to `FARM_BLOCKERS` in the same change. The trail keeps at least her body radius plus 0.05 clear.
- The flowers share [MeadowField](../src/world/MeadowField.jsx)'s wind, dusk and footstep uniforms, which its always-mounted field updates.
  They follow the meadow's detail rule too (`flowerDetail`): every petal in any walking view, small crowns only in planet view. There is no
  distance switch, because crowns seen from the village read as loose confetti (KT, 23 December 2026). The farm also draws the grass tufts of the field's eastern edge.

## Checks

`node --test tests/unit/bee-farm-*.test.mjs`, then the [footprint audit](blocking-framework.md#the-checks) after moving anything solid.
Look at it by day, dusk and night, from orbit, and walking in from her gate.

Measured on 22 December 2026 against main with the software renderer: about +0.02M triangles at her home, +0.27M at the arch, +0.30M in the
bee yard, and nothing worth counting (+0.002M) from the village, where the farm is behind the camera. Keep it that way: any mesh whose
bounds stretch out of the farm, or that sets `frustumCulled={false}`, is drawn from the village too. The arch is the heaviest prop at
about 11,500 triangles.

## Family model review

Mitsuki and Koharu use the [shared villager rig](characters/README.md) and [bee farm wardrobe](../src/characters/villagers/BeeFamily.jsx).
The approved standing heights are 0.575 including Mitsuki’s hat and 0.371 including Koharu’s hair.
Mitsuki’s hemispherical crown and curved brim share a seat over the side-swept fringe. Both faces use a shorter profile. Koharu uses one blended cheek and chin contour, a lower head seat and an upright shoulder line. Her body height carries the child scale so the shared adaptive B outlines keep the same proportions as other children.
Keep those heights through fitting passes. The matching daisies, right shoulder braid, apron pocket and left hip bee bag follow the two approved concept sheets.

- Open `?out&enter&nosave&at=bee-family&t=day` to stage the pair near the hives for inspection.
- Open `?view=charstudio&char=mitsuki&angle=front&ly=.29&zoom=.76&still` or `?view=charstudio&char=koharu&angle=front&ly=.19&still`.
  Change the angle to `three`, `side` or `back`, or add `&pose=walk`.

These review poses have no daily routes, dialogue or save entries. Each actor owns its pose state.
The lazy model module shares immutable clothing and hair shapes. The shared rig owns merged buffers and surface cleanup.

### Milestone A · family movement review

Open [bee-motion.html](../bee-motion.html) through Vite. The [studio](../studios/beeMotion.jsx) drives the same two fitted game rigs on marked walking surfaces. Use the character selector for solo views, drag to orbit and slow the label transfer to ¼ speed. The side seating comparison splits the bench into two fixtures for visibility. The farm staging link above runs stationary contextual idles.

- Phases 1–3 use the existing cast entries, fitted stride and travel controller. [stepBee](../src/animation/beeMotion.js) accepts resolved distance and a tangent frame. The shoulder and knee accents follow measured speed. Never advance an actor twice when attaching a live route.
- Phases 4–6 use the shared idle cooldown, seated contact height, greeting and listener cues. The studio forces a single idle for repeatable review. The label grip follows the fitted palm and the shared work clock at 0, 1, 2.7 and 4 seconds.
- Phase 7 uses the note handoff with one label and a common anchor. The adult stands at +0.132, the child at −0.132 in the studio frame. Keep their palms 0.034 apart at 1.75 seconds. Movement, speech or separation invalidates contact. The 14% grade fixture uses the same support solver as live ground.
- Phase 8 uses the existing spring response plus independent pigtail lag. Live pivots stay outside static merges. The bag and strap share the lower attachment displacement. All moving state is per actor. The studio, labels and test benches stay out of normal gameplay.

Run `node --test tests/unit/bee-family-motion.test.mjs` alongside the shared motion tests. These are movement and contact studies. Daily routing, new harvesting behaviour and family encounters are outside this pass.

### Milestones B and C · signature animation review

Open [bee-signatures.html](../bee-signatures.html) in Vite. Select a clip to loop it. The [review scene](../studios/beeSignatures.jsx) supplies the farm fixtures, moving targets, flat ground and camera. It uses both game characters with the mobile detail setting. No daily routes are enabled.

| Mitsuki | Koharu |
| --- | --- |
| B1 Inspect the hive | C1 Follow a bee |
| B2 Lift a jar into the light | C2 Crouch to examine a flower |
| B3 Tend flowers and brush hands | C3 Chase a butterfly and slow down |
| B4 Steady her hat in a gust | C4 Adjust the bee bag |
| B5 Straighten a honey jar and wipe the table | C5 Skip three times |
| B6 Listen to the hive | C6 Jump for a persimmon |
| B7 Call and beckon to Koharu | C7 Swing her boots on the bench |
| B8 Rest on the bench | C8 Startle at a bee and giggle |
| | C9 Reveal and offer a flower |
| | C10 Sit in the grass and watch clouds |

[Signature actions](../src/animation/beeSignatures.js) use seconds. Create a fresh action per actor and supply the corresponding scene nodes. Call step once per frame with resolved travel distance. It calls stepBee internally. Use signatureSpeed for desired speed only. The normal controller still owns stride and secondary motion. The hand positions drive the jar in B2 and the flower in C9. In B5 the fixture drives the cloth and jar, so omit the matching static jar with the working option. Clear the signature, greeting flag and fixture ownership on exit before handing the actor back to a schedule.

Run `node --test tests/unit/bee-signatures.test.mjs` for all 18 clips. Visually review contact and framing on the fitted rigs after costume changes.

### Milestone D · daily family routines

Open `?out&enter&nosave&at=bee-day&t=day` for live movement. The older `at=bee-family` link still poses both characters for model inspection. Normal gameplay loads the family within 8.5 world units of the farm centre and releases both rigs beyond ten. Re-entering after release starts the current time block at the cottage. Their positions are local to the visit.

[Daily routes](../src/beefarm/daily.js) use the existing clock periods, splitting day into midday and afternoon. Each walker has a separate clock, path and dwell time. The two schedules share a bench through actor occupancy. They leave it from the front. A player blocking a doorway delays only the affected walker. Rain above 0.12 or night sends both back along navigable routes. The evening round ends at home.

| Period | Mitsuki | Koharu |
| --- | --- | --- |
| Morning | Inspect hives, tend flowers, listen, examine honey | Examine flowers, follow bees, adjust bag, skip |
| Midday | Arrange jars, tend flowers, inspect and listen | Chase butterflies, reach for fruit, explore the beds, sit and skip |
| Afternoon | Rest, steady hat in a breeze or call, return to the beds | Watch clouds, skip, visit the trees and flowers |
| Evening | Call, finish the table, go home | Offer a flower, adjust bag, swing boots, go home |

[Residents](../src/beefarm/Residents.jsx) supplies prop anchors and sends measured movement through the shared character controller once per frame. The display jar and flower are cosmetic. The routines do not consume fruit, collect honey, change coins or assign dialogue. B7 and C9 are standalone gestures. Run `node --test tests/unit/bee-daily.test.mjs` to check time blocks, travel, shared space, weather and player priority.

#### Occasional village trips

[Visit rules](../src/beefarm/visits.js) use zero-based save days. Starting on the second day, Mitsuki delivers every third day and Koharu visits every sixth day, overlapping Momo's existing market days. They leave after separate tasks and take the public market entrance in both directions. A session-local day stamp prevents repeats after distance unloading. Reloading the game resets these stamps.

- Mitsuki carries a four-jar basket with both hands, sets it on the general store counter and bows. Masaru acknowledges it when free. The basket stays on the counter for the rest of the day and does not affect inventory or sales.
- Koharu spends up to 32 seconds at the square. She waves and hops if Momo is close, visible across a clear path, awake and free. Momo uses his existing acorn toss. Their shared play cue yields to player talk, other interactions, rain and departure. Neither child changes the other's itinerary.
- Run `node --test tests/unit/bee-visits.test.mjs` to simulate the trips with market fixtures and verify interruptions and return routes.
- After the main errand, each resident rolls once for a free stop at Kiko, Fuku, Daikichi or Oharu. Skip occupied spots, including those claimed en route. No tea stop. A separate roll permits one brief greeting with an available visitor on the walk to a stall or back to the gate. Existing pairs, work, play and dialogue take priority. Release the cue on departure or interruption and resume the route. Keep both residents registered in the shared actor space outdoors.

### E · Mother and daughter

[together.js](../src/beefarm/together.js) selects at most one shared outing per save day while the farm is active. The twelve-day cycle includes four independent days. The other eight opportunities cover a flower handoff, daisy adjustment, hive lesson, handholding, hug, bench rest, pollen wipe and dusk fireflies. Loading the area again does not retry a shared encounter during the same session.

Both walkers must be free. Use the regular navigator and actor space for the two approaches, then start one clock after both have turned at their marks. Bench seats have separate approaches. Rain, player dialogue, blocked movement, timeout or a period change releases both walkers. [beeTogether.js](../src/animation/beeTogether.js) supplies paired poses to the regular motion drivers. Keep shared props in a common world frame and use the fitted daisy and cheek references for contact. Run `node --test tests/unit/bee-together.test.mjs` for the eight routes and interruption cases.

### Selected F and G encounters

- [Farm company](../src/beefarm/company.js) offers one optional stop to the original villager walker. On zero-based days 0, 6 and 8 of the twelve-day cycle, Fuku inspects flowers, Momo plays with Koharu, or Sachi visits the garden. Market, forest, lake, family, work and player commitments take priority. A blocked approach can time out. An interruption or area unload releases the guest.
- On other eligible days nearby Pip can sniff an offered hand (F6), receive three strokes (F7), or chase Koharu in a separate lane and sit down beside her (F8). Use his existing navigation, nose transform and shared actor space. He remains free to respond to the player.
- [Rare moments](../src/beefarm/together.js) use three of the empty windows every 24 days. G6 follows the fitted hat, G9 uses two separate bench approaches and G10 fades up 48 extra instanced fireflies during the dusk window. All require dry weather and both characters to be free.
- Run `node --test tests/unit/bee-company.test.mjs` to exercise pair coordination, guest release and spacing with simulated guest movement.

### H · Player interaction and lifetime

Mitsuki and Koharu use the same proximity bubble, dialogue pages, journal and daily gift rules as the other villagers. Their IDs are `mitsuki` and `koharu`. The first meeting and gift history use the existing friendship records. No migration is needed. Conversation topics follow their activity, including honey delivery and Pip's visit.

The area owns both rigs. Register them through `registerLocal` while mounted and mark them unavailable indoors. The shared talk picker checks local residents alongside the permanent cast. They stay out of the startup bake queue. On unload, release the local registration, partner cues and collision bodies. The player's conversation or gift picker pauses the selected walker's progress and preserves the saved heading, workplace and delivery stamp. Other characters can continue their routines.

Check `?enter&nosave&t=day&out&at=bee-day` with the shared interaction prompt. Run `node --test tests/unit/bee*.test.mjs` and `npm run test:smoke -- --project=desktop -g 'both outdoor bee'`. Include the startup memory and gameplay checks from the shared memory guide.
