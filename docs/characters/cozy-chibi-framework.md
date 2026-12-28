# Tiny Planet · Cozy Chibi

[Six-phase workflow for new characters and migrations](six-phase-guide.md)

## Phase 1 · Body study and production guide

**Phase 1 approved for studio use.** Use the approved 24-villager sheets as the reference for identity and standing scale. The selected versions in the table are locked. The other settings remain available for comparison. The game still uses its existing bodies and animations.

### What stays individual

Use the player as the reference for rounded shapes, warm ink, cel shading and gentle movement. Give each villager their own head, expression range, hair volume, skin tone, stance, colours, outfit and work tools. Share construction methods. For example, a cardigan and a polo can use the same elbow and wrist measurements while having completely different silhouettes.

For each villager, keep two measurements separate. Standing height runs from the supporting sole to the highest visible point, including hats and hair. Anatomical head height runs from chin to skull, excluding accessories. A taller cap should never shrink a child's torso. Measure both at a neutral pose, with the same orthographic camera, no handheld props above the head and hair at rest.

### Trial profiles

A interpolates halfway from the baseline toward B. Both drafts use the same correction for how Jiro's hand follows his forearm. The numbers below are local rig targets for B. Width changes apply to the chest radius, reach to the combined upper arm and forearm, and angle to each arm from vertical. Clothing and the existing scale transforms affect the visible result.

| Villager | Height in lineup | Profile | Chest | Reach | Angle | Approved version |
|---|---:|---|---:|---:|---:|---|
| Ren | 0.589 | Slender | +7.5% | +0.5% | 14.6° | A keeps his hands near the trouser seams. |
| Mina | 0.530 | Youth | +3.5% | +2.5% | 15.5° | A shows the palms below the cuffs with room beside the pleats. |
| Sota | 0.448 | Small child | Same | +3.5% | 20.6° | B brings his hands closer to the shorts. |
| Jiro | 0.568 | Sturdy | Same | +8.5% | 25.8° | A allows the hand to swing past the hip without a wide stance. |
| Shizuka | 0.623 | Slender, kimono | Same | Same | Original | Baseline preserves her delicate fan grip. A and B change only the hands. |
| Granny Ume | 0.483 | Elder | Same | +3% | 19.5° | A keeps the hand visible below the cuff. Check the cane before adoption. |

The six samples cover five profiles. Add an older-child profile around Yui and a medium-build adult profile around Tetsuo after this review. Select profiles by silhouette and reach. Keep age, temperament and outfit as independent choices.

### Construction from the inside out

1. **Feet and legs.** Set the sole plane first. Place ankles, knees and hips from the body specification. Keep the toe slightly rounded and the sole edge visible. Give each shoe a consistent contact point. A boot can be taller without lifting the foot. Check foot placement at heel strike, passing and toe-off.
2. **Torso and neck.** Build a continuous curve from neck to shoulder, chest, waist and pelvis. Keep the collar attached around the neck and the belt attached to the pelvis. Preserve the character's original belly and posture. Use shoulder placement and chest width independently so a broader shirt does not force a larger head.
3. **Arms.** Use shoulder, elbow, wrist and palm centres from the rig. The full trial uses upper arm, elbow and wrist radii at 100%, 89% and 72% of the upper arm radius, before any garment volume. Set the resting angle after fitting the outfit. An arm may touch an apron in projection but should separate cleanly when raised.
4. **Hands.** Keep a rounded palm, grouped fingers and one small thumb. The proposed palm is 1.20–1.24 times the wrist width in local space. The existing body generator multiplies hand size by foot size. Divide that factor out when determining the palm so changing footwear does not resize the hand. Use the wrist-to-palm direction for grip orientation. Keep the hand skin mask separate from attachment weights.
5. **Clothing.** Fit inner garment, outer garment, functional layer and trim in that order. Use the actual body landmarks for each piece. Short sleeves follow the upper arm. Long sleeves span the elbow and end at wrist-relative cuffs. A kimono uses a hanging panel and sleeve-gather target. Pleats, hems, pockets, embroidery and the outline deform with their parent garment. A seated skirt bends over the thighs while the back remains anchored at the waist.
6. **Readability.** Use the shared cel materials and warm brown outer ink. Give seams and trim less contrast than silhouettes. At gameplay distance, preserve the outline of the hand against the garment and the shoe against the ground. Check pale skin against ivory shirts, dark hair against navy collars and overlapping dark sleeves. Allow different face layouts to share a drawing style while keeping separate cached textures.

### How the studio works

Open `/bodystudio.html?still&face=happy` on the development server. Choose a villager, baseline or trial, angle and optional walking pose. The walking pose fixes the gait phase at 1.2 radians. It is a contact check at one instant. A full cycle still needs review. Use the front, 35°, side and rear controls to inspect intersections.

The studio reads the original model definitions and garment builders. `src/characters/rig/bodyProfiles.js` stores the prior review transforms separately from the trial. `studyBody` creates an adjusted specification for the rig and garment builder without mutating the original. The fixed standing transforms are for reproducing the previous studio sheets only. Before using them in gameplay, resolve them into native body and attachment dimensions, then validate animated poses. In particular, nonuniform parent scale can distort a rotating head.

For repeatable comparisons, use a 500 × 760 render at one pixel per 0.001 game unit. Keep the head, pose, expression and camera fixed within each row. The new neutral renders measure the same height at all three steps for each character. Ren measures 590 pixels against 589 in the archived sheet. The other five match the archived front heights exactly.

To reproduce the comparison, run `npm run dev` and then `node tools/body-study.mjs /tmp/tiny-planet-study` from the project root with Playwright Chromium available. Set `PW_CHROMIUM` to an installed Chromium executable if needed. The output contains 54 PNGs and one metrics file. Use the same camera and shadow settings when comparing costs. The visible meshes include the original garments and the fan.

