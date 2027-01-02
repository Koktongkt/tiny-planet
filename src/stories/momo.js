// A rock with a belt, who was put down with the other rocks. Kenta has the other end of this story (kenta.js), so they take
// turns: `after` on a chapter. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'Goro’s little brother', end: 'Goro went to the sea and came home as number forty-two. This one wanted to see a shelf.', say: 'soft: So I’m good at it now.' },
  chapters: [
    { title: 'He’s got a belt', steps: [
      { with: 'toddler', when: { near: 'big sister' }, todo: 'Momo is looking for somebody small.',
        say: ['sad: Goro’s lost.', 'sad: I put him down. With the other rocks. Then I was a leaf for a bit. And then he wasn’t there.'],
        replies: [
          { you: 'What does he look like?', back: ['He’s a rock. …He’s got a belt.'] },
          { act: 'Crouch down to look', back: ['sad: Not there. I looked there. With my WHOLE face.'] },
          { you: 'Not today', later: true, back: ['Okay. …He’s waiting, though.'] }],
        next: { say: ['You look too. You can see the high-up ones.', '@big sister: soft: He puts a bean out for Goro, every supper. I eat it when he isn’t looking. So he thinks Goro came.'] } }] },
    { title: 'Not Goro', thanks: ['toddler', 'acorn', 3], steps: [
      { with: 'toddler', needs: { stone: 3 }, todo: 'Bring Momo three stones, to look at.', hint: 'Grey stones, by the paths and the lake',
        say: ['That’s not Goro. That’s Auntie Flat.', 'That’s not Goro. That’s Uncle No. He’s cross. Not with you.', 'surprise: And that’s a BABY.'],
        replies: [
          { you: 'They aren’t Goro, are they?', back: ['No. …They came to help look.'] },
          { you: 'Shall I take them back?', back: ['surprise: NO! They live here. They’ve got a wall.'] },
          { act: 'Draw a face on the baby', draw: true, back: ['happy: He’s smiling! He likes the wall!'] }],
        next: { say: ['happy: Goro’s got a big family now.', 'soft: He doesn’t know yet.'] } }] },
    { title: 'Holiday', thanks: ['toddler', 'strawberry', 2], after: ['sock', 3], wait: 'Kenta at the harbour is mad about rocks.', steps: [
      { with: 'toddler', todo: 'Take Goro home to Momo.',
        say: ['surprise: GORO!', 'surprise: …He’s got a number on. Natsu! NATSU! Goro’s FORTY-TWO!'],
        replies: [
          { you: 'He’s been by the sea', back: ['curious: He went on HOLIDAY? …Did he swim?'] },
          { act: 'Put him in both hands', back: ['happy: He’s warm. …He’s bigger! He did it! He’s growing!'] }],
        next: { say: ['A boy minded him? In a sock? …That’s a good boy.', 'Give him this one. She’s Auntie Flat. She wants to see the sea.'] } }] },
    { title: 'After nap', hearts: 2, steps: [
      { with: 'toddler', by: 'wall', when: { period: 'morning' }, todo: 'See how Goro’s first night home went.',
        say: ['This is Goro’s wall. That’s his family. He told them about the sea. It took ALL night.', 'He can go again. If he wants. He knows where the wall is.'],
        replies: [
          { you: 'Won’t you miss him?', back: ['Yes. …And then he comes back, and he’s forty-two.'] },
          { act: 'Sit down on the step', sit: true, back: ['soft: That’s your bit. That bit’s warm. I warmed it.'] }],
        next: { say: ['You go away. Every day. And you come back.', 'soft: So I’m good at it now.'] } }] },
  ],
}
