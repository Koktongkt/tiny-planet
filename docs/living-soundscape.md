# Tiny Planet living soundscape

This is the shared audio contract for web, installed apps, native ports, editors and future engines. Keep timing, mix controls and source ownership consistent across targets. Map these behaviours to each platform's audio APIs. The web adapter lives in [src/audio](../src/audio/README.md).

## One cause per sound

Ship clean instrumental masters. Never load a combined scene preview as a track, ambience loop or fallback. Store reviews separately from game assets. A music-only audition must contain no voices, animals, weather, incidental movement or actions. A location bed can contain diffuse crowd murmur or foliage, never an identifiable event that can disagree with the simulation. Avoid the same source in both a bed and a close recording.

| Source | Owner and trigger | End condition |
| --- | --- | --- |
| Music | Score director, time, weather and sustained region visits | Overlap themes before the quiet tail |
| Water, wind, crowd | Shoreline, weather or active market, weighted by listener position | Fade past boundary or indoors, release inactive recordings |
| Wildlife | Animal state, distance, species and individual cooldown, animation contact | Cancel queued calls on departure or sleep, fade continuous sounds |
| Villagers | Speaker, dialogue page or actual social reaction | Stop on interruption, avoid simultaneous greetings |
| Movement | Foot contact, surface, wetness and speed | No timer while idle or travelling as a passenger |
| Work, gathering and transport | Owner, tool and animation event, engine speed or wheel contact | Cancel on interrupted action, despawn or dismount |
| Interface | Local action, no world position | One cue per accepted action |

Keep one listener per active player and one mixer per session. For positional events provide a stable source ID, cue ID, local event sequence, simulation time and current position. Suppress repeated contacts for the same event. For loops update the same voice, then fade, stop and release it. Project world direction onto the listener's local tangent plane and camera right axis. Use surface distance on the planet and room coordinates indoors. Keep focus sounds intelligible on mono devices. Lower competing layers during conversations.