| Sample | Draw calls in all three versions | Baseline triangles | A | B |
|---|---:|---:|---:|---:|
| Ren | 20 | 125,054 | 125,134 | 125,150 |
| Mina | 24 | 123,390 | 123,262 | 123,198 |
| Sota | 18 | 129,894 | 129,814 | 129,718 |
| Jiro | 16 | 100,366 | 100,654 | 100,878 |
| Shizuka | 18 | 56,152 | 56,232 | 56,248 |
| Granny Ume | 12 | 79,406 | 79,390 | 79,326 |

The prototypes add no draw calls. Mina already uses two more than the approximate 22-call guideline. Investigate merging compatible garment details before adding more passes. These figures measure one visible model in the studio. They do not predict village frame rate or mobile performance.

### Shared motion contract for the next phases

| Responsibility | Shared code | Per-character input |
|---|---|---|
| Dimensions and anchors | Character rig and body spec | Profile, fitted measurements, grip offsets |
| Movement | Existing gait, motion profiles and procedural life layer | Cadence, energy, posture, gaze and idle choices |
| Actions | Shared poses with a list of occupied body parts | Handedness, gesture range and timing |
| Contact | Existing hand reach helper, foot placement and seat targets | Prop grip positions, sleeve and skirt clearance |
| Secondary motion | Springs and garment deformation | Hair length, cloth stiffness and accessory anchors |
| Routine | Village schedule and interaction selection | Workplace, visitors and signature activities |

An action should request a target and the body parts it needs. A basket in the left hand reserves that arm. A greeting can use the right hand and face while the legs keep walking. A two-handed tray reserves both arms, so a greeting becomes a nod. Apply gaze and idle movement before final grip correction. Keep the target in a consistent coordinate space. If the target is beyond reach, lean, step or decline the action. Never stretch the limb to reach it.

Reuse the existing character action and life hooks. Reuse the cart grip helper for reaching and the mill family's seated cloth behaviour as the starting point for draping. Keep one owner for each limb during a contact. Blend out of a gesture before releasing its prop. Choose reactions and signature moments through profiles. Keep new per-frame allocations, extra material passes and duplicate pose loops out of the shared path.

### Review before migration

- Compare both sides of the body and inspect clean transitions at the collar, armpit, elbow, cuff, hand, hip and shoe.
- Review idle, walk and turn, wave, bow, sit and stand, pickup, two-hand carry and tea drinking. Check the entire motion from the game camera, front, side and rear. Test one occupied hand and both occupied hands.
- Verify Ren's basket, Mina's telescope, Sota's ball, Jiro's fishing rod, Shizuka's fan and teapot, and Ume's cane with their actual grip points. Test posture and foot contact independently of prop contact.
- Compare real mobile and desktop views at near and far distances. Track draw calls and triangle counts separately. Profile only active contacts. Preserve reduced-motion behaviour.
- Keep the selected visual adjustments in data and record any deliberate exceptions. Adopt a profile across the cast only after the representative cases pass review.

### Project references

- Approved front and three-quarter sheets from the 24-villager studio review
- Existing guides in `docs/characters/chibi-character-design.md` and `chibi-animation-guide.md`
- Rig in `src/GhibliPerson.jsx` and shared helpers in `src/art/chibi/`
- Study entry point in `studios/body.jsx` and tests in `tests/unit/body-study.test.mjs`

## Phase 2 · Sleeve and hand study

**Approved for the studio.** The chosen trims are now the defaults. In the body studio, leave the fit on Approved and switch the sleeve selector. Previous uses the Phase 1 selections. A and B use the same fitted sleeve dimensions with fine or bolder edging and two degrees of thumb definition. Shizuka keeps the original hand and fan. Her edging follows the existing kimono fold.

### How to fit a garment

1. Supply one cut per outfit. For a short sleeve set the fraction of shoulder-to-elbow length, opening radius relative to upper-arm radius, optional flare angle and trim colour. The construction includes a rounded shoulder and a return on the inner edge. Keep the exposed forearm skin-coloured beneath the opening.
2. For a long sleeve, measure elbow to wrist including the forward offset. Anchor the whole lower sleeve to the forearm. Size the cuff from the wrist and merge its stripe into the same colour batch. This gives Mina one batch per forearm instead of separate cuff and fabric batches.
3. For a loose hanging garment, derive edging from the garment's own draped surface. Do not fit a rigid wrist cylinder across the hanging fold. Preserve the pouring hand's sleeve-gather target.
4. Keep the thumb on the palm and let the hand follow the forearm when the hip moves past it. Scale the thumb centre and radii from the existing hand rather than from a fixed distance. Check the hand from both sides and while walking. Grasping poses and prop-specific offsets are separate motion work.
5. Use a small fabric overlap at the waist. Mina's blouse colour ends at the top of her pleats, including at an oblique angle. Check the skirt again when she sits.

| Villager | Previous calls | Draft calls | Approved edging | What to inspect |
|---|---:|---:|---|---|
| Ren | 20 | 20 | A | Short sleeve slope and fine seam against the light shirt |
| Mina | 24 | 20 | B | Sailor stripe, wrist contact and pleated waistband |
| Sota | 18 | 18 | B | Contrast against yellow and space between hand and shorts |
| Jiro | 16 | 16 | A | Skin below the polo and hand clearance past the hip |
| Shizuka | 18 | 18 | A | Inner and outer edges of the floating sleeve |
| Granny Ume | 12 | 12 | A | Soft gathering between forearm and cuff |

These counts are for individual studio models. The two trims are alternatives. They do not run at once. The standard sleeves reduce geometry in these samples. Shizuka's separate shape adds 512 triangles to her existing batch.

