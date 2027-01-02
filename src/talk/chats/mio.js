// Mio: runs the fish counter on the quay. Bright, brisk, keeps score of everything, and laughs at herself first.
export default [
  { id: 'guess-weight', say: ['Quick game. That blue one there. How heavy? Don’t think. Just say.'], replies: [
    { you: 'As heavy as a cat', back: ['laugh: A cat! In fish, that’s… hold on… that’s exactly right. That’s annoying.'] },
    { you: 'As heavy as a loaf', back: ['happy: One of Kiko’s, or one of the burnt ones? The burnt ones are lighter. She’ll tell you why.'] },
    { act: 'Hold out both hands', back: ['Up a bit. Down a bit. There! Your hands knew. You should let them talk more.'] }] },
  { id: 'weigh-again', after: 'guess-weight', say: ['I tried your game on Gonta. He said, “It weighs what it weighs.”', 'So I put him down as a draw. I’m winning, by the way. Four to one.'] },
  { id: 'prawn-count', say: ['Do you know how many legs a prawn’s got?'], replies: [
    { you: 'Ten?', back: ['surprise: Ten for walking! And then ten little ones for swimming. It’s showing off, honestly.'] },
    { you: 'Too many', back: ['laugh: That’s what I say when I’m peeling them. Every time. Out loud.'] }],
    next: { say: ['Would you want that many? Think of the socks.'], replies: [ { you: 'I’d have odd ones', back: ['happy: Twenty odd socks. You’d be the best-dressed prawn in the bay.'] }, { you: 'No, thank you!', back: ['Very sensible. I can hardly manage the two, and one of them’s always wet.'] }] } },
  { id: 'prawn-socks', after: 'prawn-count', say: ['I can’t look at a prawn now without thinking of socks. That’s you. You did that.', 'laugh: I asked a customer if she wanted hers in stripes.'] },
  { id: 'gull-war', say: ['There’s a gull who thinks he works here.'], replies: [
    { you: 'What does he do?', back: ['Quality control. He walks up and down, tuts, and leaves with a sardine.'], replies: [ { you: 'Is he any good?', back: ['happy: He’s never once been wrong. That’s what makes me so cross.'] }, { you: 'You could hire him', back: ['laugh: I’d have to pay him in fish. …Oh. Oh, I already do.'] }] },
    { you: 'Do you chase him off?', back: ['Every day. He comes back in through the other side, as a customer.'] }] },
  { id: 'ice', stage: 'fishShop', say: ['Go on, put your finger on the ice. Everybody wants to. I’ll look the other way.'], replies: [
    { act: 'Put a finger on it', back: ['laugh: Cold, isn’t it! You all pull the same face. Even Hoshino. Especially Hoshino.'] },
    { you: 'I wasn’t going to!', back: ['curious: You were looking at it the way Kenta does. That’s all I’m saying.'] }] },
  { id: 'arrange', stage: 'fishShop', say: ['I set them out by colour. Then by size. Then I move one, so it doesn’t look as if I tried.', 'And then somebody buys that one, and I have to start again. It’s a very slow sort of painting.'] },
  { id: 'oharu-first', say: ['Oharu taught me to sell. She said, “Talk about their mother, and wrap while you’re listening.”', 'I said, “What if I don’t know their mother?”', 'She said, “Mio, dear. That’s what the question’s for.”'] },
  { id: 'song', until: 'tune', say: ['curious: I’ve had a tune in my head since dawn. Dum, dum, da-DUM. What is that?'], replies: [
    { you: 'The harbour bell?', back: ['surprise: It IS! It’s the bell! We’ve been doing a duet! Should I be higher or lower than it?'], replies: [
      { you: 'Higher', back: ['happy: Da-DEEE! …Every gull on the roof just looked round. Lower, then. Lower.'] },
      { you: 'Lower', back: ['Dum, dum, da-dooom. Oh, that’s lovely. That’s a bell that’s had its supper.'] }] },
    { act: 'Hum the next bit', back: ['happy: Yes! And then… no. No, that’s where it falls off. Every time. It’s going to be a long day.'] }] },
  { id: 'nagi-string', say: ['Nagi untied his whole counter once, to see if it was one long piece of string.'], replies: [
    { you: 'Was it?', back: ['Nearly! He was one knot short. He’s never really got over it.'] },
    { you: 'Why?', back: ['laugh: I asked him that. He said, “Mio, how could you NOT?” And now I look at my own, and wonder.'] }] },
  { id: 'brave', say: ['What’s the strangest thing you’ve ever eaten? I’ll know if you’re fibbing.'], replies: [
    { you: 'Something Ume made', back: ['surprise: And you’re still standing? Let me shake your hand. No, the other one, this one’s been in the squid.'] },
    { you: 'A dare from Kenta', back: ['laugh: Was it the seaweed sandwich? It’s always the seaweed sandwich. He’s very proud of it.'] }] },
  { id: 'fresh-day', period: 'morning', say: ['The boats come in and everything’s silver for about ten minutes. The fish, the water, my boots.', 'Then the sun gets up, and it turns back into work. But I had the ten minutes.'] },
  { id: 'scrub', period: 'evening', say: ['Last job’s the scrubbing. I do it with the lamp lit, so it all shines and I feel like a ship.', 'happy: Good ship Mio. Smells of haddock. Never sunk.'] },
  { id: 'wet-day', weather: ['rain', 'drizzle'], say: ['laugh: You’re dripping on my floor! It’s all right, so’s everything else.'], replies: [
    { act: 'Shake like a dog', back: ['surprise: Ah! Oh, you’re as bad as Kenta! …Do it again, there’s Nagi coming.'] },
    { you: 'Sorry!', back: ['happy: Don’t be sorry. It’s a fish shop. You can’t make it any fishier.'] }] },
  { id: 'learnt', until: ['tune', 4], hearts: 2, say: ['soft: I used to be shy, would you believe it? I hid behind the scales. I’d just push the bag across.'], replies: [
    { you: 'What happened?', back: ['An old man asked my opinion on a herring, and I had one. It all came out. It’s never gone back in.'], replies: [
      { you: 'What was your opinion?', back: ['laugh: “Smug.” I said the herring looked smug! He bought two, and he’s been coming ever since.'] },
      { you: 'I’m glad it’s out', back: ['soft: So am I. It was ever so crowded behind those scales.'] }] },
    { you: 'I don’t believe you', back: ['laugh: Ask Oharu! She used to have to check I was still in there!'] }] },
  { id: 'best-spot', hearts: 3, say: ['When I hear your boots on the boards, I put the kettle on. I didn’t notice till Nagi said so.', 'soft: He said, “It’s not boiling because you’re thirsty, is it.” And I dropped a herring.'] },
  // once her story is over
  { id: 'whos-next', stage: 'fishShop', since: ['tune', 4], say: ['happy: “…Who’s next, then?” …That’s you! It’s your turn! I sing it now, did you notice?'], replies: [
    { act: 'Hum the beginning', back: ['laugh: Ooh, now it’s a queue AND a band. Nagi! Come in on the middle bit!'] },
    { you: 'You used to shout it', back: ['I still do, at the gull. He isn’t musical.'] }] },
  { id: 'the-end', since: ['tune', 4], say: ['The whole queue does it. They all hum up to the step, and then they stop, and they look at me.', 'laugh: And there I am with a flounder in each hand, and I’ve got to be the END.'] },
  { id: 'smug', since: ['tune', 4], say: ['Jiro was down for his two herrings. I said, “Smug?” And he said, “Smug.”'], replies: [
    { you: 'Is that all?', back: ['soft: That’s everything, that is. That’s eleven years of conversation.'], replies: [
      { you: 'What comes next?', back: ['We thought we might try “Good morning.” But we don’t want to rush it.'] },
      { you: 'Smug', back: ['laugh: SMUG! Ha! Oh, now there’s three of us!'] }] },
    { you: 'Does he still hum?', back: ['happy: Right to the end! And then he thanks the herring. Not me! The HERRING!'] }] },
  // while a moment plays
  { id: 'slippery', doing: 'slippery', say: ['surprise: It’s got away! It’s got… no! Got it! …No!', 'laugh: Every time! They wait till somebody’s watching. They’re worse than children.'] },
  { id: 'lobster', doing: 'lobster', say: ['happy: Say hello! He’s called Admiral. He isn’t for sale. He’s staff.'], replies: [
    { act: 'Shake his claw', back: ['laugh: Gently! Oh, he likes you. He did that to the last one and kept his button.'] },
    { you: 'What does he do?', back: ['He waves. That’s it. Sales have doubled.'] }] },
]
