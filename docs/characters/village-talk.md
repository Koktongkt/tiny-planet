# Village talk

How villagers hold a conversation: who starts what, when she answers, what they remember, and how to write more. KT
asked for talk that doesn't feel like talking to a robot (2026-12-29): real conversations rather than one line each, a
balance where she doesn't have to answer every time, and words that type themselves out without being slow.

Being asked is a small surprise (KT, 2 January 2027): one answer in a sitting at most, often none, so she never gets used to it.

| Part | File |
|---|---|
| Each villager's conversations | [`src/talk/chats/`](../../src/talk/chats): one file each, listed in `index.js`, fetched when she comes near |
| Picking one, following an answer, remembering | [`src/talk/chats/pick.js`](../../src/talk/chats/pick.js) (pure) |
| The box, keys and touch | [`src/talk/Talk.jsx`](../../src/talk/Talk.jsx), `talk.css`, [`typing.js`](../../src/talk/typing.js) |
| Where the box goes, and how she steps away and comes back | [`placement.js`](../../src/talk/placement.js), [`aside.js`](../../src/talk/aside.js) (pure) |
| The round buttons, and the cards they open | `things()` in [`social.js`](../../src/systems/social.js), [`Things.jsx`](../../src/ui/social/Things.jsx), [`Together.jsx`](../../src/ui/social/Together.jsx) |
| A chapter of a story, told in the same box | [Village stories](village-stories.md) |
| Passing remarks, when there is nothing new to talk about | [`src/talk/profiles.js`](../../src/talk/profiles.js) |
| The voice for each line | [`src/audio/conversation.js`](../../src/audio/conversation.js), [Living soundscape](../living-soundscape.md#conversation-voice-review) |
| Checks | [`tests/unit/village-talk.test.mjs`](../../tests/unit/village-talk.test.mjs), [`tests/smoke/talk.spec.js`](../../tests/smoke/talk.spec.js), [`talk.mobile.spec.js`](../../tests/smoke/talk.mobile.spec.js), `dialogue-placement` and `talk-aside` unit tests |

## One conversation
```js
{ id: 'berry', say: ['curious: Quick question. Berries in the dough, or berries on top?'],
  replies: [
    { you: 'In the dough', back: ['happy: Purple bread! My gran would faint. I’m doing it.'] },
    { act: 'Point at the tart', back: ['laugh: Greedy. I like you.'] }] },
{ id: 'berry-done', after: ['berry', 0], say: ['So. Purple bread turns out grey.', 'Delicious, and grey.'] },
```

| Field | Meaning |
|---|---|
| `say` | What they say, a page for each string. `happy: ` in front picks the voice: `hello`, `chat`, `happy`, `laugh`, `curious`, `surprise`, `sad` or `soft`. Without one, the voice reads the line itself |
| `replies` | Two or three. `you` is something she says, `act` is something she does (shown in italics). `back` is what they answer. Leave `replies` out when they only tell her something: that is the usual kind |
| `next` | They carry on after any answer, without asking again. Stories may ask again; everyday talk may not |
| `stage`, `period`, `weather`, `recent` | Only when this is so. `stage` is what they are doing (`knead`, `sell`), and `recent` is what she just did (`gather`, `craft`, `fish`, `cat`, `dog`, `indoors`) |
| `doing` | Only while they do this [small thing](village-moments.md) (`tray`, `knit`). It goes ahead of everything else, and chats with a `stage` wait until it is over |
| `hearts` | Only for a friend this close |
| `until` | Everyday talk that a [story](village-stories.md) overtakes: `'gloves'` once that story has begun, `['gloves', 3]` once three of its chapters are done |
| `since` | The other way round: talk that a story brings. `['taste', 4]` waits until four of its chapters are done |
| `after` | A callback, on a later day: the id it follows, or `[id, reply]` for one answer. It is said once each time that talk happened |

## Which one they start
Something true now comes first, then something new, then whatever has rested longest. Nothing comes back within a week:
a passing remark is better than the same talk again. A callback goes ahead of the rest. After a talk that asked her
something, that villager asks nothing for two days, and even then only on about half of the days while something else is
new. Over forty days that makes about one talk in four. The pick depends only on the villager, the day and what they remember, so walking away and coming back
does not deal a new one. After two conversations in a day, or while their talks are still on their way, they have a passing remark about what they are doing.

A chapter of a [story](village-stories.md) goes before all of this, while it is that villager's turn.

Memory is `friend.chats` in the save (v12): `{ berry: [day, reply] }`. The first answer of a talk is the one kept. A talk
left before her answer is not remembered and may start again.

## Writing them
- One small moment about one thing, in that person's way of seeing. Not information about themselves.
- Ask once at most, and ask nothing in at least 55% of a file (tested). If there is more to say after her answer, make it a talk of its own. Keep a question for when her answer is fun to give, or when a callback depends on it.
- A passing remark is one line in the same voice, true at any time of its period or stop, with the same cues in front.
- No wrong answers, no timers, and no note saying they will remember. Let the callback show it.
- Only say what is true at that moment. If it needs rain or an oven, say so with `weather` or `stage`. A `stage` must be a stop in that villager's own days (a test checks it against the village record). Don't hand over an
  item, promise an event or move anybody: talk changes nobody's day.
- Up to 130 letters on a page and 34 in a reply. Plain words, read aloud once before it goes in.
- Let them mention each other. It costs nothing, and it makes a village.

## The box
KT picked "face and round buttons" on 31 December 2026, over keeping the old box with named buttons and over turning every
deed into an answer. The old **Together** button didn't say what it opened. The box now holds only talk: their face on its
corner, name, role, hearts, close, the words, her answers, and Continue or Goodbye.

**Round buttons** stand outside the box, a picture with a word under it. One shows only when it leads somewhere, and a
green dot says she has everything for it now.

| Button | Shows when | Opens |
|---|---|---|
| Gift (also G) | They have had no gift from her today | The gift picker |
| Eat together | She carries an unstarred dish or drink and they haven't eaten together today | Her dishes |
| Learn | They still have something to teach, even before she has what it takes, because the card says what to bring | Their lessons |
| Favour | They have a note on the board today | That note |
| Fish together | Jiro or Gonta, by open water, with her rod, once a day | A cast side by side |
| Museum | Hoshino | The donation ledger |
| Shelf | Masaru, once [his story](village-stories.md#what-stays-when-it-is-over) is over | Three things for coins, new each week |
| Tomorrow? | Suzu, once her story is over | She says what the weather will be |

A new thing to do is one more row in `things()` and one more card, never a tab or a button inside the box.

**Coming back.** Closing a card or the gift picker returns to the same line, already said and without its voice. A
thank-you ends in Continue and returns too. They wait for her meanwhile (`TALK.aside`). Close, Esc and walking off end it.

**Where it goes.** On a computer the box stands beside both people, never over them. It keeps to one side for the whole
talk and its top stays put. With no room beside them it goes above their heads, then to the bottom. A scene with its own view can leave
the neighbour out of the picture: give that view `alone: true`, and the box stands beside her, off what there is to see. On a phone it lies
along the bottom with the buttons above its right corner. On its side it takes the corner away from the neighbour, with
the buttons beside it. The stick, Jump and Action leave while she talks.

A line types itself out at about 58 letters a second, with a short breath at commas and full stops, and never longer than
2.4 seconds. The first press shows all of it. The box is laid out for the whole line, so it does not grow. With reduced
motion the line is there at once. Replies come in once the line is said: tap one, press 1 to 3, or use the arrows and E.
Her answer stays above their next line.

## Adding a villager
Write `src/talk/chats/<name>.js`, add it to `files` in `index.js`, and run the unit test. At least 12 conversations, with
four that fit any time. Then talk to them in the game, morning and evening.
