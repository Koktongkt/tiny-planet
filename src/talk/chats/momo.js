// Momo: very small. Two or three words at a time, all of them important. The world is new and mostly acorns.
export default [
  { id: 'rock', until: 'goro', say: ['curious: Wanna see my rock?'], replies: [
    { you: 'Yes please', back: ['happy: Look! It’s warm! …It was in my shoe.'] },
    { you: 'What’s its name?', back: ['Rock. …No. Goro.'] },
    { act: 'Crouch down to look', back: ['soft: You can hold him. Two hands. He’s shy.'] }],
    next: { say: ['He’s a baby. When he’s big, he’s a mountain.'], replies: [ { you: 'How long will that take?', back: ['Tomorrow. …Or after nap.'] }, { you: 'What does he eat?', back: ['laugh: Nothing! He’s a rock!'] }] } },
  { id: 'goro', after: ['rock', 1], until: 'goro', say: ['sad: Goro’s gone. I put him down with the other rocks.'], replies: [
    { you: 'Oh no. Which one is he?', back: ['curious: …All of them. Maybe.'] },
    { you: 'He’s with his family', back: ['surprise: Oh! …Bye, Goro! Be good!'] }] },
  { id: 'mountain', after: ['rock', 0], until: 'goro', say: ['The rock’s bigger today. I measured him. With my hand.'], replies: [
    { you: 'How big is he?', back: ['happy: One hand! And yesterday, one hand!'] },
    { you: 'He’s doing well', back: ['soft: It’s ’cause I sing to him.'] }] },
  { id: 'acorn-count', say: ['One acorn. Two acorn. Eleven. Four. Lots.', 'happy: I got LOTS.', 'You can have one. …Not that one. …Not that one.'] },
  { id: 'up', say: ['Why are you so high up?'], replies: [
    { you: 'I ate my dinner', back: ['curious: All of it? …Even the green?'], replies: [
      { you: 'Even the green', back: ['surprise: Whoa.'] },
      { you: 'I left a bit', back: ['laugh: Me too! That’s why I’ve got short legs!'] }] },
    { act: 'Crouch down', back: ['happy: Hi! Now you’re the right size!'] },
    { you: 'Why are you so low down?', back: ['That’s where the acorns are.'] }] },
  { id: 'knock', say: ['Knock knock.'], replies: [
    { you: 'Who’s there?', back: ['Momo!'], replies: [
      { you: 'Momo who?', back: ['curious: …Me. It’s me. I’m right here.'] },
      { you: 'Come in!', back: ['happy: Okay! …I’m in! Hi!'] }] },
    { act: 'Pretend to open a door', back: ['laugh: It’s me! You didn’t know! You didn’t know it was me!'] }] },
  { id: 'knock-again', after: 'knock', say: ['Knock knock. It’s a different one.'], replies: [
    { you: 'Who’s there?', back: ['laugh: Momo! AGAIN!'] },
    { you: 'Is it Momo?', back: ['surprise: How do you KNOW?'] }] },
  { id: 'natsu-big', say: ['Natsu’s very big. She’s this many. She can reach the door.', 'She’s not scared of anything. She said so, and she held my hand really tight.'] },
  { id: 'secret', say: ['soft: I’ve got a secret.'], replies: [
    { you: 'What is it?', back: ['soft: …Acorn.'] },
    { you: 'Don’t tell anyone', back: ['Okay. …It’s in my hat.'] },
    { act: 'Lean in close', back: ['soft: Psst psst psst. …That’s it. That’s the secret.'] }],
    next: { say: ['Now you’ve got one. Say one!'], replies: [ { you: 'I like the moon', back: ['happy: Me too! It’s following me!'] }, { you: 'I’m hiding a snack', back: ['surprise: WHERE?'] }] } },
  { id: 'moon', after: 'secret', say: ['happy: I didn’t tell your secret! I told Natsu. And the baker. And a duck.'], replies: [
    { you: 'What did the duck say?', back: ['“Wak.” …He won’t tell.'] },
    { you: 'Momo!', back: ['laugh: That’s me!'] }] },
  { id: 'hat', say: ['This hat’s an acorn. I’m an acorn. If you plant me, I go up.', 'I tried it. I stood in the hole. Natsu watered me.', 'sad: I only got wet.'] },
  { id: 'bee', say: ['A bee sat on me. Right here. I said, “Hello, bee.”', 'It said bzz. So I said bzz.', 'happy: I can talk bee now.'] },
  { id: 'sun-up', period: 'morning', say: ['I waked up the sun! I did it! I said, “Sun! UP!”'], replies: [
    { you: 'Well done', back: ['happy: Tomorrow, I do it again. It’s my job.'] },
    { you: 'Thank you, Momo', back: ['soft: You’re welcome. It was heavy.'] }] },
  { id: 'not-tired', period: ['evening', 'night'], say: ['I’m not tired. My eyes are tired. I’m not.'], replies: [
    { you: 'Shall we ask your eyes?', back: ['Eyes, are you… haaah. …They said no.'] },
    { you: 'I’m a bit tired', back: ['soft: You can go to bed. I’ll look after the outside.'] }] },
  { id: 'puddle', weather: ['rain', 'drizzle'], say: ['happy: The sky’s having a bath!'], replies: [
    { you: 'Did it use soap?', back: ['surprise: There’s no bubbles! …It’s still DIRTY!'] },
    { act: 'Hold out a hand to the rain', back: ['laugh: Now you’re clean!'] }] },
  { id: 'snail', stage: ['bug', 'acorn', 'balance'], say: ['Shhh. Snail.', 'He’s going there. He’s been going there ALL day.', 'soft: Go, snail.'] },
  { id: 'give', hearts: 2, say: ['Close your eyes. Hands out. …Don’t look!'], replies: [
    { act: 'Close your eyes', back: ['happy: Boo! …It’s a hand! It’s my hand! I gave you my hand!'] },
    { you: 'Is it an acorn?', back: ['sad: …How do you always know?'] }],
    next: { say: ['soft: You’re my friend. You and Natsu and Goro.'], replies: [ { you: 'Goro the rock?', back: ['He’s the oldest.'] }, { you: 'You’re my friend too', back: ['happy: I KNOW!'] }] } },
  // since Goro came home (stories/momo.js)
  { id: 'goro-nap', since: ['goro', 4], say: ['soft: Shhh. Goro’s having a nap. He’s a rock, so you can’t see it.', 'I can see it.'] },
  { id: 'auntie-flat', since: ['goro', 4], say: ['Auntie Flat’s at the sea. She’s got a view. Kenta said.'], replies: [
    { you: 'Does she like it?', back: ['happy: She’s flat. So she can see ALL of it.'] },
    { you: 'Do you miss her?', back: ['soft: She’s got Kenta. Kenta’s very loud. So she’s not lonely.'] }] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'mask', doing: 'mask', say: ['Rrraaah! I’m not Momo! I’m a LEAF!'], replies: [
    { you: 'Help! A leaf!', back: ['laugh: It’s okay! It’s me! It’s Momo inside!'] },
    { you: 'Have you seen Momo?', back: ['curious: …No. He went home. Rah.'] }] },
  { id: 'umbrella', doing: 'umbrella', say: ['This is my roof.', 'happy: You can come in! …You don’t fit. Your feet can come in.'] },
  { id: 'tower', doing: 'tower', say: ['Shhh. Don’t breathe. It’s nearly a castle.'], replies: [
    { act: 'Hold your breath', back: ['soft: …Okay. You can do one breath. A little one.'] },
    { you: 'Who lives in it?', back: ['The acorn. He’s the king. He falls off a lot.'] }] },
  { id: 'friend', doing: 'friend', say: ['soft: Don’t move. There’s somebody on my hat.', 'He thinks I’m a tree.', 'soft: …I’m being such a good tree.'] },
  // since Natsu knows who is holding whose hand (stories/natsu.js)
  { id: 'tight', since: ['dark-bit', 4], say: ['Natsu’s only a BIT scared now. So I only hold a bit tight.', 'soft: There’s seven moons on the path. I did all the good nights.'] },
]
