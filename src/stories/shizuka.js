// One word of gossip, and what was in the jar. How a story is written: docs/characters/village-stories.md
// `by`: the talk begins at a place (things/deeds.js): she pours for a guest, or Shizuka sits in the guest's place.
const lit = { period: ['evening', 'night'] }
const guest = (who, on, say) => ({ with: who, when: { period: 'day', stage: 'drinkTea', place: 'at the tea house', on }, stays: true, by: 'pour', todo: 'Pour for a guest', say })
export default {
  keep: { what: 'A jar of buttons', end: 'There was never any marmalade. She only wanted somebody to turn round.', say: 'soft: Nobody has ever poured for me in this room. I don’t know where to put my hands.' },
  chapters: [
    { title: 'One word', steps: [
      { with: 'yukata lady', todo: 'Shizuka has been careless.',
        say: ['I’ve been careless. I said a word to Daikichi yesterday. Only one, and only quietly.', 'laugh: By supper it had been to the harbour and back. It had grown a jar and a scandal.'],
        replies: [
          { you: '“Marmalade”?', back: ['soft: Do lower your voice. There. Now people will really think it’s something.'] },
          { you: 'What did you say?', back: ['laugh: If I told you, you’d stop wondering. And you wonder so beautifully.'] },
          { you: 'Not today', later: true, back: ['Of course. It’ll be even bigger by tomorrow.'] }],
        next: { say: ['curious: I want to know how far it’s gone, and nobody will say it to MY face. Would you pour for two of my guests?', 'Wrist, not arm. And don’t ask them anything. A full cup asks for you.'] } }] },
    { title: 'Two cups', thanks: ['yukata lady', 'tea', 3], steps: [
      { enough: 2, todo: 'Pour for two guests at the tea house.', any: [
        guest('scholar', 'tea scholar', ['I shan’t ask about the marmalade. I’ll only point out that there isn’t an orange on this whole planet.', 'curious: I’ve checked. So it came by sea, it’s extremely old, or it’s a code. …Is there another cup?']),
        guest('farm wife', 'tea farm wife', ['sad: It’s not mine, is it? The marmalade? I did hum something in the bakery once, and it had words.', 'soft: No, I’ll stay a minute. The rice can stand by itself. I keep forgetting that it can.']),
        guest('grandpa', 'tea grandpa', ['It’s about me, of course. I’ve been living it down for years. I only wish I knew what I’d done.', 'happy: Fill it up, would you? I haven’t sat facing this way before. It’s a different square.']),
        guest('grandma', 'tea grandma', ['I’ve known Shizuka a long time, dear. I know exactly what’s in that jar.', 'laugh: No, I won’t say. But I will have the other half of that cup.']),
      ] }] },
    { title: 'A very tidy room', thanks: ['yukata lady', 'mochi', 2], steps: [
      { with: 'yukata lady', when: lit, todo: 'Tell Shizuka what they think it is.',
        say: ['curious: You spilled once. On the right person, too. Well? What do they think it is?'],
        replies: [
          { you: 'They all think it’s about them', back: ['happy: Yes. Isn’t it lovely? Nobody’s ever left out.'] },
          { you: 'They all stayed for another cup', back: ['surprise: …You noticed that. Nobody has ever noticed that.'] }],
        next: { say: ['soft: There isn’t any marmalade. There never was.', 'My first winter, people drank their tea, and they thanked me, and they went home. It was a very tidy room.',
          'And one day somebody got up to go, and I said, “You’ll never guess.” Just so that she’d turn round.', 'surprise: And she said, “What?” And I hadn’t got anything! And there was a jar on the shelf.'],
        replies: [
          { you: 'What was in the jar?', back: ['laugh: Buttons.'] },
          { you: 'They’d stay anyway', back: ['soft: Would they? …I’ve never quite dared to stop and see.'] }] } }] },
    { title: 'The guest’s place', hearts: 2, steps: [
      { with: 'yukata lady', when: lit, needs: { apricot: 1 }, todo: 'Bring Shizuka an apricot.', hint: 'From the trees at the bee farm', from: 'beefarm',
        say: ['curious: An apricot. Whatever is this for?'],
        replies: [
          { you: 'It’s for the marmalade', back: ['surprise: But then it would be TRUE. …Oh, you wicked thing. Give me the sugar.'] },
          { you: 'There aren’t any oranges', back: ['laugh: No. That’s what gave me away, in the end. All those years, and one professor. Pass the sugar.'] }],
        next: { say: ['happy: It wants stirring until the lanterns are lit. Then you’ll have to try it. You’ll be the first person who ever has.'] } },
      { with: 'yukata lady', when: { period: 'night' }, by: 'cup', todo: 'Pour Shizuka a cup when it is dark.',
        say: ['soft: Nobody has ever poured for me in this room. I don’t know where to put my hands.', 'You’re looking at my shoulders. Go on, then. What tea am I?'],
        replies: [
          { you: 'The first warm day, door open', set: { tea: 'warm' }, back: ['soft: …Oh. I’d have said something with a lid on. Thank you.'] },
          { you: 'A letter you read twice', set: { tea: 'letter' }, back: ['laugh: The second time for what it doesn’t say. Yes. That’s me caught.'] },
          { you: 'Snow, seen from indoors', set: { tea: 'snow' }, back: ['soft: With somebody else in the room, I hope. Yes? Then I accept.'] }],
        next: { say: ['happy: It’ll go on the board. And nobody had better ask me why I’m smiling.'] } }] },
  ],
}