Run `node tools/body-study.mjs /tmp/tiny-planet-wardrobe http://localhost:5190 clothing` with the development server running. The clothing capture includes front, 35°, walking pose, side and back for each of three variants. Check the sleeve silhouettes, trim, hand contact, draw calls and triangle counts. The walking pose isolates clothing changes. Follow the walking style table in `chibi-animation-guide.md` when reviewing full motion. Keep timing and personal gestures separate from garment dimensions.

## Studio 03 · Tailoring and grips (approved)

The studio opens with cut B and grip A for Ren and Mina, cut A and grip B for Sota and Shizuka, and cut A and grip A for Jiro and Ume. Keep the alternate grips for action poses. Gameplay integration is pending.

Run `node tools/body-study.mjs /tmp/tailoring http://localhost:5190 tailoring` against the development server. The baseline uses the locked body and sleeve choices. Compare A (half adjustment) and B (full adjustment) at rest, at 35° and mid-step. Inspect each grip at both angles with the same cut.

- Preserve head transforms and vertical landmarks. Adjust chest width and belly depth separately. Retain Shizuka's kimono silhouette.
- Attach waist trim to the hips, short hems to thighs, trouser cuffs to shins and shoe details to feet. Keep Ren's close-set shoes independent below the ankle so the opposite foot cannot stretch the inner edge mid-step.
- Place grip targets in prop coordinates. Reuse the arm solver on both sides of a basket, telescope or ball. Shizuka keeps the fan on her existing rig. These are static targets. The cane still needs a ground contact phase before Ume can lean on it in motion.
- Keep cuts independent from holds. A low hold and a raised hold can become different actions. Test the transition and the seated hem before enabling a combination in game.
- The independent detail batches cost 3–5 extra calls per studio figure. Merge with existing bone batches and recheck scene budgets before rollout.

## Studio 04 · Skin, hair, ink, clothing and props

The pilot covers Ren, Mina, Sota, Jiro, Shizuka and Granny Ume. Keep their approved rigs, hair geometry, skin colours, gaze and expressions. For the studio, choose Pass 3 for the original, A for half strength or B for the approved full finish. Run `node tools/body-study.mjs /tmp/tiny-planet-surfaces http://localhost:5190 surface` with the development server running. It captures the selected grips from four directions and a free-hand mid-step view at 600 × 912.

