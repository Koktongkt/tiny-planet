// Tetsuo: grows rice and says about as much as it does. Treats the scarecrow as staff. Hums, and denies it.
export default [
  { id: 'scarecrow-boss', until: ['boot', 2], say: ['The scarecrow’s been here longer than I have. He was already standing when I took the farm on.', 'I still feel I should ask him before I change anything.'], replies: [
    { you: 'Does he approve?', back: ['He’s never said no.'] },
    { you: 'What do you ask him?', back: ['Mostly about crows. He’s got strong views.'] }] },
  { id: 'mud', until: 'boot', say: ['There are four kinds of mud here. Good, better, boots-off, and the one by the top gate.'], replies: [
    { you: 'What’s wrong with that one?', back: ['Nothing wrong with it. It just doesn’t give things back.'], replies: [
      { you: 'Things like what?', back: ['Two boots. A bucket. My father’s hat.', 'We say good morning to it. Can’t hurt.'] },
      { you: 'I’ll walk round it', back: ['happy: Now you’re farming.'] }] },
    { you: 'Which one’s the best?', back: ['Boots-off. You feel it between your toes and you know what month it is.'] }] },
  { id: 'mud-gave-back', until: 'boot', after: ['mud', 0], say: ['The top gate gave something back this morning.', 'Not my boot. Somebody else’s boot. I don’t know what to make of that.'] },
  { id: 'humming', until: ['song', 3], say: ['Sachi says I hum along when she sings.', 'I don’t hum. That’s breathing.', 'If it happens to be in tune, that’s nobody’s business.'] },
  { id: 'one-grain', say: ['My grandmother said there’s a whole person in every grain. So we never left one in the bowl.'], replies: [
    { you: 'Was that true?', back: ['Truer than she knew. Every one of those has had somebody bent over it.'] },
    { you: 'That’s a lot of people', back: ['laugh: It is. I’ve eaten a fair-sized town.'] }],
    next: { say: ['What did they tell you, when you were small? To make you finish your plate?'], replies: [
      { you: 'That it would be sunny tomorrow', back: ['Ha. That’s a good one. And if it rained, whose fault was it?'] },
      { you: 'Nobody had to tell me', back: ['happy: Good eater. Best thing you can be, near a farm.'] }] } },
  { id: 'straight', say: ['Everybody asks how I keep the rows straight. I look at where I’m going, not at my feet.', 'It doesn’t work for anything else in life. I’ve tried it on stairs.'] },
  { id: 'day-off', say: ['If you had a whole day with nothing to do in it, what would you do?'], replies: [
    { you: 'Sleep', back: ['I’d wake at five anyway. The back knows.'], replies: [
      { you: 'And then what?', back: ['Lie there and listen to the water. Hear one gate running a bit fast. Get up and see to it.', 'So. That’s how my days off go.'] },
      { you: 'Teach your back to sleep in', back: ['laugh: You tell it. It’s never listened to me.'] }] },
    { you: 'Walk all round the planet', back: ['Could be done before supper, I’m told. I’ve never got past the bee farm. They keep giving me things.'] }] },
  { id: 'fast-gate', after: ['day-off', 0], say: ['I tried it. A lie-in. Got all the way to half past five.', 'Lay there feeling like a burglar in my own bed.'] },
  { id: 'daikichi-bowl', say: ['I went to Daikichi’s once and watched somebody eat a bowl of our rice. Didn’t say anything. Just watched.'], replies: [
    { you: 'Were they pleased?', back: ['They had a second one. I had to go outside for a bit.'] },
    { you: 'Did they notice you?', back: ['I should think so. I was about a foot away.'] }] },
  { id: 'old-friend', until: ['boot', 2], stage: 'repairScarecrow', say: ['Loose at the shoulder. Same one as last time.', 'He never complains. That’s how you know to check.'] },
  { id: 'next-season', stage: 'survey', say: ['See the four of them? One planted, one growing, one ripening, one cut. The whole year, all at once.'], replies: [
    { you: 'Which do you like best?', back: ['Whichever one I’m not standing in.'] },
    { you: 'It looks like a cake', back: ['Hm.', 'surprise: …It does, too. I’ve looked at that for thirty years.'] }] },
  { id: 'cake', after: ['next-season', 1], say: ['I told Sachi the paddies look like a cake. Now she can’t stop seeing it either.', 'laugh: She asked me which slice I was going to weed.'] },
  { id: 'gate-song', stage: 'checkWater', say: ['Hear that? High and thin means it’s too fast. Low and round means leave it alone.'], replies: [
    { act: 'Listen to the water', back: ['Round. Yes. You’ve got the ear.'] },
    { you: 'What is it now?', back: ['Round enough. A bit of a show-off, that one.'] }] },
  { id: 'dawn', period: 'morning', say: ['First hour’s the best. The water hasn’t made up its mind what colour to be.', 'You can stand here and nobody wants anything. Not even the rice.'] },
  { id: 'frogs-shift', period: ['evening', 'night'], say: ['I stop, the frogs start. We’ve never discussed it.'], replies: [
    { you: 'What do they do all night?', back: ['Complain, by the sound of it. But the work gets done.'] },
    { you: 'Do they get paid?', back: ['laugh: In mosquitoes. It’s the only wage on this farm that goes up.'] }] },
  { id: 'rain-work', weather: ['rain', 'drizzle'], say: ['People run when it rains. I never understood it.', 'This is the only helper I’ve got who never sends a bill.'] },
  { id: 'yui-loop', hearts: 2, say: ['Yui wants to tie the sheaves by herself. She does the first loop. I do the second.', 'soft: She could do the second one now. I haven’t mentioned it.'], replies: [
    { you: 'Why not?', back: ['Because then I’d be a man standing near a sheaf.'], replies: [
      { you: 'She’d still want you there', back: ['soft: …You think so? Hm. Third loop, maybe. There could be a third loop.'] },
      { act: 'Nod slowly', back: ['Hm. Yes. You understand it.'] }] },
    { you: 'I think she knows', back: ['surprise: …Do you? Then we’re both being very polite about it.'] }] },
  { id: 'third-loop', after: ['yui-loop', 0], say: ['happy: There’s a third loop now. I told her it’s for the wind.', 'She said, “Papa, that one’s only for you.” And tied it anyway.'] },
  { id: 'two-hats', until: ['boot', 3], hearts: 3, say: ['I’ve got two hats. This one, and the one on the hut wall. That was my father’s spare.', 'soft: I don’t wear it. I just like a farm to look as if there’s one more person coming.'] },
  { id: 'feet-first', since: ['boot', 4], stage: 'repairScarecrow', say: ['Shoulder’s fine. I do the feet first, these days.', 'soft: Good heel, that. It’ll see me out.'] },
  { id: 'good-morning', since: ['boot', 4], say: ['I say good morning to him now. Out loud. It took me thirty years to think of it.'], replies: [
    { you: 'What does he say?', back: ['Nothing. But he’s stopped looking over my shoulder.'], replies: [
      { you: 'What was he looking for?', back: ['soft: Somebody to notice his feet, I should think.'] },
      { act: 'Look over his shoulder', back: ['Hm. Crow. …You’re as bad as he is.'] }] },
    { you: 'He looks well', back: ['happy: Doesn’t he? It’s the boots. You stand different in good boots.'] }] },
  { id: 'one-hat', since: ['boot', 4], hearts: 3, say: ['I’ve got one hat now. This one. The other one’s out at work.', 'soft: There’s a nail on the hut wall with nothing on it. I look at it every day, and I’m pleased with it.'] },
  { id: 'not-my-name', since: ['song', 4], say: ['Sachi’s written the soup song down. She says she can’t remember who sings which bit.', 'So that’s all right, then.', '…That gate’s fine. I was only looking at it.'] },
  // while a moment plays
  { id: 'sharpen', doing: 'sharpen', say: ['Slow strokes. If you hurry a blade it only pretends to be sharp.'], replies: [
    { you: 'How do you know it’s done?', back: ['Hold it to the light. If you can see the edge, there’s still too much of it.'] },
    { act: 'Watch quietly', back: ['Hm. Most people talk. You can stay.'] }] },
  { id: 'onigiri', doing: 'onigiri', say: ['Sachi hides the plum. Some days it’s in the middle. Some days it’s in the corner, like a trap.'], replies: [
    { you: 'Where is it today?', back: ['Haven’t met it yet. I’m going in carefully.'], replies: [
      { you: 'Maybe there isn’t one', back: ['surprise: …She wouldn’t. No. She would. She’s done it before. I ate the whole thing in suspense.'] },
      { you: 'Good luck', back: ['laugh: Thank you. If I pull a face, that was it.'] }] },
    { you: 'Isn’t the middle better?', back: ['It’s tidier. But I’ve stopped falling asleep at lunch.'] }] },
  { id: 'frog', doing: 'frog', say: ['There’s a frog about. I can hear it as if it’s right next to me. Do you see one?'], replies: [
    { act: 'Look at his hat', back: ['What? Is it the hat? It’s a good hat.'], replies: [
      { you: 'It’s a very good hat', back: ['Thirty years I’ve had it. It’s never felt this heavy, mind. Must be the damp.'] },
      { you: 'Don’t move', back: ['…It’s up there, isn’t it.', 'How does it look? Comfortable? Then we’ll say no more about it.'] }] },
    { you: 'No frogs here', back: ['Strange. Sounds pleased with itself, too.'] }] },
  { id: 'crow', doing: 'crow', say: ['Don’t laugh. I was only showing the scarecrow how it’s done.', 'And now this one’s sat down. So either I’m very good at it, or very bad.'], replies: [
    { you: 'You can put your arms down', back: ['He’s only just got comfortable.'] },
    { you: 'You’re a natural', back: ['laugh: Tell him that. Quietly. I don’t want either of them upset.'] }] },
]
