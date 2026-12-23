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
| D Motion | 13 Ground finds and flowers · 14 Plants, fruit, rice and bamboo · 15 Heavy objects, tools, wool and honey · 16 Discoveries, satchel and repeat pickup |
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
| Terraces | Select golden paddy bundles, young tea tips, bamboo shoots and sections, ginger, spring onions, yuzu | Fragrant rice, first spring tea, golden shoot |
| Lake and river | Reeds, lotus flowers and roots, water chestnuts, exposed clay, pebbles, freshwater fish | Blue lotus, ancient shell, unusual river stone |
| Harbour and lighthouse | Scallops, spiral shells, clams, weathered wood, seaweed, sea glass, salt, coastal fish | Low-tide finds, pearl, rare glass, bottle message, unusual shell, sailor keepsake. Leave crabs alone |
| Keeper's Peak and ruins | Stone, embedded minerals, crystals, glow moss, spring water, coins and shards | Inscriptions, Keeper relics, moon crystal, forgotten bell, ancient ceramics |

Trial timing in game days: branches 1, flowers and fungi 1–2, berries and honey 2, fruit/rice/fleece 2–3, minerals 3–5, shells daily or tidal. Rare finds respond to conditions. Tune against real routes.

## Gathering contract

Approach a reachable stand, settle planted feet, turn and look, reach, contact, detach, handle, store and recover. Use the shared controller and springs. Track slopes, palm contact, grip height, gaze, torso, knees, weight, hair, clothing and satchel. Synchronise sound, prop and inventory. Avoid spinning rewards, repetitive head shaking and big celebrations. Show a quiet quantity chip. Reserve inspection for new or special finds.

| IDs in order | Actions |
| --- | --- |
| G01–06 | Pinch small find · kneel and twist mushroom · pluck stem · occasional smell · steady branch and pick berries · support and pinch herbs |
| G07–12 | Reach and twist fruit · shake tree · lift branch by one end · squat and lift weight · brush sand from shell · fill container |
| G13–18 | Cut reeds · bundle and cut rice · cut bamboo · chip mineral · scoop clay · brush sheep |
| G19–24 | Inspect hive frame · cup, observe and release firefly · catch leaf · excavate and brush relic · inspect rarity · open, stow and close satchel |

Bend stems, release petals, shake off soil or sand, spring branches back, sway rice, chip stone, drift fibres, stretch honey, ripple and drip water. Trial seconds: quick 0.7–1, normal 1–1.5, tool 1.5–2.2, animals and discovery 2–3, repeats 0.6–1. Stay low for adjacent picks and bundle where possible.

## Satchel, journal and museum

Responsive leather satchel with horizontal mobile tabs, grid and expanding card. Foraging, materials, ingredients, fish, food, tools, furniture, keepsakes. Show quantity, origin, season, conditions, uses, recipients and first day. Use, gift, view recipes, favourite and jump to journal. Stack, flag recent, sort by type/count/recency, track owned versus required, protect rarities and allow home storage.

Paper field guide with sketches, annotations and pressed flowers. Flora, fungi, observed wildlife, fish records, shoreline, minerals, seasonal discoveries, relics, crafted works, cookbook and memories. Record silver monkey, moonlit rabbits and duck families by observation or photo. Hoshino's growing galleries cover archaeology, minerals, botany, coast, fish, wildlife and seasons. Accept appropriate photographs and sketches. Reward with illustrations, patterns, ancient decor, books, accessories and research notes.

## Making and processing

Target 60–80 projects. Keep basic work at home and unlock convenient alternatives to learned specialist techniques. Aim for one intermediate stage. Home bench for timber, tools and furnishings. Kitchen for food. Windmill for flour, milling cottage for textiles, apiary for wax, Ume for incense and dried plants, harbour for tackle, Masaru for supplies and patterns, terraces for rice and tea.

Branches → timber, reeds → twine, bamboo → strips, clay → ceramics, wool → yarn, flax → thread, wheat → flour, tea → dried leaves, comb → honey and wax, flowers → dried arrangements and dyes, shells → beads.

