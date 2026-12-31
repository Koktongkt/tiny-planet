// Granny Ume: a herbalist with a sharp tongue and soft hands. Trades in gossip, and never in anybody's secrets.
export default [
  { id: 'tongue', say: ['curious: Stick your tongue out, dear. Don’t argue. …Hm.'], replies: [
    { you: 'Is it bad?', back: ['Perfectly good tongue. I only wanted to see if you’d do it.'] },
    { act: 'Stick it out further', back: ['laugh: Put it away! There’s nothing wrong with you that a nap won’t mend.'] },
    { you: 'You first', back: ['happy: Ha! Eighty years, and nobody’s ever asked. …No.'] }],
    next: { say: ['People come to me with a sore toe, and they leave having told me about their brother.', 'The toe’s hardly ever the trouble.'], replies: [ { you: 'What do you give them?', back: ['Mint. For the toe. The listening does the rest, and I don’t charge for that.'] }, { you: 'I haven’t got a sore toe', back: ['soft: No. But you came all the way up here. So sit, and we’ll see what falls out.'] }] } },
  { id: 'toe', after: ['tongue', 0], say: ['curious: And how’s the tongue today? Still perfectly good?'], replies: [
    { act: 'Stick it out', back: ['laugh: Good heavens. You’ve been at the blackberries.'] },
    { you: 'I had that nap', back: ['happy: There. Cured. Tell everybody, and make me sound mysterious.'] }] },
  { id: 'gossip', say: ['I know something about the baker. I shan’t say what.'], replies: [
    { you: 'Go on, tell me', back: ['She hums to the dough. There. Doesn’t rise without it. You never heard it from me.'] },
    { you: 'Then don’t', back: ['surprise: Well! A person with manners. Now I’m bursting to tell you.'] },
    { you: 'Is it a good something?', back: ['soft: It’s the only sort I keep. The other sort goes on the compost.'] }],
    next: { say: ['Gossip’s like nettle. Pick it young, use both hands, and always boil it before you give it to anyone.'] } },
  { id: 'trade', after: 'gossip', say: ['I gave you a piece of gossip the other day. You owe me one. That’s how it works.'], replies: [
    { you: 'I talk to the cat', back: ['Everyone talks to the cat. Does it answer? …Ah. Now that’s gossip.'] },
    { you: 'I’ve got nothing', back: ['laugh: Then live a little, dear! Come back when you’ve done something daft.'] },
    { you: 'I heard you dance', back: ['surprise: Who told you that? Was it the cane?'] }] },
  { id: 'cane', say: ['This cane’s older than Ishi and it’s had fewer complaints.', 'It’s been a fishing rod, a bean pole, and a sword. That last one was Momo.', 'happy: He won.'] },
  { id: 'sapling', say: ['There’s a carving of a little tree on that old stone by the camphor. Have you seen it?'], replies: [
    { you: 'What is it?', back: ['It’s the camphor, dear. That great thing. Somebody carved it when it came up to their knee.'], replies: [
      { you: 'So long ago…', back: ['soft: And they carved it anyway. They knew they’d never sit in its shade.'] },
      { you: 'How do you know?', back: ['Because the roots go round the stone, and not under. Trees have manners too.'] }] },
    { you: 'I’ve seen it', back: ['happy: Then you’re ahead of most. They all look up. The good part’s at the bottom.'] }] },
  { id: 'bitter-sweet', say: ['curious: Which are you, now? Sweet leaf or bitter leaf?'], replies: [
    { you: 'Sweet', back: ['Hm. The snails will have you by Thursday. Grow a thorn, dear, just the one.'] },
    { you: 'Bitter', back: ['laugh: No you’re not. The bitter ones never say. I should know.'] },
    { you: 'A bit of both', back: ['happy: Good. That’s what makes a cup of tea worth finishing.'] }],
    next: { say: ['Daikichi’s sweet right through. Shizuka’s sweet with a long stem. Ishi’s a radish.'], replies: [ { you: 'What are you?', back: ['Dandelion. Bitter leaf, cheerful face, and nobody’s ever got rid of me.'] }, { you: 'A radish?', back: ['laugh: Loud when you bite it, and perfectly mild after. You think about it.'] }] } },
  { id: 'thorn', after: ['bitter-sweet', 0], say: ['curious: Did you grow that thorn I told you about?'], replies: [
    { you: 'A small one', back: ['happy: Small’s plenty. You only have to use it once, and then word gets round.'] },
    { you: 'I didn’t need to', back: ['soft: Hm. Then keep to good company, and don’t let on I said so.'] }] },
  { id: 'momo-teacher', say: ['Momo’s my apprentice. He knows three plants already.', 'He calls them Leaf, Other Leaf, and No.', 'laugh: “No” is the nettle. He named that one himself.'] },
  { id: 'eldest', say: ['Everybody wants to know what I know. Nobody’s ever asked what I’d like to know.'], replies: [
    { you: 'What would you like to know?', back: ['surprise: …Well. Where moths go in the day. I’ve wondered since I was six.'], replies: [
      { you: 'Under leaves?', back: ['happy: That’s what I thought. But all of them? There aren’t enough leaves! Is there a queue?'] },
      { you: 'Let’s never find out', back: ['soft: Oh, I like that. Yes. Let’s leave one thing where it is.'] }] },
    { you: 'You know everything', back: ['laugh: I know plants and I know people. I couldn’t tell you how a kettle works.'] }] },
  { id: 'dew-picking', period: 'morning', say: ['You’ve got to pick mint before it wakes up. Once the sun’s on it, it knows you’re coming.', 'I say good morning after. It’s only fair. Then I say sorry.'] },
  { id: 'evening-tree', period: 'evening', say: ['soft: Hush a minute. The old tree’s letting go of the day.'], replies: [
    { act: 'Listen', back: ['soft: There. That creak. It’s been warm since noon and now it’s putting its feet up.'] },
    { you: 'What does it say?', back: ['Mostly it asks if everybody’s in. My mother did the same.'] }] },
  { id: 'rain-smell', weather: ['rain', 'drizzle'], say: ['Smell that? That’s every plant in the wood breathing out at once.', 'I could bottle it, and I’d be rich. But then it’d only be a bottle.', 'happy: So come under, and have it for nothing.'] },
  { id: 'bench-rules', stage: ['mix', 'sort', 'dry'], say: ['Mind the bench. Left side cures, right side seasons.'], replies: [
    { you: 'What if they get mixed up?', back: ['laugh: Then Daikichi has a very healthy evening.'] },
    { you: 'Which jar is that?', back: ['Lemon balm, for worry. The label says “Beans”. Worriers never look in the beans.'] },
    { act: 'Keep both hands in your pockets', back: ['happy: Now there’s somebody I’d leave the shop to.'] }] },
  { id: 'four-generations', hearts: 2, say: ['I brought Aiko into the world, you know. And her mother. Both of them shouting.'], replies: [
    { you: 'What was she like?', back: ['Red as a beet and cross about it. Just like now, when the washing gets rained on.'] },
    { you: 'You must be proud', back: ['soft: I count them, some nights. Instead of sheep. I never get to the end awake.'] }],
    next: { say: ['One day somebody’ll sit on that porch in my place. I’m in no hurry. I’m just looking about.'], replies: [ { you: 'Who would you pick?', back: ['soft: Somebody who kneels down to look, and doesn’t mind being wrong. I’ve one or two in mind.'] }, { you: 'Not for a long time', back: ['laugh: I should think not! I’ve got gossip I haven’t used yet.'] }] } },
  { id: 'cup', hearts: 3, say: ['soft: I put a second cup out now. I didn’t decide to. My hands did it.', 'It was there on the tray, and I thought, now who’s that for?', 'happy: Then I saw you coming up the path.'] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'grind', doing: 'grind', say: ['Round and round, never up and down. You’re asking it nicely, not hitting it.'], replies: [
    { you: 'What’s it for?', back: ['Ishi’s knee. He says it’s the weather. I say it’s the bear impression.'] },
    { act: 'Smell the bowl', back: ['happy: Good, isn’t it? Now don’t rub your eyes. For about a day.'] }] },
  { id: 'bitter', doing: 'bitter', say: ['Urgh. Oh, that’s dreadful. That’s the best I’ve ever made.', 'If it doesn’t make you see your ancestors, it isn’t working.', 'laugh: Mine said hello. They said it wants honey.'] },
  { id: 'sneeze', doing: 'sneeze', say: ['laugh: Oh! Bless me. That blew the dust off the week.'], replies: [
    { you: 'Bless you!', back: ['happy: Thank you, dear. If it’s a good crop it fights back.'] },
    { you: 'Is it meant to do that?', back: ['It’s for clearing the head. I’d say I’m cleared to the elbows.'] }] },
  { id: 'jig', doing: 'jig', say: ['surprise: How long have you been standing there?'], replies: [
    { you: 'I saw nothing', back: ['happy: Good. And you’ll go on seeing it, and clap on the second beat.'] },
    { you: 'What about your knees?', back: ['laugh: What knees? I left them on the porch with the shopping!'] },
    { act: 'Join in', back: ['laugh: Heel, toe, and mind the cane! Oh, you’re terrible. Don’t stop.'] }] },
  // since she found out who is in (stories/ume.js)
  { id: 'lamp-for', since: ['moths', 4], period: ['evening', 'night'], say: ['The lamp isn’t for the cat, dear. There’s no cat. It’s for the lodgers.', 'laugh: I’ve started saying good night to the floor. Natsu saw me. She didn’t say a word. Well brought up, that child.'] },
  { id: 'next-wonder', since: ['moths', 4], say: ['curious: I’ve got a new one. When the wind’s finished with a thing, where does it put it down?'], replies: [
    { you: 'Suzu would know', back: ['happy: That’s what I thought. I’ll send her a note. She’ll want it in writing.'] },
    { you: 'I’ll keep an eye out', back: ['You do that. There’s no hurry. Well. There’s SOME hurry.'] }] },
]
