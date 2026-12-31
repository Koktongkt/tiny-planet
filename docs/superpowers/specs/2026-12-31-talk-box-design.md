# The talk box: faces and round buttons

KT, 31 December 2026: "I also want to revisit our current chat bubble UI visual, suggest refinements to improve it, e.g.
together button is a bit confusing". Three styles were drawn beside the box of that day, and KT picked **B, face and round
buttons**. This is stage 1 of the village stories. The stories themselves wait for KT's review.

## What was wrong
1. **Together** didn't say what it opened, and the card often had nothing to do on it.
2. It sat where Continue belongs, and pressing it dropped the conversation.
3. Gifts, answers and Together were the same pale yellow, so saying and doing looked alike.
4. On a phone the box covered both people. On a computer it covered the player.

## Approaches
| Style | Trade-off |
|---|---|
| A. The same box, with Gift, Eat together and Learn in place of Together | Smallest, but the box still covers people |
| **B. The neighbour's face on the box, only talk inside, round picture buttons outside (picked)** | The box is laid out again for both screens |
| C. No buttons, the things to do become answers at the end | A gift is always a few taps away |

## Design
- **The box** keeps its colours, lettering, typing and answers. The neighbour's face sits on its top left corner. Inside are
  only the name, role, hearts, close, the words, the answers and Continue or Goodbye.
- **Round buttons** stand outside the box, each with its picture and a word. One shows only when it leads somewhere:

| Button | Shows when | Opens |
|---|---|---|
| Gift | They have had no gift from her today | The gift picker |
| Eat together | She carries a dish or a drink and they haven't eaten together today | A card with just her dishes |
| Learn | They still have something to teach. A green dot when she can learn it now | A card with just their lessons |
| Favour | They have a note on the board today. A green dot when she can hand it over | A card with just that note |
| Fish together | Jiro or Gonta, by open water, with a rod, once a day | The shared cast |
| Museum | Hoshino | The donation ledger |

- **Learn shows before she has what it needs**, because the card says what to bring and nothing else in the game does.
- **She comes back to the talk.** Closing a card or the gift picker returns to the same line, already said in full. After a
  thank-you the last button says Continue and goes back too. Close, Esc and walking off end the talk as before. The neighbour
  waits meanwhile.
- **Phone:** the box lies along the bottom, and the buttons above its right corner. On its side, the box takes the bottom
  corner away from the neighbour, with the buttons beside it. Jump and Action leave while she talks, as the stick does.
- **Computer:** the box stands beside both people, not over them, and keeps to one side for the whole talk. Its top stays put
  while the text grows. The buttons are under it. With no room beside them it goes above their heads, then to the bottom.
- G still opens a gift. 1 to 3, the arrows, E and Esc are unchanged. Everything reachable with Tab and at least 44 px on touch.

## Not in this change
The small note over a neighbour's head, story chapters, new sounds, and any change to what villagers say or do. No change to
the save.

## Limits
Nothing new in the startup chunk (180.4 KiB of a 180 target): `Talk.jsx` is its own chunk, and the buttons load with it on
demand. All existing checks stay as strict.
