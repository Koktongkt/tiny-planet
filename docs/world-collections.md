# World collections, crafting, cooking and fishing

Design record • 23 December 2026 • baseline main 966821c (five-stop railway)

Keep this plan and its review decisions in Git. The following is proposed scope, not a list of shipped features. Record approvals and changes alongside the affected phase. Work starts with A. Preserve the existing game until each replacement passes review.

## Experience

Explore → gather, fish or observe → record in the illustrated journal → use the satchel to make, cook, donate, gift or decorate. A quiet afternoon is a complete session. Avoid compulsory upkeep, durability, weight limits, spoilage, hunger, grinding, daily chores and forced precision. Keep automatic cooking, accessible fishing and quick repeats. Never empty the landscape or turn wildlife into disposable resources.

## Delivery order and review gates

| Milestone | Numbered phases in order |
| --- | --- |
| A Foundation | 1 Audit items, spawns, recipes and interactions · 2 Shared item definitions · 3 Contact, attachment and gathering physics · 4 Save compatibility, migration and preview studio |
| B Models | 5 Camphor Forest · 6 Meadow, bee farm and terraces · 7 Lake, river, harbour and coast · 8 Peak, ruins and seasonal finds |
| C Placement | 9 Natural placement and reachable stands · 10 Harvested states and regrowth · 11 Season, weather and tide · 12 Wildlife, collisions and environmental reactions |
| D Motion | 13 Ground finds and flowers · 14 Plants, fruit, rice and straw · 15 Heavy objects, tools, wool and honey · 16 Discoveries, satchel and repeat pickup |
| E Inventory | 17 Responsive leather satchel · 18 Illustrated icons and details · 19 Journal and discoveries · 20 Sorting, favourites, recipe tracking and storage |
| F Making | 21 Stations and recipes · 22 Mill, apiary and processing · 23 Tool contact and crafting motion · 24 Furniture, decor, textiles and keepsakes |
| G Cooking | 25 Kitchen and cookbook · 26 Ingredients and dishes · 27 Cooking actions, effects and interactions · 28 Recipes, serving, eating and auto-cook |
| H Fishing | 29 Locations, equipment and casting · 30 Models, habitats and species · 31 Water, reeling and landing · 32 Boats, records, handling and release |
| I Social | 33 Teaching and recipe discovery · 34 Gifts and preferences · 35 Shared meals, picnics and fishing · 36 Errands and routine scheduling |
| J Museum | 37 Exhibitions · 38 Botanical and wildlife observations · 39 Excavation and seasonal finds · 40 Rewards and keepsakes |
| K Polish | 41 Gathering sounds by material · 42 Making, cooking and fishing sounds · 43 Environmental reactions and rare moments · 44 Accessibility, pacing and controls |
| L Release | 45 Memory A–D and render budgets · 46 Desktop, mobile browser and installed app · 47 Save migration, balance and regression · 48 Integration, documentation and release |

First art review before scaling B–D: woodland mushroom (kneel and twist), wildflower (bend and smell), fallen branch (two hands), berry bush (detach fruit), scallop (sand), rice (sickle), honeycomb (hive frame) and crystal (tool impact). Compare old/new, multiple close angles, in-world views, matching icons, HTML motion selector, normal-distance gameplay video and memory/render measurements. Record KT's selections before promotion.

## Habitats and regrowth

Handmade toon geometry, shared warm ink, contact shading, natural variations and clear silhouettes at play distance. Match world, hand, inventory and recipe art. Leave roots, stems, scenery and regrowing states. Use local seeds and stable save IDs. No blocking paths, boats, train stops, animal routes or villager workspaces.

| Place | Everyday finds | Occasional finds and conditions |
| --- | --- | --- |
| Camphor Forest | Broken mossy limbs, root-side mushrooms, capped acorns, layered cones, camphor leaves, herbs, moss, chestnuts, berries | More fungi after rain, golden chanterelle, ancient seed, silver leaf, medicinal bloom, abandoned monkey treasure, luminous fungus |
| Golden Meadow | Wheat, wildflowers, dandelions, clover, lavender, fleece, flax, strawberries | Four-leaf clover, golden wheat, blue bloom, soft fleece, shed feathers |
| Bee farm | Honey, wax, comb, persimmons, apricots, nectar | Wildflower honey, golden comb, exceptional fruit, occasional guidance from Hina |
| Terraces | Select golden paddy bundles, young tea tips, spring field peas and rice straw, ginger, spring onions, yuzu | Fragrant rice, first spring tea, golden field peas |
| Lake and river | Reeds, lotus flowers and roots, water chestnuts, exposed clay, pebbles, freshwater fish | Blue lotus, ancient shell, unusual river stone |
| Harbour and lighthouse | Scallops, spiral shells, clams, weathered wood, seaweed, sea glass, salt, coastal fish | Low-tide finds, pearl, rare glass, bottle message, unusual shell, sailor keepsake. Leave crabs alone |
| Keeper's Peak and ruins | Stone, embedded minerals, crystals, glow moss, spring water, coins and shards | Inscriptions, Keeper relics, moon crystal, forgotten bell, ancient ceramics |

Trial timing in game days: branches 1, flowers and fungi 1–2, berries and honey 2, fruit/rice/fleece 2–3, minerals 3–5, shells daily or tidal. Rare finds respond to conditions. Tune against real routes.

## Gathering contract

Everything she picks up by hand uses this one motion: she lifts it in her hand and tucks it into her satchel. That includes places with
their own prompts, such as the toadstool glade, the heather rocks, the sandy coast and the orchard's hay: call `gather` in
[growing.jsx](../src/world/growing.jsx) and give the new find a motion group in [gatherMotion.js](../src/collections/gatherMotion.js).
[gifts.jsx](../src/world/gifts.jsx) is only for things that fall by themselves, like apples from a shaken tree.

Approach a reachable stand, settle planted feet, turn and look, reach, contact, detach, handle, store and recover. Use the shared controller and springs. Track slopes, palm contact, grip height, gaze, torso, knees, weight, hair, clothing and satchel. Synchronise sound, prop and inventory. Avoid spinning rewards, repetitive head shaking and big celebrations. End a normal pickup at the satchel. Leave inspection to the journal.

| IDs in order | Actions |
| --- | --- |
| G01–06 | Pinch small find · kneel and twist mushroom · pluck stem · occasional smell · steady branch and pick berries · support and pinch herbs |
| G07–12 | Reach and twist fruit · shake tree · lift branch by one end · squat and lift weight · brush sand from shell · fill container |
| G13–18 | Cut reeds · bundle and cut rice · bind rice straw · chip mineral · scoop clay · brush sheep |
| G19–24 | Inspect hive frame · cup, observe and release firefly · catch leaf · excavate and brush relic · inspect rarity · open, stow and close satchel |

Bend stems, release petals, shake off soil or sand, spring branches back, sway rice, chip stone, drift fibres, stretch honey, ripple and drip water. Trial seconds: quick 0.7–1, normal 1–1.5, tool 1.5–2.2, animals and discovery 2–3, repeats 0.6–1. Stay low for adjacent picks and bundle where possible.

