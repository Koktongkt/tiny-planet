// Shizuka: composed, poetic, with a mischievous streak she thinks nobody notices.
export default [
  { id: 'choose', say: ['Let me guess your tea. No, don’t help me.', 'curious: You’re a… rainy window, second cup, no sugar.'], replies: [
    { you: 'That’s exactly right', back: ['happy: It’s the shoulders. They always tell me.'] },
    { you: 'Not even close', back: ['laugh: Oh, how lovely. I’ve been too sure of myself all week.'] },
    { you: 'That isn’t a tea', back: ['It will be by the weekend.'] }],
    next: { say: ['Daikichi’s a roasted barley, very hot, in the wrong cup. Fuku is white tea. People think she’s mild.'], replies: [ { you: 'What are you?', back: ['surprise: Me? …Nobody ever turns the pot round. I shall have to think.'] }, { you: 'And isn’t she?', back: ['laugh: Leave her to steep for a minute, and see what happens to you.'] }] } },
  { id: 'rainy-window', after: ['choose', 2], say: ['happy: I made it. “Rainy Window.” A little smoke, a little plum.'], replies: [
    { you: 'What does it taste like?', back: ['soft: Like not having to go out.'] },
    { you: 'You really made it!', back: ['laugh: Never dare a woman with that many jars.'] }] },
  { id: 'chipped', say: ['This cup is chipped. I should throw it out. I’ve been about to for six years.'], replies: [
    { you: 'Mend it with gold', back: ['Then everyone would be careful with it. Poor thing. It likes being ordinary.'] },
    { you: 'Can I use it?', back: ['happy: You’d be the first to ask. Yes. That one’s yours now.'] },
    { act: 'Turn the cup in your hands', back: ['soft: You see? The chip fits your thumb. It was waiting.'] }],
    next: { say: ['There’s a cup here for everyone who comes often. They don’t know. They think I just reach for the nearest.'], replies: [ { you: 'Which is Hoshino’s?', back: ['The heavy one. It has survived being put down on the edge of things.'] }, { you: 'That’s lovely', back: ['soft: It’s only remembering. It costs nothing, and people sit up straighter.'] }] } },
  { id: 'your-cup', after: ['chipped', 1], say: ['Somebody reached for your cup yesterday. I said it was taken.'], replies: [
    { you: 'Who was it?', back: ['laugh: Tanabe. Such an apology he gave the cup.'] },
    { you: 'They could have used it', back: ['soft: That’s kind. No.'] }] },
  { id: 'quiet', say: ['curious: What’s the quietest thing you’ve heard today?'], replies: [
    { you: 'Steam', back: ['soft: Ah. You do belong in a tea house.'] },
    { you: 'Snails, probably', back: ['laugh: Sota tells me they’re deafening if you lie down.'] },
    { act: 'Say nothing', back: ['happy: …That was very good. I nearly missed it.'] }],
    next: { say: ['My teacher had me listen to water for a year before I was allowed to touch the leaves.', 'I complained the whole time. Quietly, so that she’d hear.'] } },
  { id: 'gossip', say: ['A tea house hears everything. I never repeat a word of it.'], replies: [
    { you: 'Not even one word?', back: ['One word, then. “Marmalade.” You may make of that what you like.'] },
    { you: 'I respect that', back: ['happy: Good. That was the test. Most people fail it before the pot is warm.'] },
    { you: 'Is it about me?', back: ['laugh: Now it is.'] }],
    next: { say: ['What I will tell you is that people come in with the big worry, and talk about the small one.', 'soft: So I ask about the small one, very seriously, and fill the cup again.'] } },
  { id: 'marmalade', until: 'marmalade', after: ['gossip', 0], say: ['soft: You’ve been wondering about the marmalade.'], replies: [
    { you: 'All night!', back: ['laugh: So has everyone else. I say it about once a year. It’s cruel, and I love it.'] },
    { you: 'What marmalade?', back: ['Oh, you’re good. You’re very good.'] }] },
  { id: 'spill', say: ['I poured without looking this morning, to be graceful. I filled a guest’s sleeve.', 'It was Ishi, luckily. He said it was the warmest his elbow had been in years.', 'I practise at night, you know. The slow turn, the long pour. With water, in my socks.', 'laugh: Once I bowed to an empty chair so well that I thanked it for coming.'] },
  { id: 'early', period: 'morning', say: ['soft: You’re my first. The first cup is always the most honest one.'], replies: [
    { you: 'Why honest?', back: ['Neither of us has had time to be polite yet.'] },
    { you: 'Good morning', back: ['happy: Good morning. There. You’ve warmed the room.'] },
    { act: 'Watch the steam', back: ['soft: Straight up. No wind today, and no worries. We’ll see how long it lasts.'] }],
    next: { say: ['curious: What will you do with a whole new day?'], replies: [ { you: 'Wander about', back: ['happy: Excellent. The best days have nothing written on them.'] }, { you: 'I’ve a long list', back: ['Then drink this slowly. The list can’t start without you.'] }] } },
  { id: 'lantern', period: ['evening', 'night'], say: ['Lanterns first, and then the pour. If you do it the other way round the tea sulks.'], replies: [
    { you: 'Tea can sulk?', back: ['Green tea especially. Roasted tea forgives everyone.'] },
    { you: 'It looks beautiful', back: ['happy: I stand outside sometimes, just to be a customer.'] }] },
  { id: 'rain-guests', weather: ['rain', 'drizzle'], say: ['Rain is a wonderful host. It keeps my guests here and tells them to relax.', 'And everybody sits closer. People say truer things with their elbows touching.'] },
  { id: 'breeze', weather: 'breezy', say: ['The wind stole a napkin and brought it back. I think it’s learning manners.'], replies: [
    { you: 'Offer it some tea', back: ['laugh: I did leave a cup on the sill. It only ruffled it.'] },
    { you: 'It took my hat once', back: ['And did it come back? No? Then it prefers hats.'] }] },
  { id: 'fan', hearts: 2, say: ['May I tell you a secret about this fan? It isn’t for the heat.'], replies: [
    { you: 'What’s it for?', back: ['laugh: Laughing behind. Daikichi told a story last week and I was up here for ten minutes.'] },
    { you: 'I guessed', back: ['surprise: You didn’t! …How long have you known?'] }],
    next: { say: ['I have one for each season. The winter one has a bear on it. Ishi painted it, and he won’t say why it’s wearing a coat.'], replies: [ { you: 'I think I know why', back: ['laugh: Do you? Then you’ve been sitting on the right bench.'] }, { you: 'May I try your fan?', back: ['Wrist, not arm. Slower. …Oh, you look as if you know something. Perfect.'] }] } },
  { id: 'alone', hearts: 3, say: ['soft: When the last cup’s dry I sit in the guest’s place. It’s a different house from there.'], replies: [
    { you: 'Is it lonely?', back: ['It was. Now I think about who’ll sit there tomorrow. You, quite often.'] },
    { you: 'I’ll pour next time', back: ['surprise: Oh. …Nobody has poured for me in this room. Yes. Please.'] },
    { act: 'Sit in her place', back: ['laugh: How odd, to see you there. You look as if you’re about to scold me.'] }] },
  { id: 'tanabe-kettle', say: ['Mr. Tanabe comes in at the end of his round and says he only wants to rest the bag.', 'So I pour for the bag. One cup, in front of the other chair.', 'laugh: It’s always empty when I come back. A very thirsty bag.'] },
  { id: 'blossom', say: ['A petal fell in a guest’s cup this week, just as I set it down. She cried a little. The good kind.', 'soft: You can arrange a room for an hour, and then a tree does it better by accident.'] },
  { id: 'sota-tea', say: ['Sota came for tea like a gentleman. Hat off, both hands on the cup.', 'He asked if it had any bugs in it. I said no. He was very brave about it.', 'laugh: He left me a beetle, as a tip.'] },
  { id: 'sleeve', hearts: 1, say: ['These sleeves weigh more than you’d think. I keep things in them.', 'A cloth, a thimble, a boiled sweet for Momo, two apologies I haven’t used yet.', 'One gets caught out less, with good sleeves.'] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'vase', doing: 'vase', say: ['curious: One sprig. A little to the left, or a little to the right?'], replies: [
    { you: 'Left', back: ['happy: Left. Now it looks as if it has just heard its name.'] },
    { you: 'Right', back: ['Right. Yes. Now it’s pretending not to listen to us.'] },
    { you: 'They look the same', back: ['laugh: They do. I’ve been at this since the kettle boiled, and you’ve set me free.'] }] },
  { id: 'lantern-paper', doing: 'lantern', say: ['A lantern’s only paper with good intentions. It creases if you hurry it.', 'I like to have them right before anyone looks up. Nobody ever says, “What a straight lantern.”', 'soft: They just sit down, and stay a little longer.'] },
  { id: 'fan-caught', doing: 'fan', say: ['surprise: Oh! I thought the house was empty.'], replies: [
    { you: 'Were you dancing?', back: ['I was moving the air about. In time. To nothing at all.'], replies: [
      { you: 'It was beautiful', back: ['soft: …Then I’m glad it was you, and not Mr. Tanabe. He’d have clapped.'] },
      { you: 'I didn’t see a thing', back: ['laugh: What excellent manners you have. Neither did I.'] }] },
    { act: 'Bow to her', back: ['happy: Goodness. And now I’ll have to bow back, and it will be a whole performance.'] }] },
  // since there has been something in the jar (stories/shizuka.js)
  { id: 'true-marmalade', since: ['marmalade', 4], say: ['laugh: That’s marmalade, on the table. I say so to everybody. And they tap their noses at me.', 'I’ve told the truth eleven times this week, and I haven’t been believed once.'], replies: [
    { act: 'Tap your nose', back: ['laugh: Not you as well! You brought the apricot!'] },
    { you: 'Give them a taste', back: ['curious: And spoil it? The professor’s written a whole page. He thinks it’s a code for apricots.'] }] },
  { id: 'your-tea', since: ['marmalade', 4], period: ['day', 'evening'], say: ['happy: Somebody asked for the new tea on the board, and then they sat quite still for a while.', 'soft: I know what it’s like now, on that side of the table. So I pour a little slower.'] },
]
