# Tiny Planet — Art Direction

**Mood:** a slow summer afternoon in a hillside village from a Ghibli film. It's cozy, breezy and handmade. The whole world fits in your palm.

## Palette (pastel watercolour)
| Role | Day | Dusk | Night |
|---|---|---|---|
| Sky top | `#8ec5e8` cornflower | `#6b6fa8` lavender | `#141a3a` ink blue |
| Sky horizon | `#fdf3d8` cream | `#ffb38a` apricot / `#f78fa0` rose | `#2e3c6e` deep periwinkle |
| Grass | `#9fd17a` / `#7fbf6a` / `#c8e08a` patches | warmed by the sun | cooled by moonlight `#4d6b8a` |
| Path | `#ecd9a8` sand | | |
| Water | `#7fd0dc` → `#bff0f0` foam | | |
| Roofs | `#d9655b` brick red, `#5f8fc4` slate blue, `#e8a24a` ochre | | |
| Walls | `#fbf3e4` plaster, `#f2e2c4` | | |
| Lamps / windows | `#ffcf6e` → `#ffb04a` warm glow | | |
| Fireflies | `#e8ff9a` | | |

## Shading
- Everything uses a **3-step toon ramp** (MeshToonMaterial plus a nearest-filtered gradient map), which gives flat painted light and shadow bands.
- **Inverted-hull outlines** (drei `<Outlines>`) in warm dark brown `#4a3a35`, not black, so it reads like ink lines.
- Ground uses **vertex colours** with soft painted patches and the props' warm toon ramp; see *Ground and water* below.
- Postprocessing: soft **bloom** (windows, lamps, fireflies, sun), a subtle **vignette**, and **paper grain** noise overlay.

## Planet layout: one slope from the peak to the sea
Full design: [`docs/superpowers/specs/2026-11-24-world-rework-design.md`](docs/superpowers/specs/2026-11-24-world-rework-design.md). Region data lives in `src/world/regions.js`; the old layout stays behind the dev-only `?world=old` flag until the new one is signed off.
- **The slope:** the planet (R 10.4) runs downhill from **Keepers' Peak** at the north pole to a **sea** at the south cap. Everything in between sits where water, wind and people would put it.
- **Four chains** tie the regions together so each place has a reason to be there:
  - **Water:** a spring under the peak feeds one open **river**: over the **cliff** waterfall, through the **terraces**, past the **village**, into the **lake** (with **drowned ruins**) and out through a valley to the **harbour** and the sea.
  - **Harvest:** rice terraces and meadow fields feed the village, and **one Dutch smock windmill** grinds on the windward rise above the meadow.
  - **Wind:** the mills face the sea breeze; the lighthouse and harbour boats read it too.
  - **The keepers:** an older people left a spiral on mossy stone at six sites (peak circle, torii footings by the **giant tree**, the lake ruins shore, the lighthouse base, the old bridge footings and the **museum** trench). Each one is a dig spot.
