// Aiko: always halfway through three things. Funny because she is tired; soft when she stops.
export default [
  { id: 'list', say: ['Thread, soap, eggs, and… there was a fourth thing. It was important.'], replies: [
    { you: 'Bread?', back: ['happy: Bread! No. But we do need bread. Now it’s five things.'] },
    { you: 'One of the children?', back: ['surprise: …One, two… No, they’re at home. But thank you for the fright.'] },
    { you: 'Rest?', back: ['laugh: Which shop sells that? I’ll take a dozen.'] }],
    next: { say: ['I had a system. I wrote it on my hand. Then I did the washing-up.', 'laugh: So now the plates know what we need, and I don’t.'] } },
  { id: 'fourth', after: 'list', say: ['happy: Matches! The fourth thing was matches. I remembered in the bath.'], replies: [
    { you: 'Did you get them?', back: ['sad: I got eggs. Again. We have so many eggs.'] },
    { you: 'You had a bath?', back: ['soft: Four whole minutes. Nobody knocked for two of them.'] }] },
  { id: 'sota', say: ['curious: You haven’t seen a small boy in a cap? With something alive in his pocket?'], replies: [
    { you: 'What sort of alive?', back: ['That’s what I’d like to know before I do the washing.'] },
    { you: 'He went that way', back: ['He always went that way. I’ve been going that way for nine years.'] },
    { you: 'No, sorry', back: ['laugh: Did he tell you to say that? …You’re both terrible at it.'] }],
    next: { say: ['He came home yesterday with one shoe, two sticks and somebody else’s hat. And so happy.'], replies: [ { you: 'Whose hat was it?', back: ['surprise: The scarecrow’s! I had to take it back in the dark and apologise!'] }, { you: 'He’ll remember these days', back: ['soft: I hope so. I’ll remember them for him, in case.'] }] } },
  { id: 'pocket', after: ['sota', 0], say: ['It was a frog. In the pocket. I found it with my hand.'], replies: [
    { you: 'Is the frog all right?', back: ['laugh: The frog’s fine! Everyone asks about the frog!'] },
    { you: 'Are you all right?', back: ['happy: You’re the first person to ask. Yes. I only screamed a little.'] }] },
  { id: 'umbrella', say: ['One umbrella between four of us. We’ve got it down to an art.'], replies: [
    { you: 'How does it work?', back: ['The smallest gets the middle, and everybody else gets half a shoulder.'] },
    { you: 'Get a bigger one', back: ['We had one. It took off with Sota on it. Only a little way.'] }],
    next: { say: ['curious: What do you do when it all goes wrong at once? I collect people’s answers.'], replies: [ { you: 'I have a snack', back: ['happy: Fuku says the same! That makes two votes. That’s practically science.'] }, { you: 'I go for a walk', back: ['That’s what this is! I told them I’d gone for thread.'] }] } },
  { id: 'minute', say: ['soft: Do you know what this is? This is me with nobody asking for anything.'], replies: [
    { you: 'I’ll go', back: ['No, stay. You haven’t asked for anything either. It’s lovely.'] },
    { you: 'What will you do with it?', back: ['I was going to think a thought all the way to the end. I’ve got the start of one.'] },
    { act: 'Stand quietly', back: ['soft: …Oh, that’s good. You’re very good at this.'] }],
    next: { say: ['The house is never quiet, you know. Even asleep they’re loud. One of them recites.'], replies: [ { you: 'Recites what?', back: ['laugh: Beetles. In order of size.'] }, { you: 'You’d miss it', back: ['soft: I went to stay with my sister for one night. I couldn’t sleep for the silence.'] }] } },
  { id: 'thought', after: ['minute', 1], say: ['happy: I finished it! That thought. It took me since we last spoke.'], replies: [
    { you: 'What was it?', back: ['That I’m rather happy. I’d been too busy to look.'] },
    { you: 'Was it worth it?', back: ['laugh: It was quite short in the end. But all mine.'] }] },
  { id: 'supper', say: ['curious: Quick, before I get home. What’s for supper?'], replies: [
    { you: 'Soup', back: ['happy: Soup. One pot, one spoon each, nobody cuts anything up. You’re a genius.'] },
    { you: 'Eggs?', back: ['laugh: You’ve been in my kitchen.'] },
    { you: 'Something Daikichi made', back: ['soft: Don’t tempt me. I’d walk there with the bowls already out.'] }],
    next: { say: ['One of them won’t eat orange things, one will only eat orange things, and one eats beetles if you don’t watch him.', 'laugh: And I stand there with a carrot in my hand, like a judge.'] } },
  { id: 'shoes', period: 'morning', say: ['Three children, six shoes, and this morning, five feet that would go in them.', 'The other one “felt funny”. So it’s having a day off, on its own, in a sock.', 'happy: But I’m here, and I’m dressed, and it’s all the right way round. I’m having that one.'] },
  { id: 'evening-walk', period: 'evening', say: ['I take the long way home when the light’s like this. I tell them it’s errands.'], replies: [
    { you: 'I won’t tell', back: ['happy: Thank you. As far as anyone knows, I’m queuing for soap.'] },
    { you: 'What do you like about it?', back: ['soft: My feet are walking and nobody’s on them.'] },
    { act: 'Walk a few steps with her', back: ['soft: This is nice. You’ve got a good quiet pace.'] }],
    next: { say: ['Shizuka caught me at it last week. She didn’t say a word. She just put a cup out on the wall as I went by.', 'soft: Still hot. I don’t know how she knew.'] } },
  { id: 'washing', weather: ['rain', 'drizzle'], say: ['sad: I hung out every single sheet this morning. Every one.', 'laugh: So now they’re getting a second rinse. I’ve decided that was the plan.'] },
  { id: 'windy-wash', weather: ['breezy', 'clear'], period: ['morning', 'day'], say: ['happy: Look at that sky. That’s a sheets day. That’s a sheets and blankets day!', 'I love it dry. I love it dry and folded, and nobody’s sat on it yet.'] },
  { id: 'before', hearts: 2, until: ['button', 3], say: ['I used to dance, you know. Before I was somebody’s mum. Every festival.'], replies: [
    { you: 'You should again', back: ['surprise: At my age? With these shoes? …When’s the next one?'] },
    { you: 'Show me a step', back: ['happy: Here? With everyone… oh, quick then. One, and turn, and don’t you dare tell.'] },
    { you: 'What was it like?', back: ['soft: Like being a lantern. That’s silly. But like that.'] }],
    next: { say: ['Ishi played the drum, if you can believe it. Badly. We all danced to where the beat should have been.'], replies: [ { you: 'I’d love to see that', back: ['happy: Next festival, then. You drag me out by the elbow. I’ll complain. Don’t listen.'] }, { you: 'Do the children know?', back: ['laugh: Sota says I made it up. I’ve never been so insulted. I nearly did a spin.'] }] } },
  { id: 'enough', hearts: 3, say: ['sad: Do you think they’ll remember the shouting, or the other bits?'], replies: [
    { you: 'The other bits', back: ['soft: I hope so. I do the other bits as loudly as I can.'] },
    { you: 'Ask Sota', back: ['laugh: I did. He said he remembers the pancakes. I’ll take pancakes.'] },
    { act: 'Give her a hug', back: ['soft: …Oh. I’m usually on the other end of these.'] }] },
  { id: 'jam-ceiling', say: ['There’s jam on the ceiling. I’ve asked. Nobody did it. All three of them, very sorry about it, and nobody did it.', 'I’ve looked at it from every side now. You’d need a run-up.', 'laugh: Honestly? I’m a bit impressed.'] },
  { id: 'button-jar', until: 'button', say: ['I found a button in my pocket that isn’t from anything we own.', 'I’ve been carrying it about for a week, looking at people’s coats.', 'I’ve met more neighbours over this button than in the whole of last year.'] },
  { id: 'three-goodnights', say: ['Bedtime takes an hour and a half. It’s one story, two waters, and somebody has to check the cupboard for moths.', 'Not to get rid of them. To count them.', 'soft: Last night there were four. He was ever so pleased.'] },
  { id: 'natsu-help', hearts: 1, say: ['Natsu minded all of mine for an hour yesterday, on top of Momo. An hour!', 'I came back, and they were sitting in a row, eating plums. Clean.', 'I said, “How?” She said, “I told them you’d be a while.” I’m still thinking about that.'] },
  // since the two buttons came home (stories/aiko.js)
  { id: 'apron-stars', since: ['button', 4], say: ['happy: Two stars on an apron. I catch them winking at me over the washing-up.', 'Sota’s told the whole street that his mum was a dancer. I said, “Was?” He’s changed it.'] },
  { id: 'table-feet', since: ['button', 4], say: ['curious: My feet were dancing under the table this morning. Nobody was up. Does that count?'], replies: [
    { you: 'It counts', back: ['happy: Then that’s three mornings running. I’ll be fit for a festival by the spring.'] },
    { you: 'What was the tune?', back: ['laugh: The kettle. It keeps far better time than Ishi.'] }] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'laundry', doing: 'laundry', say: ['Nine socks. I own no family with an odd number of feet.', 'It’s lovely and warm from the sun, though. I’m not carrying it so much as cuddling it.', 'soft: Don’t tell anyone. As far as they know, this is work.'] },
  { id: 'groceries', doing: 'groceries', say: ['Walk with me, or the leeks will start talking and I’ll answer them.'], replies: [
    { you: 'What do leeks say?', back: ['laugh: “You forgot the eggs.” It’s always the leeks who tell you.'] },
    { you: 'Is that all for supper?', back: ['This? This is a snack, with Sota in the house. Supper’s in the other arm.'] },
    { act: 'Steady the bag', back: ['happy: Ooh. A third hand. Do you come with a warranty?'] }] },
  { id: 'sock', doing: 'sock', say: ['surprise: It was up my sleeve! I’ve looked for this since Sunday!'], replies: [
    { you: 'Where’s the other one?', back: ['Oh, the other one’s been in the drawer, being smug.'], replies: [
      { you: 'They can finally meet', back: ['soft: Five days. They’ll have so much to say.'] },
      { you: 'Check your other sleeve', back: ['laugh: Don’t! I’m frightened of what I’d find!'] }] },
    { you: 'Whose is it?', back: ['laugh: Mine! That’s the worst of it. I’d blamed three children and a goat.'] }] },
]
