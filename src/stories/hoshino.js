// The oldest spoon on the planet, and whose it is. How a story is written: docs/characters/village-stories.md
const reading = (time, todo, tell) => ({ deed: 'duck ' + time, when: { period: time }, todo, tell })
export default {
  keep: { what: 'A little tin duck', end: 'It was never eight hundred years old. It was Ishi’s, and it was lunch.', say: 'soft: And I have never, ever been able to give one back.' },
  chapters: [
    { title: 'Left foot forward', steps: [
      { with: 'scholar', todo: 'Hoshino has found a duck.',
        say: ['happy: You remember my duck. In the notes, looking as if it knew something. Well, look at THIS.', 'surprise: My spoon. Eight hundred years old. And on the handle, very small: a duck! Left foot forward!',
          'happy: And there’s the very same duck on a roof at the harbour. Eight hundred years apart! It’s a tradition!'],
        replies: [
          { you: 'Or it’s the same duck', back: ['curious: That would make it a very… oh. Oh, that’s a good one. I’ll write that down.'] },
          { you: 'What does it mean?', back: ['happy: I don’t know! That’s the best part! We’re standing right at the edge of it!'] },
          { you: 'Not today', later: true, back: ['Naturally. It’s kept for eight hundred years. I’ll put it back in its sock.'] }],
        next: { say: ['curious: I want to know where that duck points. Three readings. I’d go myself, but I’ve been up a ladder once.'] } }] },
    { title: 'Three readings', thanks: ['scholar', 'shard', 2], steps: [
      { todo: 'See where the harbour’s duck points.', any: [
        reading('morning', 'In the morning', 'It points at the ruins.'),
        reading('day', 'In the daytime', 'The ruins. The wind doesn’t seem to come into it.'),
        reading('evening', 'In the evening', 'Still the ruins. It hasn’t moved a feather.')] },
      { with: 'fisherman', todo: 'Ask Gonta about the duck.',
        say: ['That thing? Doesn’t turn. Never has. It’s nailed on.'],
        replies: [
          { you: 'Who nailed it?', back: ['Ishi’s grandad. Made it, too. He did ducks, spoons, teeth.'] },
          { you: 'How old is it?', back: ['curious: Older than me. Younger than the pier. Ishi’s grandad nailed it. Why, what’s the professor say?'] }],
        next: { say: ['surprise: Eight HUNDRED? …Hm. I’d not tell him. I’d not know how to stop his face.'] } }] },
    { title: 'Five spoons', thanks: ['grandpa', 'chestnut', 3], steps: [
      { with: 'grandpa', when: { stage: 'bench', place: 'on his bench' }, todo: 'Ask Ishi about his grandfather’s duck.',
        say: ['laugh: Ah. You’ve been to look at the duck. I wondered who’d get there first.', 'My grandfather nailed it up to face the ruins. We had our picnics there. He said a duck ought to point at lunch.',
          'curious: Look here. This is his basket. Six spoons, a duck on every handle. Now count them.'],
        replies: [
          { act: 'Count the spoons', back: ['Five. Yes. I lost the other one in the ruins, being chased by a wasp. I was eight.'] },
          { you: 'Why didn’t you say?', back: ['The professor held it up to the whole square. Like a baby. Would YOU have?', 'There are five. I lost the other one in the ruins, being chased by a wasp. I was eight.'] }],
        next: { say: ['soft: It’s a good spoon. It’s never been so well looked after. I don’t need it back.', 'So I leave it to you. Tell him or don’t. I’ll swear to anything. I’ve had sixty years’ practice.',
          'laugh: Oh, and if you do tell him, ask him for my ladder. He’s had it since the spring.'] } }] },
    { title: 'The oldest spoon on the planet', hearts: 2, steps: [
      { with: 'scholar', todo: 'Go back to Hoshino.',
        say: ['happy: Well? What did the duck say? I’ve cleared a whole case. I’ve bought a small cushion.'],
        replies: [
          { you: 'It’s Ishi’s. From a picnic', back: ['surprise: …Ishi’s. Then it isn’t eight hundred. It’s sixty. …It’s got a WHOSE.'] },
          { you: 'It’s a very good spoon', back: ['curious: You went pink. So did Ishi. …It’s his, isn’t it? You’re both dreadful at this.'] }],
        next: { say: ['Do you know, I’ve dug up four hundred spoons. I’ve wondered about every one of them.', 'soft: And I have never, ever been able to give one back.', 'surprise: I must go and find him! I must… good heavens. What does one SAY?'],
          replies: [
            { you: '“You dropped this”', back: ['laugh: Yes! Sixty years late! Oh, that’s perfect. I’ll practise it.'] },
            { you: 'He wants his ladder back', back: ['surprise: The LADDER! It was HIS ladder! That’s who I had to ask!'] }],
          next: { say: ['And he’ll only tell me to keep it. So it’ll need a card. You’d better write it. I’d put a footnote.'],
            replies: [
              { act: 'Eight hundred years old, roughly', set: { card: 'roughly' }, back: ['laugh: ROUGHLY! Nobody can argue with roughly.'] },
              { act: 'Lost at a picnic. Found by a friend', set: { card: 'picnic' }, back: ['soft: …Yes. That’s the whole of it, isn’t it? I shan’t need the footnote.'] },
              { act: 'Ask Ishi', set: { card: 'ishi' }, back: ['laugh: They will, too. And he’ll tell them about the wasp.'] }] } } }] },
  ],
}
