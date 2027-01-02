// Sachi: plants, sings, pushes the rice cart to the square. Cheerful all the way through, and gently wicked about Tetsuo.
export default [
  { id: 'song-order', say: ['I sing to them in order. The back row first, because nobody ever sees the back row.'], replies: [
    { you: 'Can they tell?', back: ['Well, the back row’s the tallest. I’m not saying it’s the song.', 'laugh: I’m not saying it isn’t, either.'] },
    { you: 'What do you sing?', back: ['Whatever’s in my head. This week it’s mostly about soup.'] }] },
  { id: 'soup-song', until: 'song', after: ['song-order', 1], say: ['laugh: The soup song’s got out. Daikichi was humming it over his pot yesterday.', 'I had to sing the second half to him. He said it needed more ginger.'] },
  { id: 'cart', say: ['Do you know what I like about the cart? Going in, it’s heavy, and everybody helps with their eyes.', 'Coming home, it’s empty, and it rattles like it’s telling a joke.'] },
  { id: 'tetsuo-talk', say: ['Tetsuo said eleven words at breakfast. I counted. It’s nearly a speech.', '“There’s a duck in the yard. It knows what it did.”', 'laugh: And he wouldn’t tell me! He just looked at it. And it looked at the floor.'] },
  { id: 'duck', after: 'tetsuo-talk', say: ['The duck came back. Tetsuo nodded at it. It nodded at him.', 'Whatever it was, I think it’s settled.'] },
  { id: 'green', say: ['My favourite green’s the one it only is for a day, just after it’s planted. I call it Hello Green. What would you call that one there?'], replies: [
    { you: 'Frog’s Elbow', back: ['laugh: Frog’s Elbow! That’s it. That’s what it is now. I’m telling Yui.'] },
    { you: 'Monday Green', back: ['Oh, poor thing. No, you’re right, though. Look at it. That’s Monday all over.'] }] },
  { id: 'forty-greens', say: ['Sit here till supper and you’ll see twenty greens. I got to forty once, and then I started naming them.', 'happy: Tetsuo says there’s one. He says it’s “green”.'] },
  { id: 'named-green', after: 'green', say: ['I’ve been using your name for that green all day. “Tetsuo, bring me the basket, it’s by the…” and he went straight to it.', 'He never said a word. He just knew.'] },
  { id: 'knees', say: ['My knees have been wet since spring. I don’t think of them as knees any more. They’re more of a pond.', 'laugh: A frog applied. I said we’re full.'] },
  { id: 'kiko-trade', say: ['Kiko never lets me pay for bread and I never let her pay for rice.', 'So we stand there pushing things at each other over the counter like two crabs.'] },
  { id: 'fuku-hem', say: ['Grandma Fuku looked at my hem and said, “That was sewn by somebody in a hurry.”', 'It was sewn by me on the back of a moving cart. I didn’t tell her that. I think she knew what road we were on.'] },
  { id: 'nursery', stage: 'pullSeedlings', say: ['Goodness, you’re all holding hands down there. Come on. One at a time. You’ll be next to each other again by lunch.'], replies: [
    { you: 'Do they like moving?', back: ['Would you? But they sulk for a day, and then they’re twice as big.'] },
    { act: 'Say hello to them', back: ['happy: Oh, now they’ll be impossible. They love a visitor.'] }] },
  { id: 'planting', stage: 'plant', say: ['Three in a pinch, and a thumb’s depth. My mother said, “Tuck them in, don’t bury them.”', 'I still hear her every time. Three in a pinch. Tuck them in.'] },
  { id: 'home-bench', stage: 'rest', say: ['This is the best bit of the farm, and it’s a plank. He sanded it for a week.', 'laugh: Swing your feet if you like. Tetsuo won’t. He says it’s bad for the plank.'] },
  { id: 'morning-voice', period: 'morning', say: ['The first song of the day always comes out like a gate.', 'You have to sing the gate out before you get to the bird.'] },
  { id: 'evening-wash', period: ['evening', 'night'], say: ['There’s a moment when you’ve washed one foot and not the other, and you’re two different people.', 'The muddy one’s the real me. The clean one’s just visiting. The muddy one’s got better songs, too.'] },
  { id: 'rain-song', weather: ['rain', 'drizzle'], say: ['I don’t sing when it rains. It’d be rude.', 'It’s got its own song on and it doesn’t come round every day.'] },
  { id: 'tetsuo-hums', until: 'song', hearts: 2, say: ['Can I tell you something? If I stop in the middle of a song, he carries on. Just one line. Then he notices.', 'He coughs. He looks at a gate. “That one’s running fast,” he says.'], replies: [
    { you: 'Do you tease him?', back: ['soft: Never. If I did he’d stop. It’s my favourite part of the song.'] },
    { you: 'Is the gate running fast?', back: ['laugh: Not once! In fifteen years!'] }] },
  { id: 'duet', until: 'song', after: 'tetsuo-hums', say: ['soft: I stopped in the middle again today. He did two lines.', 'I had to pretend I’d lost a sandal.'] },
  { id: 'yui-tall', hearts: 3, say: ['There’s a mark on the hut post for every year Yui’s grown. She stands so straight for it that she cheats by an inch.'], replies: [
    { you: 'Do you let her?', back: ['soft: Of course. An inch of trying’s still an inch.'] },
    { you: 'Is there one for you?', back: ['laugh: Tetsuo did mine for a joke. I’ve gone down. It’s the mud. I’m being planted.'] }] },
  { id: 'open-door', since: ['song', 4], say: ['soft: I sing right up to the hole, and then I find something to look at. A bucket. My foot.', 'happy: And in he comes. He thinks I’ve just stopped for breath.', 'laugh: He told me I ought to see somebody about my breathing.'] },
  { id: 'gate-verse', since: ['song', 4], say: ['There’s a new song on the way. It’s about a gate that runs too fast.', 'laugh: I’ve left a hole in every verse. I’m not saying why. He’s been round that gate six times this morning.'] },
  { id: 'both-arms', since: ['boot', 4], say: ['I wave at the scarecrow every time I pass now. You have to. He’s got family.', 'laugh: And he’s always waving back. It’s how he’s built! I’d only never thought of it as manners.'] },
  // while a moment plays
  { id: 'sing', doing: 'sing', say: ['Oh, hello! Don’t mind us, we’re on the second verse. This one’s shy, so I’m doing the high part.'], replies: [
    { act: 'Hum along', back: ['happy: You’ve got it! Did you see that? It stood up. It did, a tiny bit.'] },
    { act: 'Hum louder', back: ['laugh: Shh, shh, you’ll wake the turnips!'] },
    { you: 'What’s it about?', back: ['Being small, and having excellent roots.'] }] },
  { id: 'weave', doing: 'weave', say: ['Over one, under one, and pull it snug. If you talk to somebody nice while you do it, the basket comes out rounder.', 'happy: Stay a bit. This one’s going to be a very good shape.'] },
  { id: 'weed', doing: 'weed', say: ['laugh: Oh! Oh, it let go! I was pulling as hard as I could, and it just… changed its mind!'], replies: [
    { you: 'Are you all right?', back: ['I’m wearing half the paddy, and I’ve never been better. Look at the ROOTS on it!'] },
    { act: 'Clap', back: ['laugh: Thank you, thank you. We’ve been rehearsing since Tuesday.'] }] },
  { id: 'ducklings', doing: 'ducklings', say: ['Don’t look now, but I’ve been followed. All the way from the top gate.'], replies: [
    { you: 'Who do they think you are?', back: ['Their mother, or a very big snack. They haven’t agreed on it yet.'] },
    { act: 'Crouch down slowly', back: ['soft: There. See the little one at the end? Always late. Always in the biggest hurry.', 'laugh: I call it Kenta.'] }] },
]
