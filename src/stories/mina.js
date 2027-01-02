// She has had an answer ready since she was seven. Part of the mystery of lost things.
// How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'A bottle that has been round', end: 'It went all the way, twice. Mina says it has earned a shelf.', say: 'happy: Then you can hear the pier from further out. And whoever’s next can go on from there.' },
  chapters: [
    { title: 'Back by lunch', steps: [
      { with: 'sailor girl', todo: 'Mina has a bottle that won’t leave.',
        say: ['You know my bottle? The one that came in on the tide. “Is anybody there?” With the heart.', 'I’ve written back. “Yes. Where are you?” I’ve thrown it off the pier six times. It’s always back by lunch.'],
        replies: [
          { you: 'It likes you', back: ['surprise: It’s not supposed to like me! It’s supposed to like somebody I’ve never met!'] },
          { you: 'Throw it further', back: ['I did. I hit Gonta. He said “Hm”, and he threw it back.'] },
          { you: 'Not today', later: true, back: ['That’s all right. I’ve had it since I was seven. It’s used to waiting.'] }],
        next: { say: ['soft: It wants to go out past the second buoy. And I… don’t.', 'Would you take it? And when you’re out there, stop, and listen. And tell me what it sounds like.'] } }] },
    { title: 'Where the sound changes', thanks: ['sailor girl', 'glass', 2], steps: [
      { deed: 'bottle sea', todo: 'Take the skiff past the second buoy.', walk: ['You can’t hear the bell any more.', 'Now the gulls have gone.', 'And now the boards.'], tell: 'It bobs there for a moment, as if it’s looking both ways, and it sets off.' },
      { with: 'sailor girl', todo: 'Tell Mina what it sounded like.',
        say: ['surprise: You went! I watched you till you were a dot. Then I watched the dot. What did it SOUND like?'],
        replies: [
          { you: 'Like a room after a party', set: { sound: 'party' }, back: ['soft: Oh. …Oh, but that’s not frightening. That’s only when you do the cups.'] },
          { you: 'Like snow', set: { sound: 'snow' }, back: ['surprise: SNOW! I’ve never… is that what it’s like? I’d have stayed, if I’d known it was snow.'] },
          { you: 'Like somebody listening', set: { sound: 'listening' }, back: ['soft: …To me? You mean it doesn’t go quiet. It just stops to hear what you’ll say.'] }],
        next: { say: ['I’m putting that on the list. In your words. I only ever wrote “no.”'] } }] },
    { title: 'Number one', thanks: ['sailor girl', 'spiral_shell', 1], steps: [
      { with: 'sailor girl', when: { period: 'evening' }, todo: 'Ask Mina if the bottle came back.',
        say: ['It hasn’t come back. It’s past lunch. It’s past TEA.', 'So I got the chart out. If it goes out there and never turns, it goes right across. And it comes out at number one.'],
        replies: [
          { you: 'The other side of the planet?', back: ['Yes. The top of my list. It’s twenty minutes’ walk, and I’m SAVING it.'] },
          { you: 'So go and look', back: ['surprise: But then it’s not number one any more! Then it’s only a beach!'] }],
        next: { say: ['You go. See if there’s anybody there. But don’t tell me what it’s like! Just say yes or no.'] } },
      { deed: 'bottle shore', todo: 'Walk to the wide sand below the meadow.', letter: ['Yes. Where are you?'],
        asks: [{ aside: true, lead: 'You look up the beach, and you look down it. There’s nobody there but you.', replies: [
          { act: 'Here. It’s sunny. Come over', set: { note: 'here' } }, { act: 'Right at the top of your list', set: { note: 'list' } }, { act: 'On the other side of you', set: { note: 'side' } }] }],
        tell: 'You throw it as far as you can.' }] },
    { title: 'The T', thanks: ['sailor girl', 'sand_dollar', 1], nights: 2, steps: [
      { with: 'sailor girl', todo: 'Mina has had a letter.',
        say: ['surprise: They ANSWERED! It came in by itself! Look! LOOK! And it’s not even wet!', '*You see her look at the writing, and then at you, and then at the writing.', 'soft: …Oh, you. You went all that way and you wrote it THERE. So it’s true. There was somebody there.'],
        replies: [
          { you: 'You said to see', back: ['happy: I did, didn’t I? I’m going to pin it up. Hold this end.'] },
          { act: 'Look at the first letter', back: ['That’s the one that started it. I like to keep them together.'] }],
        next: { say: ['*She writes the day on it, for the list: TUESDAY. The pencil goes right through the paper on the T.', '*In the first letter, the one that came in on the tide, somebody has pressed much too hard on the T.'],
          replies: [
            { act: 'Put them side by side', back: ['curious: What? They’re just… That’s my… Everybody does a T like that. …Do they?'] },
            { you: 'You press too hard on the T', back: ['surprise: I do not press too… oh. OH. Give me that.'] }],
          next: { say: ['surprise: I threw one in. Off this pier, when I was six. I’d forgotten! I only remembered the waiting.', 'It’s been all the way ROUND. It’s taken it years. It must have stopped to look at everything.', 'soft: So I asked if anybody was there. And I sat here till somebody was. And it was ME.'] } } }] },
    { title: 'There isn’t a third', hearts: 2, steps: [
      { with: 'sailor girl', when: { period: 'morning' }, todo: 'Find Mina early, in the morning.',
        say: ['I went out. Just now, before the gulls were up. I went past the second buoy.', 'happy: It sounds like what you said. I had your words with me, so it didn’t go quiet.'],
        replies: [
          { you: 'What about the third buoy?', back: ['surprise: There ISN’T one! I looked! I’ve been working up to it for years, and it stops at two!'] },
          { act: 'Salute', back: ['laugh: Wrong hand. …No, keep it. That’s how Kenta does it. That’s how everybody does it now.'] }],
        next: { say: ['So I’m putting one there. Nagi’s done the float. And I’ve hung a bell on it.', 'happy: Then you can hear the pier from further out. And whoever’s next can go on from there.'] } }] },
  ],
}
