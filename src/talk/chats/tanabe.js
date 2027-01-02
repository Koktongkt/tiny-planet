// Mr. Tanabe: punctual, kindly, discreet. Takes letters, stamps and knees very seriously.
export default [
  { id: 'smudge', say: ['curious: Your eyes are younger than mine. Is that a seven, or somebody’s sneeze?'], replies: [
    { you: 'A seven', back: ['happy: The hill house, then. Uphill. I’d rather hoped for the sneeze.'] },
    { you: 'A sneeze', back: ['laugh: Then it’s for everybody.'] },
    { act: 'Turn it upside down', back: ['surprise: …It’s an L. It’s been an L all along. I went to the wrong house twice.'] }],
    next: { say: ['You learn the hands. Hoshino’s writing leans like a tree in the wind. Sachi draws a small radish on everything.'], replies: [ { you: 'What’s mine like?', back: ['happy: You press hard at the start, and then you relax. I see it a good deal, in kind people.'] }, { you: 'A radish?', back: ['laugh: I used to think it was her surname.'] }] } },
  { id: 'smudge-end', after: ['smudge', 0], say: ['It was a seven. I went up the hill. It was for the goat.'], replies: [
    { you: 'Who writes to a goat?', back: ['Its cousin, by the look of it. Very chewed.'] },
    { you: 'Did it write back?', back: ['laugh: It ate the envelope. I’ve marked that “received”.'] }] },
  { id: 'steps', say: ['Two thousand, one hundred and six. Good. You haven’t made me lose count.'], replies: [
    { you: 'What are you counting?', back: ['surprise: Steps. Between the… Oh. Oh, now I have.'] },
    { you: 'Seven! Twelve! Forty!', back: ['laugh: That’s cruel! That’s what the children do!'] },
    { act: 'Say nothing', back: ['soft: Much obliged. Two thousand, one hundred and seven.'] }],
    next: { say: ['One gets fond of numbers, on a round. There’s a paving stone by the bakery that is my thousandth, every single day.', 'I give it a little tap. It would be rude not to, by now.'] } },
  { id: 'steps-sorry', after: ['steps', 0], say: ['It’s four thousand and eleven, since you asked. All the way round.'], replies: [
    { you: 'You counted again?', back: ['I had to know. You’d planted it.'] },
    { you: 'Is that a good number?', back: ['happy: It was four thousand and thirty last year. Either I’m faster or the planet’s shrinking.'] }] },
  { id: 'no-letter', say: ['Nothing for you today. I checked twice. I don’t like telling people that.'], replies: [
    { you: 'It’s all right', back: ['soft: You say it well. Some people look at my bag as if I’d hidden it.'] },
    { you: 'You could write me one', back: ['surprise: Me? Goodness. I only ever carry them. What does one put?'] },
    { you: 'Maybe tomorrow', back: ['happy: That’s the whole job, right there. “Maybe tomorrow.” I ought to have it on the cap.'] }],
    next: { say: ['My first week, I had a letter for a house that wasn’t there. I walked about with it all day.', 'In the end I read it to the field. It was only polite. Somebody had gone to the trouble.'], replies: [ { you: 'What did it say?', back: ['soft: “We’ll build here, you’ll see.” And do you know, they did. It’s the one with the green door.'] }, { you: 'Did the field reply?', back: ['laugh: With a cow. She looked very moved.'] }] } },
  { id: 'wrote', after: ['no-letter', 1], say: ['I’ve been writing you a letter. I’ve got as far as “Dear”.'], replies: [
    { you: 'That’s a good start', back: ['happy: I thought so too. I had a sit down after it.'] },
    { you: 'What comes next?', back: ['I’d put “the weather is fine”, but by the time it reaches you, will it be?'] }] },
  { id: 'pip-dog', say: ['A postman and a dog are meant to be enemies. Pip never read that rule.'], replies: [
    { you: 'He likes you', back: ['happy: He carries the small ones for me. They arrive damp, but they arrive.'] },
    { you: 'Have you been chased?', back: ['Once. By a goose. I don’t wish to discuss the goose.'] }],
    next: { say: ['He sat beside me at the crossroads yesterday, looking the same way I was, for a good five minutes.', 'soft: I felt I had a colleague.'] } },
  { id: 'goose', after: ['pip-dog', 1], say: ['soft: You’ve been thinking about the goose. I can tell.'], replies: [
    { you: 'What happened?', back: ['It wanted the bag. I wanted the bag. We’ve each kept half the strap.'] },
    { you: 'We needn’t speak of it', back: ['happy: You’re a person of real delicacy.'] }] },
  { id: 'secret', say: ['People ask what’s in the letters. I tell them, “Paper.”'], replies: [
    { you: 'Aren’t you curious?', back: ['Terribly. You can feel the happy ones. They’re a little thicker in the middle.'] },
    { you: 'Quite right too', back: ['happy: Thank you. It’s nice to be admired for not doing something.'] }],
    next: { say: ['I did once deliver the same love letter four times. She kept sending it back with the spelling corrected.'], replies: [ { you: 'Did they marry?', back: ['happy: They did. He still can’t spell “forever”. She says she’s stopped minding.'] }, { you: 'Poor man!', back: ['Not at all. By the fourth one, it was a very good letter.'] }] } },
  { id: 'round-morning', period: 'morning', say: ['First round. The bag’s heaviest now, and I’m lightest. By evening we swap.'], replies: [
    { you: 'Shall I carry it a bit?', back: ['surprise: Regulations. …But it’s very good of you. Nobody’s ever offered.'] },
    { you: 'Have a good round', back: ['happy: One does feel sent off properly. Thank you.'] }] },
  { id: 'last-house', period: ['evening', 'night'], say: ['I always leave one house for the end. The one with the kettle on.'], replies: [
    { you: 'Whose is it?', back: ['Ah. If I said, they’d stop pretending it was an accident.'] },
    { you: 'Clever', back: ['laugh: Forty years of planning, that is.'] },
    { act: 'Walk beside him', back: ['soft: You keep good time. Heel, toe. That’s it.'] }],
    next: { say: ['You notice windows, on the late round. Who’s still up. Who’s left a lamp for somebody.', 'soft: I’ve never once had to walk home in the dark. I don’t think it’s an accident.'] } },
  { id: 'wet-post', weather: ['rain', 'drizzle'], say: ['Letters inside the bag, bag inside the coat, me outside of everything. That’s the order.', 'happy: And not one drop on the post. So I’m having a very good day.'] },
  { id: 'wind-post', weather: 'breezy', say: ['On a day like this the post tries to deliver itself.'], replies: [
    { you: 'Has one ever escaped?', back: ['A postcard. It beat me to the door. I was rather proud of it.'] },
    { you: 'Hold on to your cap', back: ['laugh: It’s pinned. Two pins. I’m not an amateur.'] }],
    next: { say: ['My old captain used to say that a good postman is a bad kite. He was a wide man. He’d never been tested.'], replies: [ { you: 'Post had a captain?', back: ['laugh: He called himself that. There were two of us, and a wheelbarrow.'] }, { you: 'Do you miss him?', back: ['soft: I still leave the big puddle for him. He liked to jump it. At his age!'] }] } },
  { id: 'kept', until: ['gate-letter', 4], hearts: 2, say: ['There’s one letter I carry that isn’t for the round. It’s mine. I’ve never opened it.'], replies: [
    { you: 'Why not?', back: ['soft: As long as it’s shut, it could say anything at all.'] },
    { you: 'Who’s it from?', back: ['Somebody with lovely handwriting. That’s as far as I’ve got, in eleven years.'] },
    { you: 'You don’t have to tell me', back: ['soft: No. But I found I wanted to. Fancy that.'] }] },
  { id: 'opened', until: ['gate-letter', 4], after: ['kept', 0], hearts: 2, say: ['soft: I opened it. The letter. I sat on the wall and I opened it.', '“Dear Tanabe, the kettle is on.” That’s all it said. …Eleven years. I’d better hurry.'] },
  { id: 'red-thread', say: ['curious: Have you noticed the bag? No? The strap. There’s red in it.', 'Fuku had run out of brown, poor soul. I said it didn’t matter in the least.', 'happy: Between ourselves, I walk with that side out.'] },
  { id: 'boots', say: ['These are my ninth pair of boots. I keep the other eight in a row at home, oldest to newest.', 'You can see the whole road in them, if you know how to look. This heel, that’s the hill. That toe’s the goose.', 'My sister says it’s a lot of old boots. She’s right as well.'] },
  { id: 'stamp-lick', say: ['People don’t think about the stamps. I’ve licked eleven thousand, by my reckoning.', 'The blue ones are the nicest. There’s a hint of plum.', 'laugh: The green ones, I use a sponge.'] },
  { id: 'gull-letter', hearts: 1, say: ['Mina gave me a letter addressed to “The Other Side of the Sea”. No street, no name.', 'It’s been in my top pocket ever since. I look at the harbour differently now.', 'soft: One of these days there’ll be a ship going, and I shall be ready.'] },
  { id: 'early-again', since: ['last', 2], say: ['I was early again this morning. Your gate doesn’t hold me up any more.', 'soft: There was nothing in the bag without a name on it. …I always look, though.'] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'sort', doing: 'sort', say: ['Harbour, harbour, forest, mill. One moment. If I look up, the mill goes to the harbour.', 'It’s the best part of the day, this. Everybody in the village, in one hand, in order.', 'soft: You’re between Shizuka and the lake, since you ask. A very pleasant spot.'] },
  { id: 'squint', until: ['gate-letter', 2], doing: 'squint', say: ['curious: “To the one who fixed the gate.” That’s all it says. Did you fix a gate?'], replies: [
    { you: 'It wasn’t me', back: ['Nor me. I’ll ask at every gate, then. It’s only fair.'] },
    { you: 'Which gate?', back: ['surprise: Now that is the question. There are eleven. I’ve closed them all politely for years.'], replies: [
      { you: 'Look for the one that shuts', back: ['happy: Of course! Only one of them doesn’t squeak. You’d have made a fine postman.'] },
      { you: 'Open it and see', back: ['surprise: Open it? Open a letter? …I’ll pretend a gull said that.'] }] }] },
  { id: 'parcel', doing: 'parcel', say: ['Good day! I can’t see you, but I know the step. Am I on the road?'], replies: [
    { you: 'A little to the left', back: ['Much obliged. The last person told me “straight on”, and it was a hedge.'] },
    { you: 'What’s in it?', back: ['It’s not for me to wonder. …It’s very light, and it rattles once. I’ve wondered all morning.'] },
    { act: 'Peer round the side', back: ['happy: Ah! There you are. You’re the first face I’ve seen since the post house.'] }] },
]