Preserve mute, independent volumes, captions and quiet fishing. Stop background playback and handle audio interruptions without creating duplicate graphs. Follow the [memory checklist](memory-framework.md#memory-checklist). Load after activation, share short effects, stream long cues where supported, bound decoded audio and cancel stale loads. Check a round trip for retained buffers, voices and requests. Measure actual targets separately from emulation.

## Four listening checks

1. Village square in sunshine. Walk in and out of market range. Stop walking and stop the cook independently. Check that the stove, footfalls, Pip and the instrumental each respond only to their own owner.
2. Camphor forest in late afternoon. Turn the camera near a bird, let an animal leave and listen while stationary. No scripted chorus or baked footsteps.
3. Lake at sunset. Let the ducks move away, interrupt a cast and stop rowing. The water continues without a repeated quack, splash or paddle.
4. Cottage on a rainy evening. Change rain intensity, extinguish the fire, put away the book and let Mochi leave. No noise from an inactive source.

Solo each layer, test all muted and music off, then repeat on desktop, mobile and installed builds. Check headphones and mono. Verify old preferences, reload, suspend and resume. Record gaps explicitly. These are acceptance scenarios, not claims that every source is already wired.

## Delivery plan

| Milestone | Phases | Deliverable |
| --- | --- | --- |
| A | 1–3 | Audit, listening and performance baseline. Recheck full-length tracks and physical devices at validation |
| B | 4–7 | Mixer and preferences, spatial listener, streaming and cache limits, priorities and transitions |
| C | 8–11 | Review isolated originals from the four auditions, themes, arrangements and loop edits |
| D | 12–15 | Regional dwell, time and weather transitions, continuous playback |
| E | 16–20 | Local ambience, weather, interiors and shoreline separation |
| F | 21–25 | Pets and wildlife by species and behaviour |
| G | 26–30 | Individual villager voices and emotion |
| H | 31–34 | Routines, occupations and social interactions |
| I | 35–39 | Movement surfaces, gathering, crafting, cooking, fishing and donations |
| J | 40–43 | Rail, rowing, sailing and special encounters |
| K | 44–47 | Levels, accessibility, controls and mobile tuning |
| L | 48–51 | Whole-world listening, regression, 3D smoke, memory and device checks |

## Current implementation at B4

[Layer routing](../src/audio/layers.js) adds device-local controls under the existing master. Music stays separate. Sounds retains its existing effects gain for gameplay, nearby pets, dialogue, footsteps and interface cues. Animals also adjusts ambient wildlife independently of weather. Ambience controls outdoor beds, market, train bed and roof rain. The new controls are stored in tp-audio-layers-v1, separate from progress. Missing settings default to unity.

Run `node --test tests/unit/audio*.test.mjs tests/unit/stagec-art-weather.test.mjs` and the [mobile mixer test](../tests/smoke/layers.mobile.spec.js). Verify that reducing Animals leaves footsteps and weather intact. The cottage plays recorded roof rain at 32% of the museum roof input.

## B5–B7 runtime behaviour

**B5 • Location.** The listener uses the camera's right vector in planet coordinates. At 10 Hz the mixer follows the market and Pip. Mochi uses lateral room position. Forest calls, the tea stall bell, Daikichi's wok and the mill axle take their positions at the event. Pass a planet direction as `source` to `fx` and optionally a cutoff in world units as `range`. Use an existing attenuation curve or the shared range, never both. Indoor and off-planet sounds need their own coordinate system. Keep UI, dialogue and the score centred. Mono playback retains distance gain.

**B6 • Lifetime.** On browsers that grant playback per element, keep both players available across repeats and crossfades. [Prime them](../src/audio/music/slots.js) with one silent PCM sample during the first eligible gesture and reuse their source nodes. In browsers, [stream.js](../src/audio/music/stream.js) connects a media element through a silent gate before play. One stream can play while one starts or fades. Superseded requests close and release their URL. The game warms the player module without decoding entire music files. The native browser still owns its streaming buffers. A failed stream uses a working song for the same place. With none, the place stays quiet and is asked again after 10, 20, 40, then every 60 seconds, or at the next tap; no other music stands in (KT, 29 December 2026: the first score, made in code, kept coming back this way, so it was removed). A song has twelve seconds to start, counted in one-second steps so a frozen page does not use them up. Muting and hiding pause streams. The session owns one shared [detail bank](../src/audio/detailIndex.js) for tactile feedback, people, tools and fishing. Keep the mono recording below 28 seconds. Release the buffer and abort any unfinished fetch on graph disposal.

**B7 • Clarity.** Dialogue eases music down to 55% and fishing to 78% of its current weather and camera mix. Dialogue wins when both apply. Physical contacts and interface accents in [sfx.js](../src/audio/sfx.js) share twelve voices. If necessary interrupt the oldest voice at the lowest eligible priority. Dialogue, footsteps and village life have separate limits.

Run `node --test tests/unit/soundscape.test.mjs tests/unit/music-crossfade.test.mjs` in addition to B4 checks. Test camera reversal at a fixed source, sudden backtracking while streaming, a missing URL, suspend and resume, disposal and action interruption. Record real device results separately. The next content milestone reviews isolated music before adding regional tracks. The four mixed previews remain listening references only.

## Milestone C • Approved instrumentals 01–09

Selected on 29 December 2026. Keep A for Sunny Afternoon (11), Keeper’s Peak (16) and Train (18). Use the complete B takes for the other 17 slots. Each number has one recording across the two volumes. These individual stereo MP3s were generated with Sound and level-matched for review. Keep the separate effects and ambience out of the score. The director streams both volumes on demand. Apply −2.8 dB per recording before the music bus. For Kite String only, trim a further 1.5 dB and soften the upper strings with a −4 dB peaking filter at 2250 Hz (Q 1.15). Keep the original master intact.

| Instrumental | Setting | Seconds | LUFS |
| --- | --- | ---: | ---: |
| [Hello, Little World](../src/audio/music/volume-01/01-Hello-Little-World.mp3) | Main Theme | 22.8 | -20.0 |
| [The Long Way Home](../src/audio/music/volume-01/02-The-Long-Way-Home.mp3) | Daytime Walk | 20.3 | -20.0 |
| [A Basket of Peaches](../src/audio/music/volume-01/03-A-Basket-of-Peaches.mp3) | Village Square | 22.2 | -20.0 |
| [Hide and Seek](../src/audio/music/volume-01/04-Hide-and-Seek.mp3) | Camphor Forest | 22.5 | -20.0 |
| [Flags on the Pier](../src/audio/music/volume-01/05-Flags-on-the-Pier.mp3) | Harbour | 21.6 | -20.0 |
| [Skipping Stones](../src/audio/music/volume-01/06-Skipping-Stones.mp3) | Lakeside | 22.7 | -20.0 |
| [Apricot Skies](../src/audio/music/volume-01/07-Apricot-Skies.mp3) | Sunset | 24 | -20.0 |
| [After the Lanterns](../src/audio/music/volume-01/08-After-the-Lanterns.mp3) | Lantern Night | 24 | -20.0 |
| [Two Cups of Tea](../src/audio/music/volume-01/09-Two-Cups-of-Tea.mp3) | Cottage | 23.6 | -20.0 |

## Milestone C • Approved instrumentals 10–20

| Instrumental | Setting | Seconds | LUFS |
| --- | --- | ---: | ---: |
| [First Light](../src/audio/music/volume-02/10-First-Light.mp3) | Morning | 23.1 | -20.0 |
| [A Pocketful of Sunshine](../src/audio/music/volume-02/11-A-Pocketful-of-Sunshine.mp3) | Sunny Afternoon | 42 | -20.0 |
| [Under the Eaves](../src/audio/music/volume-02/12-Under-the-Eaves.mp3) | Rain | 23.7 | -20.0 |
| [Kite String](../src/audio/music/volume-02/13-Kite-String.mp3) | Meadow | 22.1 | -20.0 |
| [Honey Hop](../src/audio/music/volume-02/14-Honey-Hop.mp3) | Bee Farm | 23.2 | -20.0 |
| [Step by Step](../src/audio/music/volume-02/15-Step-by-Step.mp3) | Rice Terraces | 22.1 | -20.0 |
| [Above the Clouds](../src/audio/music/volume-02/16-Above-the-Clouds.mp3) | Keeper’s Peak | 42 | -20.0 |
| [The Curious Cabinet](../src/audio/music/volume-02/17-The-Curious-Cabinet.mp3) | Museum | 22.3 | -20.0 |
| [The Little Railway](../src/audio/music/volume-02/18-The-Little-Railway.mp3) | Train | 40 | -20.0 |
| [Full Sail](../src/audio/music/volume-02/19-Full-Sail.mp3) | Sailing | 24 | -20.0 |
| [One Last Page](../src/audio/music/volume-02/20-One-Last-Page.mp3) | Bedtime | 23.5 | -20.0 |

## Milestone D • Adaptive playback on every platform

12. Use the player's location. Start with 01 on the first clear daytime outing. Require 5 continuous seconds in a district before choosing its theme. Passing through or looking around in orbit does not qualify. Alternate local music with the daytime rotation (02, 11, 01) when staying put.
13. Use world time. Morning starts at 05:30, day at 09:00, sunset at 16:30 and night at 19:00. Outside, rain takes precedence above 50% strength and clears at 20% or below. Morning, sunset and night take precedence over district music.
14. Home, bedtime, museum, train travel and sailing take precedence over weather and bypass the district timer. Keep the current recording until its replacement can play. Crossfade on the music bus. Leave the place quiet when streaming is unavailable.
15. Start the next stream 1.9 seconds before the outgoing recording’s quiet tail, even for a repeat. Skip the first 1.5 seconds of near-silence on Above the Clouds. Measure each tail from the last 100 ms window above −35 dB RMS in mono. Once playback starts, overlap both streams for 1.4 seconds with matched sine and cosine fades. Release the outgoing slot after the fade. If playback has already ended, request the next cue immediately. Never pause or restart independent ambience, movement, animals or dialogue with a song.

### Districts and ruins · 29 December 2026

Use the [playable district boundaries](../src/audio/music/districts.js) independently of distant ambience. Check the Hidden Court and trail, both Camphor sites, the market and headland, the dry lake bank, the Wind Compass and mill, the hive garden and the terrace hut. Keep the current music playing through short crossings. Check a sustained visit, the return to daytime music and a repeated indoor cue.

[Stone responses](../src/audio/ruins.js) belong to Sounds. Neither approaching nor using a stone changes the music selection or playhead. Keep the treasure fanfare on successful digs. Warm one mono bank around the four relevant districts, release it on departure or mute, and use only a short stone resonance on a cold cache. Never queue a delayed second response. Pan from the object, using the shared listener and effects limit.

| Site | Trigger and response |
| --- | --- |
| Wind Compass | An accepted eight-second pulse starts a stone impact with a rising gust and glass flecks. |
| Hidden Court | Touching the sacred stone releases a bronze resonance. Keep the three-second cooldown. |
| Planting Stones | A tracing hand wakes a dry scrape and shimmer. The workshop note stays separate. |
| Rain Basin | Looking in sounds a hollow water drop and a rippling echo. Admiring mushrooms stays separate. |
| Lake seal | Rowing in or inspecting starts one submerged pulse. An inspection within its first three seconds shares that pulse. |
| West column | Only the lit column answers on its existing days, with the rower nearby. Use the column position for the reply. |

Check with `node --test tests/unit/audio-{districts,landmarks}.test.mjs`. Cross the lake ring and immediately inspect on an answering day. Listen for one activation and a softer reply four seconds later. Repeat with Music muted, then with Sounds muted.

## Milestone E • Environmental sound

16. Read the same breeze and local gust position as vegetation. Pan canopy rustle with passing gusts and soften the grass layer under cover or in rain.
17. Follow the nearest point on the river. Centre the cascade on the waterfall foot and taper over 4.6 world units. Reduce river detail where it meets the falls, lake and bay.
18. Keep lake laps, sheltered dock washes and ocean breakers separate. Breakers fade on both sides of the coast within three world units. Exposed wind continues offshore. No rowing, gulls, market or boat motion in these layers.
19. Follow continuous rain strength and wind exposure. Lower environmental detail during dialogue and fishing. Use smooth gain and pan ramps independent of the music director.
20. Filter exterior sound indoors. Retain 8% of nearby river, falls, dock and canopy at home and 17% in the museum before filtering. Roof patter follows Ambience and bypasses the exterior filter. Orbit removes close environmental detail.

### Field recordings and habitats

[Field loops](../src/audio/fieldLoop.js) load separately when audible. Each has one pending request at most. Start at a random point between the 120 ms seam handles, fade on departure and cancel stale loads. Retry failed loads after ten seconds if still audible. [Close detail](../src/audio/localAmbience.js) separately selects one recording for lake laps, breaking surf or the cottage hearth. Fire follows fuel, heat and distance to the stove. The recording includes its ember sounds. At 48 kHz the largest close loop holds about 2.44 MiB and the separate ruin bank about 3.11 MiB.

| Place | What to listen for |
| --- | --- |
| Windmill Meadow | Wind softens over grass. Grass follows the [field edge](../src/audio/habitats.js) and quiets in the mown yard. The [mill](../src/world/MeadowField.jsx) sounds one soft wooden contact per half-turn, pitched to speed and silent beyond 3.8 world units. Alternate the two axle contacts as the sails turn. Kite cloth catches on a taut line and a net swish follows the sweep. |
| Tall grass, paddy banks, forest, bee farm, grove, glade, orchard and heath | One quiet cricket recording follows [local colonies](../src/audio/habitats.js) on Animals. Each of the 15 patches takes independent rests on the wind clock. Use the strongest local level and blend direction across overlapping patches. Fade in as `night` rises from 0.22 to 0.88. Fade out as `rain` rises from 0 to 0.72. |
| Square, museum entrance, summit, harbour and open water | No cricket bed. Check again indoors, in orbit, on the train and while rowing or sailing. |
| Bee farm | [Hive and nest activity](bee-farm.md) controls the daytime bee recording. Turn the camera to hear the hive direction. |
| Rice terraces | Stand close to a lower pool for a trickle. Heavier drops follow occasional paddle exits at the wheel. |
| Birch and orchard | Leaf cover blends in at the tree line. Birch strikes follow each visible notch. |
| Animals | Listen for Pip on planks, cat landings, sheep grazing, the first wings in a flock and branches bending under monkeys. Check the Animals slider. |

Turn the camera beside the falls, cross from the docks to the coast and compare rain under both roofs. Check `tests/unit/audio-habitats.test.mjs` before moving a colony or changing a boundary.

### Kinako and Mochi · 29 December 2026

Share one [decoded recording](../src/audio/mochi.js) with independent mouths, recent takes and purr gates. [Kinako](../src/audio/kinako.js) mews at hand contact, purrs during her lean and can meow on landing safely after a chase. Keep ordinary naps and returns quiet. Use the Animals bus with the calico’s planet position. Mochi stays in the cottage with room-local distance. Check `node --test tests/unit/kinako-audio.test.mjs`.

## Milestone G • Villager voices

26. Use one dialogue voice at a time on the Villagers control. Keep the wordless clips independent of music. Warm a nearby speaker and retain at most two decoded mono banks. Skip the current cue if its recording is unavailable after 350 ms.
27. Key profiles by the stable dialogue ID. Check both the movement cast and dialogue profiles on every release, including the store keeper, farm family and harbour merchants. Keep each resident's register, resonance, timing and greeting consistent between scenes.
28. Trigger one greeting when opening a conversation and a brief reaction on page changes. Play a farewell on completion. Dismissal, scene changes and gifting cancel the conversation without a farewell.
29. Prefer explicit gift outcomes for delight or disappointment. The current English dialogue uses punctuation and text cues for questions, surprise, laughter and other responses. Localized scripts should provide equivalent expression tags.
30. Project the speaker onto camera right, taper to silence at 2.8 world units and cancel when the actor becomes unavailable. Suppress rapid repeats within 390 ms. Never replay queued pages on resume. Keep nearby work and incidental social interactions independent of dialogue.

### Conversation voice review

Use the existing dialogue keys, including `angler` for Jiro. The dialogue writer can add an optional `emotions` array aligned with `pages`. For example, `{pages: ['…','…','…'], emotions: ['hello','curious','laugh']}` works regardless of language. The [village conversations](characters/village-talk.md) write the tag in front of the line. Use `soft` for an ordinary take said quietly, or `hello`, `chat`, `curious`, `happy`, `laugh`, `surprise`, `sad` or `bye`. Gift outcomes take precedence. Missing or unrecognized hints leave the existing greeting and text inference in place. Normal completion already plays a farewell.

All 29 residents, including Momo and Koharu, have an approved mono bank in [reactionIndex.js](../src/audio/reactionIndex.js). Each has eight primary reactions and alternate greetings, replies, questions and laughs. Read offsets and durations in seconds. Rotate takes independently per speaker and emotion at the recorded speed and pitch. Keep only take flags across bank eviction. The session owns and releases the two decoded banks. Keep the nearby speaker warm while choosing a gift.

The keepsake shelf in the cottage replays one take of a neighbour who isn't there: `recall(key, feeling)` in [dialogueVoice.js](../src/audio/dialogueVoice.js), at half the level of a talk, without direction or distance, one at a time. It reads a cue as a talk does, waits for the bank to load and stops when the shelf closes.

[Conversation delivery](../src/audio/conversation.js) uses the cue written in front of a line (`laugh: …`), in talks, stories and passing remarks alike. A line without one falls back to what its words show. Keep quiet lines at 86% of ordinary dialogue gain and give strong automatic reactions a quieter reply between them. Only heard cues affect the next page. Authored tags and gifts retain their intended delivery. Avoid adding a second goodbye after a tagged farewell.

The first page of a talk is read as a greeting. For a response or a passing remark, which greets nobody, use `greetingPage: -1`. A one-page social reply can set `emotion` in the object passed to `__sbSay`.

Hoshino also speaks on entering Give and after a successful handover at his staffed desk. The visible indoor curator uses the same bank as the outdoor scholar. Opening Museum from an outdoor conversation uses a short reply and keeps the outdoor distance check. Browsing exhibits, returning to Give and leaving items in the unattended ledger do not call his voice. Donation effects remain independent.

If a nearby actor is still becoming visible, give the current cue the same 350 ms window as the first decode. A new page, dismissal, mute or interruption invalidates pending playback. Never replay missed pages. When she comes back to a talk after a gift or a lesson, the line she has already heard stays silent (`TALK.whole`). Validate a cold greeting and two neutral replies at the lake, rapid taps, switching villagers and a muted return. Confirm audible consonants on a small speaker with background layers enabled. Run `node --test tests/unit/{conversation,dialogue-voice,recorded-reactions,villager-voices}.test.mjs` before review.

## Milestone F • Animal events

21. Pip and Mochi retain their own recordings and local behaviours.
22. Time sheep calls to bleats, rabbit chewing to grazing and meadow birds to perching and takeoff.
23. Keep forest calls at the animal's current position. Use separate squirrel calls and nut bites. Let monkeys vocalize briefly during social and playful actions.
24. Use the duck family's watch, dive and shake poses, frog throat pulses, bank entries and the gull flight state. Share impact sounds between frogs and turtles.
25. Use individual and species cooldowns, rotate takes without immediate repeats where possible and vary playback rate within 4.4 percent. Apply the Animals slider, listener range and camera pan. A missed animal call stays quiet.

## Milestone H • Village life

31. Sample the existing action state. Use dough pressure, wok activity, tea flow and cup return, the notebook, delivery, harbour stock and scale contact.
32. Match broom strokes and jar placement to shop time, water to the active watering can, and planting and hoeing to the farm clock. Share short material recordings across related actions.
33. Use the existing character profile when a resident chats, laughs, waves to a friend or reacts during play. Limit incidental voices to one at a time, at least 1.8 seconds apart and nine seconds per speaker. Give a voice up to 450 ms to load, then drop it.
34. Keep four simultaneous local effects across both banks. Update distance and pan at 10 Hz and fade interrupted sounds. Player dialogue and fishing suppress social replies and soften other activity. Silence close sounds indoors, in orbit and when hidden. Route work and voices to Villagers independently from the score.

[Daybook](characters/daybook.md) and [village moments](characters/village-moments.md) share their pose clocks with [hobbyClips.js](../src/audio/hobbyClips.js). All 73 use short recorded takes, including humming, imitations and props. An unavailable contact stays silent. Animal clips use Animals, so Sachi singing and a songbird have independent controls and cooldowns.

Use foleyIndex.js offsets in seconds for the two mono banks (34 wildlife and 24 work slices). Together they transfer about 448 KiB after activation and occupy about 8.4 MiB of decoded PCM at 48 kHz. Release both on graph teardown. Review mixes stay outside game assets. Test interruptions, rapid repeat contacts, camera turns, hidden sources, distance, mute and scene changes on each platform.

## Milestone I — movement and activities

| Phase | Trigger and playback |
| --- | --- |
| 35 | Schedule one step per planted foot. Choose grass, stone, wooden floor, bridge, packed earth, shore sand or track gravel at contact. Add a wet layer outdoors while damp. Use clearance above the walkable surface so a raised deck remains audible. |
| 36 | Match the grip to the gathered material and play the satchel separately at stow. Fireflies stay silent at grip. |
| 37 | Follow workshop and kitchen actions, including sewing, hammering, chopping and stirring. Cancel pending sounds when leaving the activity. |
| 38 | Follow handline transitions and reel motion. Quiet fishing keeps captions, uses 32% cue gain and skips reel clicks. [fishing.js](../src/audio/fishing.js) plays each splash in the frame it is drawn, and the reel and line from the handline's own speed ([fishing guide](fishing.md#sound)). |
| 39 | Play a display or ledger sound once per successful museum batch. Individual direct donations retain their own feedback. |

[Physical actions](../src/audio/objects.js) use shared recordings. The 33 slices in `contacts.mp3` cover ground and hand contacts and occupy about 3.7 MiB at 48 kHz. `field/objects.mp3` adds doors, gates, the axle and other short actions. Other sounds borrow from the activity, fauna and village banks. Use a recorded alternate where available. Skip missing contacts without emitting a synthetic blip or playing them late.

The villagers' stories use the sounds that are already here. Two names borrow a recorded slice at another pitch: `buoy_bell` (the bell, a little lower, from the third buoy, heard within nine world units) and `tune` (the flute). Mio's tune is one list of notes in three parts (`hum` in [coastwork.js](../src/stories/things/coastwork.js)), and it comes from whoever hums or plays it: her, or Jiro by the lake. It runs on Sounds, never on Music.

[Door timing](../src/home/doors.js) starts with a silent reach. The fade and scene change are silent. At the cottage, play the opening at hand contact (300 ms) and the closing once as the door swings back. Pip and the player share the door. The museum plays its own heavy latch at the handle and has no closing animation. On a fresh save, check that stepping outside leaves the walking tutorial pending until the player walks outdoors. Tutorial progress is silent, including after arrival. The garden gate has its own open and close sounds and loses its squeak after repair. A blocked gate stays silent. Check `node --test tests/unit/{audio-i,door-contacts}.test.mjs`.

### The quest card's wind chimes

KT picked these on 2 January 2027 over a glass bell and a thumb piano. [`chimes.mp3`](../src/audio/chimes.mp3) holds one tune in three
lengths: `story_start` goes up and stays open, `story_part` comes home, `story_end` plays it through. [`tools/chimes.py`](../tools/chimes.py)
makes them from plain maths and prints the offsets for [chimeIndex.js](../src/audio/chimeIndex.js). They belong to the interface: no
place in the world, one per card, on the Interface slider. The recording is fetched when a story talk opens (`__tpAudio.warm()`) and let
go 20 seconds after a story last asked for it (128 KB, 2.5 MB decoded at 48 kHz). The card gives it one second to arrive, then stays quiet.
Check `tests/unit/{audio-field,quest-news}.test.mjs`.

## Milestone J — trains, boats and encounters

| Phase | Runtime contract |
| --- | --- |
| 40 | Use the nearest carriage and camera right for stereo position. Fade from 0.6 to 7.6 world units, filter at distance and centre on board. Keep the wheel clock, station doors, whistle, night reduction and eight-second dwell in sync with railway time. |
| 41 | Use the unwrapped rowing phase to trigger a stroke at blade entry. Reduce wake with speed, suppress folded strokes and play dock contact only on accepted, voluntary landings. |
| 42 | Use absolute skiff velocity, including reverse, to control a single looping wake. Release and mooring impacts follow actual helm transitions. Stop and fade when ashore or entering orbit. |
| 43 | A close hull flushing a swimming gull adds wings to its existing call. A nearby rower hears a quieter return from the lake seal on the west column's answering pulse. Respect the existing encounter gates. |

[Rail audio](../src/audio/railAudio.js) runs on Ambience. The recording includes the sound of wheels crossing rail joints. Its speed follows the train and it stops at the platform. Braking, doors, bell, departure whistle and chuffs share the carriage filter and position. Boarding and alighting remain player actions on Sounds. Check `tests/unit/audio-rail.test.mjs`.

Route boat contacts and hull through effects, and gull wings through Animals. The mono voyage bank holds four strokes, three hull contacts and a crossfaded wake. Release it with the audio graph. Never replay a missed event after a load or interruption.

## Milestone K — mix, accessibility and memory

| Phase | Behaviour to preserve across platforms |
| --- | --- |
| 44 | Use [actual market occupancy](../src/audio/marketCrowd.js). Require a working stall and at least two participants including workers. Pan toward the group and soften it at night and in rain. Stop the crowd and restore the background when stalls empty. Prioritize dialogue and fishing. Keep the foreground voice and player contacts distinct. |
| 45 | Offer a true mono downmix before the output compressor. Gentle mix lowers crowd and environmental levels and reduces peaks with a lower threshold and output trim. Keep captions available while muted. |
| 46 | Store Mono audio and Gentle mix on the device in tp-audio-output-v1. Both default off. Reset layer levels restores the five independent sliders to full strength and leaves master, music, effects, mute and accessibility untouched. Announce slider values as percentages. |
| 47 | Fetch the boat bank near the lake or harbour or when aboard. Share the pending load and release it after 18 seconds away. Cancel on mute, departure indoors or disposal. Do not queue missed contacts. This avoids retaining roughly 2.6 MiB of mono PCM at 48 kHz away from water. |

### World sound detail

The shared [detail](../src/audio/detailIndex.js) and [outdoor](../src/audio/outdoorIndex.js) banks are original generated effects edited into short mono contacts. Together they transfer about 269 KiB after unlock and retain about 7.14 MiB decoded at 48 kHz. They replace the procedural hobby and reward cache. The packed-earth variants borrow the existing footstep recordings and retain about 0.24 MiB. All use the existing audio context. No extra loader runs on the title screen.

Keep short transitions warm for eight seconds. Release the outdoor bank after going inside and both banks in sustained orbit. On master mute, hidden page or disposal, drop both immediately. Ignore old requests and missed cues. Check `window.__audio.detailBytes` for these two buffers and `window.__audio.E.fieldBytes` for outdoor loops. These counters do not include all decoded audio or native browser memory.

Test the approach from the open square to the stalls in rain and cross all five station shelters. Check the waterline with the camera facing both directions. Turn away during a slow decode, switch to orbit, board the train and enter the cottage. A shore recording must only continue while that water remains audible. Check the empty market, talking over a working stall, a night meadow in rain, returning from a hidden tab, mono and Gentle output, and independent mutes. Keep changes to the score and villager performances separate from this pass.

### Coverage through main PR 277

The nine nature items share pickup timing with the satchel. Apples use a soft landing on the visible fall, followed by the existing bag cue. Hay and heather use stem contacts. The glade uses soil, twig and dry grains for bonnet, shelf mushroom and dust. The cloudberry uses foliage. Mushroom bounces and stone landings follow Footsteps. The first bounce and completed rock climb emit captions. Keep the market view switch and the shared settings icons.

### Nature places, checked one by one on 28 December 2026

KT asked whether every find in the birch grove, orchard, glade and heather rocks has its collection sound. All of them do now. The birch log,
bark and sap used to be silent: they only come from chopping, and only a hand pick-up played a sound. [BirchChop](../src/world/BirchChop.jsx) now
plays each one's `pickupSound` as it goes into her satchel: a wood tap, a twig and a pour. The blue eggshell changed from a stone click to the
soft ceramic one. On the [sandy coast](sandy-coast.md), sea holly and beach grass use the stem contacts and the sand dollar the sand. Building a sandcastle
plays the sand at each pat. When you add a find that falls or drops by itself, play its `pickupSound` where it reaches her.

At 10 Hz follow the nearest moving fitted villager within 1.35 units. Use the footprint contact phase, terrain and Footsteps volume. On changing walkers, entering range, resuming after dialogue or riding a train, never replay missed contacts. The four shared wildlife and work slots give social reactions priority over the quietest incidental sound. Check `node --test tests/unit/{audio-market,foley}.test.mjs`.

Check with the audio unit suite and layers.mobile.spec.js. Compare the same market passage in stereo, Gentle and mono. Switch layers while listening, mute and return, then visit a water zone twice and verify that only one boat bank is retained at a time.

## Milestone L — release checks

Follow the four listening checks above. In the cottage, emit soft fire contacts only while fuel and visible heat remain. Use the Ambience slider and proximity to the stove. Trigger paper at the two visible page turns. A book held still and an empty chair stay silent. Inventory is the single owner of the bag cue for tree rewards.

For a release, run the audio and full unit suites, the production startup budget, desktop and mobile smoke, and the startup, journey, region and lifecycle memory checks. Check the exact pull request head against current main. Keep listening exports outside game assets. Distinguish emulated browser measurements from physical device results.
