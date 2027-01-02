// Ren: aspiring painter. Shy until it is about looking at something, and then exact, dry and rather brave.
export default [
  { id: 'lake-colour', until: 'twelfth', say: ['curious: What colour would you say the lake is? Don’t think about it. Just say.'], replies: [
    { you: 'Blue', back: ['That’s what everyone says. Then I paint it blue, and it looks like a plate.'] },
    { you: 'Green', back: ['surprise: …It is, isn’t it? Round the edges, where it’s thinking.'] },
    { you: 'It depends', back: ['happy: Thank you. I’ve been trying to explain that to a very small tube of blue.'] }],
    next: { say: ['I’ve found eleven colours in it so far. There’s a twelfth, but it only comes when I’ve put my brushes away.'], replies: [
      { you: 'Leave one brush out', back: ['laugh: As a decoy? …That might actually work.'] },
      { you: 'What’s it like?', back: ['Like the inside of a shell. Then a duck goes through it.'] }] } },
  { id: 'twelfth', until: 'twelfth', after: 'lake-colour', say: ['I saw it again. The twelfth colour. It stayed for about as long as it takes to say “oh”.', 'I didn’t even reach for a brush. I just stood there.', 'soft: So I’ve painted the “oh”.'] },
  { id: 'kiko-hands', say: ['I’ve drawn Kiko’s hands forty times now. She thinks I come for the bread.'], replies: [
    { you: 'Don’t you?', back: ['soft: …I also come for the bread.'] },
    { you: 'You should show her', back: ['surprise: All forty? She’d see that I can’t do thumbs.'] }] },
  { id: 'showed-kiko', after: ['kiko-hands', 1], say: ['I did it. I showed Kiko one of the drawings. She looked at it for a long time.', 'She said, “Is that really how I hold it?” And then she was ever so gentle with the dough, all morning.', 'soft: I might show people things more often.'] },
  { id: 'stay-there', say: ['Could you… no, stay just like that. You did something good with your shoulder.'], replies: [
    { act: 'Freeze', back: ['Not that much. Now you look like a coat stand.'], replies: [
      { you: 'Is this better?', back: ['happy: There. That’s you. You were underneath all the posing.'] },
      { act: 'Be a coat stand', back: ['laugh: All right. “Coat Stand, Trying Not to Laugh.” That’s the title now.'] }] },
    { you: 'What did I do?', back: ['If I tell you, you’ll never do it again. People are like deer.'] }] },
  { id: 'first-line', say: ['The first line’s the worst one. Until you make it, the page could still be anything.', 'So I let something else go first. A teacup ring. A leaf. Once, a bird.', 'laugh: You don’t really choose, with the bird.'] },
  { id: 'green-nose', say: ['I went about all yesterday with green on my nose. Everyone smiled at me. I thought I was just having a good day.'], replies: [
    { you: 'You were, though', back: ['soft: …I was, actually. I said hello to nine people. I never do that.'] },
    { you: 'Nobody told you?', back: ['Ishi did. He said, “Good colour on you.” I thought he meant the fresh air.'] }] },
  { id: 'one-colour', say: ['curious: If you had to paint today, and you only had one colour, which would it be?'], replies: [
    { you: 'Yellow', back: ['Bread and lamps, then. You’d be all right, you know.'] },
    { you: 'Grey', back: ['happy: People are so rude about grey. It’s the one that makes all the others look lovely.'] },
    { you: 'Can I mix it?', back: ['laugh: There was one rule, and you’ve walked straight through it. You’re a painter.'] }] },
  { id: 'nine-browns', after: 'one-colour', say: ['I tried it myself, after I’d asked you. One colour, for a whole day. I picked brown.', 'By supper I could see nine sorts. Four of them were in Daikichi’s stew.'] },
  { id: 'how-much', say: ['Somebody asked me what one of my pictures costs. I said sorry and went home.'], replies: [
    { you: 'What did you want to say?', back: ['“Please take it, before I fix it again.”'], replies: [
      { you: 'Say that next time', back: ['soft: I’ll practise on somebody easy. A tree.'] },
      { you: 'Don’t fix it!', back: ['laugh: I know. I know! It had one good cloud, and then I helped.'] }] },
    { you: 'What does it cost?', back: ['Two weeks, most of a tube of blue, and a sock. I’d run out of rags.'] }] },
  { id: 'upside-down', after: 'how-much', say: ['I swapped a painting for some tea. It’s on Granny Ume’s wall now. An actual wall.', 'She’s hung it upside down. She says the lake’s nicer up there.', 'I went to put it right, and… she’s not wrong.'] },
  { id: 'drawing-sota', say: ['I tried to draw Sota. I’ve got eleven good drawings of where he’d just been.', 'They’re rather nice, if you like grass.'] },
  { id: 'pots', say: ['Hoshino asks me to draw the things he digs up. He wants every crack exactly where it is.'], replies: [
    { you: 'Do you like doing it?', back: ['It’s the only time anyone’s said “no hurry” to me and meant about three hundred years.'] },
    { you: 'Isn’t a pot just a pot?', back: ['Never say that near Hoshino. …No. They look proud, mostly. And a bit surprised to be up.'] }] },
  { id: 'forgiving', period: 'evening', say: ['There’s about four minutes in the evening when the light forgives everything. Roofs. Puddles. Me.', 'I try to be outside for it. I’ve been late for a great many suppers.'] },
  { id: 'is-it-done', stage: 'paint', say: ['Quick, before I touch it again. Is it finished?'], replies: [
    { you: 'It’s finished', back: ['Right. Good. Walk away from it, Ren. …Only, what if that corner was a tiny bit…'], replies: [
      { act: 'Stand in front of it', back: ['laugh: Thank you. That’s the kindest thing anybody’s ever done for a painting.'] },
      { you: 'Leave the corner alone!', back: ['soft: You’re right. It’s breathing. I’ll let it breathe.'] }] },
    { you: 'Not yet', back: ['happy: Oh, good. I didn’t want to go home.'] }] },
  { id: 'gaps', stage: 'sketch', say: ['I’m drawing the gaps today. Not the things. Just what’s in between the things.'], replies: [
    { you: 'What’s in the gaps?', back: ['soft: Mostly where somebody’s about to walk.'] },
    { you: 'Can I see one?', back: ['That corner. No, that corner. That’s the space next to a dog.'] }] },
  { id: 'warm-stall', stage: 'browse', say: ['I’m not choosing. I know what I’m having. I just like standing here while it’s warm.', 'It’s the best light in the village, a bread stall. Everyone who stops goes a bit gold.'] },
  { id: 'six-stars', stage: 'stars', say: ['I’m only drawing six of them. The rest will have to be patient.'], replies: [
    { you: 'Which six?', back: ['The ones that looked at me first. …You know what I mean.'] },
    { act: 'Point at a seventh', back: ['soft: Oh. That one was hiding behind your finger. All right. Seven.'] }] },
  { id: 'rain-sits', stage: 'eaves', say: ['I don’t mind being stuck here. When it rains, the whole village holds still for me.'], replies: [
    { you: 'Don’t you get wet?', back: ['Only the left sleeve. It’s become the rain sleeve.'] },
    { act: 'Listen to it together', back: ['soft: …Hear that? It’s doing the roof in short strokes, and the path in long ones.'] }] },
  { id: 'pencil', hearts: 2, say: ['Can I say something odd? It’s easier to look at people when I’ve got a pencil.'], replies: [
    { you: 'Why’s that?', back: ['Because then I’m allowed. Without it, I’m just somebody tall, staring.'], replies: [
      { you: 'You’re doing fine now', back: ['soft: …I am, aren’t I? I’m only talking. I hadn’t noticed.'] },
      { you: 'Tall people can’t help it', back: ['laugh: We can’t! It’s all just there, over the top of everybody!'] }] },
    { you: 'I hide behind things too', back: ['Do you? What do you use?'], replies: [
      { you: 'My fishing rod', back: ['Oh, that’s a good one. Nobody asks a person with a rod why they’re standing there.'] },
      { you: 'Being busy', back: ['soft: Ah. That’s a heavy one to carry about. You can put it down here, if you like.'] }] }] },
  { id: 'small-dot', hearts: 3, say: ['You’re in one of my pictures, you know. You’re the small dot by the bridge.', 'Nobody else would notice. But it didn’t work until I put you in.'], replies: [
    { you: 'Can I see it?', back: ['soft: When it’s dry. It’s been dry for a month. …All right. Soon.'] },
    { you: 'I’m honoured', back: ['happy: You should be. It’s a very good dot.'] }] },
  { id: 'clean-sheet', since: ['twelfth', 4], say: ['curious: Have you got a photograph for me? I’ve got a clean sheet here, and it’s started staring.'], replies: [
    { you: 'What would you like?', back: ['Something you walked past, and then went back for. Those have always got a reason in them.'], replies: [
      { you: 'What if it’s blurry?', back: ['happy: Even better. Then you were in a hurry and you stopped anyway.'] },
      { you: 'What if it’s only grass?', back: ['soft: Then it’s the grass you picked. There’s rather a lot to choose from, you know.'] }] },
    { you: 'I’ll have a look', back: ['There’s no rush. Paint’s very good at waiting. It’s only bad at stopping.'] }] },
  { id: 'nothing-list', since: ['twelfth', 4], say: ['I did nothing again yesterday. On purpose. I’m getting quite good at it.', 'laugh: I still took a list. But there was only “nothing” on it, and I ticked it off.'] },
  { id: 'empty-pot', since: ['twelfth', 4], hearts: 2, say: ['Tanabe asked me why there’s an empty pot in my box. I said it’s where I keep the twelfth one.'], replies: [
    { you: 'What did he say?', back: ['He looked inside, and he put the lid back on very carefully.', 'soft: I do like him.'] },
    { you: 'But I’ve got the empty pot', back: ['surprise: …So you have. Then I’ve got a second one. I didn’t know you could have two of nothing.'] }] },
]
