# Fishing

Fishing by hand: the player's thumb is her hands. KT chose this direction ("Your thumb is her hands") and approved it on 25 December 2026. It replaced the hold-to-reel bar and the hand net.

## One cast

| Stage | Touch | Keyboard | What she does |
| --- | --- | --- | --- |
| Cast | Drag back, then flick. Further back casts further | Hold E, let go | The rod goes back as far as the thumb, then snaps forward |
| Wait | Keep still. Striking at a nibble scares the fish; the third time it leaves | Same | Holds the rod over the water |
| Bite | Flick up | E, Space or Enter | Strikes |
| Wind in | Draw circles, either way round | Hold E | Her hand turns the handle once per circle |
| A run | Pull the other way: left, right, back or up | A / D / S / W or arrows | Leans and swings the rod the same way |
| Lift | Flick up | E, Space or Enter | Lifts the fish out on the line, where it struggles |

How a run goes depends on the fish; see [How each fish fights](#how-each-fish-fights).

× or Escape stops before the landing. A cancelled cast or a miss credits nothing.

## How each fish fights

KT chose this on 29 December 2026 ("Each fish fights its own way"). `FIGHTS` in [handline.js](../src/systems/handline.js) names the way of each fish. A fish that is not listed is `steady`.

| Way | Fish | What it does | The answer | Hint |
| --- | --- | --- | --- | --- |
| steady | Crucian, common carp, koi, sea bream, pufferfish | Runs one way, then another | Pull the other way | Pull left, right or back |
| dart | Minnow, bitterling, sardine, dace, loach, ayu | Quick dashes left and right. One extra run, but it tires fast | Pull the other way | Pull left or right |
| dive | Catfish, flounder, goby, rockfish, black bream | Goes down and sulks. It hardly tires by itself | Lift the rod and hold it | Lift up |
| leap | Trout, mountain trout, char, golden char, flying fish, mahi mahi | Runs, rushes up and jumps clear of the water | Let go while it is in the air | Let go! |
| bolt | Mackerel, horse mackerel, bonito, yellowtail, tuna | One long, hard run. The reel screams | Let it run, then wind | Let it run |
| sham | Lord of the Lake, moonlit koi, silver wanderer | Floats as if beaten, then goes again, twice at most | Keep winding slowly. Hard winding jerks the line | Slowly…, from the second time |

After a dive, a jump or a long run the fish is spent, and winding brings it in 1.6 times as fast for 1.7 seconds. That is the reward for the right answer. Letting go means no lean, no pull and no winding; a thumb resting on the glass counts.

A new fish needs a line in `FIGHTS`, or it fights steadily. A new way needs its rules (`STYLE`, `legs`), its hint, its cue in [fishingCue.js](../src/ui/fish/fishingCue.js), her pose, the fish in the water and a test, in the same change.

## When a bigger fish comes

KT asked for the rest of the first ideas on 29 December 2026. While a small fish is on the line, a big shadow may circle it. The dial turns yellow and asks "Wind or wait?".

- **Wind** and the small fish comes in. The big one gives up near the shore, or after 5.5 seconds.
- **Wait** 1.9 seconds without winding (the ring breaks into dots as it comes closer) and it takes the small fish. Flick up within 1.35 seconds and the fight starts again with the big one. Too slow, and both are gone.

`CHASE` in [handline.js](../src/systems/handline.js) holds the times and `CHASERS` in [fish.js](../src/systems/fish.js) the chance in each water. The big fish lives in that water, is at least 24 cm and half as long again as the small one, and is never a legend. Nothing comes for a legend on the line either. In the river and the waterfall pool it draws its circle in and turns back at the banks, so it is always over water. Nothing else runs while it circles. Add `?chase` to the address and one comes for every small fish, for trying.

## What each water teaches

| Water | What is different |
| --- | --- |
| Lake | Bluffers. All but the bold fish nose the float at least once before they bite, so wait for the real one |
| River | A current. The float drifts downstream while she waits, and pushes the fish sideways in the fight. Three dots after the aiming ring show the way, so cast upstream |
| Sea | Big chasers, more than one small fish in two. The harbour and the rocks see fewer, the waterfall pool, the lake and the river few |

`bluffsIn` and `stalk` are in [shoal.js](../src/systems/shoal.js), and `CURRENT` in [Shoal.jsx](../src/world/Shoal.jsx). The way downstream comes from `riverNear`.

## Where things live

- [handline.js](../src/systems/handline.js) holds every rule, with no three.js or DOM: `handSession` starts a cast, `handStep` advances it, `thumb` turns touches into moves, `autoHands` plays Auto-fish, `fishSwim` places the fish. All tuning is in `HANDS` and `handSession`.
- [fish.js](../src/systems/fish.js) picks which fish bites and keeps the catch log. [castSites.js](../src/game/castSites.js) decides where she can cast, on foot, by rowboat and by skiff.
- [FishingSession.jsx](../src/ui/fish/FishingSession.jsx) owns one cast: the roll, the water view and the camera. [Handline.jsx](../src/ui/fish/Handline.jsx) reads the player and draws the hint, in the Cloud pocket look. [CatchCard.jsx](../src/ui/fish/CatchCard.jsx) shows the catch.
- [chibi/fishing.js](../src/art/chibi/fishing.js) poses her, the rod, the line and the float from the same session.
- [waterView.js](../src/art/fish/waterView.js) and [splash.js](../src/art/fish/splash.js) draw the fish, its wake and the splashes.
- [fishingCamera.js](../src/world/fishingCamera.js) picks the view. [fishingScenery.js](../src/world/fishingScenery.js) finds the solid scenery nearby.

`G.ui.fish` is the cast. While a session is open it carries `reel` (the state), `waterView` and `view`. The whole feature loads on the first cast, outside the startup chunk.

## Rules to keep

- **She mirrors the player.** Her hands, the rod and the fish all read the same numbers. A new move needs a pose in the same change.
- **Difficulty.** Rarer and longer fish take more turns and run more often. A steady fish picks the way of each run at random, never the same twice running. In a simulation of an average player every fish lands 98 to 100% of the time. Check a change to `HANDS`, `turns` or `runs` with KT.
- **Slow frames.** `handDt` caps each step so a stalled frame never skips a bite. A flick that starts and ends inside one frame still counts.
- **Open water.** She never casts into a rock, under a bridge or into the moored rowboat (`openWater`). There are no fixed fishing spots: any shore, pier or boat beside open water offers the cast (`castSite` in [castSites.js](../src/game/castSites.js)). KT had the six old ones removed on 29 December 2026. Pip greeting her, or a reed further along the bank, must not hide the cast (`PIP` in [World.jsx](../src/game/World.jsx)); she pets him when she turns from the water. [spotLayout.js](../src/game/spotLayout.js) still rolls their random numbers so that nothing else on the planet moves.
- **Camera.** The fish matters most, then the water, then her. The camera stays behind her, because the player pulls left and right as seen on screen. It looks again once scenery near the new view has been drawn, and after her throw moves the float.
- **Over the side of a boat.** KT saw the rod and line go through the boat (29 December 2026). In the rowboat and the skiff she turns on her seat and casts to whichever side has water, never along the hull (`SIDES` and `swingOf` in [castSites.js](../src/game/castSites.js)). The hull keeps its heading in `bow` meanwhile, and she faces it again before the boat moves ([boatTurn.js](../src/world/boatTurn.js)). The rowboat's oars lie along the hull. Anything that needs the way a boat points reads `bow` first, then `fwd`.
- **No net.** A caught fish hangs from the line and swings to rest.
- **The line has weight.** It lies on the water when slack, hums when it snaps tight, and the float rocks with the waves and the current. All in `FS` in [chibi/fishing.js](../src/art/chibi/fishing.js).
- **Few words.** KT found the hint too wordy (29 December 2026). One to three words sit inside the dial (`say` in [Handline.jsx](../src/ui/fish/Handline.jsx)), with the key as a small tag on a keyboard. No second label.
- **One dial.** KT picked "B, one ring" over a drawn reel and a small pocket, and asked for smooth changes between winding, pulling and letting go (29 December 2026). [dial.js](../src/ui/fish/dial.js) keeps one ring on the screen for the whole cast and eases its parts: the orange arc slides from the fish's progress to the side to pull, the ring breaks into dots to let go, the bead travels round to its new place, the arrow tucks in before it comes out elsewhere, and the words cross over. Never swap one picture for another. Until a thumb is down the dial shows the move by itself; with reduced motion it holds still.
- **Her whole body fights.** `body` in [chibi/fishing.js](../src/art/chibi/fishing.js) runs her lean, roll, turn, knees and hop on springs, on top of the arm pose: she bends to look when a fish comes, winds with her shoulders and knees, is towed toward the water on small steps when the player does not pull, digs in when they do, hops with the catch and staggers when it gets away. The rod's grip moves with her (`b.at`). The rig does not reset her roll, so `roll` adds only the change.
- **Splashes follow the fight.** Each tail beat throws water, more against a pull and more for a heavy fish. Held hard, or at the lift, it thrashes at the surface; turning throws a fan of drops; a tight line drips where it meets the water. All in `water` in [waterView.js](../src/art/fish/waterView.js), from fixed pools in [splash.js](../src/art/fish/splash.js), in the same three draws.

## Sound

[fishing.js](../src/audio/fishing.js) follows the water and handle animations. A plunge or breach uses a `splash` take from `fauna.mp3`. A tail slap uses `wet` from `contacts.mp3`. Each impact plays one recording and stays quiet if it is unavailable. Droplets, reel and running line use recorded slices of detail.mp3. Motion loops use the exact start and end of their own slice.

- `waterView.js` calls `hear(name, size, side)` in the frame it draws each splash, including every group of drops landing. A new splash must call it too. Size sets loudness and pitch, side sets left and right.
- `fishingFlow` in [fishingCue.js](../src/ui/fish/fishingCue.js) gives the reel's speed, the line running out and its rush through the water each frame. The ratchet clicks on `session.clicks`, the same count that turns the drawn handle.
- Quiet fishing plays the water at 32% and skips the clicks. The loops stop when the cast ends, on mute, and with the sound graph.

## Settings

Auto-fish plays the whole cast with nothing to touch. Quiet fishing strikes and lifts on its own and never snaps the line. Longer timing windows gives 65% more time to strike and lift. Sound captions name the bite, each kind of run, the jump, the splash and the bigger fish.

## Memory

Follow the [A–D memory checklist](memory-framework.md#memory-checklist). A session owns its water view and releases it when it closes. Species geometry and ink belong to the shared fish art and are never disposed by a cast.

## Check a change

1. `node --test tests/unit/{handline,angling,fishing-h,fishing-dial,fishing-waters,fishing-every-fish,boat-fishing,shoal,stagec,stagec-art}.test.mjs` covers the rules, every species in every water it lives in, both boats, cleanup, the camera framing and where she can cast.
2. `npx playwright test stagec.spec.js -g "fishing:"` lands a fish by keyboard. `npx playwright test stagec.mobile` casts, strikes and winds by touch. Both work the float with `temptBite`. After the first real twitch it brings the nearest fish over, because a wary one can need more game time than a software renderer draws in ten minutes. How long each kind takes to tempt is checked in `shoal.test.mjs`.
3. Look at phone size: lake bank, pier, river, waterfall pool, harbour, lighthouse rocks, rowboat and skiff. `window.__fishPause = true` freezes the cast, `window.__fishSt` is its state, and `__game.G.ui.fish.view.rating.best` is 0 when nothing hides the fish or her.
4. Try it on a real iPhone. Browser emulation cannot show how a flick feels.

### Fishing after rain

While scenery stays in summer, every fish season is available. Habitat, time and weather still matter. The Lord of the Lake and Silver Wanderer can bite at night during rain and for the remainder of that same night after a shower. The next morning resets the window. Their rarity weights stay unchanged. This uses the saved clock, so a player can reload after the rain without losing the opportunity. Test with `node --test tests/unit/collection-progression.test.mjs`.
