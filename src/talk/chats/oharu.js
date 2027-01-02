// Oharu: sells the catch in the square. Warm, quick, never wrong about supper, and fonder of Gonta than she lets on.
export default [
  { id: 'supper', say: ['curious: Let me guess. You haven’t thought about supper.'], replies: [
    { you: 'How did you know?', back: ['It’s in the walk, dear. A person with supper sorted goes in a straight line.'] },
    { you: 'I have so!', back: ['happy: Then tell me. No, slowly. Start with the pan.'], replies: [ { you: 'Fish, with ginger', back: ['happy: Oh, you’ve been brought up properly.'] }, { you: 'Um. Bread?', back: ['laugh: Bread’s not supper, love. Bread’s what supper sits next to.'] }] },
    { you: 'Isn’t it still early?', back: ['That’s what Gonta says. Every day. At ten past seven.'] }] },
  { id: 'eyes', say: ['Always look a fish in the eye before you buy it.'], replies: [
    { you: 'What am I looking for?', back: ['Clear and bright, as if it’s just had an idea. Cloudy means it had it on Tuesday.'] },
    { you: 'It feels rude', back: ['laugh: It’s ruder not to! You wouldn’t buy a hat without a good look at it.'] }],
    next: { say: ['Works on people, too. That’s how I got my husband. Clear eyes. Smelled of bait.'], replies: [ { you: 'Does he still?', back: ['happy: Every day of the week. I’d think I was in the wrong house otherwise.'] }, { you: 'What did he see?', back: ['He says he saw a woman who gave him the right change. Romantic man.'] }] } },
  { id: 'wrong-change', after: ['eyes', 1], say: ['I asked him, you know. What he saw, the day we met. After you’d put it in my head.', 'soft: He said, “I gave you the wrong money on purpose. So I’d have to come back.”', 'laugh: Thirty years I’ve been telling that story wrong!'] },
  { id: 'names', until: 'margaret', say: ['I don’t name the fish. You mustn’t. I named one once.'], replies: [
    { you: 'What happened?', back: ['He was called Walter. We had cabbage that night.'] },
    { you: 'What would you name one?', back: ['surprise: Don’t you start! …Something with a hat. That one there looks like a Margaret. Oh, now look.'] }] },
  { id: 'margaret', until: 'margaret', after: ['names', 1], say: ['Well, I hope you’re pleased. I couldn’t sell Margaret.', 'I gave her to Gonta to put back, and he never asked why. He just took his hat off to her.'] },
  { id: 'gonta-words', say: ['Gonta said a whole sentence at breakfast.'], replies: [
    { you: 'What was it?', back: ['“This egg’s all right.” I had to sit down.'], replies: [
      { you: 'What did you say back?', back: ['“Thank you, dear.” And then I boiled him another, before he could take it back.'] },
      { you: 'Was it a good egg?', back: ['laugh: It was perfectly ordinary! That’s what made it so romantic.'] }] },
    { you: 'Is that a lot?', back: ['For a morning? That’s a speech, dear. I nearly clapped.'] }] },
  { id: 'voice', say: ['You need three voices to sell fish. One for “fresh”, one for “lovely”, and one for the cat.', 'The cat only listens to the first. He takes it as an invitation.'] },
  { id: 'recipe', say: ['curious: Go on then. Grilled, or in a pot?'], replies: [
    { you: 'Grilled', back: ['Salt, high fire, and leave it alone. That last part’s the hard part. People poke.'] },
    { you: 'In a pot', back: ['Ginger first. And don’t let it boil, or it’ll sulk and fall to bits. I know how it feels.'] },
    { you: 'Can I have both?', back: ['happy: Grill the top half and pot the tail. There, that’s a dinner party.'] }] },
  { id: 'poked', after: ['recipe', 0], say: ['curious: You poked it, didn’t you? The fish. I can tell.'], replies: [
    { you: 'Only once', back: ['laugh: Once! That’s what they all say. It’ll be a spatula next.'] },
    { you: 'I left it alone', back: ['surprise: You never. Then you’ve more patience than anyone in this square, and I’m counting Ishi.'] }] },
  { id: 'wrap', stage: 'fishCounter', say: ['Watch the wrapping. Fold, fold, tuck, and the tail pokes out at the end so you can carry it.'], replies: [
    { you: 'It looks like a present', back: ['happy: It is one. It’s only that you’ve paid for it.'] },
    { act: 'Copy her with a leaf', back: ['Fold, fold… no, dear, that’s a hat. It’s a good hat, mind you.'] }] },
  { id: 'smell', say: ['People say, “Oharu, doesn’t the smell bother you?” What smell?', 'laugh: I’m only teasing. I know. Shizuka lights incense when I walk past.'] },
  { id: 'dawn-ice', period: 'morning', say: ['First job’s the ice. Cold hands, warm kettle. Then the sun comes over the roofs and I forgive everybody.'], replies: [
    { you: 'Even Gonta?', back: ['happy: Him last. It gives me something to look forward to.'] },
    { act: 'Warm her hands in yours', back: ['soft: Oh! You daft thing. …Leave them there a minute, then.'] }] },
  { id: 'evening-close', period: 'evening', say: ['What’s left at this hour goes to whoever looks hungriest. It’s not charity. It’s tidying up.', 'And if the same three people look hungry every night, well. I never was good at counting.'] },
  { id: 'wet-square', weather: ['rain', 'drizzle'], say: ['Rain’s good for business. Everyone hurries in under the awning, and then they’ve got to look at something.', 'And the fish feel at home.'] },
  { id: 'keeps-tail', hearts: 2, say: ['I had the tail end put by for you, and then I ate it. I’m telling you because I’m honest.'], replies: [
    { you: 'Was it good?', back: ['happy: It was wonderful. I thought of you the whole way through.'] },
    { you: 'Oharu!', back: ['laugh: I know! I know. You weren’t here, and it was looking at me.'] }],
    next: { say: ['curious: How can I make it up to you?'], replies: [ { you: 'Tell me how it tasted', back: ['happy: Sweet. A bit of smoke. The skin went crack. There, now you’ve had half of it.'] }, { you: 'You don’t need to', back: ['soft: I know I don’t need to. That’s why it’s nice.'] }] } },
  { id: 'pier-lamp', hearts: 3, say: ['soft: I light the lamp by the pier a bit early. He thinks it’s so he’ll come home.'], replies: [
    { you: 'Isn’t it?', back: ['It’s so I can see him out there a bit longer. Don’t you tell him. He’d go red, and scare the fish.'] },
    { you: 'He told me about the lamp', back: ['surprise: Did he now. And what did he say? …No. Don’t. Let me have it as it is.'] }] },
  // once the stories are over
  { id: 'queue', since: ['margaret', 4], say: ['laugh: There’s a queue for Margaret in the mornings now. In slippers, some of them!'], replies: [
    { you: 'Who’s in it?', back: ['I don’t name the customers, dear. …Somebody with a cane. Somebody with flour on.'], replies: [
      { you: 'A woolly hat?', back: ['laugh: I said I don’t name them! …He takes it off to her, mind. That’s all I’m saying.'] },
      { you: 'And me', back: ['happy: And you. You’ve got your own place in it. Nobody stands there, I’ve noticed.'] }] },
    { you: 'Does she mind?', back: ['happy: Mind! She looks up at every one of them. She’s got a sense of occasion.'] }] },
  { id: 'chalk', since: ['margaret', 4], say: ['I do count them, now. With a bit of chalk, under the counter, where only I can see it.'], replies: [
    { you: 'How many is it?', back: ['soft: I’m on the second row. And about eleven thousand before that, but I wasn’t looking.'] },
    { you: 'Why count now?', back: ['Because I’m not hiding it any more. You can’t count a thing you’re busy not doing.'] }] },
  { id: 'on-the-front', since: ['biscuit', 4], say: ['I’m on the front of a BOAT, dear. At my age. I go down the long way round, so I can see myself come in.', 'laugh: I told Ume it’s only paint. She said, “It’s thirty coats of it.”'] },
  // while a moment plays
  { id: 'hawk', doing: 'hawk', say: ['laugh: FRESH TODAY! …Oh, hello, dear. I didn’t mean you. Well. I did mean you.'], replies: [
    { act: 'Shout it with her', back: ['happy: FRESH TODAY! Oh, you’ve got lungs! They heard that in the paddies.'] },
    { you: 'My ears!', back: ['laugh: That’s nothing. Gonta can hear me from his boat. He says he can’t. He can.'] }] },
  { id: 'dry', doing: 'dry', say: ['Sun, salt and string. That’s all it takes. My mother’s knot, too. It’s never dropped one.'], replies: [
    { you: 'How long do they hang?', back: ['Till they knock together like wood. Then they keep all winter, and so do you.'] },
    { you: 'They look surprised', back: ['laugh: So would you, dear. One minute you’re at sea, and the next you’re a decoration.'] }] },
  { id: 'octopus', doing: 'octopus', say: ['surprise: He was for sale! He’s changed his mind! Don’t laugh, he can tell.'], replies: [
    { you: 'I think he likes you', back: ['laugh: That’s eight arms’ worth of liking. I’ve only two to answer him with.'] },
    { act: 'Tickle an arm', back: ['happy: Ooh! That’s one off. Seven to go. Do the one by my elbow.'] },
    { you: 'You’ll have to keep him', back: ['And tell Gonta what? That I’ve met someone who holds on?'] }] },
  { id: 'cat', doing: 'cat', say: ['soft: He sits so nicely, doesn’t he. Never asks. He just looks at the fish, and then he looks at me.', 'That’s one sprat, on the house. I put it down as rent.', 'happy: He’s kept every mouse in this square off my flour for years, and I don’t even sell flour.'] },
]
