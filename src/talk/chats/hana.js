// Hana: small, sunny, very serious about flowers. Asks real questions and expects real answers.
export default [
  { id: 'name-it', say: ['curious: This one hasn’t got a name yet. You do it.'], replies: [
    { you: 'Button', back: ['happy: Button! Hello, Button. Look, it nodded!'] },
    { you: 'Captain Petal', back: ['laugh: Captain! All the others have to stand up straight now.'] },
    { you: 'What do you think?', back: ['I think it’s a Susan. But a shy one.'] }],
    next: { say: ['curious: Do you think they talk to each other when we go home?'], replies: [ { you: 'All night long', back: ['happy: I knew it! That’s why some of them are droopy in the morning.'] }, { you: 'Only about the weather', back: ['laugh: “It’s sunny.” “Yes.” “It’s sunny.” They’re like grown-ups!'] }] } },
  { id: 'button', after: ['name-it', 0], say: ['happy: Button has a baby! It’s right next to Button. I haven’t picked it.'], replies: [
    { you: 'What’s the baby called?', back: ['Half Button.'] },
    { you: 'You were right to leave it', back: ['soft: Babies have to stay with their dirt.'] }] },
  { id: 'captain', after: ['name-it', 1], say: ['Captain Petal’s retired. He lives in Grandma Fuku’s teacup now.'], replies: [
    { you: 'Is he happy there?', back: ['happy: He’s got a window! And she tells him the news.'] },
    { you: 'Salute him for me', back: ['laugh: I’ll do it with two hands, so it counts double.'] }] },
  { id: 'colours', say: ['curious: If you were a flower, would you be a morning one or a night one?'], replies: [
    { you: 'Morning', back: ['happy: Me too! We’d open at the same time and say hello.'] },
    { you: 'Night', back: ['surprise: Then the moths would be your friends. Moths are soft. That’s a good pick.'] },
    { you: 'A weed', back: ['laugh: Weeds are just flowers nobody asked!'] }],
    next: { say: ['Kiko would be a big yellow one. Daikichi would be a cabbage. A nice one!'], replies: [ { you: 'Cabbages do flower', back: ['surprise: They DO? Wait till I tell him!'] }, { you: 'What about Ishi?', back: ['Dandelion. Because of the fluff on top. Don’t blow on him.'] }] } },
  { id: 'rules', until: 'crown', say: ['I’ve got three rules for picking. You can only have them if you’ll remember.'], replies: [
    { you: 'I’ll remember', back: ['One. Say please. Two. Leave some for the bees. Three. Don’t run with them, they get dizzy.'] },
    { you: 'Can I guess one?', back: ['Is it “say please”? …You’re not allowed to look inside my head!'] },
    { act: 'Hold up three fingers', back: ['happy: Yes! That’s the sign! Now you’re in it.'] }],
    next: { say: ['There used to be four. But four was “no crying if they wilt”, and I wasn’t any good at it.'] } },
  { id: 'rules-test', after: ['rules', 0], say: ['curious: Test! What’s rule two?'], replies: [
    { you: 'Leave some for the bees', back: ['happy: Correct! You get a flower point. You’ve got one now.'] },
    { you: 'Don’t run', back: ['laugh: That’s three! You got the numbers muddled. You can have half a point.'] },
    { you: 'I forgot', back: ['soft: It’s all right. I forgot it once too, and a bee told me.'] }] },
  { id: 'heavy', say: ['My basket’s heavier than yesterday, and it’s only got flowers in it. How?'], replies: [
    { you: 'They drank the dew', back: ['surprise: They’re full of breakfast! That’s how!'] },
    { you: 'You picked more', back: ['Oh. …I liked it better before you said that.'] },
    { act: 'Lift it and see', back: ['happy: See? See? It’s got a lot of pink in it. Pink’s heavy.'] }],
    next: { say: ['Yesterday I had so many I had to walk with my tummy out, like this.', 'laugh: Masaru said, “Good day, sir,” and I said, “Good day, how is business?”'] } },
  { id: 'fuku', until: ['crown', 3], say: ['happy: These are for Grandma Fuku. Pink’s her favourite. She told me with her face.'], replies: [
    { you: 'She’ll love them', back: ['She always says “for me?” like she doesn’t know. She does know.'] },
    { you: 'What’s your favourite?', back: ['soft: The ones that grow in the wall. Nobody planted them. They just decided.'] }] },
  { id: 'butterfly', period: ['morning', 'day'], say: ['soft: Don’t move. There was a butterfly on your shoulder.', 'It’s gone. It chose you, though.'], replies: [
    { you: 'What colour was it?', back: ['White, with a bit of sky on it.'] },
    { you: 'Maybe it’ll come back', back: ['happy: Stand like a flower and it will. No, a flower. That’s a tree.'] },
    { act: 'Stand very still', back: ['soft: …You’re good at that. Most big people wobble.'] }],
    next: { say: ['I followed one all the way to the lake once. It wasn’t lost. I was, a bit.'], replies: [ { you: 'How did you get home?', back: ['It went back the same way. I think it was walking me.'] }, { you: 'Were you scared?', back: ['soft: Only when I noticed. So I stopped noticing.'] }] } },
  { id: 'dusk-close', period: 'evening', say: ['The daisies are shutting. They do it when it’s bedtime. I checked.', 'I say goodnight to all of them. It takes ages.', 'laugh: Sometimes I just say, “Goodnight, that bit.”'] },
  { id: 'wet-petals', weather: ['rain', 'drizzle'], say: ['happy: They’re all having a bath! Look, that one’s washing its face.'], replies: [
    { you: 'You’re getting wet too', back: ['laugh: I’m growing!'] },
    { you: 'Which one’s cleanest?', back: ['That one. It’s been showing off about it.'] },
    { act: 'Catch a raindrop', back: ['surprise: You got one! Put it on a leaf, quick, it’ll want to go home.'] }],
    next: { say: ['Snails come out for it too. Sota gives them numbers. I give them hats. Out of petals.', 'They don’t say thank you, but they go a bit faster.'] } },
  { id: 'wind', weather: 'breezy', say: ['The dandelions all left this morning. They didn’t even pack.', 'I think they’ve gone to the other side of the planet. That’s why there’s flowers there too.'] },
  { id: 'crown', hearts: 2, until: 'crown', say: ['I’m making you something. You’re not allowed to know it’s a crown.'], replies: [
    { you: 'What is it?', back: ['surprise: A secret! …Is your head big or medium?'] },
    { you: 'I can’t imagine what', back: ['happy: Good. Keep not imagining it.'] }],
    next: { say: ['I made one for Momo and he ate it. I made one for Pip and he ate it too.'], replies: [ { you: 'I won’t eat mine', back: ['happy: Promise? Even if it smells nice? You have to really promise.'] }, { you: 'What did it taste of?', back: ['laugh: I had a bit too. Green.'] }] } },
  { id: 'sad-flower', hearts: 3, say: ['sad: One of my best ones died. I gave it water and everything.'], replies: [
    { you: 'It had a good life', back: ['soft: It did. It was in the sun, and it had a name. That’s a lot, for a flower.'] },
    { you: 'Shall we bury it?', back: ['Can we put a song in? A small one. …Thank you. I didn’t want to do it on my own.'] },
    { act: 'Hold her hand', back: ['soft: …Your hand’s warm. Fuku says seeds like that.'] }] },
  { id: 'worm-road', say: ['I’m not allowed to pick by the stream on my own. So I just say hello to those ones. From here.', 'HELLO!', 'soft: …The yellow one waved.'] },
  { id: 'bee-queue', say: ['I saw three bees waiting for the same flower. They made a queue!', 'The last one was the fattest, and it kept looking round the others to see how long.', 'laugh: Like Mr. Tanabe at the bakery.'] },
  { id: 'pressed', say: ['I put a flower in a big book to make it flat. Grandma Fuku showed me how.', 'You have to wait and wait, and you mustn’t look.', 'I looked. Nine times. It’s flat, but it’s got my thumb on it.'] },
  { id: 'daikichi-soup', hearts: 1, say: ['I gave Daikichi a flower for his soup. He said, “To look at, or to eat?”', 'I said, “It’s up to the flower.”', 'happy: So he asked it! He really asked it! And he put it in a cup by the stove, so it could watch.'] },
  // since the crown (stories/hana.js)
  { id: 'crown-swap', since: ['crown', 4], say: ['I changed two flowers in your crown last night. You didn’t see me. I was being the wind.'], replies: [
    { you: 'I thought it looked fresh', back: ['happy: It’s never going to wilt. Not ever. I’ve got a list.'] },
    { you: 'How did you get in?', back: ['laugh: Your cat was up. We didn’t talk. He’s really good at it.'] }] },
  { id: 'pink-and-yellow', since: ['crown', 4], say: ['I gave Grandma Fuku one pink one and one yellow one. She looked at the yellow one first.', 'happy: And then she winked! She’s never winked before. It took both her eyes.'] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'chain', doing: 'chain', say: ['You make a little hole with your thumbnail, and then the next one holds its hand.', 'I’m not stopping till it’s as long as me. But I keep getting longer, so.', 'happy: Fourteen! That’s fourteen friends, all holding on!'] },
  { id: 'puff', doing: 'puff', say: ['surprise: Shh! I’m about to blow. You have to wish something.'], replies: [
    { you: 'I wished', back: ['happy: Don’t tell me! It goes stale if you say it.'] },
    { you: 'You do it for me', back: ['Okay. I wished you’d get a frog.'] },
    { act: 'Take a big breath too', back: ['laugh: Two winds! They’ll go all the way round the planet!'] }] },
  { id: 'bouquet', doing: 'bouquet', say: ['happy: LOOK! Look how many! I can’t even see my shoes!'], replies: [
    { you: 'Who are they for?', back: ['I don’t know yet! I have to walk about until somebody looks like they need it.'], replies: [
      { you: 'Daikichi works hard', back: ['surprise: He does! And he never sneezes. Not once. That’s important.'] },
      { you: 'Maybe they’re for you', back: ['soft: …You’re allowed to do that? Give them to yourself?'] }] },
    { act: 'Look for her behind the flowers', back: ['laugh: I’m here! I’m the one with the feet!'] }] },
]
