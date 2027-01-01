# Cloud Pocket review · 1 January 2027

**Design proposal only.** KT asked to retain the review before implementation. The choices and milestones below are recommendations awaiting review. No changes to gameplay, UI, assets, save data or project rules have been approved here.

[Open the interactive comparison](./Tiny-Planet-Cloud-Pocket.html) by downloading the HTML file and opening it in a browser. It is self-contained and uses sample inventory and progress. The current layout is reconstructed for comparison. The world view uses a still from Heather Rocks. This file has no connection to the game or the player’s save.

The branch starts at [7f2cbb69](https://github.com/Koktongkt/tiny-planet/commit/7f2cbb69c6927acec4fda329285caa0bd7cb3f0b). The review began on 8c0ec902 and the subsequent world sound merge was checked. The [Cloud Pocket guide](../../cloud-pocket.md) remains the reference for the approved design.

## What to keep

Keep the soft rounded panels, loose illustrations, Fredoka lettering, circular tabs, close button, warm ink and gentle motion. Keep the cream Satchel, green Guide, peach Recipes and blue Journal. Preserve the five-column phone Satchel, existing favourites, new-item sparkles, desktop list and detail panes, phone back navigation, reduced motion and comfortable touch targets.

The aim is quiet exploration with help when the player chooses a goal.

## What the review found

| At the reviewed revision | Count |
| --- | ---: |
| Unique Guide entries | 144 |
| Crafting plans | 95 |
| Food and drink recipes | 57 |
| Total plans | 152 |
| Plans using another plan’s output | 63 |
| Special unlocks | 45 |

The Guide combines 124 finds and 30 fish, with 12 fish already included in finds, plus two insects. The special unlocks comprise 19 gifts, 17 studies and 9 quests. These are catalogue counts, independent of a particular save.

- The Satchel’s Recipes page puts one tracked recipe first within its current results. It shows ingredient counts and a shortcut to the first shortage. The Workshop and Cookbook offer search and a ready filter, but lack the same Track control. Their ingredient links are limited to their respective systems.
- Phone users lose search and categories in the pocket Recipes list, plus search and All / Found / Missing filters in the Guide. Satchel search is tucked behind the options button.
- The pocket recipe list can call ingredients ready while the station filter also considers whether the player can make the item here. The two states need distinct wording.
- A missing item can already be in the cottage drawer. A generic “Find fish” can lead to other recipes instead of suitable fishing spots. The Guide calls the meadow “Golden Meadow” while the map calls it “Windmill Meadow”.
- Recipe and quest tracking use separate selections. A story or errand update can change the active quest and expand the guide on touch screens.
- Up to four notifications can stack at the top. Any one hides the phone quest guide and disables taps on it. When all three fire, the morning message lasts 3.6 seconds, the board notice runs from 1.8 to 5.2 seconds and the garden notice runs from 3.6 to 7 seconds. The morning message says everything has regrown. A harvested rice spot takes three days, a moon crystal five and a pearl six.
- Some messages arrive after the player has moved on. An exhausted apple tree can send its reminder 1.9 seconds after the shake. Normal land pickups already add quietly at the bag, so feedback should follow that moment.

## Proposed experience

### Follow a recipe, material or collectible

Offer the same Track action in Recipes, the Workshop, the Cookbook and relevant Guide pages. Let players bookmark several plans while choosing one objective to display. Use the existing quest area under the clock. Preserve an explicit choice when a villager’s story changes. Let the player switch, fold or hide it.

Show the amount carried, amount required and the next useful action. Expand a missing intermediate into raw ingredients and the real workstation. Keep the parent recipe available while looking at an ingredient. Recalculate from actual inventory changes, including spending, gifts and transfers. Count stored items separately until retrieved.

| Apple pie example | Satchel | Next action |
| --- | --- | --- |
| Apples | 2 of 3 | Shake a tree in the apple orchard |
| Wheat flour | 1 of 2 | Gather two wheat in Windmill Meadow and mill one flour at the meadow mill table |
| Honey | 1 of 1 | Already packed |

If one flour is in the drawer, suggest picking it up at home. Once all ingredients are in the bag, show the cottage stove. A bookmark should never reserve supplies or prevent gifts.

Other examples to preserve during design review include both ways to make a plank, eligible cooking fish and the Sunblush tart. Two branches or one birch log can produce a plank. For a general fish ingredient, offer suitable catches and habitats while respecting favourites and excluded fish. Kiko’s jam gifts count on distinct days, so after the first gift show “Kiko · 1 of 2 days” and “Bring her berry jam again tomorrow.”

### Satchel, Guide and finding things

- Keep the inventory grid. Mark relevant ingredients with a small bookmark distinct from the favourite star and new-find sparkle. A temporary category using the active recipe picture filters the bag and shows what is still missing. Make search easy to reach.
- Keep discovery silhouettes. Natural discovery gives a broad clue. Gentle guidance adds the area, action and relevant timing or weather. Optional active tracking could highlight a region on the map and strengthen the existing nearby highlight.
- Prefer gentle guidance by default. Only offer stronger guidance on request. Avoid permanent arrows and a map covered in exact item locations.
- Use the same place names as the map, real gathering rules and actual station access. Show night, rain, tide, regrowth or other restrictions only when relevant. Distinguish a location temporarily depleted from an item never discovered. A moon crystal could suggest Keeper’s Peak at night and give a return hint if all known spots are depleted.

### Recipes, Workshop and Cookbook

Keep browsing and making consistent. Search by dish, pattern, ingredient or station. Offer filters for ingredients on hand, one missing ingredient type, tracked plans and plans to learn. Distinguish having the ingredients from being able to cook or craft here. Show the physical destination and preserve the current search and scroll position on return.

An ingredient should lead to its Guide entry, a way to make it or valid alternatives. Show unlock progress and next steps for gifts, study and quests. When a recipe is available at the current station, keep Make or Cook prominent.

## Overhead messages and action prompts

| Option | Appearance while walking |
| --- | --- |
| A · Quiet | Only nearby actions and essential feedback |
| B · One line | One optional, collapsible objective under the clock |
| C · Open | A small expanded checklist |

**Recommendation for review — B.** Show the heather icon, “Heather Rocks” and “1/2”. Once the second sprig reaches the Satchel, point to the cottage stove if the other tea ingredients are ready. Tap to expand. Allow hiding it entirely. Keep nearby action bubbles concise and retain full accessible labels.

| Event | Suggested feedback |
| --- | --- |
| New morning | The existing clock carries the day change |
| Board requests | A dot in Journal |
| Garden ready | Visible crop state at the garden |
| First find or new recipe | A quiet mark in Guide or Recipes |
| Regular pickup | Existing stow animation and inventory count |
| Crafting or cooking completed | The result in Workshop or Cookbook |
| Missing tool or blocked action | A short reason beside the action |
| Quest progress | Update the chosen objective quietly |
| Story dialogue and accessibility captions | Preserve dialogue and optional captions |

Remove routine overhead broadcasts and delayed chains. Keep feedback tied to the action that caused it. Drop a stale reminder when the player leaves the relevant scene or starts another activity.

## Suggested milestones

| Milestone | Scope | Priority |
| --- | --- | --- |
| A | Remove redundant messages and align remaining feedback with actions | High |
| B | Share tracking across recipes, ingredients and quests | High |
| C | Satchel bookmarks and relevant-item filtering | High |
| D | Guide hints, availability and optional map guidance | High |
| E | Consistent browsing in Recipes, Workshop and Cookbook | Medium |
| F | Unlock progress, alternatives and intermediate crafting steps | Medium |
| G | Mobile, desktop, accessibility, save compatibility and performance checks | Essential |

The suggested first review pairs A and B. No milestone has started. The interactive mockup illustrates selected examples. It does not implement world navigation, live availability, inventory transactions or the game’s save system.

## How to review the mockup

1. **Recipe** — Tap Wheat flour, switch on “1 flour at home”, then simulate visiting home. Try Garden bench, Sunblush tart and Fish onigiri in the example selector.
2. **Satchel** — Tap the apple pie category to see relevant inventory and shortages.
3. **Search** — Search for apple or wheat, try the one-ingredient filter and open an entry. The sample uses all 152 plans.
4. **Messages** — Replay a busy morning and compare A, B and C. Tap Pick to simulate collecting heather. On small screens use Current and Proposed to switch views.

The mockup was checked in Chromium at phone and desktop viewport sizes. Physical device checks and game regression testing belong to a future implementation.

## Source pointers

- [Inventory and recipe lookups](../../../src/ui/bag/inventory.js) · [Plan data](../../../src/collections/islandPlan.json) · [Unlock progress](../../../src/collections/fieldLessons.js)
- [Satchel](../../../src/ui/pocket/SatchelPages.jsx) · [Guide](../../../src/ui/pocket/GuidePages.jsx) · [Recipes](../../../src/ui/pocket/RecipePages.jsx)
- [Workshop](../../../src/making/Workshop.jsx) · [Stations](../../../src/making/projects.js) · [Cookbook](../../../src/kitchen/Kitchen.jsx) · [Meal rules](../../../src/kitchen/meals.js)
- [Quest guide](../../../src/ui/glass/QuestGuide.jsx) · [Phone visibility](../../../src/ui/glass/questGuide.css) · [Message queue](../../../src/game/store.js) · [Morning reminders](../../../src/systems/live.js)
- [Regrowth](../../../src/collections/fieldRules.js) · [Rare finds](../../../src/collections/fieldPlus.js) · [Map names](../../../src/minimap/places.js) · [Nearby actions](../../../src/game/prompt/WorldPrompt.jsx)
