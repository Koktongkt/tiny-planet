// Jiro: fishes the lake and is in no hurry to catch anything. Dry, round, content, and full of theories about one particular fish.
export default [
  { id: 'no-bait', say: ['I’ll let you in on something. There’s no bait on this hook.'], replies: [
    { you: 'Then how do you catch fish?', back: ['I don’t, mostly. But if I sit here with no rod, people ask me if I’m all right.'] },
    { you: 'Doesn’t that feel silly?', back: ['It did, the first year. Then I noticed how good my shoulders felt.'] }],
    next: { say: ['A rod’s a very good chair for your thoughts, that’s all it is. What do you do with yours?'], replies: [ { you: 'I walk them', back: ['happy: Walk them! Like a dog. Ah, that’s good. Do they pull?'] }, { you: 'I haven’t got any', back: ['Then you’re further along than I am. Don’t let anyone give you one.'] }] } },
  { id: 'walk-thoughts', after: 'no-bait', say: ['Took my thoughts for a walk, the way you do. Got as far as the bend.', 'laugh: One of them saw a heron and wouldn’t come back.'] },
  { id: 'old-one', until: 'mayor', say: ['There’s a fish in this lake older than I am. I call him the Mayor.'], replies: [
    { you: 'Have you seen him?', back: ['Twice. Once in the water, and once in the way the others were behaving.'], replies: [ { you: 'What’s he like?', back: ['Unhurried. Whiskers. Looked at my hook the way Ishi looks at a new hat.'] }, { you: 'Would you catch him?', back: ['And then what? Then it’s only a lake.'] }] },
    { you: 'I don’t believe you', back: ['Good. Nor did I. It’s much nicer to be talked round by a fish than by a person.'] }] },
  { id: 'mayor-news', until: 'mayor', after: 'old-one', say: ['The Mayor came by. Took the red fly, had a good look at it, and spat it out.'], replies: [
    { you: 'Were you cross?', back: ['happy: Cross! I’ve been waiting eleven years for his opinion.'] },
    { you: 'Which fly now?', back: ['The red one. He may come round to it. I did.'] }] },
  { id: 'moustache', say: ['curious: Be honest. The moustache. Is it doing anything for me?'], replies: [
    { you: 'It’s magnificent', back: ['It’s mostly to keep the soup out. But thank you. I’ll tell it.'] },
    { you: 'It’s a bit crooked', back: ['laugh: That’s the wind, on this side. If I ever fish the east bank it’ll straighten up.'] },
    { you: 'What’s under it?', back: ['surprise: Do you know, I’ve forgotten? A lip, I suppose. Let’s not wake it.'] }] },
  { id: 'gonta-rival', say: ['Gonta says lake fishing isn’t fishing. He says it’s sitting down next to water.', 'I said, “Yes.”', 'He thought about that all the way home, I could see it from here.'] },
  { id: 'patience', say: ['People call me patient. I’m not. Patient’s when you want something and you wait.', 'I’m just here.'] },
  { id: 'float', stage: 'fish', say: ['Watch the float with me. Don’t look at it. Look near it.'], replies: [
    { act: 'Look near it', back: ['happy: There. Everything else gets a bit louder, doesn’t it? That frog’s been going all day.'] },
    { you: 'Why near it?', back: ['Same as with cats. If you look straight at a thing, it’s got to decide what to do about you.'] }] },
  { id: 'spot', say: ['curious: If you had to stay in one spot, all day, which would you pick?'], replies: [
    { you: 'Under a tree', back: ['Hm. Good. Moving shade. You’d get four different seats without getting up.'] },
    { you: 'By the bakery', back: ['laugh: That’s not a spot, that’s a strategy.'] },
    { you: 'I couldn’t stay still', back: ['No. I can see that. You’re very good at arriving, though. Somebody has to be.'] }],
    next: { say: ['Do you want to know how I picked mine?'], replies: [ { you: 'Go on', back: ['I got tired, and I sat down. That was it. Then I just never found anything wrong with it.'] }, { you: 'Best view?', back: ['happy: It is now. It was a perfectly ordinary view till I’d looked at it for a few years.'] }] } },
  { id: 'kettle', say: ['I had a theory that fish like the sound of a kettle.'], replies: [
    { you: 'Do they?', back: ['No. But every angler within half a mile does. I met Tetsuo that way.'] },
    { you: 'How did you test it?', back: ['With a kettle, dear friend. And then with a biscuit. The biscuit got better results.'] }] },
  { id: 'mist', period: 'morning', say: ['soft: You’ve come at the right time. The lake hasn’t put its face on yet.'], replies: [
    { act: 'Sit down quietly', back: ['soft: Mm. …Mm. That’s all I had to say, really.'] },
    { you: 'It’s so still', back: ['It’s listening to find out what sort of day it is. Same as us. It’s usually a nice one.'] }] },
  { id: 'night-lake', period: 'night', say: ['The stars are in the water, look. All of them. I’ve got my line down right beside that bright one.', 'If it tugs, I’m going straight home and I’m telling nobody.'] },
  { id: 'rain-rings', weather: ['rain', 'drizzle'], say: ['Every drop makes a ring, and every ring thinks it’s going to reach the far bank.', 'happy: And do you know, one does, now and then. I give it a little nod.'] },
  { id: 'hurry', say: ['You came along that path at quite a lick. Something the matter?'], replies: [
    { you: 'I’m always like that', back: ['Ah. I had a cousin like that. Lovely man. Never once saw his own hat.'] },
    { you: 'I wanted to see you', back: ['surprise: Me? …Well. Well! Stand on the good board, then. That one there. It doesn’t squeak.'] }],
    next: { say: ['Did you see the water lily, on your way? No? It’s been there all week. It’s in no hurry either.'] } },
  { id: 'good-board', hearts: 2, say: ['I’ve oiled that board for you. The one that squeaked. I noticed you step over it.', 'It’s your board now. I haven’t told the lake. It’ll work it out.'] },
  { id: 'why-lake', hearts: 3, say: ['soft: I used to be in a great rush, you know. Before. You’d not have liked me.'], replies: [
    { you: 'What changed?', back: ['I dropped my watch in here. Leaned over to look for it, and it was the first time I’d stopped in a year.'], replies: [ { you: 'Did you find it?', back: ['happy: The Mayor’s got it. He’s never late for anything now.'] }, { you: 'I’m glad you dropped it', back: ['soft: So am I. Every single day. At about… oh, I couldn’t tell you.'] }] },
    { you: 'I’d have liked you anyway', back: ['soft: Hm. I’d have walked straight past you. That’s what frightens me about it.'] }] },
  // once his stories are over
  { id: 'council', since: ['mayor', 4], say: ['The council sat last night. The Mayor, and me, and your fly.', 'happy: Nothing was decided. It’s the best meeting I’ve ever been to.'] },
  { id: 'four-minutes', since: ['mayor', 4], say: ['curious: I tied another bad one this morning. In four minutes, with my coat on. Do you want to see?'], replies: [
    { you: 'It’s dreadful', back: ['happy: Isn’t it! I was so pleased. I thought I’d lost the knack.'], replies: [
      { you: 'Do another', back: ['Ah, no. One a day. You can’t rush a thing like that, or it starts coming out neat.'] },
      { you: 'I could help', back: ['laugh: You could not. You take care. I’ve seen you. It’d be ruined.'] }] },
    { you: 'Who’s it for?', back: ['soft: For the fellow in the hurry. I thought somebody ought to keep one of his.'] }] },
  { id: 'roof', since: ['tune', 4], say: ['I played it right through last night, with the end on. And then I sat there.', 'laugh: I didn’t know what to do next! I’d never got that far. So I went to bed. It was lovely.'] },
  // while a moment plays
  { id: 'flies', until: ['mayor', 4], doing: 'flies', say: ['Which one, which one. The blue’s a mayfly. The yellow’s a wasp with good manners.'], replies: [
    { you: 'What about the red one?', back: ['happy: It’s always the red one. I only open the tin so the others don’t feel left out.'] },
    { act: 'Point at the green one', back: ['Bold. That’s for days when you want to be noticed. I’ve not had one of those yet.'] }] },
  { id: 'dragonfly', doing: 'dragonfly', say: ['soft: Don’t. Move.', 'soft: She thinks I’m a post. It’s the nicest thing anybody’s thought of me all week.', 'soft: Look at those wings. Somebody took a great deal of trouble over that.'] },
  { id: 'nod', doing: 'nod', say: ['surprise: Hah! I’m awake. I was watching the float with my ears.'], replies: [
    { you: 'You were snoring', back: ['That’s a technique. It tells the fish there’s nobody dangerous here.'] },
    { you: 'What did you dream?', back: ['laugh: That I was fishing. I hadn’t caught anything there, either. Very true to life.'] }] },
  { id: 'flute', until: ['tune', 4], doing: 'flute', say: ['Oh! I didn’t know I had company. It’s only the one tune. I’ve never found out how it ends.'], replies: [
    { you: 'Play it again', back: ['happy: That’s just as well. It’s the sort that goes round. Like the lake.'] },
    { you: 'Who taught you?', back: ['The reeds. They’ve got the breath for it. I’ve only got the fingers.'] }] },
  { id: 'flies-shut', doing: 'flies', since: ['mayor', 4], say: ['You’ve got the good tin, I know. These are only the ones he’s already been rude about.'], replies: [
    { you: 'What are they for?', back: ['Company. I ask them what they think of the weather. They’re all in favour of it.'] },
    { act: 'Point at the red one', back: ['happy: Ah. Retired, that one. Eleven years’ service, and never once swallowed.'] }] },
  { id: 'flute-end', doing: 'flute', since: ['tune', 4], say: ['Hm? Oh, I know how it ends now. I was only going round the middle again.', 'happy: You can still like the stairs, you know, once there’s a roof.'] },
]