## Satchel, journal and museum

One [Cloud pocket](cloud-pocket.md) panel for the satchel, guide, recipes and journal. Foraging, materials, ingredients, fish, food, tools, furniture, keepsakes. Show quantity, origin, season, conditions, uses, recipients and first day. Use, gift, view recipes, favourite and jump to journal. Stack, flag recent, sort by type/count/recency, track owned versus required, protect rarities and allow home storage.

Paper field guide with sketches, annotations and pressed flowers. Flora, fungi, observed wildlife, fish records, shoreline, minerals, seasonal discoveries, relics, crafted works, cookbook and memories. Record silver monkey, moonlit rabbits and duck families by observation or photo. Hoshino's growing galleries cover archaeology, minerals, botany, coast, fish, wildlife and seasons. Accept appropriate photographs and sketches. Reward with illustrations, patterns, ancient decor, books, accessories and research notes.

## Making and processing

Target 60–80 projects. Keep basic work at home and unlock convenient alternatives to learned specialist techniques. Aim for one intermediate stage. Home bench for timber, tools and furnishings. Kitchen for food. Windmill for flour, milling cottage for textiles, apiary for wax, Ume for incense and dried plants, harbour for tackle, Masaru for supplies and patterns, terraces for rice and tea.

Branches → timber, reeds → twine, rice straw → binding, clay → ceramics, wool → yarn, flax → thread, wheat → flour, tea → dried leaves, comb → honey and wax, flowers → dried arrangements and dyes, shells → beads.

C01–07 measure, saw, hammer, sand, weave, knit, shape clay. C08–14 tie, arrange flowers, pour wax, grind herbs, mill, paint, inspect. Show actual parts, e.g. thread shells onto driftwood and hear the chime. Allow quick repeats.

Examples include rod, sickle, trowel, can, pick, candles, lanterns, crystal lamps, stools, shelves, benches, tables, cushions, rugs, scarves, blankets, planters, trellises, feeders, wreaths, bouquets, cups, bowls, vases, necklaces, pressed flower books, carvings, picnic baskets, camping stools, fishing baskets, chests, drying racks and spinning wheels. Connect furniture to existing home placement.

## Kitchen and social life

Select an illustrated recipe at the counter, stage ingredients, prepare, visibly cook, plate, then eat, store, serve or share. Animate utensil contact, steam, bubbles, colour, liquid and sounds. Mochi may observe. Maintain auto-cook, perfect results and edible results on completed attempts. Keep buffs optional and modest.

K01–06 lay out, wash, chop, slice, knead, shape rice. K07–12 crack egg, stir, flip, grill, drizzle honey, grind herbs. K13–18 brew, pour, remove baking, garnish, taste, serve.

Target 40–50 dishes. Rice balls, mushroom/pea/vegetable/fish rice, mushroom/pumpkin/vegetable soups, fish broth, grilled mackerel or ayu, steamed bream, stew, vegetable noodles, mushroom udon, coastal noodles, milk bread, honey bread, berry tart, chestnut buns, honey persimmon, fruit jelly, strawberry cake, rice dumplings, berry/apricot jam, yuzu marmalade, green/roasted/herbal/honey yuzu teas, juice, warm honey, iced tea, picnic bento, harvest feast and moon-viewing sweets.

Learn through friendship, watching, errands or discovery. Kiko teaches tea and pastries, Daikichi wok and noodles, Fuku traditional meals, Ume herbs, Mitsuki honey desserts, Hina fruit treats, Jiro freshwater fish, Mio seafood, Nagi preserves and Masaru combinations and books. Eat at home, enjoy rainy tea, picnic on a blanket at the lookout or lake, share at the harbour or pack for the train. Coordinate with independent routines.

## Fishing

Lake shore, Jiro's platform, rowboat, watermill river, waterfall pool, pier, lighthouse rocks and open sea. Safe gentle drift on boats. Action key/bubble to start, point or drag, release to cast, press/tap to hook, hold to reel, release to ease, cancel to leave. Try subtle tension near the float and optional assisted cast/reel. Use local shadows only during fishing. Respond to waves, line sag, rod load, nibble rings, droplets, turns, splash, tail movement and body weight.

F01–06 equip, check tackle, backswing, cast, release line, standing wait. F07–12 seated wait, adjust grip, notice nibble, hook, resist, brace. F13–18 lift small catch, lift large fish on the line, inspect, release, recover miss, pack away.

Proposed 30 species with matching model, swim/struggle, size, season, time, weather, rarity, cooking eligibility, journal art and record. Lake minnow, crucian, koi, catfish, common carp, bitterling. River ayu, char, loach, trout, dace, goby. Falls mountain trout and golden char. Harbour mackerel, bream, flounder, sardine, horse mackerel. Rocks rockfish, black bream and pufferfish. Sea bonito, tuna, yellowtail, flying fish and mahi-mahi. Legendary Lake Lord, Moonlit Koi and Silver Wanderer. Keep, release, record or donate without duplicating catches. Protect rare, legendary and unsuitable fish from cooking.

Occasional Jiro reactions, rainy leaps, Pip watching, distant birds, large wakes and moonlit arrivals. Keep solitude common.

## Preservation and release

Preserve quantities, perfect dishes, tools, bike, placements, friendship, errands, fish logs and donations. Never infer species from historical catch totals. Preserve old generic fish as usable stock. Retain approved running, walking and idle motion. Use shared materials, merged or instanced scenery, lazy hand props, small icons, explicit cleanup and no eager catalogue at boot. Follow the shared memory A–D, character, animal, blocking and world art guides. Compare production views, interaction, memory and performance across desktop, mobile web and installed apps before release.

## Milestone A implementation

The foundation is isolated for review. No production pickup replacement, save rewrite, new art, changes to weather, or change to the player's approved poses. The only edit to the game renderer is to export its existing prop component for the studio. Keep the catalogue out of boot. The gallery runs from the dev server only.

### A1 • Audit

[Generated inventory, sources, recipes and fish](collection-audit.md). Regenerate with `node tools/collection-audit.mjs > docs/collection-audit.md`. See [generator](../tools/collection-audit.mjs).

