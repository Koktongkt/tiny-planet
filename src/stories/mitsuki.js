// One bee always comes home last, and nobody knows where she's been. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'A very small jar of honey', end: 'It tastes of clover, and right at the end it tastes of you.', say: 'soft: I think she’s got two.' },
  chapters: [
    { title: 'The late one', steps: [
      { with: 'mitsuki', todo: 'Mitsuki is waiting for one last bee.',
        say: ['You know the one who comes home last? All yellow, walking the last bit. I still can’t tell you where she goes.', 'It isn’t clover, and it isn’t cosmos. But it’s in the honey. Right at the end. It’s like a small argument.'],
        replies: [
          { you: 'I could follow her', back: ['happy: You’d have to pick her out of nine thousand. A little flour on her back would do it.'] },
          { you: 'She might like her privacy', back: ['She might. I’d only ask where. I shouldn’t ask who with.', 'You could follow her. A little flour on her back, and you’d know her anywhere.'] },
          { you: 'Not today', later: true, back: ['She won’t mind. She’ll only be late again.'] }] }] },
    { title: 'A little flour', thanks: ['mitsuki', 'seedpack', 2], steps: [
      { deed: 'flour', todo: 'Fetch a pinch of flour from the mill.', tell: 'One pinch, from the open sack. It’s in your pocket now, and a bit on your sleeve.' },
      { with: 'mitsuki', by: 'dust', when: { period: 'evening' }, todo: 'Take the flour to the hives.',
        say: ['soft: Slowly. Sideways. Don’t breathe on her.'],
        replies: [
          { act: 'Dust her with flour', back: ['laugh: There. Now she looks like Genji.'] },
          { you: 'Sorry, bee', back: ['She doesn’t mind. She thinks it’s weather.'] }],
        next: { say: ['@koharu: That’s not a ghost bee. That’s BEE.', 'Be here when they set off. She doesn’t hurry. She just doesn’t stop.'] } }] },
    { title: 'Further than you’d think', thanks: ['mitsuki', 'wild_honey', 1], steps: [
      { deed: 'bee', when: { period: 'morning' }, todo: 'Follow the floury bee.',
        walk: ['She goes past the patch by the gate, and doesn’t look at it.', 'She goes round the mill. Twice.', '@genji: surprise: There’s a bee here dressed as ME!', 'Over the meadow, and across the square, above everybody’s heads.', 'She keeps going. She goes down a lane you know.', 'And over a gate that you know very well.'],
        tell: 'She lands in the middle of your own garden, and gets to work as if she’s been coming for years.' }] },
    { title: 'A small argument', hearts: 2, steps: [
      { with: 'mitsuki', todo: 'Tell Mitsuki where she goes.',
        say: ['curious: Well? It’s the lake, isn’t it? I’ve always thought it was the lake.'],
        replies: [
          { you: 'It’s my garden', back: ['surprise: Yours? But that’s right over the… that’s twenty minutes’ walk. With legs. And a road.'] },
          { you: 'You’d better sit down', back: ['I am sitting down.', 'surprise: …I’m not, am I? I got up. It’s YOUR garden?'] }],
        next: { say: ['I noticed it in the first jar of the summer. I thought, “What’s got into them?” And it was you. You’d just got here.', 'laugh: I’ve been having you on my toast ever since.'],
          replies: [
            { you: 'What do I taste of?', back: ['laugh: Turnips. And somebody who waters things a bit too late in the day. It’s very good.'] },
            { you: 'I’m the small argument?', back: ['Every honey wants one. Without it, it’s only sweet.'] }],
          next: { say: ['Koharu asked how far a bee can go and still find her way back. I said miles, if she’s had a good look at the house.', 'soft: So she’s had a good look at yours. I think she’s got two.'] } } }] },
  ],
}
