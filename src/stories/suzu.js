// Five ribbons, and who lends the wind. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'A bit of Suzu’s ribbon', end: 'The sea lends the wind. At the top of the Peak it turns round, and it goes home.', say: 'surprise: So it IS only borrowed. …Papa was right.' },
  chapters: [
    { title: 'A fair test', thanks: ['miller girl', 'fluff', 3], steps: [
      { with: 'miller girl', when: { hours: [5, 12.5] }, todo: 'Suzu is starting an experiment.',
        say: ['I tested the wind with a feather, and it wasn’t fair. A feather gives up halfway.', 'happy: Ribbons can’t give up! If you tie them somewhere high, all they can do is point. What colour?'],
        replies: [
          { you: 'Red', set: { colour: 'red' }, back: ['So we can see it from the other side! Except we can’t. It’s a planet.'] },
          { you: 'Blue', set: { colour: 'blue' }, back: ['The same as wind! …Then how will we see it? Never mind. I like it.'] },
          { you: 'Yellow', set: { colour: 'yellow' }, back: ['laugh: Like a duck. A very thin duck. Good.'] }],
        next: { say: ['The mill, the end of the pier, the top rice field and the great tree. I’d go, but I’ve got to be home for lunch.'] } },
      { any: [
        { deed: 'ribbon mill', todo: 'A ribbon at the mill' },
        { deed: 'ribbon pier', todo: 'A ribbon at the end of the pier' },
        { deed: 'ribbon rice', todo: 'A ribbon at the top rice field' },
        { deed: 'ribbon tree', todo: 'A ribbon at the great tree' },
      ], todo: 'Tie the ribbons up high.' }] },
    { title: 'All the same way', thanks: ['miller girl', 'berries', 4], steps: [
      { with: 'miller girl', todo: 'Tell Suzu which way the ribbons point.',
        say: ['curious: What did they do? Which way did they point? Don’t round it!'],
        replies: [
          { you: 'They all pointed uphill', back: ['surprise: ALL of them? Even the pier? But the pier’s on the other side!'] },
          { you: 'All different ways', back: ['Were they all pointing away from the sea? Then that’s the SAME way! It’s a round planet!'] }],
        next: { say: ['So it’s all going to one place. What’s at the top?', 'I kept one ribbon back. A scientist always keeps one back.'] } }] },
    { title: 'The top of everything', thanks: ['miller girl', 'feather', 1], steps: [
      { deed: 'ribbon peak', todo: 'Tie the last ribbon on Keepers’ Peak.',
        tell: ['It doesn’t point anywhere. It goes round and round, and then straight up.', 'Something is caught in the stones beside it: a feather, with a small, very neat number one on it.'] }] },
    { title: 'Things Papa got right', hearts: 2, steps: [
      { with: 'miller girl', todo: 'Show Suzu the feather.',
        say: ['surprise: That’s MY feather! That’s my one! It went all the way up there by itself?', 'So the sea lends it. It goes up every side at once, and at the top it turns round and goes home.', 'surprise: So it IS only borrowed. …Papa was right.', 'sad: I haven’t got a page for that.'],
        replies: [
          { you: 'You could start one', back: ['Things Papa got right. One. …I’ll have to go back and check the others.'] },
          { you: 'Will you tell him?', back: ['laugh: He’ll be UNBEARABLE. …Yes.'] }],
        next: { say: ['And if things blow off, they go up there, and then they come down somewhere else. So nothing’s lost.', 'happy: And I know what it’s bringing us now! Ask me about tomorrow. I’ll be right. I’ll write it down.'] } }] },
  ],
}
