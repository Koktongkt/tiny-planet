// Kenta: runs every errand on the pier at full speed. Counts things, bets on things, thinks Mina hasn't noticed.
export default [
  { id: 'race', say: ['Race you to the end of the pier! Ready? I’ve already won.'], replies: [
    { you: 'That’s cheating!', back: ['laugh: It’s not cheating, it’s starting early. Gonta does it every morning.'] },
    { you: 'You didn’t even move', back: ['That’s how fast I was! I went there AND I came back.'] },
    { act: 'Run on the spot', back: ['surprise: Whoa. You’re quick. You’re nearly as quick as me standing still.'] }] },
  { id: 'rematch', after: 'race', say: ['I’ve been training. For our race. I ran up the steps with a crate on.'], replies: [
    { you: 'How did it go?', back: ['The crate won. But I was second!'] },
    { you: 'I’ve been training too', back: ['surprise: Really? What on? …Is it breakfast? It’s breakfast, isn’t it. That’s so clever.'] }] },
  { id: 'rocks', until: ['sock', 2], say: ['I’ve got forty-one rocks in my secret collection.'], replies: [
    { you: 'Which is the best one?', back: ['Number nine. It’s completely normal. It’s the MOST normal. You’d never pick it out.'] },
    { you: 'Is it still a secret?', back: ['surprise: …Forty-one of WHAT? I didn’t say anything. You didn’t hear anything.'] }],
    next: { say: ['Would you rather have one enormous rock, or a hundred tiny ones?'], replies: [ { you: 'One enormous one', back: ['happy: You could live on it! You could have a flag! And a password!'] }, { you: 'A hundred tiny ones', back: ['Same. If you drop one you’ve still got ninety-nine. That’s maths.'] }] } },
  { id: 'rock-42', after: 'rocks', until: ['sock', 2], say: ['I found number forty-two! It’s got a line round it, all the way. That means it’s lucky.', 'Mina says it’s only a line. I said that’s what people say when they haven’t got one.'] },
  { id: 'fast-shoes', say: ['My shoes used to be white. Guess what did it.'], replies: [
    { you: 'Mud?', back: ['That’s the left one. The right one’s soup. Don’t ask Daikichi about it. Or do. He laughs.'] },
    { you: 'Running too fast?', back: ['happy: YES! The white couldn’t keep up! I’m telling everybody that.'] }] },
  { id: 'errands', say: ['I do nine errands a day. Eleven, if you count the ones I do again because I forgot what it was.', 'Oharu says my legs know the way and my head comes along later.'] },
  { id: 'big-when', say: ['When I’m big I’m going to be a train driver, or a crab.'], replies: [
    { you: 'Why a crab?', back: ['They’ve got their own tools ON. They never have to go back for the scissors.'], replies: [ { you: 'But they walk sideways', back: ['So nobody knows where they’re really going. Think about it.'] }, { you: 'Could a crab drive a train?', back: ['surprise: Only sideways ones. …I need to go and draw that.'] }] },
    { you: 'Not a sailor?', back: ['Shh. That’s Mina’s one. I’d only be a sailor if she had room. I don’t mind which.'] }] },
  { id: 'crab-train', after: ['big-when', 0], say: ['I drew it. The crab driving the train. The passengers are all looking out of the FRONT.', 'happy: Hoshino says it’s “structurally fascinating”. I put that on the back so I don’t forget.'] },
  { id: 'bet', say: ['Bet you can’t say “six slippery ship ropes” ten times.'], replies: [
    { you: 'Six slippery sip shopes', back: ['laugh: Sip shopes! SIP SHOPES! That’s what they’re called now. I’m telling Nagi.'] },
    { you: 'You do it first', back: ['Six slippery ship… slix… No. The bet was YOU. That’s the rules.'] }],
    next: { say: ['What do I owe you? I never got as far as that part.'], replies: [ { you: 'One rock', back: ['surprise: A ROCK? …Not number nine. You can have number thirty. It’s nearly round.'] }, { you: 'One loud whistle', back: ['happy: Easy! Fffff… hang on. Fffffff. It’s in there. I’ll owe you.'] }] } },
  { id: 'gulls-plan', say: ['The gulls have a boss. I’ve worked it out. It’s the small one.', 'The big ones shout, and then they all look at her.', 'I gave her a crust and said it’s from me. You’ve got to think ahead.'] },
  { id: 'shell-ear', stage: 'shell', say: ['Listen to this one. No, this side.'], replies: [
    { act: 'Hold it to your ear', back: ['It’s the sea, right? But we’re AT the sea. So how do you know it’s not just… the sea?'] },
    { you: 'What do you hear?', back: ['Somebody going “shhh”. So it’s either the sea or a library.'] }] },
  { id: 'wheel', stage: 'steer', say: ['Hold on tight. We’re turning! Mind the whale!'], replies: [
    { act: 'Lean the other way', back: ['happy: Good crew! Most people just stand there and get whaled.'] },
    { you: 'Where are we going?', back: ['Round the world. Back by tea. It’s a very small world, I checked.'] }] },
  { id: 'train-count', stage: 'train', say: ['If you wave with both hands the driver does the whistle. If you jump as well, he does it twice.', 'I tried it lying down once. Nothing. So it’s definitely the jumping.'] },
  { id: 'before-breakfast', period: 'morning', say: ['I’ve already been to the end of the pier and back, and I haven’t even had breakfast.'], replies: [
    { you: 'Aren’t you hungry?', back: ['surprise: I am NOW. Why did you say it out loud?'] },
    { you: 'What did you find?', back: ['A feather, a hook, and Gonta. I put Gonta back.'] }] },
  { id: 'five-more', period: ['evening', 'night'], say: ['I’ve got five more minutes. I’ve had five more minutes three times.', 'If nobody’s looking at a clock, it’s still the first five. That’s science.'] },
  { id: 'puddles', weather: ['rain', 'drizzle'], say: ['Rain means the pier’s got lakes. I’ve named four. That deep one’s Lake Sock.'], replies: [
    { you: 'Why Lake Sock?', back: ['Put your foot in it, and you’ll see.'] },
    { act: 'Jump in it', back: ['laugh: LAKE BOTH SOCKS!'] }] },
  { id: 'mina-stand', hearts: 2, say: ['Don’t tell Mina, but I practise standing like her. One hand on the hat, and look far away.'], replies: [
    { you: 'What do you look at?', back: ['Nothing. That’s the hard bit. My eyes keep finding seagulls.'], replies: [
      { you: 'Maybe hers do too', back: ['surprise: …You think she’s looking at SEAGULLS? All this time? That’s the best news I’ve ever had.'] },
      { you: 'Why like Mina?', back: ['soft: Because she never looks like she’s late for anything. I’m always late. Even when I’m early.'] }] },
    { act: 'Stand like that with him', back: ['happy: …Yeah. Like that. We look like we’re going somewhere.'] }] },
  { id: 'number-nine', hearts: 3, until: ['sock', 2], say: ['I was going to show you number nine. My best rock. I’ve never shown it to anybody.'], replies: [
    { you: 'I’d be honoured', back: ['soft: It’s at home, in a sock, in a box, in a bigger sock. I just wanted you to know you’re allowed.'] },
    { you: 'Is it very normal?', back: ['happy: It’s SO normal. You’re going to love it.'] }] },
  // since he was early with a sorry (stories/kenta.js)
  { id: 'rock-names', since: ['sock', 4], say: ['I’ve asked all the rocks what they’re called. Nine wanted to stay Nine. He’s so normal.', 'Thirty won’t tell me. I’m not going to push him. I did once, and he rolled off.'] },
  { id: 'early-again', since: ['sock', 4], say: ['happy: I was EARLY again! I got to the crates before there were any crates!'], replies: [
    { you: 'What did you do?', back: ['I waited. It’s only standing there on purpose. Mina’s been doing it for YEARS.'] },
    { you: 'How was it?', back: ['curious: Really quiet. There’s nobody there to tell. So I’m telling you.'] }] },
  { id: 'no-question-mark', since: ['biscuit', 4], say: ['I finished my list! Every boat there is! And there’s no question mark ANYWHERE!', 'laugh: Except by the rowboat. She won’t tell me.'] },
  // while a moment plays
  { id: 'crab', doing: 'crab', say: ['He waved first! Honest! His name’s Captain Pinch. Say hello. He likes it if you wave slowly.'], replies: [
    { act: 'Wave slowly', back: ['happy: He did it back! He doesn’t do that for everyone. He’s never done it for Gonta.'] },
    { you: 'Does he pinch?', back: ['Only if you’re a sandwich.'] }] },
  { id: 'boat', doing: 'boat', say: ['Whoooosh! Big wave! …Bigger wave! …Tiny wave, just to catch them out.', 'She’s called the Unsinkable Two. We don’t talk about the first one.'] },
  { id: 'pail', doing: 'pail', say: ['I only wanted to see if there was a fish in it. There wasn’t. There was all the REST of the sea.'], replies: [
    { you: 'You’ve got seaweed on you', back: ['laugh: Is it good? Do I look like a mermaid? Don’t move it, I’m going to show Mina.'] },
    { you: 'Are you cold?', back: ['No! …A bit. My socks have gone to Lake Sock.'] }] },
  { id: 'pirate', doing: 'pirate', say: ['Halt! This pier belongs to Captain Kenta! What’s the password?'], replies: [
    { you: 'Sandwich', back: ['surprise: …How did you KNOW? Fine. You may pass. You’re my first mate now, it’s in the rules.'], replies: [ { you: 'Aye aye, Captain!', back: ['laugh: YES! First order: guard the pier! Second order: is there really a sandwich?'] }, { you: 'I want to be the parrot', back: ['happy: Nobody EVER wants to be the parrot! You’re the best crew I’ve had!'] }] },
    { act: 'Draw an invisible sword', back: ['laugh: Ha! Clang! Clang! Oh, you’re good. Mind my hat, it’s made of the news!'] }] },
]
