// A fish in the lake who is older than Jiro, and has never said what he thinks. How a story is written: docs/characters/village-stories.md
const lake = { at: 'dock', place: 'at the lake' }, evening = { period: 'evening' }
// The same tin every evening: a fly he has given his opinion on is not in it any more (`once`).
const tin = [
  { you: 'The blue one', once: 'blue', fly: 'blue', back: ['*Something big and slow comes up from the bottom. It goes once round the blue one.', 'Once round. That’s “no, thank you.” He’s always been polite.'] },
  { you: 'The yellow one', once: 'yellow', fly: 'yellow', back: ['*Up he comes, in no hurry at all. He shows the yellow one his tail.', 'surprise: His TAIL! I’ve not had the tail since I tried the spoon.'] },
  { you: 'The green one', once: 'green', fly: 'green', back: ['*He comes right up to the green one, and he blows a bubble at it.', 'surprise: Eleven years, and I’ve never had a bubble. What did you DO?'] }]
export default {
  keep: { what: 'A tin of flies, shut', end: 'He gave you the tin. He says he’s got nothing left to ask.', say: 'happy: Well. That’s you on the council.' },
  chapters: [
    { title: 'No opinion', steps: [
      { with: 'angler', when: lake, todo: 'Jiro would like to hear an idea of yours.',
        say: ['The Mayor’s had the red fly again. He spat it a little further this time.', 'I don’t believe it’s the fly. I think he’s heard all my ideas. He might like to hear one of yours.'],
        replies: [
          { you: 'What does he usually like?', back: ['That’s just it. Eleven years, and he’s never filled in the form.'] },
          { you: 'Maybe he isn’t hungry', back: ['He’s never been hungry. He’s only been curious. It’s why we get on.'] },
          { you: 'Not today', later: true, back: ['That’s all right. He’s not going anywhere, and neither am I. It’s how we met.'] }],
        next: { say: ['Three evenings, three flies. You choose, and I’ll sit on my hands. Stand on the good board. It’s oiled.'] } }] },
    { title: 'Three evenings', thanks: ['angler', 'feather', 2], steps: [
      { with: 'angler', by: 'board', when: evening, todo: 'Try a fly on the Mayor. The first evening.',
        say: ['*He opens the tin. A blue one, a yellow one and a green one.', 'Let it down by the lily. And don’t look at it. Look near it.'], replies: tin },
      { with: 'angler', by: 'board', when: evening, tomorrow: true, todo: 'Try another fly. The second evening.',
        say: ['Two left. He’s about. The others are behaving.'], replies: tin },
      { with: 'angler', by: 'board', when: evening, tomorrow: true, todo: 'Try the last fly. The third evening.',
        say: ['Last one. I haven’t slept. I’ve never not slept. It’s very interesting.'], replies: tin,
        next: { say: ['*Before he goes down again, for a moment, he’s just under the lamp. He has long whiskers.', '*There’s something small and brown at the corner of his mouth.'] } }] },
    { title: 'Opinion', thanks: ['angler', 'lotus_root', 2], steps: [
      { with: 'angler', when: lake, todo: 'Tell Jiro what you saw.',
        say: ['curious: You’ve got a face like a heron with a question. Go on.'],
        replies: [
          { you: 'He’s already wearing a fly', back: ['surprise: Wearing one? No, no. He’s never kept one. I’d have… what colour?'] },
          { act: 'Point at your lip', back: ['surprise: He’s got something THERE? What sort of something?'] }],
        next: { say: ['Brown. There’s no brown in the tin.', 'curious: Is one wing on backwards?'],
          replies: [
            { you: 'Yes, it is', back: ['soft: Oh, dear friend. Oh, my goodness.'] },
            { you: 'How did you know?', back: ['Because I put it on. I put it on in an office. Between two appointments.'] }],
          next: { say: ['First one I ever tied. Thread off my coat. It took me four minutes, and I was cross about all four.', 'I cast it in here, and it was gone. I thought, there. You can’t even tie a knot.', 'surprise: He’s had his opinion in his mouth the whole time. For eleven YEARS.'] } } }] },
    { title: 'On his way here', hearts: 2, steps: [
      { with: 'angler', by: 'board', when: evening, todo: 'Stand on the good board with Jiro.',
        say: ['soft: I’ve not been very kind about that fellow. The one in the hurry. I’d have told you to walk round him.', 'And the Mayor took one look at his dreadful fly, and he thought, “That’ll do.”'],
        replies: [
          { you: 'I think he was all right', back: ['soft: He was, you know. He was only on his way here. He didn’t know the road.'] },
          { act: 'Look near the water', back: ['soft: Mm. …Mm. That’s what I’d have said to him, too.'] }],
        next: { say: ['happy: Tie one. Quickly, now. Don’t do it well. That’s where I’ve been going wrong.'],
          replies: [
            { act: 'Tie it with red thread', set: { thread: 'red' }, tie: 'red', back: ['*It comes out dreadful.'] },
            { act: 'Tie it with cream thread', set: { thread: 'cream' }, tie: 'cream', back: ['*It comes out worse than dreadful.'] },
            { act: 'Tie it with blue thread', set: { thread: 'blue' }, tie: 'blue', back: ['*It’s a fly, if you look near it. It’s dreadful.'] }],
          next: { say: ['*Something big and slow comes up, and takes it as gently as a button, and goes away with it.', 'happy: Well. That’s you on the council.'] } } }] },
  ],
}
