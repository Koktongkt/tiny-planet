# Tiny Planet • Six phases for every villager

Start here for a new villager or an existing cast member. Use the [locked player template](chibi-character-design.md#character-template-locked-by-kt-pass-12-start-every-new-chibi-here) for construction, the [pilot settings and decision history](cozy-chibi-framework.md) for fitted examples and the [motion guide](chibi-animation-guide.md) for behaviour. The latest explicit character approval governs that character. A studio alternative remains a proposal until selected.

## Establish the baseline

Use the [A–D memory checklist](../memory-framework.md#memory-checklist) alongside these phases. Capture the baseline before changing a rig, outfit or prop and compare it again during integration.

Record the game key, display name, reference sheet, last approved revision, target standing height, silhouette profile, dominant hand, work props and seated activities. For a new character, select the nearest existing silhouette and ask for a height decision with the first lineup. For a migration, capture the current model before editing. Use identical lighting, frame, scale, expression and pose for comparisons. Review any intended size change in the lineup as well as in close-up. Keep a separate baseline when changing a shared helper.

## 1. Identity, proportions and stance

- Trace the front view with `node tools/face-trace.mjs image reference.png --seed X,Y`. Inspect the detected eyes. If shadows, stubble, brows or skin tone confuse the trace, record manual landmarks. Normalize distances by E, the distance between eye centres. Compare eye line to brow, nose, smile and chin, jaw width at multiple depths and the profile at 35–45°, deep three-quarter and 90°.
- Keep one shape for the skin, projected features, beard and hairline. Preserve recognisable expression, age and asymmetry. Start at the soles and check ankle, knee, hip, waist, shoulder and neck. Set chest width and belly depth separately.
- Measure sole to highest hair or hat with handheld items excluded. Measure the skull separately from headwear. For head trials, scale the head about its neck pivot, compensate body height and cancel vertical squashing on the head. Recheck the rendered sole and crown. Keep the previous standing height within 1% for a size-preserving study, or report the difference.
- **Review** a common-scale front row, reference comparisons and an angle sheet. A hat brim cannot substitute for skull width.

## 2. Arms, sleeves and hands

- Measure shoulder, elbow, wrist and grip centre on the mounted rig. Pilot taper targets are 100%, 89% and 72% for upper arm, elbow and wrist radii. The migration helper blends toward these targets with a 3.5% adjustment limit. Fit the sleeve around the resulting arm.
- Short sleeves follow the upper arm. Cuffs and long lower sleeves follow the forearm. Keep skin and fabric masks separate. Use a rounded palm, one small thumb and grouped fingers. Aim for 1.20–1.24 times wrist width, compensating for foot scale. Yui exemplifies the shared child hand. Preserve a specialised work hand only where an action needs it.
- **Review** both hands at rest, mid-swing and raised. Check the inner wrist, cuff, thumb, elbow bend and contact with the hip. Look for duplicate palms, exposed holes and skin-coloured sleeves.

## 3. Garments, shoes and grip poses

Build inner garment, outer garment, functional layer and trim in order. Anchor waistbands to hips, short hems to thighs, trouser cuffs to shins and footwear to feet. Check front and rear seams, pockets, apron clearance, sole contact and seated coverage. Merge small accents with their parent batches or use one skinned trim mesh sharing the body's skeleton and culling bounds.

Attach props at the palm. Keep offsets local to the item. Test empty hands, pickup, hold, work, handoff and release where applicable. Use each actual prop’s visibility and transition state to reserve only the occupied arms. For two-handed holds, verify both targets. **Review** a front and three-quarter grip close-up, a side stride and any seated or work pose that changes the garment.

## 4. Materials, facial finish and outlines

Apply the shared eye finish before creating the face, and the surface finish after clothes and props mount. Preserve complexion, iris colour, lashes and expression channels. Check eye highlights, blush falloff, hair highlights, cloth shading and prop separation. Keep headwear matte. In the hair shader, values at or above 0.5 in `aSkin` select skin.

**4.5 is the outline check within phase 4.** Use finish B and adaptive ink B from `outlineStudy.js`. At the silhouette this adds 25% on bodies, 20% on heads and props and 30% on hair and clothes. Keep masks, crease suppression and the 2.35× cap. Do not bold painted features. **Review** the same poses close up, at follow distance and at a wider camera distance. Verify that cached materials are restored on unmount.

## 5. Shared movement and personality

Pick an existing profile or add a data row in `villagerWalk.js`. Tune pace, step, lift, support, sink, sway, arm swing and lean. Compute stride from actual leg length and rig scale. The game advances phase from travel after collision response. Keep work, seated poses and explicit hand targets in control. Preserve authored expressions, gaze, secondary hair motion and idle timing.

**Review** at least a full cycle at three-quarter and profile. Check heel strike, passing, toe-off, opposite arm swing, turns, stops and prop clearance. Compare half and full strength when choosing a new gait. Use the same walk solver for gentle, heavy and playful steps.

## 6. Game integration and verification

Bind the existing NPC key once in `batches.js`. Keep its route, interactions, day plan and work hooks. New characters also need their game registration and scale. Test the opt-in preview before changing the default cast. Batch numbers are cumulative in game. The studio shows one batch at a time.

| Check | How to reproduce |
|---|---|
| Studio | `/migrationstudio.html?batch=2&angle=35`, add `&walk` for motion. Use `&manual` and `window.batchShot(angle, walking, seconds)` for repeatable poses. |
| Follow camera | `/?enter&nosave&out&at=village&t=day` or `&at=npc&npc=farmer` in place of the village spot. Inspect desktop and touch layouts. |
| Fast checks | `npm run lint`, `node --test --test-concurrency=1 tests/unit/*.test.mjs`, `npm run build`, `npm run perf:budget -- --startup-only` |
| Route audit | With the preview served, set `BASE_URL` to its root and run `npm run audit:footprints -- --villager-batch --batch-number 2 --days 1`. Change the number for the batch under review. Inspect plan errors, hits, corrections over 0.03 and intended uses. |
| Release checks | Compare calls, triangles and timing with the same camera and device in `tests/perf/budget.json`. A single frame is a sample. Recheck mobile and the full budget before rollout. Keep thresholds unchanged. |

## Record each decision

Copy the following table into the batch notes. Include a link to the actual comparison and the exact revision. Distinguish visual approval, code verification and deployment.

| Field | Record |
|---|---|
| Identity | Key, golden sheet, previous approved model, retained details |
| Fit | Height before and after, head factor, body compensation, profile |
| Hands and clothes | Sleeve cut, palm and thumb, garment anchors, props, exceptions |
| Finish and walk | Surface and ink, gait selection, occupied arms and work overrides |
| Evidence | Angles, stride, activity checks, game and touch coverage, tests, budget warnings |
| Decision | Proposed or locked, selected variant, rejected alternatives, remaining work |

Only lock selected variants. Keep later batches independent and retain the last approved version for comparison. A design lock does not publish the game.
