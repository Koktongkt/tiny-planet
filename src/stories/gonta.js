// His boat has been called Boat for thirty years. How a story is written: docs/characters/village-stories.md
const pier = { at: 'pier', place: 'on the pier' }
export default {
  keep: { what: 'An empty tin of red paint', end: 'He used it all up, being careful. Thirty years, one coat every spring.', say: 'surprise: GERALD.' },
  chapters: [
    { title: 'Boat, question mark', steps: [
      { with: 'fisherman', when: pier, todo: 'Gonta’s boat has a question mark.',
        say: ['Kenta’s making a list. Every boat in the harbour. Asked me what she’s called. I said Boat.', 'He wrote it down. Then he put a question mark. …It’s been bothering me.'],
        replies: [
          { you: 'You could call her Oharu', back: ['surprise: …Weather’s turning. Look at that. Ask somebody else, would you?'] },
          { you: 'What about Biscuit?', back: ['Goes soft in water. …Put it on the list.'] },
          { you: 'Not today', later: true, back: ['Suits me. She’s waited thirty years.'] }],
        next: { say: ['Ask round. I’d do it, but it’d use up my week.'] } }] },
    { title: 'Suggestions', thanks: ['fisherman', 'mackerel', 2], steps: [
      { any: [
        { with: 'dock boy', todo: 'Ask Kenta for a name.', say: ['happy: THUNDER! No! SEA MONSTER! No! …Is he hungry? People are nicer when it’s food.', 'happy: THUNDERBISCUIT!'] },
        { with: 'nagi', todo: 'Ask Nagi for a name.', say: ['Something short. He’ll be shouting it in a wind, and he’s only got eleven words to last him the day.'] },
        { with: 'sailor girl', todo: 'Ask Mina for a name.', say: ['You don’t name a boat after where you’re going. You name her after what you want to get back to.'] }], todo: 'Ask for names for the boat.' },
      { with: 'fisherman', todo: 'Tell Gonta what they said.',
        say: ['Thunderbiscuit. …He’s got the right half of something.', 'curious: What did Mina say?'],
        replies: [
          { you: 'What you want to get back to', back: ['Hm. …She’s sharp, that one. Pass me that rope. No reason.'] },
          { you: 'You’d better ask her', back: ['That bad, is it? …That good. Hm.'] }] }] },
    { title: 'Thirty years of paint', thanks: ['fisherman', 'flounder', 1], steps: [
      { with: 'fisherman', by: 'bow', when: { period: ['morning', 'day'] }, needs: { wax: 1 }, from: 'beefarm', todo: 'Bring beeswax for the boat’s new paint.',
        say: ['*You rub down the bow together. Under the red there’s green.', '*Under the green there’s blue, and under that there’s white.', '*Then there’s a bit of a curve, and it isn’t wood. It’s a letter. It’s an O.', 'That’ll do. She’s smooth enough.'],
        replies: [
          { act: 'Keep rubbing', back: ['surprise: Easy. EASY. …That’s a good R, that. Took me all morning, that R.'] },
          { you: 'There’s a word under here', back: ['There’s a lot of words under there. I put them there so I’d not have to say them.'] }],
        next: { say: ['*He puts his hand flat over the rest of it.', 'soft: Did that the week I met Oharu. I’d said nine words to her. Most of them were mackerel.', 'Then I thought, what if she SEES it? So I painted it over. Every spring. Thirty years.'],
          replies: [
            { you: 'She’d have liked it', back: ['soft: She’d have laughed. …Aye. She’d have laughed. …Well, now I feel a fool.'] },
            { you: 'Shall we cover it up?', back: ['No paint left. I used it all up, being careful.'] }] } }] },
    { title: 'When the sun’s low', hearts: 2, steps: [
      { with: 'fishwife', by: 'bow', when: { period: 'morning' }, todo: 'Be at Gonta’s boat in the morning.',
        say: ['happy: Oh, there it is! I wondered when you’d run out of paint.', '@fisherman: surprise: …You KNEW?', 'When the sun’s low, the letters stand up. I’ve been reading my own name off that boat for thirty years.', 'soft: I thought it was private. I didn’t like to mention it.'],
        replies: [
          { you: 'You could have said something!', back: ['laugh: To HIM? Before breakfast? He’d have moved the boat.'] },
          { act: 'Take your hat off to them', back: ['happy: Look at that. Manners. Gonta, breathe, dear.'] }],
        next: { say: ['@fisherman: Can’t shout that at her, though. Not when she leaks.', 'Then shout the other one. I’ll be on the front. She can be Biscuit behind, where I needn’t hear about it.'],
          replies: [
            { act: 'Paint it in rust', set: { paint: 'rust' }, paint: 'rust', back: ['*You paint it in underneath, the colour of an old anchor.'] },
            { act: 'Paint it in teal', set: { paint: 'teal' }, paint: 'teal', back: ['*You paint it in underneath, the colour of deep water.'] },
            { act: 'Paint it in cream', set: { paint: 'cream' }, paint: 'cream', back: ['*You paint it in underneath, the colour of the top of the milk.'] }],
          next: { say: ['*It’s a very neat Biscuit, for about as long as it takes a gull to land.', '@fisherman: surprise: GERALD.'] } } }] },
  ],
}
