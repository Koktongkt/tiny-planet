// The last page: who sends the letter with no name on it. When everything that was lost has come home. How a story is written:
// docs/characters/village-stories.md
export default {
  keep: { what: 'The letter about the gate', end: 'You know the writing now. It presses hard at the start, and then it relaxes.', say: 'soft: …Well. It knows the way.' },
  chapters: [
    { title: 'Nothing for you today', thanks: ['postman', 'heather', 2], steps: [
      { with: 'postman', by: 'post', when: { period: 'morning' }, todo: 'Tanabe is waiting at your gate.',
        say: ['*The gate opens without a squeak.', 'I’ve got nothing for you today. I’ve come to ask for one.', 'I’ve carried one letter with no name on it, and I saw what it did. I’d like to carry another before I retire.', 'It can be to anybody. Somebody who did a small thing, and thinks nobody noticed.'],
        replies: [
          { you: 'I’ll try', back: ['That’s how the good ones start.'] },
          { you: 'I don’t know who to write to', back: ['No. One doesn’t. One sits down, and the hand knows.'] },
          { you: 'Not today', later: true, back: ['Quite right. It isn’t a bill.'] }] },
      { deed: 'desk', when: { period: ['evening', 'night'] }, todo: 'Write it at your own desk, in the evening.',
        letter: ['To the one who fixed the gate.', 'It had squeaked for so long that nobody heard it any more. You heard it.', 'That’s all I wanted to say. Thank you.'], tell: 'You pressed hard at the start, and then you relaxed.' }] },
    { title: 'It knows the way', hearts: 2, steps: [
      { with: 'postman', by: 'post', when: { period: 'morning' }, todo: 'Give Tanabe the letter, in the morning.',
        say: ['*You hold out the letter. He reads the front, and he looks at the gate, and then he looks at you.', 'Ah.', 'So that’s how I came to be early.'],
        replies: [
          { you: 'Will it get there?', back: ['It already has. I put it in your box myself.'] },
          { act: 'Say nothing', back: ['Quite right. I’ve been a postman a long time. I think I’d rather not know the route.'] }],
        next: { say: ['*He’s nearly at the bend when the wind takes it out of the top of his bag.', '*It goes up, over the hill, the way everything does.', 'soft: …Well. It knows the way.'] } }] },
  ],
}
