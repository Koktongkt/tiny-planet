// Nagi: makes the lines, reels and floats. Slow hands, big stories, and a professional respect for a good knot.
export default [
  { id: 'float-face', until: ['float', 2], say: ['Every float’s got a front and a back. Can you tell which this is?'], replies: [
    { you: 'That’s the front', back: ['happy: It is! How did you know? It’s the way it looks at you, isn’t it?'] },
    { you: 'It’s round', back: ['laugh: That’s what my first customer said. He’s still fishing backwards.'] },
    { act: 'Turn it over', back: ['Ah. Now you’ve seen its feet. You’ll have to introduce yourself.'] }] },
  { id: 'line-test', say: ['Here’s how you test a line. You tie it to something stubborn and lean.'], replies: [
    { you: 'What do you tie it to?', back: ['The counter, once. That’s why it’s got that little hop to it.'], replies: [ { you: 'Did the line hold?', back: ['happy: The line did beautifully. It was the building that wasn’t up to it.'] }, { you: 'What does Mio say?', back: ['She says next time I should tie it to Gonta. I did ask. He said “no” quite quickly.'] }] },
    { you: 'What’s the strongest?', back: ['Three thin ones twisted together. Never one thick one. I’d say that about people, too.'] }] },
  { id: 'asked-gonta', after: ['line-test', 0], say: ['I asked Gonta again. About leaning on him, for the line test.', 'He put his boots together and said, “Go on, then.” I leaned for a full minute.', 'laugh: Not a wobble. I’m thinking of selling him.'] },
  { id: 'listen-reel', stage: 'tackleShop', say: ['Shh. Put your ear by the reel. If it’s ticking, it’s dry. If it’s humming, it’s happy.'], replies: [
    { act: 'Listen', back: ['happy: Hear it? That’s a D. I tuned it to the harbour bell, so they don’t argue.'] },
    { you: 'What if it’s silent?', back: ['curious: Then it’s either perfect, or I’ve left a sandwich in it. It’s about half and half.'] }] },
  { id: 'colours', say: ['curious: Red float or yellow?'], replies: [
    { you: 'Red', back: ['You like to know where you stand. Good at sea. Terrible at hide-and-seek.'] },
    { you: 'Yellow', back: ['An optimist! It looks just like the sun on the water. You’ll lose it by lunch, and you won’t mind.'] },
    { you: 'Which do the fish like?', back: ['laugh: Fish! Nobody’s ever asked on their behalf. I’ll have to look into that.'] }],
    next: { say: ['I paint them all by hand, you know. Two coats, and a wish.'], replies: [ { you: 'What do you wish?', back: ['That it goes under. It’s the only thing I make where I hope to see it sink.'] }, { you: 'Do they come true?', back: ['Ask me about the ones I painted cross. Not a nibble. They could tell.'] }] } },
  { id: 'asked-fish', after: ['colours', 2], say: ['I looked into it. What colour the fish like.', 'I put six floats out and waited. They all went for the cork I’d dropped by accident.', 'happy: So brown. After all that paint.'] },
  { id: 'story-size', say: ['There’s a rule about fishing stories. You may add one hand’s length every year.', 'My best one’s due to turn into a whale this spring.'] },
  { id: 'knot-pride', say: ['Mina showed me a knot last week. I said I already knew it.'], replies: [
    { you: 'Did you?', back: ['Not even slightly. I went home and practised on the curtains. We can’t open them now.'] },
    { you: 'That was a fib!', back: ['laugh: It was! And it cost me a curtain. That’s justice.'] }] },
  { id: 'kenta-order', say: ['Kenta’s got a standing order with me. One hook, no point on it, and a bit of red wool.', 'I asked what he hopes to catch. He said, “Nothing, but I want it to look busy.”', 'happy: I’ve been in tackle all my life, and that’s the best brief I’ve ever had.'] },
  { id: 'mio-neighbour', say: ['Mio talks to the customers. I talk to the reels. Between us we’ve got the whole harbour covered.', 'She sold a man three mackerel this week who’d only come to ask me for string.'] },
  { id: 'waiting', say: ['What’s the longest you’ve ever waited for something?'], replies: [
    { you: 'A very long time', back: ['curious: Hm. And was it worth it, when it came?'], replies: [
      { you: 'Yes, all of it', back: ['happy: Then you’d make a good angler. They’re just people who’ve found that out about fish.'] },
      { you: 'I’d stopped wanting it', back: ['soft: Ah. That happens. I’ve a drawer of parts for a reel like that. I still oil them.'] }] },
    { you: 'I’m still waiting', back: ['happy: Ah, then your line’s still in. That’s the good part, that. Don’t wind up too soon.'] }] },
  { id: 'early-shop', period: 'morning', say: ['I open up early so I can hear the drawers. Hooks, then corks, then the squeaky one.', 'If I do it right, it nearly sounds like a tune. Nobody’s ever noticed. Till I told you.'] },
  { id: 'evening-shop', until: 'float', period: 'evening', say: ['Everything goes back on its own hook at night. If one’s empty, somebody’s out there having a lovely time.'], replies: [
    { you: 'Do you ever worry?', back: ['About the hook? No. About the somebody, a bit. I leave the lamp till they’re in.'] },
    { you: 'How many are out now?', back: ['Two. Gonta’s, and one I lent to a heron. It’s a long story, and he won’t discuss it.'] }] },
  { id: 'wet-line', weather: ['rain', 'drizzle'], say: ['Good day for selling hats. Shame I don’t sell hats.', 'I sold a man a very wide float this morning. He seemed happy enough under it.'] },
  { id: 'first-reel', hearts: 2, say: ['See the ugly reel, at the back? First one I ever made. It only winds one way.'], replies: [
    { you: 'Why keep it?', back: ['soft: Because it’s still trying. You can hear it. Every morning I give it one turn.'] },
    { you: 'It isn’t ugly', back: ['happy: Careful! It’ll hear you. It’s waited twenty years for that.'] }] },
  { id: 'your-float', until: ['float', 4], hearts: 3, say: ['I painted one the colour of your scarf. I didn’t plan it. It was just the pot that was open.', 'soft: It’s not for sale, that one. I like to have it where I can see it bob.'] },
  // once his story is over
  { id: 'full-rail', period: 'evening', since: ['float', 4], say: ['That’s every hook full, bar the heron’s. I’ve stopped asking him.', 'soft: The lamp’s only for you, these nights. I like having somebody to leave it on for.'] },
  { id: 'backwards', since: ['float', 4], say: ['I’ve been trying it his way. Backwards. Two hundred and six fish, I thought, there must be something in it.'], replies: [
    { you: 'Did it work?', back: ['laugh: Not a nibble. I don’t believe it was the float at all. I think they just liked him.'], replies: [
      { you: 'Will you tell him?', back: ['What, that it was him all along? …I might. I’ll put it on the back of a receipt.'] },
      { you: 'Try it sideways', back: ['curious: Sideways. …Don’t say things like that when I’ve got a shop to open.'] }] },
    { you: 'Is there really a front?', back: ['curious: …Do you know, I’ve only got my own word for it.'] }] },
  { id: 'its-feet', since: ['float', 4], say: ['curious: Let me see its feet, your float. …Good. Whatever’s on there, don’t you clean it off.', 'People always want to clean it. That’s not dirt. That’s a diary.'] },
  // while a moment plays
  { id: 'hooked', doing: 'hooked', say: ['curious: You haven’t seen a lure about, have you? Red. Blue feather. I had it in my hand.'], replies: [
    { act: 'Point at his cap', back: ['laugh: It’s behind me? It’s… oh, for goodness’ sake. Best cast I’ve made all month.'] },
    { you: 'What’s it worth?', back: ['happy: A great deal to me and nothing to a fish. …Why are you looking at my hat?'] }] },
  { id: 'whopper', doing: 'whopper', say: ['And it was THIS big! No, I tell a lie. THIS big!'], replies: [
    { you: 'It was smaller before', back: ['laugh: It’s still growing! It was only a young one when I started telling you.'] },
    { you: 'What happened to it?', back: ['It looked at me. I looked at it. It took my hat, and I respected that.'], replies: [ { you: 'A fish took your hat?', back: ['happy: It suited him! That’s why I got the orange one. So he’d know it was me.'] }, { you: 'Is any of it true?', back: ['Oh, yes. There was definitely a hat.'] }] }] },
]
