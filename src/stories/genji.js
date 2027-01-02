// It's a push door, and he has pulled it for twenty-two years. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'The old PUSH sign', end: 'It was good advice. He read it every time.', say: 'soft: She was counting so she’d be SURE.' },
  chapters: [
    { title: 'Good advice', steps: [
      { with: 'genji', todo: 'Genji has had words with a door.',
        say: ['laugh: I’ve had words with that door again! I pulled it. It’s a PUSH door! It’s been a push door for twenty-two years!', 'Suzu made me a sign. “PUSH.” I read it every time. I think, “That’s good advice.” And I pull.'],
        replies: [
          { you: 'Why not change the door?', back: ['Change the… say that again.', 'surprise: No, don’t! She’ll hear you!'] },
          { you: 'Have you tried pushing?', back: ['laugh: Once! I went in so fast that I came out of the other side!'] },
          { you: 'Not today', later: true, back: ['Right you are! It’ll be here! It’s always here! That’s the trouble with it!'] }],
        next: { say: ['soft: She’s got a lot to look after, for a small person. I’d like there to be one thing less, and I’d like it not to be me.', 'happy: A HANDLE. That’s what a pulling man needs. Bring me a nice bit of driftwood. And not a word to Suzu!'] } }] },
    { title: 'Not a word to Papa', thanks: ['miller girl', 'wheat', 3], steps: [
      { with: 'miller girl', todo: 'Suzu wants a word about the door.',
        say: ['surprise: You can’t tell Papa. PROMISE. It’s about the door.', 'I’ve counted. He pulls it fourteen times a day. He’s never pushed it first. Not ONCE. So it isn’t Papa who’s wrong.', 'If the wind doesn’t do what your drawing says, you don’t tell off the wind. It’s the DOOR that’s wrong.'],
        replies: [
          { you: 'I promise', back: ['Good. Write it down.', 'surprise: No! DON’T write it down!'] },
          { act: 'Keep a very straight face', back: ['curious: What’s the matter with your face? Is it flour? Have you got flour in it?'] }],
        next: { say: ['I’m going to turn the hinges round, so it opens the other way. I can reach the bottom one. I need somebody tall.'] } }] },
    { title: 'It’s when it stops', thanks: ['genji', 'flour', 3], steps: [
      { with: 'genji', by: 'sails', when: { period: ['morning', 'day', 'evening'] }, needs: { driftwood: 1 }, hint: 'Along the beach, by the harbour', todo: 'Take Genji driftwood, and turn the sails.',
        say: ['*The sails go round into the wind. If the mill goes quiet, they both look up. So it mustn’t go quiet.', 'happy: That’s a lovely bit of wood! Listen to that rumble! She won’t hear a thing under that!'] },
      { deed: 'hinge', todo: 'Hold the top hinge for Suzu.', tell: 'You hold the top one. She does the bottom one. Neither of you says a word.' },
      { with: 'genji', by: 'handle', todo: 'Now hold the handle for Genji.',
        say: ['curious: What’s that knocking?'],
        replies: [
          { you: 'The wind', back: ['laugh: Borrowed a hammer, has it? Ha! Tell it to bring it back!'] },
          { you: 'What knocking?', back: ['You’re quite right. What knocking? I never heard a thing. Don’t tell Suzu I didn’t.'] }] },
      { with: 'miller girl', by: 'hinge', todo: 'And back to Suzu, round the side.',
        say: ['curious: What’s Papa doing round there? He’s whistling. He only whistles when he’s hiding something.', '…I bet he’s broken the wheelbarrow again. I’ll find out AFTER.'] }] },
    { title: 'Pull', hearts: 2, steps: [
      { with: 'genji', by: 'door', when: { period: ['morning', 'day'] }, todo: 'Be at the mill door in the morning.',
        say: ['happy: Suzu! Good morning! I’m just going in! By the DOOR! You may want to watch!', '@miller girl: surprise: Papa, wait, WAIT, I’ve got to tell you something first, it’s…', '*He takes hold of the handle, and he pulls. It opens.', 'surprise: It opened. …It OPENED! I PULLED it!', '@miller girl: surprise: I turned the hinges round! So you’d be right! …Papa, where did that HANDLE come from?'],
        replies: [
          { you: 'You both told me not to tell', back: ['laugh: You’ve been carrying BOTH? That’s two sacks on one head, that is! Suzu, get a chair!'] },
          { act: 'Say nothing at all', back: ['laugh: Look at that face! It KNEW! That face has known since Thursday!'] }],
        next: { say: ['@miller girl: A handle’s no good without the hinges. And hinges are no good without a handle. We did HALF each.', 'soft: She made me right. Twenty-two years, and I thought she was counting my mistakes.', 'soft: She was counting so she’d be SURE.'] } }] },
  ],
}