- **Regions:** Peak, Cliff, Terraces, Village, Lake + Ruins, Museum (a restored keeper building on the lake shore), Harbour, Forest + Giant tree, Meadow + Mills. The [bee farm](docs/bee-farm.md) fills one of two level plots, between her house and the meadow; the other is still free for a later region.
- **Path and river:** the sandy path is a closed loop; bridges sit wherever it crosses the river. The train circles the southern coast (eased inland around the harbour bay) and crosses the river on a **trestle**.
- **Sea:** shallows along the shore are wadeable; deeper water stops her with a gentle toast. Gatherables, villagers and dig sites stay on dry ground.
- **Wild plants (house style):** every wild plant is from the house-style plant kit (`src/art/vegetation/`), so the planet's plants match her cottage yard: soft round parts, a creamy top sheen, the warm toon ramp and the brown ink outline (on nearby plants only). Six kinds: short grass, tall grass, fern, bush, flowering bush and five-petal wildflowers in six colours. No spiky blades.
- **Trees (house style):** every tree is from the yard tree's family (`src/art/trees/`): soft puff crowns with the creamy top sheen, warm bark with root flares and branch arms, the brown ink outline on nearby trees. Kinds: puffy tree (the yard tree), sakura (pink every spring), maple (red in autumn), chestnut, persimmon (orange fruit that stays all winter), rounded fir, salt-bent pine, camphor and the giant tree. Seasons and wind act on the crowns only.
- **Tree layer** (`src/world/treeLayer.js`, `TREE_PLAN`): placed by region with its own seed, at load (colliders and the camera use them): firs on the peak and cliff (summit open), maples and chestnuts among the forest's camphors with firs on its edges, persimmons and one sakura in the village, lone trees and a windbreak row on the meadow, shore trees by the lake and museum, rim trees on the terraces, a few pines on the harbour coast, and groves of 3–7 on the lawns between. Open plots, the meadow's tall-grass field, the drowned ruins and the giant tree's clearing stay clear, and no tree stands on a gathering spot (spots are laid out exactly as before). `?trees=old` shows the previous trees.
- **Vegetation layer** (`src/world/vegLayer.js`, `VegLayer.jsx`): one pass places them all with its own seed: clumped lawn patches with painted ground between them (`LAWN`, half the old tuft count), tall grass and shrubs along path and river verges, ferns at tree feet, bushes and flowering bushes against house walls. Each region has a look (`PRESETS`): forest fern-heavy, meadow flower-heavy, village tidy with flowering bushes, shores and harbour sparse with tall grass, peak and cliff short grass only. Every plant varies in size, turn and brightness, and comes in a couple of leaf / flower-count variants. Wildflowers fold away in winter (outline too); grass tints and wets with the seasons and rain. `?veg=old` shows the previous plants.

