# Tiny Planet character guide

[All shared frameworks](../README.md) · [Project instructions](../../AGENTS.md)

For pets and wildlife, start with the [animal framework](../animals.md).

Start with [shared player and villager movement](shared-motion.md) for the code map, physics and frame order.

For cart grips, keep all four passes per arm. The direct shoulder and elbow chain
can share the parent transform during one reach. Extra pivots require the full
hierarchy update. Check [both arms under movement and scale](../../tests/unit/rig-updates.test.mjs).

For villager movement follow the [eight villager animation phases](villager-animation.md) and the [cast profiles](../../src/characters/villagers/cast.js).
Start with the [six-phase guide](six-phase-guide.md) for every player or villager change. Find the latest approved selection in the [design record](cozy-chibi-framework.md) before using older studies. A golden sheet describes the intended appearance. The latest approved fit governs details that changed during review.

## From reference to gameplay

| Phase | What to inspect | Where to work |
| --- | --- | --- |
| 1. Identity and proportions | Golden sheet, face landmarks, silhouette, standing height | [Construction guide](chibi-character-design.md) · [Face](../../src/art/chibi/castFace.jsx) · [Hair](../../src/art/chibi/castHair.js) · [Scale](../../src/art/chibi/castScale.js) |
| 2. Arms and hands | Sleeve cut, palm, thumb and wrist through a bend | [Shared rig](../../src/GhibliPerson.jsx) · [Sleeves](../../src/art/chibi/sleeveParts.js) · [Fitting profiles](../../src/art/chibi/batches.js) |
| 3. Clothes and props | Waist, hems, shoes and hand contact during work | [Wardrobe](../../src/art/chibi/wardrobe.js) · [Grip example](../../src/art/chibi/cartGrip.js) |
| 4. Finish and outlines | Complexion, highlights, blush and line weight at multiple distances | [Surface finish](../../src/art/chibi/surface.js) · [Adaptive outlines](../../src/art/chibi/outlineStudy.js) |
| 5. Animation | Stride, expression, idle, work overrides and occupied hands | [Animation guide](chibi-animation-guide.md) · [Gait profiles](../../src/animation/villagerWalk.js) · [Actions](../../src/characters/player/acts.js) |
| 6. Integration | Follow camera, routes, collision and desktop and touch performance | [Game registration](../../src/App.jsx) · [Routines](village-diary.md#each-villagers-own-file) · [Blocking](../blocking-framework.md) · [CI](../ci-architecture.md) |

Follow the [A–D memory checklist](../memory-framework.md#memory-checklist) for every new rig, outfit or animal. Use the
[costume builders](../../src/characters/rig/costume.js) and [wildlife templates](../../src/memory/wildlife.js)
to share immutable parts. Keep each character's pose and expression independent. When replacing an outfit,
detach the old [attachment references](../../src/characters/rig/lifetime.js) and release only its private resources.
Keep schedules, collisions and conversations independent of whether a model is visible.

## Cast and reference sheets

The [player](../../src/characters/player/ChibiHer.jsx) uses approved B with fitted cuffs. See the [player turnaround and satchel](ref/her-turnaround-satchel.jpg) and [player fit](../../src/art/chibi/playerFit.js).

The 26 villagers are grouped by fitting review. Linked names open individual sheets. For other characters, check the [main cast](ref/chibi-sheet-main-cast.jpg), [villager sheet](ref/chibi-sheet-villagers.jpg), [height lineup](ref/cast-lineup-heights.jpg) and [reference archive](ref/). The archive also contains earlier experiments.

| Review | Villagers |
| --- | --- |
| Pilot | Ren, Mina, Sota, Jiro, [Shizuka](ref/shizuka-golden-turnaround.png), Granny Ume |
| Batch 1 | Aiko, Kenta, [Natsu](ref/natsu-golden-turnaround.png), [Momo](ref/momo-golden-turnaround.png), Yui, Hana |
| Batch 2 | Oharu, Gonta, [Tetsuo](ref/tetsuo-golden-turnaround.png), [Sachi](ref/sachi-golden-turnaround.png), Genji, Suzu |
| Batch 3 | Kiko, [Daikichi](ref/daikichi-golden-turnaround.png), [Tanabe](ref/tanabe-golden-turnaround.png), [Professor Hoshino](ref/hoshino-golden-turnaround.jpg), Grandma Fuku, [Grandpa Ishi](ref/ishi-character-sheet.png) |
| Harbour | [Mio and Nagi](../../src/characters/villagers/HarbourSellers.jsx) use [merchant entries](../../src/npc/harbourLife.js) |

Use the [batch definitions](../../src/art/chibi/batches.js) for game keys, heights and occupied arms. Pilot gait choices live in [approvedWalk](../../src/animation/villagerWalk.js). Reuse the shared walk solver for villagers and retain the player's controller for player actions.

## Studio and review checklist

Run `npm ci` in a fresh checkout, then `npm run dev`. Append one of these paths to the local URL printed by Vite.

| View | Path |
| --- | --- |
| Approved player and previous model | `/playerfit.html?still&face=happy` and `/playerfit.html?still&face=happy&playerFit=base` |
| Villager batch | `/migrationstudio.html?batch=2&angle=35`. Choose 1, 2 or 3 and append `&walk` for motion. |
| In-game follow camera | `/?enter&nosave&out&at=village&t=day`. Repeat with `&touch=1` and a phone viewport. |

- [ ] Compare the approved baseline and proposal at equal scale, light and pose. Include front, three-quarter, profile and rear views.
- [ ] Check a full stride, hand and prop contact, seated or work poses, and the actual follow camera.
- [ ] For memory changes, run the `lifecycle` suite for repeated outfit swaps and `regions` for return visits.
  Check the first visible frame for missing hair, clothing or props and confirm that the actor resumes the correct action.
- [ ] Show the comparison to KT. Record the selected version, reference, exceptions and remaining checks using the [decision table](six-phase-guide.md#record-each-decision).
- [ ] Follow the [repository checks](../../AGENTS.md#checks-before-you-finish). Track design approval, merge and deployment separately.
