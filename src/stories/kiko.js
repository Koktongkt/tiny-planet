// Stone bread: the grey loaf that Kiko's gran always called a mistake. How a story is written: docs/characters/village-stories.md
const bakery = { period: ['day', 'morning', 'evening'], stage: ['knead', 'sell'], place: 'at the bakery' }
export default {
  keep: { what: 'A small stone loaf', end: 'Kiko’s gran made it grey on purpose. Now it’s on the counter, with a card.', say: 'laugh: And if you ever find one on your step, it’s nothing to do with me. I’m very careless.' },
  chapters: [
    { title: 'That one', steps: [
      { with: 'baker', when: bakery, todo: 'Kiko has something to show you.',
        say: ['I made a loaf with berries in the dough. It ought to be purple. Look at it.', 'sad: Grey. Like a pavement.',
          'curious: Fuku had a slice. She went all quiet, and she said, “Oh. That one.” And she won’t say which one!'],
        replies: [
          { you: 'I’ll ask her', back: ['Would you? She tells you things. She only tells me my apron’s crooked.'] },
          { you: 'That is very grey', back: ['You could lose it on a path. Come on, help me. She likes you.'] },
          { you: 'Not today', later: true, back: ['That’s all right. It’ll keep. You could build with it.'] }] }] },
    { title: 'The same mistake', thanks: ['grandma', 'seedpack', 2], steps: [
      { with: 'grandma', when: { period: 'evening' }, todo: 'Ask Fuku about the grey loaf.',
        say: ['So Kiko sent you. I wondered how long it would take.', 'Her gran baked that loaf once a year. Grey as a wet morning. She said it was a mistake.'],
        replies: [
          { you: 'The same mistake?', back: ['Every year, for thirty years. Nobody’s that careless, child.'] },
          { you: 'What did it taste like?', back: ['soft: Like somebody had noticed.'] }],
        next: { say: ['Tell Kiko it isn’t berries that go in. It’s jam. Two jars.', 'And don’t tell her the rest. She’ll get there. She’s quick, once she stops talking.'] } }] },
    { title: 'Something on top', thanks: ['baker', 'flour', 2], learn: 'tart', steps: [
      { with: 'baker', when: bakery, needs: { jam: 2 }, todo: 'Bring Kiko two jars of jam.', hint: 'Cook it at home, 4 berries a jar',
        say: ['surprise: A mistake? GRAN? She made me plait a loaf eleven times because it looked tired.', 'It needs something on top, so people know it’s on purpose. What do we cut?'],
        replies: [
          { you: 'A flower', set: { mark: 'flower' }, back: ['Five petals. I’ve only got room for four. It’s a windy flower.'] },
          { you: 'A star', set: { mark: 'star' }, back: ['A star it is. …It’s more of a splat. It’s a star that’s landed.'] },
          { act: 'Push your thumb in', set: { mark: 'thumb' }, back: ['laugh: Your thumb! There. Nobody else in the world has got one of those.'] }] }] },
    { title: 'Three slices', thanks: ['baker', 'bread', 1], steps: [
      { with: 'baker', when: bakery, todo: 'See how the loaf came out.',
        say: ['It’s MORE grey. And it tastes like… I don’t know. Like being let off something.', 'I can’t sell it. Would you take three slices round? Don’t say it’s mine.'] },
      { any: [
        { with: 'old lady', todo: 'A slice for Ume',
          say: ['surprise: Well, I never. I gave the whole village the wrong tea once. Nobody slept for two days.', 'soft: Nobody said a word to me, either. And in the morning, this was on my step.'] },
        { with: 'postman', todo: 'A slice for Tanabe',
          say: ['surprise: Ah. …Excuse me. I’ll just put the bag down.', 'It was the week of the goose. I’d told nobody. And there it was on the mat, grey as anything.'] },
        { with: 'grandpa', todo: 'A slice for Ishi',
          say: ['I never got one. I was always cheerful. That was my trouble.', 'laugh: I did try sighing outside her window. She came out and gave me a broom.'] },
      ], todo: 'Take the slices round.' }] },
    { title: 'Oops', hearts: 2, steps: [
      { with: 'baker', when: bakery, todo: 'Tell Kiko what they said.',
        say: ['surprise: On the step? All of them?', 'surprise: She wasn’t making a mistake. She was making it LOOK like one. So nobody would have to say thank you.'],
        replies: [
          { you: 'She sounds lovely', back: ['She was terrifying. She was only lovely on the quiet.'] },
          { act: 'Hold her floury hand', back: ['sad: …It’s the flour. It gets in your eyes. It gets everywhere.'] }],
        next: { say: ['happy: Right. It goes on the counter, with a card. “Stone bread. Our mistake.”', 'laugh: And if you ever find one on your step, it’s nothing to do with me. I’m very careless.'] } }] },
  ],
}
