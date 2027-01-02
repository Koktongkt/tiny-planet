// She wrote to the queen bee, and the queen hasn't any hands. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'A letter to a queen', end: 'There are two queens and they take turns. One of them writes a bit like you.', say: 'happy: So there’s two queens. They take turns.' },
  chapters: [
    { title: 'No hands', steps: [
      { with: 'koharu', todo: 'Koharu is waiting for the post.',
        say: ['sad: I wrote to the queen. I posted it in the little door. That was AGES ago, and she hasn’t said ONE thing.', 'It got loud in there. But that isn’t an answer. That’s only loud.'],
        replies: [
          { you: 'What did you write?', back: ['I said, “Dear Queen, are you lonely? Love from Koharu. P.S. It’s me.”'] },
          { you: 'Maybe she’s busy', back: ['That’s what Mum said. She said it in her thinking voice.'] },
          { you: 'Not today', later: true, back: ['Okay. She’s not going anywhere. She’s not allowed.'] }],
        next: { say: ['curious: I’ve worked out what it is. She hasn’t got any HANDS. So how’s she going to hold the pencil?', 'You’ve got hands.'] } }] },
    { title: 'The little door', thanks: ['koharu', 'clover', 3], steps: [
      { deed: 'desk', when: { period: ['evening', 'night'] }, todo: 'Write the queen’s answer at your desk.',
        asks: [
          { lead: 'Dear Koharu,', replies: [
            { act: 'It’s never lonely. There’s always a hum.', set: { hum: 'hum' } },
            { act: 'Thank you for walking so softly.', set: { hum: 'soft' } },
            { act: 'Tell me what it’s like outside.', set: { hum: 'outside' } }] },
          { lead: 'P.S. A queen would know rule three. It’s', replies: [
            { act: 'Always share snacks.', set: { rule: 'snacks' } },
            { act: 'Say hello to every flower.', set: { rule: 'flower' } },
            { act: 'Nobody has to be the best at anything.', set: { rule: 'best' } }] }],
        tell: 'Love from the Queen. It’s for the little door, when the bees are asleep.' },
      { deed: 'hive', when: { period: 'night' }, todo: 'Post it in the hive after dark.',
        tell: ['There’s already a letter in the little door.', 'It’s very neat, it’s sealed with beeswax, and it isn’t from a bee.'] }] },
    { title: 'Two queens', thanks: ['mitsuki', 'honey', 1], steps: [
      { with: 'mitsuki', todo: 'Ask Mitsuki about the other letter.',
        say: ['surprise: Ah. So you’ve met mine. I’ve started it nine times. I can’t get the voice right.', 'I keep trying to think what a queen would say. And it comes out like a woman with a lot of washing.'],
        replies: [
          { you: 'I wrote one too', back: ['laugh: Did you? Then there are two queens. In one hive that’s a war. …Or it’s a very well-loved child.'] },
          { you: 'What’s so hard about it?', back: ['“Are you lonely?” It’s quite a question, isn’t it? For before breakfast.'] }],
        next: {
          say: ['It took me a week to see it. She isn’t asking the queen.', 'soft: It’s just the two of us out here, and nine thousand bees. She’d like to know if it’s enough.'],
          replies: [
            { you: 'Is it?', back: ['soft: It was very quiet, once. And then somebody small began making rules.'] },
            { you: 'What will you say?', back: ['soft: I’ll say that. Just that. I don’t think I need the voice.'] }] } }] },
    { title: 'Rule three', hearts: 2, steps: [
      { with: 'koharu', todo: 'See if the queen has answered.',
        say: ['surprise: She ANSWERED! She answered TWICE! In two different writings!', 'happy: So there’s two queens. They take turns. Mum says that’s impossible. I said, have you LOOKED?'],
        replies: [
          { you: 'What did they say?', back: ['happy: The neat one isn’t lonely. She’s got somebody who makes the rules. …That’s ME! I make the rules!'] },
          { you: 'Does one write like me?', back: ['curious: A bit. You’d better change yours, so nobody gets muddled up.'] }],
        next: { say: ['And Mum had something in her eye, and we had toast for supper, and we had it on the ROOF.', 'happy: And we’ve got rule three back! It’s official! It’s from the QUEEN!'] } }] },
  ],
}