- Use one moving catchlight at 0.68 of the eye template's highlight scale. Blend liner weight toward 0.88 while keeping lash direction, folds, glasses, eyelid gaps, iris dimensions and closed lids. Leave the individual iris colours intact under a warm lower gradient.
- Set cheek falloff from the centre to 1.17 times the existing radius, with the outer edge fading to zero. Multiply by the character's existing blush strength and keep its expression channel live. Preserve the base complexion and soften the light transition at the jaw and arms.
- Use warm brown ink (#452c26). At unit studio scale, full-strength line widths are 0.00265 for the body, 0.00188 for hair, 0.00178 for garments and 0.00146 for props. Compensate for the outer model scale and preserve the existing crease, head and viewing-distance controls.
- Apply directional fibre highlights to the dark hair colours in the six pilot head batches. Preserve the hand-built locks and existing part lines. Check new palettes before extending the luminance mask to pale hair or dark hats. Keep the matte folds, stitched hems and layered cuffs. Held items get a small directional highlight.
- Mount the finish after attaching all clothes and props. Pass the eye settings to the face factory at mount time. Keep lighting uniforms shared and restore cached materials on unmount. Geometry, skeleton and animation stay shared across the comparisons.

The studio finish is opt-in. Inspect movement, sleeve contact, prop visibility and cost in the next passes. The added geometry from Studio 03 still needs batching.

## Studio 4.5 · Approved shared outlines

The default is finish B with ink B and distance adjustment enabled. This is the shared standard for all six pilots and future migrations. Use `?ink=original&adaptive=0` for the previous finish. The studio keeps the four strengths independent of the optional distance checkbox. Capture with `node tools/body-study.mjs /tmp/ink http://localhost:5190 outline`. It renders the same frame four times, with no intervening pose update, in front, three-quarter and mid-step views.

| Option | Body | Head and props | Hair and clothes |
|---|---:|---:|---:|
| Original Pass 4 B | — | — | — |
| A | +15% | +12% | +18% |
| B | +25% | +20% | +30% |
| C | +40% | +32% | +48% |

These increases apply at the silhouette and taper away on less oblique surfaces. Preserve the approved head attenuation, crease suppression and warm brown line colour. Hair includes headwear in the current merged batches. Outlined overlaps such as cuffs can change slightly. Do not enlarge the painted eye, mouth, strand or seam details.

The usual 0.6 pixel cutoff uses the base width before vertex expansion. That can erase entire outlines when moving the follow camera back. For the enabled study variants, keep strokes to 0.22 projected pixels after weighting. The optional distance treatment estimates width from the projection and CSS viewport height and raises thin edges toward 0.92 pixels on the body, 0.74 on the head, 0.85 on hair, 0.76 on clothes and 0.55 on props. Limit the total scale to 2.35 times the base. This is a soft target. The existing crease and head controls still apply. Only restore a skinned layer previously disabled by the study.

In the six individual perspective tests (36° vertical field, 640 pixels tall, 1× pixel ratio, camera at (0, 1.05, 2.1), then 1.6 units farther back), B retained 0–4 additional draws per villager at the first distance and 6–9 more at the second. The extra cost comes from retaining previously culled geometry. Before rollout, profile a populated square on mobile and check the cutoff through continuous zoom. Consider simplifying distant outline meshes separately from the colour geometry.

## Studio 05 · Walking styles

See the Stage 5 section in `chibi-animation-guide.md` for the six studio pilots. Open `/bodystudio.html?motion=B&angle=-35` and compare Walk A and Walk B with the previous walk. The motion selector is independent from the approved finish, outfit and outline settings. Approved walks use A for Ren and B for Mina, Sota, Jiro, Shizuka and Ume.

## Stage 6 · Six-villager village preview

Use `?enter&nosave&out&at=village&t=day&villagerPilot` for the normal camera. To visit a particular character use `?enter&nosave&out&at=npc&npc=angler&t=day&villagerPilot` with the relevant key below. Without the preview flag, the existing game cast and routes remain active. The preview replaces the existing models in their own walkers. It does not create a separate set of NPCs.

| Villager | NPC key | Home or routine | Walk | Draw calls before → after trim batching |
|---|---|---|---|---|
| Ren | tall teen | [Daybook](daybook.md) | A | 27 → 23 |
| Mina | sailor girl | Harbour | B | 25 → 23 |
| Sota | cap boy | [Daybook](daybook.md) | B | 25 → 21 |
| Jiro | angler | Fishing dock | B | 23 → 19 |
| Shizuka | yukata lady | Tea house | B | 21 → 19 |
| Granny Ume | old lady | Path loop | B | 17 → 15 |

These are isolated, single-actor studio renders with a held item at 500 × 760. They include both colour and outline passes. Each row has the same triangle count before and after. Compare the default with `&looseTrim` in the body studio. The combined trims use the body skeleton with one bone index per vertex. Keep the target's rest transform when merging a new part. Use the existing shared vertex-colour material. The detailed skinned meshes have a conservative animated bounding sphere for the six tested rigs. Check reach again before fitting a larger actor. A rod or other rigid accessory has its own bounds.

Use `src/characters/rig/Pilot.jsx` as the single construction path in the experiment. The game imports it lazily. In game it builds only the approved grip and takes the Walker state. In the studio it exposes the A/B options. The pilots still use the approved studio scale corrections. Before expanding to the rest of the village, check rotated heads and convert nonuniform transforms to native dimensions where required. Leave character-specific actions and schedules with their existing owners.

### Validation

Run `npm run audit:footprints -- --villager-pilot` against a server at BASE_URL to exercise the pilot routes. Check the day and night dock stance, greetings, daytime tea service, cane contact and an interrupted step. Watch the camera zoom from a close conversation to a wide village view and check the startup and scene budgets separately. The six-person preview remains opt-in pending visual and performance review.

### Stage 6 measurements and remaining checks

The desktop pilot keeps the full studio resolution. The mobile preview uses the existing 40-sample character resolution. A trial of switching to that mesh below 130 CSS pixels saved no triangles at the square in the comparison frame, so the additional bake was removed. With the preview enabled, all walker bodies and their outline layers use conservative frustum bounds. Rigid props remain independent. At 1.45× camera zoom this saved two draws and 14,056 triangles. At normal zoom it made no difference.

At 960 × 640 the standard square camera produced 602 draws and 2,522,458 triangles in the sampled preview render. The desktop village baseline cap is 2,400,000 triangles. With the configured 5% tolerance the ceiling is 2,520,000. At 390 × 844 the earlier mobile pilot sample produced 335 draws and 1,300,720 triangles. These counts come from individual scene renders with the camera held steady. They do not establish a frame rate on a physical phone or replace the full benchmark. The production startup chunk measured 183.04 KB gzipped, above the 180 KB goal and below the 200 KB limit. Recheck the full desktop square budget before expanding the preview. Do not raise the thresholds.

## Cumulative migration preview

The default route retains the prior character selection. Use the following development URLs with the chibi cast enabled. The six pilots also remain available alone at `/?villagerPilot`.

| Game query | Added in this batch | Total using shared walks |
|---|---|---:|
| `?villagerBatch=1` | Aiko, Kenta, Natsu, Momo, Yui, Hana | 12 |
| `?villagerBatch=2` | Oharu, Gonta, Tetsuo, Sachi, Genji, Suzu | 18 |
| `?villagerBatch=3` | Kiko, Daikichi, Tanabe, Hoshino, Fuku, Ishi | 24 |

Use `/migrationstudio.html?batch=1` through `?batch=3` for one row at a time. Add `&before` for the prior model selection, `&bare` for the height check without Aiko's umbrella and Kenta's rope, or `&walk&angle=35` for a moving view. Capture a matching pose with `&manual` and `window.batchShot(angle, walking, seconds)`. The studio uses desktop meshes. The game owns cart placement and daily work sequences.

For a new member, add the NPC key, name, standing height and occupied arms to the roster in `src/art/chibi/batches.js`. Select a silhouette and add a movement profile in `villagerWalk.js`. The shared fit keeps the existing wrist centres, sleeve lengths, skirt and trouser cuts, waist attachments and boots. Limit each radius adjustment to 3.5%. Keep the millers' work hands and the elders' sculpted arms intact. Keep the ink masks on Yui's fringe, Gonta's coat, Tanabe's uniform and Ishi's layers. The cart is a separate world object with its own shader.

The batch wrapper uses the mounted rig's actual leg length and scale. Ground travel advances the gait. Held arms retain their character-specific pose and the work, cart and seat hooks retain control during activities. The programmed trip schedule still controls destination and work timing. For acceptance, run `npm run audit:footprints -- --villager-batch --days 1` with BASE_URL pointing to the preview. The audit waits for all 24 bindings before advancing time.

### Batch 1 fitting review

Use `/migrationstudio.html?batch=1&basket=0` and add `&previous` to compare with the initial migration. Keep the framing, props and time the same. Check the front, both three-quarter views, profile, rear three-quarter, back and a stride. Compare the heads with the Momo, Hana and Natsu turnaround sheets. The ratio in the head column scales the head about the neck. Vertical body scaling is cancelled at the head.

| Villager | Vertical body scale | Head scale | Eye scale | Details to inspect |
|---|---:|---:|---:|---|
| Momo | 0.925 | 1.095 | 1.19 | Centre fringe, rounded cheeks, acorn brim, bib and boot welts |
| Hana | 1.01 | 0.985 | 1.115 | Open smile, side locks, curled tails, flower seated on the tilted band |
| Natsu | 1.025 | 0.97 | 1.065 | Visible brows, asymmetrical fringe, jaw curve, gathered waist and shoe straps |

Keep Aiko, Kenta and Yui's head settings from the first migration. Check the cardigan cuffs and parasol grip, rope grip and trouser turn-ups, and the pleated green hem and red shoe edges respectively. The fitting layer uses a single extra skinned mesh per character and reuses the body's skeleton and culling bounds. The initial migration and default game retain their original costumes.

### Batch 1, second fitting (preview)

The preview still uses `?villagerBatch=1`. Six pilot walkers and the six first-batch walkers use the shared rig controls. The unflagged game is unchanged. Keep the earlier comparison sheet as the first fitting record. The studio's `&previous` switch still means the initial migration.

1. Body. Preserve head scale, limb lengths and joint centres. Apply the existing arm taper and a chest and belly fit per outfit. The final hand fit below supersedes Yui’s earlier individual fingers.
2. Sleeves and hands. Keep the original puff sleeves, tailored cuffs and cardigan. Use the pilot thumb and hand skinning for all six characters, removing the extra free-hand thumb meshes. Retain the curled fingers on Aiko's parasol and Kenta's rope.
3. Tailoring. Keep the waistband, hem, trouser, shoe and grip attachments on their respective joints. Reduce tessellation on the small accents within the shared trim draw. Never swing an occupied hand over an authored pose.
4. Finish. Keep the shared eye and skin finish and distance-adjusted B outlines. Use `/migrationstudio.html?batch=1&basket=0&angle=35` for the approved cap B. Add `&cap=A` for the shallower peak. Both use a rounded crown and a curved peak with 0.005 or 0.010 local units of drop. The crown seams follow its actual rings. Momo has a wider cheek pad, Hana has curled locks and a turned brim, and Natsu has more separation in her bob. Keep the hair tone channel below 0.5 to avoid selecting skin.
5. Motion. Full profiles stay on by default. Compare `&walk&motion=A` at half strength with `&walk&motion=B` at full strength. Use `&basket=1` or `&basket=0` to check Hana and `&bare` to free the harbour grips. Yui's seedling and tie and Hana's basket and flower determine arm ownership during locomotion. Work and sitting retain priority.
6. World. Run `npm run audit:footprints -- --villager-batch --batch-number 1 --days 1` with BASE_URL set to the preview. Without a batch number this command still checks all 24 villagers.

In the matched 4320 × 1248 front captures Kenta changed by two pixels and Hana by one. All other occupied heights were unchanged, including the parasol. In the 960 × 640 square sample the preview recorded 566 draws and 2,381,221 triangles. This single follow-camera sample does not certify the complete desktop or phone benchmark. The production startup chunk measured 182.87 KB gzipped, above the 180 KB target and below the 200 KB limit.

### Batch 1 design lock

Use the second fitting for Aiko, Kenta, Natsu, Momo, Yui and Hana. Kenta wears cap B (0.010 peak drop). Keep the first batch at full walking strength, with the shared distance-adjusted B outline. Preserve the standing heights, Momo’s cheek and hair changes, Hana’s curved brim and curled pigtails, and Natsu’s layered bob. Cap A remains a studio comparison only.

Yui now inherits the same child palm proportions as Natsu. Both hands use the skinned body surface with thumb detail 1 and a 1.12 hand skinning radius. Do not add separate fingers or reduce the palm to accommodate them. The seedling and straw loop use the right palm attachment, with local offsets for Yui alone. Verify the seedling at family time 2.0 and the straw at 1.0. Keep the handoff target centred on the palm. The standard hands also apply to Yui outside the batch preview.

The batch remains opt-in at `?villagerBatch=1`. Batches 2 and 3 retain their previous preview settings and await their own reviews.

## Batch 2 • First studio review

Proposed on 14 December 2026 against the Batch 1 lock at `fd4823f`. Keep the opt-in boundary. Use `/migrationstudio.html?batch=2` for B, append `&previous` for the migrated baseline, `&fit=A` for the intermediate head fit, `&work` for activity poses, or `&walk&angle=90` for profile motion. Use `?villagerBatch=2` in game. No route or schedule changes.

| Villager and key | Profile | Body Y and head factor, B | Front height in pixels, previous → B | Design notes |
|---|---|---|---|---|
| Oharu · fishwife | Medium | 1 / 1 | 660 → 660 | Long rolled sleeve, cream apron, both hands on fish basket |
| Gonta · fisherman | Sturdy | 1 / 1 | 703 → 703 | Preserve slicker, pom-pom and deep wellies. Reserve the rod arm or both basket hands |
| Tetsuo · farmer | Medium | 1 / 1 | 782 → 782 | Refit jaw, brow, fringe, eyes, smile, stubble, hat sprig, work boots and rolled cuffs |
| Sachi · farm wife | Medium | 1 / 1 | 716 → 716 | Keep apron folds and sash, softer chest taper, preserve planting reach |
| Genji · genji | Sturdy | .958 / 1.08 | 710 → 710 | Previous 1 / 1. Preserve cap, beard, flour apron and shoulder sack |
| Suzu · miller girl | Older child | .905 / 1.21 | 566 → 566 | Previous .96 / 1.12. Preserve pigtails, pinwheel and seated skirt |

Measure alpha above 140 in each 720-pixel slot of a 4320 × 1248 manual front shot, inclusive of footwear and headwear. A is halfway between the previous and B factors. B adds 8% to Genji and 8.04% to Suzu relative to her existing fit. Both A and B preserved all six heights. Recheck against the same camera if the rest pose changes.

Tetsuo's supplied 1536 × 1024 farmer turnaround has low contrast around the tan jaw and beard. Manual front landmarks in pixels are approximately (235,253) and (297,253) at the eyes, nose y 274, smile corners y 285, smile centre y 291 and chin y 316. The lower cheek turns into a broad shallow base. Keep the brow visible through the sweep. The game version retains a simpler rear hair mass and the working basket.

All six reuse the pilot palms, adaptive B ink, finish B and individual full-strength gait profiles. Use surface-only arm weights to prevent the hands from pulling at footwear. Keep bespoke gloves and fingers off the millers' shared hands. The existing activity solvers retain priority. A back basket leaves both arms available. Check the bale with both hands reserved.

Review files are Batch2-Lineup.png, Batch2-Millers.png, Batch2-Tetsuo.png, Batch2-Turnaround.png, Batch2-Work.png and Batch2-Walk.mp4. The work sheet samples an idle fisherman, basket carry, hoeing, planting, scooping and pinwheel carry. Recheck handoffs, bench poses and full device performance before rollout. This pass awaits visual selection.

## Batch 3 • First studio review

Draft against the Batch 2 preview (tree `09181f6d0da9c1ae4658ae5023e377e2c824a0a7`). The baseline is the initial Batch 3 migration. Preserve the approved face landmarks and occupations. References include the Daikichi, Tanabe and Hoshino golden turnarounds, Ishi character sheet and Fuku pass 30 comparison in `ref/`. Use Kiko's existing bakery model as her baseline.

Reproduce with `/migrationstudio.html?batch=3`. Add `&previous` for the initial migration, `&fit=A` for the half step in head and body scale, `&work` for the six activity checks, or `&walk&angle=90` for a side stride. The game preview at `?villagerBatch=3` includes the pilot and all three batches. Leave the default roster unchanged until review.

| Villager and key | Profile | B body Y / head | Height in px, previous → B | Hands, clothing and motion |
|---|---|---|---|---|
| Kiko · baker | Medium | .985 / 1.025 | 627 → 627 | Warm apron binding, stitched pocket, rolled cuffs and round boots. Reserve both palms for dough or offering a bun. |
| Daikichi · cook | Sturdy | .957 / 1.055 | 659 → 659 | Slightly bigger eyes and softer cheek colour. Keep the moustache and sash. Clear the double-breasted coat at the elbows and match the spatula to the fitted grip. |
| Tanabe · postman | Slender | .982 / 1.03 | 697 → 697 | Preserve cap and satchel, widen the uniform slightly, define the trouser turn-up and soles. Free the right arm after the watch or letters disappear. |
| Hoshino · scholar | Slender | .964 / 1.025 | 648 → 647 | Broader jacket, elbow clearance and sleeves, stable jaw when looking down. The book follows the left palm and the pencil follows a point in page coordinates. |
| Fuku · grandma | Elder | 1 / 1 | 596 → 596 | Keep articulated sleeves, clasp and cup. Add thumbs to the visible hands. Leave the hidden base hands disabled. Round the shoes under the long skirt. |
| Ishi · grandpa | Elder | 1 / 1 | 597 → 597 | Maintain the cane and pipe pivots, rounded palm and thumb, sandal edge and gentle cane rhythm. |

Front heights follow the Batch 2 sampling method. A and B share tailoring and facial finish. Only the first four need head trials. Keep the existing walk profiles at full strength, finish B and adaptive outline B. Fit at the joint and check the action before changing global proportions. In particular, inspect Hoshino from the side during writing and check Kiko's raised wrists.

Review Batch3-Lineup.png, Batch3-Fit.png, Batch3-Details.png, Batch3-Turnaround.png, Batch3-Work.png and Batch3-Walk.mp4. Batch3-Cast.png places the four groups at the same world scale. This is a proposal pending selection. Check the full performance matrix before release.

### Batch 3 • Second studio review

Keep Kiko, Daikichi and Tanabe at the approved first-pass B. The front captures of those three match pixel for pixel. For Fuku, Professor Hoshino and Ishi, compare the supplied turnarounds with Batch3-P2-Fit.png, Batch3-P2-Faces.png and Batch3-P2-Angles.png. B is the proposed preview and awaits review.

Use /migrationstudio.html?batch=3 for B. Append &portrait=A for half the new scale changes and the same facial and hair detailing, or &pass1 for the prior B. Use &pass1&fit=A to replay the earlier A. Add &work to inspect the notebook, teacup and pondering action. The default game remains unchanged.

| Model | B compared with pass 1 | Front pixels at 1200 px per unit |
|---|---|---|
| Fuku | Widen wrap and skirt 11.5%, deepen by 7.5%, round sleeves and raise clasp. Fit V collar to chest. Isolate head weights so the glasses and face stay aligned. Slightly larger eyes, lifted brows, warmer cheek colour and wider smile. | 596 → 596 |
| Hoshino | Widen head 3.5%. Broaden swept crest, add rear waves and bring out grey temples. Open rims, spread eyes, strengthen brows and soften smile. Compensate for the lower crown through body height. | 647 → 647 |
| Ishi | Widen head 11% and deepen 3.5% at the neck. Scale the bun, moustache and eyes with the skull. Retain clothing, cane and pipe pivots. | 597 → 597 |

Keep the shared B distance-adjusted outlines and individual walk profiles. Inspect both profiles for decal clipping and check the clasp against the teacup in motion before release.

### Batch 3 • Third review and approved designs

KT approved Kiko, Daikichi and Tanabe from the first B, Ishi from the second B, and Fuku from the second B with her smile lowered. Keep Fuku's mouth offset at .0086 (was .0060) with width 1.24. Preserve her B glasses, eyes, clasp, sleeves and overall proportions. Keep Ishi's 1.11 head width and 1.035 depth. These five are locked for the batch preview. The default game roster is unchanged.

Only Hoshino remains under review. Both candidates share a right-hand part in front view, a long lifted wave sweeping to the viewer's left and a shorter return at the opposite temple. Keep the previous brows, eyes, glasses, face height and body. At /migrationstudio.html?batch=3 the candidate D uses .955 horizontal head scale. Append &soft for C at .9775, affecting Hoshino alone. Relative to pass 2 B at 1.035 these are reductions of 7.7% and 5.6% respectively. The front capture for D measures 648 px versus 647 px for B. The extra pixel is at the crest. See Batch3-P3-Hoshino.png and Batch3-P3-Fuku.png. The second review images remain the historical B reference.

### Final in-game selection • 14 December 2026

KT locked Hoshino D (head X .955, swept fringe), Fuku B with lowered smile (.0086), Ishi B and the other three approved Batch 3 designs. This supersedes earlier preview status. All 24 villagers now use their approved models in normal chibi play. The six pilots retain their selected tailoring and individual gaits. Batches 1–3 use the shared fittings and adaptive B outlines.

As of 16 December 2026, chibi gameplay always uses the full roster and the [approved walking gestures](shared-motion.md). Historical villagerPilot and villagerBatch links above no longer switch gameplay to earlier rigs. Use migrationstudio.html for batch comparisons. Keep the original walker keys, props and role interactions.

## Player fitting • 14 December 2026 • approved B

Baseline is ChibiHer on 70f00f4. Compare [the traveller sheet](ref/her-turnaround-satchel.jpg) and the current player with approved B in the [development studio](/playerfit.html?still&face=happy&playerFit=B). Use Turn 45° or call `window.playerShot(-35, false, 0)` for the matching three-quarter view. The previous player is available only in the development studio.

1. **Identity and scale.** Keep H 0.89, head 1.45, the jaw, and all bone lengths. The front sheet has roughly 82 px between eye centres, with the smile 30 px and chin 64 px below the eyes. Soften the fringe into two unequal locks, round the bun further back and curl the lower bob. B opens and spaces the eyes most. Front silhouette including ink at 780 × 1120 was 769 px tall on main and 765 px for B.
2. **Sleeves and hands.** Use the youth taper with separate sleeve and palm masks, grouped fingers and a defined thumb. The player's own hand size and tool mounts stay in place. Keep the player outside the villager roster.
3. **Tailoring and grip.** Round the overalls slightly, straighten the lower legs, shorten the scarf tails and adjust the satchel and strap together. Keep the original bag details and boots. Reduce the sleeve roll radius by 12.5% and trouser cuff radius by 20% from draft B to follow the adjoining cloth. Keep band heights, ankle pivots and sleeve lengths unchanged. Inspect wave, sit, water and cast via the fourth playerShot argument at time 0.8. Allow the tool to settle before capturing.
4. **Finish and ink.** Use the shared adaptive B outline, warm chestnut hair, cream sleeves, muted denim and smaller coral blush. Check close, 0.4× and 0.18×. The rendered rear locks are still less distinct than the illustrated ones.
5. **Motion.** Keep the existing player controller, gait, gaze, hair springs and tool actions. Open the waving arm away from the bob. Sample a stride using playerShot(angle, true, frame / 24) at −35° and −90° for frames 0 through 23. This is a fixed-expression inspection loop.
6. **Game preview.** Use `/?enter&nosave&out&at=home&t=day` for the follow camera. Compare desktop and touch. The preview covers selected poses and a walk cycle. Check bike, transitions, performance and real devices before rollout.

KT selected B with closer-fitting sleeve and trouser cuffs as the default player.

### Harbour sellers approved 17 December 2026

Keep the [approved seller models](../../src/characters/villagers/HarbourSellers.jsx) in the [harbour](../harbour.md). Mio runs the seafood counter with an auburn updo, yellow hair clip and teal apron. Nagi runs the tackle shop with a rust-orange cap, teal shirt and dark overalls. Both use dedicated cast profiles, the shared BatchMember adaptive B ink pass and their own sculpted hands. Keep the fitted beanie with the hair and preserve Nagi’s chin line. Keep their independent faces, outfits, dialogue keys and schedules.

### Masaru · General store · Pass 8 approved 22 December 2026

Use [Masaru](../../src/characters/villagers/Masaru.jsx) and review him at /masaru.html in the development server. Preserve the narrow temples, rounded lower cheeks, fuller swept hair, fitted sash, solid brown eyes, tapered brows and wide frames. The pencil rests above his ear and the red notebook sits in the apron pocket. The studio still presents the approved model independently of the village schedule.

#### Masaru motion review · A and B

Open `/masaru-motion.html` on the development server and choose a clip. Add `?scene=pencil` to start with the missing pencil or `?touch&scene=ledger` to check the touch mesh. The store and bench come from the market catalogue. Nagi is a staged partner for the handoff. No route or shop schedule is active.

Use the contextual [Masaru rig](../../src/characters/villagers/Masaru.jsx) with BatchMember, the shared gait, travel support and springs. The [motion layer](../../src/animation/masaru.js) samples one action clock for expression, hand targets and props. Keep one notebook and pencil on the rig. The manual review suppresses random pauses. During free idle, the pencil search has a five-minute cooldown and yields to movement or interaction.

Run `node --test tests/unit/masaru.test.mjs` for the cues, cooldown and transfer. With Vite running, use `node tools/check-masaru.mjs http://localhost:5173` to verify each scene through both mesh settings. The separate travel suite checks foot support on slopes.

#### Pencil revision and store work · C review

The [pencil pose](../../src/animation/masaru.js) uses one notebook and one pencil. Each stroke starts on the page. Its world-space target and the rigid offset from graphite to palm determine the arm target. The elbow follows through the same hand solver as the other contact actions. Both travel arcs last about 1.5 seconds. Two lines include a lift and a return to the left margin. The pencil search, ordinary ledger, inventory and closing share that motion.

Choose any of the following actions in the development review scene. All counter actions run in the general store itself. Only sweeping takes place outside. Use `/?enter&nosave&out&at=store&masaru=restock` to review the actual village placement. Replace `restock` with another counter action to loop it. Omit the action parameter to see the scheduled keeper. The [square](../../src/world/Square.jsx) owns the day and night meshes. Its preview mounts the [keeper and equipment](../../src/characters/villagers/StorePerformance.jsx) once, at the store slot's final scale. The stock and exchange are visual props. Daily schedules, actual transactions and persistent inventory are outside this review.

| Scene | Action |
| --- | --- |
| opening | Turn the sign to the sun and bring out the display tray |
| sweep | Guide a straw broom with both hands and shift weight with each pass |
| restock | Lift two jars from counter crates onto the display shelf one at a time |
| straighten | Align the labels and step back to inspect the row |
| inventory | Count three jars, step back and write in the notebook |
| wrap | Fold the paper, draw the string tight and lift the parcel for inspection |
| serve | Slide a jar to Nagi, who takes it from the counter |
| delivery | Carry a box through the aisle and set it down before releasing it |
| closing | Turn the sign to the moon, clear the centre and finish the accounts |

[Work poses](../../src/animation/storeWork.js) use the shared travel and hand solvers. Each [station](../../src/props/items/masaru.js) owns its moving parts. Keep the station in the same coordinate space as the actors. [Store dimensions](../../src/world/storeFit.js) separate the working scale from the final village scale. Keep the shelf, the raised floor and the counter in the market asset. Movable stock replaces the baked centre stock when working. The customer takes ownership only after the slide along the wood. To verify, run `node --test tests/unit/masaru.test.mjs tests/unit/store-work.test.mjs` and the browser check above. It samples each scene at 20 Hz, including the end pose, and checks grip distance, both writing joints, tip alignment and the return of the tools.

#### Masaru’s day · D review

The [store controller](../../src/characters/villagers/StoreDay.jsx) uses the shared character, movement and contact layers. The [schedule](../../src/npc/masaruDay.js) allocates 273 of 780 working minutes to outdoor activities on dry days from 06:00 to 19:00. He sets out at 05:30 and retires at 21:00. The evening walk is separate. Each visit allows time to walk back. Weather and other actors can change the observed split.

The [route](../../src/npc/masaruRoute.js) takes him through the right side of the store. The stall remains solid for everyone else. Outside he uses village navigation, fences and shared actor spacing. If the bench is taken he spends that break at the storefront. Rain sends him back under cover. A visitor at the counter pauses the work clock for a greeting. Hands, notebook and pencil resume from the same point. The staged Nagi exchange is still a review clip.

Run `node --test tests/unit/masaru-day.test.mjs` for the schedule, timing, routes, weather, seating and interruption checks. To see the morning sweep in the game, open `/?enter&nosave&out&at=store&phase=-1.2&camd=.44`. Remove `phase` for the normal clock.

#### Masaru · approved D and integration E–G

The standing target is **0.56** from the standing plane to the hair. The Pass 8 rig measures 0.60027945 in its unscaled neutral stance. Use `KEEPER_SCALE` from [storeFit.js](../../src/world/storeFit.js) indoors and outdoors. The general store retains its footprint and raised floor. Its roof clears the hair and its counter meets the resized palms. The review scene expresses the same relationship in rig coordinates. The market asset tests raycast both day and night meshes.

[Company](../../src/npc/masaruCompany.js) uses the existing market trip and host states. Only one partner can respond. Walking, occupied hands, another customer, player dialogue or leaving the stop end or prevent a visit. Masaru takes bread at Kiko’s, a bowl at Daikichi’s, tea at Shizuka’s and a seed packet at Fuku’s. Sachi and Momo stop at the store during their own market trips. The visit props belong to the store controller and borrow the kit materials. These are visual exchanges. They do not debit the player or change inventory. Pip uses his existing visit and greeting states when Masaru is free at the storefront. No other animal has a scheduled visit.

The [Talk overlay](../../src/talk/Talk.jsx) uses the public counter edge for reach and the actual keeper for projection. This keeps a conversation possible during inventory and deliveries. The same action button, keyboard controls, friendship and gifts work outside. Dialogue holds the current work clock and route. It queues a sample for the next free hand if a tool is in use. A second label check, an extra sample with a parcel and an afternoon doze share a cooldown. The pencil search keeps its separate five-minute cooldown.

Run `node --test tests/unit/masaru*.test.mjs tests/unit/store-work.test.mjs tests/unit/market-props.test.mjs`. With the dev server running, `node tools/check-masaru.mjs http://localhost:5173` exercises the individual motion clips and social poses on both meshes. Run `node tools/check-store-talk.mjs http://localhost:5173` for keyboard and portrait touch dialogue, pause and resume. Also run the live footprint audit and quick smoke suite. The schedule tests separately simulate the keeper crossing his own doorway.
