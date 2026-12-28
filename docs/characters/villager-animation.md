# Villager animation in eight phases

[Framework directory](../README.md) · [Character construction](six-phase-guide.md) · [Review scenes](travel-study.md) · [Live controller](../../src/animation/live.js)

Use this guide when changing how a villager moves. The separate six-phase construction guide covers the model and its fit. The player shares [movement and spring physics](shared-motion.md) with the villagers. Animal companions have independent controllers.

## Reference and ownership

[The approved six at 643b7a3](https://github.com/Koktongkt/tiny-planet/tree/643b7a37cd4a030883e1ab366e0433ed28d1d157) preserve Ren, Momo, Shizuka, Tetsuo, Sachi and Ume together with the review scenes. Keep this reference available. The six names in the Pilot loader describe a different grouping by rig technology.

[Walker](../../src/App.jsx) chooses the route, resolves collisions and advances the action clock. It passes actual movement, facing, social state and weather to one controller per villager. [Pilot](../../src/characters/rig/Pilot.jsx) and [BatchMember](../../src/characters/rig/BatchMember.jsx) install it for contextual walkers. [Character](../../src/GhibliPerson.jsx) poses the rig and updates dress attachments. Keep the controller in these lazy loaders so the start screen can load independently.

## How to implement each phase

### 1. Record the character and rig

Start with the existing routine, body proportions, resting expression, free arms, prop anchors and strongest personal gesture. Check the identity in [approvedWalk](../../src/animation/villagerWalk.js) or [batches](../../src/art/chibi/batches.js). Add exactly one matching [cast entry](../../src/characters/villagers/cast.js). Compare front, side and three-quarter views at rest. Ume's eyes stay closed during every expression.

### 2. Match the walk to distance

Use makeWalk with the fitted hip, knee and ankle heights and world scale. A cycle is two steps. Pace is steps per second. Step and lift are fractions of leg length. Advance phase from distance travelled after collision correction. Keep the support interval and arm mask per rig. Check the same stretch of ground at slow speed, full speed and through a stop. Inspect the waist and knees mid-stride, especially Ren's trouser overlap and rounded knee cap.

### 3. Add weight, turns and stops

Use [travelController](../../src/animation/travel.js) for the selected B direction and selective C accents. Preserve each approved stride. The six reference settings define shoulder twist, lateral sway, compression, gaze anticipation and lag. Other villagers derive these from their gait. Inspect a turn followed by a sudden stop. Restore grip targets after the torso moves. Keep Ren's basket centred and Ume's cane planted. Never drive a held arm with the free swing.

### 4. Schedule occasional idles

In [installIdle](../../src/animation/idle.js), match a real routine action from the beats list. For special cases also check company, daylight or market stage. The glance tuple contains duration, yaw, pitch, tilt, nod, optional start and optional chest lean. Use seconds and radians. Positive pitch looks down. Wait 0.72 seconds at rest, draw once at 55% or 78% with company and allow 28–52 seconds before another gesture. Ume uses her own pause decision and 0.32 second wait. Test approach, interruption and departure. A sibling gesture, active prop exchange or conversation takes priority.

### 5. Acknowledge, listen and sit

Keep existing greetings, seating reservations, bench heights, fitted skirts and signature gestures. Add a short nod to eligible stationary social and seated actions, scaled by the character's tilt and nod. A listener waits 0.65 seconds in a paired exchange, compared with 0.2 seconds for the initial response. Check that getting up or resuming work releases the gesture. The [full seat and greeting samples](../../src/animation/actions.js) use fitted studio fixtures. Live seats use their own contact heights and arms.

### 6. Protect work and tool contact

Define safe task cues in the profile. Use a head turn for attention while an existing task runs. A role without a tool can keep its personal behaviour. For work requiring retiming, put windows in [work.js](../../src/animation/work.js) between fixed contact events. Sample the same adjusted time for body and prop. Keep the original clock for events and accents. The reviewed hoe runs at 100% accent, planting and pouring at 75%. Verify the hoe at impact, hands at the plant and cup during the pour. Keep bespoke cooking, fishing, bakery and mill routines in control of their props.

### 7. Coordinate partners and ground contact

Use [paired targets](../../src/animation/handoff.js) when a real transfer has two participants. [Family contact](../../src/animation/familyContact.js) fits the link to actual stops. Yui receives a seedling from Sachi and passes straw to Tetsuo. Keep the shared hold and one prop owner. Release on interruption or invalid separation. Test both directions at the farm. Other pairs retain their own schedules and exchange logic. Use delayed listening for conversation without a transfer.

For **7B** sample forward and lateral heights only while moving at full detail. The live adapter estimates a plane every 0.1 seconds using offsets of 0.055 world units and rejects height jumps over 0.055. [Support](../../src/physics/support.js) converts offsets through each scale axis before solving ankle pitch, roll and reach. Decks, docks, benches, raised banks, bridges and the peak use level support. This approximation cannot guarantee sole clearance at discrete steps. Routing and [blockers](../blocking-framework.md) retain collision authority. Rapier remains a benchmark experiment.

### 8. Respond to movement, wind and impact

[Secondary motion](../../src/animation/secondary.js) takes step, braking, signed turn, breeze and impact inputs. The spring tuple gives angular frequency, damping ratio, movement weight and wind response. Integrate in steps up to 1/120 second. Live updates cap elapsed time at 0.08 seconds. Use a pivot at a real attachment and reset its rest transform before adding offsets. Hair, sleeves, plaits, headwear and aprons react only where the rig exposes those parts. Ren's basket moves before hand alignment. Momo compresses on landing. Keep active grips and transfers stable. Reduced motion scales expressive offsets to a quarter while keeping ground support.

## Profile review list

Gain applies to the live response and secondary studio comparison. Work timing has separate strengths. Cues are eligible actions, with extra context checks in the idle controller.

| Villager | Character cue | Idle actions | Gain |
| --- | --- | --- | --- |
| Ren | Looks around for a view (his items belong to [the daybook](daybook.md)) | look | 75% |
| Mina | Scans the horizon | look, stretch | 75% |
| Sota | Quick curious double take | look, stretch | 100% |
| Jiro | Follows the fishing line | look, fish | 50% |
| Mio | Watches the market aisle | look | 100% |
| Nagi | Looks out at the boats | look | 75% |
| Shizuka | Acknowledges her guest | teaIdle | 75% |
| Ume | Slow cane-supported nod | look | 75% |
| Aiko | Watchful turn toward the quay | look | 75% |
| Kenta | Bobs toward the water | look, play | 100% |
| Natsu | Checks on her brother | look | 75% |
| Momo | Looks up before playing | look, play | 100% |
| Yui | Studies the ripples | look | 100% |
| Hana | Checks the basket contents | look | 75% |
| Oharu | Small reassuring nod | look, sell | 75% |
| Gonta | Checks the float | look, fish | 75% |
| Tetsuo | Surveys the field | look | 75% |
| Sachi | Glances down the row | look | 100% |
| Genji | Measures before lifting | look, breeze, count | 75% |
| Suzu | Tilts into the breeze | look, breeze, count | 100% |
| Kiko | Inspects her baking | look, sell | 75% |
| Daikichi | Checks the counter | look, tout | 75% |
| Tanabe | Brisk route check | look, stretch | 75% |
| Hoshino | Pauses over a page | look, stretch | 50% |
| Fuku | Checks the seedlings | look, sell | 50% |
| Ishi | Takes in the view | look, stretch | 50% |

## Verify before merging

1. Add the model to the [studio roster](../../studios/castModels.js) and a group in [travel.jsx](../../studios/travel.jsx). Run `npm run dev` and open `/travelstudio.html?secondary&group=0`. Select groups 0 through 8. Compare the original upper row against the lower row at normal and quarter speed. Check the stop, breeze and return to rest.
2. Use [the six-person review procedure](travel-study.md) for detailed gait, seat, work and handoff comparisons. In the game check the villager at their actual post, on a route and during an interruption. Inspect a phone and desktop. A studio plane cannot validate world placement.
3. Run `npm run lint`, `npm run test:unit`, `npm run build`, `npm run perf:budget -- --startup-only` and `npm run test:smoke -- --grep @quick`. With the preview server running, use `BASE_URL=http://localhost:4173/ npm run audit:footprints -- --villager-batch`. Follow [CI guidance](../ci-architecture.md) for release limits.
4. [Reference tests](../../tests/unit/approved-motion.test.mjs) hash 180 rounded samples per reviewed character for gait, idle, springs and work clocks. [Live tests](../../tests/unit/live-motion.test.mjs) check both rosters, interruptions and reduced motion. A hash mismatch calls for a comparison against the checkpoint. Only change an expected value after a deliberate animation review.