| Integration | Current behaviour and hazards |
| --- | --- |
| [Standard spots](../src/game/spotLayout.js) and [interaction loop](../src/game/World.jsx) | Seeds 4242 and 9173. Standard IDs encode item, zone and index. Preserve order, day stamps and five forest showcase IDs. Plant availability uses day, darkness, season and wetness. Rod gates fishing, can gates the spring. Only the ordinary pickup curve uses the 280 ms delay, 700 ms flight and 980 ms award. It starts the UI fly effect separately. |
| [Farm](../src/beefarm/FarmWork.jsx) and [trees](../src/beefarm/TreeShake.jsx) | Separate state for shaken fruit, settled pickups, hive readiness, rain and next-day table sales. Farm pickup awards after 900 ms if its claim succeeds. Keep tree rhythm separate. |
| [Forest beds](../src/world/forestActions.js) and [sheep](../src/meadow/meadowVisits.js) | Ume's three bed IDs also serve her workbench. Bed pickups pay on activation. Sheep brushing owns its slot, completion, reaction and cancellation. Never run a second wool award. |
| [Garden and village](../src/systems/live.js) | Plant, water, harvest, starter packets, return gifts, errands, buffs and delayed Lucky bonus are external to standard pickups. Tools cannot be gifted. [Monkey feeding](../src/world/monkeyPrompts.js) uses persimmon. [Railway](../src/world/ridePreview.js) spends old coins. |
| [Craft](../src/game/craft.js) and [home](../src/home/Activities.jsx) | Known recipes check discovery, while crafting checks quantity and ownership. Tea accepts herbs or tea in combination. Stove has a separate tea action. Grilled fish is marked stove-only in the book. Alternative jam and soup share outputs. Perfect food has separate IDs. Preserve auto-cook, missing ingredients and cancellation behaviour. |
| [Collections](../src/systems/liveC.js) | Six daily dig sites, journal, Hoshino donations and catch log. Standard lake and harbour only. No river spots for ayu or char. With [summer fixed](../src/systems/seasonMode.js), only cicada shell and sunflower use the seasonal spawner. Persimmon also has its orchard. Lake Lord and flounder are out of season. Check these gates before promising full completion. |
| [Storage](../src/game/items.js) | Tools are flags, four decor IDs are placeable. Being a keepsake does not automatically grant placement. The drawer allowlist is captured before lazy registrations. Preserve placed UIDs, inside flag, orientation and coordinates. |

### A2 • Catalogue

[Catalogue](../src/collections/catalogue.js) joins lazy labels, spawns, crops, special sources, item uses, loved gifts, recipes and catch awards by stable ID. Keep the existing domain tables authoritative. Update special sources here when an independent actor changes. The generated report checks the known tables, not the number of collision-free runtime spots. Treat ID and display name separately. Use the species list for journal discovery and the inventory table for spending.

### A3 • Motion and transaction

[Contact clock](../src/collections/contact.js) follows the existing gesture duration. Sample elapsed seconds into a reusable frame. Scrubbing is reversible. Create a separate pickupAttempt for a real attempt and pass confirmed contact and arrival flags to step. A missed contact window fails closed. Cancel on interruption, scene change, loss of ownership or disposal. The caller must revalidate the spot and own the single transaction for stock, day, journal, hint, sound, bonus and feedback. Do not keep the old award timer when an adapter goes live.

[Grip solver](../src/collections/grip.js) uses the shared arm solver after the action and before rendering, with world-space source, optional carry and bag targets. Use one solver per actor. It returns the maximum palm error and writes the held centre into caller-owned scratch space. Supply a reachable stand and validate contact before committing. Sample both palms for heavy props. The reference fixtures are elevated to explore reach. Ground alignment, independent berry/plant parts, tool contact, bag flap motion and full route integration remain for B–D.

### A4 • Saves and review

[Read-only import](../src/collections/save.js) clones before applying the existing migrations through v9. Derived stack information has no persisted fields. Unknown IDs keep their count. A generic fish remains one usable unit. A catch log is historical, and koi, sea bream and Lake Lord may already have separate stacks. Never rebuild stock from catch history or grant a second donation. Future persisted fields require the next numbered migration and round-trip tests.

Run `node --test tests/unit/world-collections.test.mjs`, then the [project checks](../AGENTS.md). Run `npm run dev` and open [collectionstudio.html](../collectionstudio.html) at the server root. Select each of the eight items, pause, rotate and scrub through contact, carry, stow and recovery. The left side reconstructs the pickup trajectory without effects. The right side follows the player rig. Current art includes the existing jar proxy for honey. Both views share the clock. The studio forces nosave before importing game state and owns its own scene, temporary vectors and controller. It borrows prop resources. Changing selection must leave storage and the live layout untouched.

KT approved the gentle pickup study on 23 December 2026. The right side uses item-led gaze, a 160 ms anticipation, planted boots, per-item wrist and carry offsets, a 42% longer action and a berry cluster detached from the bush. The left side retains the earlier gaze study. During playback compare real time. Pause to compare normalized poses. The right-hand jar remains a proxy until B. This approval covers the studio only.

The revised studio passed all 15 collection tests, lint and all eight grip and deposit checks. Maximum sampled grip error was 0.00237 and bag error 0.01674. The lowest boot vertex stayed above the floor at five samples per item, including contact and hold. Recheck on real terrain during placement.

With the dev server running, run `node tools/check-collection-studio.mjs` to measure all eight fixtures with Chromium. An optional URL selects another dev port or the bundled study. The check asserts less than 0.01 world units between the object centre grip and source, and less than 0.025 to the bag opening at deposit. These are studio tolerances. Inspect both hands, angle and clipping visually before accepting any new pose.

### Verification recorded 23 December 2026

The eight existing-model fixtures passed the offline Chromium check with no game save written. Maximum measured grip-centre error was 0.00258 units and maximum bag error was 0.01508, both on the shell. The single-frame contact button was changed to bind before paint after a fast switch from mushroom to flower briefly retained the previous marker. These measurements cover the fixed studio stands only. The paired rigs can emit duplicate React key warnings in the development build. Review handheld size, clearances, clipping, prop separation and terrain before shipping motion.

All 15 collection tests, lint, production build and the in-game mushroom pickup smoke check passed. The startup chunk still warns above the 180 KB target. Broader checks had timing failures, including villager footprints and keyboard walking. Do not treat these checks as release approval.

| Chromium 158, iPhone 13 emulation, one startup each | Main 966821c | Foundation |
| --- | ---: | ---: |
| Startup chunk, KB gz | 187.39 | 187.40 |
| Heap at Continue, MiB | 320.81 | 321.98 |
| Heap at reveal, MiB | 339.98 | 333.00 |
| Heap on house exit, MiB | 375.76 | 377.99 |
| Retained heap outdoors, MiB | 421.74 | 421.76 |
| Peak sampled heap, MiB | 496.06 | 501.08 |
| Scene buffers, MiB | 262.79 | 262.79 |

Both production startup memory checks passed with 26 models and no WebGL context losses. Camera frames and simulation time differed. Do not interpret heap variation as a measured regression or optimisation. No physical iPhone Safari or installed-app test was performed.

The isolated terrain rerun measured fine ground at 1,221 ms on main and 1,074 ms on the branch against a 1,000 ms limit. Shoreline loading passed on main and measured 496 ms on the branch against 450 ms. These tests exercise unchanged terrain modules. Keep the thresholds and repeat on a quiet runner.

## B • Reference models approved 23 December 2026

KT selected all eight [reference models](../src/collections/finds.js) in the Field finds review. Keep the approved A stance, gaze and pace for both sides. Keep the coral mushroom, mossy forked branch, detachable berries, pink cosmos, tied rice, capped honeycomb and frame, scallop and faceted dawn crystal. Reuse the same baked asset for close-up, source, pickup and icon. Source dressing stays behind.

