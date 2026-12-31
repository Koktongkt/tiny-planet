// Grandma Fuku: gentle, dry, notices everything. Was a seamstress; now keeps seedlings and Ishi.
export default [
  { id: 'hem', say: ['Come here, child. Turn round. …Who did that hem?'], replies: [
    { you: 'I did', back: ['happy: Then you have patience. The stitches are crooked, but not one is lazy.'] },
    { you: 'Is it bad?', back: ['soft: It’s holding. That’s all I ever ask of a hem, or of a person.'] },
    { act: 'Stand very straight', back: ['laugh: At ease. I’m retired.'] }],
    next: { say: ['I sewed forty years in that house with the blue door. You learn a person by their cuffs.', 'Daikichi’s are always burnt. Tanabe’s are always inky. And yours have grass on them.'], replies: [ { you: 'What does grass mean?', back: ['happy: That you kneel down to look at things. I wouldn’t wash it out.'] }, { you: 'What about Ishi’s?', back: ['laugh: Crumbs. Forty years of crumbs. I could feed a village.'] }] } },
  { id: 'hem-later', after: ['hem', 0], say: ['curious: How’s that hem of yours? I thought about it over my tea.'], replies: [
    { you: 'Still holding', back: ['happy: Of course it is. Crooked stitches grip.'] },
    { you: 'You thought about my hem?', back: ['At my age you may think about whatever you like. It was that or Ishi’s knees.'] }] },
  { id: 'which-seedling', say: ['curious: One of these little ones is going to be trouble. Can you tell which?'], replies: [
    { you: 'The tall one', back: ['No, that one’s only showing off. It will flop by supper and learn.'] },
    { you: 'The smallest one', back: ['happy: Quite right. Smallest at the front, biggest by summer. I was the same.'] },
    { act: 'Look closely', back: ['soft: That’s the way. They tell you, if you lean in.'] }],
    next: { say: ['People buy the big ones. I always send them home with a small one as well, tucked in at the side.', 'soft: They come back in the summer to tell me about it. Never about the big one.'] } },
  { id: 'smallest', after: ['which-seedling', 1], say: ['happy: Your little troublemaker has a new leaf. I said you’d be pleased.'], replies: [
    { you: 'You told a plant about me?', back: ['laugh: I tell them everybody. They’re very discreet.'] },
    { you: 'Well done, small one', back: ['soft: There. It stood up straighter. You saw that.'] }] },
  { id: 'ishi-late', say: ['Ishi said he’d be a minute. That was a while ago.'], replies: [
    { you: 'Shall I fetch him?', back: ['Goodness, no. He’d start the story again from the beginning, for you.'] },
    { you: 'What’s keeping him?', back: ['An audience of one, I expect. Possibly a pigeon.'] },
    { act: 'Wait with her', back: ['soft: You’re good company. You don’t fill it up with talk.'] }],
    next: { say: ['He told me the same story three times last week. I laughed at all three.'], replies: [ { you: 'Was it that funny?', back: ['soft: No. But he looks for my face just before the end of it. Every time.'] }, { you: 'That’s love', back: ['laugh: It’s stamina.'] }] } },
  { id: 'needles', say: ['There’s a needle in this sleeve. I put it there in case.', 'It’s seen to buttons, and splinters. I once mended a kite with it, in a high wind.'] },
  { id: 'hana-pink', say: ['Hana brings me the pink ones. I never told her my favourite is yellow.'], replies: [
    { you: 'Why not?', back: ['soft: Because of her face when she hands them over. Pink’s my favourite now.'] },
    { you: 'I’ll keep the secret', back: ['happy: I know you will. I’m a good judge of hems and people.'] },
    { you: 'I could tell her', back: ['surprise: You’ll do no such thing! …Look at the seedlings, and hush.'] }],
    next: { say: ['There’s a jar of them on my windowsill, and another on the stairs, and one in the bath.', 'laugh: Ishi had to ask the flowers if he could wash.'] } },
  { id: 'yellow', after: ['hana-pink', 1], say: ['curious: You kept my secret about the yellow flowers. I’ve been watching.'], replies: [
    { you: 'Of course', back: ['happy: Then here’s another. I let Ishi win at checkers.'] },
    { you: 'It was hard', back: ['laugh: The best ones are. They itch.'] }] },
  { id: 'dew', period: 'morning', say: ['soft: Listen. No, before the bakery starts. There, that bit.'], replies: [
    { you: 'I don’t hear anything', back: ['happy: That’s the bit.'] },
    { act: 'Listen', back: ['soft: Every morning, and only for a minute. I’ve never missed one.'] },
    { you: 'It’s so early', back: ['It’s only early if you’ve somewhere else to be.'] }] },
  { id: 'bench', stage: 'chat', say: ['We’ve sat on this bench so long it’s taken our shape. Mine’s the neat side.'], replies: [
    { you: 'What do you talk about?', back: ['He talks. I hold the end of it so it doesn’t float away.'] },
    { you: 'How long have you known him?', back: ['Since he had hair. It was not good hair. Don’t repeat that.'] },
    { act: 'Sit a while', back: ['soft: Mind the splinter. That’s his side.'] }],
    next: { say: ['He carved our names under the seat once. He thinks I never found them.'], replies: [ { you: 'You never told him?', back: ['I sewed them inside his coat, too. He thinks that’s the laundry mark.'] }, { act: 'Peek under the bench', back: ['soft: Left a bit. …There. He spelled mine right. He nearly always does.'] }] } },
  { id: 'rain-knees', weather: ['rain', 'drizzle'], say: ['My knees told me about this rain yesterday. Nobody asked them.', 'As for tomorrow, the left one says fine, and the right one says bring a coat. They’ve never got on.'] },
  { id: 'stars', period: 'night', say: ['soft: I ought to be in bed. But they do put on a show, don’t they?'], replies: [
    { you: 'Which is your favourite?', back: ['The faint one by the roof. Nobody wishes on it, so it’s always free.'] },
    { you: 'I’ll walk you home', back: ['laugh: It’s twelve steps. We’ll go slowly and make an evening of it.'] },
    { act: 'Look up together', back: ['soft: …Yes. Just like that.'] }],
    next: { say: ['When I was small I thought somebody lit them each night. With a very long pole.', 'I used to feel sorry for them when it was cloudy. All that work, and nobody could see.'] } },
  { id: 'dress', hearts: 2, say: ['I sewed wedding clothes for half this village. I still check the seams when they walk by.'], replies: [
    { you: 'Any come undone?', back: ['laugh: Only the grooms.'] },
    { you: 'Did you sew your own?', back: ['soft: The night before, by candle. There’s a stitch in it that’s pure panic.'] }],
    next: { say: ['I kept a scrap from each one. They’re all in one quilt now. The whole village, holding on at the edges.'], replies: [ { you: 'Could I see it?', back: ['happy: You may sleep under it, the first cold night. It snores a little. That’ll be Daikichi’s corner.'] }, { you: 'Is there room for more?', back: ['soft: There’s one side I never hemmed. I left it open on purpose.'] }] } },
  { id: 'tired', hearts: 3, say: ['soft: You look tired, little one. Not sleepy. Tired. There’s a difference.'], replies: [
    { you: 'I’m all right', back: ['Mm. You said that very nicely. Sit down anyway.'] },
    { you: 'A little', back: ['soft: Then today you only do the small things. The big ones will wait for you. They’re slow.'] },
    { act: 'Lean on the stall', back: ['soft: There we are. Nobody needs you for a minute.'] }] },
  { id: 'glasses-hunt', until: 'blanket', say: ['I’ve been knitting this since spring, and I’ve no idea what it is.', 'It had a sleeve for a while. Then I thought better of the sleeve.', 'laugh: Ishi asked if it was for him. I said it depended on what shape he was by winter.'] },
  { id: 'sota-worm', say: ['Sota brought me a worm this morning. For the seedlings, he said. In his hat.', 'He’d told it I was nice. He introduced us.', 'soft: Well, one has to live up to that. I’ve been very polite to it.'] },
  { id: 'old-square', say: ['This square used to be a field. I remember one goat and a puddle.', 'Then somebody put a bench by the puddle. Then somebody sold a bun to whoever sat on the bench.', 'happy: That’s all a village is, child. A bench and a bun, and it gets out of hand.'] },
  { id: 'thread-red', hearts: 1, say: ['I mended Tanabe’s bag with red thread. He wanted brown, to match.', 'I told him I’d run out of brown. I had nine reels of it.', 'laugh: But look for it when he goes by. You can see him smile at it.'] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'knit', doing: 'knit', say: ['Don’t mind the needles. They go by themselves, I only keep them company.'], replies: [
    { you: 'What are you making?', back: ['Rows. After enough rows it tells me.'] },
    { you: 'Can you do it in the dark?', back: ['laugh: I’ve done it asleep. That one had three armholes. Ishi wore it.'] },
    { act: 'Hold the end of the yarn', back: ['soft: There. Now you’re in it as well. A bit of today, for whoever gets cold.'] }] },
  { id: 'water', doing: 'water', say: ['A little, and slowly. If it runs off the top, you’re only washing the dirt.', 'Ishi waters like a flood in a story. I let him do the paving stones.', 'soft: They come up beautifully, those stones.'] },
  { id: 'doze', doing: 'doze', say: ['surprise: I was not asleep. I was listening with my eyes shut.'], replies: [
    { you: 'What did you hear?', back: ['Somebody snoring. Quite close by. I thought it impolite to mention it.'] },
    { you: 'Sorry I woke you', back: ['Woke me? From what, dear? …Is it still today?'], replies: [
      { you: 'It’s still today', back: ['happy: Good. I had plans for the rest of it.'] },
      { act: 'Straighten her shawl', back: ['soft: You’re a kind child. Now go away for ten minutes.'] }] }] },
]
