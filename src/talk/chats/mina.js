// Mina: a sailor in everything but the sailing. Watches the horizon, keeps lists of places, minds Kenta without saying so.
export default [
  { id: 'list', until: ['buoy', 5], say: ['I keep a list of places I’m going to see. Do you want to hear the top one?'], replies: [
    { you: 'Yes, please', back: ['The other side of this planet. It’s about twenty minutes’ walk. I’m saving it.'] },
    { you: 'Let me guess: an island', back: ['happy: With one tree. And somebody already sitting under it, who says “oh good, you’re here”.'] }],
    next: { say: ['What would be on yours?'], replies: [ { you: 'Somewhere with snow', back: ['curious: Snow! On the sea it must just… go. Imagine being the last flake to land.'] }, { you: 'Right here', back: ['soft: Hm. I’ve never put here on the list. I suppose I skipped a line.'] }, { you: 'Wherever you’re sailing', back: ['happy: Then I’ll need a bigger boat. I’ll need a boat.'] }] } },
  { id: 'skipped-line', until: 'buoy', after: 'list', say: ['I’ve added something to the list. It’s number four. It’s just called “Tuesday, the pier, no wind”.', 'I ticked it off, too. It felt like cheating, and then it didn’t.'] },
  { id: 'wave-count', say: ['Every seventh wave’s the big one. Everybody says so. I’ve counted.'], replies: [
    { you: 'Is it true?', back: ['No. It’s the fifth, and then the ninth, and then it’s whichever one gets your socks.'] },
    { you: 'Let’s count together', back: ['One. Two. Was that two, or the end of one? …This is why it took me a week.'] }] },
  { id: 'left-shoe', say: ['There’s a rule at sea. You mustn’t whistle, and you mustn’t say the name of a certain vegetable.'], replies: [
    { you: 'Which vegetable?', back: ['laugh: Nice try! I’ve got it written down inside my shoe, in case I ever need to not say it.'], replies: [ { you: 'Is it turnip?', back: ['surprise: Shh! …It isn’t. But let’s not go through them one by one.'] }, { you: 'Why a vegetable?', back: ['I think a cook made it up. I think he’d just had enough of peeling them.'] }] },
    { act: 'Whistle', back: ['surprise: No! Now you have to turn round three times and pat something wooden. I don’t make the rules.'] }] },
  { id: 'cabbage', after: ['left-shoe', 0], say: ['I looked inside my shoe. About the vegetable. It’s rubbed off.', 'laugh: So now I can’t say any of them. I had to point at my lunch.'] },
  { id: 'captain', say: ['curious: If you had a ship, what would you be? Captain? Everyone says captain.'], replies: [
    { you: 'Captain, of course', back: ['Aye. Then you’d have to go to bed last and be right all the time. Good luck.'] },
    { you: 'The cook', back: ['happy: The most important one! Nobody ever mutinied after pudding.'] },
    { you: 'The one up the mast', back: ['surprise: That’s MINE. We’ll have to share. You take mornings.'] }] },
  { id: 'gonta-says', say: ['Gonta taught me the bowline. He said, “The rabbit comes out of the hole.” And then nothing for an hour.', 'So I went round the tree by myself. I think that was the lesson.'] },
  { id: 'eleven-knots', say: ['Eleven knots. The twelfth’s mine. I invented it.'], replies: [
    { you: 'What’s it for?', back: ['It’s for when you don’t want to say goodbye. It doesn’t hold very well. That’s the point.'] },
    { you: 'What’s it called?', back: ['The Oh No. You start with a bowline, and then you say it.'] }] },
  { id: 'kenta-shh', say: ['Kenta thinks I can’t see him copying how I stand. I can. He gets the hat hand wrong.', 'So I’ve started doing it wrong, too. Now he’s perfect.'] },
  { id: 'steam', stage: 'train', say: ['Watch the rails. They start to hum before you can see any smoke.'], replies: [
    { act: 'Put your ear near them', back: ['surprise: Not THAT near! Here. Put a hand on the fence. There, feel it?'] },
    { you: 'A train isn’t a ship', back: ['It’s got a whistle, a funnel and a captain. It’s a ship that knows exactly where it’s going, poor thing.'] }] },
  { id: 'wind-lean', stage: 'breeze', say: ['Lean into it. No, properly. Pretend the wind’s a person you like.'], replies: [
    { act: 'Lean', back: ['happy: There! That’s it. That’s all sailing is. That, and falling over.'] },
    { you: 'What if it stops?', back: ['laugh: Then you fall on your nose, and everybody at the stalls pretends they didn’t see.'] }],
    next: { say: ['It’s come a long way, that wind. It’s been to all the places on my list, and it never says.'] } },
  { id: 'lamp-wink', period: ['evening', 'night'], say: ['One long, one short. That’s the lighthouse. If you had to be a light, how would you blink?'], replies: [
    { you: 'Slow and steady', back: ['soft: Then I’d know it was you from miles out. That’s the best kind.'] },
    { you: 'Really, really fast', back: ['laugh: Ships would think you were having a party. They’d come in just to see.'] }] },
  { id: 'morning-flat', period: 'morning', say: ['When it’s this early, the sea’s got a skin on it, like milk.', 'I always want to be the first one to put a finger in. I never do. It’s not mine to start.'] },
  { id: 'breezy', weather: 'breezy', say: ['happy: Now THIS is a wind! This is a leaving wind!'], replies: [
    { you: 'Are you leaving?', back: ['Not today. I’ve got the washing-up. But it’s nice to be asked by a wind.'] },
    { you: 'My hat!', back: ['laugh: See? Half of you’s gone already.'] }] },
  { id: 'afraid', until: 'buoy', hearts: 2, say: ['soft: Can I tell you something? I’ve never been further out than the second buoy.'], replies: [
    { you: 'That’s quite far', back: ['It’s where the sound changes. You can’t hear the pier any more. I turned round.'], replies: [ { you: 'Were you scared?', back: ['I missed it. I’d only been gone ten minutes, and I missed it. Nobody tells you that part.'] }, { you: 'You came back, though', back: ['happy: I did. I tied up all neat, and nobody asked. I was a bit proud and a bit cross.'] }] },
    { you: 'You’ll go further', back: ['happy: Third buoy. That’s the plan. I’ll wave when I get there, so look up.'] }] },
  { id: 'second-seat', hearts: 3, say: ['I drew the boat again last night. The one I’m going to have.', 'soft: It’s got two seats now. I didn’t rub anything out. There was just room.'] },
  // once her story is over
  { id: 'board', since: ['buoy', 5], say: ['Have you seen my list? It’s on a board now, by the pier. Anybody can read it. Nobody’s allowed to tidy it.'], replies: [
    { you: 'What’s number one now?', back: ['“The other side. Take somebody.” I had to squeeze that last bit in. It’s the best bit.'] },
    { you: 'Who will you take?', back: ['soft: I’m not telling. You’d only say yes, and then I’d have to go.'], replies: [
      { you: 'Yes', back: ['surprise: I hadn’t ASKED yet! …All right. Not today. But you’ve said it now, and I’m writing it down.'] },
      { act: 'Say nothing, loudly', back: ['laugh: Stop it! I can hear you being ready!'] }] }] },
  { id: 'my-bell', since: ['buoy', 5], say: ['Wait. Listen. …There! That’s mine. That’s my bell, out past the second one.', 'happy: Gonta nodded at it this morning. He’s nodded at me before. He’s never nodded at a thing I made.'] },
  { id: 'my-t', since: ['buoy', 4], say: ['I’ve been trying to do a normal T. Nobody warned me how dull they are.'], replies: [
    { act: 'Press too hard on one', back: ['laugh: That’s it! That’s a T that means it!'] },
    { you: 'Don’t change it', back: ['happy: I won’t. How would I know it was me?'] }] },
  // while a moment plays
  { id: 'flags', doing: 'flags', say: ['Left arm down, right arm out. That’s H. I’m saying hello to that ship.'], replies: [
    { you: 'Which ship?', back: ['The one that isn’t there yet. When it is, I’ll be warmed up.'] },
    { act: 'Wave both arms', back: ['laugh: That’s “I have run out of soup”! They’ll be ever so worried.'] }] },
  { id: 'chart', doing: 'chart', say: ['See this cross? That’s us. And that’s everything else.'], replies: [
    { you: 'What’s that green bit?', back: ['Land, or jam. I had it open at breakfast. Either way, I’m going to find out.'] },
    { you: 'Who drew it?', back: ['I did the edges. The middle was in a drawer. It says “here be” and then there’s a hole.'] }] },
  { id: 'tangle', doing: 'tangle', say: ['laugh: Don’t say anything. This was a bowline. It was going so well.', 'The rabbit came out of the hole, and then he brought all his friends.', 'I think I’m part of the knot now. That’s fine. I’ll just live here.'] },
  { id: 'bottle', until: ['buoy', 1], doing: 'bottle', say: ['surprise: Look! It came in with the tide! There’s a letter in it, a real one!'], replies: [
    { you: 'What does it say?', back: ['It says, “Is anybody there?” And under that there’s a heart.', 'soft: That’s all. Isn’t that… I mean, that’s the whole question, isn’t it?'], replies: [ { you: 'Will you write back?', back: ['happy: I’ve had an answer ready since I was seven. “Yes. Where are you?”'] }, { you: 'It came to the right person', back: ['soft: …Oh. Give me a second. It’s the salt. It’s in my eyes.'] }] },
    { you: 'Is it treasure?', back: ['happy: Better! Somebody’s handwriting. Look, they press too hard on the T.'] }] },
  { id: 'another-bottle', doing: 'bottle', since: ['buoy', 1], say: ['surprise: Another one! A different one! This isn’t the one I threw, it’s greener!'], replies: [
    { you: 'What does it say?', back: ['It says, “Whose turn is it?” I’ve already answered. I said, “Yours.”'] },
    { you: 'Will you keep it?', back: ['happy: Only till the tide turns. Then it’s got people to see.'] }] },
]
