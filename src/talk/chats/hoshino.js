// Professor Hoshino: delighted by small old things, absent-minded, unfailingly courteous to stones.
export default [
  { id: 'guess-shard', say: ['curious: Now then. This piece. What would you say it was? No wrong answers. Well, one.'], replies: [
    { you: 'A cup', back: ['happy: A cup! With a lip worn just here. Somebody always drank from the same side.'] },
    { you: 'A plate', back: ['laugh: That’s the one. That’s the wrong answer. Never mind, I thought so for a month.'] },
    { you: 'A very small roof', back: ['surprise: …Good heavens. Wait. No. But good heavens.'] }],
    next: { say: ['It’s the thumb marks that get me. Look, there. A person was in a hurry. It was very nearly lunchtime.'], replies: [ { you: 'You can tell that?', back: ['The next pot is much neater, and has a grain of rice baked into the base.'] }, { act: 'Put a thumb in the mark', back: ['soft: Hello, says somebody. That’s how I always hear it.'] }] } },
  { id: 'cup-side', after: ['guess-shard', 0], say: ['I’ve been drinking my tea from the left side since we spoke. Like whoever it was.'], replies: [
    { you: 'How is it?', back: ['laugh: I pour it down my chin. They were left-handed! You’ve helped me prove it.'] },
    { you: 'That’s rather sweet', back: ['soft: One gets fond of people, even eight hundred years late.'] }] },
  { id: 'small-roof', after: ['guess-shard', 2], say: ['surprise: Your small roof! I couldn’t sleep. There are such things. For spirit houses!'], replies: [
    { you: 'So I was right?', back: ['Almost certainly not. But it’s the best wrong idea I’ve had this year.'] },
    { you: 'You should sleep', back: ['laugh: That’s what the moss said. Politely.'] }] },
  { id: 'glasses', say: ['curious: You haven’t seen my spectacles?'], replies: [
    { you: 'They’re on your face', back: ['surprise: So they are! What a clear view of them you must have.'] },
    { you: 'Where did you last see them?', back: ['Through them, I believe. …Oh.'] },
    { act: 'Point at his nose', back: ['laugh: Ah. A discovery! I’ll note the date.'] }],
    next: { say: ['I once spent a morning studying a remarkable crack in the sky. It was a hair on the lens.', 'laugh: I’d already named it.'] } },
  { id: 'library', say: ['I’m nearly certain those stones were a library. The floor is worn where you’d reach for the good books.'], replies: [
    { you: 'What did they read?', back: ['One wall has nothing but recipes. I find that very encouraging.'] },
    { you: 'Are any books left?', back: ['sad: Only the shelves. But someone carved “shh” by the door. In four languages.'] },
    { act: 'Picture it', back: ['soft: Yes. Like that. That’s the whole of my profession, really.'] }],
    next: { say: ['curious: If you left one book behind, for somebody to find in eight hundred years, what would it be?'], replies: [ { you: 'A cookery book', back: ['happy: Then they’ll know we were happy. Daikichi’s, I hope. With the stains in.'] }, { you: 'A book about bugs', back: ['Sota is already writing it. I’ve been asked to provide the long words.'] }, { you: 'My diary', back: ['surprise: Good heavens, how brave! I’d have to leave out the business with the wheelbarrow.'] }] } },
  { id: 'late-book', after: ['library', 1], say: ['laugh: I’ve found a list of overdue books. Carved in stone. They meant it.'], replies: [
    { you: 'Who was the worst?', back: ['One “Ommo”. Eleven scrolls. I feel I’d have liked Ommo.'] },
    { you: 'Do they owe a fine?', back: ['By my sums, one goat and most of a mountain.'] }] },
  { id: 'moss', say: ['I’ve been introducing myself to the moss. It seemed rude not to, after so long.', 'Nothing back yet. But it took nine years to cross that step. I won’t rush it.', 'There’s a snail that visits it, on Thursdays. I’ve moved my lunch, so as not to be in the way.'] },
  { id: 'notebook', until: 'duck', say: ['My notes say, “Important! Do not forget!” And then a drawing of a duck.'], replies: [
    { you: 'What was the duck?', back: ['I wish I knew. It’s got a very knowing expression.'] },
    { you: 'It’s a good duck', back: ['happy: It is, isn’t it? I may publish it on its own.'] },
    { act: 'Study the duck', back: ['soft: Hm. Left foot forward. Yes. Significant.'] }],
    next: { say: ['On the next page I’ve written, “Ask about the ladder.” Ask whom? What ladder?'], replies: [ { you: 'Ask Masaru', back: ['happy: He sells ladders! That’s either the answer, or a splendid coincidence.'] }, { you: 'Maybe the duck knows', back: ['laugh: I’ve been treating them as separate matters. That was my mistake.'] }] } },
  { id: 'duck', until: 'duck', after: 'notebook', say: ['surprise: The duck! I remember! It’s a weathervane. It’s on the harbour side. It points at the ruins!'], replies: [
    { you: 'What does that mean?', back: ['happy: I’ve no idea! Isn’t it marvellous?'] },
    { you: 'Or that’s the wind', back: ['…Yes. Yes, I suppose it might be the wind. Say nothing to the museum.'] }] },
  { id: 'found', recent: 'gather', say: ['curious: You’ve been picking things up. I can always tell. It’s the knees.'], replies: [
    { you: 'I find lots of things', back: ['happy: Then look twice at the dull ones. The dull ones are usually older.'] },
    { you: 'It’s only for supper', back: ['laugh: That’s what they said eight hundred years ago. And I’m still digging up the spoons.'] }] },
  { id: 'low-light', period: ['morning', 'evening'], say: ['Quick, look along the stone, not at it. Low sun. See the lines come up?'], replies: [
    { you: 'It’s writing!', back: ['happy: It is! And in an hour it’ll be a plain rock again, looking innocent.'] },
    { you: 'I can’t see it', back: ['Lower. Lower. There, cheek on the ground. I do this all day. People step over me.'] }],
    next: { say: ['The mason who cut this one was left-handed, and rather fed up. The last line slopes right down the hill.', 'soft: I do that too, at the end of a long letter. One wants to say, “Go home. It’s good enough.”'] } },
  { id: 'lantern-late', period: 'night', say: ['Is it night? I looked down at one line, and when I looked up, somebody had put the sky away.'], replies: [
    { you: 'You should eat something', back: ['I had a biscuit. At… oh. That may have been yesterday’s biscuit.'] },
    { you: 'What was the line?', back: ['soft: “Leave the lamp on, I’m not far.” That’s all it said. I read it nine times.'] }] },
  { id: 'rain-stones', weather: ['rain', 'drizzle'], say: ['happy: Rain! The carvings go dark when they’re wet. It’s like having the ink back.', 'They mostly say “mind the step”. The ancients were very practical.'] },
  { id: 'why', hearts: 2, say: ['People ask why I bother with broken pots. I never have a good answer ready.'], replies: [
    { you: 'What’s the real answer?', back: ['soft: Somebody’s thumbprint is in the clay. I put mine there. It fits. That’s all.'] },
    { you: 'Because you love them', back: ['surprise: …Four years of university, and nobody put it that simply.'] },
    { you: 'Someone has to', back: ['happy: Ha! Yes. And I’ve got the coat for it.'] }],
    next: { say: ['When I was small I broke my grandmother’s blue bowl. I hid the bits in the garden, and I’ve been digging things up ever since.'], replies: [ { you: 'Did you ever find it?', back: ['soft: All but one piece. I’m not in any hurry about the last one.'] }, { you: 'Was she angry?', back: ['She said, “Now it’s a puzzle.” I think that was the whole of my education.'] }] } },
  { id: 'remember', hearts: 3, say: ['soft: I wrote you into the field notes. Page forty. “Assisted by a friend.”'], replies: [
    { you: 'I’m honoured', back: ['happy: Somebody will find that in eight hundred years and wonder who you were. I hope they’re puzzled.'] },
    { you: 'Is there a duck?', back: ['laugh: Naturally there’s a duck. It’s holding your hand.'] }] },
  { id: 'bakery-stone', say: ['I took a stone to show Kiko, and put it down on the counter for one moment.', 'It was sold. For two coins. With butter.', 'laugh: The gentleman returned it. He said the crust was excellent, but it lacked something.'] },
  { id: 'ancient-shoe', say: ['Yesterday I dug for five hours, very gently, with the small brush, and uncovered a shoe.', 'A child’s shoe. Quite perfect. I sat right down.', 'laugh: It was Sota’s. He’d lost it on Tuesday. But, you know, I felt it just the same.'] },
  { id: 'footnote', say: ['I do my best thinking in the footnotes. It’s where I put everything that’s true but gets in the way.', 'The one about the soup is four pages long now.', 'soft: I suppose one could say that a life is mostly footnotes.'] },
  { id: 'echo', hearts: 1, say: ['If you stand in the ruins and say good evening, it comes back to you a little late.', 'I know perfectly well it’s an echo. I’ve measured it.', 'soft: All the same, it’s always been very civil. I’d hate to stop.'] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'read', doing: 'read', say: ['Don’t mind me, my feet know the way. I’ve only read into the one tree.', 'I apologised to it. It turned out to be a very good chapter to stop at.', 'soft: One more page, and then I’ll look where I’m going. I said that two pages ago.'] },
  { id: 'magnify', doing: 'magnify', say: ['curious: Come and look. No, closer. What do you see, in that scratch?'], replies: [
    { you: 'A bird', back: ['happy: So do I! And yesterday it was a ladle. It’s a very generous scratch.'] },
    { you: 'A scratch', back: ['laugh: Spoken like a real scholar. I’ll put you down as “sceptical”.'] },
    { you: 'An ant', back: ['surprise: …So it is. I’ve been drawing him for ten minutes. I did wonder why it kept moving.'] }] },
  { id: 'chase', doing: 'chase', say: ['surprise: My notes! They’ve gone out without me!'], replies: [
    { you: 'Did you get them all?', back: ['Three out of three. Page two came back by itself. It’s always been the loyal one.'], replies: [
      { you: 'Number them next time', back: ['I did number them! All of them are number one. I was so pleased with each.'] },
      { you: 'What do they say?', back: ['laugh: This one says, “Buy a paperweight.”'] }] },
    { you: 'The wind reads fast', back: ['happy: And gives nothing away! The perfect colleague.'] }] },
  // since the card was written (stories/hoshino.js)
  { id: 'page-41', since: ['duck', 4], say: ['soft: I’ve put you in the field notes again. Page forty-one. It’s a duck, I’m afraid. But it has your way of standing.'], replies: [
    { you: 'Left foot forward?', back: ['happy: Left foot forward! I hadn’t even noticed I’d done it.'] },
    { act: 'Stand like the duck', back: ['laugh: Hold still! No, don’t, I’ve only the one pencil. …There. Page forty-two.'] }] },
  { id: 'card-read', since: ['duck', 4], say: ['Somebody stopped at the spoon yesterday, read the card out loud, and laughed. Then she went and fetched her husband.', 'happy: Nobody has ever fetched anybody to look at one of my pots.'] },
]
