// Genji: miller. Big voice, big laugh, never the right number. Suzu does the counting and he does the lifting.
export default [
  { id: 'number', say: ['Guess how many sacks I’ve filled this month. Go on.'], replies: [
    { you: 'A hundred?', back: ['laugh: I’ve no idea! I was hoping you’d know! Suzu’s got it written down.'] },
    { you: 'Twelve?', back: ['surprise: TWELVE! I’ve sneezed more than twelve!'] }] },
  { id: 'nose', say: ['Is it on my nose? It’s always on my nose. I wash, I dry, I go and stand outside, I come back in, and it’s on my nose.', 'I think it lives there. I think I’m the visitor.'] },
  { id: 'kiko-loaf', say: ['Every loaf at Kiko’s started up here. I walk past her window and I want to shout, “I knew you when you were dust!”'], replies: [
    { you: 'Have you ever shouted it?', back: ['laugh: Once. There was a customer. She put the bun back.'], replies: [
      { you: 'What did Kiko say?', back: ['She gave me the bun. She said I’d met it now, so I’d better look after it.'] },
      { you: 'I’d have bought two', back: ['happy: That’s the spirit! Come and shout with me.'] }] },
    { you: 'Do they answer?', back: ['Only the crusty ones. Crackle, crackle. Lovely manners.'] }] },
  { id: 'shouted', after: 'kiko-loaf', say: ['I did it properly this time. Leaned right in and said, “I’m proud of you,” to a tray of rolls.', 'laugh: Three people clapped. I think I’m on every week now.'] },
  { id: 'borrowed', until: ['ribbons', 4], say: ['I tell Suzu the wind’s only borrowed. She asked me who from.'], replies: [
    { you: 'What did you say?', back: ['I said, “Ask your mother’s sister,” because I panicked. Now she thinks her aunt’s got a cupboard full of it.'] },
    { you: 'Who IS it from?', back: ['Oh, don’t you start! There’s two of you now!'] }],
    next: { say: ['What would you have said? Honestly. She’ll ask again. She writes these things down.'], replies: [
      { you: 'From the sea', back: ['happy: The sea! Yes! It’s got loads, and it’s always waving. That’ll do nicely.'] },
      { you: 'From whoever’s yawning', back: ['laugh: Ha! That explains the evenings. Nobody can stop once it’s started!'] }] } },
  { id: 'borrowed-back', until: ['ribbons', 4], after: 'borrowed', say: ['I tried your answer on Suzu. About the wind.', 'She thought about it for a whole supper. Then she said, “And do we have to give it back?”', 'laugh: I’ve gone to bed at half past seven ever since.'] },
  { id: 'quiet', say: ['People ask if the noise bothers me. The creaking. The rumble. All day long.', 'It’s when it stops that I wake up.'] },
  { id: 'stone', say: ['The big stone in there’s older than the village. It’s been round more times than the sun has, I reckon.'], replies: [
    { you: 'Doesn’t it get dizzy?', back: ['laugh: It’s a stone! …I’ll ask it, though. I feel bad now.'] },
    { you: 'Who made it?', back: ['Somebody with a lot of patience and a very flat idea.'] }] },
  { id: 'stone-asked', after: ['stone', 0], say: ['I asked the stone if it gets dizzy.', 'It said “grrrrrr”. But it says that about everything.'] },
  { id: 'fair', until: 'door', say: ['I had an argument with the mill door this week. I lost.', 'It’s a push door. It’s been a push door for twenty-two years.'] },
  { id: 'bed-beans', stage: 'draw', say: ['I’m not a gardener. I draw the water, and Suzu points at who’s thirsty.'], replies: [
    { you: 'What’s she pointed at?', back: ['Everything, one after another. Twice for the sulky one on the end.'] },
    { you: 'It’s looking good', back: ['happy: Isn’t it! I’ve no idea what it is! We’ll find out when it’s on a plate!'] }] },
  { id: 'table', stage: ['scoop', 'dust'], say: ['There’s a clean side of this table and a floury side. They swap over when I’m not looking.', 'I put my elbow down on the clean one just now. Look at that. Look at my elbow.'] },
  { id: 'bench-view', stage: 'sit', say: ['Sit down, there’s bags of room. That’s a miller’s joke. You can have that one for nothing.'], replies: [
    { act: 'Groan', back: ['laugh: That’s the noise! That’s exactly the noise Suzu makes!'] },
    { you: 'Have you got any more?', back: ['Dozens. I go against the grain.'], replies: [
      { you: 'Please stop', back: ['laugh: I can’t! I’m on a roll!'] },
      { you: 'You’re the flour of the village', back: ['surprise: …Suzu! SUZU! Come here! There’s ANOTHER one!'] }] }] },
  { id: 'more-puns', after: ['bench-view', 1], say: ['I’ve been saving one for you. Ready? “It’s been a bit of a grind.”', 'Suzu says if I do it again she’s moving in with the bees.'] },
  { id: 'porch-rain', stage: 'shelter', say: ['Damp’s no good for flour. So the weather’s given us the day off, and I’m not going to argue with it.'], replies: [
    { you: 'What do you do instead?', back: ['We stand here and say, “It’s coming down now.” We take turns. It’s Suzu’s go.'] },
    { you: 'It’s coming down now', back: ['happy: It IS! Oh, well said. You’re welcome on this porch any time.'] }] },
  { id: 'up-early', period: 'morning', say: ['The bread wants to be out by breakfast. So the flour wants to be out by dawn.', 'So I want to be out by… no. I don’t want to be. But I am.'] },
  { id: 'evening-dust', period: ['evening', 'night'], say: ['Stand just there and look at the light coming past the sails. See the dust in it? All gold.', 'happy: Twenty-two years of that stuff in my ears, and it still gets me.'] },
  { id: 'suzu-count', hearts: 2, say: ['Suzu can tell you how many times the sails went round today. Me, I just know it was a good day.'], replies: [
    { you: 'You make a good pair', back: ['soft: We do. She knows how much. I know how heavy.'], replies: [
      { you: 'Which matters more?', back: ['Depends which end of the sack you’re holding.'] },
      { act: 'Pat his arm', back: ['happy: Ha! Look, now it’s on YOU. Welcome to the family.'] }] },
    { you: 'How do you know?', back: ['My arms are tired and my face hurts from laughing. If it’s only the arms, it was a Tuesday.'] }] },
  { id: 'handover', until: ['door', 4], hearts: 3, say: ['One day she’ll run this place better than I do. She already does it on Thursdays, and I don’t think she’s noticed.'], replies: [
    { you: 'Have you told her?', back: ['soft: I’m building up to it. I practise on the stone. It says “grrrrr”.'] },
    { you: 'What will you do then?', back: ['happy: Sit on that bench, get in the way, and tell her about push doors.'] }] },
  { id: 'good-advice', since: ['door', 4], say: ['laugh: EVERYBODY walks into it now! Twenty-two years they’ve been pushing that door, every one of them but me!'], replies: [
    { you: 'You need a sign', back: ['There IS a sign! It says “PULL”! They read it, they say, “That’s good advice,” and they PUSH!'], replies: [
      { you: 'I know that feeling', back: ['happy: Ha! Sit down! There’s a club! It was only me till Thursday!'] },
      { you: 'What does Suzu say?', back: ['She’s counting them. She’s got a whole page. She says it’s not the people who are wrong.', 'surprise: …Oh, no. She’s going to turn it round again.'] }] },
    { you: 'I walked into it too', back: ['laugh: Good! How’s the nose? Floury? Then it’s official!'] }] },
  { id: 'hold-it', since: ['door', 4], say: ['happy: I hold it open for people now. “After you,” I say. I’ve waited my whole life to say “after you” at that door.', 'I don’t even need to go in, half the time.'] },
  { id: 'half-each', since: ['door', 4], hearts: 3, say: ['We’ve got a new rule, me and Suzu. If something breaks, we each mend half of it and don’t tell.', 'soft: There’s been nothing broken since. But I’ve found two things that are mended.'], replies: [
    { you: 'Which half is yours?', back: ['laugh: The half with the big hammer. She does the half that works.'] },
    { you: 'She’ll run this place one day', back: ['soft: She does, on Thursdays. And since the door, on Fridays. I haven’t told her. I think she’s counting.'] }] },
  // while a moment plays
  { id: 'loaf', doing: 'loaf', say: ['This was a field, then it was a sack, then it was at Kiko’s, and now look at it. Home again.'], replies: [
    { you: 'How does it taste?', back: ['Like getting up early was somebody else’s good idea.'] },
    { act: 'Sniff the steam', back: ['happy: That’s it! Breathe in! The smell’s free, and it’s the best part!'] }] },
  { id: 'sieve', doing: 'sieve', say: ['Tap, tap, tap. The good stuff goes through, and the lumps stay behind and think about what they’ve done.'], replies: [
    { you: 'What happens to the lumps?', back: ['Second chance! Always. Round again. Hardly anybody’s a lump twice.'] },
    { you: 'It looks like snow', back: ['happy: Doesn’t it? Suzu used to stand under it with her tongue out. Last week, that was.'] }] },
  { id: 'cloud', doing: 'cloud', say: ['I only PATTED it! One pat! “Good sack,” I said, and it went off like a—', 'surprise: Is Suzu looking? How bad is it? Be kind.'], replies: [
    { you: 'You look like a dumpling', back: ['laugh: HA! Don’t tell Daikichi, he’ll put me in a bowl!'] },
    { you: 'I can’t see any flour', back: ['happy: You’re a terrible liar and a wonderful person.'] }] },
  { id: 'strong', doing: 'strong', say: ['No hands! Are you watching? Somebody has to be watching, or it’s just a man with a sack on his head!'], replies: [
    { act: 'Count out loud', back: ['Yes! Louder! …You skipped four! Suzu never skips four!'], replies: [
      { you: 'Four was wobbly', back: ['laugh: It WAS wobbly! That’s honest judging, that is!'] },
      { you: 'Shall I start again?', back: ['surprise: Start AGAIN? My neck’s only got one of these in it!'] }] },
    { you: 'What’s the record?', back: ['Suzu says it’s nine. I remember it as nearer a thousand.'] }] },
]
