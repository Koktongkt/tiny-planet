// Suzu: the miller's daughter. Hears the wind change before anyone, counts the sails, writes it down, means every number.
export default [
  { id: 'turns', say: ['The sails have gone round four thousand and twelve times since Sunday. I’ve got it in my book.'], replies: [
    { you: 'You counted them all?', back: ['Not at night. At night I listen, and I do it in my head till I fall asleep. So nights are rounded down.'] },
    { you: 'Is that a lot?', back: ['It’s a normal amount for a happy mill. A sad one does about half.'] }] },
  { id: 'who-lends', until: ['ribbons', 4], say: ['Papa says the wind’s only borrowed. So I want to know who’s lending it.'], replies: [
    { you: 'Maybe it’s the trees', back: ['That’s what I thought! They wave it about. But then who do THEY get it from?'], replies: [
      { you: 'Other trees', back: ['surprise: All the way round! And it’s a round planet! So it never has to stop!', 'I need my book.'] },
      { you: 'The birds bring it', back: ['Under their wings, a little bit each. That’s very organised of them.'] }] },
    { you: 'What do you think?', back: ['Somebody very kind, who doesn’t write it down. I would write it down.'] }] },
  { id: 'round-wind', until: 'ribbons', after: 'who-lends', say: ['I did an experiment about the wind. I let go of a feather by the mill and ran round to see if it came back.', 'It didn’t. But I met Koharu, and SHE had a feather. So that’s still open.'] },
  { id: 'creaks', say: ['The mill’s got six creaks. Good morning, I’m heavy, that tickles, it’s going to rain, good night, and the other one.'], replies: [
    { you: 'What’s the other one?', back: ['We don’t know. It’s only done it twice. Papa took his hat off.'] },
    { you: 'Which one’s it doing now?', back: ['happy: Shh… that one’s “that tickles”. There’s a pigeon.'] }] },
  { id: 'creak-again', after: ['creaks', 0], say: ['It did the other creak again! Last night! I sat straight up in bed.', 'I’ve put it down as “pleased to see you”. I can always change it.'] },
  { id: 'latch', say: ['I oiled the latch, and now it doesn’t squeak, and I miss it.', 'So I’ve been doing the squeak for it when I go through.'] },
  { id: 'would-turn', say: ['If you had sails, what would you make them do? Ours only do flour.'], replies: [
    { you: 'Stir soup', back: ['happy: Daikichi would never sleep again! He’d live here!'] },
    { you: 'Rock a baby', back: ['soft: Oh, that’s good. One creak out, one creak back.'] }],
    next: { say: ['I’d make them write. One big letter every time they go round. What should the first word be?'], replies: [
      { you: 'Hello', back: ['Five turns. On a good wind that’s hardly any time at all. You could say it to the whole village before breakfast.'] },
      { you: 'Help', back: ['laugh: Everyone would come running, and it’d just be Papa and the push door!'] }] } },
  { id: 'spelling', after: 'would-turn', say: ['I drew the writing windmill in my book. Papa asked what happens if the wind stops halfway through a word.', 'So now somewhere there’d be a “good mor”. Just hanging there. All night.', 'laugh: We’re keeping it as flour.'] },
  { id: 'papa-joke', say: ['If Papa says anything about a roll, or a grind, or grain, please don’t laugh.', 'He keeps the ones people laugh at. He’s still got one from before I was born.'] },
  { id: 'book', say: ['My book’s nearly full. It’s got winds, turns, sacks, and things Papa’s sat on by mistake.'], replies: [
    { you: 'What’s he sat on?', back: ['A pie. A kite. The other book.'] },
    { you: 'Am I in it?', back: ['Yes. You’re under “winds”. You come from a different direction every day.'] }] },
  { id: 'under-sails', stage: 'count', say: ['…eight, nine, ten. Sorry. You can’t stop in the middle of a ten.'], replies: [
    { you: 'What happens if you do?', back: ['You have to carry it round with you all day until you can put it down.'] },
    { you: 'Eleven', back: ['laugh: Don’t! …Eleven. Thank you. That was a good one.'] }] },
  { id: 'smells-wind', stage: 'breeze', say: ['Lick your finger and hold it up. Whichever side’s cold is where the wind comes from.', 'Papa does it with his whole head. He just leans out and says “brr”.'] },
  { id: 'number-sack', stage: 'stamp', say: ['Every sack gets a mark. If you put it on crooked, the flour doesn’t mind, but I do.'], replies: [
    { you: 'Can I see one?', back: ['happy: There. See the corner? That’s the best corner I’ve ever done. It’s going to Kiko.'] },
    { you: 'Crooked is friendlier', back: ['surprise: …That’s going in the book. I don’t agree with it. But it’s going in.'] }] },
  { id: 'rain-mill', stage: 'shelter', say: ['When it rains, the mill stands very still and drips. I think it’s having a bath.', 'Papa says it’s only wet. But he does knock before he goes in.'] },
  { id: 'first-wind', period: 'morning', say: ['I heard it change this morning, before it was light.', 'It was coming from the lake, and then it turned over, like somebody in bed.'] },
  { id: 'night-creak', period: ['evening', 'night'], say: ['Listen. That’s the good-night creak. It does it when the sails cool down.'], replies: [
    { act: 'Whisper good night to it', back: ['soft: …It did it twice. It never does it twice.'] },
    { you: 'Do you say it back?', back: ['Every night. Papa does as well, but he thinks I’m asleep.'] }] },
  { id: 'papa-numbers', hearts: 2, say: ['Papa says he can’t count. He can. He gets it wrong on purpose, so that I’ll put it right.'], replies: [
    { you: 'How did you find out?', back: ['I heard him do the sacks by himself once. He got it exactly right. Then I came in and he said, “About forty?”'], replies: [
      { you: 'What was it really?', back: ['Sixty-three. I said, “Papa, honestly.” And he looked so pleased.'] },
      { you: 'Did you tell him?', back: ['soft: No. I like putting it right. We’d both miss it.'] }] },
    { you: 'That’s sneaky', back: ['happy: It’s the nicest sneaky there is.'] }] },
  { id: 'suzu-mill', hearts: 3, say: ['When it’s my mill I’m not going to change anything. Only the door. I’m going to make it a door you can pull.'], replies: [
    { you: 'For your papa?', back: ['soft: He’ll push it. He’ll have got used to it by then. But he’ll laugh so much.'] },
    { you: 'You’ll be a good miller', back: ['happy: I’ll be a loud one! You’ve got to be, or the mill doesn’t know you’re home.'] }] },
  // while a moment plays
  { id: 'listen', doing: 'listen', say: ['Shh. It’s about to change. It always takes a little breath first.'], replies: [
    { act: 'Close your eyes too', back: ['soft: …There. Did you feel it go past your ear? It’ll be from the hill by tonight.'], replies: [
      { you: 'I felt it!', back: ['happy: Papa’s never felt it! He just says, “Is it lunch?”'] },
      { you: 'What does it sound like?', back: ['Like somebody who’s just remembered something nice.'] }] },
    { you: 'How can you tell?', back: ['The sails go from “hoo” to “hoom”. Once you know, you can’t not know.'] }] },
  { id: 'kite', doing: 'kite', say: ['I’m only borrowing this bit of wind! I’ll give it back when I’m done!'], replies: [
    { you: 'It’s so high!', back: ['happy: It can see the lake! It can see Kiko’s chimney! It’s pulling, it wants to go and look!'] },
    { you: 'What if you let go?', back: ['surprise: Then it wouldn’t be flying. It’d just be lost with a good view.'] }] },
  { id: 'dizzy', doing: 'dizzy', say: ['I wanted to see what the sails see. They see EVERYTHING, and it all goes sideways, and there are two of you.'], replies: [
    { you: 'Which one’s me?', back: ['laugh: The one that’s standing still! No. The other one. No!'] },
    { act: 'Wobble as well', back: ['laugh: Stop it, stop it! Now the MILL’S laughing!'] }] },
  { id: 'ghost', doing: 'ghost', say: ['Booooo. I am the ghost of the old mill. Who dares to walk on my… is that you? I can’t see. The holes have gone round the side.'], replies: [
    { act: 'Scream', back: ['laugh: YES! Finally! Papa only said, “Mind the step, love.”'] },
    { you: 'What do you want, ghost?', back: ['I want… flour. And justice. And a biscuit.'], replies: [
      { you: 'What sort of biscuit?', back: ['laugh: Ghosts can’t have crumbs. So a very neat one.'] },
      { you: 'Justice for what?', back: ['For the pie that Papa saaaat on.'] }] }] },
]
