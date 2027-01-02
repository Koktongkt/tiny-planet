// Three more tests for the explorer club, and the last one is his own. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'A jar with no lid', end: 'It’s the ninth one. There’s nobody in it. They might only be out.', say: 'surprise: He came BACK! He came back and it wasn’t even SHUT!', wear: ['bag', 'beetle'] },
  chapters: [
    { title: 'More tests', steps: [
      { with: 'cap boy', todo: 'Sota has club business.',
        say: ['You’re in the club, but you’re not ALL the way in. There’s three more tests. I’ve just made them… remembered them.'],
        replies: [
          { you: 'What’s the first one?', back: ['Find the Captains. All four. They’ve got out. I mean, they’re on an expedition.'] },
          { you: 'Did Momo do the tests?', back: ['Momo did one. By accident. He was asleep. It was the staying still one.', 'The first one’s finding the Captains. All four. They’re on an expedition.'] },
          { you: 'Not today', later: true, back: ['That’s all right. Explorers are never late. They’re only exploring something else.'] }],
        next: { say: ['You’ve got to call them. If you shout “Captain” and it turns its back on you, that’s one of ours.'] } }] },
    { title: 'Four Captains', thanks: ['cap boy', 'cicada_shell', 2], steps: [
      { any: [
        { deed: 'captain bark', todo: 'Behind the loose bark in the forest.' },
        { deed: 'captain hat', todo: 'On the scarecrow’s hat.' },
        { deed: 'captain lamp', todo: 'On the lamp at the end of the pier.' },
        { deed: 'captain bench', todo: 'Under the bench in the square.' }], todo: 'Find the four Captains.' },
      { with: 'cap boy', todo: 'Tell Sota where they all were.',
        say: ['surprise: ALL of them? What were they doing?'],
        replies: [
          { you: 'Exploring', back: ['happy: I KNEW it. Were they walking like this? With their elbows out? That’s their expedition walk.'] },
          { you: 'Ignoring me', back: ['happy: Then it was definitely them! They’ve never listened to anybody! That’s what makes them captains!'] }],
        next: { say: ['surprise: One got to the PIER? I’m not even allowed at the pier without somebody.', 'soft: I was going to ask you to bring them home. …They’ve got further than I have, though.'] } }] },
    { title: 'Up before the birds', thanks: ['cap boy', 'birch_bark', 2], steps: [
      { with: 'cap boy', by: 'jars', when: { period: 'morning' }, todo: 'Be at Sota’s house first thing.',
        say: ['happy: You came! The birds haven’t even STARTED! That’s test two. You’ve passed. I’ve only done it six times.', 'This is everybody. That’s Seven. That’s Half Past. They’re only visiting. I always ask them first.', 'That one’s been visiting since Tuesday.'],
        replies: [
          { you: 'What’s the last test?', back: ['It’s the hard one. You take all the lids off. ALL of them. On the same day.'] },
          { you: 'Do they want to go home?', back: ['sad: …I ask them if they want to come in. I’ve never asked them the other one.', 'That’s the last test, you know. You take all the lids off. On the same day.'] }],
        next: { say: ['I always do eight. It’s easy when you’ve still got one.', 'sad: It’s my club, and I’ve never passed it. You mustn’t tell Momo.'] } }] },
    { title: 'All the lids', hearts: 2, steps: [
      { with: 'cap boy', by: 'jars', when: { period: 'evening' }, todo: 'Help Sota with the last test.', starts: 'lids',
        say: ['I’ve said goodbye already. So nobody’s got to say it now. You do that end. I’ll do this end.'] },
      { with: 'cap boy', by: 'lids', when: { period: ['evening', 'night'] }, todo: 'Take the lids off, one at a time.', starts: 'away',
        say: ['He’s the one from Mum’s slipper. He’s the one I always keep.'],
        replies: [
          { act: 'Put your hand on the lid with his', back: ['On three. You count. I can’t count and do it.'] },
          { you: 'You don’t have to', back: ['I know. That’s why it’s a test. If you had to, it’d just be tidying.'] }] },
      { with: 'cap boy', by: 'away', when: { period: ['evening', 'night'] }, todo: 'Watch them go, with Sota.',
        say: ['*They all stop on the edge for a second, the way they do, and then they go up past the lantern.', 'They were checking they’d got everything.', 'soft: It’s really quiet. …I thought I’d feel like I’d lost them. It’s more like all my friends are out.'] },
      { with: 'cap boy', by: 'jars', when: { period: 'morning' }, tomorrow: true, todo: 'Look at the empty jars with Sota.',
        say: ['*There’s something stripy asleep in the last jar. Nobody put a lid on.', 'surprise: He came BACK! He came back and it wasn’t even SHUT!'] }] },
  ],
}
