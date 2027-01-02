// Where the other half of the bear's sandwich went. How a story is written: docs/characters/village-stories.md
const bench = { stage: 'bench', place: 'on his bench' }
export default {
  keep: { what: 'Half a sandwich, carved', end: 'It took Fuku all winter, and a thumb. She thought he might go back and look.', say: 'laugh: They don’t fit. She says they’re not meant to. Somebody’s had a bite.' },
  chapters: [
    { title: 'The hole in the story', steps: [
      { with: 'grandpa', when: bench, todo: 'Ishi has lost half a sandwich.',
        say: ['There’s a hole in the bear story. I’ve been walking round it for fifty years.', 'I gave that bear half my sandwich. Well, it was Fuku, in her father’s coat. I leave that part out.',
          'curious: So where did the half go? I’ve asked her. She says, “What sandwich?” Every time. “What sandwich?”'],
        replies: [
          { you: 'I’ll ask round', back: ['happy: Do. Ask people who’d know about bears. I’d go myself, but I’m in the story.'] },
          { you: 'Maybe she ate it', back: ['laugh: Of course she ate it. But I’d like to hear it from the bear. Ask round, would you?'] },
          { you: 'Not today', later: true, back: ['Quite right. The bear’s been sitting down for fifty years. He’s very good at it.'] }] }] },
    { title: 'Three endings', thanks: ['grandpa', 'camphor', 2], steps: [
      { any: [
        { with: 'toddler', todo: 'Ask Momo', say: ['The bear didn’t eat it. He’s SAVING it.'], replies: [{ you: 'What for?', back: ['soft: For after.'] }, { you: 'Is he hungry?', back: ['No. He’s a bear. He had fish.'] }] },
        { with: 'scholar', todo: 'Ask Professor Hoshino',
          say: ['There haven’t been bears here for eight hundred years. I looked it up. I didn’t like to say. The poor bear.', 'curious: But nobody loses half a sandwich. One puts it somewhere. I’d look where a person would think to look again.'] },
        { with: 'yukata lady', todo: 'Ask Shizuka',
          say: ['He painted that bear on my winter fan. Do look. One paw’s up, like this, and there’s nothing in it.', 'soft: I thought he’d forgotten to finish. Now I think he was asking.'] },
      ], todo: 'Ask where the other half went.' }] },
    { title: 'The other side of the tree', thanks: ['grandpa', 'wood', 3], steps: [
      { with: 'grandpa', when: { stage: 'contemplate', place: 'by the great camphor', on: 'quiet' }, todo: 'Find Ishi by the great camphor.',
        say: ['soft: I come up here and I ask the tree. It’s never once interrupted me.', 'I stood here, and I broke the sandwich in two. And the bear sat down round the other side, like a gentleman.',
          'I’ve never gone round to look. Fifty years, and it’s only the width of a tree. Would you?'] },
      { deed: 'half', todo: 'Look round the far side of the tree.',
        tell: ['There, between two roots, is something small with moss on it.', 'It’s half a sandwich, carved out of wood, and somebody has carved a bite out of it.'] },
      { with: 'grandpa', todo: 'Show Ishi what you found.',
        say: ['surprise: That’s… no. That’s my HALF.', 'laugh: That’s dreadful carving. Look at that crust. I’d know that carving anywhere. She’s never let me help.'],
        replies: [
          { you: 'Fuku made this?', back: ['soft: She did. And then she looked me in the eye, for fifty years, and said, “What sandwich?”'] },
          { act: 'Put it in his hands', back: ['soft: It’s heavier than it looks. …No, it isn’t. That’s me.'] }],
        next: { say: ['You’d better take it to her. If I do it, I’ll make a speech.'] } }] },
    { title: 'What sandwich?', thanks: ['grandma', 'acorn_cookie', 2], steps: [
      { with: 'grandma', todo: 'Show Fuku the wooden half.',
        say: ['surprise: What sand… oh. You’ve been in among the roots.', 'I ate the real one, dear. It was cheese. I’d only run after him because he’d dropped his hat.', 'laugh: And he turned round, and he BOWED to me. And he gave me half his supper. Well. What was I to say?'],
        replies: [
          { you: 'You could have said it was you', back: ['I hadn’t got the breath. I ran past his bench for a year after that, in case he knew me.'] },
          { you: 'So you carved another half', back: ['laugh: Not very well. He’s the one who carves. I had to do it behind the seed boxes.'] }],
        next: { say: ['It took me all winter, and a thumb. If he ever went back to look, there’d be something there.', 'He never did look. I didn’t mind.', 'soft: A man doesn’t go back to look for a thing once he’s found it.'] } }] },
    { title: 'The end, more or less', hearts: 2, steps: [
      { with: 'grandpa', when: bench, todo: 'Hear how Ishi’s story ends.',
        say: ['soft: So that’s how it ends. The bear was cold, and it was only a girl with my hat.', 'laugh: I’ve sat next to that bear for fifty years. And I’ve been telling people she got away!'],
        replies: [
          { you: 'It’s a better ending', back: ['It’s a terrible ending. There’s no chase in it. I shan’t change a word.'] },
          { act: 'Look at what he’s whittling', back: ['happy: Ah. You’ve seen him. He’s got a coat on. He’d catch his death out there.'] }],
        next: { say: ['happy: I’ve made my half, too.', 'laugh: They don’t fit. She says they’re not meant to. Somebody’s had a bite.'] } }] },
  ],
}