Open collectionstudio.html and use Close-up, Habitat, Pickup and Icon. Rotate, pause and scrub for clearance. The eight grip and bag checks passed, plus the 15 unit tests and lint. Chromium at 390 × 844 exercised all views without horizontal overflow or saved state. These are isolated model approvals. The terrain, final tools and actions, live routing, world budgets and physical-device checks are still pending.

## B • Complete model review approved 23 December 2026

KT approved the expanded Field finds gallery. Preserve all 107 studies including the original eight. The [birch grove](birch-grove.md) added five more on 26 December 2026, and the [apple orchard](orchard.md), [toadstool glade](toadstool-glade.md) and [heather rocks](heather-rocks.md) three each on 27 December, and the [sandy coast](sandy-coast.md) three on 28 December, 124 in all. The [additional models](../src/collections/fieldSet.js) cover 16 forest, 37 meadow/farm/garden, 33 water and 21 peak/seasonal entries when counted with the originals. The phase selector and New 99 filter separate the sets. Side view is a second angle when no previous prop exists.

Keep concepts separate from inventory IDs. The twelve fish illustrate existing species, with catch and stock logic unchanged. Seasonal and location filters in the review do not unlock seasons in play. Pickup poses and habitat bases are reference fixtures. The approved models are the source for C, with placement and reaction decisions reviewed separately. Reuse the selected geometry and release its buffers on replacement. Do not populate the world with studio plinths.

The 107 entries were exercised in a 390 × 844 Chromium viewport with close-up, habitat, pickup and icon checks. Hand and satchel tolerances passed, including rechecks after model refinements. This is not a device or live-world budget test.

## C • Placement review, 23 December 2026

Run the Vite dev server and open `/?enter&nosave&t=day&out&at=forest&fieldReview`. Use `window.__fields.frame('mushroom-show-0',1.95,1.85,.44)` to review at the stand and set `window.__fields.view=null` to resume the regular camera. Reload for an untouched world. The development flag and disposable save are both required.

- **9**. [Placement](../src/collections/fieldLayout.js) keeps the original spot IDs. The current layout checks 164 land sites, including seasonal slots. Fish have no fixed spots ([fishing guide](fishing.md)). Keep the find, stance and approach off decks, water, paddy meshes, tall steps and blockers. These checks establish local clearance. They do not prove navigation from every point on the planet.
- **10**. [Source dressing](../src/collections/fieldArt.js) stays after the pick. [Recovery](../src/collections/fieldRules.js) uses the saved taken day, including day zero. Branches and flowers return daily, berries, mushrooms and tea in two days, rice, straw, persimmons, stone and shards in three, crystals in five. No second stock ledger.
- **11**. Existing seasons, night rules and forage counts apply. A wet spell allows day-old mushrooms to return through the rest of the session day. Two shell beds use the planet rotation as a low-tide proxy. This does not animate the ocean height.
- **12**. A busy stand delays collection. Nearby movement bends soft plants. A dry daylight meadow pick can startle one resting insect within 0.46 units, subject to the shared cooldown. No new wildlife spawns or scheduled meetings.

The review covers the existing spot system. Bee farm, garden, sheep, fishing and excavation retain their existing interactions. Concept studies have no automatic inventory mapping. The shared live handoff is documented below. The remaining motion variants belong to D. Check real touch hardware, wildlife response and longer runs before enabling the changes in ordinary play.

See the [152 recipes and unlock conditions](recipe-plan.md) for ingredients, outputs, purposes, gift, quest and discovery rewards and the reverse index of 124 finds.

## C+ • Placement and economy review

This is a development-only preview. Start Vite and use `/?enter&nosave&fieldReview&at=terraces&out&t=day&fieldSeason=spring`. Omitting fieldSeason follows the current game season. The override changes availability only. It does not recolour terrain or unlock seasons on a real save. `window.__fields.frame('bamboo_shoot-terraces-0',2.04,-1.9,.54)` frames the first pea bed. Set `window.__fields.view=null` for normal controls.

| Phase | Review implementation |
|---|---|
| 1. Purpose | The [design table](recipe-plan.md) maps 106 inputs and 17 observations to 152 recipes. [Structured data](../src/collections/islandPlan.json) records ingredients, amounts, station, purpose and unlock rule. |
| 2. Processing and harvests | 15 processing designs include the mill, spinning wheel, sawmill, kiln, dye pot and apiary. Existing hives, herb beds, garden plots and sheep retain their own prompts. Additional rewards require successful actions. |
| 3. Food | 30 meals and snacks and 12 drinks. Learn spring pea rice by giving Tetsuo rice. Learn the golden pea bowl after checking all four gates. No new charge when looking up a recipe. |
| 4. Crafts | 12 tools, 25 furnishings, 15 wearables, 8 garden projects and 5 construction kits. Use straw for weaving and lashings. Solid parts need wood. |
| 5. Lessons | [Lesson rules](../src/collections/fieldLessons.js) track discoveries, gifts, distinct quest objectives and non-destructive study. Test with `window.__fields.book.known`. Dig rewards add pottery or a tablet at existing sites. Museum donations can teach patterns. |
| 6. Balance | [Habitat plan](../src/collections/fieldPlus.js) adds 53 positions across 7 regions. Existing 164 land IDs and 6 fishing stands remain. Reserve 0.39 units between finds and prioritise the closest seasonal plants within the existing 1/2 touch/desktop cap. The lake and coast use sampled dry edges of the drawn waterline. |

On the first successful hive harvest of the day, add wax. Add wildflower honey on odd days or a golden comb on every fifth day (zero-based day 4, 9, ... takes priority). On the second harvest in the appropriate system, add a seed packet for garden plots, a medicinal bloom for herb beds, cloud fleece every third day for sheep, or alternating tablet and vase for excavation. Counters are local to the disposable session. Keep the original yields.

Golden peas and first tea need spring. Luminous fungus and moon crystal need darkness. Chanterelles and blue lotus appear on wet days. Apricot and nectar bonuses favour dry days. Shell, seaweed, clam, pearl, message and rare glass windows use the clock tide proxy. Rare finds take 3–7 game days to return. The 217 spots include hidden seasonal and conditional positions.

This pass defines recipes and progression. The full crafting menu, stations, kitchen actions, live river fishing and seasonal calendar are separate milestones. The lesson evaluator can process all 45 special rewards. The preview currently sends signals for successful gifts, selected deliveries, catches, studies, donations and foraging. Other activities such as mill repairs, paddy inspections, tea service and the full story hand-ins still need their own interactions. Production inventory IDs remain unchanged. Run `node --test tests/unit/field-plus.test.mjs` and review device budgets before enabling the preview for saved games.

### Pickup readability • A + B with a soft rim

Use [the shared find cue](../src/collections/findCue.js) in the outdoor pickup loop. KT locked in a small ivory edge glint on exposed finds, a raised glint among meadow or forest vegetation and on rice and reeds, and a warm highlight following the item's silhouette. Use the same cue for rare and common finds. Keep fishing rings and separate activity prompts intact.

