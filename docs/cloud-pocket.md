# Menus, Cloud pocket

On 25 December 2026 KT compared every menu on desktop and phone and picked **B, Cloud pocket all over**, from two
choices. (A kept the leather bag and book on desktop and changed only their insides.) So there is one menu look: a soft
panel floating over the scene, things lying loose with no boxes, a round close button above and round tabs below. The
painted leather satchel, the leather journal, their handwriting font and the dark workbench are gone.

These stay as they are, because they are things in the world or must keep out of the way: the errands board, Grandma's
note, the old world's ride card, photo mode, the talk bubble, the map and the on-screen buttons. The paper ones share
[parchment.css](../src/art/parchment.css). All lettering is Fredoka.

## Pieces

| Piece | Used by |
| --- | --- |
| [pocket.css](../src/ui/pocket/pocket.css) (`pk-`): panel, close, tabs, pills, loose items | Every menu |
| [Pocket.jsx](../src/ui/pocket/Pocket.jsx), [pages.css](../src/ui/pocket/pages.css) (`pp-`) | Satchel, guide, recipes, journal |
| [Frame.jsx](../src/making/Frame.jsx), [workshop.css](../src/making/workshop.css) (`mk-`) | Workbench and cookbook |
| [Card.jsx](../src/ui/pocket/Card.jsx), [card.css](../src/ui/pocket/card.css) (`pc-`) | Settings, gifts, catch card, visiting a neighbour, cottage furniture, train timetable |
| [travel.css](../src/art/train/travel.css) (`rail-`) | The strip shown while riding the train. It floats above the hotbar and leaves the view free |
| [museum.css](../src/ui/museum/museum.css) (`mu`) | Museum |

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
| Satchel, settings, cottage, train | `#fffaf0` | `#ffe38f` |
| Guide | `#eef7dc` | `#cfe8a6` |
| Recipes, workbench, cookbook | `#ffeee0` | `#ffc7a3` |
| Journal, visiting, catch card | `#e4f3fb` | `#bfe2f3` |
| Gifts | `#ffe9ec` | `#ffc4cd` |

## Satchel, guide, recipes and journal

[Pocket.jsx](../src/ui/pocket/Pocket.jsx) serves every size. On a phone (740 px and narrower, or 520 px and shorter,
[fits.js](../src/ui/pocket/fits.js)) it shows one page at a time. With more room the list stays open on the left and the
picked page sits in a card beside it. It keeps a stack of pages, so Back always returns to the page before.

- **Satchel** (cream): round picture buttons for the kinds. On a phone a tap opens a small menu under the item with its
  actions, Look closer, and the Guide and Recipes shortcuts. With room, the card beside the list has them. A shortcut shows
  only when it leads somewhere, and the page it opens has a yellow "back to satchel" button. Search, sorting, favourites and
  Settings are in the toolbar or behind the … button.
- **Guide** (green): one kind at a time, with silhouettes for what is missing. A page gives where, when, fish records, who
  loves it and what it makes. An unknown page says where to look. Search and All / Found / Missing need the wider layout.
- **Recipes** (peach): Cooking and Crafting. The tracked plan comes first, then what is ready, then the fewest missing. A plan
  can be made from its page when she stands at the right place ([ready.js](../src/making/ready.js)). Otherwise the page leads
  to the missing thing.
- **Journal** (blue): quests, neighbours with hearts and the gifts found so far, photos (removed after a second tap), and a
  diary of first times. A green dot marks new notes on the village board.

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

## Workbench and cookbook

[Workshop.jsx](../src/making/Workshop.jsx) and [Kitchen.jsx](../src/kitchen/Kitchen.jsx) share one frame: the list on the
left, the picked thing beside it with what it needs, how many, and Make or Cook. On a phone the thing has its own page. On a
short screen its picture shrinks, so the line under the materials (what is missing, or "Added to satchel") always shows. The
tabs below lead back to the satchel, guide and journal. The round arrow shows how something is made without using materials.

## Words

The museum and the catch card say **Give**, never Donate. Finds are kept in the **Guide**; the journal keeps quests,
neighbours, photos and the diary, so only photo messages mention it. The place for plans is **Recipes**. On a touch screen
the first-day steps use the touch wording everywhere ([tutorial.js](../src/systems/tutorial.js)).

## Check

`/satchelstudio.html`, `/workshop.html` and `/kitchen.html` open the menus on their own. `tests/smoke/satchel.mobile.spec.js`
walks the phone pages at four sizes, one of them sideways. `tests/smoke/journal.spec.js` walks the desktop pages and checks
that nothing spills at four sizes. `tests/unit/pocket.test.mjs` checks the recipe states and that every neighbour has a portrait.
