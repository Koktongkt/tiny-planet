// Sota: Aiko's boy, bug catcher. All science, no indoors. Honest a moment after he has said the other thing.
export default [
  { id: 'club', until: 'club', say: ['Do you want to be in my explorer club? There’s a test. What’s got six legs and is your friend?'], replies: [
    { you: 'An ant', back: ['happy: Correct! It could’ve been a beetle too. Or a ladybird. It’s most friends, really.'] },
    { you: 'Three people', back: ['surprise: …That’s SIX LEGS. That’s not even wrong! You’re in!'] },
    { you: 'Is it hard?', back: ['It’s one question. I got it wrong the first time, and it’s my club.', 'happy: You asked a good question back, though. That’s exploring. You’re in!'] }] },
  { id: 'club-rank', after: 'club', say: ['I’ve given you a rank in the club. You’re Vice Beetle. I’m Beetle.', 'Momo’s the treasurer. We haven’t got any treasure. He says that’s how you can tell he’s guarding it.'] },
  { id: 'this-big', say: ['I found a beetle THIS big!', 'Well. This big. …You can’t see my hands getting closer, can you?'], replies: [
    { you: 'It’s still a good size', back: ['happy: It’s a GREAT size, for a beetle! He’d have to duck to get under a door. A small door.'] },
    { act: 'Hold your hands even wider', back: ['laugh: Nobody’s ever seen one THAT big! You win. You tell it next time.'] }] },
  { id: 'which-bug', say: ['curious: If you were a bug, which one would you be? You’ve got to say it fast.'], replies: [
    { you: 'A snail', back: ['surprise: That’s not a bug! …But they do take their house on holiday. All right. Allowed.'] },
    { you: 'A firefly', back: ['happy: You’d never have to go in when it gets dark. You’d BE the light!'] },
    { you: 'A beetle', back: ['happy: Me too! We could bump into each other and both say “ow”, in armour.'] }] },
  { id: 'bug-survey', say: ['I’ve asked everybody what bug they’d be. Mum said a butterfly, but one that’s asleep. Hoshino said a bookworm, for an HOUR.', 'Gonta said, “A crab.” I said that’s not a bug. He said, “You tell the crab.”'] },
  { id: 'firefly-you', after: ['which-bug', 1], say: ['I’ve told everyone you’re a firefly. So if the lanterns ever go out, they’ll come and get you.', 'soft: You don’t have to do anything. You’ve only got to turn up.'] },
  { id: 'knees', say: ['My left knee’s got a scab on it that looks just like the lake. It’s even got a jetty.', 'The other knee’s only got an ordinary one. I’m working on it.'] },
  { id: 'dug-up', say: ['Hoshino dug up my shoe! He did it with a tiny brush, and he was SO careful.', 'He wrote a label for it. “Shoe, child’s, Tuesday.”', 'happy: So I’m history now.'] },
  { id: 'nothing-out', say: ['If Mum asks, nothing’s got out.', 'It’s got a stripe on it. If you see it. It was in the sugar. It looked really happy.', 'I’m not worried. He knows where the door is. He came in by it.'] },
  { id: 'slipper', after: 'nothing-out', say: ['happy: We found him! The one with the stripe! He was in Mum’s slipper. So was Mum.', 'She jumped, and he jumped. It’s the first thing they’ve ever agreed on.'] },
  { id: 'names', until: 'club', say: ['I’ve run out of names. I’ve got four beetles called Captain, and when I shout it, none of them come.'], replies: [
    { you: 'Give them numbers', back: ['Hana says numbers make them sad. I asked Seven, and he did look a bit sad.'] },
    { you: 'Name one after me', back: ['surprise: Can I? One with great big feelers, then. He’ll have found the jam before anybody’s up.'] }] },
  { id: 'named-you', after: ['names', 1], say: ['I found the one that’s named after you! It was under a log, minding its own business.', 'I said your name, and it went straight under a leaf.', 'laugh: So it definitely knows it.'] },
  { id: 'whale', say: ['Kenta says there’s a bug in the sea as big as a house. He says it’s called a whale.', 'I’ve asked Mum for a bigger jar.'] },
  { id: 'pond-skater', say: ['There’s a bug that walks on top of the lake. Right on top! Nobody’s ever told it you can’t.', 'laugh: I had a go last summer. Somebody must’ve told me.'] },
  { id: 'up-early', period: 'morning', say: ['I was up before the birds! I know I was, because I woke one.', 'It looked at me just like Mum does before her tea.'] },
  { id: 'dont-look', stage: 'hunt', say: ['soft: Don’t look at it. If you look at it, it knows.'], replies: [
    { act: 'Look at the sky instead', back: ['soft: Perfect. Now we’re just two people who like clouds.'] },
    { act: 'Whistle a little tune', back: ['laugh: Too innocent! TOO INNOCENT! Now it’s suspicious!'] },
    { you: 'How do you catch one?', back: ['You get your net ready, and you wait for it to make a mistake. I make most of them, though.'] }] },
  { id: 'record', stage: 'ball', say: ['My best ever’s thirty-one kicks! But nobody saw. So it doesn’t count.'], replies: [
    { you: 'I believe you', back: ['happy: Then it counts! That’s how it works! Somebody’s just got to believe it!'] },
    { you: 'Then do it again', back: ['I’ve been trying since the spring. I think I used them all up in one go.'] },
    { act: 'Count for him', back: ['Four, five, keep going, six… You stopped to look impressed! You’ve got to do both!'] }] },
  { id: 'ant-town', stage: 'ants', say: ['You have to get right down. No, lower. There. Now you’re in their town. That’s the high street.', 'That one’s late. And that one’s carrying somebody who’s even later.', 'I’ve been here ages, and not one’s told me to help. It’s a really good town.'] },
  { id: 'jar-guest', stage: 'jar', say: ['He’s only visiting. I always ask first. I put the jar down, and if they walk in, that’s a yes.', 'If it’s a no, I say sorry and carry the jar away backwards. So they know I’m not cross.'] },
  { id: 'lantern-moon', stage: 'moths', say: ['soft: They think the lantern’s the moon. Nobody tell them.'], replies: [
    { you: 'Why not?', back: ['soft: Because they’ve come such a long way.'] },
    { you: 'Did you ever think so?', back: ['When I was little. I used to say good night to it. …I still do. It’d notice if I stopped.'] }] },
  { id: 'whole-name', stage: 'fiveMore', say: ['That was only my name. When Mum uses my WHOLE name, that’s when I run.', 'There’s one more after that, where she doesn’t say anything at all.', 'soft: I’ve only heard it once.'] },
  { id: 'thunder', stage: 'snail', say: ['This one’s called Thunder. I named him before he’d started moving.', 'He’s been past that pebble once already. Well. He’s been AT that pebble.'] },
  { id: 'wasps', hearts: 2, say: ['Can I tell you something? I’m a bit scared of wasps. Don’t tell the club.'], replies: [
    { you: 'I’m in the club', back: ['laugh: Oh no! …Then it’s a club secret. That makes it a much better club.'] },
    { you: 'I’m scared of the dark, a bit', back: ['soft: That’s only the same place with the moths out. You can borrow me. I’m good in the dark.'] },
    { you: 'So am I', back: ['happy: Both of us! So if one comes, we run the same way. That’s teamwork.'] }] },
  { id: 'lid', hearts: 3, say: ['The best bit isn’t catching them. Don’t tell anyone. It’s when you take the lid off.'], replies: [
    { you: 'What happens?', back: ['soft: They stop on the edge first. Only for a second. Like they’re checking they’ve got everything.'] },
    { you: 'Don’t you miss them?', back: ['A bit. But now the whole meadow’s full of bugs I know.'] }] },
  // since the last test (stories/sota.js): her rank goes up from time to time, and nobody explains it
  { id: 'nine-lids', since: ['club', 4], say: ['I’ve written it on the door. “Sota, nine lids, all on the same day.”', 'Mum read it, and then she went and looked in both her slippers.'] },
  { id: 'rank-first', since: ['club', 4], say: ['I’ve had a meeting with myself, and you’ve gone up. You’re Vice Beetle, First Class.', 'It’s the one after Vice Beetle.'] },
  { id: 'rank-grass', since: ['club', 4], after: 'rank-first', say: ['You’ve gone up again. You’re Grand Vice Beetle of the Long Grass.', 'I can’t say what it’s for. If I said what it’s for, it’d only be a reason.'] },
  { id: 'rank-admiral', since: ['club', 4], after: 'rank-grass', say: ['curious: You’re Admiral now. I’ve put it on the list, under Nobody Else.'], replies: [
    { you: 'Admiral of what?', back: ['It doesn’t say. You’d have to ask the list.'] },
    { you: 'Are you still Beetle?', back: ['happy: You can’t go up from Beetle. That’s the top. It’s round up there.'] }] },
]
