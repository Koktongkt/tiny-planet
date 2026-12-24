# Windmill Meadow • Cloud Sheep review

The approved Phase 9A model has peach blush blended into the face. The four unnamed sheep share this geometry and the same action set. The studio and regular play share the same models and behaviours in src/meadow.

## Review

Run these from the project root.

```sh
npx vite build --config studios/flock.config.js
npx vite preview --config studios/flock.config.js
```

Open the preview URL with `/?enter&out&nosave&phase=-0.61&fastboot&touch=0&flockCam` for the meadow camera. Omit flockCam for free play. With flockCam, `&spacing=1.9&graze=1` tries other settings. Both builds retain the original wool IDs and position references. It presses down grass around the sheep through the meadow shader.

Run `node studios/checkFlock.mjs` for a deterministic 20-minute simulation with meadow blockers. Run the normal footprint audit separately for villagers. For individual motion controls, launch Vite and open `/studios/cloudPlayback.html`. Its daylight floor isolates the poses. Weather buttons drive the controller, with no sky or audio simulation.

## Implementation

- 9B and 9D live in cloudFlock.js. Each sheep has small preference weights, local navigation and a shared day rhythm. They graze through six pastures and gather at the ridge tree in midday sun, rain and darkness. They set off a few seconds apart, so late arrivals may still be approaching after the others settle. See [the calm flock](../docs/meadow.md#the-calm-flock--approved-24-december-2026).
- 9C uses the cloudSheep.js hierarchy and cloudMotion.js pose function. Geometry is shared between models. Grazing keeps the head in existing meadow grass, then lifts it to chew. No grass is spawned or removed. Bleating is a visual gesture only.
- CloudFlock.jsx applies terrain alignment, gusts, weather, world time and wool state. The camera and capture helpers only run for flockCam.

## 9E • Player care

In free play, approach an awake sheep and face it. Tap the prompt or use E to pet, F to offer a handful of grass or G to brush. The sheep takes a short step and turns before the gesture starts. Move or choose Stop to cancel. Completed brushes use the existing once-per-sheep daily wool record. Hand feeding costs no inventory. Ordinary grazing keeps the short neck and uses the meadow grass already present.

On clear grass, use the Sit prompt. Beside a sheep this is T, or G once its wool has been collected. With no nearby sheep it is E. Stand with E or move. A companion can settle first, followed by grazers. Try midday beneath the ridge tree and the hour before sunset. Rain disperses these visits. Familiarity affects the flock's chance of approaching during this session and resets on reload.

## 9F • Pip

When free to follow, Pip can sniff, greet, peek around a sheep, play bow, run, copy a hop, react to a bleat, guide a stray or lie beside the flock. Pip can also join a seated player, watch a feed or ask for the free hand during petting. These are contextual encounters. Space, active commands and cooldowns affect which ones start.

The owner of each visit reserves its sheep in animalVisits.js. meadowVisits.js manages the interaction prompts and game clock, cloudCare.js drives contact and tools, and pipVisits.js supplies movement cues to Pip's existing controller. The hooks in flock.config.js are review-only and assert that the source snippets still match.

Run `node studios/testVisits.mjs` using the project's Playwright Chromium installation. PW_CHROMIUM optionally points to a local browser. The isolated checks drive interaction handlers and simulated motion with a throwaway save. They do not measure touch ergonomics or render speed. Check those on a physical phone before production integration.

## Spacing follow-up

The regular build uses the new world collision service. The meadow review build additionally mounts the detailed Cloud Sheep and the 9E and 9F interactions. Pip's sleep target is 0.37 world units from the sheep, with a second clearance check before lowering his body. If no spot fits he skips the visit. The first sheep joining a seated player aims for 0.365 units. The browser tests check player, Pip and sheep clearance throughout the encounters.

## Meadow scenes • 9G through 10D

The review now includes the two rabbits and three songbirds. See docs/meadow.md for the simulation checks. The normal review URL runs the free-play schedule. For camera tests add flockCam and use window.meadowLife.show('passenger') in the browser console. Other wildlife keys are rabbits, pip, zoom, gust and moon. For the last one set window.__setPhase(3.06) first. The company keys are the exports in studios/meadowCompany.js. In camera mode the cast is staged directly so a reviewer can skip the trip across the island.

Player controls in free play appear within 0.63 units once a scene is active. Look for Scatter grain near Suzu, Watch Momo near his sheep, Sit with Ishi on Sunset Ridge or Help brush near Genji's sheep. The brush requires wool still available for the day. Moving away cancels care. Start a fresh no-save session to repeat daily rewards.

For the family visit, Sachi and Yui choose a clear pair of positions around the same sheep. If any other sheep or actor occupies either spot, the pair rotates around the sheep together. A fully crowded visit is skipped. The wildlife test includes both the original collision and a blocked first choice. The rabbits use a chestnut coat and cream markings for contrast in the sunlit field.
