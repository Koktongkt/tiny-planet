// The box of lost gloves, and the one candle the shop is always short of. How a story is written: docs/characters/village-stories.md
const shop = { period: ['day', 'morning', 'evening'], stage: ['counter', 'ledger', 'stock', 'wrap', 'closing'], place: 'in the shop' }
export default {
  keep: { what: 'The end of a candle', end: 'Every glove went home. And one candle is always put by, for somebody who can’t come now.', say: 'soft: They weren’t lost. They were only early.' },
  chapters: [
    { title: 'The box', steps: [
      { with: 'masaru', when: shop, todo: 'Masaru has news at the shop.',
        say: ['surprise: There’s been a development. A fifth glove.', 'That’s four left hands and one right, and not a pair among them. I’ve checked twice.', 'A shop is for things that are going somewhere. These aren’t going anywhere.'],
        replies: [
          { you: 'I could ask round', back: ['Would you? I’d go myself, but I’d only start tidying people’s houses.'] },
          { you: 'Maybe they like it here', back: ['They’re no trouble. But it isn’t a home. It’s a box.'] },
          { you: 'Not today', later: true, back: ['Of course. They’ve waited since the winter. They’ve been very good about it.'] }] }] },
    { title: 'Trying hands', thanks: ['masaru', 'tea', 2], steps: [
      { any: [
        { with: 'fisherman', todo: 'A glove for Gonta?',
          say: ['Mine. Went in the sea, the day of the big mackerel. Kept the other one.', 'You don’t throw out a good glove for having bad luck. …What was it doing in a hedge?'] },
        { with: 'farm wife', todo: 'A glove for Sachi?',
          say: ['happy: That’s mine! I’ve been weeding in one glove and a sock.', 'I’d got used to the sock. Tetsuo said nothing about it, very loudly.'] },
        { with: 'mitsuki', todo: 'A glove for Mitsuki?',
          say: ['Oh, there it is. I’ve been doing the hives with one hand in my pocket.', 'laugh: The bees think I’m being casual.'] },
      ], todo: 'Try the gloves on.' }] },
    { title: 'A very careless person', thanks: ['masaru', 'acorn_cookie', 2], steps: [
      { with: 'masaru', when: shop, todo: 'Tell Masaru they have gone home.',
        say: ['happy: Three gone home. Excellent. That leaves the first one, from the winter.', 'chat: I’ve been rather stern about that person, in my head. To lose a good glove, and never come back for it!', 'curious: Grey wool. Neat stitching. Somebody careful. That’s what’s so odd.'],
        replies: [
          { act: 'Look at his hands', back: ['curious: …Why are you looking at my hands?'] },
          { you: 'Try it on', back: ['I? I’ve got gloves. That is, I’ve got one at home. The other one’s…'] }],
        next: { say: ['surprise: Oh.', 'laugh: Oh dear. I’ve been walking past myself since the winter.'] } }] },
    { title: 'The right hand', thanks: ['grandma', 'wool', 2], steps: [
      { with: 'masaru', when: shop, todo: 'Ask Masaru about the last glove.',
        say: ['And then there’s this one. It’s small, it’s old, and there’s salt in the seams.', 'I was only minding this shop, you know. For an afternoon. She’d gone to see about a boat.', 'soft: I think I know whose it is. I’d rather somebody else looked.'] },
      { with: 'grandma', todo: 'Show the last glove to Fuku.',
        say: ['surprise: That’s my stitching. Round the thumb, do you see? She wore the last pair out on that till.', 'I made them the week she went to see about a boat. …Where has it been, all this time?', 'soft: Take it home to him. He’ll say it’s dust.'] }] },
    { title: 'One candle', hearts: 2, steps: [
      { with: 'masaru', when: { stage: [...shop.stage, 'break'], place: 'at the shop', period: ['evening', 'night'] }, todo: 'Take the glove home to Masaru.', // his bench by the door counts, until he shuts
        say: ['sad: It’s only dust.', 'She came for tea once a year. She bought one candle, and she always paid.', 'soft: She can’t come now. I still put one by. So we’re always one candle short, and I always count it twice.'],
        replies: [
          { act: 'Light it together', back: ['soft: …There. That’s the books straight.'] },
          { you: 'She sent her glove', back: ['She did, didn’t she? By the long way round. She never could take a direct road.'] }],
        next: { say: ['I’ve been thinking about that box. They weren’t lost. They were only early.', 'happy: I’ll give it a shelf. Things that turn up. If one takes your fancy, it’s yours for a few coins.'] } }] },
  ],
}
