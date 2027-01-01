# The daybook: Sota and Ren's days

Sota and Ren used to walk the loop all day with a ball and a basket. The daybook gives each a home, a bedtime and a
different day every day. It is the pilot for the other villagers, so read this before giving another one a daybook.

| Part | File |
|---|---|
| What they can do, where, for how long, and the choosing | [`src/npc/daybook.js`](../../src/npc/daybook.js) |
| The poses and their motion | [`src/characters/rig/activities.js`](../../src/characters/rig/activities.js) |
| What they hold | [`src/characters/rig/activityItems.js`](../../src/characters/rig/activityItems.js) |
| Shared clocks, and which sound falls on which frame | [`src/animation/hobby.js`](../../src/animation/hobby.js) |
| Recorded contacts and custom effects | [`src/audio/hobbyClips.js`](../../src/audio/hobbyClips.js) |
| Their conversations, some tied to a `stage` ([village talk](village-talk.md)) | [`src/talk/chats/sota.js`](../../src/talk/chats/sota.js), [`ren.js`](../../src/talk/chats/ren.js) |
| Passing remarks while doing it (`stage` lines) | [`src/talk/profiles.js`](../../src/talk/profiles.js) |
| Preview | `/activitystudio.html` ([`studios/activity.jsx`](../../studios/activity.jsx)) |
| Tests | [`tests/unit/daybook.test.mjs`](../../tests/unit/daybook.test.mjs), footprint audit |

## What KT picked, 28 December 2026

- Build Sota and Ren first, as the pilot.
- All poses as pictured: Sota 1 to 9 (`free`, `net`, `stalk` and `swing`, `jar`, `hide`, `kick`, `ball`, `ants`) and Ren 1 to 8
  (`free`, `book`, `sketch`, `paint`, `step`, `hug`, `show`, `bread`), with the large net (C, scale 1.25) and the large
  jar (C, scale 1.6).
- Sota's mouth is closed in a small smile. It opens when he talks, and for a moment when he catches something or starts
  kicking the ball.

## How a day is chosen

- An activity is a list of legs. Each leg is a place to stand, what to face, a script of poses and a length.
  Time only counts after arriving, and stops while someone is talking to them.
- Each part of the day has its own list. A third of it sits out each day, a different third the next. The rest is dealt
  from a shuffled bag. The same activity, or the same kind of activity, never follows itself while there is another choice.
- Rain sends them under the eaves or indoors. An invited lake visit or the northern insects come first when due.
- Sleep comes from the time of day, so they are home after loading a save at night. Every third day one of them stays up:
  Sota for the moths at the lanterns, Ren for the stars. Never both on the same night.
- When she comes close, Sota hides the jar and then shows it. Ren hugs the page, and shows it only from one heart.
- Nothing is saved. The day number seeds the order.

## Adding an activity

1. Add the pose to `activityPoses`, check it in the studio with motion (`t` and `span`), and show KT.
2. Add the activity with a spot from `verge`, `spot` or `onHouse`. Keep it on level, dry ground, off the road and outside her yard fence (the unit test checks both the stops and the walks). `dayRoute`
   leaves the road where the ground between is dry.
3. Add at least three lines for its `stage`.
4. If something touches something, add the frame to `hobbySound` so the sound and the movement share a clock.
5. Run the daybook tests and `npm run audit:footprints`.

The easel is a moving actor of radius .07 while it stands, so others walk round it.
