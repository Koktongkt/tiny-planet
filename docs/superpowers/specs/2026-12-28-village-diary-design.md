# The village diary: design

Status: approved by KT on 28 Dec 2026, with the lively mix. The illustrated version KT approved is
[in Claude Docs](https://claude.ai/artifact/CSEyw7AaHFngAd7MquQD5H). Steps 1 and 2 are
built; see the guides for [the village record](../../characters/village-record.md) and
[the village diary](../../characters/village-diary.md).

## Intent
Every villager should feel alive, with days that differ. Adding a villager, routine or event later must never disturb
what is already built. One shared diary for all 29 villagers makes both possible.

**Not part of the move:** new poses, items or looks, save changes, or changes to how villagers walk, talk and step
around each other.

## Approaches
| Approach | Trade-off |
|---|---|
| **Shared diary, moved in steps (KT's pick)** | One place decides who is where. Everyone moves unchanged before anyone gains variety, so each step can be checked and undone alone. More steps before the first visible change. |
| Checks only | Quick, and warns about clashes. Each event still has its own calendar, so clashes are found and not prevented. |
| Rebuild every routine at once | Cleanest result, but nothing can be compared with today and every villager is at risk together. |

## What is wrong today
- Meadow outings start without looking at anyone's plan. Seven started by hand took people 11 to 27 units away.
- On one evening in every 20 days a lookout visit replaces Ishi's quiet time in the forest.
- Over 84 days Momo has a trip on every day and Hoshino on 70, so a new one will probably push out an old one.
- 26 pairs of stops put two people within two body widths in the same part of the day. A few are meant to.
- Some timing depends on a villager's place in the list, and one shared walker checks for 69 villagers by name.

## The diary
- **Villager file:** home, bedtime, work, habits, moods, friends, items, sounds and lines for one person.
- **Event:** who, where, when, in what weather, for how long, and what happens if it can't go ahead.
- **Place:** holds one person at a time unless it is marked for two.
- **Booking:** an event reserves its people and places for its time, including the walk there. If anything is taken it
  tries another slot or another day. Events book in the order they were added, so a new one never pushes out an old one.
- **Who wins:** the player talking to them, shelter and sleep, a booked event with others, work, habits, small moments.
- The rice farm, mill, harbour, bee family and Masaru's shop stay whole, as one block of booked time each.

## Chance
Mood of the day, weighted habits, small slips, chance meetings, rare moments (at most one a day in the village; the
newer one waits) and small stories. **Lively mix:** of each villager's free time, 65% usual habits, 30% variations and
5% surprises. Tune it after watching a few days.
- A roll depends only on the villager, the day and the choice. Reloading gives the same day.
- Chance only picks from things that are built and checked. It never moves a booked event.
- People can still be found: shops are staffed, everyone sleeps at home, gifts and errands always work.

## Proof that nobody else changed
A village record of 840 days in dry and wet weather, written before anything moves. Every change is compared with it:
1. Only the villagers the change names may differ. Otherwise it fails and lists who, which day and what.
2. Nobody is booked twice, and no two people hold the same spot.
3. Every event really happens.
4. Every place can be reached in time, on dry ground, clear of fences and the player's yard.
5. Once chance is on for a villager, no two days in the same week are the same.
6. Shops are staffed and everyone is home at night.

Check 1 comes with step 1. Checks 2, 3, 4 and 6 need bookings and come with step 2, and check 5 with step 4.

## Order of work
Each step is its own pull request.
1. **Village record.** Nothing visible changes.
2. **Diary and shared trips.** Market, tea, forest, lake, lookout, train, meadow and bee farm visits become bookings.
   The only visible change: meadow and lookout visits stop interrupting other plans.
3. **Move everyone, unchanged:** square and road; forest; harbour and lake; farm and mill; bee farm; Sota and Ren.
4. **Chance and variety,** in the same order. KT picks from pictures of new poses, items and moments first.

## Limits
- Small stories don't remember what the player did. That needs a save change and its own decision.
- Variety needs new poses, lines and sounds. Chance alone only reshuffles what exists.
- The diary loads after the start screen, and the startup chunk stays within its budget.
