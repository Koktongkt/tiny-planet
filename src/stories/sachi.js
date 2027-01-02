// Her soup song got out, and it hasn't come back in one piece. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'The end of the soup song', end: 'One line, copied out. It doesn’t say who sings it.', say: 'soft: It was always his.' },
  chapters: [
    { title: 'A hole in the middle', steps: [
      { with: 'farm wife', todo: 'Sachi has lost a bit of her song.',
        say: ['surprise: You know my soup song? It’s got out. Somebody at the harbour was singing it, and it had a fish in it!', 'laugh: And here’s the silly part. I’ve been singing it so long that I’ve lost a bit. There’s a hole, right before the end.'],
        replies: [
          { you: 'I’ll listen out for it', back: ['Don’t ASK them to sing. They’ll only go pink. You’ve got to catch them when they think nobody’s there.'] },
          { you: 'Sing me what you’ve got', back: ['happy: In goes the ginger… and then there’s soup, and then there’s a hole, and then everybody’s full!'] },
          { you: 'Not today', later: true, back: ['It’s all right. It’ll only go further. It likes a walk.'] }] }] },
    { title: 'When nobody’s there', thanks: ['farm wife', 'ginger', 2], steps: [
      { any: [
        { with: 'cook', by: 'hum cook', todo: 'Listen quietly near Daikichi.', say: ['happy: In goes the ginger, and in goes the rice…'] },
        { with: 'baker', by: 'hum baker', todo: 'Listen quietly near Kiko.', say: ['happy: Stir it up once, and then stir it up twice…'] },
        { with: 'genji', by: 'hum genji', todo: 'Listen quietly near Genji.', say: ['laugh: Lift up the lid when it’s ready to TALK!'] },
        { with: 'mio', by: 'hum mio', todo: 'Listen quietly near Mio.', say: ['Mind the fish.', 'surprise: …How long have you been there? That’s not in it. I put that in. It seemed rude not to have one.'] }], todo: 'Catch four people humming.' }] },
    { title: 'That gate’s running fast', thanks: ['farm wife', 'onion', 2], steps: [
      { with: 'farm wife', when: { period: ['evening', 'night'], near: 'farmer' }, todo: 'Take Sachi the four lines.',
        say: ['*She sings all four, in order, and they all fit. She gets to the hole, and she stops.', '@farmer: soft: And one for whoever’s not come home yet…', '@farmer: …', '@farmer: That gate’s running fast.'],
        replies: [
          { act: 'Look at the gate', back: ['@farmer: Yes. Fast. Very. Look at it go.'] },
          { you: 'I didn’t hear anything', back: ['@farmer: Good. There wasn’t anything.'] }] }] },
    { title: 'His part', hearts: 2, steps: [
      { with: 'farm wife', todo: 'Tell Sachi about the hole.',
        say: ['happy: Well? You’ve got four, and they’re lovely. But they’ve all got the same hole!'],
        replies: [
          { you: 'It’s Tetsuo’s line', back: ['surprise: …It’s what?'] },
          { act: 'Hum it', back: ['surprise: In THAT voice? But that’s… nobody sings it like that but…'] }],
        next: { say: ['I always stop there. I thought I stopped so that I could hear him join in.', 'surprise: I never lost that line. I never HAD it.', 'soft: It was always his. Fifteen years I’ve thought he was humming along. And he’s been doing his PART!'],
          replies: [
            { you: 'Will you tell him?', back: ['Tell him? And have him stop? I’ll sing up to it as I always do, and I’ll leave the door open.'] },
            { you: 'It’s a good line', back: ['soft: It’s the best one in it. He put it in the winter Yui was on the way. I thought he was talking about soup.'] }],
          next: { say: ['happy: Write it all down for me. The whole thing. And don’t you dare put who sings what.'] } } }] },
  ],
}
