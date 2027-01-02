// Gonta: thirty years on the pier, few words, and every one of them about the sea or, if he isn't careful, about Oharu.
export default [
  { id: 'listen', say: ['Hm. Quiet a minute. Hear that?'], replies: [
    { you: 'The waves?', back: ['Under the waves. The boards tick when the tide turns. There. Tick.'] },
    { act: 'Hold your breath', back: ['happy: Good. Most folk start talking. You’d make a fisherman.'] },
    { you: 'I hear my tummy', back: ['laugh: Ha! That’s the other tide. Comes in at noon.'] }],
    next: { say: ['A clock only tells you what time it is. The pier tells you what’s coming.'], replies: [ { you: 'What’s coming?', back: ['Small fish, then big fish, then supper. Never in another order.'] }, { you: 'Do you ever get it wrong?', back: ['Once. Sat on a dry pier four hours. Told Oharu it was on purpose.'] }] } },
  { id: 'on-purpose', after: ['listen', 1], say: ['You didn’t tell Oharu, did you? About the dry pier.'], replies: [
    { you: 'Not a word', back: ['happy: Good. She knows. But she likes to think I don’t know she knows.'] },
    { you: 'I may have…', back: ['laugh: Hmph! Then that’s why my rice was shaped like a pier.'] }] },
  { id: 'boat-name', until: 'biscuit', say: ['I ought to name my boat. Thirty years and I’ve called it Boat.'], replies: [
    { you: 'Name it Oharu', back: ['surprise: …And shout that at it when it leaks? No. No, I value my supper.'] },
    { you: 'Boat is a good name', back: ['It is. It’s honest. It comes when it’s pulled.'] },
    { you: 'What about Biscuit?', back: ['curious: Biscuit. Hm. Goes soft in water. That’s bad luck. I like it, though.'] }] },
  { id: 'biscuit', until: 'biscuit', after: ['boat-name', 2], say: ['Tried it out this morning, that name. Biscuit. Nobody about.', 'happy: She sat a little higher in the water. I’m not saying more than that.'] },
  { id: 'three-words', until: ['biscuit', 4], say: ['Oharu says I use nine words a day. That’s not right.', 'It’s eleven, with good night.', 'laugh: Now I’ve gone and spent the whole week on you.'] },
  { id: 'hands', say: ['See these hands? Every line’s a line. That’s a joke. I’ve had it for years.'], replies: [
    { you: 'It’s a good one', back: ['happy: Don’t encourage me. I’ve got one more and it’s about a crab.'], replies: [
      { you: 'Tell me the crab one', back: ['Why won’t the crab share? Because he’s shellfish. …Go on. Take your time.'] },
      { you: 'Save it for winter', back: ['That’s wise. A joke wants keeping, like salt fish.'] }] },
    { act: 'Show him your hands', back: ['Hm. A few good ones started there. That one’s a rope. That one’s jam.'] }] },
  { id: 'gulls', say: ['That gull there’s called Thief. That one’s Thief as well.', 'The one on the post is Gerald. He’s a thief.', 'You can’t be angry with them. They’re only fishing for sandwiches.'] },
  { id: 'fish-talk', stage: 'fish', say: ['soft: Stand easy. They can feel feet, down there. They can’t feel talking.'], replies: [
    { you: 'What do you say to them?', back: ['I tell them about the weather. They never get to see it from this side.'] },
    { you: 'Do they ever answer?', back: ['One tug for no. Two tugs for supper.'] }] },
  { id: 'net-holes', stage: 'mendNet', say: ['Folk say a net’s string. It isn’t. It’s holes, held together.'], replies: [
    { you: 'So you mend holes?', back: ['surprise: …I make big holes into small ones. Thirty years, and nobody ever put it to me like that.'] },
    { you: 'Is it hard?', back: ['The first ten years. After that your fingers know, and you can think about soup.'] }] },
  { id: 'the-one', say: ['curious: You ever let a good one go?'], replies: [
    { you: 'I always let them go', back: ['Then they’ll have told each other about you. That’s worth more than a bucketful.'] },
    { you: 'Never', back: ['laugh: Ha! Then you haven’t met the one that looks back at you. You will.'] },
    { you: 'It got away!', back: ['Did it? Or did you both have somewhere to be?'] }],
    next: { say: ['I let one go the year I met Oharu. Biggest I’d ever had. She asked me what it felt like.'], replies: [ { you: 'What did you say?', back: ['Said it felt light. She laughed at me. I’ve been fishing for that laugh ever since.'] }, { you: 'Did she mind?', back: ['happy: Mind! She said any fool can keep a fish. Then she sold me a mackerel.'] }] } },
  { id: 'laugh-again', after: 'the-one', say: ['Got that laugh out of her again last night. Dropped my spoon in the soup.', 'happy: Didn’t even have to do it on purpose.'] },
  { id: 'dawn', period: 'morning', say: ['There’s a minute, just before the sun, when the sea forgets which way it’s going.', 'I get up for that. The fish are only my excuse.'] },
  { id: 'evening-lamps', period: 'evening', say: ['There. First lamp’s lit. That’s Oharu telling me it’s gone late.'], replies: [
    { you: 'Is it late?', back: ['It’s never late till the second lamp. That one’s got a temper.'] },
    { you: 'You’d better go', back: ['happy: In a minute. She says that’s my real name. In-a-minute Gonta.'] }] },
  { id: 'drizzle', weather: ['rain', 'drizzle'], say: ['Good weather. Fish think it’s only more sea, and they come up to look.', 'And nobody asks me to paint anything.'] },
  { id: 'spare-seat', hearts: 2, say: ['Been looking at that end of the pier. There’s room there for two folk who don’t talk much.'], replies: [
    { act: 'Stand there, saying nothing', back: ['…', 'happy: That’s it. That’s the whole of it. You’ve got it already.'] },
    { you: 'I talk quite a lot', back: ['laugh: I noticed. The fish don’t mind. I find I don’t, either.'] }] },
  { id: 'missed-you', hearts: 3, say: ['Didn’t see you yesterday morning. I’m not saying I was looking.'], replies: [
    { you: 'Were you looking?', back: ['Only every time a board creaked.', 'soft: They creak a lot, these boards.'] },
    { you: 'I’m here now', back: ['happy: So you are. Tide’s in, then.'] }] },
  // once the stories are over
  { id: 'thirteen', since: ['biscuit', 4], say: ['Oharu’s been counting. I’m up to thirteen words a day.', 'It’s the boat. She’s got two names now. I’ve to say good morning to both ends.'] },
  { id: 'morning-oharu', period: 'morning', since: ['biscuit', 4], say: ['Morning, Oharu. …Not you. The boat. …Well. Both of them, most days.'], replies: [
    { you: 'Who answers first?', back: ['happy: The boat creaks. Then Oharu says, “Morning, dear.” Then it’s a morning.'] },
    { you: 'Morning, Biscuit', back: ['laugh: Ha! She sat up at that. You’ve got a way with the back half.'] }] },
  { id: 'footprints', since: ['biscuit', 4], say: ['You’ll have seen the bow. Gerald’s been right across the middle of Biscuit.'], replies: [
    { you: 'Shall we paint over it?', back: ['No. I’m done with painting over things.'] },
    { you: 'It suits her', back: ['happy: Aye. Looks as if she’s had company.'], replies: [
      { you: 'She has', back: ['soft: …Aye. She has, lately.'] },
      { you: 'Does Gerald know?', back: ['He walks past it every morning, slowly. He knows.'] }] }] },
  { id: 'one-on-top', since: ['margaret', 4], say: ['Put one on the top again this morning. She had that look about her.', 'Folk think the sea picks them. It doesn’t. I do. I’ve got an eye for a chin.'] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'flask', doing: 'flask', say: ['Tea. Oharu fills it, and I pretend I haven’t noticed she puts honey in.'], replies: [
    { you: 'Do you like honey?', back: ['Can’t stand it. Best tea there is.'] },
    { you: 'Careful, it’s hot!', back: ['That’s what the wind’s for.'] }] },
  { id: 'gull', doing: 'gull', say: ['Don’t move. This is Gerald. He’s only here for the conversation.', 'And the sprat. Mostly the sprat.', 'happy: Thirty years I shooed him off. Then one day my arm was just out.'] },
  { id: 'boot', doing: 'boot', say: ['Don’t say it. I know what it is. It’s a left one, too.'], replies: [
    { you: 'Where’s the right one?', back: ['laugh: Caught that in spring. Different size. There’s somebody odd down there.'] },
    { you: 'Lovely catch!', back: ['Hmph. Put up more of a fight than the last three fish.'] }] },
  { id: 'bigfish', doing: 'bigfish', say: ['laugh: LOOK at it! Look at the size! Are you looking?'], replies: [
    { you: 'It’s enormous!', back: ['happy: Isn’t it! Nobody’ll believe me. You’ll have to tell them. You’ve got an honest face.'], replies: [ { you: 'I’ll tell everyone', back: ['Good. And when you tell it, it was a bit longer. Just a bit.'] }, { act: 'Measure it with your arms', back: ['laugh: Wider! Wider than that! There. Remember that and don’t bend your elbows.'] }] },
    { you: 'Will you let it go?', back: ['soft: …Aye. I will. I only want one more look at each other first.'] }] },
]