C01–07 measure, saw, hammer, sand, weave, knit, shape clay. C08–14 tie, arrange flowers, pour wax, grind herbs, mill, paint, inspect. Show actual parts, e.g. thread shells onto driftwood and hear the chime. Allow quick repeats.

Examples include rod, sickle, trowel, can, pick, candles, lanterns, crystal lamps, stools, shelves, benches, tables, cushions, rugs, scarves, blankets, planters, trellises, feeders, wreaths, bouquets, cups, bowls, vases, necklaces, pressed flower books, carvings, picnic baskets, camping stools, fishing baskets, chests, drying racks and spinning wheels. Connect furniture to existing home placement.

## Kitchen and social life

Select an illustrated recipe at the counter, stage ingredients, prepare, visibly cook, plate, then eat, store, serve or share. Animate utensil contact, steam, bubbles, colour, liquid and sounds. Mochi may observe. Maintain auto-cook, perfect results and edible results on completed attempts. Keep buffs optional and modest.

K01–06 lay out, wash, chop, slice, knead, shape rice. K07–12 crack egg, stir, flip, grill, drizzle honey, grind herbs. K13–18 brew, pour, remove baking, garnish, taste, serve.

Target 40–50 dishes. Rice balls, mushroom/bamboo/vegetable/fish rice, mushroom/pumpkin/vegetable soups, fish broth, grilled mackerel or ayu, steamed bream, stew, vegetable noodles, mushroom udon, coastal noodles, milk bread, honey bread, berry tart, chestnut buns, honey persimmon, fruit jelly, strawberry cake, rice dumplings, berry/apricot jam, yuzu marmalade, green/roasted/herbal/honey yuzu teas, juice, warm honey, iced tea, picnic bento, harvest feast and moon-viewing sweets.

Learn through friendship, watching, errands or discovery. Kiko teaches tea and pastries, Daikichi wok and noodles, Fuku traditional meals, Ume herbs, Mitsuki honey desserts, Hina fruit treats, Jiro freshwater fish, Mio seafood, Nagi preserves and Masaru combinations and books. Eat at home, enjoy rainy tea, picnic on a blanket at the lookout or lake, share at the harbour or pack for the train. Coordinate with independent routines.

## Fishing

Lake shore, Jiro's platform, rowboat, watermill river, waterfall pool, pier, lighthouse rocks and open sea. Safe gentle drift on boats. Action key/bubble to start, point or drag, release to cast, press/tap to hook, hold to reel, release to ease, cancel to leave. Try subtle tension near the float and optional assisted cast/reel. Use local shadows only during fishing. Respond to waves, line sag, rod load, nibble rings, droplets, turns, splash, tail movement and body weight.

F01–06 equip, check tackle, backswing, cast, release line, standing wait. F07–12 seated wait, adjust grip, notice nibble, hook, resist, brace. F13–18 lift small catch, net large fish, inspect, release, recover miss, pack away.

Proposed 30 species with matching model, swim/struggle, size, season, time, weather, rarity, cooking eligibility, journal art and record. Lake minnow, crucian, koi, catfish, common carp, bitterling. River ayu, char, loach, trout, dace, goby. Falls mountain trout and golden char. Harbour mackerel, bream, flounder, sardine, horse mackerel. Rocks rockfish, black bream and pufferfish. Sea bonito, tuna, yellowtail, flying fish and mahi-mahi. Legendary Lake Lord, Moonlit Koi and Silver Wanderer. Keep, release, record or donate without duplicating catches. Protect rare, legendary and unsuitable fish from cooking.

Occasional Jiro reactions, rainy leaps, Pip watching, distant birds, large wakes and moonlit arrivals. Keep solitude common.

## Preservation and release

Preserve quantities, perfect dishes, tools, bike, bridge, placements, friendship, errands, fish logs and donations. Never infer species from historical catch totals. Preserve old generic fish as usable stock. Retain approved running, walking and idle motion. Use shared materials, merged or instanced scenery, lazy hand props, small icons, explicit cleanup and no eager catalogue at boot. Follow the shared memory A–D, character, animal, blocking and world art guides. Compare production views, interaction, memory and performance across desktop, mobile web and installed apps before release.
