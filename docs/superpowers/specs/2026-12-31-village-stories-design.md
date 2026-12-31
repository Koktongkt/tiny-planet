# Village stories: design

KT picked "A story for each villager" on 31 December 2026, over a better notice board and over one big village story, and approved
the first five stories (Kiko, Fuku, Masaru, Tanabe, Suzu) and the next six the same day. The plan, the reasons and every line
are in the Claude Doc "Village stories: quests, talk and rewards". This file is what the game needs to hold them.

## What a player meets
- A sign floats over a villager who has a chapter for her: an exclamation bubble for a new story, a thought for one under way. Talking to them opens it in the usual talk box.
- Every first chapter can be answered with "Not today". They ask again from the next morning, and nothing is lost.
- One chapter a day from each villager, the next one from the following morning. Up to three stories run at once.
- The journal's Quests page has a page for each running story: what has happened, what to do next, and where and when.
- A finished story leaves something in the village, and the villager's own chat goes on.

## Goals and limits
- No deadlines, no streaks, no way to fail, no points. Items are asked for only when she already knows what they are for.
- Nobody's day changes. A chapter waits until its people are where it needs them (`period`, `stage`, `near`).
- Old saves load. Save version 13 adds `stories`, and nothing else moves.
- Nothing in the first download. All of it loads with the talk, after the game has started. Phone memory is 261.9 of 265 MiB, so
  what stays in the village is small and is built only once it has been earned.

## Approaches
| | What it is | Why / why not |
|---|---|---|
| A | Stories as more notes on the errand board | One system, but a note cannot carry a talk or a turn |
| B | Stories as ordinary conversations with `after` | No new code to pick them, but chats are picked by freshness, forget items and places, and may come back |
| **C** | **A story file for each villager, read by one small pure rule-keeper** | Text stays data, like the chats. One place decides what is open, what is missing and what comes next |

C, because the writing is most of the work and has to stay plain to write and to check.

## A story file
`src/stories/<name>.js`, one for each story. `src/stories/index.js` lists who, title and when it may begin, and fetches the file.

```js
export default {
  chapters: [
    { title: 'That one', steps: [
      { with: 'baker', todo: 'See what’s wrong with Kiko’s bread.',
        say: ['I made a loaf with berries in the dough.'],
        replies: [{ you: 'I’ll ask her', back: ['Would you?'] }, { you: 'Not today', later: true, back: ['It’ll keep.'] }] } ] },
    { title: 'Something on top', steps: [
      { with: 'baker', needs: { jam: 2 }, todo: 'Bring Kiko two jars of berry jam.', say: […], replies: [{ you: 'A flower', set: { mark: 'flower' }, back: […] }] } ] },
    { title: 'Three slices', steps: [ { with: 'baker', … }, { any: [ { with: 'old lady', … }, { with: 'postman', … } ], todo: '…' } ] },
  ] }
```

| Field | Meaning |
|---|---|
| `with` | Who she talks to. Their talk uses `say`, `replies`, `next`, `back` and cues exactly as [village talk](../../characters/village-talk.md) does |
| `deed` | Instead of `with`: something she does at a place, by its id (`peg`, `ribbon-mill`). The place offers it only while the step is open |
| `any` | Several steps in any order. The chapter goes on when all are done |
| `needs` | Items taken from the satchel when the step is done. Starred items never count. Without them there is no note, only the journal's line |
| `when` | `period`, `stage`, `weather`, or `near`: somebody else has to be beside them |
| `later` | On a reply: not now. The story waits until tomorrow |
| `set` | On a reply: a choice the village remembers (the mark on a loaf, the colour of the ribbons) |
| `todo` | The journal's line for this step |
| `hearts` | On a chapter: how close they must be |
| `@name ` in front of a line | Somebody else says it. The box shows their face and name for that page |

## The save
`stories: { 'stone-bread': { ch, step, got, day, asked, set } }`: chapters done, steps done in this chapter, which of an `any` are done, the
day the last chapter ended, the day she said not today, and her choices. A story is over when `ch` reaches the last chapter.

## The parts
| Part | File | Pure |
|---|---|---|
| Rules: what is offered, open, missing, done | `src/stories/rules.js` | yes |
| List and files | `src/stories/index.js`, one file for each story | yes |
| The game's side: loads what is running, answers the talk box, the notes and the journal | `src/stories/live.js` | no |
| Signs over heads | `src/stories/World.jsx`, `things/notes.js` | no |
| Deeds at places, and what stays | `src/stories/things/` | no |
| Journal rows | `src/systems/journalPages.js` | yes |

## Taste, for KT to pick from pictures
The sign over a head, the stone loaf and its three marks, Fuku's shawl, the candle in Masaru's shop, the ribbons, and what she
collects as the stories end. KT asked for something other than the quilt on her bed and picked the keepsake shelf. What was picked
and turned down: [village stories](../../characters/village-stories.md#chosen-by-kt-31-december-2026).

## Left out for now
The other 24 stories, the notice board changes, Masaru's weekly shelf beyond the things already in the game, and the closing letter.