## Ground and water ("clay diorama", look A)
Design: [`docs/superpowers/specs/2026-11-25-ground-water-look-design.md`](docs/superpowers/specs/2026-11-25-ground-water-look-design.md). Chosen next to her real cottage props so the ground matches her house: round and soft, ink outlines, warm colours.
- **Ground** (`src/world/groundGeo.js`): one welded mesh, so light rolls smoothly over the hills (cliff rock keeps flat facets). Sunny yellow-green tops `#b8dc62`, grass `#82c34a`, cool hollows `#5aa26a`, soft painted patches; the same warm toon ramp as the props.
- **River and lake banks** (`src/world/groundGeo.js`, `src/world/bankEdge.js`): a pebble shore with a bit of natural mix, KT's pick on 24 December 2026 over a grassy slope, an even mix, and the soft turf edge tried before them. The meadow slopes down to the water with no raised rim. Rounded stones in three sizes (fine gravel, pebbles, a few larger ones, some mossy) lie in pale silt, thin out into the grass along an uneven edge, and go on a little way under the water. About four fifths of the river and lake is pebbly; short grassy breaks interrupt it at uneven intervals, longest on the outside of bends (`bankTable`, own seed). The ground's own material draws it from two values per vertex (`bankAt`), so it needs no extra mesh or draw call. All water is drawn 0.05 below its gameplay level. `?shore=coarse` keeps the ground mesh coarse along the shores.
- **Shore kit** (`src/world/shoreKit.js`): the sea coast's rounded grass lip with its ink outline, and an ink waterline on the coast and the rock under Keepers' Peak. The river and lake need neither. None on bridges, piers, the dock or stepping stones.
- **River banks:** the bank runs unbroken on both sides from the plunge pool to the lake and from the lake to the railway bridge, and rounds off into the pool's, lake's and sea's shore (`joinBanks` in `src/world/shore.js`). No shoreline crosses the open river. The pebbles give way to the coast's look just past the railway bridge.
- **River rocks** (`src/world/bankRocks.js`): the lake's mossy shore stone (`shoreStone.js`), one style from the pool down to the railway bridge; the harbour's pale granite starts there. KT's pick over pale rocks all the way, 24 December 2026: a few groups of one to three, mixed sizes, uneven gaps, long clean stretches of bank between them. Never loose faceted pebbles; the small pebbles are painted by the ground. Each stone is sunk into the foot of the bank, with a tuft of plants beside it.
- **Bank plants** (`src/world/bankPlants.js`): small uneven pockets of tall grass, short grass, wildflowers and a few ferns along both river banks, with bare bank left between them, and a few reeds in the shallows. The plants join the vegetation layer's instanced sets and the reeds share the rocks' mesh, so neither adds draw calls. None on the lake shore; the sea coast has its own pockets (below).
- **Sea coast:** one look all the way round, the lighthouse and harbour coast (KT, 24 December 2026): the rounded grass lip over a short earth wall, and small groups of pale granite just off the bank (`src/world/coastRocks.js`). The land stands as high above the water everywhere as it does by the lighthouse (`liftCoast` in `src/world/harbourTerrain.js`; KT, 25 December 2026: higher, not lighter). One thin edge of sand runs round the whole open shore and widens into dunes with bent pines at three far-apart places ([sandy coast](docs/sandy-coast.md); KT, 28 December 2026). No single coves or loose patches: KT found those inconsistent.
- **Life on the coast** (KT, 25 December 2026): small groups of rock lean on the foot of the bank (`footRocks` in `coastRocks.js`). Irregular pockets of tall grass, wildflowers and pink thrift grow at the sand's inner edge, and clean grass between them (`src/world/coastLife.js`). A few sights sit far apart: two lines of roped mooring posts with a gull, a boat pulled up on the grass, driftwood and starfish (`src/world/coastFinds.js`). The boat has curved planks and rounded rails, and the driftwood bends, knots and a sawn end (`src/world/beachProps.js`), all with full ink. No seaweed: KT chose clean rocks over a mossy line or fronds.
- **Water** (`src/world/waterLook.js`): turquoise shallows `#86e2dc` to deep blue `#2f8fd0` by distance from shore, slow round ripple rings on still water, white flow marks on the river, lily pads with pink flowers on the lake; warm at dusk, deep blue at night.

## Lighting by time of day
The day cycles on its own: one full in-game day every real hour (`DAY_SEC` in `src/time/clock.js`; `?daylen=<sec>` to change it). Phase φ=0 is noon and φ=π is midnight. In walk view the sun moves across the traveller's own local sky. In planet view it moves across the visible face. `?t=day|dusk|night`, `?phase=` and `window.__setPhase()` freeze the clock for screenshots.
- **Day:** high warm-white sun, cream horizon, blue sky, soft cool fill.
- **Dusk:** low apricot sun, rose and lavender gradient, long warm bands; windows begin to glow.
- **Night:** moon-blue fill, ink sky with twinkling stars; lamps and windows blaze warm, and fireflies drift and bloom.
- **Sky gradient:** measured from the planet's visible rim, which dips well below level on a tiny planet, so the walk view gets cream at the rim and cornflower overhead. The palette is authored in sRGB (the hex values above) and converted to linear in the shader.
- **Planet view:** the same palette fills the frame top to bottom, with a soft atmosphere halo hugging the globe.
- **Night glow:** warm window light spills onto the grass around each cottage, and the walls take a faint lamplit warmth. Indoors the cool moon fill drops and warm pools of light sit under the lamp and in front of the stove. These are decals, not extra lights.

## Motion and ambient life
- Grass and tree crowns (crown puffs only, not bark) sway in a shared wind field (vertex shader, gusts travel across the planet).
- Windmill blades turn; the stream ripples with scrolling flow lines and foam.
- Clouds drift on slow orbits, and flocks of birds flap in arcs.
- Villagers (bean bodies, round heads, little hats) walk along great-circle routes with a bobbing gait.
- Villagers stroll along the sandy path, with small sideways offsets so they don't walk in single file.

