// Grandpa Ishi: storyteller. Wry, digressive, never finishes a tale in one sitting (the bear story grows over days).
export default [
  { id: 'bear', until: 'bear', say: ['curious: Did I ever tell you about me and the bear?'], replies: [
    { you: 'No, tell me!', back: ['happy: Aha. It was winter. I was young, and it was hungry. Or the other way about.', 'I looked at the bear. The bear looked at my sandwich. …I’ll stop there, my tea’s gone cold.'] },
    { you: 'Was it a big bear?', back: ['It gets bigger every year. I’m only just keeping up with it.'] },
    { you: 'Yes, twice', back: ['laugh: Then you’ll know if I leave out the good part.'] }] },
  { id: 'bear-2', until: 'bear', after: ['bear', 0], say: ['Now, where did I leave the bear?'], replies: [
    { you: 'It wanted your sandwich', back: ['happy: You were listening! So I broke it in two. And that bear, it sat down. Like a gentleman.'] },
    { you: 'In the snow', back: ['Snow up to here. Well, up to there. I was shorter. So I did what anyone would do. I bowed.'] },
    { you: 'You made it up, didn’t you?', back: ['laugh: Every word’s true except the ones that aren’t.'] }] },
  { id: 'bear-3', until: 'bear', after: 'bear-2', say: ['soft: I never told you how it ended, with the bear.'], replies: [
    { you: 'How did it end?', back: ['It walked me home. Forty steps behind, all the way. At the gate I turned round, and it was only Fuku, in her father’s coat.'] },
    { you: 'I don’t want it to end', back: ['happy: That’s the right answer. Then it’s still out there, and still has half my sandwich.'] }] },
  { id: 'camphor', say: ['There’s a spirit in the giant camphor. I’ve only seen the back of it.'], replies: [
    { you: 'What did it look like?', back: ['Like someone leaving politely. Greenish.'] },
    { you: 'Weren’t you scared?', back: ['Terrified. So I told it a joke. The leaves shook for an hour.'] },
    { you: 'What was the joke?', back: ['laugh: Ah. It made me promise.'] }],
    next: { say: ['Everything old has somebody living in it. Trees. Bridges. My left boot, one winter.'], replies: [ { you: 'What lived in the boot?', back: ['A mouse named Harold. We came to an arrangement. He had mornings.'] }, { you: 'What lives in the bench?', back: ['laugh: Me, if you ask Fuku.'] }] } },
  { id: 'camphor-joke', after: ['camphor', 2], say: ['Fine. I’ll tell you half of the tree’s joke. It’s the first half.'], replies: [
    { you: 'Go on', back: ['Why did the acorn move out?', 'laugh: …And that’s all you’re getting.'] },
    { you: 'Half a joke?', back: ['Better than most whole ones I’ve heard in this square.'] }] },
  { id: 'fast', say: ['Young people walk as if the road were hot. Where are you off to?'], replies: [
    { you: 'Nowhere, really', back: ['happy: Splendid. Best place there is. I go there most afternoons.'] },
    { you: 'I’m busy', back: ['laugh: Then I’ll be quick. No, I’ve never managed it. Off you go.'] },
    { act: 'Slow down beside him', back: ['soft: There. See? The planet didn’t stop.'] }],
    next: { say: ['I walked round the whole planet once. It took me a day and a half, and then I was back where I began.', 'Fuku said, “That was quick.” I’d only gone out for onions.'], replies: [ { you: 'Did you get the onions?', back: ['surprise: …Do you know, nobody’s ever asked me that. No. I did not.'] }, { you: 'What did you see?', back: ['soft: The back of my own house. It looked smaller from behind. Dearer, too.'] }] } },
  { id: 'pipe', say: ['This pipe? Ornamental. Fuku’s orders.', 'I grumble. But between us, it tasted dreadful. Don’t let her know she won.', 'My grandfather carved it. He carved everything. Spoons, ducks, a set of teeth.', 'laugh: The teeth were the best of it. He could bite a walnut, and be out of the room.'] },
  { id: 'creak', stage: 'stretch', say: ['happy: Hear that crack? Left shoulder. Good morning to you too, left shoulder.'], replies: [
    { you: 'Does it hurt?', back: ['Only when I stop. So I’ve decided to be stretchy forever.'] },
    { act: 'Stretch with him', back: ['laugh: Ha! Yours didn’t even squeak. Come back in fifty years.'] },
    { you: 'What about the right one?', back: ['Sulking. It fell out with a wardrobe.'] }],
    next: { say: ['You want to look after your knees. I had marvellous knees. People came from the harbour.'], replies: [ { you: 'To see your knees?', back: ['laugh: Well, they came for the festival. But they stayed for the knees.'] }, { you: 'Mine are fine', back: ['That’s what they want you to think.'] }] } },
  { id: 'audience', stage: 'chat', say: ['curious: Settle something. Is a story better if it’s true?'], replies: [
    { you: 'Yes', back: ['Hm. Then I’ll have to start having adventures again. My back won’t thank you.'] },
    { you: 'No', back: ['happy: Good! I’ve got forty years of work resting on that.'] },
    { you: 'If it could be true', back: ['surprise: …Say that again. Slower. I’m stealing it.'] }],
    next: { say: ['My first audience was a cow. She never looked away once. I’ve been chasing that feeling for sixty years.'] } },
  { id: 'stolen', after: ['audience', 2], say: ['laugh: “If it could be true.” I’ve said that to six people. They think I’m very wise.'], replies: [
    { you: 'You are wise', back: ['Don’t. I’ll start believing it, and then who’ll fetch the water?'] },
    { you: 'I want a share', back: ['happy: Fair. You get the next one, first telling, best seat.'] }] },
  { id: 'dusk', period: 'evening', say: ['This is the hour for stories. Everything’s got a long shadow, so they all look bigger.'], replies: [
    { you: 'Tell me a short one', back: ['A man sat on a bench. Somebody sat down next to him. The end. It’s my favourite.'] },
    { you: 'Tell me a scary one', back: ['soft: One night… the teapot… was already empty.'] },
    { act: 'Watch the shadows', back: ['soft: There goes yours. Halfway to the well, and you haven’t moved.'] }],
    next: { say: ['Fuku used to run past this bench at dusk with her arms full of cloth. I started sitting here so I could say good evening.', 'soft: Took me a year to say anything else.'], replies: [ { you: 'What did you say?', back: ['“You’ve dropped a button.” She hadn’t. I’d brought one.'] }, { you: 'And she sat down?', back: ['happy: She sat down. She’s never entirely got up again.'] }] } },
  { id: 'wet', weather: ['rain', 'drizzle'], say: ['Rain’s a terrible heckler. Drums all the way through the good bits.', 'I tried telling it louder. Then the thunder joined in. I know when I’m beaten.', 'There was a summer it rained for forty days, and the frogs held a meeting. In my kitchen.', 'I wasn’t asked to speak. I was allowed to make the tea.'] },
  { id: 'wrong-name', hearts: 2, say: ['I’ve started putting you in the stories. Small part. You carry a lantern.'], replies: [
    { you: 'Am I brave?', back: ['happy: You’re curious. It’s the same thing, but it asks more questions.'] },
    { you: 'Can I have a sword?', back: ['laugh: Everybody asks for the sword. The lantern’s the one that gets them home.'] }] },
  { id: 'forget', hearts: 3, say: ['sad: I lost a word this morning. A small one. Had it all my life.'], replies: [
    { you: 'Did it come back?', back: ['It did, at lunch. “Kettle.” Strolled in as if nothing had happened.'] },
    { you: 'I’ll help you look', back: ['soft: …You know, I believe you would. Then I’m not worried.'] },
    { act: 'Sit with him', back: ['soft: Mm. This is a good silence. You don’t need any words for it.'] }] },
  { id: 'moon-bucket', say: ['When I was a boy I caught the moon in a bucket. Carried it home, ever so carefully.', 'My mother said, “Very nice. Now wash your feet in it.”', 'laugh: And that’s why I’ve always walked so well at night.'] },
  { id: 'hoshino-spoon', until: ['duck', 3], say: ['Hoshino dug up a spoon last week and showed it to the whole square. Eight hundred years old, says the professor.', 'I didn’t have the heart. I lost that spoon at a picnic.', 'soft: Still. It’s nice to be thought of as history.'] },
  { id: 'two-crows', say: ['Two crows sat on that roof all morning, not talking to each other.', 'Then one of them gave the other a bit of string. And that was that. All forgiven.', 'I’ve started carrying string.'] },
  { id: 'longest', period: 'day', say: ['The longest story I know takes three days, and you have to walk while I tell it.', 'I’ve told it once. We ran out of road before we ran out of story.', 'happy: So we turned round, and I told it backwards. It’s better backwards.'] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'whittle', doing: 'whittle', say: ['curious: It’s going to be a bird, this. Or a spoon. The wood hasn’t made up its mind.'], replies: [
    { you: 'It looks like a duck', back: ['happy: A duck! That’s a bird and a spoon. You’ve solved it.'] },
    { you: 'How do you know when to stop?', back: ['When it looks back at you. Or when you run out of wood. I’ve mostly run out of wood.'], replies: [
      { you: 'And if you cut too much?', back: ['laugh: Then it was always going to be a toothpick.'] },
      { act: 'Look it in the eye', back: ['soft: Hm. Not yet. But it’s stirring.'] }] }] },
  { id: 'crumbs', doing: 'crumbs', say: ['soft: Slowly, now. They don’t mind you, they mind your feet.', 'That one with the white on him, he’s been coming since the spring. Never says thank you. I admire that.', 'laugh: I told them the bear story. They left at the same place everybody does.'] },
  { id: 'bear-act', doing: 'bear', say: ['happy: Arms up, like so! And the teeth! …And that’s when my knee went.'], replies: [
    { you: 'Were you the bear?', back: ['For a moment there I was. It’s roomier than you’d think.'] },
    { you: 'Do it again!', back: ['laugh: Once a day, the knee says. The knee’s got no sense of theatre.'] },
    { act: 'Roar back', back: ['surprise: Good heavens! Better than mine! Have you met one?'] }] },
  // since the end of the bear story (stories/ishi.js)
  { id: 'bear-coat', since: ['bear', 5], say: ['He’s doing very well, that bear. Every time I go past, somebody’s left him something.', 'laugh: Last week it was a nut. I asked Momo who it was from. “It’s for AFTER,” he said.'] },
]
