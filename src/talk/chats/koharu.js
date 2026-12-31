// Koharu: Mitsuki's daughter. Small, certain and busy. She has rules, a bag shaped like a bee, and an answer for everything.
export default [
  { id: 'rules', until: ['queen', 2], say: ['There are three rules here. One, walk soft. Two, don’t sit on a bee. I forget three.'], replies: [
    { you: 'Is it about running?', back: ['No, running’s rule one again but louder.'] },
    { you: 'Can I make up three?', back: ['curious: …Yes. But it has to be a good one.'], replies: [
      { you: 'Always share snacks', back: ['happy: THAT’S IT! That’s what it was! You already knew!'] },
      { you: 'Say hello to every flower', back: ['That’ll take ages. Okay. You do that side.'] }] }] },
  { id: 'third-rule', after: ['rules', 1], until: ['queen', 2], say: ['I told Mum we’ve got rule three now. She said, “Oh good, we were running low.”', 'I made a sign. It’s mostly a drawing.'] },
  { id: 'age', say: ['I’m the youngest beekeeper in the world. Probably. Mum’s only the second youngest.', 'We haven’t checked everywhere. But who else would it be?'] },
  { id: 'bee-or-fly', say: ['Quick test. If a bee and a butterfly have a race, who wins?'], replies: [
    { you: 'The bee', back: ['Right! Because the butterfly goes like THIS and like THIS, and it forgets there’s a race.'] },
    { you: 'The butterfly', back: ['laugh: Nooo! Have you SEEN them? They can’t even go in a line!'] }] },
  { id: 'daisy-job', say: ['This daisy’s not just for pretty. It’s so the bees know I’m on their side.', 'One sat on it once. For a whole minute. I didn’t even blink. I blinked after.'] },
  { id: 'momo-trade', say: ['Me and Momo do swaps. I gave him a shiny acorn, and he gave me a rock.'], replies: [
    { you: 'Is that a fair swap?', back: ['It’s a really good rock. It’s got a stripe. He didn’t see the stripe, and I felt bad, so I told him.'], replies: [
      { you: 'That was honest of you', back: ['happy: And he said I could keep it! So it was a free stripe!'] },
      { you: 'What did he do?', back: ['He licked it. Then he gave it back. So now it’s mine AND it’s clean.'] }] },
    { you: 'What did he do with the acorn?', back: ['He put it to bed. I don’t know. He’s only little.'] }] },
  { id: 'taller', say: ['I’m measuring myself on that yellow flower. Yesterday I was up to the leaf.'], replies: [
    { you: 'And today?', back: ['surprise: The flower CHEATED. It grew too!'] },
    { act: 'Stand next to her', back: ['laugh: You’re up to the sky. That doesn’t count. Get smaller.'] }],
    next: { say: ['What else doesn’t grow? I need something that stays still.'], replies: [
      { you: 'A fence post', back: ['happy: Ooh. A post never cheats. I’m going to ask it.'] },
      { you: 'Your mum', back: ['Good idea. I’ll do it when she’s asleep. She moves about too much.'] }] } },
  { id: 'measured', after: 'taller', say: ['I measured on something that doesn’t grow, like you said. I’m up to the second nail.', 'happy: And I’ve had two breakfasts since, so I’m probably past it.'] },
  { id: 'queen', until: 'queen', say: ['There’s a queen in there. In the hive. She never comes out, and nobody’s allowed to say it’s boring.', 'I wrote her a letter. I posted it in the little door. She hasn’t said anything yet, but it got quite loud.'] },
  { id: 'yui', say: ['Yui’s the best at snails. I’m the best at bees. So we’re both the best, and nobody has to cry.', 'We had to work that out. It took all of a Sunday.'] },
  { id: 'bee-friend', stage: 'bee', say: ['See that one? No. THAT one. She’s my favourite. She’s got a fluffier back.'], replies: [
    { you: 'What’s her name?', back: ['Bee.'], replies: [
      { you: 'And that one?', back: ['Also Bee. It’s a big family.'] },
      { you: 'It suits her', back: ['happy: I know! It suited all of them!'] }] },
    { you: 'I’ve lost her', back: ['That’s okay. Look at a flower and wait. They’ve only got one job.'] }] },
  { id: 'sneak', stage: 'flowers', say: ['Shhh. If you go really low, you can see under all the flowers. It’s like a town.', 'There’s a beetle down there who’s definitely the mayor.'] },
  { id: 'swing', stage: 'bench', say: ['Sit here! No, there. This bit’s for my legs. They need room to go.'], replies: [
    { you: 'How high can they go?', back: ['laugh: Watch! …That was only a small one. The big one took my boot off.'] },
    { act: 'Swing yours too', back: ['happy: Yes! Now we’re both going somewhere and nobody’s moving!'] }] },
  { id: 'square', stage: 'market', say: ['Mum goes to the shop bit, and I go to the Momo bit. We meet up at the end.'], replies: [
    { you: 'What do you two play?', back: ['Jumping. It hasn’t got any rules yet. We just jump, and then we’re finished.'] },
    { you: 'Is it a long walk?', back: ['It’s a hundred and I-lost-count steps. I’m going to do it again on the way back.'] }] },
  { id: 'dog', stage: 'pip', say: ['He sniffed a flower and a bee came OUT, and they both said sorry.', 'I saw it. I’m a witness.'] },
  { id: 'dew', period: 'morning', say: ['The flowers all have their own drink in the morning. A little one, in the middle. You can see yourself upside down in it.', 'I looked in nine, and I was upside down in every single one.'] },
  { id: 'bedtime', period: ['evening', 'night'], say: ['The bees have gone to bed, and I have to go when they go. That’s the deal.'], replies: [
    { you: 'That’s early', back: ['I KNOW. I said I’d like to be an owl, and Mum said not on a bee farm.'] },
    { you: 'Sleep well, bees', back: ['soft: They heard you. They went mmmmmm.'] }] },
  // since the queen answered (stories/koharu.js), and since the brave button went to her sister (stories/aiko.js)
  { id: 'rule-from-queen', since: ['queen', 4], say: ['happy: Have you read the gate? That’s rule three. It’s from the QUEEN.', 'Tanabe read it out loud, and then he wiped his feet. In a FIELD.'] },
  { id: 'two-queens', since: ['queen', 4], say: ['curious: Do you think the two queens ever fall out?'], replies: [
    { you: 'They take turns', back: ['happy: That’s what I said! One does the mornings, and the one with your sort of writing does nights.'] },
    { you: 'Only about toast', back: ['laugh: Me and Mum fell out about toast! It was the last bit. So we cut it, and then there were two.'] }] },
  { id: 'cousin', doing: 'finds', since: ['button', 2], say: ['happy: I’ve got a new button! It hasn’t got a star. So it’s not a sister. It’s a cousin.'], replies: [
    { you: 'Whose is it?', back: ['Nobody knows yet. I’m asking everybody. I’m really good at buttons now.'] },
    { you: 'Do you miss the old one?', back: ['soft: A bit. But she’s got her sister. And she writes to me. I do the writing.'] }] },
  // while a moment plays
  { id: 'beedance', doing: 'beedance', say: ['Left, left, wiggle! Left, left, wiggle! That means “flowers by the gate, bring a friend”!'], replies: [
    { act: 'Left, left, wiggle', back: ['laugh: You said “cheese by the pond”! Nobody’s going to come to THAT!'], replies: [
      { you: 'I’d come', back: ['happy: Okay. Me too. Let’s dance it again, then.'] },
      { you: 'Teach me properly', back: ['It’s all in the bottom. Mum says that’s true for real bees as well.'] }] },
    { you: 'What’s “come and have tea”?', back: ['That’s left, left, wiggle, SIP. I just made it up, but it’s real now.'] }] },
  { id: 'finds', doing: 'finds', until: ['button', 2], say: ['happy: These are from my bee bag. An acorn, a button and the best feather. You can look with your eyes.'], replies: [
    { you: 'Which is the best one?', back: ['The feather’s the best, but the button’s the BRAVEST. It lived in the mud for ages.'] },
    { you: 'Whose button was it?', back: ['Nobody knows. I ask everybody. Masaru checked his whole coat, and he’s got all of his.'] }] },
  { id: 'sticky', doing: 'sticky', say: ['I was only helping with the honey. Now I’ve got petals, and I can’t put them DOWN.', 'I shake this hand and it goes on that one. I shake that hand and it goes on my nose.'] },
  { id: 'beesuit', doing: 'beesuit', say: ['laugh: Bzzz! Bzzz-bzz! That’s bee for “hello”! I can’t stop, I’m working!'], replies: [
    { you: 'Bzzz?', back: ['surprise: That’s RUDE! …No it isn’t. I’m joking. That’s bee for “joking”.'], replies: [
      { act: 'Flap your arms', back: ['happy: You’re hired! You can do the flowers by the path!'] },
      { you: 'Are the bees fooled?', back: ['Two of them followed me round the whole garden. So yes. I’m their boss.'] }] },
    { you: 'Who made your wings?', back: ['Me! They’re just leaves and string. Mum did the knots, because I couldn’t see my own back.'] }] },
]
