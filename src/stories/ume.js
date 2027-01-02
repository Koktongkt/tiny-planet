// Where moths go in the day. She has wondered since she was six. How a story is written: docs/characters/village-stories.md
const light = ['morning', 'day']
export default {
  keep: { what: 'A moth, folded out of paper', end: 'All those years of wondering out loud, and they were under her own porch.', say: 'soft: They’re all in.' },
  chapters: [
    { title: 'A thing I don’t know', steps: [
      { with: 'old lady', todo: 'Granny Ume is cross with some moths.',
        say: ['You’ve started me off again about those moths. I’d put it away so nicely. Behind the beans.', 'curious: Hundreds of them, every night, round every lamp. And in the morning, not one. Where do they GO?'],
        replies: [
          { you: 'I’ll go and look', back: ['happy: Will you? I’d do it myself. I can get down there. It’s the getting up, and then there’s talk.'] },
          { you: 'Does it matter?', back: ['Not a bit, dear. That’s how you know it’s a good one.'] },
          { you: 'Not today', later: true, back: ['They’ve kept it from me for seventy-four years. They’ll manage another night.'] }],
        next: { say: ['Look under things. Leaves, bark, that old log. In daylight, mind. Anybody can find a moth at night.'] } }] },
    { title: 'Under things', thanks: ['old lady', 'moonleaf', 2], steps: [
      { todo: 'Look for moths in the forest by day.', any: [
        { deed: 'under leaf', when: { period: light }, todo: 'Under a big leaf', tell: 'A snail. It was asleep. You put the leaf back.' },
        { deed: 'under bark', when: { period: light }, todo: 'Behind some loose bark', tell: 'A beetle, standing very straight.' },
        { deed: 'under log', when: { period: light }, todo: 'In the hollow log', tell: 'Forty-one acorns, in rows. You count them twice.' }] },
      { with: 'old lady', todo: 'Tell Ume what you found.',
        say: ['A snail, a beetle and somebody’s savings. And not one moth.'],
        replies: [
          { you: 'The acorns are Momo’s', back: ['soft: You never saw them, and nor did I. Everybody ought to have a log.'] },
          { you: 'They’re good at hiding', back: ['They’re laughing at me. I can feel it. I’ve been laughed at by better.'] }],
        next: { say: ['Go and ask young Sota. He’s out at the lamps half the night. His mother thinks he’s asleep.', 'laugh: That’s gossip, by the way. You can have that one free.'] } }] },
    { title: 'The wrong end of the night', thanks: ['old lady', 'teacup', 1], steps: [
      { with: 'cap boy', todo: 'Ask Sota where moths go.',
        say: ['surprise: You looked for them in the DAY? No wonder! That’s the wrong end!', 'Don’t look where they are. Look where they go, when it stops being night. You’ve got to follow one home.'],
        replies: [
          { you: 'How do I follow a moth?', back: ['Be up before the birds. Stand still. Don’t be interesting.'] },
          { you: 'Have you ever done it?', back: ['sad: I always fall asleep right at the good bit. If you do it, tell me. No, DON’T. …No, do.'] }],
        next: { say: ['curious: Granny Ume leaves her lamp on till morning. She says it’s for the cat. She hasn’t got a cat.'] } },
      { deed: 'moth', when: { period: 'morning' }, tomorrow: true, todo: 'Watch Ume’s lamp early in the morning.',
        tell: ['One moth is still going round it, slower and slower. It lets go. It flies low over the herbs, and under the edge of the porch.', 'You kneel down and look in.', 'They’re all there. There are hundreds of them, in rows along the beams, with their wings shut like folded shawls.'] }] },
    { title: 'Who’s in', hearts: 2, steps: [
      { with: 'old lady', when: { stage: ['tea', 'sort', 'mix', 'dry', 'serve', 'dispense', 'pat'], place: 'on her porch' }, todo: 'Tell Ume, on her porch.',
        say: ['curious: Well? You’ve got moss on your knees. That’s a person who’s found something.'],
        replies: [
          { act: 'Point at the floor', back: ['surprise: What? …No. …Under HERE?'] },
          { you: 'They’re nearer than you think', back: ['curious: Not in the beans? …Then where? You’re looking at my feet. …Under HERE?'] }],
        next: { say: ['I’ve sat on this porch fifty years. With my tea. Wondering, out loud.', 'surprise: They’ll have heard EVERY WORD.'],
          replies: [
            { act: 'Give her your hand', back: ['laugh: Down we go. If you tell anybody I can still do this, I’ll deny you were born. …Oh.'] },
            { you: 'They’ve been keeping you company', back: ['soft: Fifty years, and not one of them said. …That’s manners. Or cheek. Help me down. …Oh.'] }],
          next: { say: ['soft: Look at them. All folded up. My mother used to stand at the door at night and ask if everybody was in.', 'soft: They’re all in.', 'happy: Well, that’s that one gone. I shall need another. It had better be a quick one, at my age.'] } } }] },
  ],
}