- One nearest visible, live land find within 1.75 world units. The interaction target has priority. Fade the glint when targeted, retain the rim, and release both for pickup. Retain the original silhouette if the player obscures the item.
- Clumps that grow in a nature place (lilac bonnets, shelf mushrooms, heather, cloudberries, sea holly) use the same cue and the same small pick-up label.
  Give the clumps `findsAt(…)` and `<Growing finds>` in [growing.jsx](../src/world/growing.jsx), and put the clump on its prompt as `find`. The
  nearest one then steps out of its instances as a model of its own while it is lit. A second action at the same clump, such as sitting on the
  log, keeps the larger bubble. Hay and ring dust are activities, so they keep theirs too.
- One shimmer about every 4.65 seconds, phased by spot. Respect reduced motion. At full night reduce glint opacity by 32% and rim strength by 53%. Add no light, shadow or pointer target.
- The world owns one reusable sprite and texture and borrows geometry. Only its rim material copies change. Restore the original material on exit and dispose the copies and texture on unmount.
- Run `node --test tests/unit/find-cue.test.mjs`. In field review, compare wheat, field peas and a night find on approach, in reach, then after gathering. Verify the empty bed stays unmarked and the item reaches inventory.

### Focus guidance

When a player chooses Focus, the area highlight on the map leads to the region. Within 4.6 world units, [one gold bookmark](../src/collections/focusCue.js) points to a nearby live source of the selected item or next ingredient. Follow it at the screen edge, then look under its tip. On arrival, the usual action prompt takes over. Fishing marks an available cast in the suggested waters. A tree or dig site signals an opportunity to try, without predicting a random reward.

Offer positions in planet coordinates through `focus.offer(position, height)` after checking availability and before testing interaction distance. Keep normal reach, tap priority and draw limits unchanged. The [marker](../src/ui/glass/FocusMarker.jsx) adds no pointer target or world light and stays still under reduced motion.

Run `node --test tests/unit/focus-cue.test.mjs` and check on a phone that a second apple tree takes over when the first runs out. Hiding the tracker or leaving Focus must clear the marker.

### D • Shared handoff brought forward

For outdoor finds, KT chose the satchel as the only collection finish. Keep the approved A/B glints and soft rim on approach. Once collecting, suppress new cues, the flying HUD icon, item spin, sparkle burst and standard pickup toast. Existing quest, journal and lesson messages remain independent. Fishing and water filling retain their own actions.

[Live handoff](../src/collections/satchel.js) and the [model studio](../studios/collection.jsx) share the slower timing, hand solver, planted stance and gaze. The live pose reads the actual object bounds and the moving bag. The player action advances in simulation time. Only a confirmed grip followed by arrival at the satchel can award a land find. Restore the model on cancellation and never award it twice. An explicit tap takes priority in a cluster once in reach. C+ still requires the disposable field review flag.

Test with `node --test tests/unit/satchel-pickup.test.mjs tests/unit/world-collections.test.mjs`. Check a low flower, tall grain, two-handed branch and night crystal. Watch for a gap between the palm and prop, a second prompt, or any collection effect after storage. Confirm one inventory increment and an empty bed.

### D13–16 • Motion review

Open [Gathering in the wild](../gatherstudio.html) through Vite. The 24 examples use the player rig and authored field models on a level stand. Drag to rotate, switch speed or jump to contact and the satchel. Compare aligns the previous field pose to D at contact, carry, stow and deposit. The displayed time follows D. It is disabled for the three standalone interactions that lacked a comparable controller. The review does not write inventory. Scrubbing poses bypasses the reward transaction.

| Phase | Interaction | What to check |
| --- | --- | --- |
| 13 | Small finds, mushroom twist, flower lift, shell cleaning and cupped light | Her eyes move first. The closer hand meets the find and both boots stay planted. |
| 14 | Berries, herbs, fruit, roots, peas, grain, straw, reeds and lotus | Leaves and stubble stay behind. The grain tilts away from her face. Peas and straw retain the original save IDs. |
| 15 | Branches, driftwood, stones, pick, trowel, flask, hive jar and fleece | The off hand supports a heavy find. The tool withdraws before storage. The spring stays in the world. On the farm only the selected fruit or jar changes hands. The last brush stroke transfers wool to her palm. |
| 16 | First discovery, ordinary pickup and nearby repeat | A new find gets a longer look before storage. Any familiar find picked within 1.4 world units and 4.2 seconds of the last deposit is 25% shorter, whether or not it is the same item. Wood and stone count too. Tools, bundles, cupped finds and brushing keep their full duration. Every pickup then plays at `GATHER_PACE` ([gatherMotion.js](../src/collections/gatherMotion.js)), 70% of the authored time, which KT asked for on 25 December 2026. The poses, contact windows and studio timings are unchanged. Hide competing prompts during the handoff. Each pickup needs its own input. |

[Motion profiles](../src/collections/gatherMotion.js) drive the [controller](../src/collections/satchel.js). Keep the original recipe, unlock, tool ownership and availability rules. The temporary sickle, pick and trowel use a lazy rack shared between pickups. Restore the original transform and detach any tool on cancellation. A successful contact and bag arrival gate the award. The sheep uses its own brushing clock with the same bag target. No post-collection animation or reward popup follows the handoff.

The C+ layout and catalogue remain behind the existing development review switch. D also runs on the regular outdoor spots. It does not enable new recipes, release new inventory UI, replace the garden, or change the fishing minigame. The honey review uses the live bee farm jar. The old prop gallery remains a model reference. The bag is still one baked mesh, so a separate hinged flap is outside this pass.

Run `node --test tests/unit/gather-motion.test.mjs tests/unit/satchel-pickup.test.mjs tests/unit/world-collections.test.mjs` and the desktop gather smoke. Retest farm approach, sheep contact, sloping terrain and reach on device before promotion. KT approved D after the clearance pass below.

### D review • Face clearance

The shoulders start to rise while the legs remain flexed. Long stems tilt forward in the player's frame regardless of the item's rotation. The pick swings outside the cheek. While brushing, use the shallow crouch and limit the extra lean from wrist correction so the brush can follow the coat without bringing her face into it.

The controller checks the animated head against the carried model's oriented bounds. A margin around the cheeks and nose keeps the closest surface clear. Tall items can slide forward instead of sinking into the ground. Apply the correction to the grip before relaxing the hands. Keep contact, award and cancellation in the existing pickup transaction.

The review opens on sheep brushing. Inspect the stroke, tuft and satchel from the side. Also check the pick wind-up, straw, rice and flower lifts. Run `node --test tests/unit/gather-clearance.test.mjs tests/unit/gather-motion.test.mjs tests/unit/satchel-pickup.test.mjs` after changes.

### D approval and interaction coverage

