# Village stories

Each villager has a story she can be let in on: four or five short chapters, told in the talk box, done with her hands, and
remembered by the village. KT picked this on 31 December 2026 over a better notice board and over one big story for the whole
village. The design and the alternatives are in the [design](../superpowers/specs/2026-12-31-village-stories-design.md).

| Part | File |
|---|---|
| Which stories there are, who tells them, when they may begin | [`src/stories/index.js`](../../src/stories/index.js) |
| One story: its words and steps | `src/stories/<name>.js`, one file each, fetched when it may begin |
| What is offered, open, missing and done | [`rules.js`](../../src/stories/rules.js) (pure) |
| What the quest guide and the journal say | [`guide.js`](../../src/stories/guide.js) (pure), shown by [`QuestGuide.jsx`](../../src/ui/glass/QuestGuide.jsx) and the journal's Quests page |
| The game's side: loads files, answers the talk box, finds people and places | [`live.js`](../../src/stories/live.js) |
| Signs over heads, and what stands in the world | [`World.jsx`](../../src/stories/World.jsx), [`Remains.jsx`](../../src/stories/Remains.jsx), [`Shelf.jsx`](../../src/stories/Shelf.jsx) |
| Deeds, places, shapes, letters and other thanks | [`src/stories/things/`](../../src/stories/things) |
| Checks | `quest-news`, `story-text`, `stories`, `story-guide`, `story-after` unit tests, [`tests/smoke/stories.spec.js`](../../tests/smoke/stories.spec.js) |

