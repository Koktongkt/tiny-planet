# Village stories: plan

> Carried out in one session with superpowers:executing-plans, tests first. Self-review at the end.

**Goal:** the story system and the first five stories, playable from the first note to what stays in the village.
**Spec:** [2026-12-31-village-stories-design.md](../specs/2026-12-31-village-stories-design.md). **Text:** the Claude Doc, tab "First five stories".

## Global constraints
- Lines up to 130 letters, replies up to 34, no em dashes. The words are KT's approved ones.
- Nobody's day changes: `npm run village:record` must show no change.
- Startup stays where it is (180.4 KiB gz). `SAVE_VERSION` 13, one migration step, one unit test.
- `Not today` never finishes a step and never loses anything. Starred items are never taken.

## Review focus
1. She leaves in the middle of a chapter, or turns aside to a gift: the step is not done, and nothing is taken.
2. She spends the jam between seeing the note and finishing the talk.
3. A new day begins during a chapter.
4. An old save, and a save whose story file has since got shorter.
5. Two stories want the same villager on the same day.

- [x] **1. Rules and save.** `rules.js`: `progress`, `offered`, `openSteps`, `lacks`, `talkFor`, `finish`, `postpone`. Save version 13. Unit tests for every line of the review focus.
- [x] **2. The five files.** Text from the doc, and a test for lengths, people, items, endings and reachable replies.
- [x] **3. In the talk box.** A chapter goes before a chat. `Not today`, choices, and pages said by somebody else (face, name and voice). Browser test: Kiko's first chapter.
- [x] **4. The sign over a head.** Three looks for KT, then the picked one.
- [x] **5. The journal.** Rows and a page for each story. Unit test and a look at phone size.
- [x] **6. Deeds.** The gate's peg and squeak, the letterbox and letters, the five ribbons and the feather, the box of gloves.
- [x] **7. What stays.** Loaf and doorstep, shawl, candle and shelf, the keepsake shelf, post, ribbons and Suzu's forecast. Pictures for KT.
- [ ] **8. Docs and checks.** `docs/characters/village-stories.md`, `village-talk.md`, the framework index, AGENTS.md if a rule changes. The full checks and memory suites.