KT approved the revised face clearance and sheep brushing. The studio sampled all 107 catalogue entries in three timing modes. These include fish studies, shared yields and bonus items. This is model coverage, not 107 individual ground spawn types. Outdoor finds, the hive jar, fallen fruit, garden produce, forest herb beds and excavations use the same satchel controller. The flock follows the brush and transfers the tuft to the same bag. Bonuses share the source handoff. Fishing keeps its own reel until H. The expanded C+ population remains in the disposable field review until integration.

## E • Satchel and discoveries, review build

Based on D commit `fda7f1135ba62fab00764bd40c0670f0961a9396`. Open the bag with B or the touch menu. For an isolated sample inventory, run Vite and visit `/satchelstudio.html`. The sample uses the same component, simulated actions and a separate in-memory save. Closing it returns to the review screen.

| Phase | What to check |
| --- | --- |
| 17 | The list with its card beside it from 741 px up, and one page at a time on a phone ([Cloud pocket](cloud-pocket.md)). |
| 18 | Each of the 107 field illustrations comes from the approved model. Inspect origin, availability, uses, loved gifts, day and quantities. A star marks a favourite. A green sparkle flags recent gains until they are tapped. The satchel asks again before spending a favourite or rarity. Existing gift, eat and placement systems handle the action. |
| 19 | The field guide counts distinct finds. It keeps silhouettes for missing entries and reads existing fish records and first discovery dates. Check off silver monkey, moonlit rabbits and duck family observations by hand. The Journal tab holds quests, neighbours, photos and the diary. |
| 20 | Search, filter or sort stacks. Select an ingredient and view its recipes. The 152 plans are the only recipe list, and the tracker shows each ingredient's progress. A save that tracks one of the old bench recipes opens the matching plan. Drawer contents are listed separately. Inside the cottage, move one, a whole stack, or everything with Store all, which leaves favourites and rare finds in the bag. |

Version 10 adds acquisition order, first day, favourites, sighting notes and one tracked recipe. Migration leaves historical first days unknown where there was no dated record. The field guide never converts a fish sighting into an inventory item. The planning list does not grant recipes or make the C+ review placements permanent. A planned species-specific ingredient still needs the fishing rollout before it can be held separately.

