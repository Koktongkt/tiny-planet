# Cozy Chibi character design (Tiny Planet)

[Six-phase workflow for new characters and migrations](six-phase-guide.md) · [Pilot and batch decisions](cozy-chibi-framework.md)

**Optional interactive face review:** when KT requests the face builder, start `npm run facebuilder -- --char her|fuku|ishi|hoshino --wait` (choose one ID), give KT the printed URL, and wait for `FACE_BUILDER_SUBMITTED`. Read the approval receipt and continue from the saved source; preserve the locked appearance. See [Face Builder workflow](facebuilder.md). The normal game build and review workflow are unchanged.

In-repo design reference for Tiny Planet humans in the approved Cozy Chibi style (concept B). Taken from her (the player).

Use this when designing or implementing a human in the approved "Cozy Chibi" style (concept B). Do **not** build villagers from this document until KT asks. This is the style and implementation reference taken from her (the player).

## Natsu · approved in-game character reference

Momo’s older sister is the cast reference for a side-parted bob, a softly rounded child’s face, and a gathered dress. Use the turnaround for the silhouette, clothing and proportions. Use the right-hand model in the face comparison for the approved 3D contours.

![Natsu’s golden full-body turnaround](ref/natsu-golden-turnaround.png)

| Feature | Details to carry into future builds |
|---|---|
| Hair | Warm brown bob with a high part on her left. Sweep the fringe across her right brow, keep both ears readable, and give the side locks their fullest curve at lower-cheek height. The ends turn inward at the neckline. See the [approved front silhouette](ref/natsu-pass14-side-volume.jpg). |
| Face and neck | Lifted eyes, warm tapered brows, a continuous curve from each cheek into the chin, a light jaw outline and a slim neck above the collar. See the [approved front, three-quarter and profile renders](ref/natsu-pass16-face-and-neck.jpg). |
| Outfit | Sunny yellow puff sleeves, a small scalloped neckline and a gathered skirt. White crew socks and dark brown Mary Janes finish the silhouette. |
| Scale and movement | Use the Natsu entry in the cast scale table when staging her beside Momo. Her stance is steady, with small gestures that read alongside his broader movements. See the [in-engine sibling animation](ref/natsu-momo-sibling-reactions.mp4). |

[Character model](../../src/art/chibi/ChibiNatsu.jsx) · [Cast scale](../../src/art/chibi/castScale.js) · [Natsu’s animation poses](../../src/art/chibi/natsuActs.js)

## Character template (locked by KT, pass 12): start every new chibi here

Her current build is **the template for every future chibi character**. A new character starts from this look and these
numbers, and changes only what its concept sheet asks for (see section 4). Golden reference for her: [`ref/her-turnaround-satchel.jpg`](ref/her-turnaround-satchel.jpg).

![Approved template: turnaround](ref/her-approved-turnaround.jpg)

![Approved template: face from ten angles](ref/her-approved-face-angles.jpg)

**What is locked** (source of truth `src/art/chibi/ChibiHer.jsx`; numbers are in the head frame unless stated):

| Area | Locked choice |
|---|---|
| Face features | Pass 8 eyes; pass 10 layout (eye line `E10Y -0.0048`, `E10X -0.0009`; nose dot, mouth and blush follow); brows line width `0.0040 * s` |
| Skin | `#f3bf98` |
| Profile (nose and chin) | `MIDFACE`: an oval column `[-0.0278, 0.0397, 0.02, 0.0058, 0.014, 0.0012, 0.001]` (the step out under the eye and the flat front) and a chin ellipsoid `[-0.0345, 0.0303, 0.03, 0.0162, 0.0243, 0.0055]`; `MID_FADE = 0`. Shading and AO ignore these shapes, so the front view is just the painted nose dot. Side view: a soft step under the eye, a short flat front past the mouth, a gradual curve into the chin |
| Hair | Pass 11 continuous lobe (`flare()`, `FL 0.34`, `FL_BACK 0.25`; no side-puff spheres), helmet `RH [0.069, 0.0712, 0.0668]`, slim side locks (azimuth ±1.04..±1.42, tip -0.041), top bun unchanged |
| Ears | Small flat skin ovals `[0.0042, 0.0122, 0.0076]` at `EAR {x 0.068, y -0.0165, z 0.0025}`, turned forward 0.75, no ink |
| Body | Pass 3/4 proportions; ankle `anY 0.044`, `leg 0.96`; boots `bootH 1.45`, `bootL 1.04`, `soleY`, `bootShaft`, shoe `#83492a` with a painted sole and welt |
| Outfit | Shirt `#f7ead3`, denim `#4271b8`, scarf `#d9503f`; flat rolled sleeve and jeans cuffs (`SLEEVE_GEO`, `CUFF_GEO`); ribbon scarf tails; painted seams (`outfit.seams`) |
| Satchel | `satchel.js`, `BAG_S 0.079`, wide flat strap |
| Cost | Studio 26 draw calls; head 19 calls / ~57.2k tris in the face close-up |

**How to judge a new character against the template**

1. Run the dev server (`npm run dev`) and take the standard review set with `node tools/chibi-shots.mjs <outDir>`: a four-angle turnaround plus the face from ten angles (front round to the side on both sides, a face-framed side, and two downward game-camera views). Build the same two sheets as above for the new character and show them side by side with its concept sheet and with her sheets.
2. Always check 3/4 and deep 3/4 as well as the side. Every profile change in this pass first went wrong in 3/4 (a beak, then a muzzle). Narrow face shapes stick out in 3/4; keep any profile shape broad (rx >= 0.02) and judge it from all ten angles.
3. Offer KT small, equal steps to pick from rather than one guess (the profile here was chosen from a ladder of 0.0006 steps). Show options side by side; commit only the one KT picks.
4. Check the game camera and a walk cycle before calling it done (hair through shoulders, bag against the swinging arm).

## Approved baseline

- **Pass 8** (face and eyes): live on `main` as merge `56a09bd`. Face layout is pass 6 subtle (`FT = 1`); the iris, crescent and lid line are pass 8.
- **Pass 9** (side buns): live on `main` as merge `efc30e1` (from branch `chibi-her-buns`, commit `a701b8a`). Face, eyes, top bun and fringe are unchanged from pass 8.
- **Pass 10** (turnaround sheet, satchel + hair/face/body details): golden reference [`ref/her-turnaround-satchel.jpg`](ref/her-turnaround-satchel.jpg); before/after [`ref/pass10-turnaround-compare.jpg`](ref/pass10-turnaround-compare.jpg). Approved by KT as part of the template (see below).
  - Satchel (`src/art/chibi/satchel.js`, via the optional `ext.Bag` hook): top handle, stitched flap with two buckled straps, side pockets with a daisy and a scroll, plaid blanket roll with two ties, gold compass charm. One vertex-coloured cel mesh + one ink hull (still 2 draws). Placement `BAG_AT` in `ChibiHer.jsx`; flat wide strap via `ext.strap[6]` / `ext.strapC`.
  - Face: eye line lower (`E10Y = -0.0048`) and a touch closer (`E10X = -0.0009`); nose, mouth and blush follow (`F10` scales it).
  - Hair: wider, rounder dome (`RH = [0.069, 0.0712, 0.0668]`), broad straight side locks from azimuth ±0.9 down to the jaw (they frame the face as on the sheet), fuller back volume, side puffs stretched front-to-back so they read as the bob's curled hem. Ears are still left out.
  - Body: sheet palette (shirt `#f7ead3`, denim `#4271b8`, scarf `#d9503f`), rolled sleeve cuffs (`ext.sleeveGeo`), broad notched scarf tails hanging down (`ext.tailGeo`, `ext.tails`, `ext.tailX`), painted overalls seams (`outfit.seams`: bib pocket rim, fly, hip pockets, bib top). All hooks default to the old look for villagers.
  - Cost: draw calls unchanged (studio 26); her tris ~59.4k -> ~64.7k; startup entry +0.3 KB gz (hooks only).
- **Pass 11** (KT feedback on pass 10): before/after [`ref/pass11-turnaround-compare.jpg`](ref/pass11-turnaround-compare.jpg). Approved by KT as part of the template (see below).
  - Hair: the separate side-puff spheres are gone. The helmet's lower band flares out horizontally (`flare()`, round profile, `FL` at the sides easing to `FL_BACK` behind, zero across the face and side locks), so the sides and back are one continuous lobe with one ink hull; the flare rides the side springs (`aW` 0/1). Rows bunch toward the hem (`NT = 18`), denser azimuths behind. Do not carve a niche for the ears (it folded the shell into ink shards).
  - Ears are back (skin, `aSkin = 1`, `EAR`), resting on the hair just behind the side locks, above the flare.
  - Rolled sleeves and jeans cuffs are flat folded bands (lathe profiles, `SLEEVE_GEO` band and `ext.cuffGeo`), not round donuts.
  - Satchel `BAG_S` 0.1 -> 0.088.
  - Boots: optional body knobs `anY` (ankle up 0.01, with `leg` 1.06 -> 0.96 so the hip stays put), `footY`, `soleY` (flat sole cut), `bootShaft` (chunky ankle); `bootH` 1.45, `bootL` 1.04, `shoeY` 0.05, shoe `#83492a`; a darker painted sole band with a welt line (`outfit.seams`). All knobs default to the old foot.
  - Cost: draw calls unchanged (studio 26); her tris ~64.7k -> ~67.5k; startup entry +0.2 KB gz.
- **Pass 12** (KT feedback on pass 11): before/after [`ref/pass12-turnaround-compare.jpg`](ref/pass12-turnaround-compare.jpg). Approved by KT as part of the template (see below).
  - Kept pass 11's continuous lobe (KT preferred it over the pass-10 puffs after trying both).
  - Side locks slimmer again (azimuth ±1.04..±1.42, tip -0.041).
  - Ears small and flat against the head, turned forward (`EAR`, radii 0.0042 / 0.0094 / 0.0072), not round balls.
  - Nose (12c, KT: no bump; use the face contour, as in the sheet's side view): `MIDFACE` in `ChibiHer.jsx` is a soft swell of the mid-face around the nose, blended into the head (body knob `midface`, also in the decal's `headSDF`). In profile the line dips under the eye, comes out to a rounded nose point and slopes back to the mouth and chin. The body bake shades it with the normals and AO of the head without the swell (`S.mf` is skipped there), so from the front the face looks exactly as before; only the silhouette and its ink change.
  - Nose 12h (KT drew the profile line): straight down from under the eye, a sharp step out, a vertical front that stays forward down past the mouth, then a gradual curve into the chin. `MIDFACE` entries are ellipsoids `[y, z, rx, ry, rz, k]` or oval columns `[y, z, rx, hy, rz, k, r]` (the 7th value is an edge radius); the step and the vertical front are an oval column, a tall ellipsoid under it starts the chin curve. Same in the body bake (`ocol`) and the decal's `headSDF`. The bake grid (~0.004 head units) softens the step into a short ramp. 12i/12j (KT): the chin ellipsoid is fuller so below the mouth the profile rolls back into the chin in one continuous arc; 12j halves the extra fullness (`[-0.0345, 0.0376, 0.0134, 0.0162, 0.0203, 0.0055]`; the 12i chin sagged).
  - 12k (KT: 3/4 looked like a bird): the narrow nose box and chin stuck out of the face like a beak in 3/4. Now the step is an oval column (wide cross-section, rx 0.02, so its sides round back into the cheeks) and the chin ellipsoid is wide (rx 0.03): a broad flat lower face, as in the sheet's 3/4, with the same profile. Judge any MIDFACE change from 3/4 as well as the side.
  - 12l (KT: 3/4 a bit like a monkey): softer and less forward. Column rx 0.016, edge r 0.002, blend k 0.0035, a touch further back; chin ellipsoid 0.0014 further back with a softer blend (k 0.0075). The profile keeps its step, vertical front and chin curve, slightly softer.
  - 12m (KT: smoother in 3/4, side view untouched): every MIDFACE shape recedes by `MID_FADE * x^2` (16, head frame; body knob `midfaceFade`) away from the centre line, and the shapes are wider (rx 0.03 / 0.038) so the fade, not their edges, sets how they meet the cheeks. Zero on the centre line, so the profile is exactly unchanged. To soften 3/4 further, raise `MID_FADE`; it never changes the side view.
  - 12n tried `MID_FADE` 28; KT kept 16. Limit for later: a strong fade turns the swell into a thin keel down the centre line, whose side becomes a real contour in 3/4 and picks up a line of ink by the mouth (faint at 30, plain at 34+), and at 45+ the keel is finer than the bake grid so the profile weakens. Thinning the hull's ink on the keel's flanks was tried and broke the profile outline; do not repeat it.
  - Locked (KT): the 12k shapes moved back 0.0033 (`MIDFACE` nose z 0.0397, chin z 0.0303), `MID_FADE = 0`. Picked from a ladder of 0.0006 steps; this is halfway between options C and D. The 12l softening and the 12m-12n fades remain available (raise `MID_FADE` to ease the swells into the cheeks in 3/4; it never changes the profile).
  - Ears longer vertically (ry 0.0122); brows a touch thicker (line width 0.0040).
  - Skin `#f3bf98` (warmer, deeper peach measured off the sheet; was `#f7d3b8`).
  - Satchel `BAG_S` 0.079.
- Source of truth: `src/art/chibi/ChibiHer.jsx` and the optional hooks in `src/GhibliPerson.jsx`.
- Canonical picture: [`ref/her-B-chibi.jpg`](ref/her-B-chibi.jpg).
- Approved in-game eye and bun shots: [`ref/pass8-eye-closeup.jpg`](ref/pass8-eye-closeup.jpg), [`ref/pass9-front-compare.jpg`](ref/pass9-front-compare.jpg).
- Cast and villager concept sheets (per-character hair, colours, age, outfit — not a licence to start them): [`ref/chibi-sheet-main-cast.jpg`](ref/chibi-sheet-main-cast.jpg) (Her, Grandma Fuku, Professor Hoshino, Grandpa Ishi) and [`ref/chibi-sheet-villagers.jpg`](ref/chibi-sheet-villagers.jpg) (Kiko, Gonta, Mr. Tanabe, Momo, Hana, Daikichi). Ishi's sheet has a stray bun glitch; do not copy it.

