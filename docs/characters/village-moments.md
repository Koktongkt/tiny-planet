# Village moments: small things that happen by chance

A villager's day says where they are. A moment is something small they do **there**: Kiko holds out a warm tray, Ishi
feeds the sparrows, Tanabe squints at an address. Moments never send anybody anywhere, so nobody else's day can change.
So far the nine villagers of the square and the road have them, the forest's three (Granny Ume, Natsu and Momo),
and the seven of the harbour and the lake: Gonta, Oharu, Mina, Kenta, Jiro, Nagi and Mio.
Sota and Ren have [their daybook](daybook.md).

| Part | File |
|---|---|
| Who does what, where, and how chance picks | [`src/npc/moments.js`](../../src/npc/moments.js) |
| Playing one in the game | [`src/characters/rig/moment.js`](../../src/characters/rig/moment.js) |
| What stands in its place on a stall until it is taken up | [`src/world/StallKeep.jsx`](../../src/world/StallKeep.jsx), [`CoolingRack.jsx`](../../src/world/CoolingRack.jsx) |
| The stalls' stools | [`src/world/stallStools.js`](../../src/world/stallStools.js), drawn in [`market.js`](../../src/props/items/market.js), sat on with `onStool` in [`src/npc/spots.js`](../../src/npc/spots.js) |
| Ume's mortar on her workbench until she takes it up | [`src/world/ForestKeep.jsx`](../../src/world/ForestKeep.jsx) |
| A rod or a fisherman's gear that stays where it was laid while its owner turns | [`src/characters/rig/setDown.js`](../../src/characters/rig/setDown.js), used by [`ChibiGonta.jsx`](../../src/characters/villagers/ChibiGonta.jsx) and [`Pilot.jsx`](../../src/characters/rig/Pilot.jsx) |
| The poses and their movement | [`src/characters/rig/villagePoses.js`](../../src/characters/rig/villagePoses.js), on the shared [`poseLayer.js`](../../src/characters/rig/poseLayer.js) |
| What they hold | [`src/characters/rig/villageItems.js`](../../src/characters/rig/villageItems.js) |
| Clocks, and which sound or voice falls on which frame | [`src/animation/moments.js`](../../src/animation/moments.js) |
| The sounds, made in code | [`src/audio/hobbyClips.js`](../../src/audio/hobbyClips.js) |
| What they say about it (`doing`) | [`src/talk/chats/`](../../src/talk/chats/) |
| Preview | `/momentstudio.html?who=Kiko&pose=tray` ([`studios/moments.jsx`](../../studios/moments.jsx)) |
| Tests | [`tests/unit/moments.test.mjs`](../../tests/unit/moments.test.mjs), [`village-talk.test.mjs`](../../tests/unit/village-talk.test.mjs), [the village record](village-record.md) |

## What KT picked, 29 December 2026
All 27 poses as pictured, with lively days: mostly their usual habits, often a variation, seldom a surprise.

| | Usual | Now and then | Rare |
|---|---|---|---|
| Kiko | `tray` warm buns, `whisk` a bowl | `burnt` loaf | |
| Daikichi | `taste` the broth, `slurp` his own noodles | | `bowls`, dancing |
| Fuku | `knit`, `water` the seedlings | `doze` | |
| Ishi | `whittle`, `crumbs` for the sparrows | | acts out the `bear` |
| Shizuka | `vase`, `lantern` | | `fan` dance |
| Hana | daisy `chain`, `puff` a dandelion | | huge `bouquet` |
| Aiko | carries `laundry` or `groceries` | finds a `sock` | |
| Tanabe | `sort` letters on the bench | `squint` at one | `parcel` he can't see over |
| Hoshino | `read` as he walks, `magnify` a stone | `chase` his pages | |

Later the same day KT asked that a stall owner's props belong to the stall, "not separated objects", with the stalls
changed where needed. So nothing they use appears from nowhere:

| | Where it lives |
|---|---|
| Kiko's `tray` | the cooling tray on her bread table. The table is empty while she holds it |
| Kiko's `whisk` | the mixing bowl on her kneading table, gone while she holds it. She whisks there and nowhere else |
| Kiko's `burnt` | she stands by her counter, beside the clay oven built against her stall |
| Daikichi's `slurp` | a stool at the end of his cart, and his red bowls stacked on the counter with a jar of chopsticks |
| Fuku's `knit`, `doze` | a cushioned stool by her stall with her basket of wool. She rests there at night too |
| Fuku's `water` | the seedling bed beside her stall, with the watering can from her counter |
| Shizuka's `vase` | always on her tea table. She only adds the last sprig |
| Shizuka's `lantern` | a paper lantern hung from the parasol over her table. She smooths it where it hangs |
| Ishi's `whittle`, `crumbs` | the bench in the square, where he now sits for part of the morning and the day as well |
| Tanabe's `sort` | the square's second bench, on the break they already took. No crate |
| Hoshino's `magnify` | the real relic they are studying. No stone of their own |

### The forest
All 12 as pictured, chosen the same day.

| | Usual | Now and then | Rare |
|---|---|---|---|
| Ume | `grind` herbs, her own `bitter` tea | a `sneeze` over the herbs | a `jig` when nobody is looking |
| Natsu | weaves a leaf `crown`, a grass `whistle` | a huge `yawn` | hops and a `twirl` |
| Momo | leaf `mask`, giant leaf `umbrella` | a stone `tower` that falls | a squirrel `friend` on his cap |