The satchel loads on demand. The 11 by 12 sheet uses 144-pixel cells. Keep the order of `src/ui/bag/finds.json` paired with `finds.webp`. To refresh both, run `studios/satchelArt.js` as a browser module in a separate empty Vite page and export `window.baked.data` as JSON and `window.baked.webp` as a decoded WebP. `studios/frameArt.js` gives every picture the same size and line ([Item pictures](cloud-pocket.md#item-pictures)). No second renderer is mounted in gameplay.

Regression checks live in `tests/unit/satchel-inventory.test.mjs`. Check both screen sizes, the Food tab and eating, moving items between home and bag, favourites, tracking and the v9 migration before promotion.

### Phone pages, Cloud pocket

Moved to [Menus, Cloud pocket](cloud-pocket.md), which now covers every screen size.

### Live insects

Fireflies are caught from the swarms that draw them ([liveFlies.js](../src/world/liveFlies.js), [liveCatch.js](../src/collections/liveCatch.js)). A swarm registers where each of its lights is and can hide one. The old spawn rows only set the nightly allowance of 13 and keep their saved ids. A catch teaches the lantern pattern, which takes beeswax, so the firefly can be released from the satchel. Meadow butterflies and grasshoppers caught with the net fill a field guide page ([insects.js](../src/collections/insects.js)) and never enter the bag. Bees and dragonflies are for watching.

### One making menu

The bench, C, the satchel and the journal all lead to one menu with Crafting and Cooking tabs ([Batch.jsx](../src/making/Batch.jsx)). Every old bench recipe has a page there for the same materials, checked in `tests/unit/workshop.test.mjs`. The bench still cooks the simple dishes it always did. `finish` and `beginMeal` take a batch size and spend it once at the end. Tools and the bridge are made once.

### E18–20 • Finished goods and inventory polish

Reset keeps its confirmation, in the satchel's options. The guide can filter by discovery status and section. Recipe availability and category are independent filters. The Food card reads effects and game minutes from the live buff table. Swift, Lucky and Cozy keep their normal duration after eating. Keep their countdowns off the gameplay screen so the quest and tracker stay clear.

The shared icon renderer reads separate sheets for field finds and finished goods, and one for [menu and action pictures](cloud-pocket.md#menu-and-action-pictures). Keep the keys in `fieldIds.json` in the same order as `finds.json`. The second sheet, `goods.webp`, is a 12 by 13 grid of 144-pixel cells. Its `goods.json` companion records the pictures in order: the recipe designs, generic fish, then the six birch goods and the orchard, toadstool glade, heather rocks and sandy coast goods, six each. Birch planks reuse the wooden plank picture. Add new pictures at the end. All 30 fish use a third sheet, `catches.webp`, 6 by 5 cells of 192 pixels in `FISH_IDS` order, baked from their own models by `studios/fishArt.js`. Run `studios/bakeGoods.js` like the field art bake. The models in `studios/madeGoods.js` only run in that studio. The satchel, recipe lists and journal use flat renders with the same camera treatment, outlines and palette as the field collection.

Live stacks keep their saved IDs and perfect dishes keep their sparkle. Skyberry jam and garden soup are distinct recipe illustrations. Their live outputs still stack with jam and soup respectively. Planned recipes use the finished output illustration even before they are playable. The artwork does not change recipes, unlock rules, stations or placed furniture geometry.

### Storage

Storage is available only through Drawer at the cottage bedside lamp (F), using the existing personal drawer save. The painted leather satchel and journal of milestone E were retired on 25 December 2026 for [Cloud pocket](cloud-pocket.md).

### F · Making review, phases 21–24

Open `workshop.html` through Vite for an isolated sample. The studio starts with materials and all patterns available. Switch to Learning mode to see requirements. Restock resets this sample including the room. For world testing, run the development build with `?nosave&fieldReview`. E at the home bench opens the Workshop. The old recipe list only stands in until the Workshop has loaded.

| Phase | Review scope |
|---|---|
| 21 | 80 making projects across 16 station types. The home bench serves 11, the meadow mill serves Windmill, Mill worktable, Spinning wheel and Sawmill, and the apiary table serves one. The satchel can browse patterns away from these sites. |
| 22 | 15 processing recipes. Make wheat flour at the windmill, then use it with water at the mill worktable for fresh noodles. Ingredient links open upstream recipes. Only carried materials count. |
| 23 | [Cloud pocket](cloud-pocket.md) look since 25 December 2026, in place of the dark open-air layout. Each project uses its satchel ingredients and product, with a 2.05 s puff reveal in place of C01–14. Replay and Cancel never spend materials. Make rechecks eligibility and deducts once. Reduced motion skips the reveal. |
| 24 | 25 furniture and decor patterns plus textiles and keepsakes. Place, rotate and retrieve objects in the six-space studio room. The field review uses the world placement controls. |

The 42 meal and drink plans belong to G. The sample shows unlock requirements without simulating villagers. Gift, study and quest conditions rely on the field events available in the world. Some story triggers and the gameplay effects described for new tools are still pending. Keep these stations in field review until those connections and world placement have been playtested.

### G · Cottage kitchen review

Open `kitchen.html` for a disposable sample with the cookbook, workshop and satchel sharing one inventory. The menu switches between panels and can restock the sample. The game integration is scoped to development with `?nosave&fieldReview`. Use Cookbook at the cottage stove (G). The existing primary action and Other dish remain available. Outside the kitchen the satchel recipe link is for browsing.

| Phase | Review |
|---|---|
| 25 | Search by dish or ingredient and filter by readiness or station. One cottage counter covers 25 stove dishes, five oven recipes and 12 drinks. |
| 26 | All 56 planned recipes use the inventory atlases and share normal and perfect artwork. Select a prepared ingredient to open its recipe. Tea accepts a mix of leaves and herbs. |
| 27 | Lay out, prepare, cook, finish and serve. The animation follows the method and uses the game's existing cooking effects when live audio is available. Seasoning replaces cracking an egg because no recipe calls for eggs. |
| 28 | Taste in the gold band for a perfect dish. Auto-cook and Skip give a regular dish. Cancelling or leaving during preparation does not spend anything. Completion rechecks supplies and credits one portion. Serve presents that same portion on the counter. Keep leaves it in the bag. Eat or Drink consumes it. Use satchel gifting near a neighbour in the review world. |

Sample unlocks allow inspecting every dish, including recipes with social requirements. Switch to learning mode to inspect requirements. Make bread and jam before toast, or skyberry jam before buns. The standalone background is a still of the cottage. Serving is a cookbook presentation and does not place persistent furniture or a meal object in the room. The sample uses a temporary inventory and does not simulate NPC routines.

Run `node --test tests/unit/kitchen.test.mjs` for the 152-plan count, art links, cooking modes, ingredient spending, learning and cancellation cases.

## H · Fishing review, phases 29–30

**29 · Locations, equipment and casting.** With the rod unlocked, stop and face open water. The prompt respects boarding, landing and nearby interactions. Bank, pier, river, waterfall pool and lighthouse rocks use the terrain ahead. A stationary lake rowboat or stopped sea skiff uses a seated cast. The harbour retains its existing fishing points. A successful free cast leaves the stretch of water available for another cast. Fixed points keep their existing cooldown.

The 1.9-second motion brings the rod past the shoulder and follows the float through to the landing ring. Willow is the shore default and Tide is the boat default. Compare the three cosmetic designs with `?rodStyle=willow`, `?rodStyle=tide` and `?rodStyle=blossom`.

**30 · Species and storage.** The original 12 species and 18 additions use the lake, river, falls, harbour, rocks and open sea. Check the 30 species in the [animal directory](animal-directory.md). Summer mode excludes Lord of the Lake, Mountain Char and Flounder. The standalone review stocks all seasons and uses a separate sample save.

Each successful catch adds one item under its species ID. Catch count, first day and best size survive cooking. Old unidentified portions remain usable. Journal counts never create stock. General fish recipes skip starred fish, pufferfish, rare and legendary catches. Named ingredients still require that species.

KT approved the phase 29–30 review. Preserve Willow, Tide and Blossom and the separate species stacks. The first 12 fish and 18 additions use the same catch and landing path.

## H · Phase 31 · Water, reeling and landing

Replaced on 25 December 2026 by fishing by hand. The [fishing guide](fishing.md) holds the rules, controls, camera and checks. The catch still resolves the named catch action once after the landing, and Phase 32 still owns catch handling and release.

## H · Phase 32 · Catch decisions

The approved casting and reeling baseline is `1554697`. Keep leaves the named fish in the satchel. Release removes just that landing and preserves the journal count and best length. Donate appears for eligible museum specimens. The koi photo option saves the landing image before release. If saving fails, the decision stays open. Releasing a pufferfish or the Lord of the Lake unlocks its study. Verify from shore, rowboat and skiff.

## I · Phases 33–36 · Time together

Use the round buttons beside the [talk box](characters/village-talk.md#the-box) while speaking with a villager. **Learn**, **Gift**, **Eat together**, **Fish together** and **Favour** each show when there is something to do, and return to the talk afterwards.

- **33 · Lessons.** The saved lesson book uses existing unlocked flags for plans and distinct progress tokens. Kiko teaches Skyberry buns for honey bread and Sunblush tart after jam on two separate days. Inspect the four gates after meeting Tetsuo and turn the mill sails after meeting Genji. Study the vase with Professor Hoshino. Return a lost charm using the nearby monkey prompt.
- **34 · Gifts.** Lesson gifts use the existing gift allowance and recognise perfect variants. Named fish count for fish preferences. The panel protects favourite items.
- **35 · Eating and fishing together.** A meal costs one portion per guest per day. Tea for two different guests teaches First Flush tea. A blanket near the lake or lookout changes the meal dialogue to a picnic. With a rod, cast alongside Jiro at the lake or Gonta near a harbour fishing spot. A successful shared catch grants friendship once per companion per day. Only the player lands a fish.
- **36 · Favours.** Accept and deliver current board errands directly with the requester. Recheck proximity, availability, identity, day and stock before handing anything over. Use the current conversation and release the villager when the visit or cast ends. Daily meal and fishing limits use the existing taken map.

Run `node --test tests/unit/{social-collections,monkey-actions}.test.mjs`. In the world, also check schedule changes during a visit, cancelling a shared cast and resuming a save after the first jar of jam. The expanded workshop and kitchen remain in field review. Picnics use conversation and existing gestures. The standalone review uses sample stock and jumps to a landing.

## J · Phases 37–40 · Hoshino’s exhibitions

- **37 · Donations.** Talk to Hoshino, or open the ledger when he is away. Tap an unstarred original and choose Give, or give one of each with a single confirmation. The item, his plaque note and the reward it reached or moved towards fill the page afterwards. An eligible original can also be given from the Collection, at a plinth too. The existing eleven cases update individually and their completion is counted separately. Other specimens appear in the catalogue. Plinths open their own records.
- **38 · Exhibitions.** Count 77 unique entries. A catch files itself, kept or released, including catches from older saves. Undiscovered entries stay silhouettes with a hint, and never show their name. Wildlife accepts a Field Guide observation or a player-selected album photo. Keep old sketch and research note flags. The museum stores references to photos.
- **39 · Field research.** On alternate mornings Hoshino walks to the door in place of his ordinary excavation, yielding to other commitments. The hall mounts the same ChibiHoshino and BatchMember as the outdoor walker after arrival. The portrait uses the [approved front view](characters/ref/hoshino-trousers-compare.jpg). The room layout is unchanged. The five dig stops retain daily availability. The [desk](../src/systems/museumDesk.js) offers trades for preview-only and off-season specimens. While summer is fixed all fish seasons are eligible. Time, habitat and weather still apply.
- **40 · Rewards.** Round each threshold up. Claim once per prize. Six recipes are made on the Rewards page from unstarred ingredients. Place furnishings through Cottage → Decorate. Wear outfits via Rewards or Wardrobe. Select accessories or rod finishes via Rewards. Completing every entry unlocks the Master Curator outfit, rotating globe and signed plaque.

| Gallery | Entries | 25% | 50% | 100% |
|---|---:|---|---|---|
| Archaeology | 9 | 3 · Vase recipe | 5 · Display cabinet | Keeper outfit |
| Minerals | 7 | 2 · Pendant recipe | 4 · Chandelier | Moonstone lantern |
| Botany | 9 | 3 · Flower frame recipe | 5 · Lotus planter | Greenhouse |
| Coast | 9 | 3 · Wind chime recipe | 5 · Rocking chair | Pearl rod |
| Aquarium | 30 | 8 · Cushion recipe | 15 · Aquarium | Golden koi rod |
| Wildlife | 3 | 1 · Satchel charm | 2 · Picnic blanket | Woodland outfit |
| Seasons | 9 | 3 · Crown recipe | 5 · Wreath | Seasonal tree |

Run `node --test tests/unit/exhibitions.test.mjs tests/unit/lake-field.test.mjs`. The museum smoke test covers the doorway handoff, ledger, hall layer and category widths. The [panel](../src/ui/museum/Exhibitions.jsx) has three pages, Give, Collection and Rewards, in the Cloud pocket look KT chose on 25 December 2026. Shared pieces are in [pocket.css](../src/ui/pocket/pocket.css) (`pk-`) and used by [every menu](cloud-pocket.md). Museum rules are in [museum.css](../src/ui/museum/museum.css). Phones show the chosen item in a menu or a card under the grid. Desktop and sideways phones show it beside the grid. A badge on Rewards counts what is ready to claim. Every control is at least 44 px.

## Milestone K · Activity feedback

| Phase | In play | Regression check |
|---|---|---|
| 41 | Gathering sounds follow hand contact and the material. Well water and sheep brushing use their own action timing. | Cancel before contact. Listen for a single cue on the next successful grip. |
| 42 | Workshop stations, cooking steps and fishing events share 13 short effects. | Mill flour, cook a meal and wind a hooked fish. Releasing the reel stops further clicks. |
| 43 | Petals, chaff, leaves, grit and droplets appear briefly at the source and finish before deposit. | Compare rain with dry weather. Reduced motion and repeat grabs suppress the effect. |
| 44 | Optional sound captions, calmer motion, longer timing, Quiet fishing and tap to reel persist in settings. | Reload an old save and a customized save. Try muted play, Escape to cancel an active job and T to taste. |

Dry plant sources qualify for a butterfly by day or fireflies after dark on one of 19 day offsets per source. The world instance shows at most one rare response per game day. Reloading the world resets that cap. These effects never roll loot or add a post-collection animation.

Longer timing extends manual cooking from 6.4 to 9.5 seconds and relaxes fishing input windows. Calmer motion also gives more time for manual cooking. Quiet fishing auto-hooks and limits tension. The player still reels using touch, E, Space or Enter. The cooking minigame and museum interior redesigns remain separate work.

## Milestone L · Release integration

This section supersedes earlier review-only instructions for the current world. The isolated studios remain available for design review.

| Phase | Release checks |
|---|---|
| 45 | Use the existing desktop and touch budgets and all four memory suites. Field models load within 4.6 units and release beyond 5.1 units. Copies share their geometry until the last nearby placement leaves. The prop kit retains ownership of the original eight studies. |
| 46 | Check both desktop and mobile smoke shards and the installed browser app. Use the home bench for Workshop, the windmill and apiary for processing, and the cottage stove for Cookbook. Developer framing and season overrides require a development build with both review flags. |
| 47 | Run the catalog and migration tests alongside ordinary play. Check 124 finds, 95 projects, 56 meals and drinks, 30 fish species, 77 gallery records and 24 rewards. Twelve fish overlap the original finds. Historical catch counts never create new inventory. |
| 48 | Integrate upstream changes on the candidate branch and request full regression on its PR. Review all job results before merging. |

The world keeps its summer scenery and summer forage. While seasons are paused, additional crops rotate on the normal seven-day calendar so field peas, spring tea and other seasonal ingredients remain obtainable. Rain, tide, night and regrowth rules still apply. The Hoshino exchange remains available for eligible specimens. Physical donations consume one eligible item. The aquarium accepts catch records and wildlife accepts observations or album evidence.

The extended field adds 53 placements. The normal save loads them and the workshop without developer flags. Check `tests/unit/collections-release.test.mjs` for model, icon, save, donation and disposal coverage. The separately deferred cooking interaction redesign and museum room rebuild remain outside this release.

The current world loads the approved field meshes directly. Legacy land props mount only for the old world, the isolated comparison or an unavailable field chunk. Touch follow mode uses the same conservative offscreen filter as desktop for non-shadow-casting planting batches. The large meadow undergrowth batch is divided into smaller bounds for camera culling, retaining every transform and the wind margin. Keep the original geometry and all budget caps.

### Pickup reach and verification

The land pickup prompt can appear before she is close enough to take the find. On tap, walk to a checked stance 0.18 world units from the find, at most 0.018 above it. Stop within 0.008 of the stance before reaching. The last movement step is limited to the remaining distance and still goes through the player collision checks. If another actor occupies the stance, check the other sides. Keep the prompt target through the approach and cancel it when steering takes over.

Check the complete approach with the same shoreline clearance, hut, fences and rock steps as walking. Keep the dune beach anchors separate from the old harbour shell and driftwood rows. A tide or visibility update cannot undo an accepted pickup mid-animation. The hand must still make contact and reach the bag. Interruptions, entering a building, a new day and an already taken spot still prevent duplicate or stale awards.

Run `node --test tests/unit/field-plus.test.mjs tests/unit/satchel-pickup.test.mjs` for layout, alternate stances and deposits. Run `npm run test:smoke -- shore-pickup.mobile.spec.js` on a production build for the one-tap harbour and dune checks.

The six village snowdrop beds rotate through the existing daily quota. The rotation uses the in-game day and the same saved spot IDs. It does not increase the number of flowers or bypass the winter window.

### Progression checks

Run `node --test tests/unit/collection-progression.test.mjs` to check an empty bag through production, lessons, gallery filing and reward claims. The test models repeated trips and successful catches. It selects positive-weight catch rolls and simulates successful interactions, including a successful koi photo. It does not measure travel time, luck, rendering or actual photo storage. Check the coastal tap, stations, mobile menus and frame budgets in the browser suite.

The home bench covers the kiln, forge, dye pot, drying rack, potting, tackle, sewing and other home techniques. Milling, spinning and sawing share the meadow mill table. Make syrup at the apiary. The cottage stove handles all dishes, baking and drinks. The satchel and Workshop point to the physical location.

Daily harvest bonuses use dated markers in the existing taken map. Reloading between two visits preserves progress. The desk restores study lessons for donated specimens, including pottery, inscriptions and river stones. Keep, donate and release are separate outcomes. A physical fish donation does not complete a release lesson. Existing learned patterns remain learned.