## The traveller (playable)
- A small kid traveller: a round head with dot eyes and rosy cheeks, a wide straw hat with a red band, a blue tunic, a satchel, and a red **three-segment cape** made of damped springs. The cape trails back with speed, lifts as the traveller falls, and flutters in the wind.
- **Walk animation:** body bob and forward lean, swinging arms and legs.
- **Movement:** gravity pulls toward the planet centre, and Space jumps. Solid things (houses, windmills, trees, stalls, rocks...) push the traveller back out; they are the shared blocker list that villagers and animals use too (`docs/blocking-framework.md`).
- **Camera:** a third-person follow camera behind and above the traveller, aligned to the local surface "up", so the horizon always curves away.
- **Planet view** (V, or `?view=orbit`): drag to spin with inertia.

## v3: village life and finer detail
- **Cape:** a tapered strip of cloth, 5×8 points simulated with verlet physics. The top row is pinned to the shoulders, and the cloth holds together along its rows, columns and diagonals. Gravity pulls toward the planet centre, a body collider keeps it behind the back, and the ground keeps it above the surface. Wind gusts add flutter. Because it's simulated in world space, it trails behind and swings on its own when the traveller runs, turns or jumps. The colour shades from warm red at the shoulders to deep red at the hem.
- **Camera:** a ray from the traveller to the camera checks for houses, roofs and tree crowns. If something is in the way, the camera pulls in in front of it and lifts slightly.
- **Painted surfaces:** a shader adds noise in each object's own space for brushy colour variation on the ground, path, walls, roofs, wood, soil and stones. Soft **cloud shadows** (noise drifting at the clouds' orbit speed) slide across the ground in daylight.
- **Village props:** two **arched wooden bridges** where the path crosses a stream meander. The traveller and villagers walk up and over them.
  - Two **washing lines** with a basket underneath: one behind the teal house at the square, one at Natsu and Momo's in the forest. The washing swings from the rope in the shared wind.
  - A **letterbox** at every house (16). One classic round-topped box in eight coats: coral, sage, teal, butter, rose, shore, honey and forest, each with its own badge, trim and roof decoration. Reuse them as `letterbox-<coat>`.
  - A **wayside shrine** with a red roof and a little torii.
  - **Path lanterns:** the market's street lamp at .8 of its catalog size, about 3.2 units apart on alternate sides of the path, from the market past her cottage and over the bridge to the museum. None stand in the forest or the meadow. At dusk they switch to the lit build, with a soft pool of light painted on the grass (no light source).
  - Smooth **round pebbles** in small families along the path edge.
  - KT approved these on 25 Dec 2026. Pieces: `src/props/items/lane.js`. Where they stand: `src/world/lane.js`, drawn by `src/world/Lane.jsx`.
  - Warm windows with **curtains**, sills and lintels, and **moss** clumps on the roofs.
- **Ambient life:**
  - **Chimney smoke**: soft puffs that rise, grow and drift on the wind.
  - **Butterflies** in the daytime.
  - **Dandelion seeds** drifting upward.
  - Swaying **wildflowers** on stems (vegetation layer).
- **Views:** `?view=detail` is a fixed close-up of the village and bridge, used for details.png.

