// Mio: runs the fish counter on the quay. Bright, brisk, keeps score of everything, and laughs at herself first.
export default [
  { id: 'guess-weight', say: ['Quick game. That blue one there. How heavy? Don’t think. Just say.'], replies: [
    { you: 'As heavy as a cat', back: ['laugh: A cat! In fish, that’s… hold on… that’s exactly right. That’s annoying.'] },
    { you: 'As heavy as a loaf', back: ['happy: One of Kiko’s, or one of the burnt ones? The burnt ones are lighter. She’ll tell you why.'] },
    { act: 'Hold out both hands', back: ['Up a bit. Down a bit. There! Your hands knew. You should let them talk more.'] }] },
  { id: 'weigh-again', after: 'guess-weight', say: ['I tried your game on Gonta. He said, “It weighs what it weighs.”', 'So I put him down as a draw. I’m winning, by the way. Four to one.'] },
  { id: 'prawn-count', say: ['A prawn’s got ten legs for walking, and then ten little ones for swimming. It’s showing off, honestly.', 'I can hardly manage the two, and one of them’s always wet.'] },
  { id: 'prawn-socks', after: 'prawn-count', say: ['I can’t look at a prawn now without thinking of the socks. Twenty! All of them wet!', 'laugh: I asked a customer if she wanted hers in stripes.'] },
  { id: 'gull-war', say: ['There’s a gull who thinks he works here. He walks up and down, tuts, and leaves with a sardine.'], replies: [
    { you: 'You could hire him', back: ['laugh: I’d have to pay him in fish. …Oh. Oh, I already do.'] },
    { you: 'Do you chase him off?', back: ['Every day. He comes back in through the other side, as a customer.'] }] },
  { id: 'ice', stage: 'fishShop', say: ['Go on, put your finger on the ice. Everybody wants to. I’ll look the other way.', 'laugh: You all pull the same face. Even Hoshino. Especially Hoshino.'] },
  { id: 'arrange', stage: 'fishShop', say: ['I set them out by colour. Then by size. Then I move one, so it doesn’t look as if I tried.', 'And then somebody buys that one, and I have to start again. It’s a very slow sort of painting.'] },
  { id: 'oharu-first', say: ['Oharu taught me to sell. She said, “Talk about their mother, and wrap while you’re listening.”', 'I said, “What if I don’t know their mother?”', 'She said, “Mio, dear. That’s what the question’s for.”'] },
  { id: 'song', until: 'tune', say: ['curious: I’ve had a tune in my head since dawn. Dum, dum, da-DUM. What is that?'], replies: [
    { you: 'The harbour bell?', back: ['surprise: I’ve tried it against the bell! It’s nearly a duet! Every gull on the roof looked round!'] },
    { act: 'Hum the next bit', back: ['happy: Yes! And then… no. No, that’s where it falls off. Every time. It’s going to be a long day.'] }] },
  { id: 'nagi-string', say: ['Nagi untied his whole counter once, to see if it was one long piece of string. He was one knot short.', 'laugh: I said, “Why?” He said, “Mio, how could you NOT?” And now I look at my own, and wonder.'] },
  { id: 'brave', say: ['What’s the strangest thing you’ve ever eaten? I’ll know if you’re fibbing.'], replies: [
    { you: 'Something Ume made', back: ['surprise: And you’re still standing? Let me shake your hand. No, the other one, this one’s been in the squid.'] },
    { you: 'A dare from Kenta', back: ['laugh: Was it the seaweed sandwich? It’s always the seaweed sandwich. He’s very proud of it.'] }] },
  { id: 'fresh-day', period: 'morning', say: ['The boats come in and everything’s silver for about ten minutes. The fish, the water, my boots.', 'Then the sun gets up, and it turns back into work. But I had the ten minutes.'] },
  { id: 'scrub', period: 'evening', say: ['Last job’s the scrubbing. I do it with the lamp lit, so it all shines and I feel like a ship.', 'happy: Good ship Mio. Smells of haddock. Never sunk.'] },
  { id: 'wet-day', weather: ['rain', 'drizzle'], say: ['laugh: You’re dripping on my floor! It’s all right, so’s everything else.'], replies: [
    { act: 'Shake like a dog', back: ['surprise: Ah! Oh, you’re as bad as Kenta! …Do it again, there’s Nagi coming.'] },
    { you: 'Sorry!', back: ['happy: Don’t be sorry. It’s a fish shop. You can’t make it any fishier.'] }] },
  { id: 'learnt', until: ['tune', 4], hearts: 2, say: ['soft: I used to be shy, would you believe it? I hid behind the scales. I’d just push the bag across.'], replies: [
    { you: 'What happened?', back: ['A man asked my opinion on a herring, and I had one. “Smug,” I said. It all came out. It’s never gone back in.', 'laugh: He bought two, and he’s been coming ever since.'] },
    { you: 'I don’t believe you', back: ['laugh: Ask Oharu! She used to have to check I was still in there!'] }] },
  { id: 'best-spot', hearts: 3, say: ['When I hear your boots on the boards, I put the kettle on. I didn’t notice till Nagi said so.', 'soft: He said, “It’s not boiling because you’re thirsty, is it.” And I dropped a herring.'] },
  // once her story is over
  { id: 'whos-next', stage: 'fishShop', since: ['tune', 4], say: ['happy: “…Who’s next, then?” …That’s you! It’s your turn! I sing it now, did you notice?'], replies: [
    { act: 'Hum the beginning', back: ['laugh: Ooh, now it’s a queue AND a band. Nagi! Come in on the middle bit!'] },
    { you: 'You used to shout it', back: ['I still do, at the gull. He isn’t musical.'] }] },
  { id: 'the-end', since: ['tune', 4], say: ['The whole queue does it. They all hum up to the step, and then they stop, and they look at me.', 'laugh: And there I am with a flounder in each hand, and I’ve got to be the END.'] },
  { id: 'smug', since: ['tune', 4], say: ['Jiro was down for his two herrings. I said, “Smug?” And he said, “Smug.”', 'soft: That’s everything, that is. That’s eleven years of conversation.', 'laugh: And then he thanked the herring. Not me! The HERRING!'] },
  // while a moment plays
  { id: 'slippery', doing: 'slippery', say: ['surprise: It’s got away! It’s got… no! Got it! …No!', 'laugh: Every time! They wait till somebody’s watching. They’re worse than children.'] },
  { id: 'lobster', doing: 'lobster', say: ['happy: Say hello! He’s called Admiral. He isn’t for sale. He’s staff.'], replies: [
    { act: 'Shake his claw', back: ['laugh: Gently! Oh, he likes you. He did that to the last one and kept his button.'] },
    { you: 'What does he do?', back: ['He waves. That’s it. Sales have doubled.'] }] },
]