- Ume grinds at her workbench only. The mortar is the one from the bench, which is empty while she holds it.
  She turns to the path for it, since from there her back would hide everything.
- Her cane is always somewhere: over her arm while both hands are busy, and in the air for the jig. In `Pilot.jsx` her
  moment is laid over the cane pose, so her arms ease from one to the other.
- Natsu has no stops of her own. `stand` is wherever Momo has stopped, or her own door. A stall, a lesson or a helping hand
  goes first.
- Momo counts as on a trip all day (`npc.trip`), which only means that his sister follows. His moments ignore it.
- The umbrella patters in the rain and rustles in the dry.

### The harbour and the lake
All 24 as pictured, chosen on 30 December 2026.

| | Usual | Now and then | Rare |
|---|---|---|---|
| Gonta | tea from his `flask`, a `gull` on his arm | catches a `boot` | the `bigfish` |
| Oharu | calls (`hawk`) to the square, ties fish to `dry` | an `octopus` that will not let go | the harbour `cat` |
| Mina | signal `flags`, her sea `chart` | a `tangle` instead of a knot | a letter in a `bottle` |
| Kenta | a `crab` that waves, a toy `boat` | a `pail` that splashes back | `pirate` captain |
| Jiro | picks from his `flies`, a `dragonfly` on his finger | a `nod` on his feet | his reed `flute` |
| Nagi | (their counter routine, `shopRoutine.js`) | a lure `hooked` in their own cap | the `whopper` story |
| Mio | (their counter routine) | a `slippery` fish | the `lobster` that waves |

- The things sold are the stall's own. Oharu's line of fish is the four that hang at her stall (`driedFish` in
  `market.js`, drawn by `StallKeep.jsx`), gone from there while she holds them. Mio's slippery fish and Nagi's red float
  leave their counters in the same way (`CounterStock.jsx`).
- Gonta and Jiro lay the rod on the boards when both hands are busy, and take it up again after. It stays put while
  they turn round. Gonta's chair stands aside, since he is on his feet.
- Most of their stops look out to sea or in at a stall. For the poses in `shown` (`moment.js`) they turn round until they
  are a little past her, measured from the way their day has them face, so the follow camera sees them from the front.
- Nagi and Mio greet whoever comes and finish what they hold before a new moment starts. One already going on when she
  walks up is seen through. A gull after the fish always comes first.
- They only have moments at stops that are theirs alone. A lesson, a shared lunch, a shell to show or a catch to hand
  over is never kept waiting. Nor are Gonta's sea trip and Kenta's crates.
- Oharu's are for her own stall in the square, not for the hour she minds the counter on the quay.

## How chance picks
- The village clock is cut into pieces of 24 minutes, one real minute each. In each piece a villager may do one thing
  that suits the place, the hour and the weather. The rest of the time they keep to their habits.
- `usual` ones are dealt like cards, each once and then in a new order, so the same thing never comes three times
  running. A `slip` has one chance in ten and never comes twice in a row.
- `rare`: at most one villager in each part of the village has a rare moment on a day, within three hours of it, so a
  player who is there gets to see it. Many days have none. The parts are the lists in `rares`: square, road and forest,
  then harbour and lake. Each part draws on its own, so a new part changes nobody's days in the others.
- `carry` is for the road: the same thing in her arms for 150 minutes, put down where she stops.
- The answer depends only on the villager, the day and the minute. A reload changes nothing and nothing is saved.
- Talking holds the moment. The clumsy ones (`alone` in `moment.js`: `doze`, `burnt`, `pail`, `hooked` and so on) are over as soon as she says
  hello. With reduced motion the lively ones are left out and the rest move at half speed.
- They only play within 9 units of her. Further off is over the horizon, and the view from space has no room for more.
- A visit, a shared scene, a trip or a cup of tea always goes first. A stop lasts as long as the moment played there.

## Adding one
1. Draw it for KT first, in the studio, next to what they do today.
2. Pose in `villagePoses.js` and item in `villageItems.js`. Place the item, then let `hold` reach for a point on it. Furniture
   is never an item: a seat, a table, a pot or a lantern is built into the place (a stool also needs its blocker), and
   the villager gets a stop there. Something there is only one of leaves its place while it is held (`StallKeep.jsx`).
   `sit` takes its height from the real seat. Items are made when they are first needed. The memory manager frees the ones nobody holds. Use few facets for tiny parts (`oval` does
   it by size): what one part of the village can hold should stay under 2.5 MiB (the harbour and lake: 2.4), since
   scene memory on a phone has about 1 MiB to spare and only the things near her are ever made.
3. A row in `moments` with the stage it suits. **A new villager with a rare moment goes at the end of their part
   in `rares`, or in a new part.** The order decides who has the day, so anywhere else would move other people's.
4. If something touches something, give it a row in `animation/moments.js` so sound and movement share a clock.
5. One conversation with `doing: '<pose>'`. A test fails until there is one.
6. `npm run village:record`. Only the villagers you meant may be listed.
7. See it in the game at the real stop, from the follow camera, day and dusk. In the browser console
   `window.__moment = { Kiko: 'tray' }` holds a pose, and `window.__moment = null` lets go.
