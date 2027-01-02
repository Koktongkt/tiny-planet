// Forty-two rocks in a box, and one of them is somebody's. The other end of Momo's story (momo.js): they take turns.
// How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'The left sock', end: 'Goro doesn’t need it any more. It’s for the next one who gets lost.', say: 'happy: Me! EARLY!' },
  chapters: [
    { title: 'I’ve already won', thanks: ['dock boy', 'pebble', 3], steps: [
      { with: 'dock boy', when: { stage: ['balance', 'steer', 'train', 'fetch', 'deliver', 'listen'], at: 'pier', place: 'on the big pier' }, todo: 'Kenta is hopping from foot to foot.', starts: 'race',
        say: ['happy: Race! To the lamp and back! On three! One, two, I’ve STARTED!'],
        replies: [
          { you: 'That’s cheating!', back: ['laugh: It’s not cheating! It’s being on time! I’ve never done it before! It’s GREAT!'] },
          { act: 'Run', back: ['happy: You’re really going! Mind Gonta! MIND GONTA!'] },
          { you: 'Not today', later: true, back: ['That’s all right. I’ll do your half as well.'] }] },
      { with: 'dock boy', by: 'race', when: { stage: ['balance', 'steer', 'train', 'fetch', 'deliver', 'listen'], at: 'pier', place: 'on the big pier' }, todo: 'Race Kenta to the lamp and back.',
        say: ['laugh: I won! You were really close, though. You were nearly as close as second.', 'soft: You lost, and you didn’t go all funny about it. Most people go funny.', 'curious: …D’you want to see something SECRET? Not now. When nobody’s looking at a clock.'] }] },
    { title: 'In a sock, in a box', thanks: ['dock boy', 'river_stone', 1], steps: [
      { with: 'dock boy', by: 'box', when: { period: 'evening' }, todo: 'See what Kenta keeps in his box.',
        say: ['Nobody’s ever seen this. Not Mina. Not my mum. That’s all of them. Forty-two.', 'happy: Nine’s the best. Look how NORMAL it is. Forty’s got a hole, so it’s partly a window. And this is forty-two.', '*It’s small and round. It has a pale line all the way round it, like a belt.'],
        replies: [
          { you: 'Where did you find it?', back: ['On an errand. By a wall. There were some others there, but they weren’t anything.'] },
          { act: 'Look at the line', back: ['happy: It’s lucky. I’ve been on time TWICE since I got it.'] }],
        next: { say: ['sad: You’ve gone quiet. People go quiet when it’s about to be my fault.'] } }] },
    { title: 'Next to forty-one', thanks: ['dock boy', 'shell', 2], steps: [
      { with: 'dock boy', todo: 'Tell Kenta whose rock it is.',
        say: ['sad: I couldn’t sleep. You did a face at forty-two. What did he DO?'],
        replies: [
          { you: 'His name’s Goro', back: ['surprise: He’s got a NAME? …Then he’s got a person. Who’s his person?'] },
          { you: 'Somebody misses him', back: ['surprise: Who? …MOMO? Oh no. Oh NO. Momo’s only LITTLE.'] }],
        next: {
          say: ['sad: But he was all by himself! Well, no. He was with some others. I just didn’t ask them.', 'sad: And I gave him a NUMBER. I’d hate it if somebody picked me up and gave me a number.'],
          replies: [
            { you: 'You’ll lose your luck', back: ['I was only on time twice. And one of them was the wrong day.'] },
            { act: 'Hold out both hands', back: ['soft: He likes the left sock. Don’t run. I’d run. That’s why it’s got to be you.'] }],
          next: { say: ['soft: Tell Momo he was never on his own. He was next to forty-one.'] } } }] },
    { title: 'Early', hearts: 2, after: ['goro', 3], wait: 'Goro first. Momo is waiting for him.', steps: [
      { with: 'dock boy', todo: 'Take Auntie Flat to Kenta.',
        say: ['surprise: From MOMO? For ME? But I’m the one who TOOK him!'],
        replies: [
          { you: 'She wants to see the sea', back: ['happy: She can have nine’s place. That’s the best view. Nine won’t mind. That’s what he’s like.'] },
          { you: 'What number is she?', back: ['She isn’t. She’s Auntie Flat. I’m asking everybody’s name now. It’s taking ages.'] }],
        next: { say: ['I told Mina about it. I told her all of it. Even the bit where I was wrong.', 'surprise: She said most people are late with sorry. Years late. She said I was EARLY.', 'happy: Me! EARLY!'] } }] },
  ],
}