## What a player meets
- **A sign** over a neighbour who has something for her: an **exclamation bubble** for a story she has not begun, a **thought**
  for one she is partway through. Talking to them opens the chapter in the usual [talk box](village-talk.md#the-box).
- Every first chapter can be answered with "Not today". They ask again the next morning, and nothing is lost.
- One chapter a day from each villager. Up to three stories run at once.
- **The quest guide** says what to do now, in one line, with a pointer to the person or place. A tap or click opens it.
- **The quest card opens by itself** for a few seconds when she takes a story up, when a part is done and when it is over, with a
  wind chime. See [below](#the-card-that-opens-by-itself).
- **A thank-you** from a neighbour's own hands for every part she has done something for.
- The voices, poses and sounds are the ones the game already has. A chapter's lines carry the same cues as everyday talk.

No deadlines, streaks, points or wrong answers. A story never moves anybody: a chapter waits until its people are where it needs
them, so nobody's day changes (`npm run village:record` must say so).

## A story file
```js
const bakery = { period: ['day', 'morning', 'evening'], stage: ['knead', 'sell'], place: 'at the bakery' }
export default {
  keep: { what: 'A small stone loaf', end: 'Kiko’s gran made it grey on purpose. …', say: 'laugh: And if you ever find one on your step, …' },
  chapters: [
    { title: 'That one', steps: [
      { with: 'baker', when: bakery, todo: 'Kiko has something to show you.', say: ['…'], replies: [{ you: 'I’ll ask her', back: ['…'] }, { you: 'Not today', later: true, back: ['…'] }] }] },
    { title: 'Oops', hearts: 2, steps: [ … ] } ] }
```

| Field | Meaning |
|---|---|
| `keep` | What the shelf says once it is over: the thing, how it ended, and a line she hears again |
| `thanks` | On a chapter: `['grandma', 'seedpack', 2]`, who gives it, what, and how many. See [the thank-you](#a-thank-you-for-every-part) |
| `title`, `hearts` | On a chapter. `hearts`: how close they must be first. Only a last chapter asks for it (2) |
| `with` | Whom she talks to. `say`, `replies`, `next`, `back` and cues work as in [village talk](village-talk.md#one-conversation) |
| `@grandpa: ` before a line | Somebody who is there says that page. The box shows their face, and their own voice speaks |
| `*` before a line | Nobody says it: it tells what happens, in slanted letters, and no voice speaks |
| `deed` | Instead of `with`: something she does at a place (`gate`, `letter`, `ribbon mill`). Places are in `things/sites.js`, what she does in `things/deeds.js` |
| `any` | Several steps in any order. `enough: 2` when some of them will do |
| `by` | With `with`: the talk opens at a place, by what she does there (`knock`, `pour`, `cup`), not beside them |
| `stays` | A guest on a stool stays seated until she has poured |
| `starts` | What follows at once when the talk closes, by the name of a place (`race`, `lids`, `away`, `cart`) or of her photo album (`album`), so she needn't press again |
| `draw`, `sit`, `dance` | On a reply: what her hands do beside what it says (`hands` in `things/play.js`) |
| `asks` | On a deed: a letter she writes a line at a time, `[{ lead, replies }]`. Every line she can choose is right |
| `walk` | On a deed: lines that are called after her on the way, one at a time, as far as she has come |
| `needs`, `oneOf` | Items taken when the step is done. Starred ones never count. Then add `from` (a place) or `hint` (where to find them) |
| `when` | `period`, `stage`, `weather`, `hours`, `near`: somebody who has to be beside them, `home`: people who have to be at home, indoors or at their own door, or `on`: an evening or a tea day in the village's own [calendar](../../src/stories/things/calendar.js), which the guide names ("in 3 days, in the evening"). With `stage`, `place` says it in words. `at`: the ground they must be standing on (`floors` in `live.js`), when one stage happens in several places |
| `tomorrow` | This step waits a night, in the middle of a chapter |
| `set` | On a reply: a choice the village remembers |
| `todo` | One line for the guide, up to 42 letters |
| `learn` | On a chapter: a recipe she has now been taught |
| `after`, `wait` | On a chapter: it needs another story to have come so far (`['sock', 3]`), and what the guide says until then. In `index.js`, `from: { after }` does the same for a whole story, and `pair` lets it run beside its other half |

Progress is `s.stories[id]` in the save (version 13): `{ ch, step, got, day, asked, set, done }`.

## Making a step easy to find
- `todo` names the person or the place, and starts with what to do.
- From far off nobody can see what a villager is doing. The guide then goes by the time of day alone and points the way. Give a
  `stage` a `period` as well, so it can say "In the daytime" at night. Somebody indoors is "outside again" later.
- Leave a chapter a wide window. Look the hours up in the [village record](village-record.md): Masaru is away from his counter
  for half an hour just before sunset, so his last chapter may also be told on his bench, until he shuts.
- Fuku's last chapter needs Ishi beside her. He is there every night.
- A story's own place wins the E key over an ordinary chat with whoever happens to stand there.
- Where trees or a roof get in the way of the usual view, give the deed its own (`DOOR`, `LOW`, `PORCH`, `table` in
  `things/body.js`, `JARS`, `WALL`, `BOX` in `things/play.js`, or `FIELD`, `GATE`, `SHORE` and others in `things/fieldwork.js`, `PIER`, `ROCKS` and others in `things/coastwork.js`): `talkAt(…, { shot })` keeps it until the talk is over. Look at it with the
  talk box open. When the thing itself has to be seen, let her stand beside it (`stand`) and look past it (`aim`), or her back hides it.
- Something she follows (the petal, the floury bee: `things/follow.js`) goes only as far as she has come and waits for her there.
  If she wanders off it starts again from the beginning. Nobody can lose it.
- A scene she only watches (Margaret swimming off, the bottle setting out, the heron, the Mayor at dusk) uses `film(shot)` in
  `things/coastwork.js`. The view belongs to the scene: it lets go when the scene is over or when she walks away, and however slowly
  the game is drawn, it never lets go too early. Buttons and the talk bubble are put away for as long (`G.watching`).
- A place at sea has `sea: true` in `things/shores.js`, with a wide `reach`: nobody can stop a boat on a spot. What she hears less and
  less on the way out (`walk`) tells her she is going the right way.
- While a talk is open, the yellow marker over a place and the button for skipping stones are put away.
- Before giving a scene a place, look up who stops there at that hour in `npc/villagers/`. Kenta's box is on the big pier because Mina
  spends her evenings at the end of the small one.

## What stays when it is over
| Story | In the village | From then on |
|---|---|---|
| Kiko, Stone bread | The grey loaf with her mark, on the counter with a card | A loaf on her own step the morning after rain, or after a day that wore her out (30 energy) |
| Suzu, Who lends the wind | Five ribbons in her colour, flying the way the wind goes | Suzu knows tomorrow's weather (a round button) |
| Tanabe, The one who fixed the gate | The gate shuts without its squeak | A letter every third day from somebody whose story is over, with a small gift |
| Masaru, One glove | A candle in the shop from dusk to morning | A shelf with three things for coins, new each week (a round button) |
| Fuku, The thing without a sleeve | A shawl over the red reading chair, with the stripe she chose | |
| Daikichi, The missing taste | A sailor's hat on the stall's corner post, and the harbour bowl on a slate | The recipe for a harbour bowl. He hands her one when she comes by worn out (under 25 energy, once a day, 30 energy) |
| Ishi, The bear’s half | A small bear in a coat by the great camphor, with both halves. Some days somebody has left him a nut or a biscuit | |
| Shizuka, The marmalade | Her own cup on a hook by the door, and a jar on the table | The tea she named is on the board, and she can order it on a stool |
| Hoshino, Ask about the duck | The oldest spoon on the planet, in its case over his desk in the museum, with the card she chose | |
| Natsu, The dark bit | Seven jars of moss along the path between two doors, lit from dusk to dawn | |
| Hana, The secret crown | | The crown to put on, by its place on the shelf. A flower she gives Hana is in it by the next morning, the last five |
| Momo, Goro | A low wall by Momo's steps, where Goro and his family live | Once a day she can add a stone she has found to the family, up to ten, and draws its face or takes one of three |
| Kenta, Number forty-two | His rocks on the rail of the small pier, with their numbers and names | He races her to the lamp again whenever he is on the big pier (a round button) |
| Sota, The explorer club | Nine jars on a shelf by his wall, all without a lid | Most days somebody is visiting, somebody different each time. A beetle badge for her satchel, by its place on the shelf |
| Koharu, A letter to the queen | A sign with the three rules at the bee farm. Rule three is the one she wrote | Now and then a letter to the queen in the little door, which she answers |
| Aiko, The button | | The blue jacket with star buttons, in her wardrobe. Some evenings Aiko dances a few steps on her doorstep, and she can join in |
| Tetsuo, Somebody else’s boot | The scarecrow in two good boots, with the spare hat on | She can dress him in anything from her wardrobe, which she keeps, and Tetsuo has a new name for him each time. Every fourth day the mud at the top gate gives something back. It is never a hat |
| Sachi, The song that got out | The whole song on a sheet on the hut wall | In the evening, when both of them are by the hut, she can hum along, and Tetsuo does his line |
| Yui, Where the water goes | Four petal boats moored at the gates | A picked flower that she puts in at the last gate is at the top gate next morning. Every third one brings something |
| Genji, The push door | A sign that says PULL, and a driftwood handle | |
| Mitsuki, How far a bee can go | The late bee at work in her garden on dry mornings | A jar of honey on her step every fifth day. The label says what she has been growing |
| Ren, The twelfth colour | [Ren's painting](#rens-painting) over her desk | Sitting still on the lake's grassy bank, two days in three, the twelfth colour comes |
| Jiro, The Mayor | | Some evenings the Mayor comes up by the dock with a fly on each lip. She can look (a button), and the good tin stays shut |
| Gonta, Biscuit | A red board on the bow with a name, and Gerald's footprints through the wet paint | Gonta says good morning to both ends of the boat, and has more words a day |
| Oharu, Margaret comes back | A sign by her tray: one goes home a day | Once a day she can buy the one that goes home (2 coins) and let it go in any water. Fish come sooner there the next day |
| Mina, Past the second buoy | A third buoy with a bell she can ring. Her list on a board by the pier, which grows as she finds new far places | |
| Nagi, The float nobody painted | Her own float, in the colours of her scarf, on the line of her rod | A scratch on it for every fish since, which she can count at her hook by the tackle stall. His lamp stays on until she has gone home |
| Mio, The tune since dawn | | On still evenings Jiro plays all of it by the lake. Anybody on the quay finishes it when she hums the beginning |
| Tanabe, The last page | The letter she wrote, in a frame on her wall | It begins once the eight stories it looks back on are over (`from.all` in `index.js`) |
| Ume, Where moths go | Moths in rows under her bench, and her lamp left on until morning | Once a day, one thing a neighbour would love. It goes in the journal (a round button) |

**The keepsake shelf** collects one small thing from each finished story, in the order she finished them. It hangs on the
bath's side wall in her cottage, eight across. She walks up to it, the view moves close, and touching a thing opens its
neighbour's card and plays the line in their voice. The things on the card are the real ones on the shelf, so there is nothing drawn twice.

### Ren's painting
When Ren's story ends, her album opens by itself, or a note says to take a photo first. The page of every photo then has the button
"Give it to Ren to paint", and she can give another whenever she likes. It hangs over the desk in her cottage the next morning,
and what hung there before stays up until then. By the desk she can look at it up close.
[`painting.js`](../../src/stories/things/painting.js) holds the rules and turns a photo into brushwork: flat dabs with an
unsteady edge, paint pooled on warm paper, torn edges and an R in the corner. It works on a copy of the small picture in the album,
at 480 by 360, in about a sixth of a second. The painting is kept beside the album in the browser (`tinyplanet.painting`, about 30 KB), so taking
the photo out of the album does not take it off the wall. The save holds only the day she gave it (`taken.painting`).
[`Painting.jsx`](../../src/stories/Painting.jsx) hangs it, and lets go of the picture and the frame when another takes its place.

### The lake and the harbour
- What stays is worked out by pure rules in [`afterCoast.js`](../../src/stories/things/afterCoast.js): when the Mayor comes, what Mina's
  list says, how many scratches there are, what one that went home does for the fishing. The save holds only the day of each (`taken`).
- Jiro comes for herring on every dry even day (`herring` in the calendar). It was one day in eight at first, and the wait was too long.
- The button for humming (`quay`) goes where she goes. It waits until she has stood still on the boards for a moment near somebody, gives
  way to anything else she could do there, and rests for a while once she has hummed.
- Two things a villager does for a story without leaving his stop: `npc.spell = { pose, until }` holds a pose through talk (Jiro's flute),
  and a `pace` on the place a scene gives him lets him walk on while he is being watched (Tanabe, down the road from her gate).
- The third buoy is a blocker for boats only once it is there, and it is clear of the way Gonta takes on his fishing trips.

## The card that opens by itself
| When | The band says | On the card | Chime |
|---|---|---|---|
| She takes a story up | New story | The neighbour, the name of the story, and what comes next ("Tomorrow: …") | Three notes, left open |
| A part is done | Part 2 of 5 done | A row of small flowers, the newest one opening, and what she was given by whom | Four notes that come home |
| The story is over | Story finished | All the flowers, and the keepsake that now stands on her shelf | The whole tune |
| A favour from the board | New favour, Favour done | What to bring, or what she got for it | The first, the second |

- [`questNews.js`](../../src/ui/glass/questNews.js) keeps what there is to tell (pure, one at a time, never saved), and
  [`QuestNews.jsx`](../../src/ui/glass/QuestNews.jsx) draws it where the folded guide stands. `complete` in `live.js` and the
  favours in `systems/live.js` call `tell`.
- It waits until nothing else is going on: no talk, menu, letter, fishing, planet view or scene. It stays six to eight seconds, folds
  into the one line, and a tap sends it on. With reduced motion it simply appears.
- A first part that is one talk counts as taking the story up. A part that is done before its card was seen is told once.
- The [chimes](../living-soundscape.md#the-quest-cards-wind-chimes) are made by `tools/chimes.py`.

## A thank-you for every part
Each part but the last brings one kind of thing (one to four of it) from the work of whoever she has just helped: seeds from Fuku,
honey bread from Kiko, Lake blue from Ren. They are all things she already collects, so she can cook them, make with them, or give
them away. Saying yes earns nothing yet, and the last part leaves the keepsake. A story never gives what it is about to ask for.

Everyday talk moves on too: a chat can stop once a story has begun (`until`) or begin once it is over (`since`), see
[village talk](village-talk.md#one-conversation).

## Chosen by KT, 31 December 2026
| Question | Pick | Turned down |
|---|---|---|
| What she collects | The keepsake shelf | A stripe in the quilt on her bed ("I don't want it to be the bed's quilt"), and two other collections |
| Where the shelf hangs | Wide, on the bath's side wall, eight across | Tall, by the bath door |
| The sign over a neighbour | A thought, and then: an exclamation for a new story, a thought for one under way | A note, a little bird |
| Fuku's gift | The shawl over the red chair, once the quilt was out | |
| The words of all the stories | Approved as written: the first five, the square and forest, then the rest | |
| How she hears about a story (2 January 2027) | The quest card opens by itself | A small note at the top, a card in the middle |
| Its sound (2 January 2027) | Wind chimes | A glass wind bell, a thumb piano |
| The reward for a finished part (2 January 2027) | A thank-you from their own hands | A stamp in a stamp book, a parcel to open |

## Adding a story
1. Write the words first and let KT read them. One small mystery, a turn she didn't expect, and something that stays.
2. Add `src/stories/<name>.js`, a card in `index.js`, and its `thing` in `things/keepsakes.js`.
3. New place: `things/sites.js`. New deed: `things/deeds.js` or `things/play.js`, with a pose and sounds the game already has.
4. If an everyday chat no longer fits once the story has begun, give it [`until`](village-talk.md#one-conversation), and write one or two for afterwards with `since`.
5. Run the unit tests above. `story-text` checks the length, voices, items and people of every line, and plays each story to the end.
6. Play it in the game following only the guide, on a computer and a phone. Anything you had to know beforehand is missing from `todo`.
7. Run `npm run village:record`: nobody's days may change.
