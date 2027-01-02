// Where the water goes when it has been in the last paddy. Part of the mystery of lost things.
// How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'A petal that came back', end: 'It’s got a nick in one side. It has been round at least twice.', say: 'soft: I’m going to stand where the front comes.' },
  chapters: [
    { title: 'Not past the big stone', steps: [
      { with: 'yui', todo: 'Yui is waving at the water.',
        say: ['I put a petal in. It went under the gate. I’m not allowed past the big stone, so I waved.', 'That’s forty-one. I skipped fifty-seven, but I haven’t got to it yet.'],
        replies: [
          { you: 'I’ll follow one for you', back: ['surprise: All the way? Even the boring bits? …The boring bits are the best.'] },
          { you: 'I think it goes to the lake', back: ['Maybe. But maybe isn’t a place.'] },
          { you: 'Not today', later: true, back: ['That’s all right. I’ve got a snail to see to.'] }],
        next: { say: ['You’ve got to pick a colour you’ll know again. Not pink. I’ve done pink.'],
          replies: [
            { you: 'Yellow', set: { petal: 'yellow' }, back: ['happy: You can see yellow from ever so far.'] },
            { you: 'White', set: { petal: 'white' }, back: ['White’s good. It looks like it’s listening.'] },
            { you: 'Violet', set: { petal: 'violet' }, back: ['happy: Violet! Nobody’s ever put in a violet one.'] }] } }] },
    { title: 'The boring bits', thanks: ['yui', 'sakura', 3], steps: [
      { deed: 'petal', when: { period: 'evening' }, todo: 'Follow your petal from the top gate.',
        walk: ['It goes round twice at the top gate, as if it’s reading the sign.', 'It’s stuck behind a snail. You wait.', 'It’s going sideways. It doesn’t seem to mind.', 'Under the last gate, and into the stream, and down towards the lake.'],
        tell: 'The light goes, and so does the petal.' },
      { with: 'yui', todo: 'Tell Yui about the boring bits.',
        say: ['curious: What did it do? Don’t leave anything out.'],
        replies: [
          { you: 'It waited for a snail', back: ['Was the snail cross?', 'soft: …No. I don’t think it knew. That was nice of the petal.'] },
          { you: 'I lost it in the dark', back: ['soft: That’s all right. You got further than anybody.'] }] }] },
    { title: 'Hello again', thanks: ['yui', 'bamboo_shoot', 3], steps: [
      { with: 'yui', by: 'hello', when: { period: ['morning', 'day'] }, todo: 'Yui wants you at the top gate.',
        say: ['surprise: Look. Don’t touch it. LOOK.', '*It’s your petal. It’s the same colour, and it has the same nick in one side.', 'You put it in here. And you saw it go out down there. And it’s come in here.'],
        replies: [
          { you: 'Water can’t go uphill', back: ['You can say it can’t. But you’ve got to say it to the petal.'] },
          { you: 'Then there’s a bit nobody saw', back: ['Yes. In the night. Suzu says that’s always where the good part is.'] }],
        next: { say: ['soft: So they weren’t gone. All forty-one. They went past me again, and I was still looking the other way.', 'I’ve been waving at the backs.'] } }] },
    { title: 'The front', hearts: 2, steps: [
      { with: 'yui', by: 'bank', when: { on: 'cart', place: 'by the farm’s road' }, starts: 'cart', todo: 'Wait for the cart with Yui.',
        say: ['When Mama takes the cart, I always wave at the back of it. It’s the last part to go.', 'I’m not going to do that today. I’m going to stand where the front comes.'],
        replies: [
          { act: 'Stand there with her', back: ['soft: You’ve got to be quiet. You can hear the cart before you can see it. It rattles like a joke.'] },
          { you: 'You’ll be good at that', back: ['I’ve never done it before. I might wave too early.', 'soft: …I don’t think you can, though.'] }] },
      { with: 'farm wife', todo: 'Ask Sachi about her way home.',
        say: ['surprise: She was right there on the bank, waving with her whole arm. Before I’d even got round the corner!', 'laugh: I forgot the words. I NEVER forget the words. I just stood in the road with the cart and waved.'] }] },
  ],
}
