# Village talk

How villagers hold a conversation: who starts what, when she answers, what they remember, and how to write more. KT
asked for talk that doesn't feel like talking to a robot (2026-12-29): real conversations rather than one line each, a
balance where she doesn't have to answer every time, and words that type themselves out without being slow.

| Part | File |
|---|---|
| Each villager's conversations | [`src/talk/chats/`](../../src/talk/chats): one file each, listed in `index.js`, fetched when she comes near |
| Picking one, following an answer, remembering | [`src/talk/chats/pick.js`](../../src/talk/chats/pick.js) (pure) |
| The box, keys and touch | [`src/talk/Talk.jsx`](../../src/talk/Talk.jsx), `talk.css`, [`typing.js`](../../src/talk/typing.js) |
| Passing remarks, once they have talked twice in a day | [`src/talk/profiles.js`](../../src/talk/profiles.js) |
| The voice for each line | [`src/audio/conversation.js`](../../src/audio/conversation.js), [Living soundscape](../living-soundscape.md#conversation-voice-review) |
| Checks | [`tests/unit/village-talk.test.mjs`](../../tests/unit/village-talk.test.mjs), [`tests/smoke/talk.spec.js`](../../tests/smoke/talk.spec.js) |

## One conversation
```js
{ id: 'berry', say: ['curious: Quick question. Berries in the dough, or berries on top?'],
  replies: [
    { you: 'In the dough', back: ['happy: Purple bread! My gran would faint. I’m doing it.'] },
    { act: 'Point at the tart', back: ['laugh: Greedy. I like you.'] }],
  next: { say: ['Now you’ve got me thinking. What would you put in?'], replies: [ … ] } },
{ id: 'berry-done', after: ['berry', 0], say: ['So. Purple bread turns out grey.', 'Delicious, and grey.'] },
```

| Field | Meaning |
|---|---|
| `say` | What they say, a page for each string. `happy: ` in front picks the voice: `hello`, `chat`, `happy`, `laugh`, `curious`, `surprise`, `sad` or `soft`. Without one, the voice reads the line itself |
| `replies` | Two or three. `you` is something she says, `act` is something she does (shown in italics). `back` is what they answer. A reply can have its own `replies` |
| `next` | They carry on after any answer. Without `replies` they just keep talking |
| `stage`, `period`, `weather`, `recent` | Only when this is so. `stage` is what they are doing (`knead`, `sell`), and `recent` is what she just did (`gather`, `craft`, `fish`, `cat`, `dog`, `indoors`) |
| `doing` | Only while they do this [small thing](village-moments.md) (`tray`, `knit`). It goes ahead of everything else, and chats with a `stage` wait until it is over |
| `hearts` | Only for a friend this close |
| `after` | A callback, on a later day: the id it follows, or `[id, reply]` for one answer. It is said once each time that talk happened |

## Which one they start
Something true now comes first, then something new, then whatever has rested longest. Nothing comes back within a week
while something else fits. A callback goes ahead of the rest. A talk that asks is followed by one that doesn't, when
there is a choice. The pick depends only on the villager, the day and what they remember, so walking away and coming back
does not deal a new one. After two conversations in a day they have a passing remark about what they are doing.

Memory is `friend.chats` in the save (v12): `{ berry: [day, reply] }`. The first answer of a talk is the one kept. A talk
left before her answer is not remembered and may start again.

## Writing them
- One small moment about one thing, in that person's way of seeing. Not information about themselves.
- Keep the balance in each file: between a fifth and a half just talk, ask once, and go back and forth (tested).
- No wrong answers, no timers, and no note saying they will remember. Let the callback show it.
- Only say what is true at that moment. If it needs rain or an oven, say so with `weather` or `stage`. A `stage` must be a stop in that villager's own days (a test checks it against the village record). Don't hand over an
  item, promise an event or move anybody: talk changes nobody's day.
- Up to 130 letters on a page and 34 in a reply. Plain words, read aloud once before it goes in.
- Let them mention each other. It costs nothing, and it makes a village.

## The box
A line types itself out at about 58 letters a second, with a short breath at commas and full stops, and never longer than
2.4 seconds. The first press shows all of it. The box is laid out for the whole line, so it does not grow. With reduced
motion the line is there at once. Replies come in once the line is said: tap one, press 1 to 3, or use the arrows and E.
Her answer stays above their next line.

## Adding a villager
Write `src/talk/chats/<name>.js`, add it to `files` in `index.js`, and run the unit test. At least 12 conversations, with
four that fit any time. Then talk to them in the game, morning and evening.
