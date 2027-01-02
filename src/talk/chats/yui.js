// Yui: small, slow and exact. Watches one thing for a long time and tells you what it did. Papa ties the second loop.
export default [
  { id: 'ring', say: ['If you drop one little stone, the ring goes all the way to the edge. And then it comes back to see who did it.'], replies: [
    { you: 'Does it find you?', back: ['Every time. I say sorry. Then I do another one.'] },
    { you: 'Can I drop one?', back: ['Only a little one. Big ones shout.'] }] },
  { id: 'leaf-alone', say: ['There’s a leaf that got planted by itself. Mama says it was an accident. I don’t think it was.'], replies: [
    { you: 'What do you think?', back: ['I think it wanted to see everybody.'], replies: [
      { you: 'Is it lonely?', back: ['It’s got the water. And there’s one upside down underneath it. So that’s two.'] },
      { you: 'It’s got a good view', back: ['happy: That’s what I said! It’s the lookout.'] }] },
    { you: 'Poor little leaf', back: ['It’s not poor. It’s got the most room of anybody.'] }] },
  { id: 'lookout', after: 'leaf-alone', say: ['The leaf that’s by itself has got a drop on it now. Right on the end.', 'I waited for it to fall off. It didn’t. Then I blinked, and it did.'] },
  { id: 'koharu', say: ['Koharu’s the best at bees and I’m the best at snails.', 'So if we find a bee on a snail, we’ll have to ask both of us.'] },
  { id: 'big-water', until: 'petal', say: ['Where does the water go when it’s been in the last paddy?'], replies: [
    { you: 'To the lake, I think', back: ['Then Jiro’s fish are swimming in our puddle.'] },
    { you: 'Round to the top again', back: ['surprise: By itself? Up the HILL? …It must do it at night.'] }],
    next: { say: ['I put a petal in to find out. It went under the gate and it didn’t say goodbye. Would you have run after it?'], replies: [
      { you: 'Yes, all the way', back: ['Mama says not past the big stone. So I waved till I couldn’t see it, and then a bit more.'] },
      { you: 'I’d let it go', back: ['soft: I did that too. It looked like it knew the way.'] }] } },
  { id: 'petal-back', until: 'petal', after: 'big-water', say: ['There was a petal in the top paddy today. The same pink.', 'I’m not saying it’s mine. I’m just saying hello to it.'] },
  { id: 'quiet-game', say: ['Do you want to play the quiet game? You sit, and the first one to hear something new wins.'], replies: [
    { act: 'Sit and listen', back: ['…', 'I heard your sleeve. I win.'], replies: [
      { you: 'I heard you win', back: ['laugh: That doesn’t count! That was after!'] },
      { you: 'Again?', back: ['…A bird, but it was walking. You can hear their toes. Two to me.'] }] },
    { you: 'I’m not very good at it', back: ['Kenta isn’t either. He lasted one. He said, “Is it still going?”'] }] },
  { id: 'papa-boots', say: ['Papa’s boots are so big that I can stand in one with both feet. It’s like a very small house.', 'It smells of field in there. You get used to it.'] },
  { id: 'numbers', say: ['I can count to a hundred, but I skip fifty-seven.'], replies: [
    { you: 'What’s wrong with it?', back: ['Nothing. It just always looks busy.'] },
    { you: 'I’ll keep it for you', back: ['surprise: Will you? Thank you. Don’t put it near fifty-six. They’ve had enough of each other.'] }] },
  { id: 'fiftyseven', after: ['numbers', 1], say: ['Have you still got fifty-seven? Is it all right?', 'You don’t have to show me. I just wanted to ask.'] },
  { id: 'wait-ripple', stage: 'yuiRipple', say: ['Wait. Wait. It isn’t finished.', '…There. NOW it’s finished. Most people go home before that bit.'] },
  { id: 'scoot', stage: 'sit', say: ['I scooted over. That’s your bit. It’s still warm.'], replies: [
    { act: 'Sit next to her', back: ['happy: If we lean back we can see the roof upside down. There’s a spider who lives up there and she’s very tidy.'] },
    { you: 'Are you sure there’s room?', back: ['I measured it with my hands. It’s you-shaped.'] }] },
  { id: 'dew', period: 'morning', say: ['In the morning every single leaf has got its own drop.', 'I tried to count them, and then the sun came and ate them all.'] },
  { id: 'frog-names', period: ['evening', 'night'], say: ['Listen. That one’s Low. That one’s Lower. And the one over there’s called Beep.'], replies: [
    { you: 'Who’s the loudest?', back: ['Beep. She’s this big. She’s got a lot to say, and only one word.'] },
    { act: 'Say “beep”', back: ['surprise: Shh! …She stopped. She’s thinking about it.', 'laugh: She did it back! You’re in!'] }] },
  { id: 'rain-rings', weather: ['rain', 'drizzle'], say: ['When it rains it does ALL the rings. I don’t have to do any.', 'I just stand here and I’m in charge of it.'] },
  { id: 'wave-cart', until: ['petal', 3], period: ['evening', 'night'], say: ['When Mama takes the cart, I wave at the back of it. The back’s the last part to go.'], replies: [
    { you: 'Does she wave back?', back: ['She can’t, she’s pushing. She sings louder instead. That’s a wave with your mouth.'] },
    { you: 'Do you miss her?', back: ['Only the first bit. Then Papa makes a face like a radish.'] }] },
  { id: 'second-loop', hearts: 2, say: ['I can do the second loop. I’ve been able to for ages.'], replies: [
    { you: 'Does your papa know?', back: ['soft: No. He likes doing it. His whole face goes slow.'], replies: [
      { you: 'That’s kind of you', back: ['It’s not kind. It’s just the best bit, and I want to watch.'] },
      { you: 'I won’t tell him', back: ['happy: Good. If he asks, I’m still working on it.'] }] },
    { you: 'Show me one day?', back: ['Over, round, under, and pull. Oh! I’ve told you now. You’d better forget the “under”.'] }] },
  { id: 'snail-secret', hearts: 3, say: ['This is a secret. If I’m sad I go and look at the lookout leaf. It doesn’t do anything. It’s just there both times.'], replies: [
    { you: 'I’d like to be like that', back: ['soft: You are a bit. You keep coming back.'] },
    { act: 'Hold out your hand', back: ['soft: …Your hand’s cold. It’s all right. I’ve got a warm one.'] }] },
  { id: 'fronts', since: ['petal', 4], say: ['I do fronts now. Backs are only people going. Fronts have got the face on.'], replies: [
    { you: 'What’s the best front?', back: ['The cart. It’s got Mama behind it, so it’s two fronts.'], replies: [
      { you: 'What about the scarecrow?', back: ['curious: I don’t know which one’s his front. I wave at both, to be safe.'] },
      { act: 'Turn round slowly', back: ['laugh: No, that’s your back. Keep going. There! Hello!'] }] },
    { you: 'Don’t you miss the backs?', back: ['soft: A bit. I give them a little one. Just with my fingers.'] }] },
  { id: 'forty-two', since: ['petal', 4], say: ['There’s forty-two of them going round, with yours. They do the hill in the night, and nobody sees.', 'I’ve told them they don’t have to hurry. They weren’t.'] },
  { id: 'big-stone', since: ['petal', 4], say: ['I asked Mama if I can go past the big stone when I’m seven. She said, “We’ll see.” That’s further than “no”.'], replies: [
    { you: 'What’s past it?', back: ['The boring bits. You’ve seen them. I’m saving up for them.'] },
    { you: 'I’ll come with you', back: ['happy: You can show me where the snail was. He’ll still be there. He only left in the spring.'] }] },
  // while a moment plays
  { id: 'snail', doing: 'snail', say: ['He’s going all the way to the edge. He started when you were still over there.'], replies: [
    { you: 'What’s at the edge?', back: ['The other side. He doesn’t know there’s an other side. Don’t tell him, it’s a surprise.'] },
    { you: 'What’s his name?', back: ['He hasn’t said. I don’t think he’s in a hurry about that either.'] }] },
  { id: 'cradle', doing: 'cradle', say: ['It was a bridge. Now it’s a fence. If you put your fingers in there it’s a star, but I haven’t got any more fingers.'], replies: [
    { act: 'Pinch the middle', back: ['surprise: Now lift! Slowly, slowly…', 'laugh: You made it into spaghetti. That’s all right. It’s good spaghetti.'], replies: [
      { you: 'Let me try again', back: ['All right. The trick is that you have to think of a star before your fingers do.'] },
      { you: 'I meant to do that', back: ['laugh: Papa says that too.'] }] },
    { you: 'Who taught you that?', back: ['Mama did the bridge. Koharu did the fence. The star I found by dropping it.'] }] },
  { id: 'hat', doing: 'hat', say: ['happy: Hello. I’m Papa. The rice is looking very… rice, today.', 'Mind the gate. It’s running fast.'], replies: [
    { you: 'Good morning, Tetsuo', back: ['laugh: Hm. Yes. Morning. …He really does say it like that!'] },
    { you: 'Can you see out of it?', back: ['I can see my shoes. My shoes are fine.'] }] },
  { id: 'choir', doing: 'choir', say: ['Shh. We’re just before the big bit.', 'That one on the left comes in early every time. I give her a look. She knows.'], replies: [
    { act: 'Clap very quietly', back: ['happy: They like that. The middle one’s gone all puffy.'] },
    { you: 'What’s the song called?', back: ['It’s called Mud. They wrote it themselves.'], replies: [
      { you: 'It’s beautiful', back: ['soft: It’s about where they live.'] },
      { you: 'Does it have words?', back: ['One. They use it really well.'] }] }] },
]
