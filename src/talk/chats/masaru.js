// Masaru: general store keeper. Precise, polite, dry. Everything has a shelf, a price and a line in the book. Almost everything.
export default [
  { id: 'lost', until: 'gloves', say: ['Somebody left one glove here in the winter. I put it on the counter, where they’d see it.'], replies: [
    { you: 'Did they come back?', back: ['No. But two people have now brought me other gloves to keep it company.'], replies: [
      { you: 'So you have three', back: ['laugh: Three left hands. I’ve opened a new page for it.'] },
      { you: 'That’s rather sweet', back: ['It’s rather a lot of gloves. But yes.'] }] },
    { you: 'It isn’t mine', back: ['No, no. I measured your hands by eye the first day. Habit of the trade.'] }] },
  { id: 'glove-four', until: 'gloves', after: 'lost', say: ['There’s news about the glove. A right hand has come in. It doesn’t match any of them.', 'I’ve put them all in one box, and I’ve stopped asking questions.'] },
  { id: 'counting', say: ['I count everything twice. Once to know, and once because I enjoyed it.', 'Please don’t repeat that second part.'] },
  { id: 'string', say: ['May I ask you something about string?'], replies: [
    { you: 'Of course', back: ['happy: Thank you. Nobody ever says “of course”. Do you save it, or do you cut it?'], replies: [
      { you: 'I save it', back: ['I knew it. I have a drawer you’d like very much.'] },
      { you: 'I cut it', back: ['surprise: …I see. Well. It takes all sorts to fill a square.'] }] },
    { you: 'About string?', back: ['It’s a longer subject than people expect. It’s the nature of string.'] }] },
  { id: 'string-back', after: ['string', 0], say: ['I’ve been thinking about our string conversation. I hope I wasn’t too forward.', 'I don’t get to have it often.'] },
  { id: 'pencil', say: ['I bought a new pencil to replace the one I lost.', 'It’s been a very good week. I now have two behind this ear and one behind the other.'] },
  { id: 'tea-price', say: ['A child asked me what the most expensive thing in the shop was. I said, “The roof.”'], replies: [
    { you: 'Did they want to buy it?', back: ['laugh: They offered me a snail. I said I’d have to think it over.'] },
    { you: 'And the cheapest?', back: ['Advice. I can’t give it away.'] }] },
  { id: 'moustache', say: ['Forgive me. Is it straight? I trimmed it this morning without my glasses.'], replies: [
    { you: 'Perfectly straight', back: ['You looked for a very long time before you said that.'] },
    { act: 'Tilt your head a little', back: ['laugh: I see. So it’s you or me. Let’s both lean, and nobody will know.'] }],
    next: { say: ['My father’s went right out to here. People used to nod to it separately.', 'I’ve never had the shoulders for one like that.'] } },
  { id: 'dream', until: ['gloves', 5], say: ['I dreamed that everything in the shop came to the right number, the first time.', 'I woke up so happy that I came down and checked. We’re one candle short.'] },
  { id: 'kiko-bun', say: ['Kiko pays me in buns when she’s out of change. I’ve never known how to write that down.'], replies: [
    { you: 'What do you put?', back: ['“Sundries, warm.”'] },
    { you: 'Is it a good rate?', back: ['One bun is worth more at ten in the morning than at four. It’s a very lively market.'] }] },
  { id: 'jam-lids', stage: 'stock', say: ['Labels to the front. Always to the front. A jar should be able to look you in the eye.', 'Daikichi turns one round every time he’s in. He thinks I don’t know who does it.'] },
  { id: 'sums', stage: 'ledger', say: ['Seven, eight, nine… no, it’s quite all right. I’d much rather talk to you than to nine.'], replies: [
    { you: 'What are you adding up?', back: ['The week. It always comes to seven. I check in case.'], replies: [
      { you: 'Has it ever been eight?', back: ['It felt like it, when the train brought all that rice.'] },
      { you: 'Good to be careful', back: ['happy: Exactly. You’d make a fine shopkeeper. You’ve got the forehead for it.'] }] },
    { you: 'Sorry, go on', back: ['…Seven. Eight. What a kind person. Eight. Nine.'] }] },
  { id: 'corners', stage: 'wrap', say: ['It’s all in the corners. Anybody can do the middle of a parcel.', 'I sometimes think that about people.'] },
  { id: 'dust', stage: 'sweep', say: ['It comes in from the road, and I send it back to the road. We’ve been at it for years, the dust and I.'], replies: [
    { you: 'Who’s winning?', back: ['It is. But I’ve got the better broom.'] },
    { you: 'It looks very clean', back: ['happy: Thank you. Stand still a moment. …There. Now it does.'] }] },
  { id: 'air', stage: 'stroll', say: ['I’m only out for a minute. I’ve told the shop. I say it out loud when I leave, so that it doesn’t worry.', 'Aiko heard me once. She says goodbye to it as well now.'] },
  { id: 'shut', stage: 'closing', say: ['Nearly shut. But “nearly” is a generous word. Was there anything you needed?'], replies: [
    { you: 'I just came to say hello', back: ['soft: Then I’ll put you down as the last thing today. It’s a good place to end a page.'] },
    { you: 'Go and rest', back: ['I shall. I’ve got a chair, a cup, and a book about somebody else’s shop.'] }] },
  { id: 'why-store', hearts: 2, say: ['I wasn’t going to be a shopkeeper, you know. I was only minding it for an afternoon.'], replies: [
    { you: 'Whose was it?', back: ['An old lady’s. She went to see about a boat, and she sent me a postcard. It said, “You’re doing well.”'], replies: [
      { you: 'Did she come back?', back: ['soft: For tea, once a year, until she couldn’t. She always bought one candle, and she always paid.'] },
      { you: 'She was right', back: ['soft: Thank you. I keep the card in the till. It’s the only thing in there I don’t count.'] }] },
    { you: 'And you stayed', back: ['Nobody came to say the afternoon was over.'] }] },
  // while a moment plays
  { id: 'soroban', doing: 'soroban', say: ['Click, click, carry the one. My fingers know the answer first. They tell me when they’re ready.'], replies: [
    { you: 'Can I try a sum?', back: ['happy: Give me two numbers. Any two.'], replies: [
      { you: 'Twelve and thirty', back: ['Forty-two. You could have given me a hard one. That was kind.'] },
      { you: 'A lot and a bit more', back: ['laugh: Click… click… “Plenty.” It checks out.'] }] },
    { act: 'Listen to the clicks', back: ['soft: It’s a good sound, isn’t it? Like rain that knows where it’s going.'] }] },
  { id: 'sweets', doing: 'sweets', say: ['surprise: Ah. This is… stock control.'], replies: [
    { you: 'You’ve got sugar on your chin', back: ['Moustache. It’s on the moustache. That’s what it’s for.'] },
    { you: 'I saw nothing', back: ['happy: You’re a person of quality. The red ones are cherry. In case it comes up.'] }] },
  { id: 'tins', doing: 'tins', say: ['It’s perfectly under control. Please don’t clap. Please don’t breathe out.', 'The big one was meant to go at the bottom. I know. I KNOW.'] },
  { id: 'spintop', doing: 'spintop', say: ['Champion of the square, three summers running. I was nine. I don’t like to mention it.'], replies: [
    { you: 'You just mentioned it', back: ['laugh: It came up! It was spinning right there!'] },
    { you: 'How long can it spin?', back: ['On a good day? Long enough to forget what you were worried about.'] }] },
]
