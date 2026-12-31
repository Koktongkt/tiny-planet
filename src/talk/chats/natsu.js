// Natsu: nine years old and in charge. Tells stories, counts everything, and would like to be looked after sometimes too.
export default [
  { id: 'counting', say: ['curious: Quick, how many of him can you see?'], replies: [
    { you: 'One', back: ['happy: Good. One’s right. Two is when I get worried.'] },
    { you: 'None!', back: ['surprise: What? …Oh, he’s there. Don’t do that! My stomach fell out!'] },
    { you: 'Who are we counting?', back: ['Momo. It’s always Momo. I count him about a hundred times a day.'] }],
    next: { say: ['Everybody says “keep an eye on him”. So I do. Only, my eye’s getting tired, and it’s just the one.'], replies: [ { you: 'I’ll watch for a minute', back: ['soft: Really? A whole one? …I’m going to look at a cloud. Just a small one.'] }, { you: 'You’re good at it', back: ['happy: I am, aren’t I? I’ve only lost him twice, and one was him hiding.'] }] } },
  { id: 'cloud', after: 'counting', say: ['Did I tell you I looked at a cloud the other day? It was shaped like a sandwich.'], replies: [
    { you: 'What sort?', back: ['laugh: Egg. You could tell by how it sat.'] },
    { you: 'You should have more clouds', back: ['soft: That’s what I think. One a day, like an apple.'] }] },
  { id: 'story-gap', until: 'dark-bit', say: ['I’m making up a story for bedtime, and I’m stuck. There’s a mole. It’s dark. Then what?'], replies: [
    { you: 'It finds a lamp', back: ['happy: Ooh! And it doesn’t know what it is! It thinks it caught a piece of day!'] },
    { you: 'It hears music', back: ['curious: Under the ground? …It’s the roots. It’s the roots humming. That’s so good.'] },
    { you: 'It goes to sleep', back: ['laugh: That’s what I want to happen! To Momo! It never does!'] }],
    next: { say: ['He won’t let me end them, you know. He says “and then?” until I fall asleep first.', 'So nobody’s ever heard the end of any of my stories. Not even me.'] } },
  { id: 'mole-lamp', until: 'dark-bit', after: ['story-gap', 0], say: ['happy: I told him the mole one, with your lamp! He made me do it four times.'], replies: [
    { you: 'What happened next?', back: ['The mole gives the lamp a blanket, so it can sleep. That was Momo’s bit. It’s the best bit.'] },
    { you: 'Four times?', back: ['And I had to do the mole’s voice. I haven’t got a mole’s voice left.'] }] },
  { id: 'mole-music', until: 'dark-bit', after: ['story-gap', 1], say: ['I told him about the roots humming. Now he lies on the floor with his ear down. Everywhere.'], replies: [
    { you: 'Does he hear it?', back: ['soft: He says he does. So I lay down too. And I don’t know… maybe.'] },
    { you: 'Sorry!', back: ['laugh: No, it’s great. He’s never been so easy to find.'] }] },
  { id: 'pockets', say: ['Left pocket’s his. Acorns, string, and half a biscuit he’s saving.', 'Right pocket’s mine. It’s got a hanky in it. For him.', 'laugh: So they’re both his, really. I never noticed till I said it.'] },
  { id: 'soot', say: ['If I tell you what lives under the big tree, will you laugh?'], replies: [
    { you: 'I won’t laugh', back: ['soft: Soot sprites. Little ones. They only move when you blink, so I’m not completely sure.'], replies: [
      { you: 'I’ve seen one too', back: ['surprise: You haven’t! What was it doing? …No, don’t tell me. Did it have the eyes?'] },
      { you: 'How can you tell?', back: ['happy: Things aren’t quite where you left them. Also, one waved.'] }] },
    { you: 'I might', back: ['Then it’s moles. Just moles. …It isn’t moles.'] }] },
  { id: 'big-girl', say: ['Everybody says I’m so grown up. I’m nine.'], replies: [
    { you: 'What would you rather be?', back: ['curious: …Nine? Is that allowed? I’d like to be nine for an afternoon.'] },
    { you: 'You do a lot', back: ['soft: I don’t mind it. I only mind when nobody sees.'] },
    { act: 'Pull a silly face', back: ['laugh: Ha! You can’t do that! You’re the grown-up one!'] }],
    next: { say: ['Sota never gets told he’s grown up. He ate a petal for a dare.'], replies: [ { you: 'Dare you to eat one', back: ['laugh: No! …Which one? The yellow? Are you doing it too?'] }, { you: 'What would you do all afternoon?', back: ['happy: Climb something, and not say “careful” once. Not even in my head.'] }] } },
  { id: 'nine', after: ['big-girl', 0], say: ['happy: I was nine yesterday! For nearly an hour! I ran down the hill and didn’t look back once!'], replies: [
    { you: 'How was it?', back: ['laugh: I fell over at the bottom. It was brilliant. I’ve got a real scab.'] },
    { you: 'And Momo?', back: ['He ran after me. He was counting me, he said. He got to “three, eleven”.'] }] },
  { id: 'rules', say: ['There’s three rules in the woods. Stay where I can see you, don’t lick it, and say thank you to the tree.', 'He’s only broken the one.', 'It tasted like tree, he said. He said thank you after.'] },
  { id: 'kiko-buns', say: ['Kiko always gives Momo the bigger bun. I’ve measured.'], replies: [
    { you: 'That’s not fair', back: ['It’s all right. He can’t finish it. So I get mine, and then the end of his.'], replies: [
      { you: 'So you win', back: ['happy: Every time. Don’t tell him. He thinks he’s sharing.'] },
      { you: 'He is sharing', back: ['soft: …Oh. Yes. I suppose he is, isn’t he.'] }] },
    { you: 'I’ll tell Kiko', back: ['surprise: Don’t you dare! It’s taken me a year to get it working like this!'] }] },
  { id: 'gone-already', period: 'morning', say: ['I woke up, and his bed was empty, and his shoes were still there.', 'He was on the step, waiting for the sun. In his socks. He said it was late.', 'soft: I was going to be cross. Then it came up.'] },
  { id: 'face-tree', period: 'evening', say: ['curious: When the light’s like this, the tree’s got a face. Do you see it? There’s the nose.'], replies: [
    { you: 'It looks kind', back: ['soft: It does, doesn’t it? I say goodnight to it. Quietly, so Momo can say it first.'] },
    { you: 'It looks sleepy', back: ['happy: That’s because it’s been holding everything up all day. I know how it feels.'] },
    { act: 'Wave at the tree', back: ['laugh: Now you’ve got to do it every night. That’s how it starts.'] }] },
  { id: 'wet-porch', weather: ['rain', 'drizzle'], say: ['We’re having a race. That drop’s his, and this one’s mine.', 'His stopped to make friends with another drop. Then they were too fat, and they won.', 'laugh: I’m not even cross. It was a really good race.'] },
  { id: 'dark', until: 'dark-bit', hearts: 2, say: ['soft: Can I tell you something? I don’t like the dark bit between the houses.'], replies: [
    { you: 'What do you do?', back: ['I hold Momo’s hand, and I say, “Don’t be scared.” And then it’s sort of true.'] },
    { you: 'I don’t like it either', back: ['surprise: But you’re big! …So it doesn’t go away? You just walk through it anyway?'] },
    { act: 'Hold out a hand', back: ['soft: …Thanks. It’s not even dark yet. I’m only practising.'] }],
    next: { say: ['Granny Ume says the dark’s just the wood with its eyes shut. I try to think of that.'], replies: [ { you: 'That’s a good one', back: ['happy: She’s got loads. She keeps them with the beans.'] }, { you: 'Then walk softly', back: ['soft: So we don’t wake it. Oh. That’s nicer than being brave.'] }] } },
  { id: 'momo-said', hearts: 1, say: ['Do you know what Momo said when somebody asked what he wants to be? He said “Natsu”.', 'He can’t even say it properly. He says “Nassu”.', 'soft: I went and looked at some leaves for a bit after that.'] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'crown', doing: 'crown', say: ['Under, over, and tuck. Hana showed me. It’s for the king.'], replies: [
    { you: 'Who’s the king?', back: ['laugh: He’s over there with a stick up his sleeve. He’s two, or three. Nobody’s sure.'] },
    { you: 'Make one for yourself', back: ['curious: …Me? I never thought of that. Do sisters get one?'] }] },
  { id: 'whistle', doing: 'whistle', say: ['happy: Did you hear it? It went! It mostly goes “pthhh”!'], replies: [
    { you: 'Teach me', back: ['Thumbs flat, grass in the middle, and blow like it’s soup. Hot soup, not birthday soup.'] },
    { you: 'What’s the song?', back: ['It’s for Momo. It means “come here”. He thinks it means “hide”.'] }] },
  { id: 'yawn', doing: 'yawn', say: ['Haaah… sorry. He was up at five. There was a moth, and it needed saying goodnight to.', 'It wouldn’t say it back. So we waited.', 'soft: I’m not tired. I’m only resting my face.'] },
  { id: 'twirl', doing: 'twirl', say: ['surprise: Ah! You weren’t supposed to see that!'], replies: [
    { you: 'It was lovely', back: ['happy: Really? It’s the dress. If you go fast enough, it turns into a flower.'] },
    { act: 'Do a twirl back', back: ['laugh: Ha! Now neither of us can tell!'] }] },
  // since the walk with the jar (stories/natsu.js): the mole gets to the end now
  { id: 'mole-end', since: ['dark-bit', 4], say: ['happy: The mole’s got a new one, and it’s got an END! He finds a door in the dark, and it’s only his own house, from the back.', 'And his sister says, “Where have you BEEN?” And he says, “Round.” The end.'], replies: [
    { you: 'That’s a good end', back: ['happy: I know! I did three ends last week. You just stop when everybody’s home.'] },
    { you: 'What was he looking for?', back: ['His other shoe. It’s always the other shoe.'] }] },
  { id: 'mole-star', since: ['dark-bit', 4], after: 'mole-end', say: ['I did one where a star’s fallen down a hole. The mole digs it out, and it says thank you, and goes up again.', 'soft: Momo said, “And then?” And I said, “And then it was morning.” And he was asleep!'] },
  { id: 'seven-jars', since: ['dark-bit', 4], period: ['evening', 'night'], say: ['Thirty-one steps. I still count. Only now there’s seven jars, so I get to say hello to them.', 'laugh: Momo says good night to every single one. It takes AGES.'] },
]
