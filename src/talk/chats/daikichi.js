// Daikichi: big, warm, theatrical about soup. Everything is the best thing that ever happened.
export default [
  { id: 'missing', until: 'taste', say: ['curious: Something’s missing from the pot. I’ve tasted it nine times. Help me think.'], replies: [
    { you: 'Mushrooms', back: ['happy: Forest mushrooms! The brown ones. You’ve got a cook’s nose.'] },
    { you: 'More salt', back: ['surprise: Salt! Salt, I’m told! I put in salt before you were awake.'] },
    { you: 'Maybe nothing’s missing', back: ['…Nine spoons, and I never thought of that.', 'laugh: Maybe I just like tasting it.'] }],
    next: { say: ['My mother cooked by ear, you know. She’d listen to the pot, and say, “It’s ready to talk.”', 'curious: Go on, put your ear there. What do you hear?'], replies: [ { you: 'Bubbles', back: ['laugh: Small ones or big ones? Small ones are gossip. Big ones mean run.'] }, { act: 'Listen to the pot', back: ['soft: …You heard it, didn’t you? You’ve got the same face she had.'] }] } },
  { id: 'mushroom-pot', until: 'taste', after: ['missing', 0], say: ['happy: Mushrooms! You were right! I had to hide the last bowl from myself.'], replies: [
    { you: 'Did you find it?', back: ['laugh: I’m a very good hider and a better looker.'] },
    { you: 'Name it after me', back: ['Already did. On the board it just says “the good one”.'] }] },
  { id: 'spoon', say: ['See this ladle? Fourteen years. The handle’s newer. And the bowl’s newer.'], replies: [
    { you: 'So it’s a new ladle', back: ['surprise: Hush! It can hear you!'] },
    { you: 'It has your hand in it', back: ['happy: That’s it exactly. You put it better than I do.'] },
    { act: 'Nod at the ladle', back: ['laugh: It likes you. It doesn’t like everyone.'] }],
    next: { say: ['It fell in the harbour once. The whole ladle. Gonta fished it out and tried to charge me for it, by weight.'], replies: [ { you: 'Did you pay?', back: ['In noodles! He’s still eating it off. That was four years ago.'] }, { you: 'What a catch', back: ['laugh: That’s what he said! He’s got it on his list, between two mackerel.'] }] } },
  { id: 'clockwise', stage: 'cook', say: ['Clockwise for luck. The other way for flavour.', 'curious: Which one do you want today?'], replies: [
    { you: 'Luck', back: ['happy: Round she goes. Something nice before supper, you’ll see.'] },
    { you: 'Flavour', back: ['happy: A serious person! Mind the steam.'] },
    { you: 'What about both?', back: ['laugh: Then it just sits there looking at you. I’ve tried.'] }] },
  { id: 'lucky', after: ['clockwise', 0], say: ['curious: Well? I stirred for luck. Did anything nice happen?'], replies: [
    { you: 'It did', back: ['happy: Ha! I knew it. My arm ached for you.'] },
    { you: 'Not really', back: ['Then it’s still on its way. Broth is slow. Luck’s the same.'] }] },
  { id: 'steam', stage: 'cook', say: ['Put your face over that. Go on. That’s free, the smelling.'], replies: [
    { you: 'It smells like home', back: ['soft: …Now that’s going to keep me going all week.'] },
    { you: 'What’s in it?', back: ['Bones, ginger, patience. I’m out of patience, so mostly ginger.'] },
    { act: 'Breathe it in', back: ['soft: There. Shoulders down. That’s what it’s for.'] }] },
  { id: 'shout', stage: ['tout', 'stroll'], say: ['happy: Noodles! Hot noodles!', 'Was that loud enough? Oharu says they hear me at the pier.'], replies: [
    { you: 'A bit louder', back: ['laugh: NOODLES! …There. Something fell over in the bakery.'] },
    { you: 'They hear you in the hills', back: ['happy: Then the hills are welcome too.'] },
    { you: 'Try whispering', back: ['soft: Noodles… Oh, that’s rather mysterious. I like that.'] }],
    next: { say: ['My uncle sold sweet potatoes. He had a voice that could turn a cart round.', 'I’m only half as loud, but I’ve got twice the menu.'] } },
  { id: 'spatula', stage: 'stroll', say: ['I came out without thinking, and now I’m walking about with a spatula.'], replies: [
    { you: 'It looks official', back: ['laugh: Inspector of Lunches. Yes. I’ll take that.'] },
    { you: 'What if you need it?', back: ['Then I’ll be ready! You laugh, but a man has been caught short.'] }] },
  { id: 'hungry', say: ['hello: You’ve got the look. I know the look. When did you last eat?'], replies: [
    { you: 'I just ate', back: ['Then you’ve got room for a small one. A small one doesn’t count.'] },
    { you: 'I can’t remember', back: ['surprise: Can’t remember! Sit. Stand. No, sit!'] },
    { you: 'What look?', back: ['A sort of leaning. You were leaning at my pot.'] }],
    next: { say: ['There’s a rule at my stall. Nobody eats standing up when they’re sad.', 'Sit first, then the bowl, then the talking. In that order. It works on everyone.'], replies: [ { you: 'Even on you?', back: ['soft: …Mostly on me. I made the rule up on a bad Tuesday.'] }, { you: 'I’m not sad', back: ['happy: Good! Then you can stand, and get broth down your front like the rest of us.'] }] } },
  { id: 'rival', say: ['Kiko says bread is the best thing you can do with flour. I say noodles.'], replies: [
    { you: 'Noodles', back: ['laugh: Ha! Say it again, but turn towards the bakery.'] },
    { you: 'Bread', back: ['sad: And you said it so gently. That’s what hurts.'] },
    { you: 'Bread in the broth', back: ['surprise: …Get out. No, come back. Say that again.'] }],
    next: { say: ['We’ve been having this fight since we were seven, Kiko and me. She threw a roll. I threw a dumpling.', 'laugh: They met in the middle and fell in the pond. The ducks have never been so happy.'] } },
  { id: 'dunk', after: ['rival', 2], say: ['laugh: Bread in the broth. I did it at midnight so nobody would see.'], replies: [
    { you: 'And?', back: ['soft: Don’t tell Kiko. It was wonderful.'] },
    { you: 'I’m telling Kiko', back: ['surprise: You wouldn’t. You would! I’ll deny the whole loaf.'] }] },
  { id: 'rain-pot', weather: ['rain', 'drizzle'], say: ['happy: Rain! Best thing that can happen to a noodle man.', 'Nobody ever looked at a wet road and wished for salad.', 'soft: Come in close, out of the wet. There’s plenty of warm here.'] },
  { id: 'late', period: 'night', say: ['Night customers are my favourites. They never hurry the bowl.'], replies: [
    { you: 'Who comes this late?', back: ['Professor Hoshino, after a long day with one stone. Forgets to chew.'] },
    { you: 'When do you sleep?', back: ['laugh: Between the last bowl and the first bone. It’s plenty.'] },
    { act: 'Look at the stars', back: ['soft: Mm. Look at that. Like somebody spilled the salt.'] }],
    next: { say: ['And after the last one, I sit on that step with whatever’s left in the pot.', 'soft: It’s always one bowl. I’ve never worked out if I plan it, or if the pot does.'] } },
  { id: 'dream', hearts: 2, say: ['I wasn’t always noodles, you know. I was going to be a sailor.'], replies: [
    { you: 'What happened?', back: ['I got sick in a rowing boat. In the harbour. It was tied up.'] },
    { you: 'You’d have been a good one', back: ['laugh: I’d have been the cook. It all comes to the same pot.'] },
    { you: 'Do you miss it?', back: ['soft: When the horn goes, a little. Then somebody’s hungry.'] }],
    next: { say: ['I kept the hat. The sailor’s hat. I drain the spinach in it.'], replies: [ { you: 'Can I see you in it?', back: ['laugh: With the spinach or without? It makes a difference to the drips.'] }, { you: 'We could sail together', back: ['surprise: You and me? …I’d want land where I can see it. And a bucket.'] }] } },
  { id: 'first-bowl', hearts: 3, say: ['soft: The first bowl I ever sold, I’d burnt it. Ishi ate every drop and said nothing.', 'He came back next day, too. With a jug of water, just in case.', 'I’ve asked him about it since. He says, “What bowl?” Every time. For years now. “What bowl?”'] },
  { id: 'gonta-spice', say: ['Gonta told me yesterday that he doesn’t like spicy food. So I made his bowl mild. Very mild.', 'He ate it all, put down his chopsticks and said, “Not bad. Bit hot.”', 'laugh: There was a radish in it! One radish!'] },
  { id: 'steam-map', say: ['Watch the steam. When it leans to the bakery, we’ll have a dry day.', 'When it leans to the harbour, get the washing in.', 'And when it goes straight up and curls, somebody’s falling in love. That’s not weather. That’s just been my experience.'] },
  { id: 'star-band', say: ['curious: You’re looking at the stars on my headband. Everybody does, in the end.', 'Two stars. I gave them to myself. Nobody came round to check, so I checked.', 'happy: Lovely service, the soup was hot, would come again. Two stars.'] },
  { id: 'kenta-bowl', hearts: 1, say: ['Kenta carried a full bowl to the pier for me, all the way, at a run.', 'Didn’t spill a drop. I was so proud I nearly cried.', 'laugh: Then he told me he’d drunk half of it first. For balance.'] },
  // while a moment plays (docs/characters/village-moments.md)
  { id: 'taste', doing: 'taste', say: ['Shh. I’m tasting.', 'happy: …Oh, that’s good. Who made that? I made that!'], replies: [
    { you: 'You surprise yourself?', back: ['Every time! I turn my back for a minute and it goes and gets better.'] },
    { you: 'So it’s finished?', back: ['surprise: Finished? Soup’s never finished. You only stop it for a while, with a bowl.'] }] },
  { id: 'slurp', doing: 'slurp', say: ['Mmf. One moment. It’s rude to talk before the noodle’s all the way in.', 'There. A cook who won’t eat his own noodles, you turn round and walk out.', 'laugh: I’m my own best customer. I tip terribly.'] },
  { id: 'bowls', doing: 'bowls', say: ['happy: Two bowls, no hands to spare, and I feel like dancing! Stand back, or don’t!'], replies: [
    { you: 'What’s the occasion?', back: ['The broth came out right. It does that about once a month, and I never know why.'], replies: [
      { you: 'Write down what you did', back: ['laugh: I did, last time! It says “like yesterday, but happier”.'] },
      { you: 'Then we should celebrate', back: ['happy: This is me celebrating! This is as celebrating as I get with soup in my hands!'] }] },
    { act: 'Dance along', back: ['laugh: Left! No, my left! Mind the broth!'] }] },
  // since the soup was finished (stories/daikichi.js)
  { id: 'harbour-bowl', since: ['taste', 4], say: ['happy: Do you know what they ask for now? They don’t even say the name. They just point at the sea.'], replies: [
    { you: 'Can you still taste it?', back: ['laugh: Every morning. And every morning I say, “Oh, there you are.” Out loud. Kiko’s stopped asking.'] },
    { act: 'Look at the hat', back: ['soft: I put it on when nobody’s about. It fits better than it used to. Or I do.'] }] },
]
