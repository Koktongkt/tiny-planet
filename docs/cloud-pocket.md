# Menus, Cloud pocket

On 25 December 2026 KT compared every menu on desktop and phone and picked **B, Cloud pocket all over**, from two
choices. (A kept the leather bag and book on desktop and changed only their insides.) So there is one menu look: a soft
panel floating over the scene, things lying loose with no boxes, a round close button above and round tabs below. The
painted leather satchel, the leather journal, their handwriting font and the dark workbench are gone.

Later that day KT picked **Everything, on-screen buttons too** for what was left, so the errands board, Grandma's note,
stirring the pot, photo mode, placing, fishing, talking, small messages, the clock, the buttons, the item bar and the map
ring are cream as well, by day and at night. Only the old world's ride card is still paper
([parchment.css](../src/art/parchment.css)); the game shows it only when the live railway is off. All lettering is Fredoka.

## Pieces

| Piece | Used by |
| --- | --- |
| [pocket.css](../src/ui/pocket/pocket.css) (`pk-`): panel, close, tabs, pills, loose items | Every menu |
| [Pocket.jsx](../src/ui/pocket/Pocket.jsx), [pages.css](../src/ui/pocket/pages.css) (`pp-`) | Satchel, guide, recipes, journal |
| [Frame.jsx](../src/making/Frame.jsx), [workshop.css](../src/making/workshop.css) (`mk-`) | Workbench and cookbook |
| [Card.jsx](../src/ui/pocket/Card.jsx), [card.css](../src/ui/pocket/card.css) (`pc-`) | Settings, gifts, eating with, learning from or helping a neighbour, cottage furniture, train timetable |
| [travel.css](../src/art/train/travel.css) (`rail-`) | The strip shown while riding the train. It floats above the hotbar and leaves the view free |
| [museum.css](../src/ui/museum/museum.css) (`mu`) | Museum |
| [glass.css](../src/ui/glass/glass.css) (`g-`) | Everything on the screen while she plays: clock, buttons, item bar, map ring, action prompts, small messages, placing. The `g-glass` class keeps its old name |
| [Face.jsx](../src/ui/pocket/Face.jsx) | A neighbour's portrait: journal, errands, Grandma's note, the [talk box](characters/village-talk.md#the-box) |
| [cook.css](../src/game/cook/cook.css), [handline.css](../src/ui/fish/handline.css), [fish.css](../src/ui/fish/fish.css), [photo.css](../src/ui/photo/photo.css), [tutorial.css](../src/ui/tutorial/tutorial.css) | Stirring, fishing, catch card, photo mode, Grandma's note |

Rules for a new menu:

- A small one is a `<Card>`. Set `--pk-page` (panel) and `--pk-on` (chosen) for its colour, and `--pc-w` for its width. Use
  `as="dialog" side` when she is changing something in the room behind it, so the room stays in view.
- One red pill (`.pk-pill`) for the main action. Other actions are paler.
- Every control is at least 44 px. Small cards grow with the Text size setting.
- The root must be a direct child of `.tp-ui`, which hides the HUD behind it.
- A built game can load `pocket.css` after your own sheet, so start each override with two classes (`.pk.mine button`).
  Check the look in a production build.

| Colour | Panel | Chosen |
| --- | --- | --- |
| Satchel, settings, cottage, train, catch card, everything on the screen while she plays | `#fffaf0` | `#ffe38f` |
| Guide | `#eef7dc` | `#cfe8a6` |
| Recipes, workbench, cookbook, stirring | `#ffeee0` | `#ffc7a3` |
| Journal, visiting, errands board | `#e4f3fb` | `#bfe2f3` |
| Gifts | `#ffe9ec` | `#ffc4cd` |

## Satchel, guide, recipes and journal

[Pocket.jsx](../src/ui/pocket/Pocket.jsx) serves every size. On a phone (740 px and narrower, or 520 px and shorter,
[fits.js](../src/ui/pocket/fits.js)) it shows one page at a time. With more room the list stays open on the left and the
picked page sits in a card beside it. It keeps a stack of pages, so Back always returns to the page before.

- **Satchel** (cream): round picture buttons for the kinds. On a phone a tap opens a small menu under the item with its
  actions, Look closer, and the Guide and Recipes shortcuts. With room, the card beside the list has them. A shortcut shows
  only when it leads somewhere, and the page it opens has a yellow "back to satchel" button. Search sits on the top row.
  On phones, … holds Newest first, Favourites only and Settings.
- **Guide** (green): one kind at a time, with silhouettes for what is missing. A page gives where, when, fish records, who
  loves it and what it makes. An unknown page says where to look. Search covers discoveries on any screen. All / Found / Missing work on phones too.
- **Recipes** (peach): Cooking and Crafting. The tracked plan comes first, then what is ready, then the fewest missing. A plan
  can be made from its page when she stands at the right place ([ready.js](../src/making/ready.js)). Otherwise the page leads
  to the missing thing.
- **Journal** (blue): quests, neighbours with hearts and the gifts found so far, photos (removed after a second tap), and a
  diary of first times. A green dot marks new notes on the village board.

### Bookmarks and Food · Milestones B and C

A quest and a bookmark can be active together. Leave the selected quest directly under the clock and keep
its tap to expand. [BookmarkCue](../src/ui/glass/BookmarkCue.jsx) shares the same sheet. A tracked recipe keeps its finished picture and name on the HUD while
the destination follows its next step. Ingredient quantities belong in the checklist. Tapping the line reveals shortages in place. Leave the movement stick,
action buttons, clock and quest selection to their existing owners.

- [TrackControls](../src/ui/pocket/TrackControls.jsx) serves item details, the Guide, Recipes, Workshop and
  Cookbook. **Track** saves and follows one goal. The bookmark button saves more for later. **Stop tracking**
  keeps the bookmark. Removing the active bookmark stops the line. Use the pin to stop or switch tracking.
  Open the bookmark beside Close to manage saved goals.
- [Bookmarks](../src/ui/bag/bookmarks.js) use recipe IDs and separate `item:` keys. Tracking the pie recipe
  checks what it takes to cook one. Tracking the pie as an item checks whether she carries it.
  An item tracker shows its picture, name and clue without a quantity. A tracked find continues to guide
  her to the source after she collects one. Actual stack sizes stay on Satchel tiles. Save v14
  preserves the pre-existing tracked plan, including old workbench names. Keep Journal data independent.
- [Tracking](../src/ui/bag/tracking.js) reads the current inventory on each update. Count stored ingredients
  separately, suggest the drawer when helpful, and respect suitable fish and favourites. Apple pie can lead
  through the orchard, wheat, mill and stove. Opening an ingredient keeps the parent selection. Never reserve
  ingredients or grant discoveries when she bookmarks something.
- The second Satchel button is always the **bowl icon**, including when empty. Use the [meal list](../src/kitchen/meals.js)
  for one grid of meals, snacks and drinks, including perfect results. Keep the type tabs in Recipes only. Raw ingredients stay in their usual categories.
  Search and favourites narrow the selected list. A small bookmark on a stack marks a useful ingredient. Keep its bookmark distinct from a favourite star or new discovery.
- Check [every plan](../tests/unit/tracking.test.mjs), [save migration](../tests/unit/bookmarks.test.mjs)
  and [the phone HUD](../tests/smoke/bookmarks.mobile.spec.js) after modifying a category, recipe or input.

### Guide and discovery · Milestone D

Choose **Settings → Gameplay → Item guidance**. Save v15 starts everyone on **Gentle** and keeps the previous
selection. Natural gives a broad clue. Gentle gives an area, an action, and timing or availability when it
matters. Focus also lights a single area on the [map](map-and-planet-view.md) and prioritises the glint for a matching find.
A [gold bookmark](../src/ui/glass/FocusMarker.jsx) marks one nearby source, points towards it at the
screen edge and yields to its action prompt on arrival. It never captures a touch. The map can still
show the region when the next bonus or catch must wait. Tap the expanded location in Focus mode for the map. Unpinning clears the focus.

[Clues](../src/ui/bag/guidance.js) use the live beds, weather, tide, harvest history and the actual
[collection rules](../src/collections/fieldConditions.js). Keep mysteries masked. A location that will
regrow should tell her when to try again. Never mark a discovery, simulate a catch or reserve supplies
while reading the Guide. Check [clues](../tests/unit/guidance.test.mjs) and [regions](../tests/unit/pocket-area.test.mjs).

### Recipe browsing · Milestone E

[Recipes, Workshop and Cookbook](../src/ui/pocket/RecipeBrowse.jsx) search names, ingredients, techniques
and physical stations. Search spans categories in the current menu. Back returns to the list, filter and scroll
position. Use the [shared rules](../src/making/browse.js) for a single portion or craft.

- Keep the category pictures, search and a single **Ready here** toggle. Tapping it again restores the list.
- Show the tracked plan first, then prioritise recipes available here and those with ingredients on hand.
  Missing amounts count ingredient types. Three apples count as one missing type.
- Open saved plans from Bookmarks. Label locked recipes **Unlearned**.
- Omit **Packed** on cards and ingredient rows. Keep **Ready here** for an available station,
  and retain shortage hints, quantities, home storage and station names in the details.

Keep the main Make and Cook actions subject to the existing station and stock checks. Verify with
[the shared catalogue tests](../tests/unit/recipe-browse.test.mjs).

### Ways to make an ingredient · Milestone F

Tap flour in Apple pie to see how much wheat to gather for the remaining flour. A plank shows the branch
and birch patterns separately. Either can fill the same stack. A general fish request suggests eligible
catches, protects favourites and keeps unseen fish anonymous. [Ingredient pages](../src/ui/pocket/Sources.jsx)
use the existing back stack and leave the selected bookmark alone until the player explicitly switches.

[Unlock clues](../src/ui/bag/learning.js) read the real lesson and story records. For example, Kiko counts
jam gifts on different days. Show the next useful action, including when she needs to wait until tomorrow.
Keep this read-only. The original world actions still award every lesson.

### Checking the whole journey · Milestone G

- Run [the save and navigation checks](../tests/unit/pocket-review.test.mjs) with the catalogue and
  discovery tests. Check old saves, favourite fish, perfect dishes, drawer counts and every goal.
- In Recipes, Workshop and Cookbook, follow an ingredient to a second plan. Make one, then go Back.
  Check that the original plan, search and filters remain and that the quantities reflect the new stock.
- In [the phone test](../tests/smoke/bookmarks.mobile.spec.js), keep a selected quest under the clock.
  Check the icon-only Food tab, the tracker, ingredient selection, Focus map and pin toggling. Compare the
  stick and action button positions and sizes before and after tracking.
- Check narrow portrait, short landscape and desktop at the largest text setting. Every action needs
  a readable name, a 44 px target and a reachable way Back. Keep reduced motion enabled for one pass.
- Follow the [CI checklist](ci-architecture.md) for startup, full regression and installed browser checks.
  Report physical phone testing separately.

### How much fits on a phone

KT asked for less scrolling, compared three equal steps beside the first build, and chose page by page (25 December
2026): the satchel stays as it was, the guide follows the satchel, recipes take the smallest step, and neighbours show
twelve at once. The sizes sit together in [pages.css](../src/ui/pocket/pages.css). Desktop sizes did not change.

| At 390 × 664 | Across | Seen at once | Before |
| --- | --- | --- | --- |
| Satchel | 5 | 25 | 25 |
| Guide | 5 | 20 | 9 |
| Recipes | 3 (2 below 360 px wide) | 9 to 12 | 4 |
| Neighbours | 4 | 12 or more | 9 |

The workbench and cookbook use the recipe cards, and the museum's displays follow the satchel. Quests have slightly
shorter rows and photos stay 2 across. Nothing that can be tapped goes below 44 px.

Neighbour portraits are drawn from the models in the game. Run `node studios/bakeFaces.mjs` with the dev server up to
refresh `faces.webp` and `faces.json` after a character changes. `shoot fisherman` then `sheet fisherman=3` redoes one
neighbour and keeps the rest. Rods and lines are left out, so nothing crosses a face.

## Small cue · Milestone A

KT chose Small cue on 1 January 2027. Keep the screen clear while walking. The clock carries the day change,
the Journal already marks board requests, and the garden shows ripe plants. The phone quest stays tappable
and changes in place. Only a tap expands it.

- **Nearby actions** use [actionHint](../src/game/store.js) when blocked. The reason replaces the action wording
  briefly at the same target, then clears on departure. Keep other actions and input bindings available.
- **Ordinary pickups**, bonuses and return gifts show a 1.2 second picture
  and amount under the Satchel at credit time. Repeat gains of the same item combine while visible. If honey also produces wax and a rarer find, show the rarer picture.
  Credit every item even when a menu or scene transition hides feedback. Leave a reset save untouched.
- **Discovery** uses session-only dots in Guide and Recipes. Mark learned recipes consistently in the Workshop
  and Cookbook. Results stay at the place where she made the item. Check the keepsake shelf for story rewards.
- **Reading and accessibility** keep deliberate reading, story lines and optional audio captions. An essential
  warning without a target or a spoken line occupies a single space above the controls. Never schedule a train
  of messages. Record activity for villagers at the action itself, independent of the wording.
- **Review** with [unit cases](../tests/unit/small-cue.test.mjs) and the [phone well test](../tests/smoke/quiet.mobile.spec.js).
  On a phone and desktop, verify a day change, missing tool, final tree shake and bonus pickup. Check that
  collecting still advances the Guide and the Satchel total, and that reduced motion and captions work independently.

## Playful touches

KT tried seven ideas in a playable copy and chose these (25 December 2026). Left out: each kind moving its own way, the
things around the chosen one making room, and poking the big picture.

- **The chosen thing** hops, then stays 1.12 times its size and 3 px up. This was the smallest of three steps. It works in every list of
  pictures: `.pk-item`, `.pp-open`, `.tpg-item` and the neighbours ([pocket.css](../src/ui/pocket/pocket.css)).
- **Tumble in**: a page's things pop in one after another. Give each one `style={turn(i, across)}` from
  [parts.jsx](../src/ui/pocket/parts.jsx). The tab she opens hops.
- **A new find waves** under a green sparkle until she taps it. What she has tapped is remembered until the game is closed,
  not in the save.
- **Eating** ([play.js](../src/ui/pocket/play.js), [bites.js](../src/ui/pocket/bites.js)): six bites with crumbs in the food's own
  colours, until nothing is left. If she has more, the next one pops in. It is
  drawn on `<body>` and removes itself.
- **Giving**: a very small face of the neighbour pops up at the top right of the thing, with a small heart that beats (no
  heart if they dislike it). The menu holds still for a second and a half, even if it was the last one. Then it closes and
  the neighbour answers in the talk box ([thanks.js](../src/ui/gifts/thanks.js)). The satchel gives
  to whoever she stood beside when she opened it (`TALK.beside`). KT's own idea, after seeing it float off with hearts, tied in a
  cloth, handed to a big face, and carried by a cloud. The big heart in the middle of the screen no longer shows for these gifts.
- **Soft pops** ([taps.js](../src/ui/pocket/taps.js)): one note for each kind of thing. Put `onClickCapture={tapSound}` on the
  menu's root. The sounds follow the Sounds slider and mute.

With reduced motion on, nothing moves: food simply goes, and the little face and heart just appear. The sounds stay.

## Item pictures

Every picture is framed by one rule ([frameArt.js](../studios/frameArt.js)), so none looks zoomed in beside another (KT, 25
December 2026): centred on what is drawn, longest side 90% of the cell with its outline, ink 2.2 px in a 144 px cell, and
at most 52% of the cell covered, so solid squares are drawn a little smaller. New sheets follow it too. How to redo a sheet is in
[world collections](world-collections.md).

## Menu and action pictures

KT asked for the old flat drawings to go, compared the phone menu today with new pictures on their own (A) and on soft
coloured circles (B), and chose A (26 December 2026). They have the look of the item pictures, with nothing behind them, and
are used in the phone menu, the corner buttons, Grandma's note, settings, the action prompts and for the two insects.

- The models are in [signArt.js](../studios/signArt.js). [bakeSigns.js](../studios/bakeSigns.js) bakes them in the order of
  [signs.json](../src/ui/bag/signs.json) into `signs.webp`, 6 by 6 cells of 144 px. Bake it like the finds sheet. The sheet is full: the next picture needs a 7th row.
- Show one with `<Icon id>` or `<Art id>`. An id here may not repeat an item's id.
- Each action has its own picture: Sit is an armchair, Rest is pillows, doors and gates are a door. Use an item's own
  picture when the action is about that item. Check a new one at 22 px, the smallest size a prompt uses.
- The satchel is on this sheet too, because the corner button always shows it and the goods sheet is much larger.
- In a hint's words, `withHand` draws the hand in place of ✋.
- `tests/unit/signs.test.mjs` fails if an action, menu tile or setting names a picture that does not exist.

Close, back, arrows, the menu lines and the phone pad stay plain line marks. Photo mode still has its line drawings.

## Workbench and cookbook

[Workshop.jsx](../src/making/Workshop.jsx) and [Kitchen.jsx](../src/kitchen/Kitchen.jsx) share one frame: the list on the
left, the picked thing beside it with what it needs, how many, and Make or Cook. On a phone the thing has its own page. On a
short screen its picture shrinks, so the line under the materials (what is missing, or "Added to satchel") always shows. The
tabs below lead back to the satchel, guide and journal. The round arrow shows how something is made without using materials.

## On the screen while she plays

The tokens are at the top of [glass.css](../src/ui/glass/glass.css). A piece that floats over the scene is solid cream
with one soft shadow, so it reads over grass, snow and the night alike. The weather picture keeps its dark circle inside
the cream ring (KT, 25 December): the sun, clouds and moon are clearer on it. Key names are small yellow tags, shown
only when there is a keyboard.

- **Phone stick, action and jump**: see-through dark glass as before, not cream (KT, 25 December), so they stay quiet over
  the scene.
- **Nearby actions**: one bubble over the thing, whatever she can do there. See below.
- **Errands board**: one row per neighbour. What she can hand over comes first, then what she has taken, new requests, and
  what is done. It lists the same things as the journal's Quests page, so it is blue too.
- **Quest guide** ([QuestGuide.jsx](../src/ui/glass/QuestGuide.jsx), `qg-`): one quest at a time under the clock, with who
  asks, what to do now, and a pointer round their face. When it has to wait, it says when. On a phone it is one line that
  opens with a tap. Text: [village stories](characters/village-stories.md#what-a-player-meets).
- **Keepsake shelf** ([ShelfCard.jsx](../src/stories/ShelfCard.jsx), `ks-`): the view moves to the shelf and a side card
  opens. A round button of at least 44 px lies over each real thing. There is no list and no second picture of them.
- **A sheet of paper** ([Paper.jsx](../src/stories/Paper.jsx), `sp-`): letters she reads and the one she answers.
- **Grandma's note** never blocks the game. It fits a phone screen, and its steps scroll only on a phone held sideways.
- **Placing** and **fishing** are one row above the hotbar. On a phone, Turn and Cancel are icons, so she stays in view.

- **Catch card**: KT disliked the big card and picked **B, a small pocket** (29 December 2026) with the fish leaning out of
  the top, over an undimmed view. Name, size and stars, then the same four buttons for every fish:
  Keep with Release under it, and round **Give** and **Photo** to either side. Give hands it to the museum, and is dimmed
  as "Given" once the museum has that kind. Photo saves the picture to the journal and the card stays, so she can still
  choose what to do with the fish. The fish holds still, and its picture is fetched when a cast starts (`warmPictures` in FishingSession.jsx), so it is there when the
  card opens. The description and where it was caught show only the first time she catches that kind; after that
  the description is in the Guide. Tapping outside keeps the fish. Left out: A, a low strip, and C, only a name tag.

The small map uses a 24 px close disc and a 30 px disc when enlarged. Keep a 44 px touch target on both.

### Nearby actions

KT found the loose bubbles (one per action, stacked) too separate and too big, compared three arrangements beside them, and
picked **A, picture row** (26 December 2026). Left out: B, a thin strip of words, and C, only the main action with the rest
behind a "…" button.

- **Several actions**: one bubble with a row of tiles, each a 28 px picture over one short word. The main action (E, or the
  round button on a phone) is first and yellow, then F, G and T. At the armchair the row is 58 px tall; the stack was 144 px.
- **One action**: a slimmer bubble with its full wording ("Sit **at the table**").
- **Words**: a tile shows the action's verb. If that is long, add a short one to
  [words.js](../src/game/prompt/words.js). People and animals keep their name. The full wording is always the button's label.
- **Sizes**: every tile is at least 52 × 50 px. Four tiles fit a 320 px wide phone at the largest text size.
- A place with a new action adds `alt` (F), `extra` (G) or `tidy` (T) to its offer. The row is `Bubble` in
  [WorldPrompt.jsx](../src/game/prompt/WorldPrompt.jsx), also used for talking to a neighbour. Class names inside it start
  with `tpb-`: `tp-row`, `tp-tile` and `tp-acts` belong to other parts of the screen.

## Words

The museum and the catch card say **Give**, never Donate. Finds are kept in the **Guide**; the journal keeps quests,
neighbours, photos and the diary, so only photo messages mention it. The place for plans is **Recipes**. On a touch screen
the first-day steps use the touch wording everywhere ([tutorial.js](../src/systems/tutorial.js)).

## Check

`/satchelstudio.html`, `/workshop.html` and `/kitchen.html` open the menus on their own. `tests/smoke/satchel.mobile.spec.js`
walks the phone pages at four sizes, one of them sideways. `tests/smoke/journal.spec.js` walks the desktop pages and checks
that nothing spills at four sizes. `tests/unit/pocket.test.mjs` checks the recipe states and that every neighbour has a portrait.
`tests/smoke/prompt.spec.js` checks the bubble over a thing, and `tests/unit/prompt-words.test.mjs` its short words.

### Compact pocket
A. Under the clock, one cream sheet holds the quest and the tracked find. Keep the
quest first and the phone rows at least 44px tall. Sharing the sheet must never
change the selected Journal quest or the actual touch pad.

B. Start with both rows folded on desktop and phone. Tap or click a row to expand it and fold the other. A recipe lists only outstanding
ingredients. Tapping one changes its clue and Focus target, keeping the recipe
art and quest intact. The destination opens the map in Focus. Finished recipes
show the station. A single tracked find has a clue and no quota.

C. The Bookmarks page shows a single pin beside each saved goal. Tap the
picture or name for details and bookmark removal. Unpinning keeps the saved
entry. Older hidden goals remain available under Saved for later.

D. The corner bookmark opens the saved list. Never add a second goal category,
banner or duplicate shortage list to the Satchel when the tracked goal changes.

E. A pin means tracking, a bookmark means saved, and a star protects a favourite.
Use the same marks on Satchel, Guide, Recipes, Workshop and Cookbook cards.
A pale green backing marks relevant stacks without bookmarking them. Switching
the pin keeps previous goals saved and leaves the Journal and favourites alone.

F. Settings owns the single selector for Natural, Gentle and Focus. Store it
in the existing Satchel preference so a returning player keeps the same choice.
The Guide and tracker both read it. There is no duplicate selector in either.

G. Use the same remaining ingredients in Bookmarks and on the HUD. Keep the
chosen ingredient through temporary panels, including Settings. A new pin starts
collapsed. Check the actual phone controls, quest, map, food effects and clues
together in bookmarks.mobile.spec.js.

## Soft Cloud review · 2 January 2027

KT chose A for its clean, minimal surfaces. Keep the Guide category rail and
discovery count together with search. Each kind shows the whole collection.
Search still covers discoveries only. In the satchel studio open Guide, tap
a gold sparkle, then go back. The mark clears without changing the count.