**Grandma Fuku, pass 8** (draft, dev-only: `?view=charstudio&dev=chibi-drafts&char=fuku`): polished against her turnaround sheet. Sheet / before / after: [`ref/fuku-pass8-compare.jpg`](ref/fuku-pass8-compare.jpg).
  - Pose: the teacup is gone; hands clasped at the waist as on the sheet, in every pose (still, idle, walk). Sleeves are chest-parented meshes (round shoulder, sleeve, elbow, forearm, cuff, two mitten hands) with their own ink hull; the tiny skinned arms are collapsed (`hideRigHands`) so no skin stub shows.
  - Skirt: the SDF long skirt (`body.skirt 'long'`) replaces the lathe skirt and the painted leg gap. Two new optional body knobs in `spec()`: `skirtFlare` (hem radius, default 1.12 / 1.3) and `skirtTop` (waist radius, default 0.96); Fuku uses 1.34 / 0.86 (the narrower top removes the waist crease). Skirt `#88618f`, cardigan `#9a73a0`.
  - Cardigan: a thin flared hem flap at knee height with a darker lip (open at the front under the apron); the painted cardigan line sits under it. Props sit on the real body surface via the new `coreSDF` export.
  - Apron: waist to just above the hem, wrapped on the body surface, five scallops; bigger pincushion (three pins, as on the sheet). Cream V collar enlarged; glasses `#6e4a2e`.
  - Hair: bigger dome, two broad waves at the parting instead of the curls, temple volume, low swept ridges, larger bun with a wrap ring, and full cover down to the nape (the back no longer shows bare skin).
  - Cost: one merged cel mesh + one ink hull per bone (hips, chest) replaces nine prop meshes; studio draw calls 20 -> 15.
  - Open for KT: shoulder roundness, cardigan hem height, hair wave lines (the sheet's swirl lines are not modelled), glasses rim weight (shared with Hoshino).

**Grandma Fuku, pass 9** (KT feedback on pass 8): sheet / pass 8 / pass 9, body and face: [`ref/fuku-pass9-compare.jpg`](ref/fuku-pass9-compare.jpg).
  - Face: her own jaw `FUKU_CHEEK = [0, -0.029, 0.010, 0.057, 0.027, 0.037, 0.018]` (shared `CHEEK` is `[0, -0.026, 0.012, 0.05, 0.0295, 0.035, 0.016]`): wider and fuller lower, so the bottom half is broad and round and the cheeks sit down toward the chin; the chin bottom is unchanged. Blush moved down and out (`blushAt { dx 0.0016, dy -0.003, dr 1.12 }`).
  - `castFace.jsx`: `makeFace` takes optional `cheek`, `blushAt` and `glassesGeo`; the face decal is built per cheek shape (`faceGeoFor`, cached) so it stays on the skin. Defaults unchanged: Hoshino renders pixel-identical.
  - Glasses: her own frames (`fukuGlasses`): round rims R 0.014, tube 0.0017 (shared 0.0128 / 0.0011), a low curved bridge, arms back to the ears, `#5a3a24`.
  - Hair: the front shape stands a little proud of the forehead (`H_FRONT`), so the hairline is a clean edge above the brows instead of a jagged cut through the skin; bigger bun (0.0285) and wrap ring. Tried and dropped: a rolled tube along the computed hairline (covered the brows, scribbly ink), and swirl locks on the back (stuck out like horns).
  - Arms: no shoulder puff; a tapering tube from the neck base to the shoulder gives a smooth slope. Sleeves thicker (upper 0.021, forearm 0.020-0.0212, cuff 0.0225), hands a touch further forward.
  - Apron shorter (hem at `anY + 0.045`, was `+ 0.030`); pincushion moved up with it.

**Grandma Fuku, pass 10** (KT feedback on pass 9): sheet / pass 9 / pass 10, body and face: [`ref/fuku-pass10-compare.jpg`](ref/fuku-pass10-compare.jpg).
  - Face, a rounded block: narrower head (new optional body knob `headW`, x radius only; Fuku 0.92) and a fuller jaw nearly as wide as the skull, blended broadly so the sides run straight down: `FUKU_CHEEK = [0, -0.030, 0.011, 0.050, 0.026, 0.040, 0.022]`. `makeFace` / `faceGeoFor` / `headSDF` take optional skull radii `hr` to match. Ears and glasses arms moved in with the head.
  - Hair: the sheet's swirl is painted in the hair shader (optional `makeHairMat(..., { lines })` in `castHair.js`): 9 broad locks flowing up and round the head into the bun (`twist 0.45`, a slight wave), each shaded darker on one side, thin grey-brown line between locks, and a 2-arm spiral on the bun. Fades out at the hairline and on the ears. The geometric ridges are gone. First try (15 locks, twist 0.85, darker lines) read as barber-pole stripes. Cap and temples slightly narrower to follow the head.
  - Shoulders slope down more: body top narrower (`shoulder 0.96`, `chestW 1.04`), sleeve joint 0.014 lower, a long tapering tube from the neck base down to it. Tried and dropped: moving the hidden rig's shoulder bones into the torso (stretched the body into spikes); the shoulder ball is instead tall enough to cover the collapsed rig stub.
  - Arms thicker from the side: oval sleeves (`ovalTube`): upper arm 1.22x deeper front-to-back, forearm and cuff 1.18x / 1.14x taller.
  - Hoshino and Her are unchanged (all new options default off; Hoshino's render matched to within run-to-run noise).

**Grandma Fuku, pass 11** (KT feedback on pass 10): sheet / pass 10 / pass 11, body and face: [`ref/fuku-pass11-compare.jpg`](ref/fuku-pass11-compare.jpg).
  - Jaw: full to the bottom, no visible chin, an almost straight bottom line. The cheek shape takes an optional 8th value (edge radius): the jaw is then a flat-bottomed oval puck (`ocol`, half height = ry) instead of an ellipsoid, in both the body bake (`spec` / `core`) and `headSDF`. Fuku: `FUKU_CHEEK = [0, -0.033, 0.011, 0.040, 0.013, 0.032, 0.020, 0.010]` (puck as wide as the skull, bottom at -0.056).
  - Face narrower again: `headW` 0.92 -> 0.86; ears, glasses arms, hair cap, temples and nape follow.
  - Features lower: new optional `makeFace({ featDy })` moves brows, eyes, nose, mouth and blush down together (shifts the decal sampling); Fuku 0.003, and her glasses apply the same offset.
  - Ears taller: radii `[0.0066, 0.0150, 0.0074]` (were `[0.0062, 0.0115, 0.0070]`).
  - Shoulders: a clearer slope. The sleeve shoulder is 0.024 below the rig shoulder line, with a long tapering tube from high at the neck base. The rig's own shoulder is pulled in (`shX 0.90`, `shoulder 0.90`) and its stub shrunk (`armR 0.06`, `hand 0.002`); sleeves use their own `SH_X 0.060`. A flattened cardigan yoke per side closes the gap where the body's skin paint showed through (found by tinting the body skin green).
  - Puffy sleeves: `ovalTube(..., puff)` bulges the middle of each segment (upper arm 0.22, forearm 0.24) on top of the oval cross-sections.

**Grandma Fuku, pass 12** (KT: jaw ends too sharp, top half of the head should be slightly less wide than the face): [`ref/fuku-pass12-compare.jpg`](ref/fuku-pass12-compare.jpg).
  - Jaw puck edge radius 0.010 -> 0.016 with the core shrunk to keep the size (`FUKU_CHEEK = [0, -0.033, 0.011, 0.036, 0.007, 0.028, 0.020, 0.016]`): the corners round inward, bottom still almost straight.
  - Skull narrower than the jaw: `headW` 0.86 -> 0.80 (skull half-width ~0.0465 vs jaw ~0.052); hair cap 0.0575 wide and temples pulled in to match, so the top half reads slightly narrower.
  - Ears moved out and up (`EAR {x 0.059, y -0.009, z 0.004}`) so they show beside the wider jaw from the front; glasses arms follow.

**Grandma Fuku, pass 13** (KT: trace the golden face contour): [`ref/fuku-pass13-compare.jpg`](ref/fuku-pass13-compare.jpg).
  - Traced the sheet's front face row by row (scan from the centre to the outline). With A = face half-width: straight sides from the temples to just below the eyes, then a half-ellipse bottom about 0.5A tall (no flat part, no corners; the pass 11-12 puck read as sharp); chin 0.84A below the eye line, mouth 0.43A, nose 0.17A; eyes about 0.5A apart; forehead nearly as wide as the cheeks (about 2% narrower); hairline about 1A above the eyes; big ears centred about 0.19A below the eye line, outer edge about 1.3A; hair about 1.3A wide at the temples.
  - The jaw's optional 8th value is now `h`: the jaw ellipsoid is stretched up by h (straight sides above its centre, elliptical bottom) in `spec` / `core` and `headSDF`, replacing the puck. Fuku: `FUKU_CHEEK = [0, -0.0387, 0.012, 0.0425, 0.016, 0.036, 0.012, 0.033]`, `headW 0.77`. Fitted to the sheet at the same eye spacing: widths within about 5-8% down the jaw, chin level matched.
  - Mouth and nose lower: new optional `makeFace({ featOff: { mouth, nose } })` (Fuku 0.0045 / 0.002) on top of `featDy`.
  - Hairline raised (cap moved back, front shapes up); temple hair moved out past the face edge and above the ears; ears big and low (`EAR {x 0.053, y -0.025}`, radii `[0.0072, 0.0140, 0.0098]`).

**Grandma Fuku, pass 14** (KT: face too thin, ears too lobe-like): [`ref/fuku-pass14-compare.jpg`](ref/fuku-pass14-compare.jpg).
  - Face about 6% wider: jaw rx 0.0425 -> 0.0452 (rz 0.0365), `headW` 0.77 -> 0.82; ears, glasses arms and temple hair moved out with it.
  - Ears rounder and a little higher, not hanging lobes: ry 0.0140 -> 0.0115, `EAR {x 0.0558, y -0.0225}`.

**Grandma Fuku, pass 15** (KT: ears should be reversed; bottom cheeks a little fuller): [`ref/fuku-pass15-compare.jpg`](ref/fuku-pass15-compare.jpg).
  - Ears: the sheet's ear is a big C, widest at the top and tucked in toward the jaw at the bottom; ours showed its bulk at the bottom (a lobe). The tilt is reversed (top out, `rz -d*0.26`, was `+d*0.08`), ears a little bigger (`[0.0074, 0.0130, 0.0102]`, `EAR y -0.0215`), and a darker hollow on the front face: hair-material `aSkin 2` = skin darkened 20% (new in `castHair.js`; ears with aSkin 1 unchanged). Tried and dropped: reversing the turn (`rotY -d*0.7`), which showed the ear edge-on from the front.
  - Lower cheeks fuller: the jaw's bottom ellipse is flatter and lower (ry 0.016 -> 0.0145, centre -0.0387 -> -0.0402, stretch h 0.0345) so the full width carries further down; a touch wider and deeper (rx 0.0462, rz 0.038). Chin level unchanged.

**Grandma Fuku, pass 16** (KT: jaw fuller and rounded upward, bottom half of the face wider than the top; half-rim glasses): [`ref/fuku-pass16-compare.jpg`](ref/fuku-pass16-compare.jpg).
  - Pear-shaped face: narrower skull (`headW` 0.82 -> 0.76) over a wider, fuller jaw set low with only a short straight section and a softer blend, so the face widens toward the bottom and the jaw's lower corners round upward: `FUKU_CHEEK = [0, -0.0405, 0.012, 0.0505, 0.015, 0.039, 0.018, 0.012]`.
  - Glasses are half-rim: each rim is the bottom half of the torus (`TorusGeometry(..., Math.PI)` turned down); the bridge and the arms meet the rims at the lens centre line.

**Grandma Fuku, pass 17** (KT: brows the colour of her hair and thicker; fix the hair details): [`ref/fuku-pass17-compare.jpg`](ref/fuku-pass17-compare.jpg).
  - Brows: thick soft hair-grey (`#c9c2ba`, width 0.0056, was a thin `#6a6660` 0.0032 line) with a thin darker rim (`#9d948c`), as on the sheet. New optional `featOff.brow { color, edge, width }` in `castFace.jsx`.
  - Hair locks mirror left / right (new `lines.mirror`, `round`): a parting in front and rounded U-scallops curving up into the bun behind, instead of one-way barber-pole twists. 8 locks, `twist 1.35` so the lines arc like the sheet's sweeping curves; darker, crisper lines (`#7a6c63`, alpha 0.6). Tried: plain `abs` mirror (sharp V chevrons behind, `round 0.12` softens them); `twist 0.55` (straight melon stripes).
  - Cleaner hairline: a small depth bias on the hair material (`polygonOffset -1/-2`) lets the hair's smooth edge win over the faceted skin; the front shape sits further back so the dome no longer shows a ledge.

**Grandma Fuku, pass 18** (KT: glasses lower with space under the eyes and slightly bigger; hair totally off, rebuild it): [`ref/fuku-pass18-compare.jpg`](ref/fuku-pass18-compare.jpg).
  - Glasses: rims R 0.0140 -> 0.0146 and the whole frame 0.0026 lower, so the half rim sits clear below the eyes.
  - Hair rebuilt from scratch: ONE big smooth dome (`H_CAP [[0, 0.018, -0.020], [0.066, 0.058, 0.064]]`), wider than the face and set back, so the hairline is a high round arch and the sides stop just above the ears; a nape volume; a round ball bun (`BUN_R 0.030`) raised to sit on top of the dome with a wrap ring at its base. The old front, lobe and temple shapes are gone (they made a visor ledge, side buns and creases).
  - Painted locks are now rings round the bun pushed out into petals (new `lines.rings / petals / amp`): 1.8 rings per radian, 6 petals, so the back shows two rows of scalloped locks and the front and sides show sweeping scalloped lock lines; each lock shaded darker at both edges (`petal`); the base sheen band toned down (`band 0.35`). Tried: locks running to the bun (from the front they converged like garlic segments); 2.6 rings / 8 petals (fish scales).

**Grandma Fuku, pass 19** (KT: the painted lines look wrong, try another method; the hair covers far too much head, the sheet's hair is much thinner from the front): [`ref/fuku-pass19-compare.jpg`](ref/fuku-pass19-compare.jpg).
  - No painted lines: the `lines` option is no longer used by Fuku (it stays in `castHair.js`, off by default).
  - Sculpted locks: a thin cap hugs the skull (`H_CAP [[0, 0.012, -0.015], [0.048, 0.052, 0.058]]`) and 16 lock strands (8 per side, `lockGeo`) lie on it, built along the skull-or-cap surface (`shellR`): each starts at the hairline with a blunt rounded tip, rises first and then sweeps round and up into the bun, flattened (width 0.015-0.017, 0.0066-0.0074 proud of the shell) and overlapping its neighbours. Lock lines come from the hair shader's existing dark band at `aSkin` ~0.47-0.5, written per vertex along each lock's side edges and tip (`lockLines`), so every lock has a drawn edge from every angle; the bun's wrap ring is inked the same way.
  - Hairline `hairlineY(az)`: a high round arch in front (0.037), just above the ears at the sides, the nape behind. The dome is now only a few mm proud of the skull: much thinner from the front, as on the sheet. Bun a round ball (`BUN_R 0.0255`) with a spiral wrap.
  - Tried: geometry-only overlaps relying on the ink hull (it draws only the silhouette, so the locks merged into one smooth cap); wider, thicker locks (the dome read as a helmet again).

**Grandma Fuku, pass 20** (KT: start simple, one ball wrapping the head round the forehead, another ball slightly behind the head): [`ref/fuku-pass20-compare.jpg`](ref/fuku-pass20-compare.jpg).
  - Hair is now only two balls: a cap `H_CAP [[0, 0.006, -0.0135], [0.0505, 0.059, 0.0615]]` whose front edge is the hairline across the forehead and which covers the back down to the nape, and a bun `BUN_C [0, 0.066, -0.030]`, `BUN_R 0.026`, slightly behind the top. The pass 19 locks and the nape volume are removed. Detail (locks, parting, bun wrap) to be added on this base step by step.
  - Tried: cap moved back and down to cover the nape (`[0, 0.004, -0.018]`) bared the top of the forehead; the final values split the difference.

**Grandma Fuku, pass 21** (KT: hair puffier and fuller; forehead / top of head too narrow, closer to the jaw width but still visibly smaller; bun further back, half or less of it visible from the front): [`ref/fuku-pass21-compare.jpg`](ref/fuku-pass21-compare.jpg).
  - Skull wider: `headW` 0.76 -> 0.86 (skull half-width ~0.050 against the jaw's ~0.0505 rx, still visibly narrower at the forehead).
  - Fuller cap: `H_CAP [[0, 0.009, -0.019], [0.061, 0.061, 0.066]]`, set back so the forehead edge stays put.
  - Bun back and lower: `BUN_C [0, 0.060, -0.050]`; about half of it shows above the dome from the front.
  - Ears moved out to clear the fuller hair (`EAR {x 0.0605, y -0.0225, z 0.006}`); glasses arms follow.

**Grandma Fuku, pass 22** (KT: trace the forehead hairline as a rounded block; the back of the head is too swollen, balance it lower; check the side view): [`ref/fuku-pass22-compare.jpg`](ref/fuku-pass22-compare.jpg).
  - Hairline traced from the sheet as a superellipse (`HL`: power 4, half-width 0.046, top 0.040 with a 0.0035 dip at the parting, sides down to y -0.008 at the ear tops). `shapeCap` reshapes the cap ball: in front it lies just over the skin (found by ray-marching `headSDF`) outside the line, every front triangle with a corner inside the line is cut away, and the rim vertices are snapped onto the line and seated on the skin, so the edge is exactly the traced curve. A thin ink tube along the line (`hairlineInk`, drawn with the hair shader's ink band, aSkin 0.48) gives the sheet's drawn hairline.
  - Back balanced: behind the cap centre the dome is pulled in (z x 0.80) and its mass lowered (up to 0.007), so in profile it rounds down to the nape instead of bulging high.
  - Tried: tucking the cap under the skin inside the line without cutting it (ragged edge where it grazed the faceted skin); laying the hair 1.2 mm over the skin (the skin flickered through); covering the temples down to eye level (strips of hair beside the eyes).

**Grandma Fuku, pass 23** (KT: hair a little puffier so it doesn't look wrapped round the head; brows, eyes, nose, glasses and mouth slightly higher): [`ref/fuku-pass23-compare.jpg`](ref/fuku-pass23-compare.jpg).
  - Puffier hair: cap `[[0, 0.010, -0.019], [0.065, 0.064, 0.069]]`; in front it stands 0.010 off the skin (was 0.0055) and rolls down to the hairline over a wider band (`lip = smooth(1.45, 1.0, se)^1.6`), so the edge reads as a soft rolled lip instead of a skin-tight wrap. Bun raised to `[0, 0.068, -0.050]` so about half still shows from the front; hairline ink moved slightly inside the edge and lifted (0.972 / 0.975, skin + 0.0042) so the fuller lip doesn't hide it.
  - Features higher: `FEAT_DY` 0.003 -> 0.0012 (brows, eyes, nose, mouth, blush and glasses move together).

**Grandma Fuku, pass 24** (KT: brows, eyes, nose and mouth slightly higher again): [`ref/fuku-pass24-compare.jpg`](ref/fuku-pass24-compare.jpg). `FEAT_DY` 0.0012 -> -0.0006 (the same step again; negative moves the features up from the shared layout). Glasses and blush move with them.

**Grandma Fuku, pass 25** (KT picked option D from [`ref/fuku-features-ladder.jpg`](ref/fuku-features-ladder.jpg)): `FEAT_DY` -0.0033. Next, the forehead width at the hairline: ladder [`ref/fuku-forehead-ladder.jpg`](ref/fuku-forehead-ladder.jpg) widens the hairline opening and the skull together (`HL.a` / `headW`: A 0.046 / 0.86 now, B 0.0485 / 0.89, C 0.051 / 0.92, D 0.0535 / 0.95; forehead 159 / 167 / 176 / 185 px at the same eye size). The cheeks widen a little with the skull.

**Grandma Fuku, pass 26** (KT picked forehead option D; eyes bigger at the same spacing; hair puffier at both sides): [`ref/fuku-pass26-compare.jpg`](ref/fuku-pass26-compare.jpg).
  - Forehead D: `headW` 0.95, `HL.a` 0.0535.
  - Eyes 14% bigger with the same centres: new optional `featOff.eyeScale` in `castFace.jsx` scales the eye radii only (default 1; Hoshino unchanged). Glasses rims grow with them (R 0.0146 -> 0.016).
  - Hair wider at the sides: cap x radius 0.065 -> 0.0735; ears (`EAR.x` 0.067) and glasses arms moved out to stay clear.

**Grandma Fuku, eye spacing ladder** (KT: eyes and brows further apart): new optional `featOff.eyeDx` in `castFace.jsx` moves the eyes, brows and eye-corner lines out by dx per side (default 0); Fuku's glasses follow via `EYE_DX`. Ladder [`ref/fuku-eyespacing-ladder.jpg`](ref/fuku-eyespacing-ladder.jpg): A 0 (now), B 0.0015, C 0.0030, D 0.0045.

**Grandma Fuku, pass 28** (KT picked eye spacing C and jaw 3 from [`ref/fuku-jaw-ladder.jpg`](ref/fuku-jaw-ladder.jpg)): `EYE_DX` 0.003, `FUKU_CHEEK = [0, -0.036, 0.012, 0.052, 0.0195, 0.042, 0.018, 0.012]`. Then a rounder chin ladder [`ref/fuku-chin-ladder.jpg`](ref/fuku-chin-ladder.jpg), same width and chin height: A jaw 3 (now); B `[0, -0.033, 0.006, 0.057, 0.0225, 0.044, 0.022, 0.012]`; C `[0, -0.0275, 0, 0.062, 0.028, 0.046, 0.024, 0.006]`; D `[0, -0.0235, 0, 0.063, 0.032, 0.047, 0.024, 0.003]`. The sharp look came from a bottom curve that was too flat for its width (straight diagonals into a flat chin), not the seam between the two halves: merging them (B) barely changes it; a taller bottom curve (C, D) gives one soft U.

**Grandma Fuku, pass 30** (KT locked F1 from [`ref/fuku-jowl-ladder.jpg`](ref/fuku-jowl-ladder.jpg); hair detail as slightly darker drawn lines; bun slightly wider): [`ref/fuku-pass30-compare.jpg`](ref/fuku-pass30-compare.jpg).
  - Jaw F1 (fullness lower, below the ears): `FUKU_CHEEK = [0, -0.039, 0.012, 0.0535, 0.0165, 0.042, 0.018, 0.010]`.
  - Bun 22% wider, 8% deeper (`BUN_S [1.22, 1, 1.08]`).
  - Hair lines (`hairLinesGeo`): thin tapered tubes laid on the shaped cap (curves in azimuth / elevation round the cap centre, projected by ray casting against the cap mesh) and a swirl on the bun facing up and back. A separate mesh with the hair material and no ink hull, aSkin 0.37 (~28% darker than the hair), polygon offset so it sits on the cap. Lines: a short centre parting; per side, two front locks curving out from the parting and round the sides, two side locks from above the ears, one from the nape, all running round the head first and rising into the bun at the back. +1 draw call.
  - Tried: lines climbing straight to the crown (read as melon stripes); a bun spiral round the vertical axis (seen only edge-on from the back).

**Grandma Fuku, pass 31** (KT: front pattern wrong, start again from the centre parting): the front lock lines are removed; the front now has only the parting, two lines rising up and outward from the hairline dip in a soft V (`PART { az, el, bow }`). Ladder [`ref/fuku-parting-ladder.jpg`](ref/fuku-parting-ladder.jpg): A narrow 0.25 / 1.05 / 0.06, B medium 0.45 / 1.00 / 0.10 (in code), C wide 0.70 / 0.90 / 0.14. Side and back lines unchanged.

**Grandma Fuku, pass 32** (KT: C wide enough, curve it more and continue it down; then: curve outward, not inward): [`ref/fuku-parting-curve.jpg`](ref/fuku-parting-curve.jpg). Each parting line is a smooth curve through `PART` control points (azimuth, elevation), smoothed in angle space (centripetal Catmull-Rom) and projected onto the cap. It leaves the hairline dip heading outward, bows outward as it sweeps up and round, and carries on down the side of the head toward the ear, outlining the big front lock: `[[0.015, 0.40], [0.22, 0.50], [0.52, 0.66], [0.86, 0.74], [1.15, 0.62], [1.38, 0.38], [1.50, 0.14]]`. First try rose steeply from the dip then bent out (KT: curving inward).

**Grandma Fuku, pass 33** (KT drew the parting): [`ref/fuku-parting-traced.jpg`](ref/fuku-parting-traced.jpg) (drawing, then front / 3/4 / side). Seen from the front it is a U-bottomed V: from the hairline dip each line rises diagonally outward, then curves round to run straight up toward the top of the head (no longer running down the sides). Traced as front-view `(x, y)` points in the head frame (`PART`, ends at x 0.027, y 0.0705) and projected straight back onto the cap (`fromFront`), so the front view matches the drawing exactly.

**Grandma Fuku, pass 34** (KT: more curved lines like that down both sides): [`ref/fuku-front-locks.jpg`](ref/fuku-front-locks.jpg). Three more lines per side of the same traced shape (`NEST`), each starting further along the hairline (x 0.0135 / 0.0255 / 0.0365, on the hairline curve `hlY`) and a little larger (x1.08 / 1.16 / 1.24), so they nest outward down both sides like the sheet's locks. Side and back lines unchanged.
  - More spacing (KT): `NEST` starts at x 0.0175 / 0.0335 / 0.0475, scale x1.10 / 1.20 / 1.30 ([`ref/fuku-front-locks-spaced.jpg`](ref/fuku-front-locks-spaced.jpg)).
  - Spaced out to the ears (KT): four lines per side, starting evenly along the hairline (arc fractions 0.25 / 0.5 / 0.75 / 1.0) from the parting down to the temple just above the top of the ear; outer lines narrower and taller (width x1.10 / 1.00 / 0.80 / 0.55, height x1.15 / 1.30 / 1.45 / 1.60) so they rise up the side of the head. Laid on the cap radially (`radial`, through a sphere round the cap centre) so the side lines wrap round the head instead of falling off its edge.
  - Fewer lines (KT): two per side besides the parting, `NEST = [[0.45, 1.05, 1.25], [1.00, 0.55, 1.60]]` (halfway along the hairline, and just above the ear).

**Grandma Fuku, pass 35** (KT: add the back lines, following the flow of the front): [`ref/fuku-hair-flow.jpg`](ref/fuku-hair-flow.jpg) (sheet top row; Fuku below). Every line now flows into the bun. Targets sit on a ring round the bun's base (`ring(phi)`, angular radius 0.40 round the bun direction); each line is continued from its last point to its target by a great-circle slerp of directions, projected onto the cap (`toBun`). Front parting and the two front locks continue over the top of the head into the crown side of the ring (delta 0.35 / 0.85 / 1.35); one side lock sweeps back from above the ear; two back locks rise from the nape (azimuth 1.95 / 2.55) into the underside of the bun (delta 2.05 / 2.55).

These images are documentation only. They are not imported by the game and are not part of the app bundle or the GitHub Pages build.

![Concept B — her](ref/her-B-chibi.jpg)

![Pass 8 eye close-up](ref/pass8-eye-closeup.jpg)

![Pass 9 front compare](ref/pass9-front-compare.jpg)

![Main-cast style sheet](ref/chibi-sheet-main-cast.jpg)

![Villager style sheet](ref/chibi-sheet-villagers.jpg)

## 1. Style rules

**Proportions.** About **2.5 heads**. Head : torso : legs ≈ **42 : 36 : 22**. Soft barrel torso, short thick limbs, chunky round boots, mitten hands. Her shipped body knobs:

```
H: 0.89, head: 1.45, torso: 1.13, leg: 1.06, girth: 1.25, chestW: 1.12, bellyZ: 0.86,
arm: 0.92, armR: [1.12, 1.4, 1.5], armA: 0.5, shX: 1.26, hand: 1.2,
legR: 1.28, legX: 1.06, foot: 1.4, bootW: 1.5, bootH: 1.22, bootL: 0.98
```

Forearm is about two-thirds to three-quarters of the puff-sleeve width. Do not return to the old adult ratios (`head: 0.84`, `leg: 1.55`). Age is a modest height / girth / hunch change inside this chibi language, not a stretch back to those ratios.

**Head / face shape.** Soft **U**, not a sideways mochi puff. One centred jaw ellipsoid blended into the head; the chin must be smooth (two cheek blobs left a dip / double bump). In the head frame:

```
CHEEK = [0, -0.026, 0.012, 0.05, 0.0295, 0.035, 0.016]  // x, y, z, rx, ry, rz, smin k
ext.knot = [0, -0.023, 0.014, 1.6]                       // scarf knot, just under the chin
```

Approved shape vs the concept (W = hair-silhouette head width, FH = bang tip → chin): face height **0.398 W** (ref 0.397); width at the eyes **0.634 W**; at the mouth **0.599 W**; 10% above the chin **0.425 W** (a touch narrower than the concept's 0.458, accepted).

**Face layout.** Features sit slightly **smaller, higher and closer together** than a literal trace of the concept (KT, pass 6). Tweak scale `FT = 1` — do not ship the 1.5 "stronger" trial. Shared constants, used by all four expressions:

```
FDY = 0.0022 * FT,  FDX = 0.0032 * FT,  FS = 1 - 0.09 * FT
EYE = { x: 0.0278 - FDX, y: -0.0153 + FDY, rx: 0.0116 * FS, ry: 0.0127 * FS }
    = { x: 0.0246, y: -0.0131, rx: 0.01056, ry: 0.01156 }   // at FT = 1
```

Approved landmarks (pass 6 / 8, `FT = 1`). Deltas from the concept are intentional; do not "correct" them back.

| landmark | concept | approved |
|---|---|---|
| eye centre \|x\| (×W) | 0.161 | 0.145 |
| eye centre y (×FH) | 0.442 | 0.403 |
| eye width × height (×W) | 0.144 × 0.154 | 0.128 × 0.141 |
| inter-eye gap (×W) | 0.183 | 0.163 |
| brow y (×FH) | 0.067 | 0.061 |
| mouth y (×FH) | 0.735 | 0.693 |
| mouth width (×W) | 0.090 | 0.091 |
| blush centre \|x\| (×W) / y (×FH) | 0.225 / 0.687 | 0.207 / 0.640 |
| blush size (×W) | 0.098 | 0.092 |

Keep the brows under the bang tips. Eye→mouth gap is **0.290 FH** (concept 0.302).

**Eyes (exact pass 8 recipe — keep this for everyone).** Round cream-white sclera `#fffaf4`. The iris is a large near-black brown ellipse filling most of the eye, **pushed toward the nose** so a white crescent stays on the outer side.

- Centre: `ix = x - sd * RX * 0.22`, `iy = y + RY * 0.02`. Size: `IX = RX * 0.78`, `IY = RY * 0.97`. Outer crescent ≈ **22% of eye width** at mid-height, tapering to nothing at the top and bottom; the iris touches the nose-side edge.
- Fill: edge ring `#1a110d`; inner 0.9 ellipse, linear `#1e1410` (top) → `#2a1a12` from 55% down; warm lower glow `#6b4430` (alpha 0.85 → 0.5 → 0) in an ellipse `0.66 IX × 0.40 IY` centred at `+0.70 IY`. No separate pupil, no second light-brown band.
- **One** highlight only, pure `#fff`, radius `0.34 RX` at `(+0.30 IX, -0.36 IY)` — upper right on both eyes. No lower-left dot, no extra excited sparkle.
- Lid: an **open tapered upper band**, not a closed ring. Angle `-0.35` (nose-side top) over the top to `-π - 0.45` (outer side, ~43% below centre). Max thickness `0.2 RY` (35% outside / 65% inside the eye edge); tapers in over the first 16% and out over the last 40%; heaviest at the outer-upper corner; mirrored per eye (`sd`). The rest of the eye gets only a faint soft boundary `rgba(58,34,26,.28)` at width `0.0005 * s`.
- Closed lids (blink / sleepy): a thick downward-curved lash in ink `#1e1410`, no iris. Excited open eyes scale `1.05` and do not grow a second highlight.
- Must stay readable at game-camera distance and on the **640 px** mobile atlas. See [`ref/pass8-eye-closeup.jpg`](ref/pass8-eye-closeup.jpg).

**Brows, blush, nose, mouth.** Short, thick, softly arched brows `#3b2621`, round ends, line width `0.0034 * s`, tucked just under the bangs (excited / sleepy / rest shift the brow y only slightly: 0.0108 / 0.0088 / 0.0098, plus `0.0004 * FT`). Blush: soft saturated pink ovals `rgba(244,146,140,…)` under the outer eyes, radius `0.0105 * s`, slightly flattened (`ry = 0.86 r`). Nose: a tiny warm dot `rgba(232,148,128,.9)` at `(0, -0.0211)`. Mouth: a small soft U (happy / blink) or a little frown (sleepy) in `#c0533f`; excited is an open D with tongue `#a3403a` / `#ef8076`. Keep the mouth clustered with the eyes.

**Hair.** One sculpted helmet plus clumps, merged to **one cel mesh + one ink hull**. Dark brown `#3b2a22` (shader base `#432c22`, sheen band `#7a5641`). Construction in the head frame:

- Helmet ellipsoid `RH = [0.0662, 0.07, 0.0655]`, centre `[0, 0.003, -0.0045]`, `helmetGeo(NT = 10)`. Hair hangs **straight down** below the equator (it does not hug the jaw). Fringe tips tuck onto the forehead so no double ink line shows under the bangs.
- Fringe from `LOCKS`: three centre locks with a visible but shallow part, outer locks curving down over the temples, plus face-framing side locks down to the cheeks in front of the side buns (`a` from ±1.08 to ±1.40, tip Y `-0.034`). Painted grooves between locks; ink along the fringe lip (`aSkin` 0.47–0.49 → `#2b1a14`).
- **Top bun:** sphere at `[0, 0.0715, -0.008]`, radii `[0.0168, 0.016, 0.017]`, plus a small wrap ring. Leave this as-is unless KT asks.
- **Side buns (pass 9, `PT = 1`):**

| | pass 8 (live before 9) | pass 9 (approved) |
|---|---|---|
| centre | (±0.0615, -0.0270, -0.020) | (±0.0600, -0.0310, -0.014) |
| radii x / y / z | 0.021 / 0.024 / 0.022 | 0.0254 / 0.0259 / 0.0255 (~+21 / +8 / +16%) |

  From the **game camera** they must sit at the **blush-to-mouth line**, not at eye level. A straight ortho front view is misleading: buns that sit behind the head centre are lifted by the downward camera. Pass 9 moves them forward (`z + 0.006`) as well as slightly down. Do not go lower or larger — the 1.5× trial clipped the shoulders. See [`ref/pass9-front-compare.jpg`](ref/pass9-front-compare.jpg).
- Ears were removed; they poked through the side locks. Only re-add them if they stay hidden or are carved into the lock.

**Ink, toon, outfit.** Shared inverted-hull outline, `uT = 0.0042`, colour `#3b2621`. Face and lash ink `#1e1410`. Cel / toon shading only (sun + warm light, cool-warm shade tint, a little rim). Flat, limited palettes; no PBR, no busy trim that costs a draw. Her outfit is simple overalls: skin `#f7d3b8`, cream top `#fbf6ec`, blue bib `#4f7cc4` (`bibW: 0.042`, `waistUp: 0.04`), light-blue rolled cuffs `#6f98d4`, brown boots `#7a4a2e` (`shoeY: 0.036`), two yellow buttons, red scarf `#e0614f`, soft satchel `#a8703f` with a flap and a cross-body `ext.strap`. A clasp button was skipped to save a draw.

## 2. Technical recipe (this codebase)

Her is the same SDF soft-body, marching-cubes bake and GPU skin as every villager (`GhibliPerson` `Character`, same bones and poses). The chibi look is a **lazy chunk**: `src/art/chibi/ChibiHer.jsx`, prefetched from `App.jsx` in parallel with boot (`const chibiMod = CHIBI ? import(...) : null`). `?chibi=0` keeps the old traveller look. Nothing from this file may land in the startup entry.

**Face.** Canvas atlas, drawn once in `drawFaces` — no image file. Decal region `FX = 0.052`, `FY0 = -0.047`, `FY1 = 0.019`; 2×2 of `happy`, `blink`, `sleepy`, `excited`. Atlas **1024** on desktop, **640** on coarse-pointer (`TOUCH`). Texture: `SRGB`, **anisotropy 8**, trilinear mips (`LinearMipmapLinearFilter`). One transparent decal mesh (`renderOrder 2`), `uCell` selects the expression. The decal grid (`NX = 30`, `NY = 22`) is projected onto the same head SDF as the body, then lifted a hair.

**Expressions + blink.** Default `happy`. `excited` when `st.act` is in `{wave, play, reel, pick, pet, photo_wave, photo_peace, photo_hold_fish, photo_twirl, photo_kneel}` and `actW > 0.3`. `sleepy` when napping, or `T.night > 0.7` and idle > 4 s, or idle > 25 s. Auto-blink: `blinkT` resets to `2.4 + random * 2.6` s; if `blinkT < 0.12` and not sleepy, show `blink`. Debug: `?face=` or `window.__chibiFace`.

**Shared hooks.** New `body` / `outfit` / `ext` fields in `GhibliPerson.jsx` (`cheek`, `bellyZ`, `chestW`, `armA`, `armR`, `shX`, `legX`, `legR`, `bootW/H/L`, `bibW`, `waistUp`, `ext.ring`, `ext.strap`, `ext.bagGeo`, `ext.bagC`, …) are **optional and default to the old constants**. Villagers must not change when these hooks exist. After a chibi edit, confirm `?chibi=0` still matches the previous traveller (calls, tris, and pixels within run-to-run noise).

**Perf.** Official caps live in `tests/perf/budget.mjs` / `budget.json`. Startup size is **gzip level 9** of the entry chunk, the way CI measures it.

- Startup: target **100 KB**, fail at **110 KB**. Never put chibi code in the entry; her lazy chunk is about 5.8–6 KB gz. (Main was already ~72 KB after earlier polish; size trim is a separate track.)
- Walk budgets: **mobile 350 calls / 1000k tris**, **desktop 500 / 1300k**. Desktop orbit is **900 calls / 1100k tris**.
- Aim for **≤ ~22 draw calls per character**. Her in-game is 22 calls / ~58k tris; studio idle is 19 / 55,885. Face is 1 draw, hair is 1 cel + 1 ink. Do not add unmerged meshes.
- Bake `res={80}` for her. She eases to **`RIDE_S = 0.8`** while `act === 'ride_bike'` (the ride pose is in local space, so the seat, pedal IK and bars still line up at the smaller scale).

**Studio measure flags** (dev-only): `?fov=4` near-ortho, `&level` eye-level camera, `&frontsun` flat light. Ink width is kept in screen pixels under the long lens.

## 3. Workflow

1. Start from the concept sheet (hers, or the matching cell on the cast / villager sheet). Do not invent a second style.
2. Implement in a **git worktree**, never in the main checkout (that tree is read-only). Branch off current `main`.
3. Prototype in-engine first, not a one-off sculpture. Reuse `Character` plus a lazy chibi module patterned on `ChibiHer.jsx`.
4. Measure against the reference with a near-ortho front shot. Studio measurement tools live outside this repo and are not checked in: `ortho.sh`, then `python3 measure.py`, `table.py`, `profile.py` from the pass 4 set, and `puff.py` for side-bun height. Landmarks use x and sizes in hair-silhouette head widths W, and y in face heights FH (bang tip → chin). "Within 3% of W" was the pass 4 bar, but later face-feature deltas were KT's — do not revert them. **Always re-check from the real downward game camera**, especially anything that sits behind the head centre (side buns, ears, side locks).
5. Deliver a set: face compare (reference | previous | new), eye close-up, expressions strip, in-game walk, bike, and a mobile / follow-camera crop. Check idle plus several walk phases, and that hair does not clip the scarf, sleeves or shoulders.
6. `npm run build` must pass. Unit tests: **`node --test tests/unit/*.test.mjs`** (the npm `test:unit` glob is broken on this Node and fails on main too). Measure startup the same way CI does (gzip level 9).
7. **Commit, never push.** Nothing merges or goes live without **KT's own yes**. Codor pushes. An agent saying KT agreed is not approval. If the branch head changes after a yes, stop and ask again.

## 4. Adapting for a villager (when KT says so)

**Keep fixed.** The eye recipe (crescent width, one highlight, open lid, colours), ink colour and weight, ~2.5-head chibi proportions, U jaw and smooth chin, painted-face + helmet-hair + ink-hull construction, lazy-chunk loading, ≤ ~22 calls, and optional `GhibliPerson` knobs that default to the old look.

**Let vary**, using the sheet cell as the spec: hair cut and colour (bob, bun, braids, bald, scarf or hat), palette, age cues (grey hair, glasses, beard, slight hunch, modest `H` / `girth` change — not the old adult limb ratios), outfit type already in the painter (overalls, apron, jacket, sailor, yukata, cardigan, dress, shirt), and props (cane, basket, rod, hat). Walk personality (`rate`, `idle`, `bounce`) can stay character-specific.

Share the face painter and hair builder; swap locks, clump positions and colours rather than forking a new pipeline. Keep `?chibi=0` and every untouched villager visually identical. Do not start this work from this document alone.

### Professor Hoshino (draft): head pass against the golden turnaround

Golden reference: [`ref/hoshino-golden-turnaround.jpg`](ref/hoshino-golden-turnaround.jpg). Golden sheet, before and after: [`ref/hoshino-pass8-compare.jpg`](ref/hoshino-pass8-compare.jpg). This pass changes only the face, hair and glasses (`ChibiHoshino.jsx`, `castFace.jsx`).

- **Hair:** a full rounded cloud replaces the small cap with 4 locks. Dome `DOME c [0, 0.009, -0.011] r [0.0605, 0.0505, 0.0605]` plus a nape fill, then wave locks placed by `lock(az, el, push, [len, wid, thk], roll)` on the dome: crown ring, silhouette ring (el ~0.4), lower ring (raised to el +0.02..0.10 over the ears), three nape locks, and a fringe that rises off the forehead and sweeps back toward his left. A smaller curl dips on his right. The forehead stays open. Still one cel mesh and one ink hull. The lock basis must be right-handed (`b = t × n`); a mirrored basis flips the winding and renders the hair near-black.
- **Grey:** two soft locks per side at the temple and the sideburn in front of the ear (`#8c8379`), not a patch.
- **Ears:** lowered to the eye-to-mouth line and slightly bigger (`EAR { x 0.0565, y -0.021, z 0.002 }`, radii `0.0068 / 0.0125 / 0.0074`), fully visible below the cloud in side view.
- **Glasses:** opt-in `makeFace({ wire })` → `wireGlassesGeo`: round lenses `r 0.0152` (~1.35× the eye), a gold wire `#b5843e` inked by a dark rim `#4a2e1c` just behind it, an arched bridge, and arms running back to the ears. One vertex-coloured mesh. Fuku keeps the plain rims.
- Rejected on the way: a first cloud at `DOME r 0.064` with fat locks read as an afro and buried the forehead.
- Done in the outfit pass below.

### Professor Hoshino (draft): outfit pass against the golden turnaround

Golden sheet, before and after: [`ref/hoshino-outfit-compare.jpg`](ref/hoshino-outfit-compare.jpg).

- **Removed:** the notebook and pencil, the rust scarf, the custom still-pose sleeves and mittens (`stillArmGeo`, `readHold`), and every add-on chest mesh. These floated off the belly in side view. The `notebook` fidget is out of `HOSHINO_MOTION`; he uses `hands` and `glasses` instead. The old `notebook` pose code is still in `life.js`, unused.
- **Arms:** the rigged arms are back (`arm 1.12`, `armA 0.30`, `armR [1.10, 1.05, 1.00]`, `hand 0.86`): long khaki sleeves hang at his sides and swing in the walk.
- **Painted, not modelled:** the `openJacket` branch of the outfit painter (only Hoshino uses it) now draws everything onto the body, so nothing floats:
  - an opening that cuts away below the vest;
  - notch lapels with an inked edge and a front-edge line;
  - the white shirt V and collar points (`acc2`);
  - a dark green vest (`#3d4630`) with five gold buttons and soft points;
  - two brown jacket buttons on his right panel;
  - flap pockets at the hips;
  - the hem line, a back vent, a curved back waist seam and the back collar.
  - The arm and leg sections add a white shirt cuff at the wrist (`uO.w` carries the wrist height for this type) and painted trouser turn-ups.
- **Palette:** trousers `#66653f` (warmer than the vest; the cool cel shadow turned a darker olive muddy and camo-like), shoes `#7a4a26`.
- **Rejected:** mesh turn-ups (`outfit.cuffs`) read as fat leg-warmers, so they are painted instead.

### Professor Hoshino (draft): arms and ears pass

Golden sheet, before and after: [`ref/hoshino-arms-compare.jpg`](ref/hoshino-arms-compare.jpg).

- **New optional body knobs** in `GhibliPerson` (both default to the old look, so no other character changes):
  - `shDrop` lowers the shoulder joint, for sloped shoulders.
  - `handL` lengthens the hand ellipsoid and its offset from the wrist.
- **Arms:** they hang more steeply from rounder, sloped shoulders: `shX 1.32`, `armA 0.22`, `shDrop 0.018`. The sleeves are puffier (`armR [1.36, 1.42, 1.34]`), so the white cuff reads as a band. Hands are slightly longer (`handL 1.18`).
- **Sleeve seam:** steeper arms fused into the jacket sides. The `openJacket` painter now inks the sleeve/body seam where the arm weight crosses 0.5.
- **Pockets:** placed by angle round the hip instead of by `|x|`, so they wrap toward the side. They show in 3/4; in the pure side view his hand still covers them.
- **Ears:** they stand a little proud of the head (`EAR.x 0.059`), so the ink hull draws a full rim. The old half-hidden hull read as a closed eyelash on the cheek in side view. An inked C curl on the outer face uses hair-mesh `aSkin 0.47`, which draws as ink.
- **Not yet matched:** no lapel or vest edge in the pure side view.

### Professor Hoshino (draft): jacket skirt, sleeves and trousers pass

Golden sheet, before and after: [`ref/hoshino-jacket-compare.jpg`](ref/hoshino-jacket-compare.jpg).

- **Jacket bottom:** new optional body skirt type `skirt: 'jacket'` with `jacket: [drop, flare]`. It is a short skirt cone from the belly to a flat hem `drop` below mid-thigh. Hoshino uses `[0.013, 0.98]`: a straight jacket body with the hem below his hands. The outfit's `hemY: 'skirt'` paints the hem line on it. The front cutaway below the vest is narrower (`0.85` → `0.40`), so the fronts hang straight.
- **Skinning fix (jacket only):** the skirt rule hands every vertex above the hem to the hips bone. For `'jacket'` it now skips vertices near the arms. Otherwise the arms lose their region (no cuffs or seams) and stop swinging. Other skirted villagers are unchanged.
- **Shoulders and sleeves:** much steeper shoulders (`shoulder 1.00`, `shDrop 0.034`, `shX 1.38`, `armA 0.28`). The sleeves flare to their widest at the hand (`armR [1.05, 1.45, 1.85]`).
- **Cuffs and hands:** the white cuff sits at the sleeve's open end (`wrist − 0.0135`). The hand's skin is clipped below it, because the bake's hand zone reaches up into a flared sleeve.
- **Trousers:** they reach lower over the shoes (`shoeY 0.028`), and the turn-ups follow.
- **Pitfall (twice this session):** a `//` comment added mid-line in `GhibliPerson.jsx` silently comments out the rest of that line. Use `/* */` inside a line.

### Professor Hoshino (draft): proportion and sleeve-line pass

Before and after, plus a check at equal head height: [`ref/hoshino-proportion-compare.jpg`](ref/hoshino-proportion-compare.jpg).

- **Proportions:** the long jacket made the torso read too long (KT). At equal head height, the sheet has collar-to-hem ≈ hem-to-floor and the hands ending just above the hem. Changes: `torso 1.14 → 1.00`, `leg 0.92 → 1.10`, `arm 1.12 → 1.00`, with the jacket hem still below the hands. Measured on the normalised sheet:

  | | Sheet | Before | After |
  |---|---|---|---|
  | Hands end | ~445 | ~470 | ~450 |
  | Jacket hem | ~465 | ~490 | ~470 |
  | Visible legs | ~115 | ~95 | ~115 |

- **Sleeve lines:** the ink hull only draws against the background, so where a sleeve hangs in front of the jacket its inner edge had no line from about halfway down. For `openJacket` only, the final body shading now inks the sleeve's own contour (arm region, `dot(N, V) < ~0.2`).

### Professor Hoshino (draft): trousers and shoulder-seam pass

Before and after, plus a check at equal head height: [`ref/hoshino-trousers-compare.jpg`](ref/hoshino-trousers-compare.jpg).

- **Trousers:** new optional body knob `legRs [thigh, knee, ankle]`, per-joint leg radius scales that default to 1. Hoshino uses `[1, 1, 1.30]`, so the trouser legs drop straight instead of tapering. The hem is lower (`shoeY 0.027`).
- **Shoes:** wider and longer (`bootW 1.55`, `bootH 1.30`, `bootL 1.30`), so the trousers cover part of the shoe and the toes show, as on the sheet.
- **Torso:** a little shorter again (`torso 0.95`), with longer legs (`leg 1.14`).
- **Shoulder seams:** the weight-based sleeve seam followed the mesh and came out patchy and jagged on the shoulders. It is replaced by an analytic armhole: a line at `|x| ≈ shoulder.x − 0.012`, leaning out toward the armpit, running up the front, over the top and down the back. It is capped at the neck, because an uncapped first try drew across the face. A new uniform `uArm` (shoulder position, `armA`) feeds it. A first try as a ring perpendicular to the arm read as a short horizontal dash, the wrong direction.

### Professor Hoshino (draft): shoulder pass (no pads, unbroken outline)

Before and after, with shoulder close-ups: [`ref/hoshino-shoulder-compare.jpg`](ref/hoshino-shoulder-compare.jpg).

- **Pads and broken outline:** the upper-arm cap sat at the dropped, pushed-out shoulder joint (`shX 1.38`, `armR[0] 1.05`). It bulged past the body as a shoulder pad. The sharp inward crease where it met the body hid part of the ink hull, so the outline broke there (KT circled both).
- **Fix:** tuck the arm root inside the shoulder (`shX 1.22`) with a slimmer upper sleeve (`armR [0.80, 1.40, 1.85]`). Hang a little wider (`armA 0.34`) so the hands clear the jacket. The shoulder now flows straight into the sleeve and the outline is continuous. The sleeve still flares to the hand.
- **Armhole seam:** it sits where the sleeve shows past the body (`|x| ≈ shoulder.x + 0.007`), not at the joint. The joint now sits inside the wider jacket body, so a seam placed at the joint ran down the chest like braces. Below the armpit, a soft line follows the sleeve/body weight boundary along the inner sleeve. It is wide and soft, so it does not break into steps like the old thin one.

### Professor Hoshino (draft): jacket laid out from the sheet

Golden sheet, before and after (front, 3/4, side, back): [`ref/hoshino-jacket-shape-compare.jpg`](ref/hoshino-jacket-shape-compare.jpg).

- **Painter layout:** the `openJacket` painter now places everything in `t = (neckY − y) / (neckY − hem)`, so the layout keeps its proportions whatever the torso length. It uses a small segment-distance helper (`sgd`) for crisp ink lines.
  - **Opening:** near-straight, half-width `0.0215 + 0.003·t`. The sheet's vest shows about 36% of the jacket front.
  - **Shirt and vest:** white shirt down to the vest V at `t 0.20`, with spread collar points and two small shirt buttons. The vest has four big gold buttons (`t 0.31 + 0.135·i`) and points at `t 0.84`, with trousers below.
  - **Lapels:** a standing collar edge, a notch at `t 0.14`, the lapel peak about 0.0245 out, and a break into the front edge at `t 0.58`.
  - **Buttons:** two large brown buttons on his right front (`t 0.66`, `0.90`), between the vest and the pocket.
  - **Pockets:** rounded flap pockets centred about 0.98 rad round the hip, `t 0.65–0.90`, flap line at `t 0.70`.
  - **Back:** collar band at `t 0.07`, centre seam to the hem, and a curved waist fold at `t 0.66`.
- **Sleeves as tubes:** new optional body knob `armK` (arm-to-body blend, default 0.014). Hoshino uses `0.006`, so each sleeve keeps its own surface, and a crisp ink line runs on the sharp sleeve/body crease below the armpit.
- **Body and arms:** body slimmer (`girth 1.20 → 1.05`), sleeves fuller and more even (`armR [1.02, 1.45, 1.70]`). `shX 1.30`, `armA 0.30`, `shDrop 0.044`: the lower shoulder joint keeps the fuller sleeve top under the shoulder slope. Rejected: `armR[0] 1.20` at `shDrop 0.030` brought the shoulder-pad bumps back.
- **Not yet matched:** the cel shading still lays brown-purple shadow bands across the chest and shoulders; the sheet is nearly flat. The side view has no lapel or vest edge.

### Professor Hoshino (draft): upper body rebuilt (KT: "weird, contorted")

Before and after, with upper-body close-ups: [`ref/hoshino-upperbody-compare.jpg`](ref/hoshino-upperbody-compare.jpg).

- **What was wrong:**
  - The chest ellipsoid rose almost to the neck, so the torso top was a flat box with square corners.
  - The arms hung from below those corners (`shDrop 0.044`), leaving a step at each shoulder.
  - The sleeves swelled to a club at the wrist (`armR[2] 1.70`).
  - The shared rest pose bends every forearm forward by about 0.3–0.4 rad, so in side view the arm curled forward like a banana.
- **New shape:** a rounded trapezoid like the sheet.
  - Narrower chest top (`chestW 0.85`).
  - Sleeves start at the collar slope (`shX 0.90`, `shDrop 0.012`, `armK 0.010`) and angle out (`armA 0.34`) toward the hem.
  - Sleeves are an even tube, only slightly wider at the cuff (`armR [1.25, 1.30, 1.40]`), with `arm 1.08` so the hands still end above the hem.
- **Forearm bend:** new optional walk knob `walk.fore`, the resting forearm bend (default `-0.28` keeps every other character). Hoshino uses `-0.06`, so his arms hang straight in side view.
- **Tried on the way:** a narrow chest with low arms (`chestW 0.80`, `shX 1.15`) brought back the shoulder bumps. Arms rooted at `shX 1.00` with no drop still left rounded square corners.

### Professor Hoshino (draft): temples, wire arms, neck and mouth

Before (top) and after (bottom): [`ref/hoshino-pass-face-fixes-compare.jpg`](ref/hoshino-pass-face-fixes-compare.jpg). KT's notes against the golden sheet:

- **Grey temples:** the grey was a flat band climbing from the temple toward the crown. Now there are four staggered strands per side, at the temple and over the ear only, tucked under the dark side waves (`hoshinoGrey`). They are rounder (depth 0.0062) and lighter silver (`#978E84`), with a dark band colour `#6f675e` that picks out the grooves.
- **Glasses:** with `wireGlassesGeo({ sdf })`, each arm is a 10-segment path pushed out sideways until it clears the head SDF by 0.0016, so it runs along the cheek to the ear instead of dipping in and out of the face. `makeFace` passes the character's own head SDF. The new `rim: [ink, wire]` option sets the tube radii. Hoshino uses `[0.00095, 0.0006]`, which is thinner, so the far half-rim no longer reads as a heavy D at 3/4.
- **Neck:** `headUp -0.011` sets the head down onto the collar. Less of the blurred, smooth-blended neck shows.
- **Mouth:** KT picked step 4 of a five-step ladder: `featOff.mouth 0.0065` (lower, away from the nose) and the new `featOff.mouthW 1.45` (wider). The cheek lines start 0.0020 outside each mouth corner (0.0021 on the open mouth) and follow its width. The gentle cheek lines beside the mouth corners (first tried in f0c10f2) are back. They are drawn on the happy, focus and excited faces, but not sleepy.

### Professor Hoshino (draft): shoulder colour, dent and continuous sleeve lines

Before and after: [`ref/hoshino-sleeve-lines-compare.jpg`](ref/hoshino-sleeve-lines-compare.jpg).

- **Different colour and pushed-in look:**
  - The AO pass adds a hidden occluder blob round each upper arm (`sdfOcc`). With arms this close it shaded the chest and shoulder beside them darker, which read as a dent. New optional knob `armOcc: false` drops that blob.
  - The sharp `armK 0.006` join also left a notch at the armpit.
- **Arm blend per height:** `armK` can now be `[shoulder, below]`, blending from soft to crisp over the 0.03 below the shoulder joint. Hoshino uses `[0.016, 0.003]`, `armA 0.38`: a smooth, even-coloured shoulder, then a crisp sleeve/body crease.
- **Sleeve lines, unbroken shoulder to cuff:**
  - Round the shoulder: a line where the surface sits at `1.16×` the sleeve radius from the arm axis (uniform `uArm2` = arm length, shoulder and wrist radius). That traces the soft join over the shoulder. Its width comes from `fwidth(rr)`, so gentle slopes stay a thin stroke instead of smearing into blobs.
  - Below the shoulder: a screen-width line on the crisp crease where the arm weight crosses 0.5.
  - The two meet near the armpit and run on to the cuff.
- **Removed:**
  - The view-dependent sleeve contour and the soft weight-band line (patchy).
  - The fixed-`x` armhole line (it drew down the chest).
  - Tried on the way: a seam at a fixed angle round the sleeve. The sleeve's inner side is buried in the body, so that line was invisible.

## 5. Pitfalls

- **Camera angle.** The follow camera looks down. Features behind the head centre (side buns especially) read higher in game than in an ortho front shot. Judge bun height in-game, at the blush-to-mouth line.
- **Shoulder clipping.** Side-bun drop and height are capped by the sleeve. Check idle and several walk phases, side and three-quarter. Pass 9 rests on the shoulder line; the 1.5× variant crossed it.
- **Ears** poke through side locks; they were removed for that reason.
- **Mipmapping** turns a small second highlight into noise and can swallow a weak crescent. Keep one large highlight (~34% of eye width), anisotropy 8, and proof it on the 640 px atlas and at game distance.
- **Closed eye rings** look wrong; end the lid partway down the outer side.
- **Two cheek blobs** make a double chin; use one jaw ellipsoid and a soft smin (`k = 0.016`).
- **Draw-call creep.** Merge hair clumps; do not add clasp buttons, extra ear meshes or unmerged hats if they blow the ~22-call budget. The old traveller was 33 calls; do not regress toward that.
- **Startup.** Chibi code stays lazy. Measure gzip level 9, not a looser setting (that is how a 72.55 KB entry was once reported as 74.39).
- **Tests.** Use `node --test tests/unit/*.test.mjs`, not `npm run test:unit`.
- **Studio gaps.** `?act=` has not been reliably switching `photo_*` poses; do not claim those were verified unless you have frames. Bike checks were on the branch's then-current `bicycle.glb`.
- **Side locks** can still read as flat dark panels in close-up; the concept wraps more softly. Fix later if KT asks, not as a drive-by.
- Worktrees only; commit and stop; KT's yes, then Codor pushes.

## 6. Pets (Cozy Chibi pets: Pip and Mochi)

Concept: [`ref/pets-chibi-concept.jpg`](ref/pets-chibi-concept.jpg) (top row Pip the Shiba, bottom row Mochi the Siamese). Approved state: [`ref/pets-final.jpg`](ref/pets-final.jpg); KT's passes are recorded in the `ref/pip-*` and `ref/mochi-*` sheets.

![Pets concept](ref/pets-chibi-concept.jpg)

**Construction.** The pets keep the procedural `Quadruped` rig (`src/pets/Quadruped.jsx`) for motion only; the look lives in per-species modules built on `src/pets/sdfKit.js`:

- One smooth mesh per head and per torso, meshed from a soft-blended SDF (`starMesh`: rays from an inside point, welded and relaxed). Ears are part of the head shape (round cones, smooth-unioned), and the torso grows four short leg roots, so ears and legs grow out of the body with no seams. Legs are a shared smooth column whose ink outline stops inside the root.
- Coat patterns live in the fur shader (`patchFur`), so their edges stay crisp at any distance: Pip's cream urajiro, bib, belly and thighs; Mochi's mask, ear insides, whisker stripes, back stripes, chest ruff and socks.
- Faces are a painted canvas decal projected from the front (`faceDecal`, same idea as her face), a 2x2 atlas of eyes open/shut x mouth open/shut chosen from the pose. Shared eye (`paintEye`): cream-white eye, brown iris pushed toward the nose (white on the outer side only), ink rim and upper lid, one highlight.
- Small 3D noses keep the profile. Mochi's tail is a smooth tube rebuilt each frame along the springy tail chain; Pip's is a fat spiral with the swirl painted on.

**Pip (`shibaHead.jsx`, `shibaBody.jsx`).** Orange `#e07f30` / cream `#f6d6a8`. Wide skull, higher soft cheek bumps, fuller lower cheeks and chin; in profile the black nose is the most forward point and the face drops straight down from it to the chin. Shorter, wide-based ears with pink insides. Orange back, flanks and hind thighs; slim cream bib and belly; cream front legs.

**Mochi (`catHead.jsx`, `catBody.jsx`).** Cream `#f0cc98`, points `#6e4733`, socks `#7a4e36`. Mask: a point high on the forehead, a ring round each eye flowing smoothly into short wing tips, one smooth curve down to below the mouth. Bold whisker stripes under the wings; big ears turned slightly out; small white tufted chest ruff on the front of the chest; brown back stripes; thin ringed tail with a dark tip. The nose is small and dark on the mask (KT: leave as is for now).

**Pitfalls.** Never let a pattern edge reach zero width (it leaves a hairline; guard with a minimum width). Never write `smoothstep` with reversed edges (undefined in GLSL). When splicing GLSL into the shared shader, end the splice on a fresh line. Ear-aimed rays must blend their start points continuously, or the head cracks or folds between the ears.

**Perf.** Fewer draw calls than the old sphere-built pets (dog sitting 379 -> 290, cat petting 258 -> 172); startup entry unchanged. Dev studio: `/petstudio.html?pet=pip|mochi` with `&head`, `&prof`, `&one&yaw=`, `&pose=sit|lie`.

**Grandma Fuku in the game (pass 41).** The game's grandma walker now renders `ChibiFuku` (App.jsx, its own lazy chunk) whenever the chibi look is on (`CHIBI`; `?chibi=0` / `?oldchar` keep the old villager). She renders at scale 1, as Her does (villagers use 0.8): in the studio cast view at scale 1 they measure 243 px (Her) vs 241 px (Fuku), so they stand the same height. Her walker's phase rate is 6.0 (`villagers.js`, the shuffle), and her NPC height for look-at / bubbles is scaled 1.2x. Professor Hoshino is still a dev-only draft (`?dev=chibi-drafts`).

## 7. Grandpa Ishi (draft, pass 1)

Concept: [`ref/ishi-character-sheet.png`](ref/ishi-character-sheet.png). Pass 1 vs the sheet: [`ref/ishi-pass1-compare.jpg`](ref/ishi-pass1-compare.jpg).
Dev only, like Fuku and Hoshino: `?view=charstudio&dev=chibi-drafts&char=ishi&still` (`&cast` shows all four). The game still renders the old grandpa.

- Code: `src/art/chibi/ChibiIshi.jsx`, on the shared pipeline (`castFace.jsx` kind `ishi`, `castHair.js`). Motion profile `ISHI_MOTION` in `motion.js` is a placeholder; no animation pass yet (still pose only, like the other drafts).
- Head: bald (the body bake's skin), white top knot with a wrap ring. Brows (4 puffs each), round nose and broad mustache (4 lobes each side) are 3D lumps placed on the face surface (`surfZ` marches `headSDF`), merged with the knot and big forward-turned ears into one hair mesh + one ink hull. A per-vertex `aInk` thins the hull on the face pieces (0.38) so the mustache does not grow a heavy black underside.
- Face atlas (`kind: 'ishi'`): no painted brows, nose or mouth; three soft forehead lines and eye-corner crinkles; the excited cell paints a small open mouth under the mustache.
- Outfit: `openJacket` painter (navy haori `#2d3548` to the thigh, cream robe `#efe2c8`, brown trousers `#4a3e34`), `bare` legs below mid-shin, `shoe` = skin. 3D: crossed robe collar, a brown sash across the opening, sandals on the foot bones (soles under the raised `footY`/`soleY`).
- Still pose: chest-parented wide haori sleeves with a dark sleeve mouth; gnarled cane in his right hand standing by the foot; pipe in his left in front of the belly.
- Cost: studio 20 draw calls / ~46k tris.
- Open items for KT: haori is painted on (tight, not the sheet's loose boxy drape); shoulders show small stubs from the hidden skinned arms (same as the other drafts); no animation.

### Ishi pass 2 (KT: face first; scalp vs face contrast; follow the head and face shape)

Before/after: [`ref/ishi-pass2-face-compare.jpg`](ref/ishi-pass2-face-compare.jpg).

- **Scalp colour.** The shading bake's AO adds a hidden hair-helmet ellipsoid over the skull, so a bald scalp was baked as if under hair and came out dark orange. New opt-in body knob `bald: true` leaves it out (default unchanged for everyone else). The scalp now shades like the face.
- **Head shape**, measured off the sheet's front and side views with the eye size as the scale (eyes, brows and mustache as fractions of head height: brows 0.375, eyes 0.615, nose 0.71, mustache 0.75-0.92; height : width ≈ 1.0):
  - New opt-in knobs in `spec()`: `headS` (skull radii scale) and `cranium` (an extra dome ellipsoid blended into the skull, head-frame units). Ishi: `headS [0.965, 0.98, 1.07]`, `cranium [0.014, -0.004, 0.048, 0.038, 0.054, 0.012]` (a broad round crown; stretching the skull instead made the top an egg point), jaw `[0, -0.029, 0.010, 0.046, 0.032, 0.034, 0.022]` (broad, round lower face).
  - `castFace.jsx`: `makeHeadSDF({ headS, cranium, cheek })` and `makeFaceGeo(sdf)`; `makeFace({ shape })` projects the decal onto that head. Defaults are the old constants, so Fuku and Hoshino are unchanged.
- **Face pieces** rebuilt as chains of overlapping lumps along a curve so the outlines are smooth: brows are thick crescents set high and wide (x 0.0175-0.044), the outer end drooping; the mustache is two full lobes (11 lumps each) from under the nose out to small flicked tips; the nose is a wider ball with a fine outline. Ears are bigger, lower (nose height) and further back, with an inner lump whose fine ink reads as the fold. The top knot moved back a little.
- Cost: still 13 calls in the face close-up; tris ~43k -> ~57k (similar to her face close-up).
- Not changed: the body's ink hull is thicker under the jaw than the sheet's thin outline (shared by every character).

### Ishi pass 3 (KT: follow the mustache closely; the ears are wrong)

Before/after: [`ref/ishi-pass3-compare.jpg`](ref/ishi-pass3-compare.jpg).

- **Mustache**: traced off the sheet (`MUS_R` in `ChibiIshi.jsx`, head frame): one bell-shaped piece whose top edge hugs the sides of the nose and slopes down to pointed outer tips, a feathery underside of strand points and a V notch in the middle. Each half is a closed puff of rings shrinking from the outline to a centre, domed up to 0.0088 under the nose (the sheet's side view: it stands out nearly as far as the nose), thinner toward the tips. A flat extrude did not work: its few big cap triangles let the rounded face poke through.
- **White hair shading**: the shared hair shader shaded everything with a warm brown, so the white mustache's underside came out peach and looked like skin showing through. `makeHairMat(..., shade)` takes an optional shadow tint (default unchanged); Ishi uses a light cool grey `[0.80, 0.80, 0.85]`, as on the sheet.
- **Ears**: a flat C lying against the side of the head at nose height, set well back (`EAR` y -0.025, z -0.008), standing 0.0068 off the head and turned forward 0.62 so the bowl shows from the front: a flat disc, a thick rim curling round the back and top (opening toward the face), a small inner curl, and a darker warm bowl. The bowl uses a new hair-shader skin shade: `aSkin` 0.5-0.9 is a darker skin (1 stays plain skin, so Fuku's and Hoshino's ears are unchanged).
- Face pieces are now placed on the real baked surface (`sdf` from `GhibliPerson.jsx` is exported for this); it matches the head SDF on the face, so nothing moved.
- Cost: face close-up 13 calls / ~53k tris.

### Ishi pass 4 (KT: mouth to chin fuller with a curved contour, not slanting in right after the nose; ears point up)

Compare: [`ref/ishi-pass4-compare.jpg`](ref/ishi-pass4-compare.jpg).

- **Chin**: new opt-in body knob `chin` (same form as `cranium`: `[y, z, rx, ry, rz, k]` in the head frame, blended into the skull and shaded with it; `makeHeadSDF` takes it too). Ishi: `CHIN [-0.049, 0.030, 0.027, 0.015, 0.021, 0.012]`, and the jaw moved forward (`JAW` z 0.010 -> 0.019, rz 0.034 -> 0.040). In profile the face now drops nearly straight from the nose base to a full round chin, then curves back under to the neck, as in the sheet's side view (before, the line ran diagonally from the nose to the throat). The jaw ellipsoid alone cannot do this: its front-bottom is always a rounded slope.
- **Ears**: egg-shaped with the broad end up (wider at the top, narrowing to the lobe), the top flaring out from the head and the lobe tucked in (`rotateZ -0.27` in the ear frame), standing nearly upright (`rotateX -0.10`). Before, they stood out most at the bottom and read as drooping.

### Ishi pass 5 (KT: fuller cheeks, slightly round at the sides; forehead lines higher, curving upward, fainter)

Compare: [`ref/ishi-pass5-compare.jpg`](ref/ishi-pass5-compare.jpg).

- **Cheeks**: jaw wider and rounder (`JAW [0, -0.030, 0.017, 0.053, 0.033, 0.041, 0.026]`, was rx 0.046, k 0.022), so the lower sides of the face bulge gently (about 0.9 W across at the mustache, as on the sheet).
- **Forehead lines**: the face decal can now reach higher per character (`makeFace({ fy1 })`, default 0.019 unchanged; Ishi 0.034, the grid rows scale with it). Two lines at y 0.029 / 0.025 (sheet: ~0.2 H below the top), arched upward with a soft wave in the middle, `rgba(184,124,98,0.30)` at width 0.0009 (was 0.55 alpha, 0.0011, just above the brows).

### Ishi pass 6 (KT: bigger eyes; forehead lines bend gently upward; clothes detail; colour bleeding from chin to clothes)

Compare: [`ref/ishi-pass6-compare.jpg`](ref/ishi-pass6-compare.jpg).

- **Eyes**: `makeFace({ eyeS })` scales the eye (default 1, the template); Ishi 1.12.
- **Forehead lines**: two faint lines (alpha 0.30) at y 0.028 / 0.0244 whose ends lift gently (a shallow U), not an arch.
- **Chin to clothes**: the outfit painter switches to clothing below one fixed neck height, and Ishi's lowered chin dipped below it, so its underside was painted haori navy and robe cream. Two opt-in knobs fix it: `outfit.skinEll [cx, cy, cz, rx, ry, rz]` (always skin inside this ellipsoid; Ishi: his jaw, inflated) and `body.headUp` (lift the head off the shoulders; Ishi 0.012) so the chin sits just above the collar, as on the sheet. Both default to the old look.
- **Collars**: 3D bands laid on the baked body surface (found with the exported `sdf`): the haori's darker collar band (eri) runs up one front edge, stands round the back of the neck (taller at the back) and down the other edge; the cream robe collar crosses left over right into a V under the chin. One mesh + one ink hull.
- **Loose clothes** (one mesh + one ink hull on the hips): the haori's lower body is a thick, flared, open-fronted shell from under the arms to mid-thigh (measured against the body, flare 0.006 -> 0.021, darker lining, the eri running down its edges); a tall sash (0.040) wrapped right round the waist on top of the trousers, two dark stripes, a soft knot with a loop each side and a short end; wide trouser legs to mid-calf with a darker hem and a seat piece joining them; wider, boxier sleeves.
- Cost: turnaround 22 draw calls / ~65k tris.
- Still open: the sheet's haori is boxier at the shoulders, with sleeves hanging straight from wide shoulders; the back collar band reads thin behind the head.

### Ishi pass 7 (KT: face sides at the ears pushed in slightly; fuller, rounder lower back of the head in profile; wider, puffier, oversized jacket)

Compare: [`ref/ishi-pass7-compare.jpg`](ref/ishi-pass7-compare.jpg).

- **Face at the ears**: skull a touch narrower (`headS` x 0.965 -> 0.95) and the jaw's widest point moved down below the ears (`JAW` y -0.030 -> -0.035, rx 0.053 -> 0.052, ry 0.033 -> 0.031), so the sides pull in at ear level and the lower cheeks stay full.
- **Back of the head**: new opt-in `body.lumps` (a list of head lumps, same form as `cranium` / `chin`; `makeHeadSDF` takes `lumps` too). Ishi: `OCCIPUT [-0.018, -0.024, 0.042, 0.030, 0.039, 0.016]`, so the skull rounds right down to the nape in profile.
- **Oversized haori**: the shell now starts at the neck and covers the shoulders in a soft round slope (from a collar 0.013 off the neck out to the shoulder line), stands 0.012 off the body and flares to 0.036 at the hem; its front opening follows the lapel line row by row (`haoriEdge`), and the eri runs along that edge. The standing back collar sits on top of it. Sleeves are bigger (upper arm 0.0215, mouth 0.030) and hang from shoulders moved out 0.010.
- Cost: turnaround 22 calls / ~68k tris.

### Ishi pass 8 (KT: shorter, cuter brows; cuter mustache; darker sandals; less full mouth and chin in profile)

Compare: [`ref/ishi-pass8-compare.jpg`](ref/ishi-pass8-compare.jpg).

- **Brows**: a short plump arch over each eye (6 lumps, x 0.0175 to 0.036, was to 0.044), round at both ends, no long outer droop.
- **Mustache**: smaller and rounder (`MUS_R` half-width 0.026, was 0.031): a soft round tip and two gentle scallops underneath instead of strand points; a little less puff (0.0078 under the nose).
- **Mouth and chin**: pulled back in profile (`CHIN` z 0.030 -> 0.026, rz 0.021 -> 0.019; `JAW` z 0.017 -> 0.014).
- **Sandals**: darker (straps `#563220`, soles `#3c2216`) and chunkier: each strap arches from the sole over the foot's real cross-section at that point (they were buried inside the foot), with a thick band (tube 0.26); the sole is a touch thicker.

### Ishi pass 9 (KT: bigger mustache, wider, covering more of the mouth)

Compare: [`ref/ishi-pass9-compare.jpg`](ref/ishi-pass9-compare.jpg). The pass-8 outline scaled out from under the nose: x 1.22 (half-width 0.032), everything below y -0.0336 stretched down 1.32 (bottom about -0.051); the puff scales with the width (0.0082 under the nose).

### Ishi pass 10 (KT: why are there black lines inside the mustache?)

Before/after: [`ref/ishi-pass10-mustache.jpg`](ref/ishi-pass10-mustache.jpg).

- **Cause**: each half was built as rings shrinking to one centre point, which only works when every point of the outline can see that centre in a straight line. Pass 9 scaled the outline but not the centres, and with the scalloped underside the rings folded over themselves; the folded strips faced the wrong way, so the ink hull and shadow showed through as dark diagonal lines.
- **Fix**: `mustacheGeo` no longer has a centre. The whole outline is triangulated (`ShapeUtils.triangulateShape`), subdivided 4 times, and every point is raised off the face by its distance from the edge (a rounded rim within 0.0045, then a soft dome; thickest under the nose). The back is the same mesh just inside the face, joined by a wall along the outline's boundary edges. Any outline works without folding.
- **Outline**: a soft grey edge painted through the hair shader (`aSkin` 0.36 at the rim fading over 0.0016; values 0.1..0.38 darken hair), as on the sheet, plus a fine hull (ink 0.3) for the silhouette. A heavier hull left jagged black slivers under the scallops.

### Ishi: design locked (KT), pass 10

KT locked Ishi's look at pass 10 for the game. His motion now builds on it (see `chibi-animation-guide.md`, "Grandpa Ishi").
Note for the motion pass: the arms are now the rig's real arms (`body.arm 0.92`, `armR [0.8, 0.75, 0.7]`, `hand 1.15`) so the sleeves, cane and pipe move with every pose; the rest pose was tuned to match the locked still. The clothes are still measured against the body without arms.

## Gonta (fisherman draft)

Open `?view=charstudio&dev=chibi-drafts&char=gonta&still` for the turnaround.
Use `&angle=side` for his profile or `&pose=walk` to check the raincoat in motion.
The draft lineup also recognises his existing villager ID, `fisherman`.

![Gonta draft turnaround](ref/gonta-draft-turnaround.jpg)

![Gonta draft face angles](ref/gonta-draft-face.jpg)

### Gonta head pass 1 (KT: follow the sheet's face shape and contours, stubble and beanie exactly)

Concept: [`ref/gonta-concept.jpg`](ref/gonta-concept.jpg). Sheet (top) vs pass 1 (bottom), front / 3/4 / side / 3/4 back / back: [`ref/gonta-head-pass1-compare.jpg`](ref/gonta-head-pass1-compare.jpg). Turnaround: [`ref/gonta-head-pass1-turnaround.jpg`](ref/gonta-head-pass1-turnaround.jpg).

![Gonta head pass 1 vs sheet](ref/gonta-head-pass1-compare.jpg)

Measured off the sheet with the eye spacing as the ruler (sheet eye centres 95.5 px apart, eye line y 328; 1 head-frame unit ≈ 2015 sheet px), then checked with eye-aligned overlays of the sheet on the render (front and side).

- **Proportions**: his features are bigger for his head than hers. The head frame is scaled up (`body.head 1.45 / 0.9`) and the skull narrowed, `headS [0.84, 0.92, 0.92]` (sheet: face edge 0.0475 beside the eyes; hers 0.058). Her round cheeks stay as a narrowed centred lump `UPPER [-0.026, 0.012, 0.042, 0.0295, 0.035, 0.016]`.
- **Lower face**: a broad jaw that stays wide (~0.045) to below the mouth, then a full flat-bottomed chin that reaches nearly as far forward as the face at the eyes. `JOWL` (the mirrored `cheek` pair) `[0.021, -0.043, 0.018, 0.0245, 0.015, 0.032, 0.012]`, `MUZZLE` (`chin`) `[-0.043, 0.038, 0.026, 0.016, 0.022, 0.012]`; the `MIDFACE` nose step moved down 0.0026 with his nose; `headUp 0.006` so the jaw clears the collar. A narrow nose lump was tried for the sheet's profile button and dropped: it pulled the eye decal into a notch in profile.
- **Features** (`castFace.jsx`, kind `gonta`): nose 0.0026 lower, a soft round peach button (radial gradient, 0.0056 × 0.0044); mouth 0.0065 lower and wider (half-width 0.0124, `#c0663f`); brows dark brown `#3e2617`, thicker (0.0064) and longer (x 0.0148..0.0336), an arch with a blunt inner end; blush 0.72.
- **Stubble**: a new optional face shell, `makeFace({ stubble: { top, color, dark } })`. The front-projected decal cannot reach round the jaw, so the shell is cast out from the head's vertical axis (it wraps from sideburn to sideburn) and painted in the shader: a beard-shadow band `#a37a4f` under a jagged top edge of little upward spikes with darker tips, sparse flecks `#6a4529` thickening down the jaw. Top edge `[-0.044 under the lower lip (a short goatee patch), -0.0495 beside it, -0.032 at the sideburn]`; it fades out just behind the sideburn.
- **Beanie**: a lathe tilted back 0.376 rad on the head (sheet profile: cuff front edge y 0.014, back edge y -0.026), ring centre `[0, -0.0055, 0.005]`, front-to-back 0.92 of its width. A thick rolled cuff (0.026 tall, half-width 0.0648), a groove at the fold, a round dome to 0.0738, knit ribs as fine tubes (24 converging up the dome, 36 on the cuff), and a scalloped pom-pom (a core and a ring of puffs, so the ink outline is bumpy) `#6c4427`. Knit `#c69a66`, ribs `#a77a4b`.
- **Hair and ears**: moved onto the shared hair shader (`makeHairMat`, warm shadows; the cel shader turned the back of his head purple) as one mesh + one ink hull. The back of the head inside the cuff, a rounded nape piece showing under the back of the cuff, a fringe and two short curls under the front, sideburns down to the stubble, temple hair and one pointed lock under the cuff each side. Ears are bigger, lower and set back (centre `[±0.053, -0.0285, -0.012]`), the back edge flaring out, with a darker bowl (`aSkin 0.6`) and an inner curl.
- **Cost**: studio 27 draw calls (was 24: hair and beanie are now separate batches, plus the stubble shell), ~112k tris (beanie ribs and the stubble shell).
- Not changed: eyes (template), skin, body and outfit.

### Gonta head pass 2 (KT: less side hair; flat, thinner stubble; knob nose; less fullness; ears; even skin)

Sheet (top) vs pass 2 (bottom): [`ref/gonta-head-pass2-compare.jpg`](ref/gonta-head-pass2-compare.jpg). Ladders KT picked from: [`ref/gonta-pass2-fullness-ladder.jpg`](ref/gonta-pass2-fullness-ladder.jpg) (A..D leaner) and [`ref/gonta-pass2-raise-ladder.jpg`](ref/gonta-pass2-raise-ladder.jpg) (raise 0..3).

![Gonta head pass 2 vs sheet](ref/gonta-head-pass2-compare.jpg)

- **Side hair** between the cuff and the ears cut right back: the temple piece is a thin strip, the pointed lock is gone, sideburns slimmer, the nape piece narrower.
- **Stubble**: one even colour (`#9c7349` at 0.86, `stubble.flat`; no flecks, no darker spike tips), thinner (top edge `[-0.0475, -0.052, -0.037]`), and the shell now fans out from inside the lower face so it covers the jaw's underside right down to the outline (before, a darker strip of shaded jaw showed below it).
- **Knob nose**: a 3D skin ball standing on the face at the nose (`[0.0062, 0.0048, 0.0040]`, a fine 0.3 ink line, a light flush); the painted dot is off for him.
- **Fullness**: KT picked A (pass 1) lifted three 0.003 steps: `JOWL [0.021, -0.034, 0.018, 0.0245, 0.0186, 0.032, 0.012]`, `MUZZLE [-0.034, 0.038, 0.026, 0.0196, 0.022, 0.012]`, so the fullness sits on the lower cheeks, not down on the jaw line. Rejected: leaner steps B..D on their own (the problem was where the fullness sat, not how much).
- **Ears**: rounder (`[0.0064, 0.0150, 0.0124]`), a rosy bowl opening toward the face (the sheet's C) and a rim round the back, both with a fine ink line. The hair shader gained an opt-in rosy skin range: `aSkin` 0.92..0.97 runs from a light flush (the nose) to the inside of an ear.
- **Even skin**: the lower face rendered redder and darker than the forehead (forehead 254/201/160 against 248/172/144 low on the cheek) from the body shading turning away from the light plus the warm band at the terminator. New opt-in `outfit.faceFlat` (0..1): within the head, skin is lit evenly like the forehead (as the face decal already is) with no AO and no warm band. Now 254/201/160 against 254/203/163. Default 0 leaves everyone else unchanged.

### Gonta body pass 1 (KT: body shape and clothes, follow the concept sheet exactly)

Sheet (top) vs body pass 1 (bottom), each scaled to the same height: [`ref/gonta-body-pass1-compare.jpg`](ref/gonta-body-pass1-compare.jpg).

![Gonta body pass 1 vs sheet](ref/gonta-body-pass1-compare.jpg)

Measured off the sheet's front and side views as fractions of his height (pom top to sole; 1 sheet px ≈ 0.000935 body units): chin 0.548, coat hem 0.221, hands 0.266, boot tops 0.137; coat hem 0.098 to 0.108 out from the centre line *and as deep* (the side view is as wide as the front), trouser legs centred 0.050 out, about 0.04 thick, boots 0.039 across the shaft with a long, round-toed foot.

- **Raincoat**: a bell from a narrow neck and sloping shoulders to a wide hem (lathe in the chest frame, hem at -0.097, radius 0.108, depth 0.97 of the width, so it is round from the side as on the sheet).
- **Hood**: a padded rim standing round the neck (two stacked tubes), high at the sides and back, up beside the jaw, coming down to a V on the chest, plus the hood lying on the upper back (two lobes, rounded to a point, with a centre seam).
- **Front**: the storm flap a little left of centre with three snaps; two big patch pockets low on the front, each a patch lying on the bell under a buttoned flap, with thin drawn seams (`coatPatch` / `coatBorder` follow the coat surface, so the outlines do not break up on the curve); a hem band; the grey striped shirt in the V under the chin.
- **Arms**: longer and hanging lower (`arm 1.40`, `armA 0.40`), fuller sleeves (`armR [1.45, 1.65, 1.8]`) ending in wide turned-back cuffs (lathe, radius 0.034); `outfit.sleeve 'none'` (the shoulder puff's ink was showing through the coat).
- **Legs and boots**: wide trousers (`legR 1.75`, `legX 1.40`), boots scaled up (`[1.42, 1.08, 1.32]` on the boot parts, `bootW 1.9`, `bootL 1.4`), trousers ending at the boot tops (`shoeY 0.079`).
- Studio 23 draw calls, ~123k tris. Walk checked (`?pose=walk&freeze=1.2`): no clipping.
- Still open: the sheet's yoke seam across the chest, the sleeve seams, the boot sole band and toe shape.

### Gonta hood pass 2 (KT: the hood looks weird from front to back)

Sheet (top) vs build (bottom): [`ref/gonta-hood-pass2-compare.jpg`](ref/gonta-hood-pass2-compare.jpg).

The pass 1 hood was two separate pieces, a tube ring round the neck plus a patch stuck on the back, so it did not read as one hood. It is now one continuous padded shell (`hoodSection` swept round the neck): each cross-section rises from inside the collar to a soft rolled top edge, then falls down the outside onto the coat. The fall is short at the front and sides (the padded collar framing the face, coming down to a V on the chest) and long and full at the back, where the hood drapes over the upper back to a rounded point. An ink line runs along its lower edge (the sheet's outline of the hood) and a seam runs down the middle of the back.

### Gonta hood pass 3 (KT: collar too high and close to the face, wrapping the jaw; stands out too far; back hood too big)

Sheet / pass 2 / pass 3: [`ref/gonta-hood-pass3-compare.jpg`](ref/gonta-hood-pass3-compare.jpg).

The collar's top edge is lower (sides 0.106 -> 0.094, front 0.070 -> 0.062 in the chest frame) and slightly closer to the neck (rt 0.089 -> 0.084), so it sits below the jaw. It stands out less (padding bulge roughly halved, the rolled lip thinner), and the back fall is shorter (0.088 -> 0.058), so the hood on the back is smaller.

### Gonta: flatter cuffs; motion pass 1

- Sleeve cuffs: a flat turned-back band (lathe radius 0.0295, was a rounded 0.034 ring), KT: too rounded out.
- Motion pass 1: see `chibi-animation-guide.md`, "Gonta (motion pass 1)".

### Hana — first character-studio draft (awaiting KT review)

Hana is the existing `basket girl` / flower picker. Studio URL:
`?view=charstudio&dev=chibi-drafts&char=hana`. The shipped villager remains
unchanged. Reference: KT's six-angle Hana turnaround (pink pigtails, straw
sunhat with coral band, flower-pattern pinafore, cream blouse/socks, brown Mary
Janes and a rear bow). The draft uses the locked jaw and MIDFACE, shared eye
shader (eyeS 1.07, blush .93), shared bone rig, and a kid-scale motion profile.
Head 1.45, H .79, torso 1.04, leg .91; no held prop in the review model.
Hair, hat and the floral skirt are merged geometry, with printed petals conforming
to the curved skirt. Pinafore painter is opt-in; previous outfit paths remain unchanged.
No aesthetic approval claimed yet: confirm the silhouette and proportions before shipping.

### Hana clothes & hat pass 1 (KT: refine/polish her clothes and hat first, from the six-angle sheet)

Concept: [`ref/hana-concept.png`](ref/hana-concept.png). Sheet / previous draft / pass 1: [`ref/hana-clothes-pass1-compare.jpg`](ref/hana-clothes-pass1-compare.jpg).

![Hana clothes and hat pass 1 vs sheet](ref/hana-clothes-pass1-compare.jpg)

- **Hat**: replaced the flat boater with a sun hat. The crown is a round dome (spline lathe, top 0.086). The brim is thin (about 0.003) and wide (r 0.100), and it curves down toward its edge. The coral band is broader and sits at the base of the crown. Two pressed straw rings follow the brim's slope, with one more ring round the crown top (`#dca85c`, no ink). The hat now tilts back 0.27 rad (was 0.10) and sits 0.007 higher, so her fringe shows under the brim, as on the sheet's front and side views.
- **Pinafore** (`outfit.type 'pinafore'`, shader `ty 9`, used only by Hana): the bib top dropped 0.010 so the cream blouse shows between the collar and the bib. The straps now run straight down the back to a narrow waistband, with the blouse visible between them (the old back bib is gone). The bib top and the waistband edge each get a stitched line. The strap buttons moved down with the bib top.
- **Collar**: a Peter Pan collar, two flat rounded flaps lying on the chest and opening outward, plus a thin band round the back of the neck. Before, it was two thick blobs.
- **Sleeves**: a puff sleeve with a slightly flared, ruffled edge (`ext.sleeveGeo`, four soft lobes).
- **Skirt**: a fuller A-line (hem radius 0.102, was 0.093) with soft gathers (10 folds). It is coral down to the hem. Under it, a separate cream petticoat with 18 round scallops peeks below. The flower print is bigger and sparser (3 rows × 7, petals 0.0105–0.015).
- **Back bow**: two ribbon loops (flattened rings) on a round knot, with two tails that widen and end in a V notch, falling outward. It sits higher, on the waistband, and closer to the cloth, so it no longer sticks out in profile.
- **Mary Janes**: the cream patch on the toe is gone. Each shoe gets a dark strap over the instep with a small gold button on the outer side; the leather is warmer (`#764630`).
- Studio 25 draw calls, ~95k tris. Walk checked (`?pose=walk&freeze=1.2`): no clipping.
- Still open: the sheet's straw-weave texture, its taller cream socks with a turned cuff, and the face/hair (not touched in this pass).

### Hana collar fix; hair & face pass 1 (KT: no ink on the collar; hair and face as close as possible to the sheet)

Sheet / clothes pass 1 / this pass: [`ref/hana-hair-pass1-compare.jpg`](ref/hana-hair-pass1-compare.jpg). Heads close up: [`ref/hana-hair-pass1-heads.jpg`](ref/hana-hair-pass1-heads.jpg).

![Hana hair pass 1 vs sheet](ref/hana-hair-pass1-heads.jpg)

- **Collar**: no ink hull (KT). The flaps are white `#fffaf1`, set against a warmer cream blouse (`outfit.top #fde8c8`), so the colour difference and the cel shading carry the shape. They are flat round-ended flaps with a straight top edge on the neckline, set lower (`neckY - 0.0165`) so the chin no longer hides them.
- **Shared hair builder**: her sculpted helmet (a fringe built from locks, side locks, the bob's curl, tips tucked onto the forehead) moved out of `ChibiHer.jsx` into `castHair.helmetGeo(opts)`. She calls it with her locked values (`LOCKS`, `baseY`, `RH`, `HC`, `TUCK`, `FL`, `FL_BACK`). Checked: her front / 3/4 / side / back renders differ from before only by the run-to-run noise (same mean difference, same handful of pixels as two runs of the same build).
- **Hana's hair** on that builder, with her own values:
  - Locks: eight in all. Six fringe locks (pointed, rise 0.013–0.016) come down to just above the eyes (tips y 0.004–0.0085), with the part just left of centre; the brows mostly sit under them, as on the sheet. A slim side lock each side frames the face down to the cheek (tip -0.034).
  - The back is smooth down to the nape (-0.050), with only a slight curl (`fl 0.10`, `flBack 0.07`; hers are 0.34 / 0.25).
  - Shell `RH [0.0685, 0.0705, 0.0665]`. Hair a touch lighter (`#ec8290`).
- **Pigtails**: low, behind and just below the ears, sticking out sideways so they read from the front. Each is a fluffy core puff (0.0215 × 0.020 × 0.019, swung out 0.45 rad), a small neck at the tie, and three soft pointed tips fanning down and out (an egg pinched to a point). The coral tie ring sits at the root. They ride the side springs (`aW` 0/1, weight growing from the root).
- **Ears**: small and flat, shown between the side lock and the pigtail.
- **Face**: eyes a little bigger (`eyeS 1.12`, was 1.07); everything else as before (rosy-brown brows, open smile when happy, blush 0.93).
- **Hat** raised another 0.006 so more hair shows under the brim, as on the sheet.
- `&nohat` (studio only) hides the hat for hair review: `?view=charstudio&dev=chibi-drafts&char=hana&nohat`.
- Studio 24 draw calls, ~101k tris. Walk checked: no clipping.
- Still open: the sheet's strand lines on the back of the head; the sheet's open smile is wider; the socks' turned cuff.

### Hana pass 2 (KT: bangs have too many layers; eyes slightly bigger and further apart; smile wider; hands too short)

Sheet / pass 1 / pass 2: [`ref/hana-pass2-compare.jpg`](ref/hana-pass2-compare.jpg), heads: [`ref/hana-pass2-heads.jpg`](ref/hana-pass2-heads.jpg).

- **Bangs**: the layered look came from deep V-notches between six narrow locks (rise 0.013–0.016). Each notch carried its own ink and folded lip, so they stacked into a second row above the tips. Now there are five broad locks with shallow notches: centre rise 0.005, then 0.0065, temples 0.008, all at the same bulge 0.024. Neighbouring locks overlap by 0.06–0.12 rad so the shell stays full across each join; this removed the crease and the crossed ink at the temples. Tips: centre 0.0075, next 0.0085, temples 0.006.
- **Eyes**: `eyeS 1.18` (was 1.12) and `featOff.eyeDx 0.0020` (eyes and brows further apart).
- **Smile**: `featOff.mouthW 1.32`.
- **Arms**: `body.arm 1.08` (was 0.86), so the hands reach the top of the skirt as on the sheet.

### Hana pass 3 (KT: bangs flat and following the sheet's fringe line, thinner outline; hands longer, covering more of the skirt; smile deeper)

Sheet / pass 2 / pass 3: [`ref/hana-pass3-compare.jpg`](ref/hana-pass3-compare.jpg); face: [`ref/hana-pass3-face.jpg`](ref/hana-pass3-face.jpg).

- **Shared helmet builder, new options** (her defaults unchanged; her renders re-checked against the pre-refactor shots, still only run-to-run noise):
  - `front` (extra thickness over the forehead, default 0.026)
  - `lip` (radius of the rolled tip edge, which also sets the width of its ink line, default 0.0033)
  - `tipPow` (null = round scallop tips; a number gives pointed tips, the edge rising as |u|^tipPow across a lock)
- **Hana's bangs**: flat on the forehead (`front 0.010`, lock bulge 0.006, `tuck 0.95`) with pointed tips (`tipPow 1.35`) and a thin edge line (`lip 0.0015`). The six fringe locks follow the sheet's line:
  - a small part just left of centre (the tip there sits highest, 0.0105)
  - the edge stepping down toward the temples (0.008, then the outer locks longest at 0.003)
  - the outer locks sweep into the side locks.
- **Arms**: `body.arm 1.26` (was 1.08): the hands hang about a third of the way down the skirt. Walk checked, no clipping.
- **Smile**: new `featOff.mouthH` (depth scale of the open mouth, default 1); Hana 1.45, tongue scaled with it.

### Hana pass 4: bangs (KT: still bulging out and reading as two layers)

Close-ups, pass 3 vs pass 4: [`ref/hana-pass4-bangs.jpg`](ref/hana-pass4-bangs.jpg).

![Hana bangs pass 3 vs pass 4](ref/hana-pass4-bangs.jpg)

Why it read as two layers (seen in a big no-hat close-up):
1. The shell stood off the forehead at full hair thickness, and only the last 0.2 rad tucked in onto the skin. That made a ledge: a bulge above and a folded strip below, with the ink hull showing through the fold.
2. The tips and the long side locks were cut into the shell, and each column spread its rows over its own length. So neighbouring columns' rows sat at different heights, all the way up to the crown. That sheared the mesh into diagonal shading creases about a third of the way up the fringe, and into a line from the crown down to each side lock.
3. Painted grooves ran up from every notch.

Fixes, as new opt-in options on the shared `castHair.helmetGeo` (defaults keep her exactly as before; her renders re-checked, still only run-to-run noise):
- `hug [th0, th1, gap, az0, az1]`: the fringe lies on the forehead. From polar angle `th0` down to `th1` the shell eases onto the head surface plus `gap`. These angles are the same for every column, so neighbouring locks never fold into flaps. It covers azimuths inside `az0` (fully inside `az1`). Below that, the tips come onto the skin with no ledge. Hana: `[0.55, 1.0, 0.003, 1.55, 1.15]`. A wider azimuth range (1.9) also flattened the sides and gave a step down the side of the head, so it was dropped.
- `tipBand n, level y`: across the front and sides the rows stay level down to height `level`, and only the last `n` rows reach on down to each column's own edge (tips, side locks). This blends back to the old spacing behind the ears, between |a| 1.42 and 1.65. Hana: `tipBand 8`, `level 0.018`.
- `grooves: false` for Hana.
- Kept from pass 3: pointed tips (`tipPow 1.35`), the thin edge (`lip 0.0015`), and her lock line.
- Checked and ruled out: the thin line under the jaw in front views is the shoulder outline behind the chin (present before this pass, not the hair).

### Hana pass 5: head shape (KT: the front bangs area looks distorted; the back hair hangs like a curtain, wrap it to the head)

Pass 4 / pass 5 / pass 5 with the hat: [`ref/hana-pass5-head.jpg`](ref/hana-pass5-head.jpg).

![Hana head pass 4 vs pass 5](ref/hana-pass5-head.jpg)

- **Front**: pass 4's hug started high (polar angle 0.55) and pulled the fringe almost onto the skin (gap 0.003). That flattened the front of the head, so in profile its outline dented in at the forehead. It now eases in later and keeps some thickness: `hug [0.75, 1.2, 0.006, 1.55, 1.15]`. The gap thins from 0.006 down to 0.0016 at the tips, so the hair keeps the head's roundness.
- **Crown**: the shell's top vertex stood 5% proud, making a small point (hidden by her bun, and here by the hat). New option `pole` (default 1.05 = hers); Hana 1.0.
- **Back**: below the equator the shell hung straight down (her bob, 0.42), with the bob's curl at the hem. New option `hang` (default 0.42 = hers; 1 = follow the shell round under the skull). Hana `hang 0.92`, curl nearly off (`fl 0.03`, `flBack 0.02`). The back now curves in to the nape and reads round from behind and in profile.
- Her renders re-checked: still only run-to-run noise.
- Still small: a soft shading crease where the fringe meets the side lock (a real step in the hair line).

### Hana pass 6 (KT: side bangs longer, down her face; skin slightly lighter)

Before / after: [`ref/hana-pass6-sidelocks.jpg`](ref/hana-pass6-sidelocks.jpg).

- **Side locks**: down to the jaw (tip -0.052, was -0.034; rise 0.020) and moved forward to azimuth 0.86–1.30 (was 1.04–1.40). Lengthening them where they were did nothing visible from the front, because they sat round the side of the head behind the cheeks. Now they frame the face from the front, as on the sheet. The outer fringe locks were narrowed to 0.60–0.92 to make room.
- **Skin**: `#f8cdaa` (was `#f3bf98`), on the body, face and ears.

### Hana hat fit (KT: from 3/4 the hat doesn't fit her head nicely)

[`ref/hana-hat-mouth-pass.jpg`](ref/hana-hat-mouth-pass.jpg) (top two rows).

The hat was tipped back 0.27 rad about the middle of her head. That slid the whole crown toward the back of the head, by about 0.023 at the top. A 0.025 sideways tilt made it look crooked from 3/4.

Now: `HAT_ROT [-0.20, 0, 0]`, `HAT_POS [0, 0.012, 0.006]`. That is less tilt, no sideways tilt, and the crown moved forward so it stays centred over her head from every angle. The fringe still shows under the brim. The hat flower uses the same constants, so it stays in the band.

### Hana hat: back to the previous tilt, lower (KT: prefer the previous position, just closer to her head)

Ladder: [`ref/hana-hat-height-ladder.png`](ref/hana-hat-height-ladder.png) (height 0.013 = previous, 0.008, 0.004, 0.000).

The centred placement from the pass above is reverted to the previous tilt, `HAT_ROT [-0.27, 0, -0.025]`, and the hat is lowered to `HAT_POS [0, 0.004, -0.008]` (was 0.013). It now sits close on her hair and the fringe still shows; at 0.000 the brim starts to cover the fringe. Any other step is a one-line change (`HAT_POS[1]`).

### Daikichi — character studio draft

Open `?view=charstudio&dev=chibi-drafts&char=daikichi` for the noodle cook.
The two stars follow the slope of the headband around the forehead. The knot
and cloth tails are on the back. The chef's coat has six buttons, an offset
placket and a red sash tied in front. His open sandals move with the foot bones.
The shared face atlas animates his eyes and smile beneath a sculpted moustache.

[Reference and six studio views](ref/daikichi-turnaround.jpg) ·
[Face angles, expressions and walk poses](ref/daikichi-face-and-motion.jpg)

### Daikichi — polish pass against the golden turnaround

Golden reference: [`ref/daikichi-golden-turnaround.png`](ref/daikichi-golden-turnaround.png). Review sheet (reference / previous draft / this pass): [`ref/daikichi-polish-pass.jpg`](ref/daikichi-polish-pass.jpg).

- **Hair:** the crown cap now bulges above the band (`puff` up to +8.5%, height .059 → .064). The six small spikes are replaced by eleven chunky tufts. Four in front show over the band, and seven make a tousled mop on the crown and back.
- **Sideburns:** the floating dark ball read as a big black eye in profile. It is now a flat patch on the head surface (new `surface(angle, y)` helper) that hangs from the band to the ear.
- **Back knot:** now a full bow, with two puffy loops angled back so they show from the side and 3/4, a centre knot, and longer, thicker tails. The thin tails drew a scratchy white outline streak.
- **Nose:** a round bulb nose with a fine line that sticks out in profile (was a flat oval).
- **Moustache:** fatter lobes with a curled-down end on each side.
- **Coat:** a rolled cuff with a crease above it on each short sleeve. The sash knot is bigger and its tails reach nearer the hem.
- Draw calls unchanged (20).

### Daikichi — KT notes on the polish pass

Sheet: [`ref/daikichi-polish-pass-2.jpg`](ref/daikichi-polish-pass-2.jpg) (golden reference / last pass / this pass). Liner ladder: [`ref/daikichi-liner-ladder.png`](ref/daikichi-liner-ladder.png).

1. **Hair less spiky:** the tuft tips are blunter (tip taper `1.28 - .66t` across, `1 - .36t` deep; was `.83` / `.5`, and the tip bend `1.05t²`, was `1.22t²`), and every tuft is 10% shorter.
2. **Nose and moustache:** back to the previous draft (flat nose oval, one lobe per side). KT rejected the bigger bulb nose and fatter curled lobes as too big.
3. **Fuller cheeks, jaw and chin:** the jaw shape changes to `cheek [0, -.028, .012, .060, .037, .041, .018]` (was y -.026, radii .055/.033/.038, blend .015). The ears move out to x .0615 so they stay clear of the fuller cheeks. The sideburns move back to angle 1.38, y -.009, so they sit beside the ear and not on the cheek.
4. **Eye liner further down the outside:** new optional `featOff.linerDown` in `castFace.jsx` (shader arg `LD`, default 0, so other characters are unchanged) extends the outer liner stroke and its taper. Daikichi uses .2; the ladder shows 0, .1, .2 and .35.

### Daikichi — face shape back, jowls below the ears, smaller eye highlight

Sheet: [`ref/daikichi-polish-pass-3.jpg`](ref/daikichi-polish-pass-3.jpg).

- **Face shape:** KT wanted the previous face shape back, with the extra rounded meat only from below the ears down. The cheek returns to `[...CHEEK.slice(0, 3), .055, .033, .038, .015]` and the ears to x .058. One wide, low jowl ellipsoid is added through `makeHeadSDF` lumps: `[-.036, .004, .053, .020, .044, .012]` (centre y, z; radii x, y, z; blend). The upper face and cheeks are unchanged. The lower face widens under the ears and rounds into the chin. KT rejected the fuller-cheek version from the pass before.
- **Eye highlight:** new optional `featOff.glint` in `castFace.jsx` (shader arg `GL`, default 1, so other characters are unchanged) scales the white highlight dot. Daikichi uses .7.

### Daikichi — fullness downwards (jaw to chin), smaller highlight again

Ladder: [`ref/daikichi-chin-ladder.png`](ref/daikichi-chin-ladder.png) (previous face, A, B, C; front, 3/4, side).

- **Face:** KT rejected the jowls from the pass before, because they widened the face sideways. The fullness must go downwards, from the jaw to the chin. Back to the previous face, plus one chin ellipsoid no wider than the jaw at that height (`CHIN`, a `makeHeadSDF` lump): A `[-.050, .008, .042, .012, .036, .012]` drops the chin bottom about .003 and rounds it. Steps B and C (+.007, +.011) sink into the collar and go flat at the bottom. Committed: A.
- **Eye highlight:** `glint` .7 → .45.

### Daikichi — chin step B, resting on the collar

Sheet: [`ref/daikichi-chin-lift.png`](ref/daikichi-chin-lift.png). KT chose B or C over A, but in both the chin sank into the coat collar and was cut flat. The fix lifts the head (body `headUp`) by exactly the chin's extra drop, so the chin bottom stays where the previous face's was and the fuller chin rounds off above the collar. No neck shows. Committed: B, `CHIN [-.052, .008, .044, .014, .038, .012]` with `HEAD_UP .0114` (.007 head frame x 1.17 x head 1.39). C is `[-.054, .008, .046, .016, .040, .012]` with `HEAD_UP .0179`.

### Daikichi — rounded meat on both jaws

Ladder: [`ref/daikichi-jaw-ladder.png`](ref/daikichi-jaw-ladder.png) (chin B without jaw meat, then steps 1-4; front, 3/4, side).

On top of chin B, a mirrored pair of small ellipsoids rounds out each jaw corner below the ear: `JAW [-.042, .000, rx, .016, .028, .012, .030]`. Head lumps take a new optional 7th value `lx` that makes a mirrored pair at ±lx, in both `makeHeadSDF` (`castFace.jsx`) and the body SDF (`GhibliPerson.jsx`). Without it a lump stays centred, so other characters are unchanged. Steps: 1 rx .020, 2 rx .023, 3 rx .026, 4 rx .030 / ry .018 / rz .030. Step 4 starts to look square. Committed for now: step 2, waiting for KT's pick.

Pitfall: do not fake "no lump" with a near-zero radius. It breaks the SDF scale and draws seams on the face; leave the lump out instead.

### Daikichi — jaw step 1, sideburns to the ear, cone coat with a belly

Sheet: [`ref/daikichi-body-pass.jpg`](ref/daikichi-body-pass.jpg).

- **Jaw:** KT picked ladder step 1, `JAW [-.042, .000, .020, .016, .028, .012, .030]`.
- **Sideburns:** taller and moved back so they run from the band down to the top of the ear: `surface(±1.40, -.0145)`, scale `[.012, .0215, .0045]` (was 1.38, -.009, height .0165).
- **Cone torso:** the coat hem widens to r .105 (was .099), with .104 at the hips and .099 at the waist. The chest and shoulders are unchanged.
- **Belly in profile:** `shapeCoat` bakes the coat depth (`DEPTH .81`) into the geometry and pushes the front out by `BELLY [.011, -.052, .038]` (bulge, centre y, spread), strongest on the centre line (`(z/r)^1.5`). The sash, placket, buttons and knot sit on the same surface through `coatPoint`. The sash tails tilt back (rotation x .16) so they lie on the curve; tilted forward they floated with a pale halo.

### Daikichi — wider cone ladder, smoother belly

Ladder: [`ref/daikichi-cone-ladder.png`](ref/daikichi-cone-ladder.png) (front, 3/4, side).

- **Smoother belly:** the profile looked bumpy because the coat lathe had only five rows down the side, so the belly bent at each one. The profile between the hem and the chest is now resampled every 4 mm. The belly is also spread wider: `BELLY [.011, -.054, .048]` (was spread .038), with the front falloff `(z/r)^1.2` (was 1.5).
- **Cone ladder:** `CONE` adds hem width that ramps in from the chest (0 at y .027, full at the hem). Steps: 0, .005, .010, .015, .020. The arms spread with it (`armA .29 + CONE*8`); without that, the hands disappear into the coat from step 2 up. Committed for now: step 2 (.010), waiting for KT's pick.

### Daikichi — jaw and hem width comparison

Sheet: [`ref/daikichi-jaw-width-compare.jpg`](ref/daikichi-jaw-width-compare.jpg): chin B alone and chin B + jaw 1, each with hem width 0 and 1 (turnaround, plus front, 3/4 and deep 3/4 faces). `JAW_ON` turns the jaw meat on or off without touching its values. Committed for now: jaw 1 with hem width 1 (`CONE .005`), waiting for KT's pick.

**Locked (KT):** chin B + jaw step 1 + hem width step 1 (`CHIN` B, `JAW_ON true`, `CONE .005`).

### Daikichi — in the game

He ships for the `cook` walker (App.jsx) at scale 1.095: head top 0.55, taller than her and just under Gonta (KT). Kiko the baker is now drawn so her head top is 0.53. His clay stove stands at his stall in the square all day. The routine, the spots and the measurements are in [`chibi-animation-guide.md`](chibi-animation-guide.md) ("Daikichi in the game").

### Cast heights against hers (KT)

Lineup: [`ref/cast-lineup-heights.jpg`](ref/cast-lineup-heights.jpg) (`?view=charstudio&dev=chibi-drafts&cast=all`: her and the whole cast at their game sizes).

Every chibi villager's game size now lives in one place, `src/art/chibi/castScale.js` (`CAST_SCALE`), except Kiko's: her tables are built for her size, so hers stays `BAKER_SIZE` in `world/bakeryTables.js`. App.jsx, routines.js and the studio lineup read them.

| | head top | scale | |
|---|---|---|---|
| Hana | 0.48 | 1.093 | KT |
| Fuku | 0.50 | 0.99 | KT |
| her | 0.51 | 1 | reference |
| Ishi | 0.51 | 1.014 | KT: her height |
| Kiko | 0.53 | `BAKER_SIZE` 1.46 (×0.8) | KT: her chibi look from main; her size lives in `world/bakeryTables.js` with her tables (was 1.42) |
| Hoshino | 0.545 | 1.1 | unchanged |
| Daikichi | 0.55 | 1.095 | KT |
| Gonta | 0.60 | 1.06 | unchanged |
| Tanabe | 0.60 | 1.122 | KT: Gonta's height (cap top to Gonta's pom-pom top; re-measured after the lower pass-2 cap) |

Heights are head tops (hair, hats and buns included) relative to hers, taking hers as 0.51. They were measured standing side by side in the lineup, by the tallest and lowest ink pixel of each silhouette. The old note that her head top is 0.434 is out of date, and the cast had been sized against it. The game's `__heights()` (any `?at=` spot) reads villagers in whatever pose they are in: Fuku spends the day seated on her bench, which read her far too short and briefly set her to 1.139.

## Kiko (baker) — draft pass 1

Reference: KT's supplied Kiko character turnaround (not published here). Studio: `?view=charstudio&dev=chibi-drafts&char=kiko&still&face=happy`; `char=baker` is an alias. This is a review draft, not a replacement for the shipped baker yet.

- Shared rig and face painter, with a broad rounded jaw (`[0, -0.027, 0.012, 0.053, 0.031, 0.037, 0.020]`), open happy mouth, 1.08 eye scale, peach skin, blush, warm dark swept fringe and low curled hair on both sides.
- Body: `H 0.89, head 1.39, torso 1.12, leg 0.83, girth 1.34`; short thick legs, small dark flat-soled boots, relaxed arms, rounded tan sleeves with lighter folded cuffs. No handheld prop.
- Cream kerchief is a curved shell, not a hat sphere; its gathered back, knot and fabric tails are real geometry. The tan A-line dress, front bib and apron panel, waist sash and rear tied bow are geometry on the shared chest/hips rig. The apron has a pocket seam and subtle folds. Cloth and hair are merged into a small number of draw calls.
- Kiko has a grounded walk and the shared life layer, without her player's skipping, skidding or lying idle. A thinner body ink and custom sleeve are opt-in hooks; other character configs retain their original appearance.
- Kiko remains gated behind the draft studio/lineup flags pending KT's visual approval.

- Visual checks: front, 3/4, deep 3/4, side, back and a frozen walk pose. Studio: 20 draw calls, ~73.6k triangles at res 72. Production build and 397 unit tests pass. Review at the studio only; the live follow camera still shows the shipped baker.

## Kiko — pass 2 (clothes polish, longer arms)

Same body, face and hair as pass 1; only the outfit and arm length change. Studio link as above.

- Arms: `body.arm 0.90 → 1.32`, so the mitts hang below the apron waistband as on the sheet.
- Sleeves: longer (to the elbow) with a distinct rolled cuff band and a darker cuff edge.
- Kerchief: rolled front hem with a crease line, flattened triangular side corners that poke out past the hair above
  the ears, gathers towards the back, and a fuller nape knot (two splayed loops, two short tails).
- Apron: wraps further round (1.90 → 2.30 rad at the hem), soft gathers under the waistband, a stitched pocket on the
  apron skirt (moved off the bib), darker hem. The bib is now plain with a hemmed top. Waistband is broader.
- Back: the shoulder strap stubs are gone (the sheet's back is plain); the rear bow is bigger, with puffy loops, a
  shaded loop opening and long notched tails that lean with the skirt flare.
- Studio: still 20 draw calls (~86k triangles at res 52). Build and 397 unit tests pass.

## Kiko — pass 3 (face, hair, kerchief)

- Hair: the fringe now covers the upper forehead like the sheet. Front hairline at 1.30 rad (was 1.04), easing to
  2.04 at the sides; soft rounded bang clumps (`0.10·|cos(4.6t + 0.5)|^0.8`), a small off-centre part. Cap grid 120×20.
- Face (`castFace`, `kind: 'kiko'` only): warm brown brows (`#3d2619`, width 0.0050 instead of black 0.0056); a
  wider, deeper open smile (half-width 0.0098, depth 0.0100) with a larger tongue. Other villagers unchanged.
- Kerchief: thicker rolled front band (0.075) with its crease line; soft gather creases on the back that fade
  towards the crown and point at the nape knot.
- Studio: 20 draw calls. Build and 397 unit tests pass.

## Kiko — pass 4 (face shape, bangs, brows, second catchlight)

- Face shape: KT said the face should read as a "U" from the front (the old one was a wide, flat-bottomed bowl).
  Ladder of four (current, B, C, D; narrower and deeper jaw each step); C chosen, D started to point.
  `HEAD_S [1.035, 1.015, 1.02] → [1.00, 1.025, 1.02]`, `JAW [0, -0.027, 0.012, 0.053, 0.031, 0.037, 0.020] →
  [0, -0.031, 0.012, 0.043, 0.035, 0.035, 0.020]`: sides fall straight from the temples, the chin rounds off.
- Bangs lower (front hairline 1.30 → 1.40 rad) and brows higher (+0.0018), so the brows sit just under the fringe
  tips and the forehead is small, as on the sheet.
- Second catchlight: new optional `makeFace({ hl2 })` (default 0, other faces unchanged), a small white dot low on
  the opposite side of the iris. Kiko uses `hl2: 0.95`.
- Build and 397 unit tests pass; 20 draw calls.

## Kiko — pass 5 (face shape from KT's sketch)

KT rejected pass 4's narrow jaw ("no chin"). KT sketched the target outline: straight sides, tight rounded corners,
a broad nearly flat bottom. One jaw ellipsoid always tapers, so the jaw is now two corner pads (`JAW` with x 0.018)
plus a broad flat pad between them (`CHIN`) and a small forward chin tip (`lumps`), on the old head narrowed
(width step 3 of KT's width ladder, `headS x 0.975`).

- Ladders shown: width 0-3 on the old jaw; fullness 0-3; simple vs sketch shape at widths 2/3; slimming 0-3 of
  "width 3 sketch B" (KT: too fat, no chin). KT picked slimming step 1, then asked for the chin forward and the
  mouth lower. Moving the broad pad forward barely showed (it sits inside the cheeks), so a separate chin tip was added.
- `HEAD_S [0.975, 1.015, 1.02]`, `JAW [0.018, -0.033, 0.009, 0.029, 0.024, 0.033, 0.025]`,
  `CHIN [-0.049, 0.013, 0.025, 0.014, 0.030, 0.018]`, chin tip `[-0.053, 0.029, 0.017, 0.012, 0.022, 0.009]`.
- Mouth 0.0055 lower than the shared position (Kiko only).
- Build and 397 unit tests pass; 20 draw calls.

## Kiko — pass 6 (chin line, shorter lower face)

KT preferred the face without the added chin tip, with less space between mouth and chin, and a drawn chin line
instead of a bump. Chin tip removed. New optional `makeFace({ chin: [y, halfWidth, sag] })` paints a soft line
along the chin (default none). Ladder shown: lower face raised 0 / 0.003 / 0.006; applied the middle step:
`JAW y -0.033 → -0.030`, `CHIN y -0.049 → -0.046`, chin line `[-0.0535, 0.013, 0.0016]`, decal `fy0 -0.058`.

## Kiko — pass 7 (chin b, side hair to the ears)

KT kept "chin up b" with no chin line (`JAW y -0.027`, `CHIN y -0.043`, `CHIN_LINE null`). Side hair now comes
down the temples to the ears: the hairline ramp from fringe to sides `smoothstep(d, 0.55, 1.55) → (0.50, 1.25)`
(ladder: now / a `0.50, 1.25` / b `0.45, 1.05`; KT chose a).

## Kiko — pass 8 (eye size and placement)

Measured against the sheet: one eye's width is about 16% of the face width there, about 20% on Kiko at
`eyeS 1.08`. Ladder 1.08 / 1.00 / 0.94 / 0.88; KT chose 1.00. Eyes raised slightly with a new optional
`makeFace({ eyeY })` (default 0; Kiko 0.0015); mouth raised the same amount (Kiko offset 0.0055 → 0.0040).
Nose unchanged.
- Nose moved down slightly afterwards (Kiko only, -0.0015).
- Nose is now a button nose like the sheet (Kiko only): soft peach oval 0.0033 × 0.0021 with a darker curve along its underside, replacing the shared dot.
- Nose made gentler at KT's request: fill alpha 0.72 → 0.45, underside curve alpha 0.95 → 0.55 and thinner.

## Kiko — pass 9 (kerchief fit)

KT: in 3/4 the kerchief did not sit on the head. It was a sphere about 0.009 larger than the hair cap and centred
higher, so it read as a helmet with a hard rim and a ledge of hair under it. It is now the hair cap's own ellipsoid
(`0.066 / 0.058 / 0.064`, centre `y 0.006, z -0.003`) plus a thin cloth layer `t = 0.0042`, fuller over the back
crown (+0.0035, the gathers) and tucking in at the hem (-0.0018). Front edge 0.87 → 0.80 rad so it still shows the
same fringe; rolled band 0.075 → 0.060; side corners moved in to sit on the new surface.

## Kiko — pass 10 (kerchief in side view)

KT: from the side the kerchief should show above the hair, as on the sheet. The back panel tucked under the skull,
so the buns hid it. Now the back panel hangs down and out over the hair (`+0.008 · smoothstep(d, 1.5, 2.7) ·
smoothstep(phi, 1.1, 2.1)`) and ends in a soft point behind the head (`+0.009`, cusp at the back, phi 1.85).
A first try (+0.017 / +0.020) pushed the point out past the buns; KT asked for it closer to the head, in front of
the buns. Nape knot moved out with the panel (`z -0.072`); side corners `[±0.0715, -0.007, -0.014]`.
- Correction (KT): keep the sharp back point, but move it forward of the buns. Point restored to `+0.020` and moved
  up the back of the head (phi 1.85 → 1.62, which brings it forward in profile); drape `+0.012`. Ladder: a (phi
  1.62) / b (1.45); a applied.

## Kiko — pass 11 (kerchief b, jaw colour)

- Kerchief point at step b (phi 1.45, drape +0.010), KT's pick.
- Side view showed mixed colours under the jaw: the jaw pads now dip below the painter's neck line, so their
  underside was painted dress where it meets the shoulders. Fixed with the painter's `skinEll` (as Ishi): an
  ellipsoid around both jaw pads, a little inflated, stays skin. Body knobs moved to a `BODY` const so it can be
  measured with `spec()`.
- Nose points out in profile (KT picked step 2 of 4): Kiko's own MIDFACE copy, nose ellipsoid +0.005 forward and 0.0015 lower (to the painted nose).

## Mr. Tanabe (postman) — draft pass 1 (awaiting KT review)

Golden reference: [`ref/tanabe-golden-turnaround.png`](ref/tanabe-golden-turnaround.png). Sheet against the render:
[`ref/tanabe-draft1-vs-sheet.jpg`](ref/tanabe-draft1-vs-sheet.jpg); standing with her and Gonta:
[`ref/tanabe-gonta-lineup.jpg`](ref/tanabe-gonta-lineup.jpg) (`?view=charstudio&dev=chibi-drafts&cast=tanabe`).
Studio: `?view=charstudio&dev=chibi-drafts&char=tanabe&still`. In the game he replaces the old `postman` when chibi is on
(`?chibi=0` keeps the old one).

- Code: `src/art/chibi/ChibiTanabe.jsx` (palette, hair, cap, collar, satchel, cfg), `TANABE_MOTION` in `motion.js`
  (calm adult: no skip/skid/lie, satchel and hum fidgets), `CAST_SCALE.tanabe = 1.095`.
- New opt-in painter `outfit.type: 'uniform'` (TY 10) in `GhibliPerson.jsx`: closed navy jacket with a V of white
  shirt, navy tie and knot, collar points, closure line just off centre, four gold buttons, gold name badge on his left
  chest, white shirt cuffs at the wrist (`acc2`), and the jacket turn-ups and hand cover shared with `overalls` (TY 8).
  Other types are unchanged.
- Cap: a lathe crown (band r .0652, puffing to .0798, rounded top), slightly squashed in depth (0.95) and
  overhanging at the back, tilted back 0.20 rad; seam ring; visor is a partial lathe sweep (an ExtrudeGeometry bevel
  gave NaN bounds); gold badge on the front and two gold side buttons.
- Hair: dark brown, a back shell and one nape mass whose lower edge is waved into soft points (separate curls read as
  beads), side volumes with three flicked curls each, round ears with rosy bowls, a five-lock fringe under the visor.
  Sideburns were tried and dropped (they read as a beard).
- Fixes worth keeping:
  - The `contra` idle leaned the skinned lower face over his right eye, brow and blush decal in the front view:
    `body.headStrict: true` (as Hoshino) fixed it; `headUp` alone did not.
  - The fringe locks were hidden: aim each lock root-to-tip just off the analytic head surface, build it hanging down
    (a ~180 degree `setFromUnitVectors` turned the flat side into the head), and lift it about +0.005 because the
    baked body sits a little proud of the SDF.
  - `headUp -0.008` scribbled ink under the jaw; -0.004 with a white lathe collar and `faceFlat: 1` is clean.
- 24 draw calls in the studio (Gonta 23-27), about 72k triangles.
- Still differs from the sheet: the sheet's crown is a little puffier, its back hair has more wave, his hands there
  are slightly bigger, and the strap loop peeks out behind the arm from the side.

## Mr. Tanabe — pass 2 (KT: hat and face shape; longer hands, arms widening to the hands; abrupt cut-in at the top of the arm)

Sheet, pass 1, pass 2 (top to bottom): [`ref/tanabe-pass2-sheet-before-after.jpg`](ref/tanabe-pass2-sheet-before-after.jpg).

- Shoulder cut-in: the arm met the body with a crisp blend just below the shoulder and a thinner top than the
  sleeve below, so the silhouette notched in under the shoulder. Now `armK [0.030, 0.006]` (soft shoulder),
  `armR [1.32, 1.38, 1.58]` (fuller at the top, still widening to the cuff) and `shDrop 0.004` (shoulders slope from
  the collar as on the sheet).
- Longer arms and hands: `arm 1.02 -> 1.20`, `handL 1.10`, `hand 1.22 -> 1.30`; the hands now hang by the top of the
  thigh (sheet).
- Neck: lifting the head (`headUp +0.002`) to free the chin showed a wide skin-coloured shelf over the shoulders;
  rejected. Kept `headUp -0.004` and raised the painter's skin line (`neckY 0.011`), which also removed the small skin
  patches on the shoulder tops.
- Face: his own cheek `TCHEEK [0, -0.0245, 0.012, 0.0465, 0.0300, 0.035, 0.016]` (the template's a little narrower and
  higher), giving a rounder chin; the face decal uses the same shape. Ears raised to `EAR.y -0.017` (sheet: at eye level).
- Cap: the band is shorter (crown flares from 0.007), the crown is widest low down (r 0.0736 at 0.0225) and domes over
  to the top at 0.060, so it reads as a soft puffy dome from the back rather than a drum; tilt `-0.26`; badge at 0.027;
  seam at 0.009. The visor drops more steeply (tip -0.020), so it shows as a glossy black band from the front.
  A taller dome (top 0.065) read as a beret.
- Draw calls unchanged (24).

## Mr. Tanabe — pass 3 (KT: jaw, cheek-to-chin outline weird; head and face thinner; the middle of the arm has no outline)

Sheet, pass 2, pass 3: [`ref/tanabe-pass3-sheet-before-after.jpg`](ref/tanabe-pass3-sheet-before-after.jpg).
Sleeve line before and after (front): [`ref/tanabe-pass3-sleeve-line.jpg`](ref/tanabe-pass3-sleeve-line.jpg).

- **Narrower head:** `headS [0.93, 1, 0.98]` (`HEAD_W`) on both the body and the face decal's shape. Hair, ears and
  fringe are still laid out on the full-width shape, then the merged hair mesh is narrowed by `HEAD_W` with its smooth
  normals carried along (`narrowX`: normal x / HEAD_W, renormalised). `computeVertexNormals` on the merged,
  non-indexed hair gave flat facets that showed as a grid; do not use it there. The cap is narrowed 0.95 in x.
- **Cheek to chin:** the cheek pad now sits inside the skull's lower curve, `TCHEEK [0, -0.0180, 0.012, 0.0440,
  0.0300, 0.034, 0.024]`, so the outline is one round line from the ear to the chin. A narrower pad lower down
  (`y -0.0225, rx 0.039`) left a corner where the pad's bottom met the skull's side. `headUp -0.004 -> -0.001` and
  `neckY 0.011 -> 0.014`: the chin no longer sinks into the collar (that made scribbly ink under the jaw).
- **Sleeve outline (as Hoshino):** the sleeve's inner edge is where it cuts into the jacket's side, not a silhouette,
  so the ink hull draws nothing there; even with the arms well out (armA 0.62) the jacket's side stays in front of the
  sleeve. The `uniform` painter now shares Hoshino's crease line (the arm/body weight boundary, below the shoulder),
  without his armhole seam:
  - Ink is a near-black brown (`vec3(.075,.05,.045)`); the first try used the outline's brown, which once lit is
    lighter than the navy and read as a pale highlight.
  - Line width `fwidth(vReg.x) * 3.4` for the uniform (1.5 for openJacket).
  - Below the elbow the crisp blend (`armK[1] 0.003`) made the weights jump from 1 to 0 in one step, so the line was a
    hairline or missing. `armK [0.030, 0.012]` gives a short fillet there and the line runs unbroken to the cuff.
  - Body: `girth 1.12 -> 1.04` with fuller sleeves `armR [1.40, 1.46, 1.66]` (the sleeves keep their size), `armA 0.42`.
  - Tried and dropped: inking by view angle (`dot(N, V)`) round the sleeve tube (the visible edge there is the
    jacket's, far from the tube), and a band of part-arm weight (a soft brown smear, not a line).
- `CAST_SCALE.tanabe 1.095 -> 1.122`: the lower pass-2 cap had brought him 2.5% under Gonta; re-measured in the lineup.
- 24 draw calls.

## Mr. Tanabe — pass 4 (KT: the face shape looks contorted)

Before (top) and after (bottom), front, 3/4 and side: [`ref/tanabe-pass4-face-before-after.jpg`](ref/tanabe-pass4-face-before-after.jpg).

- **Cause:** the `contra` idle. Even in the studio's still pose it leans and turns the chest, and the skinned lower face
  follows the chest bones, so the jaw came out lopsided (a straight diagonal on one side, round on the other) and
  shelf-like from 3/4. `headStrict` keeps the head bone in charge but not the jaw and chin, which sit in the
  chest's falloff. Tanabe now uses the default idle (`walk.idle` unset); the face is symmetric and round from every angle.
  Do not give a big-headed adult `contra` without checking the face from the front and 3/4 in the still pose.
- **Face shape:** back to her approved template, narrowed as one: skull `headS [0.93, 1, 1]` and cheek pad
  `CHEEK` with its width × 0.93 (`TCHEEK`). The pass-3 cheek (higher, narrower, softer blend) and `headS z 0.98` are
  gone. Hair is laid out on the full-width template head (`CHEEK`) and narrowed by `HEAD_W` with it.

## Mr. Tanabe — pass 5 (KT: front view, the lower face looks misaligned)

Pass 4 front, pass 5 front and 3/4, then a head turn in the live idle: [`ref/tanabe-pass5-jaw.jpg`](ref/tanabe-pass5-jaw.jpg).

- **Correction to pass 4:** removing `idle: 'contra'` from his `walk` did nothing; `age: 'adult'` defaults to
  `contra` (`AGE` in GhibliPerson.jsx). The bones in the still pose still read hips z 0.07, chest z -0.11, head z 0.08.
  With `headStrict` the face rolled with the head while the jaw below the cut-off stayed with the leaning chest, so
  the lower face sat skewed under the eyes. He now sets `idle: 'look'` (as Gonta, Hoshino, Ishi): the still pose
  has no lean or roll, and he stands straight as on the sheet. Read the bones (`window.__herLife.B`) to confirm a pose.
- **Jaw turning with the head:** `look` turns the head up to about 0.6 rad. `headStrict` only took vertices more
  than 0.045 above the shoulders, and his cheek pads hang to about 0.033, so the bottom of the jaw stayed with the chest
  and creased across the lower cheek mid-turn. `headStrict` may now be a number, the cut-off height above the
  shoulders (`true` keeps 0.045). Tanabe uses `0.028`: the whole jaw turns with the head, no crease.

## Mr. Tanabe — pass 6 (KT: front view, the outer outline is missing at the top of both arms)

Before, the baked AO (red = low), after: [`ref/tanabe-pass6-shoulder-outline.jpg`](ref/tanabe-pass6-shoulder-outline.jpg).

- **Cause:** the ink hull is thinned by the baked AO (`crease = smoothstep(.3, .75, aAO)` in `OUTLINE_VS`, so it
  cannot poke through creases). `sdfOcc` adds an upper-arm AO blob (an ellipsoid at each upper arm). With his
  narrow, sloped shoulders that blob shades the outer side of the shoulder and upper arm, so the outline there
  almost vanished and the arm looked sunk in. The same as Hoshino: he now sets `armOcc: false`.
- **Not the fix:** broader shoulders (`shX 1.14, armA 0.32, shDrop 0`) and a longer and thicker sleeve crease line
  were tried first. KT meant the outer silhouette line, not the shape or the arm-to-jacket line, so both were dropped.
- To find a thin outline: render `smoothstep(.3, .75, vAO)` as the body colour. Wherever it is red, the hull is thin.

## Mr. Tanabe — pass 7 (KT: refine the hair; the ends of the hands are weird; straighten the trousers; slim the turn-ups to about the trouser width)

Before and after, turnaround and hair close-ups: [`ref/tanabe-pass7-hair-hands-trousers.jpg`](ref/tanabe-pass7-hair-hands-trousers.jpg).

- **Hands:** the fingertips were painted navy. The skin region round each hand (`aReg.w`) has a radius that scales
  with `foot`, and his long hands (`handL 1.10`, `hand 1.30`) reached past it. New opt-in body knob `handMask`
  (defaults to `foot`, so nobody else changes); Tanabe uses `1.6`. Check the fingertips whenever `hand` or `handL` grow.
- **Trousers:** `legRs: [0.82, 1.04, 1.30]` gives a leg of about the same radius at thigh, knee and ankle (about
  0.027), instead of tapering from 0.034 to 0.021. The bulge at the thigh and the pinch above the turn-up are gone.
- **Turn-ups:** the lathe profile's radii × `CUFF_R 0.76`. The turn-up is scaled by the knee radius, so it lands just
  outside the straight leg.
- **Hair:**
  - The side locks flicked out to points and read as horns from the front and back. They now hang (outward
    component 0.45-0.70 instead of 0.70-0.95) and curl back in at the tip.
  - The back was one smooth mass. It now has a row of five broad, flat locks from under the cap down to the nape,
    bent in to follow the skull. Their tips make the wavy lower edge.
  - The side and back locks take the soft ink (0.55), so their roots do not draw rings in the side view.
  - A first try with two rows of short back tufts read as scales, and short locks read as teardrops. Locks must
    run the full height to the nape.

## Mr. Tanabe — pass 8 (KT: add the details of the fringe)

Sheet, before and after, front and 3/4: [`ref/tanabe-pass8-fringe.jpg`](ref/tanabe-pass8-fringe.jpg).

- **Before:** five narrow locks that barely cleared the visor, reading as small dark points.
- **Now:** five broad wavy locks (width 0.0135-0.0200) hang from under the visor about halfway to the brows (tips at
  y -0.0005 to 0.0085 in the head frame). They are parted left of centre: the two left ones sweep left, and the big
  centre lock and the right ones sweep right (sweep × 0.013, bend × 0.0055).
- Alternate locks sit 0.0011 to 0.0022 proud of their neighbours, so each one's ink hull draws the dividing line over
  the next, as on the sheet.
- Four fine flat wisps on top (fine ink 0.35) add the inner hair lines.

## Mr. Tanabe — pass 9 (KT: fringe coming out of both sides of the head, above the sideburns)

Before and after, front and both 3/4 views: [`ref/tanabe-pass9-fringe-sides.jpg`](ref/tanabe-pass9-fringe-sides.jpg).

- The outer two fringe locks swept too far out (sweep 0.85-0.90 from x ±0.04), so their tips stuck out past the
  temples above the side hair. They now sit a little further in (x -0.037 and 0.034) and sweep less (0.40-0.45), so
  their tips end in front of the side hair. The outer fine wisp is pulled in the same way.
- The front two side locks are rooted lower (y 0.005 and 0.004, from 0.012 and 0.010), so their thick roots stay under
  the cap band and do not show beside the visor ends.
- The small curl beside each gold visor button is the button's own ink outline, not hair.

## Mr. Tanabe — pass 10 (KT: from the front there should be hair flicking out at the left and right, above the sideburns; see the sheet)

Sheet, before, after (front), then the sheet's back and ours: [`ref/tanabe-pass10-side-flicks.jpg`](ref/tanabe-pass10-side-flicks.jpg).

- **Correction:** pass 9 misread "fringe coming out of the sides" as a fault. KT wants the sheet's flicks. On the
  sheet, just under the cap at brow height, the hair flares out past the sides of the head in wavy locks whose tips
  turn up. These are a separate feature from the fringe, which stays tucked as in pass 9.
- **Change:** two flick locks on each side, rooted under the cap band (x 0.054-0.0555, y 0.006 / 0.000). They point
  outward (`[±1, -0.45, 0.15]` and `[±1, -0.70, -0.25]`), bend up at the tip (0.011 / 0.0095), are 0.031 / 0.027
  long and 0.0145 / 0.013 wide, and take full ink so they read in the silhouette.
- **Lesson from pass 7:** the pointed side locks replaced then were too high and too long, so they read as
  horns. These sit at brow height, are wavy, and are about the width of the cap.

## Mr. Tanabe — pass 11 (KT: eyes and brows slightly higher)

Before and after: [`ref/tanabe-pass11-eyes-up.jpg`](ref/tanabe-pass11-eyes-up.jpg).

- `featOff.eyeDy 0.0025` (new) and `browDy -0.0055 → -0.0030`: both move up by the same 0.0025 in the head frame.
  The mouth, nose and blush stay where they were.
- The brows still clear the pass-8 fringe tips from the front and 3/4.

## Mr. Tanabe — motion pass 1 (KT: walk #1; idles #4, #5, #10; an occasional break in the village square)

Brisk upright walk, pocket-watch check, sorting the post, a cap-touch bow greeting, and a now-and-then rest on the
square's second bench. Details and numbers: `chibi-animation-guide.md`, "Mr. Tanabe the postman (motion pass 1)".
Code: `src/art/chibi/tanabeActs.js` (poses), `TANABE_MOTION` in `motion.js`, props in `ChibiTanabe.jsx`, the greeting
and the break in `App.jsx`'s `Walker`, seat helpers in `src/npc/routines.js`.

## Momo (the 'toddler', tiny explorer) — draft pass 1 (awaiting KT review)

Golden reference: [`ref/momo-golden-turnaround.png`](ref/momo-golden-turnaround.png); height reference beside Hana:
[`ref/momo-hana-height-ref.jpg`](ref/momo-hana-height-ref.jpg). Sheet against the render:
[`ref/momo-draft1-vs-sheet.jpg`](ref/momo-draft1-vs-sheet.jpg); face: [`ref/momo-draft1-face.jpg`](ref/momo-draft1-face.jpg);
standing with her and Hana: [`ref/momo-hana-lineup.jpg`](ref/momo-hana-lineup.jpg) (`?view=charstudio&dev=chibi-drafts&cast=momo`).
Studio: `?view=charstudio&dev=chibi-drafts&char=momo&still` (`&acorn` puts the acorn from the cast sheet in his right hand).
Studio only: the game still draws the old `toddler` until KT approves.

![Momo draft 1 vs sheet](ref/momo-draft1-vs-sheet.jpg)

- Code: `src/art/chibi/ChibiMomo.jsx`, `MOMO_MOTION` in `motion.js` (bouncy kid, `lively 1.18`; no lying back), `CAST_SCALE.momo = 1.0`.
- Built on her template: the shared face (`makeFace({ kind: 'momo' })`: eyes 1.14, short dark-brown brows, and the open
  smile with a tongue as his resting `happy` face, as on the sheet), her overalls painter (`type: 'overalls'`, seams) in
  his palette (yellow shirt `#f6cd4f`, olive `#6f8a3c`, light-olive rolled cuffs `#a9bd6c`, brown boots `#8a5129`), her
  rolled-sleeve and cuff shapes, and the helmet hair builder.
- Acorn cap: a lathe dome with crossing spiral scale lines (two families of 16, so they read as diamonds), a thick rolled
  rim in a lighter brown with a seam, and a round stem knob. It tilts back 0.27 rad so the fringe shows under the rim.
- Hair: dark brown, a fringe of pointed clumps parted just right of centre, tips kept above the brows; slim flicks
  over the ears, soft points at the nape; round ears with a rosier bowl.
- New opt-in hooks in `GhibliPerson.jsx` (defaults unchanged for everyone else): `outfit.button` (strap button colour),
  `outfit.bibDrop` (lowers the bib top and buttons, so the shirt and collar show above the bib), `outfit.backPockets`
  (two stitched patch pockets on the seat, painted in the overalls branch via `uZ.y = 2`).
- Shirt collar: two flat pointed flaps on the bib top, no ink (an inked hull showed stray lines through the chest).
- Height: head top 0.434 (her 0.51, Hana 0.48). He stands 0.90 of Hana's height in the lineup; the cast sheet gives 0.89.
- Studio 22 draw calls, ~79k triangles at res 72. Walk (`pose=walk`) checked from 3/4 and the side: no clipping.
  Build and 546 unit tests pass.
- Still differs from the sheet: the sheet's cap is a little smaller with a taller dome and fainter scales; its hair is
  fuller and wavier at the sides and back; the back pockets there sit lower and are larger; the boots there are a
  little taller.

## Momo — pass 2 (KT: cap too big and covering too much of the head; fix the fringe; face not rounded enough, trace it; thinner pants cuffs; hands slightly longer and closer to the body)

Sheet / pass 1 / pass 2, head: [`ref/momo-pass2-head.jpg`](ref/momo-pass2-head.jpg). Turnaround against the sheet:
[`ref/momo-pass2-vs-sheet.jpg`](ref/momo-pass2-vs-sheet.jpg).

![Momo pass 2 head](ref/momo-pass2-head.jpg)

- **Face, traced from the sheet's front view** against the eye spacing E (centre to centre): face width 2.05 E at the
  eyes, 1.92 E at the mouth, 1.35 E at 0.64 E below the eye line; chin 0.75 E below the eyes, mouth 0.45 E, brows 0.51 E
  above. Pass 1 had the template's face widths, but its eyes sat 18% too close together and its mouth and chin too high.
  Pass 2: `eyeDx .0040`, `eyeS 1.28`, `browDy .0015`, mouth down `.0060` and bigger (`mouthW 1.42`, `mouthH 1.40`), blush
  out and down (`blushAt { dx .004, dy -.002, dr 1.15 }`); his own jaw ellipsoid `[0, -.029, .012, .052, .033, .036, .018]`
  (template `[0, -.026, .012, .050, .0295, .035, .016]`): rounder, and it reaches lower to a broad round chin. The face decal
  covers down to `fy0 -.058` for the lower mouth.
- **Cap**: about 10% smaller (rim outer r .0752, was .0830; dome .0726 tall, was .0866), shallower, and it sits higher
  and further back (`CAP_POS [0, .0255, -.009]`, tilt -0.31), so the fringe and the sides of his hair show as on the sheet.
- **Fringe**: the sheet's big clumps. A centre clump falls lowest, between the brows; the clumps either side end at the
  brows; the temple locks sweep down past the outer brows. Fuller locks (bulge .008-.011, `front .016`), and `tipPow .85`
  gives pointed tips with full rounded clump bodies (pass 1's 1.3, and 1.6 tried here, read as a sawtooth). The side hair
  flares more (`fl .09`), with two flicks out over each ear.
- **Cuffs**: the band is 0.0136 tall (was 0.023) and stands out less (r .0282, was .0295).
- **Arms**: `arm 1.13` (was 1.02), `armA .34` (was .46, closer to the body), `hand 1.22`. Walk checked: no clipping.
- Height unchanged: 0.90 of Hana in the lineup. Studio 22 draw calls. Build and 546 unit tests pass.

## Momo — pass 3 (KT: the cap shorter, not so tall; smaller eyes; the pants cuffs thinner in width, not height)

Head, sheet / pass 2 / pass 3: [`ref/momo-pass3-head.jpg`](ref/momo-pass3-head.jpg). Turnaround: [`ref/momo-pass3-vs-sheet.jpg`](ref/momo-pass3-vs-sheet.jpg).

![Momo pass 3 head](ref/momo-pass3-head.jpg)

- **Cap**: the dome is 0.060 tall (pass 2 0.0726) with a flatter crown; the rim and how it sits are unchanged. The scale
  lines and the stem follow the lower dome. Still clear of the hair from every angle.
- **Eyes**: `eyeS 1.14` (pass 2 1.28); the spacing (`eyeDx .004`) stays.
- **Cuffs**: pass 1's band height is back (0.023); the band now stands only 0.0018 past the leg (r .0268; pass 1 .0295,
  pass 2 .0282), so it reads thin round the leg.
- **Height**: the lower cap took him to 0.87 of Hana in the lineup; `CAST_SCALE.momo` 1.0 -> 1.03 puts him back at 0.89
  (the sheet's ratio). Build and 546 unit tests pass.

## Momo — pass 4 (KT: the cap height is fine, but it doesn't wrap the head nicely)

Head from five angles (sheet first): [`ref/momo-pass4-cap.jpg`](ref/momo-pass4-cap.jpg). Turnaround: [`ref/momo-pass4-vs-sheet.jpg`](ref/momo-pass4-vs-sheet.jpg).

![Momo pass 4 cap](ref/momo-pass4-cap.jpg)

- Why pass 3 read as a lid: its dome narrowed straight away above a wider rim (a ledge), it was wider than his head
  with a flat top, and it sat level on the crown, so the back of the head showed under it like a mushroom cap.
- Now a beanie pulled down over the head, as on the sheet: the dome rises nearly straight up from the rim, as wide as
  the rim's top, then rounds over to a round crown; the whole cap is 6% narrower (`CAP_W .94`, about his head's width);
  it sits lower and tips back further (`CAP_POS [0, .0105, -.006]`, tilt -0.40, was .0255 / -0.31), so the rim runs from
  the top of the fringe down to the ears and nape and the cap covers most of the skull. The visible height above the
  fringe is about the same as pass 3.
- Tried and dropped: tilting pass 3's cap back to -0.42 alone (it read as a beret), and a full-width dome without the
  deeper fit (a flat tam).
- The hair shell under the cap is narrower and lower (`RH [.0665, .066, .066]`) so it stays inside the cap; the fringe
  and side hair are unchanged.
- Height 0.88 of Hana. Build and 546 unit tests pass.

## Momo — pass 5 (KT: the cap looks like a cylinder; the sheet's dome is less than a semicircle)

Head from five angles (sheet first): [`ref/momo-pass5-cap.jpg`](ref/momo-pass5-cap.jpg). Turnaround: [`ref/momo-pass5-vs-sheet.jpg`](ref/momo-pass5-vs-sheet.jpg).

![Momo pass 5 cap](ref/momo-pass5-cap.jpg)

- The dome is now a slice of a sphere: base radius .0738 on the rim, .052 tall (less than the base radius, so flatter
  than a half circle). The sphere's radius is (R² + H²) / 2H = .0784, its centre below the rim, so the sides lean in
  as soon as they leave the rim and curve evenly over the crown (pass 4's straight-up sides read as a cylinder).
- How the cap sits is unchanged from pass 4 (low, tipped back -0.40, `CAP_W .94`), so it still wraps the head. The stem
  follows the slightly lower crown. The hidden hair shell under it is a little smaller (`RH [.0655, .064, .065]`) so
  nothing pokes through the rounder dome.
- Build and 546 unit tests pass.

## Momo — pass 6 (KT: the cap's cuff slightly thicker than the cap itself)

Head from five angles (sheet first): [`ref/momo-pass6-cap.jpg`](ref/momo-pass6-cap.jpg).

- The rolled rim now stands about .0055 proud of the dome (outer r .0795, was .0754 against the dome's .0738 base), with
  a rounded shoulder stepping in to the dome, so it reads as a band round the cap as on the sheet. A .004 step was
  tried first and was too faint at game size. Shape, fit and tilt of the dome are unchanged. Build and unit tests pass.

## Momo — animation pass 1 (KT: playful, mischievous and curious; chose the Curious, Playful and Player sets)

His moves live in `src/art/chibi/momoActs.js`, run after the shared life layer (as `hanaActs.js` is for Hana); his
profile is `MOMO_MOTION` in `motion.js`. Studio: `?view=charstudio&dev=chibi-drafts&char=momo&t=day&enter&life`, then
`window.__momoDo('bug' | 'inspect' | 'poke' | 'toss' | 'airplane' | 'hops')`, `window.__momoDo('toss', true)` for the
fumble, `window.__momoGreet('show' | 'boo')`, and `&act=nap&dur=60` for the nap.

Curious and the toss: [`ref/momo-anim1-curious-toss.jpg`](ref/momo-anim1-curious-toss.jpg). Playful and the greeting:
[`ref/momo-anim1-play-greet.jpg`](ref/momo-anim1-play-greet.jpg). Nap: [`ref/momo-anim1-nap.jpg`](ref/momo-anim1-nap.jpg).
Walk: [`ref/momo-anim1-walk.jpg`](ref/momo-anim1-walk.jpg).

![Momo curious and toss](ref/momo-anim1-curious-toss.jpg)

- **Curious**
  - **bug** (6 s): a ladybird crawls across the grass in front of him. He squats with his hands on his knees, follows
    it with his head and eyes, then points at it, delighted.
  - **inspect** (5.2 s): the acorn comes out of his pocket. He peers at it up by his eye (squinting), shakes it by his
    ear to listen, then holds it up, beaming.
  - **poke** (4.2 s): squats, gives the grass three little pokes, then stands and dusts his hands (clap clap).
- **Playful**
  - **toss** (3.6 s): throws the acorn up over his head and catches it, with a pleased hop. About one time in three he
    fumbles it: the acorn bounces into the grass, he gasps, scrambles down for it and holds it up, relieved.
  - **airplane** (4.8 s): arms out like wings, he runs a small loop, banking into the turn, and lands back where he
    started.
  - **hops** (3.8 s): two frog hops forward from a crouch, arms flung up, then he shuffles back.
  - airplane and hops happen at most once per idle spell; a second roll becomes a toss, so the big moves stay rare.
- **The player** (`st.greetN`): half the time **show** (up on his toes, the acorn held high, the other fist bouncing);
  half the time **boo** (crouches behind his hands, peeks, then springs up arms wide and giggles).
- **Walk**: a quicker, more eager toddle (skips every 6–13 s instead of 8–18 s). His head bobs with his steps. Now and
  then he glances aside at the ground, curious.
- **Nap** (`st.act 'nap'`, the toddler routine's nap): curled up on his side in the grass, holding his acorn, breathing
  slowly. It replaces the base seated nap.
- **Play** (`st.act 'play'`, the routine's play spells): the base hop-and-flap is switched off for him (`ext.act`), and
  'play' is a rest act, so his own playful and curious moves run there instead.
- **Rig notes**
  - The rig never resets the root's yaw, roll or x/z offset, so the airplane loop, the hops and the nap apply only the
    change each frame (as Hana's twirl does).
  - The root pivots at his feet, so the nap slides him back by his height to lie where he sat.
  - A bow hides his face under the cap, so the squats bend the knees and the eyes do the looking down.
- **Props**
  - The hand acorn (`momoAcorn`) grows in and out with each move (`&acorn` keeps it out for review shots).
  - A free acorn (`momoAcornFly`) and the ladybird (`momoBug`) hang off the root's parent, hidden when not in use.
  - Each is one batched mesh plus ink.
- Sets:
  - day: mostly his own moves plus look, tiptoe and pebble
  - rain, night, hungry, indoor and stove: inspect in place of her satchel and peek
- **Known for the next pass**
  - At full wing spread the overalls stretch into the armpits (skin weights).
  - The hops read small from the front.
  - The acorn is hidden between his hands in the nap.
- Build and 546 unit tests pass.

## Momo — trips to the village square (routine)

KT: he should come to the village square sometimes and spend time with the villagers there, with his big sister
following him (she keeps her old design for now).

- **When:** every other in-game day (`G.s.day % 2 === 1`), during the 'day' period, his plan swaps to `marketVisit`. The
  other days and the other periods keep the old giant-tree plan: play, nap, snack, sleep.
- **What he does there** (`src/npc/routines.js`), in a loop:
  - looks at the bread at Kiko's stall (20 s)
  - plays by the well (22 s), where his playful and curious moves run because 'play' is one of his rest acts
  - looks at the seedlings at Grandma Fuku's stall (20 s)
  - looks at the noodles at Daikichi's cart (20 s)
  - plays by the well again (16 s)
- **Talking with the villagers:**
  - At each stall the shopkeeper pairs up with him (`npc/marketCompany.js`): they turn to each other and take turns
    chatting.
  - 'toddler' is now a market visitor, so when a shopkeeper is busy he can chat with Hana, Tanabe, Ishikawa or Hoshino
    if one is close.
  - He also waves at villagers he passes.
- **His sister follows him:** big sister Natsu's pace entry has `follow: 'toddler'`. When he sets off for the square
  (`npc.trip`), she:
  - walks after him round the market's stalls and fences (the same route-finder as the others)
  - stops about a third of a unit short of him
  - turns to watch him ('look'), and follows from stall to stall
  - when his trip ends, walks back to her spot by the tree and paces again
  - She is not a market visitor, so she never takes a shopkeeper's turn from him.
- **The walk:** the square is on the far side of the planet from the giant tree, about 26 units, roughly 1.5 minutes of
  walking each way out of a 20-minute 'day' period.
- **Debug:** `?momoTrip` sends him to the square every day period.
- **Checked:** in the game, she reached him and then stayed 0.33 units behind him through every stop. A unit test
  covers his stall pairing.

## Momo — approved for the game

KT approved Momo. App.jsx now draws `ChibiMomo` (scale `CAST_SCALE.momo`) for the toddler walker:
- His walk cadence is 12, his own `walk.rate`.
- He gets the player greeting: 'show' or 'boo' when she comes close, like Hana and Hoshino.
- `?at=momo` (with `&momoD=` for distance) puts her beside him wherever he is. Add `&momoTrip` to find him in the
  square.
- His big sister uses the Natsu model. During his visits she browses beside the bread, seedlings and noodles, turning back to him between gestures. Momo keeps his shopkeeper conversation.
- Near the tree or well, Natsu reaches when a toss goes wrong, occasionally copies one hop after his landing, and bends down for an acorn or bug discovery. The cues come from his animated gesture, so a successful catch does not trigger a rescue.
- Character studio: `?view=charstudio&dev=chibi-drafts&cast=siblings&life&angle=0&ly=.24&zoom=.78` repeats the three sibling reactions together.

In the game, playing by the well on a square trip: [`ref/momo-in-game-square.png`](ref/momo-in-game-square.png).

![Momo in the game](ref/momo-in-game-square.png)

## Natsu (Momo's big sister) — draft pass 1 (awaiting KT review)

Golden reference: [`ref/natsu-golden-turnaround.png`](ref/natsu-golden-turnaround.png). Sheet against the render:
[`ref/natsu-draft1-vs-sheet.jpg`](ref/natsu-draft1-vs-sheet.jpg); standing with her, Hana and Momo:
[`ref/natsu-hana-lineup.jpg`](ref/natsu-hana-lineup.jpg) (`?view=charstudio&dev=chibi-drafts&cast=natsu`).
Studio: `?view=charstudio&dev=chibi-drafts&char=natsu&still`. Studio only: the game still draws the old `big sister`.

![Natsu draft 1 vs sheet](ref/natsu-draft1-vs-sheet.jpg)

- Code: `src/art/chibi/ChibiNatsu.jsx`, `NATSU_MOTION` in `motion.js` (shared fidgets without the satchel ones,
  `lively 1.05`), `CAST_SCALE.natsu = 1.162`.
- **Height (KT: the same as Hana):** her hair top is level with the top of Hana's hat in the lineup (both 354 px), so
  her head top is 0.48. She has Hana's kid body (`H .79, head 1.45, torso 1.04, leg .91`); at Hana's scale (1.093) her
  hair top stood 6% lower than Hana's hat top.
- **Face:** the shared face (`makeFace({ kind: 'natsu' })`). Her resting `happy` face is the open smile with a tongue,
  as on the sheet (the same branch as Momo and Daikichi). Eyes 1.2, short soft brown brows, rosy blush.
- **Hair:** warm brown (`#6a3f22`, sheen `#8d5a35`), from the shared helmet builder. A full fringe of six soft pointed
  locks down to the brows, parted just left of centre. Slim side locks frame the cheeks. A rounded bob to below the jaw
  with a slight curl-out (`fl .12`, `flBack .08`) and a back volume ellipsoid. Small ears show between the side locks
  and the bob.
- **Dress:** the `dress` painter in sunny yellow (`#f6bb35`) for the bodice. The skirt is a separate gathered A-line
  (11 soft folds) from just under the chest to just above the knee, with a deeper-yellow stitched line above the hem
  and gather tucks under the waist seam. Puff sleeves gathered into a narrow band. A ruffled neckline of 26 scallops,
  no ink (as with Hana's collar).
- **Legs:** white crew socks halfway up the shin with a turned cuff; brown Mary Janes (`#7a4426`) with a dark strap
  and a small button.
- Studio: 21 draw calls, ~94k triangles at res 72. Walk (`pose=walk&freeze=1.2`) checked from 3/4 and the side: no
  clipping. The build passes; the unit tests pass except the `build time` timing test, which also fails without
  these changes on this machine.
- **Still differs from the sheet:**
  - the sheet's bob has more visible layered ends at the back
  - its neckline frill is a little more prominent
  - its fringe wisps are finer

## Natsu — pass 2 (KT: thinner legs; smaller eyes; hair closer to the sheet, no side bangs; her height so the dress looks longer; trace the front face: a little longer, the mouth lower under the eyes)

Sheet / pass 2: [`ref/natsu-pass2-vs-sheet.jpg`](ref/natsu-pass2-vs-sheet.jpg). Face, sheet against the render:
[`ref/natsu-pass2-face.jpg`](ref/natsu-pass2-face.jpg). Lineup: [`ref/natsu-hana-lineup.jpg`](ref/natsu-hana-lineup.jpg).

![Natsu pass 2 face](ref/natsu-pass2-face.jpg)

- **Face, traced from the sheet's front view**, measured against the eye spacing E (centre to centre):
  - eyes 0.48 E tall; brows 0.5 E above the eye line
  - mouth centre 0.5 E below the eye line, 0.46 E wide
  - chin 0.85 E below the eye line
  - Pass 1 had the template jaw (chin about 0.72 E down) and the mouth 0.42 E down.
  - Now her own jaw `[0, -.029, .012, .050, .034, .035, .018]` reaches lower to a soft round chin; the face decal
    covers down to `fy0 -.062`.
  - Mouth: `mouth .007` (was .003), `mouthW 1.34`, `mouthH 1.28`. Eyes: `eyeS 1.06` (was 1.2). Blush a little lower.
- **Hair:** the sheet's side-swept fringe, parted high on her left.
  - A broad lock sweeps across her right brow, its tip just above the brow and highest at its inner end.
  - A pointed centre lock hangs between the brows.
  - On her left the forehead shows in an arch up to the part.
  - The side bangs are gone: past the temples the hair goes over the ears and falls behind them as a bob to the
    shoulders (hem -.080, was -.064), flaring out at the ends (`fl .26`, `flBack .18`, was .12 / .08).
- **Height (KT: her height):** head top 0.51, level with hers in the lineup (both 374 px). The head is drawn at about
  her head size (`CAST_SCALE.natsu` 1.127, was 1.162). The extra height is in a longer torso and longer legs
  (`torso 1.19`, `leg 1.18`, was 1.04 / .91), so the bodice and skirt are longer. The hem sits just above the knee
  (`knY + .010`).
- **Legs:** thinner (`legR .86`, was 1.10); the socks follow.
- 21 draw calls, ~91k triangles. Walk checked: no clipping.
- Build and all 550 unit tests pass.

## Face tracing framework (KT: face shaping took the most retries; measure, then fit)

Use this for every new face, before showing KT anything. It replaces "look, nudge, re-render" with numbers. Natsu's
pass 3 below is the worked example.

**Units.** Measure everything in E, the distance between the eye centres, with rows counted in E below the eye line.
E survives any image size, crop or zoom, so a concept sheet, a studio render and the head SDF can be compared
directly.

**Tool:** `tools/face-trace.mjs` (node; uses `sharp`).

| step | command | what you get |
|---|---|---|
| 1. Trace the sheet's front face | `node tools/face-trace.mjs image <sheet.png> --seed x,y --seed x,y --out sheet.json` | face half-width at each row (-0.2 ... 1.0 E), chin depth, mouth centre / width / depth, eye height. Seeds: a few skin pixels (both cheeks, mid-forehead). The fill stops at ink, hair, eyes and ears, so the rows are the visible face edge. |
| 2. Fit the head shape without rendering | `node tools/face-trace.mjs model --cheek '[...]' --lumps '[[...]]' --eyeDx ...` | the same table from the head SDF (`src/art/chibi/headShape.js`, the shape the body mesh and face decal both use). A small coordinate search over the jaw and lump numbers against step 1 takes seconds. |
| 3. Check the real render | `node tools/face-trace.mjs image face-front.png --seed ... --out render.json` and `compare sheet.json render.json --svg overlay.svg` | row-by-row differences and an overlay drawing (sheet red, render blue). The studio face shot: `angle=0&ly=0.33&zoom=2.1&fov=12&level`. |
| 4. Fit the side too | `python3 tools/side-scan.py <png> <eyeX> <eyeY> <E px> <startX> 1` on the sheet and the render (outline scan: the front depth per row and the underside per depth, in E; the most reliable), `model ... --side` for the SDF | the side profile (how far each row sits behind the face front) and the jaw underside. A front-only fit can match the sheet from the front and still read wrong from the side and 3/4 (pass 4: a receding, jowly chin). Fit front and side together. If the side flood fill leaks into the neck, read the sheet's side values off a grid by hand. |

**The shape vocabulary** (head frame; all optional, defaults keep the template):

- **Jaw pair** `cheek [cx, cy, cz, rx, ry, rz, k, jh]`: two ellipsoids at ±cx. `jh` stretches them up for straight,
  full sides with a round bottom. Wider `cx` gives a broader, rounder chin. Lower `cy` and bigger `ry` give a longer face.
- **Lumps** `[[y, z, rx, ry, rz, k, lx]]`: soft pads. `lx` makes a mirrored pair, for example cheeks that come out a
  little halfway below the eyes.
- **Features** (`makeFace` `featOff`):
  - `mouth`: drop, head units; 0.0052 is 0.1 E at the template spacing
  - `mouthW`, `mouthH`: mouth width and depth
  - `eyeDx`: eye spacing
  - `eyeS`: eye size
  - `browDy`: brow height
- **Decal reach:** set `fy0` low enough for a long chin.
- **Body:** pass the same `cheek` / `lumps` in `cfg.body`, so the mesh and the face decal agree.

**Rules learned:**

1. Fit rows from about 0.2 E below the eyes down to the chin. Above that, the sideburns, the fringe and the ears set
   the visible edge, so shape the hair there, not the skull.
2. The render reads a little wider and lower than the SDF (ink and perspective; on Natsu about x1.07 wide and x1.03
   low). Measure the ratio once on a render of the current shape and fit the SDF to `sheet / ratio`.
3. Check the chin against the clothes. A collar or shoulder covering the chin reads as a short face (the trace shows a
   flat cut). Use `body.headUp` to show the sheet's neck, and give the height back in the legs.
4. Ears: trace where they sit (top, height, how far out past the face edge, in E). Sink their inner side into the
   cheek and turn their face forward if the sheet shows the inner line from the front.
5. A brand-new mesh that won't show up: check its bounding sphere (`computeBoundingSphere()` after building it) and
   any `//` comment left inside a one-line chain.
6. Check the underside from the side: it should run back nearly flat from the chin to the neck. If it sags lowest
   near the neck (a jowl), move the jaw pair forward (`cz` up) and make it shallower (`rz`, `jh` down).
7. Keep a clear chin-neck line. `body.headBlend` (default .012) is the smooth blend between head and neck; a small
   value (.003) keeps the chin's ink line. Then show a little neck with `headUp` / `neckY`, and keep any hair volume
   (the back of a bob) behind the neck, or it shades the underside of the chin.
8. The trace finds the eyes as the largest dark blobs. A liner that touches the eye merges into the blob and moves the
   eye centres (E) outward. Compare like with like: the sheet's liner is separate, so the render's should be too.
9. After the face matches, run the turnaround, the lineup height and the walk as usual.

## Natsu — pass 3 (KT: trace the face shape closely, not one smooth line: the cheeks come out a little halfway below the eyes; sideburns first; ears joined to the face with a slight C; a framework for future faces)

Sheet, front, 3/4 and side: [`ref/natsu-pass3-face.jpg`](ref/natsu-pass3-face.jpg). The trace overlay (sheet red, render
blue): [`ref/natsu-pass3-face-trace.png`](ref/natsu-pass3-face-trace.png). Turnaround and walk:
[`ref/natsu-pass3-turnaround.jpg`](ref/natsu-pass3-turnaround.jpg).

![Natsu pass 3 face](ref/natsu-pass3-face.jpg)

- **Framework:** `tools/face-trace.mjs` and the section above. The head SDF moved into `src/art/chibi/headShape.js`
  (plain JS), which `castFace.jsx` re-exports, so nothing else changed. A unit test keeps its eye and mouth constants
  in step with the face painter.
- **Sideburns:** from the temple the hair comes down beside the face, in front of the ear, to just below the ear's top
  (edge -.031). Over the ear it sits on the ear's top (-.021), and behind the ear the bob falls.
- **Ears:**
  - Traced on the sheet: the top is level with the bottom of the eyes, 0.49 E tall, standing 0.35 E out past the face.
  - Now centred at y -.0345 (was -.020), with the inner side sunk into the cheek, so the ear reads as one piece with
    the face.
  - The flat face is turned forward (`EAR_B .95`), so the front view sees into the ear.
  - A fine ink C opens toward the face, plus a rosier bowl. The C is its own mesh, drawn with the hair shader and no
    ink hull (the hull would thicken it).
- **Face shape** (rendered half-widths in E, sheet / pass 2 / pass 3):

| E below eyes | 0.2 | 0.3 | 0.4 | 0.5 | 0.6 | 0.7 | 0.8 | chin |
|---|---|---|---|---|---|---|---|---|
| sheet | .999 | .971 | .971 | .944 | .890 | .809 | .646 | .941 |
| pass 2 (SDF) | 1.046 | 1.008 | .958 | .885 | .786 | .645 | .420 | .866 |
| pass 3 (render) | 1.000 | .986 | .972 | .944 | .903 | .807 | .654 | .936 |

  - Pass 2 tapered into a V from the eyes down.
  - Now a slimmer mirrored jaw pair `[.0022, -.029, .012, .0474, .038, .035, .0066, .008]`, plus a pair of cheek pads
    `lumps [[-.040, .016, .0129, .017, .026, .0092, .034]]`. The sides stay full to halfway down, come out a little at
    the cheeks, then round into the chin.
  - `body.headUp .005` shows a short neck, so the collar no longer hides the chin. The legs gave the height back
    (`leg 1.13`), so her head top still matches hers (374 px in the lineup).
- **Mouth:** centre 0.598 E below the eyes (sheet 0.584), 0.448 E wide (sheet 0.448); `mouth .0117`, `mouthH 1.45`.
  Eyes 0.49 E tall (sheet 0.50).
- 22 draw calls (the ear C adds one), ~92k triangles. Walk checked. The build and the unit tests pass.

## Natsu — pass 4 (KT: from the side and 3/4 the face looked odd; a rounder chin flowing from the jaw and clearly apart from the neck; a much smaller white highlight in the eyes; the black liner separate from the eye and running further down around it)

Front, 3/4 and side: [`ref/natsu-pass4-face.jpg`](ref/natsu-pass4-face.jpg). Eyes:
[`ref/natsu-pass4-eyes.jpg`](ref/natsu-pass4-eyes.jpg). Trace overlay (sheet red, render blue):
[`ref/natsu-pass4-face-trace.png`](ref/natsu-pass4-face-trace.png). Turnaround:
[`ref/natsu-pass4-turnaround.jpg`](ref/natsu-pass4-turnaround.jpg).

![Natsu pass 4 face](ref/natsu-pass4-face.jpg)

- **Why it looked odd:** pass 3 was fitted from the front only. From the side its chin receded and the underside sagged
  lowest near the neck (a jowl), and the head blended smoothly into the neck with no line under the chin.
- **Framework:** a `side` mode in `tools/face-trace.mjs` (and `model --side`), and a joint front + side fit. New rules
  6-8 in the framework section.
- **Jaw:** the pair now sits further forward and higher, and is shallower:
  - `cheek [.0052, -.034, .0194, .0397, .0343, .034, .0017, .005]`
  - `lumps [[-.0387, .0142, .0129, .018, .0255, .0108, .034]]`
  - From the side the chin comes forward and round, and the underside runs back nearly flat to the neck.
- **Neck:**
  - `body.headBlend .003` (a new optional hook in `GhibliPerson.jsx`; the default .012 keeps everyone else
    unchanged), so the chin keeps its ink line.
  - `headUp .016` and `neckY -.003` show a short neck. The neck frill moved onto the neckline.
  - The bob's back volume moved back behind the neck; its front had been shading under the chin.
  - The legs gave the height back (`leg 1.03`). The lineup head top matches hers (375 px each).
- **Eyes** (new optional `featOff` fields in `castFace.jsx`; the defaults keep every other face the same):
  - `glint .48`: a much smaller white highlight.
  - `linerGap .07`: the liner is lifted off the eye with a thin skin gap.
  - `linerDown .32`: the liner runs further down the outside of the eye.
- **Front trace** (rendered, in E; sheet / pass 4):
  - Rows 0.2-0.8: within 0.02 E of the sheet.
  - The chin is rounder and sits 0.05 E lower (0.99 vs 0.94). The rounder bottom is the change KT asked for.
  - Mouth 0.61 E below the eyes (sheet 0.58), 0.47 E wide (sheet 0.45).
- The build passes. The unit tests pass, except the existing timing test, which is flaky under load.


## Natsu — pass 5 (KT: the liner runs too far below the eyes; round its sharp tip; the white should touch the iris and the liner)

Pass 4 (top) and pass 5 (bottom): [`ref/natsu-pass5-eyes.jpg`](ref/natsu-pass5-eyes.jpg).

![Natsu eyes pass 4 vs pass 5](ref/natsu-pass5-eyes.jpg)

- The liner now sits right on the white, with no skin gap (`linerGap .07` → `.001`; any non-zero value keeps the
  separate-stroke style).
- It stops around the middle of the eye's outer side instead of reaching the bottom (`linerDown .32` → `.06`).
- Both ends are round: the separate-stroke liner now thins with a circular profile (`cap()` in the face shader) instead
  of a short ramp, which had left a sharp hook at the inner tip. Faces without `linerGap` are unchanged.

## Natsu — pass 6 (KT: from the side, nose to chin looks totally off)

Sheet, pass 5 and pass 6 from the side: [`ref/natsu-pass6-side.jpg`](ref/natsu-pass6-side.jpg). Front, 3/4 and side:
[`ref/natsu-pass6-face.jpg`](ref/natsu-pass6-face.jpg).

![Natsu side, sheet vs pass 5 vs pass 6](ref/natsu-pass6-side.jpg)

- **Cause:** pass 4's side targets were read off the sheet by hand, and had the lower face receding behind the eye
  line. A pixel scan of the sheet's outline (`tools/side-scan.py`) shows the opposite: the cheek, mouth and chin sit
  about 0.1 E in front of the eye-line front from 0.3 to 0.7 E below the eyes, then a compact chin turns under at about
  0.95 E. Pass 5 started receding at 0.5 E in one big arc, which read as a round ball.
- **Lesson** (framework): measure side profiles from the outline pixels, never by eye. The render also hangs about
  0.07 E lower under the chin than the SDF (the ink and perspective), so aim the SDF underside that much higher.
- **Shape:**
  - The mid-face (the nose bump in profile) moves down .009 and forward .0024 (Natsu's own copy; the template is
    unchanged).
  - A centre pad `[-.0515, .032, .02, .0142, .0197, .008]` fills the mouth-chin front.
  - The jaw pair is now `[.0076, -.032, .021, .0395, .0348, .0317, .0038, .0025]`, and the cheek pads are a touch
    higher (y -.0374).
- **Rendered side vs sheet** (E):
  - From 0.4 to 0.8 E below the eyes, the front is within 0.04 E of the sheet.
  - The underside is within 0.03 E.
  - The mouth corner now shows at the profile edge, as on the sheet.
- **Front trace:** rows 0.2-0.8 within 0.03 E of the sheet; the chin is 0.03 E lower.
- **Still different** (suggested next steps):
  - The blush sits on the profile edge, which makes the cheek read puffy; on the sheet it sits about 0.5 E further
    back.
  - The eye reads wider from the side than the sheet's narrow oval.


## Natsu — pass 7 ladder (KT: the lower face is too far forward, the mouth bulges out downwards from the side; move the bulge up and reduce it step by step)

[`ref/natsu-pass7-ladder.jpg`](ref/natsu-pass7-ladder.jpg): pass 6, then steps 1-4 (top: side, bottom: 3/4). Each step
raises the mouth-chin pad .0015 and pulls it back .0015, and raises the mid-face .0012. Preview any step in the studio
with `&bstep=N`. Awaiting KT's pick; the knob is removed once a step is chosen.

![Natsu bulge ladder](ref/natsu-pass7-ladder.jpg)

**KT picked step 4** (pass 7, now baked in: the pad `[-.0455, .026, ...]`, the mid-face down .0044 and forward .0008).

## Natsu — pass 8 ladder (KT: the lowest point of the face from the side is too sharp; smooth it upwards)

[`ref/natsu-pass8-chin-ladder.jpg`](ref/natsu-pass8-chin-ladder.jpg): pass 7, then chin steps 1-4 (top: side, bottom:
3/4).

- **Cause:** the jaw pair blended into the rest of the head with a tiny blend radius (k .0038). Where the front of the
  chin turned under, that left a tight corner.
- **Each step:**
  - softens that blend (k +.003)
  - lifts the jaw .0006 and shortens it .0006
  - moves it back .0004
  
  So the corner becomes a rounder arc that sits a little higher.
- **Rejected first try:** trimming the jaw's depth so the underside curved up toward the neck. That was the wrong
  spot: KT meant the lowest point at the front.
- KT picked chin step 4 (front view check: [`ref/natsu-pass8-chin-front.jpg`](ref/natsu-pass8-chin-front.jpg)); the
  knob is removed. Jaw now `[.0076, -.0296, .0194, .0395, .0324, .0317, .0158, .0025]`.
- With it, KT asked for the nose a little lower and the mouth a little higher: `featOff.nose .0010 → .0022`,
  `mouth .0117 → .0102`. Result, front / 3/4 / side: [`ref/natsu-pass8-face.jpg`](ref/natsu-pass8-face.jpg).

![Natsu chin ladder](ref/natsu-pass8-chin-ladder.jpg)

## Natsu — pass 9 ladder (KT: continue a few steps for the nose down and the mouth up)

[`ref/natsu-pass9-nose-mouth-ladder.jpg`](ref/natsu-pass9-nose-mouth-ladder.jpg): pass 8, then steps 1-4 (front).
Each step moves the nose .0012 lower and the mouth .0015 higher. Preview a step with `&fstep=N`; the knob goes once
KT picks.

![Natsu nose and mouth ladder](ref/natsu-pass9-nose-mouth-ladder.jpg)

**KT picked step 2** (pass 9, baked in): `featOff.nose .0046`, `mouth .0072`.

## Natsu — pass 10 ladder (KT: reduce the face width overall, a few steps)

[`ref/natsu-pass10-width-ladder.jpg`](ref/natsu-pass10-width-ladder.jpg): pass 9, then steps 1-4 (top: front, bottom:
3/4).

- **Each step** narrows the whole head 2.5% sideways, keeping proportions: the skull (`headS` x), the jaw pair and the
  cheek and chin pads, the hair shell (`RH` x), the ears' position and the eye spacing.
- **Not changed:** height and depth. At step 4 the blush starts to tuck behind the hair edge in 3/4.
- Preview a step with `&wstep=N`; the knob goes once KT picks.

![Natsu face width ladder](ref/natsu-pass10-width-ladder.jpg)

**KT picked width step 3** (pass 10, baked in: `WS .925`).

## Natsu — pass 11 ladder (KT: refine her hair further)

[`ref/natsu-pass11-hair-ladder.jpg`](ref/natsu-pass11-hair-ladder.jpg): the sheet, pass 10, then steps 1-4 (front, 3/4,
side, back).

- **Compared with the sheet**, the bob was:
  - too short (ending at the chin; the sheet's falls to the neck and shoulders)
  - round, tucking under (the sheet is an A-line, straight down the sides and flaring out at the ends)
  - ball-shaped at the back
- **The ladder goes evenly from pass 10 to:**
  - the back hem lower (`baseY` -.080 → -.095), starting its drop sooner behind the ears
  - less tuck (.95 → .6)
  - more flare (`fl` .26 → .36, `flBack` .18 → .30)
  - straighter hang (.42 → .15)
  - the back-volume ball lower and longer
- **Not yet done:** the sheet's separated end clumps and highlight dashes.
- **Rejected by KT:** the length was already right; KT meant the details (the fringe through to the back hair). The
  knob is removed and the shape is back to pass 10.

![Natsu hair ladder](ref/natsu-pass11-hair-ladder.jpg)

## Natsu — pass 12 (KT: the length is good; refine the hair details, from the fringe to the back)

Sheet, pass 10 and pass 12 (front, 3/4, side, back): [`ref/natsu-pass12-hair.jpg`](ref/natsu-pass12-hair.jpg).

![Natsu hair pass 12](ref/natsu-pass12-hair.jpg)

- **Fringe:**
  - The broad swept lock is split into two thinner pointed locks, with a small V of forehead between them. The outer
    one runs longer, its tip near the eye's top.
  - The pointed centre lock is kept, and the open forehead arch up to the part.
  - A first try split it into four even locks; it read as a straight-cut bowl fringe and lost the sweep.
- **Highlights:** the smooth band is broken into soft dashes round the crown, as on the sheet. New opt-in
  `makeHairMat(..., dashes)`; Natsu uses 22.
- **Strands:** lock grooves are on, and run round the back too. New opt-in `helmetGeo({ grooveAll })`.
- **Back hem:** a row of shallow clumps with notches between them, at the same length (8 locks behind the ears, tip
  -.0835, rise .0105). The back-volume ball is raised a little (y -.027, ry .050) so its bottom no longer hides the
  notches.
- All new options default off; her and the other characters are unchanged.
- **Still lighter than the sheet:** the strand lines inside the hair and the clump separation at the sides.

## Natsu — pass 13 (side-parted bob)

![Golden turnaround and six character studio views](ref/natsu-pass13-hair.jpg)

Natsu's draft builds the fringe and back as a single surface. The forehead opens at her left part, with the longer sweep over her right brow. Behind the ears, the lower locks widen before turning inward at the neckline. Each lock has its own width, and the grooves fade toward the crown. The hair uses a thinner outline to keep the short fringe tips legible.

Review in the character studio with `?view=charstudio&dev=chibi-drafts&char=natsu&still`.

### Oharu studio draft

The fishmonger uses Sachi’s adult dress block and projected apron panels, with the shared brown-eye painter and Shizuka’s tapered outer liner. Her slate kerchief folds over a centered chestnut bun. The basket pose reaches both arms to the handle on the hip-mounted catch basket. Review her at `/farmerstudio.html?only=oharu`, adding `&basket` for the carry pose.

In the neckline review, the ribbon sits .008 lower and the head .008 higher, with the sleeve length scaled by 1.13 and the arm by 1.07. Her upper lids rest at .79 opening and the catchlight radius uses .57 glint. The studio basket pose uses the revised arm dimensions for its two hand targets.

The dress review rounds the blue skirt below the waist and gives the ivory apron a narrower wrap and curved lower edge. Oharu’s swept fringe is backed by an asymmetric lock in the hair shell for oblique views. The head lift is now .004, the sleeve length scale is 1.30, and the eye catchlight sits .04 iris radii above the iris center.

The narrower-flare review tapers the side width progressively from the waist to the hem. Both the skirt and apron use the same reduced fullness so the apron follows the curve of the blue dress.

### Oharu at the fish stall

Oharu measures 0.54 units from sole to kerchief. Her morning starts on shore at the root of Gonta’s pier. Once both spouses arrive, Gonta offers the basket, Oharu steadies it, and they nod before she carries it to her fish stall. During the day she straightens a fish and wipes her hand on her apron between long rests. Hana, Sachi and Tanabe stop at the counter during their respective rounds. A new visitor receives a small nod and an open-palm welcome. Every third evening Gonta visits for a second delivery before she packs up and returns to the harbour. Review with `/farmerstudio.html?only=oharu&act=fishReceive&dur=4`, or choose `fishWelcome` or `fishStraighten`.

### Windmill family

Genji and Suzu use the shared character skeleton and face shader in
`src/art/chibi/ChibiMillFamily.jsx`. Keep Genji’s smile behind the moustache.
Suzu uses the existing `miller girl` save key. The shared clock in
`src/npc/millFamily.js` waits for both walkers before starting a paired action.

For the bench, check a front and three-quarter view at 0.52 and 6.9 seconds
into the rest. Suzu swings her feet and then leans towards Genji. The apron,
pocket, edging and skirt follow one seated deformation in `millPose.js`.
Only deform each actor’s cloned geometry. The standing mesh is the rest pose.

Use `Genji-and-Suzu-Smiles.jpg` and `Genji-Back-Hair.jpg` for the approved
appearance. The models were matched visually from the surviving interactive
build and renders. The original final model source was unavailable. Keep the
gentle brows, outer eye corners and low rounded cap. Genji's smile is hidden
under the moustache. Suzu’s waist is 0.034 above the belly, her hem 0.018
above the knee. Both poses use the same pattern dimensions.

Compare the shared actions with `Mill-Family-Refined.mp4` at 15 fps.
The packing cycle starts at frame 24 and repeats twice in the game. Check
the stamp against the packet at 1.2 seconds into each cycle. The flour
joke starts at frame 84, the sack exchange at 189, the pinwheel at 279 and
the bench at 365. Keep the shared clock running only when both actors are
ready. Verify the pinwheel clears both faces during the bend.

### Harbour pair approved for modelling

Use Mina Pass 6 with the rightmost eye study and Kenta Pass 5, right column. Keep Mina’s continuous hair shell, low outer lashes and subtle blush. Keep Kenta’s rounded brim, wider chin base and fitted Henley neckline. Brass spyglass and rope are separate models in ChibiHarbour.jsx. Preview either at /farmerstudio.html?only=mina&still&face=happy or use only=kenta. Add &prop to review their accessories.

## Jiro and Aiko · approved studio designs

Use the right column of Jiro 5D and Aiko 4. Keep Jiro's round cheeks, fine separate lids, folded polo collar and low spherical straw crown. Keep Aiko's side part, layered curls, coral bow, cardigan trim and pleats. Preview at /farmerstudio.html?only=jiro&still&face=happy or use only=aiko. Add &gear for the fishing rod and parasol. The game preview uses ?lakesideDrafts.

## Granny Ume · approved studio design

Use the right column of Granny Ume Pass 4. Keep the full cheeks, projected chin, curved smiling eyelids, silver temple hair and continuous red scarf covering the bun. Preview at /farmerstudio.html?only=ume&still&face=happy and add &gear for the cane. The game preview uses ?pathDrafts.

## Sota and Ren · approved studio designs

Use the right columns of Sota Pass 7 and Ren Pass 7. Sota uses his Pass 4 face, fringe and original full cap with the Pass 1 shorts. Ren has a wider head, wide-set round glasses, taller eyes and upturned smile. The ball and bread basket they first carried all day are now two of many things they hold: see [the daybook](daybook.md) for the poses and sizes KT picked, and Sota's closed smile. Preview at /farmerstudio.html?only=sota&still&face=happy or use only=ren. Add &gear for the props. In-game previews use ?pathDrafts.

## Pass 4 pilot

See [Studio 04](cozy-chibi-framework.md#studio-04--skin-hair-ink-clothing-and-props) for the six-villager finish study. Keep the approved model as the comparison baseline. No change to the player template or the remaining villagers.

### Player update • 14 December 2026

The current player uses [approved B](cozy-chibi-framework.md#player-fitting--14-december-2026--approved-b) with fitted rolls. Preserve the two fringe locks, fuller bun, eye spacing, scarf and satchel of B. Roll radii are 0.027825 on the sleeve and 0.0236 on the trousers before rig scaling.