## v4: bigger world, biomes, real people
- **Scale:** the planet radius grew from 5 to 8, about 2.6× the walkable area. Hill amplitude scaled with it. Sizes, colliders and clearances are defined in world units (`K = 5/R`).
- **Zones**, laid out to stay clear of the path, stream and village (`ZONES` in `world.js`, props in `zones.jsx`):
  - **Lake:** a carved basin with a sandy shore, a watercolour water cap (ripple noise, foam rim), a plank **dock** with a lantern, a bobbing **rowboat**, reeds, rocks and an angler.
  - **Cliff and waterfall:** a mesa with rocky sides (vertex colour by slope), an animated falling sheet, foam puffs, a plunge pool and a creek running to the lake.
  - **Rice terraces:** quantised terrain steps with teal paddy tops, about 1,400 swaying rice clumps, a scarecrow, a hut and two workers.
  - **Train loop:** two rails around the southern latitude ring with about 220 sleepers, and a steam engine with three coaches (lit windows) and smoke.
  - **Harbour:** a bay with a pier, three moored boats, a red-and-white lighthouse, crates and barrels, harbour houses and two dock workers.
  - **Mossy ruins:** broken and tilted columns with moss caps and ivy, an arch, a fallen column, slabs and a visitor gazing up.
  - **Camphor forest:** 34 broad, multi-blob camphors with ferns, plus a **giant tree** on a hill with flared roots, a shimenawa rope with paper streamers, and a torii.
  - **Meadow hills:** a vast, calm field of tall waving grass (radius 0.65 rad round the meadow centre, KT's pick from 0.45 / 0.55 / 0.65) with **one windmill** on the rise, a worn trail through it, and wildflowers on its edges (the meadow preset). KT's picks (Dec 2026), in `src/world/MeadowField.jsx` and `meadowLayout.js`:
    - **Grass:** style A "soft reeds", tone "sage and gold" (`#8fb85a` → `#b9cf72` → `#ecd98a`). Camera-facing cards, 2 triangles each, about 4.7k cards in one draw call (~10k tris); blades are drawn in the shader with a thin, distance-faded ink edge. It sways with the shared wind and a gust band rolls across it on the sea breeze. Trees, ferns and the vegetation layer stay out of the field (filtered after placement, so no seed shifts).
    - **Walking through:** the grass parts round her as she walks (pushed outward and leaned along her stride, bent without stretching) and springs back with a small overshoot over a couple of seconds along her wake; pressed blades darken a touch.
    - **Edges and clearings:** trees are cleared only in the heart (`TREE_CLEAR_R` 0.48); the groves further out stay as islands and the grass flows round them (a bare ring, then short mown grass). Gathering spots stay tucked in the tall grass, marked only by their twinkle (KT: mown clearings round them looked too bare); the bench, the hollows and the kite stake sit in small mown clearings (`open` in `MeadowGrass`).
    - **Activities** (`src/world/MeadowLife.jsx`, lazy; prompts through `src/game/near.js`):
      - **Pickups twinkle** above the grass that hides them (one instanced set of tiny sparkles, only near her).
      - **Fireflies** drift over the grass at dusk and night (64, two instanced draws), more of them on still nights (the shared wind's calm).
      - **Kite** on the rise by a stake (`KITE_STAKE`, blocker `kiteStake`): "Fly the kite", then fly it by moving (KT: more interactive than let out / reel in). She keeps facing the kite and walks at about half pace any way the keys say: backing away pulls it up and lets the line run out (up to 6), walking toward it lets it sink (into the grass if she keeps on; back away to lift it again), stepping sideways swoops it across the sky and the breeze brings it back downwind. E loops it, F reels it in; leaving the meadow reels it in. The prompt bubble sits on her hands, where the line meets her. Camera: behind her, following the kite, with a wider lens (48°) so she and the kite are both in view. The gust band still lifts it.
      - **Lie down in the grass** in three mown hollows (`HOLLOWS`): she sits, lies back, and the camera shows her from above, then tips down to grass level looking up at the sky with grass tips along the bottom. Moving gets her up.
      - **Mill bench** (`MILL_BENCH`, blocker `millBench`, a market-bench prop) beside the mill on its east side (KT: beside, not in front; the west side holds the miller girl's and the boy's pace lines), facing out over the field: sit, and the camera swings to a front three-quarter view with the mill beside her.
      - **Critters:** grasshoppers and butterflies startle out of the grass ahead of her by day (a pool of 4) and settle; "Catch the …" swings a small net, a toast, and it's let go. Small (KT: the first ones were far too big): a grasshopper 0.045 long, a butterfly 0.06 across; hidden in the grass is fine. The grasshopper is modelled properly: long body, big head and eyes, folded wings, big angled hind legs, thin legs and swept-back antennae; it noses up as it springs.
    - **Windmill:** draft A, a Dutch smock mill after KT's reference photo (`windmillDutch` in `src/props/items/windmill.js`, review at `/propstudio.html?id=windmillDutch`): teal planked octagon base with shutters, thatched tapered body, ladder step 2 (girth ×1.3, sharp cap 0.36), lattice sails turning into the sea breeze. It is a blocker (`meadowMill`). The old six-mill field is kept only as placement data so seeded layouts don't shift.
- **Performance:** everything repeated is instanced. Zone props, harbour houses and townsfolk are **distance-culled** in walk and close-up views and always shown in planet view. The meadow flowers and ferns are kept simple.
- **People** (`people.jsx`), built from smooth capsules and lathe shapes:
  - Lathe torso and skirt, hips, thighs and shins with knees, feet, upper arms and forearms with elbows, and hands.
  - Faces have eyes with highlights, brows, a nose, a mouth, ears and cheeks.
  - Hairstyles: short, bob, long, bun and pigtails. Hats: straw, cap and kerchief.
  - Outfits: dress, overalls, apron dress, shirt with trousers, shorts, and a sailor collar.
  - Ages and sizes: toddler, kids, teen, adults and elders. Elders are hunched and walk slower.
  - **Walk cycle:** thighs swing with knees bending as each leg comes forward, feet roll, arms swing opposite the legs with bent elbows, the pelvis bobs and sways, the chest counter-twists, and the head counter-bobs. Idle pose: breathing, glancing around, and some figures wave.
- **The traveller** is now a kid in a straw hat, overalls and satchel (no cape). Hold Shift to run.
- **Townsfolk:** 10 walk the path, 3 chat in the village square, and others pace at the harbour, terraces, mills and giant tree, fish from the lake dock, or stand at the ruins.
- **Views:**
  - `?view=hero`: front three-quarter shot of the traveller.
  - `?view=lineup`: every character type standing in a row.
  - `?view=zone&z=lake-waterfall|terraces-train|harbour-ruins|forest-giant|meadow-mills`: zone close-ups.
  - `&trainAt=<lon>`: parks the train at a set position.

## Soft-body characters (current default)
The player and all 22 villagers share one **soft-body** look: an SDF of head, neck, torso, arms and legs blended with smooth-min, baked once per body type with marching cubes, then skinned to a small skeleton (GPU skinning). Limbs grow out of the body with no seams. Clothes (overalls, dresses, aprons, yukata, sailor collars, jackets, cardigans) are painted in the fragment shader from rest-pose regions with anti-aliased edges. Rigid pieces (hair, hats, sleeves, cuffs, scarf, satchel, props) ride on bones.

### Flags
- **Default:** soft-body player (`GhibliPerson`) and soft-body villagers (`Character` + `villagers.js`).
- `?oldchar=1`: restores the v4 stick-figure player and villagers.
- `?char=sprite`: the 2.5D billboard traveller (front/back/side sheet in `src/assets/traveller-sheet.png`).
- Character studio: `?view=charstudio` with `angle=front|three|side|back`, `pose=walk`, `freeze=`, `compare=1`.

### Variety
Villagers differ by body (tall / short / round / slim, toddler → hunched elder), hair (bob, braids, bun, ponytail, short, long, bald, beard, grey), clothing matching their zone (fishers at the harbour, farmers at the terraces, bakers and elders in the square), props (baskets, fishing rods, parasols, canes, glasses), and walk / idle personality.

### Performance
- Body meshes are cached per body-parameter set; materials are cached per outfit.
- Static rigid pieces under each bone (hat, glasses, buttons, props, scarf ring, straps) are **merged** into one cel mesh + one basic mesh + one outline mesh at mount time.
- Villagers fade through three LOD levels by camera distance (props and sleeves drop first, face detail next). Whole walkers are culled past the planet horizon and, in close views, past ~12 units.
- A planet-wide **horizon cull** also hides world meshes on the far side (houses, trees, flowers) so the orbit overview stays under ~1,000 draw calls. It runs every fourth frame, and at once when a new plant set arrives, so a set never draws the whole planet's worth while the world loads.

## Her home, outside
A chibi round cottage in its own fenced yard, matching the interior (same door, the stove's chimney back-left, windows near where they are inside).
- **Cottage:** plump cream walls that bulge round the middle, a three-tier cone roof of chunky orange clay tiles with a donut-and-ball knob, the tiles a little uneven like hand-pressed clay (seeded, so the wobble is stable). Bright orange door arch and window frames, glowing panes, puffy three-leaf clovers on the wall under the eave.
- **Entrance:** the interior's own pieces: lantern posts on stacked stones beside the door, stone steps with a sleepy-cat mat ([picture mats](docs/home-furniture.md#picture-mats-and-softer-furniture)), daisy pots, bushes. Flowering bushes round the foot of the wall.
- **Yard:** two broccoli-crowned puffy trees behind the house, stepping stones to a plank gate in an oval wooden fence, the workbench and the crop corner inside, the letterbox just outside the gate. Rocks and grass sprouts dotted about.
- **Crop corner:** six chibi raised beds (puffy tilled soil with soft furrows, chunky rounded orange-wood rims with corner knobs, in the fence's colours), a stepping-stone path from the front path, a sky-blue watering can, flowering bushes at the corners. The beds lie straight in front of the scarecrow.
- **Workbench:** an open chibi bench with a tool board, a birdhouse in the making and a stool (`workbench` in `src/props/items/lane.js`). It stands far left, back against the fence, looking over the beds (KT, 25 Dec 2026).
- **Assets:** all reusable chibi props (`src/props/items/exterior.js`: `cottage`, `puffTree`, `flowerBush`, `fence`, `gate`, `wateringCan`, `stepStone`, `rocks`, `sprout`) with options for colours, sizes, window layout, roof tiers and unevenness; preview any of them at `/propstudio.html?id=<name>`. The yard composes them into one baked mesh (`src/home/Exterior.jsx`); layout numbers live in `src/home/yard.js`.
- **Views:** `?view=zone&z=home`, `z=home-garden`, `z=home-yard`.

## Gather & Craft UI
- Menus use the soft Cloud pocket panels ([docs/cloud-pocket.md](docs/cloud-pocket.md)). Paper with an ink border and a dashed stitch line is kept for prompts, toasts and things that belong to the world, like the errands board.
- All text is set in Fredoka.
- Icons are pictures baked from small models in the item look, with nothing behind them ([docs/cloud-pocket.md](docs/cloud-pocket.md#menu-and-action-pictures)). Only quiet controls (close, back, arrows, the phone pad) are plain line marks.
- Gatherables are small toon props with back-face ink hulls. They are about 1.4× scale so they read against the ground cover.
- The current interact target gets a pulsing chalk-white ring, drawn through the grass.
- Pickup: the prop pops, sparkles burst, it shrinks into the player, and its icon arcs to the Bag button.
- Colour accents:
  - Ready recipes are green (#6f9e4f).
  - Missing ingredients are red-brown (#c0503f).
  - Locked recipes are a dashed "???" card.

## Loading screen

KT approved the Six Skies garden, Honey Gold B, hover reactions and the stronger flower response. Keep the rounded Fredoka lettering, sprout on the i, gold underline, cream-edged meter and honey button. Keep the island right of the title in landscape and above it in portrait. Omit the subtitle. In portrait, centre the live island at 36% of the viewport height and the title and controls near 76%, respecting the bottom safe area. Keep the touch button stationary and at least 48 CSS pixels tall. Accept one primary release inside the button while preserving mouse and keyboard activation.

- The loader in `index.html` uses `src/title/boot.js` and `title.css`. Vite inlines the boot script. Use one animated progress value for the fill, the rounded percentage and the accessible reading. Progress can only move toward completed work, including the actual indoor gates. Reduced motion updates immediately. The existing game readiness stages control Start. Progress includes completed villager mounts when the title waits for them. Ordinary indoor touch starts prepare the cast after reveal. Keep the full room and critical world gates. On touch, release the garden under the fully expanded cover before resuming the world, or after the quick fade with reduced motion. See [mobile startup](docs/memory-framework.md).
- Morning, Day, Golden hour, Evening, Night and Light rain use the saved clock and the game weather model. Keep the black document background until the first styled title. Show the selected sky, clouds, lettering, sprout and real meter while the cottage loads. Pause the decorative CSS animations until the first interactive frame or fallback. Keep the unpainted iframe behind a copy of the sky, then reveal the live cottage in its final position. Never request a still island image or fade between two cottages.
- Keep the approved paper grain (B) at 3.8% opacity with a repeating 120 × 120 tile. It sits over the title and is independent of the watercolour shader, which retains its washes, edges and colour detail.
- Use `src/title/layout.js` for lighting and camera placement. Keep the cottage float and clouds on CSS transforms. For Light rain, use one field of short falling streaks across both loading and Start. Avoid rings, glints and extra roof drops.
- Use Fredoka’s dotless ı under the sprout. Start the garden before evaluating the game entry. The first 3% tracks the garden driver, worker scene import and interactive frame. After the worker imports its code, preload game modules at low priority unless data saving is enabled. While the live garden covers the game, yield to input after each marked startup job commits without waiting for an extra hidden paint. The worker renders the island and effects on OffscreenCanvas. The iframe forwards input and size changes in CSS pixels. Pace idle frames during loading and yield between shader batches. Float the live island with CSS from its first frame on phones. On desktop use the CSS float after three slow idle frames. Keep the traveller, pets and tap reactions in 3D. Return to normal animation as soon as the renderer recovers. Input, resize and game readiness bypass the idle delay. Keep Start gated by the game. When the garden is live and the game is ready, pause the covered game renderer. Resume under the entry transition, with `tp:revealed` as a fallback.
- Home Screen launches use the relative manifest in `public/site.webmanifest`, a black iOS status bar and opaque black PNGs in `public/launch`. Each device size needs a portrait image at its CSS dimensions times the pixel ratio and a matching landscape image with swapped pixel dimensions. Keep both media queries in portrait device coordinates. The garden document starts black and becomes transparent behind the cover on its first draw. Verify cold launches from the iOS Home Screen separately from browser tests.
- The live garden runs in `garden.html?nosave`. The driver in `src/title/driver.js` tries the local renderer once when a worker is unavailable or fails, including after the first interactive frame. A silent driver or worker gets eight seconds to respond. See [startup recovery](docs/memory-framework.md#startup-sequence) for the later deadlines. Direct entry with `?enter` bypasses the garden. Keep the title pose conditional in `src/animation/life.js`. Gameplay owns saves and the room seen after the transition. If both renderers fail or the watchdog expires, show the sky, progress and Start controls without a cottage.
- The traveller, Pip, butterflies, trees, flowers, windows, chimney, island and clouds respond to taps, clicks and a 55 ms mouse hover. Flowers sway in a cluster with five drifting petals. Keep occasional visitors and the night shooting star. Reduced motion disables hover, idle animation and the camera push.
- For taps, project the visible parts of each character into the rendered view. A direct hit takes priority over touch padding. Test the boundary between her boots and Pip, nearby flowers and the door after rotation with `tests/smoke/title-targets.mobile.spec.js`.
- Verify normal startup in portrait and landscape with `tests/smoke/mobile.spec.js` and `tests/smoke/loader.spec.js`. Check `?t=night` and `?nosave&fastboot` manually. The automated `?enter` shortcut skips the extra WebGL context. The game must receive exactly one `tp:revealed` after the title disappears.
