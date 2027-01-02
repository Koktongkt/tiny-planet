// Eleven colours in the lake, and a twelfth that only comes when nobody is painting it.
// How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'Ren’s twelfth paint pot', end: 'It’s empty. It’s meant to be.', say: 'soft: I’m just going to know about it.' },
  chapters: [
    { title: 'Eleven', steps: [
      { with: 'tall teen', todo: 'Ren is counting the lake’s colours.',
        say: ['I’ve got eleven colours in the lake. I’ve written them all down. Number four’s called “soup, but hopeful”.', 'The twelfth only comes when I’ve put my brushes away. I think it can see them.'],
        replies: [
          { you: 'I could go and look', back: ['surprise: Would you? But not with a rod. Or a basket. You’d have to go with nothing in your hands.'] },
          { you: 'What should I look for?', back: ['Nothing. I’m afraid that’s the difficult part. You’d have to go with nothing in your hands, and sit.'] },
          { you: 'Not today', later: true, back: ['That’s fine. It isn’t there today anyway. I’ve got my brushes with me.'] }] }] },
    { title: 'Nothing in your hands', thanks: ['tall teen', 'blue', 1], steps: [
      { deed: 'still', todo: 'Sit by the lake, and do nothing.', walk: ['A frog goes in.', 'The far bank gets a little further off.', 'After a while you stop waiting for it.', 'Oh.'], tell: 'Then a duck goes through it.' },
      { with: 'tall teen', todo: 'Tell Ren, before it turns into words.',
        say: ['surprise: You’ve got a look. You’ve got the LOOK. What was it like? Quickly, before it turns into words.'],
        replies: [
          { you: 'Like the inside of a shell', set: { colour: 'shell' }, back: ['surprise: …Yes. YES. I said that to you once. No. You said it to me. Did we both say it?'] },
          { you: 'Like a lamp in the next room', set: { colour: 'lamp' }, back: ['Oh. Oh, I hadn’t got that. That’s so much better than what I’d got.'] },
          { you: 'Like the end of a good yawn', set: { colour: 'yawn' }, back: ['curious: That’s… how is that right? That’s exactly right, and I can’t even spell it.'] }] }] },
    { title: 'Where it had just been', thanks: ['tall teen', 'yellow', 1], steps: [
      { with: 'tall teen', todo: 'See what Ren mixed in the night.',
        say: ['I mixed what you said. All night. That’s it, there. What do you think?'],
        replies: [
          { you: 'It’s very close', back: ['It’s close. It’s what you’d get if the colour had left the room and you painted the chair.'] },
          { you: 'It’s a lovely colour', back: ['It is lovely. It isn’t it. That’s nearly worse.'] }],
        next: { say: ['It’s like drawing Sota. I’ve got eleven good pictures of where it had just been.', 'curious: What were you doing, when it came? What were you thinking about?'],
          replies: [
            { you: 'Nothing at all', back: ['Nothing. I’ve never tried nothing. I always take a list.'] },
            { you: 'Supper', back: ['laugh: …Supper. A year I’ve been at this, and it comes for supper.'] }],
          next: { say: ['soft: I don’t think it’s in the lake. I think it’s what the lake looks like when you don’t want anything from it.'] } } }] },
    { title: 'Oh', hearts: 2, steps: [
      { with: 'tall teen', by: 'shore', when: { period: 'evening', weather: ['clear', 'cloudy'] }, starts: 'album', todo: 'Sit with Ren by the lake.',
        say: ['I left my brushes at home. On purpose. I don’t know what to do with my hands. It’s awful.'],
        replies: [
          { act: 'Sit down on the grass', back: ['Is this it? Is this what people do? …It’s rather comfortable.'] },
          { you: 'Put them in your pockets', back: ['They’re in there already. They’re holding on to each other.'] }],
        next: { say: ['*The frog goes in. The far bank gets a little further off. After a while neither of you is waiting.', 'surprise: …Oh.', 'soft: I’m not going to paint that. I’m just going to know about it.', 'Have you got a photograph? One you took yourself, of anything at all. I’d like to paint something you stopped for.'] } }] },
  ],
}
