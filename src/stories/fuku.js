// The thing Fuku has knitted since spring: a shawl, for her, and for the reading chair when she is out. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'The end of the wool', end: 'It was never Ishi’s size. It was yours from the start.', say: 'soft: And here’s the end of the wool. Don’t throw it away. It’s how you know that a thing is finished.' },
  chapters: [
    { title: 'Arms out', steps: [
      { with: 'grandma', todo: 'Fuku wants to measure you.',
        say: ['I’ve been knitting this since spring, and it still won’t tell me what it is.', 'Stand there a minute, would you? Arms out. Ishi’s about your size.'],
        replies: [
          { you: 'He’s much taller than me', back: ['Is he? I’ve only ever known him sitting down.'] },
          { act: 'Put your arms out', back: ['Good. Not so stiff. You’re a person, not a washing line.'] },
          { you: 'Not today', later: true, back: ['Then I’ll guess. I’m a very good guesser.'] }],
        next: { say: ['Hm. It wants to go on, and I’ve no wool left. Three good handfuls would do it.', 'Brush the sheep up in the meadow. Don’t chase them. They’re in no hurry, so you can’t be either.'] } }] },
    { title: 'What colour are you?', thanks: ['grandma', 'tea', 2], steps: [
      { with: 'grandma', needs: { wool: 3 }, todo: 'Brush the sheep, and bring Fuku the wool.', from: 'meadow',
        say: ['happy: Still warm. Lovely. But it can’t all be sheep-coloured.', 'Go and ask people for me. Not what colour they like. What colour they ARE.'],
        replies: [
          { you: 'What colour am I?', back: ['I’ll know when it’s finished.'] },
          { you: 'What colour are you?', back: ['Whatever’s left in the basket, dear. It’s always been the best one.'] }] },
      { any: [
        { with: 'grandpa', todo: 'Ask Ishi what colour he is', say: ['Brown. A good plain brown, like an honest man. …Put a bit of red in it, then.'] },
        { with: 'toddler', todo: 'Ask Momo what colour he is', say: ['happy: I’m STRIPES.'],
          replies: [{ you: 'Which stripes?', back: ['laugh: ALL the stripes.'] }] },
        { with: 'basket girl', todo: 'Ask Hana what colour she is', say: ['happy: I’m pink! And Grandma Fuku’s pink too. I asked her face.'] },
      ], todo: 'Ask them what colour they are.' }] },
    { title: 'All the stripes', thanks: ['grandma', 'yarn', 1], steps: [
      { with: 'grandma', needs: { berries: 2, acorn: 2 }, oneOf: ['sunpetal', 'lavender', 'moonleaf'],
        todo: 'Bring Fuku colours for the wool.', hint: 'Pick them on your walks',
        say: ['Stripes. Well, that settles it. I should have asked him in the spring.', 'Berries for the pink, and acorns for the brown. And one more, for the edge. You pick it.'],
        replies: [
          { act: 'Give her a sunpetal', give: 'sunpetal', set: { stripe: 'sunpetal' }, back: ['Yellow. …Now, who told you that?'] },
          { act: 'Give her lavender', give: 'lavender', set: { stripe: 'lavender' }, back: ['soft: Oh, that’s a quiet one. It’ll keep the others in order.'] },
          { act: 'Give her a moonleaf', give: 'moonleaf', set: { stripe: 'moonleaf' }, back: ['That’ll look like nothing at noon, and like the lake at bedtime.'] }] }] },
    { title: 'The right size', hearts: 2, steps: [
      { with: 'grandma', when: { period: ['evening', 'night'], near: 'grandpa' }, todo: 'See Fuku when Ishi is there too.',
        say: ['Up you get. Arms out, the same as before. …There. I thought so.', '@grandpa: surprise: That’s never my size.', 'soft: No, dear. It never was.'],
        replies: [
          { you: 'It’s for me?', back: ['If I’d said so, you’d have told me you were all right.'] },
          { act: 'Wrap it round you', back: ['happy: There. Now you look as if you live here.'] }],
        next: { say: ['So it’s a shawl. All that time, and it only wanted asking. When you’re out, put it on your chair. It’ll keep the place warm.', 'soft: And here’s the end of the wool. Don’t throw it away. It’s how you know that a thing is finished.'] } }] },
  ],
}
