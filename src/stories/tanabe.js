// The letter to the one who fixed the gate, and the one he never answered. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'The old peg from your gate', end: '“The kettle is on,” said his letter. Tanabe went, eleven years late.', say: 'happy: It still was, you know. On.' },
  chapters: [
    { title: 'Ten gates', steps: [
      { with: 'postman', todo: 'Tanabe has a letter to deliver.',
        say: ['I’ve still got this one. “To the one who fixed the gate.” I’ve asked at ten of them.', 'That leaves yours. And forgive me, but yours hasn’t been fixed. It squeaks like a small pig.'],
        replies: [
          { you: 'It does not!', back: ['laugh: I’m afraid it does. Every morning. I’ve grown rather fond of it.'] },
          { you: 'I could fix it', back: ['You could. But then it’d be your letter. Is that allowed? I’d have to look it up.'] },
          { you: 'Not today', later: true, back: ['No hurry. It’s been in the bag for weeks. It’s quite settled.'] }],
        next: { say: ['A new peg would do it. One bit of wood. I’m only thinking aloud.'] } }] },
    { title: 'The squeak', thanks: ['postman', 'pine_tea', 1], steps: [
      { deed: 'gate', needs: { wood: 1 }, todo: 'Put a new peg in your garden gate.', from: 'forest', tell: 'The gate shuts without a sound.' }] },
    { title: 'Too early', thanks: ['postman', 'birch_paper', 2], steps: [
      { deed: 'letter', todo: 'Read the letter in your letterbox.',
        letter: ['To the one who fixed the gate.', 'It had squeaked for so long that nobody heard it any more. You heard it.', 'That’s all I wanted to say. Thank you.'],
        tell: 'There’s no name. The writing presses hard at the start, and then it relaxes.' },
      { with: 'postman', todo: 'Ask Tanabe about the letter.',
        say: ['Your gate didn’t say a word this morning. So I put the letter in your box.', 'curious: And then I stopped in the road. That letter’s been in my bag for WEEKS.', 'surprise: I’ve been late. I’ve been rained on. I’ve been eaten by a goat. I’ve never once been early.'],
        replies: [
          { you: 'Do you know the writing?', back: ['curious: I’ve seen it somewhere. It’ll come to me on the hill.'] },
          { you: 'It looks like mine', back: ['curious: …It does, rather. Now, how on earth would you manage that?'] }],
        next: { say: ['Will you write back? Nobody ever answers the ones with no name. I’ve always thought it a pity.', 'Put it in your box, and I’ll see it gets there. I don’t know how. That’s never stopped me.'] } },
      { deed: 'answer', todo: 'Write back, at your letterbox.', tell: 'The little flag goes up. Tanabe will see to it.',
        replies: [
          { act: 'The gate says thank you too', set: { answer: 'gate' } },
          { act: 'I hope somebody hears yours', set: { answer: 'heard' } },
          { act: 'Come by. The kettle’s on.', set: { answer: 'kettle' } }] }] },
    { title: 'Eleven years late', hearts: 2, steps: [
      { with: 'postman', when: { period: 'evening' }, todo: 'Meet Tanabe on his last round.',
        say: ['You answered somebody with no name. It took you one evening.', 'I’ve got a letter from somebody whose name I do know. “Dear Tanabe, the kettle is on.”', 'soft: That was eleven years ago. I’ve been looking for the right words.'],
        replies: [
          { you: 'You don’t need many', back: ['soft: No. …No, I don’t suppose one does.'] },
          { act: 'Hold out your pencil', back: ['soft: …You’re quite right. Hold the bag a moment.'] }],
        next: { say: ['happy: There. “I’m on my way.” I’ll have to deliver it myself. It’s the last house.'] } },
      { with: 'postman', tomorrow: true, todo: 'Ask Tanabe how it went.', say: ['happy: It still was, you know. On.'] }] },
  ],
}
