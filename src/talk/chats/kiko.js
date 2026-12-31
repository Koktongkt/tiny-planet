// Kiko: quick, floury, thinks out loud. Talks shop, then forgets she was talking shop.
export default [
  { id: 'salt', say: ['surprise: Don’t look at this one. I was chatting with Ren and forgot the salt.'], replies: [
    { you: 'Can I have it anyway?', back: ['laugh: You’re kind. You’re also wrong. Try the crust, the crust is innocent.'] },
    { you: 'What did Ren want?', back: ['The end loaf. He always asks as if I might say no.'] },
    { act: 'Just look at it with her', back: ['soft: …It’s a handsome loaf, though. For a liar.'] }],
    next: { say: ['Ren’s drawing hands this week, by the way. Mine, mostly. They come out covered in flour even on paper.'], replies: [ { you: 'Did you see the drawing?', back: ['happy: One corner. I look very busy. I do look busy, don’t I?'] }, { you: 'You should hang it up', back: ['surprise: By the till! Then I could be in two places at once.'] }] } },
  { id: 'salt-again', after: ['salt', 0], say: ['happy: You! I salted it this time. Twice, actually. I got nervous.'], replies: [
    { you: 'So now it’s too salty?', back: ['laugh: Don’t. Masaru already asked if it came from the sea.'] },
    { you: 'I’d still eat it', back: ['happy: That’s it. You’re my official taster. There’s no pay.'] }] },
  { id: 'berry', until: 'stone-bread', say: ['curious: Quick question. Berries in the dough, or berries on top?'], replies: [
    { you: 'In the dough', back: ['happy: Purple bread! My gran would faint. I’m doing it.'] },
    { you: 'On top', back: ['A tart person. I should have known from your shoes.'] },
    { you: 'Both', back: ['laugh: Greedy. I like you.'] }],
    next: { say: ['curious: Now you’ve got me thinking. What would you put in, if it were your shop?'], replies: [ { you: 'Cheese', back: ['Cheese and berries. …No, hang on. Hang on! Where’s my pencil?'] }, { you: 'Nothing at all', back: ['laugh: Plain bread! You’d get on with Masaru. He says a filling is a loaf with a secret.'] }] } },
  { id: 'berry-done', until: 'stone-bread', after: ['berry', 0], say: ['laugh: So. Purple bread turns out grey. Delicious, and grey.'], replies: [
    { you: 'Call it stone bread', back: ['surprise: Oh, that’s good. Hoshino would buy six and study them.'] },
    { you: 'Did anyone buy it?', back: ['Kenta did. He said it looked like a cannonball. He meant it nicely.'] }] },
  { id: 'berry-tart', after: ['berry', 1], say: ['happy: I made your tart. Berries on top, like you said.'], replies: [
    { you: 'Is there any left?', back: ['sad: There was. Then Daikichi said he’d only try a corner.'] },
    { you: 'How was it?', back: ['happy: I hummed the whole time. That’s how I know.'] }] },
  { id: 'dough-mood', stage: 'knead', say: ['The dough’s sulking this morning. Feel that? No spring in it.', 'curious: What do you do with someone who’s sulking?'], replies: [
    { you: 'Leave them be a while', back: ['soft: Hm. Cloth over the bowl, then. Everyone rises better when nobody’s staring.'] },
    { you: 'Tickle them', back: ['laugh: That’s kneading! That’s exactly what kneading is!'] },
    { act: 'Watch her push and fold', back: ['soft: Push. Fold. Turn. There, it’s listening now.'] }],
    next: { say: ['Gran used to say dough picks up whatever you bring in with you. So I leave my bad moods by the coat hook.', 'laugh: You should see that hook. It’s hanging by a thread.'] } },
  { id: 'arms', stage: 'knead', say: ['Talk to me while I do this. My hands know the way, it’s my head that gets bored.'], replies: [
    { you: 'What do you think about?', back: ['Names for buns, mostly. I’ve got one called Gerald.'], replies: [
      { you: 'Which one’s Gerald?', back: ['laugh: The lopsided one. Don’t let him hear you ask.'] },
      { you: 'Hello, Gerald', back: ['happy: Oh, he’ll be impossible all day now.'] }] },
    { you: 'I could sing', back: ['happy: Sachi sings to her seedlings. My buns are terribly jealous.'] }] },
  { id: 'melon', stage: 'sell', say: ['hello: Melon bread! Two for a smile. That was a smile, I saw it.'], replies: [
    { you: 'Is there melon in it?', back: ['laugh: Not one bit. It only looks like one. Please don’t tell the melon.'] },
    { you: 'That was a yawn', back: ['Then you need two even more.'] },
    { you: 'Smile properly', back: ['happy: There it is. Best payment I’ve had all day.'] }],
    next: { say: ['You know who buys the most? Tanabe. He says they’re for the round. There are never any left by the first gate.'], replies: [ { you: 'Your secret’s safe', back: ['It’s his secret! I only sell it to him, twice a day.'] }, { you: 'I’ll take the round, then', back: ['laugh: Get in line, there’s a cap in front of you.'] }] } },
  { id: 'five', period: 'morning', say: ['I’ve been up since before the birds. I know because I told them good morning first.'], replies: [
    { you: 'Don’t you get tired?', back: ['Around noon I go a bit see-through. Then the second trays come out and I’m fine.'] },
    { you: 'What did they say?', back: ['laugh: They asked for crumbs. They always ask for crumbs.'] },
    { act: 'Yawn along with her', back: ['laugh: Oh no, don’t start me off!'] }] },
  { id: 'rain-crust', weather: ['rain', 'drizzle'], say: ['Rain gets into the crust, you know. Everything comes out soft today.', 'soft: It’s nice though, isn’t it. Rain on the roof, bread in the oven.'] },
  { id: 'last-tray', period: 'evening', say: ['Last tray’s out. This is when I find out what I did wrong all day.'], replies: [
    { you: 'What did you do wrong?', back: ['Flour in the till. Coins in the flour. I did it as a pair.'] },
    { you: 'What went right?', back: ['happy: …Nobody ever asks that one. Momo ate a whole bun. That went right.'] },
    { you: 'Sit down a minute', back: ['soft: One minute. Count it for me, I’ll cheat.'] }],
    next: { say: ['Then I sweep, and I turn the sign, and there’s a minute when the whole shop just ticks.', 'soft: The oven cooling down, I mean. Tick. Tick. I like that minute.'] } },
  { id: 'nose', say: ['curious: Be honest. Is there flour on my nose?'], replies: [
    { you: 'Yes', back: ['laugh: Left it there on purpose. It’s how people know I’m working.'] },
    { you: 'No', back: ['surprise: No? Then what have I been doing all day?'] },
    { you: 'It suits you', back: ['happy: Ha! Flattery gets you the big bun.'] }],
    next: { say: ['Hana drew a face in the flour yesterday. I kneaded round it as long as I could.', 'sad: Then it was a bun. A smiling one, at least.'] } },
  { id: 'birds', say: ['The sparrows have worked out which loaves I drop on purpose.', 'happy: One brought a friend yesterday. I’ve been recommended!'] },
  { id: 'gran', hearts: 2, say: ['This rolling pin was my gran’s. See the dent? That’s from the great pie argument.'], replies: [
    { you: 'What were they arguing about?', back: ['Lattice or lid. Forty years. They were both wrong, it’s crumble.'] },
    { you: 'Did she teach you?', back: ['soft: She never said a word. She just moved my hands. I can still feel it.'] },
    { act: 'Touch the dent', back: ['soft: Go on. Everyone does. It’s lucky by now.'] }],
    next: { say: ['She’d have liked you. She liked anyone who stood still long enough to be fed.'], replies: [ { you: 'I’d have liked her', back: ['soft: You’d have been terrified. And then very full.'] }, { you: 'You’re a lot like her', back: ['surprise: Am I? …I’m going to be useless for the rest of the day now.'] }] } },
  { id: 'worry', hearts: 3, say: ['sad: Can I say something silly? Some mornings I’m sure nobody will come.'], replies: [
    { you: 'I’ll always come', back: ['happy: Oh, now look. That isn’t flour in my eye.'] },
    { you: 'Then what happens?', back: ['Then Fuku comes, for one roll, and pretends she needs it. So I’m wrong every day.'] },
    { act: 'Stay with her a moment', back: ['soft: Thanks. That’s better than advice.'] }] },
  { id: 'gossip-cat', say: ['happy: Mochi came in this morning, walked the whole counter, looked at every loaf, and left.', 'Not one paw out of place. I felt inspected.', 'laugh: I think we passed.'] },
  { id: 'momo-bun', say: ['Momo paid me with a pebble today. Put it in my hand and closed my fingers over it. Very serious.', 'So I gave him his bun, and then I gave him his change.', 'laugh: Two smaller pebbles. He counted them.'] },
  { id: 'smell-road', say: ['You can tell the time by what the shop smells of. Yeast, then crust, then sugar.', 'Then soap, and then it’s me, asleep in a chair.', 'Come by at sugar. That’s when I’m nicest.'] },
  { id: 'rice-flour', hearts: 1, say: ['Tetsuo brought me rice flour to try. I made one bun with it. One.', 'happy: It bounced. I dropped it, and it bounced!', 'I haven’t told Tetsuo yet. I want to do it properly, with a drum or something.'] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'tray', doing: 'tray', say: ['happy: Straight out of the oven. Careful, the tray bites.', 'curious: Which one’s looking at you?'], replies: [
    { you: 'The shiny one', back: ['Everyone picks the shiny one. It’s only egg! A bit of egg, and they all turn into film stars.'] },
    { you: 'The one at the back', back: ['soft: Oh, good. I worry about the back ones. They never get chosen for being themselves.'] },
    { act: 'Breathe in very slowly', back: ['laugh: That’s the best bit, and I can’t charge for it.'] }] },
  { id: 'whisk', doing: 'whisk', say: ['Talk, I can’t stop. If I stop, it knows.', 'My arm’s been going since breakfast. The rest of me is on holiday.', 'laugh: Gran could do this and scold somebody at the same time. I’m still working up to the scolding.'] },
  { id: 'burnt', doing: 'burnt', say: ['surprise: You didn’t see any smoke. There wasn’t any smoke.'], replies: [
    { you: 'What smoke?', back: ['happy: That’s a true friend. You can come again.'] },
    { you: 'Is that a loaf or a rock?', back: ['laugh: Hoshino would say eight hundred years old, at least.'], replies: [
      { you: 'He’d put it in a case', back: ['With a little card! “Loaf. Baker was talking.”'] },
      { you: 'The birds might like it', back: ['sad: I offered. They took one look and walked away. Birds! Walked!'] }] }] },
]
