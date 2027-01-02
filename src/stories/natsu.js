// Thirty-one steps in the dark, a jar of moss, and a story with an end. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'A bit of day, in a jar', end: 'Natsu’s mole got home. So does everybody, now there are seven jars.', say: 'happy: Only now it’s both our jobs. That’s a LOT less.' },
  chapters: [
    { title: 'Thirty-one steps', steps: [
      { with: 'big sister', when: { period: 'evening' }, todo: 'Natsu has been counting steps.',
        say: ['It’s thirty-one steps, the dark bit. From our step to Granny Ume’s. I’ve counted. I count everything.', 'I hold his hand and I say, “Don’t be scared.” It works on him every time.', 'sad: It’s sort of worn out on me, though.'],
        replies: [
          { you: 'What would help?', back: ['curious: The mole had a lamp. In the story. It thought it had caught a bit of day.'] },
          { you: 'I’ll walk it with you', back: ['You can’t be here EVERY night. …Can you? No. I worked it out. You can’t.'] },
          { you: 'Not today', later: true, back: ['That’s all right. It’ll be dark again tomorrow. It’s very reliable.'] }],
        next: { say: ['Only it can’t be a proper lamp. If it’s too bright, everything outside it gets darker. I’ve checked.', 'curious: You know the moss at the ruins? The sort that glows. That might be about right.'] } }] },
    { title: 'A bit of day', thanks: ['big sister', 'acorn', 4], steps: [
      { with: 'big sister', needs: { glowmoss: 3 }, todo: 'Bring Natsu three glowing moss.', hint: 'At the ruins, after dark', from: 'ruins',
        say: ['surprise: Oh! It isn’t bright at all. It’s just… not dark. That’s EXACTLY right.', 'I’ve got a jar. It had plums in. Momo says it still does.'],
        replies: [
          { act: 'Put the moss in the jar', back: ['soft: Look at it. It looks like it’s thinking.'] },
          { you: 'What will you call it?', back: ['A bit of day. That’s its name and it’s also what it is. Like Momo’s rock called Rock.'] }],
        next: { say: ['Now somebody’s got to walk it, to see if it works. I’d go, but I’ve got to mind Momo.', '…I’m not scared. I’ve only just got him to sit down.'] } }] },
    { title: 'And then?', thanks: ['old lady', 'lavender', 2], steps: [
      { deed: 'jar', when: { period: 'night', home: ['big sister', 'old lady'] }, todo: 'Carry the jar from Natsu’s to Ume’s.',
        walk: ['happy: THERE WAS A MOLE! AND IT WAS DARK! AND THE MOLE HAD A BIT OF DAY!', 'And it wasn’t heavy! It was a bit warm! And all the roots stopped humming, to look!',
          'And it didn’t know where it was going, but it could see its own feet! So it did the next bit!', 'curious: And then?', 'surprise: And then there was a door! And somebody was in!'] },
      { with: 'old lady', by: 'knock', when: { home: ['old lady', 'big sister'] }, todo: 'See what Granny Ume makes of it.',
        say: ['@big sister: happy: …THAT’S THE END! I DID AN END! IT’S GOT AN END!', 'So that’s what all the shouting is. I thought somebody had trodden on the mole.'],
        replies: [
          { you: 'It’s finished!', back: ['About time. I’ve had the first half over the herb beds every night since the spring.'] },
          { act: 'Give her the jar to hold', back: ['soft: Hm. That’s a good light. It doesn’t show the dust.'] }] }] },
    { title: 'Really tight', hearts: 2, steps: [
      { with: 'toddler', todo: 'Ask Momo about the dark bit.',
        say: ['Natsu’s scared of the dark bit. So I hold her hand. Really tight.', 'happy: I’m not scared. I LIKE the dark. It’s got my moon in it.', 'soft: Don’t tell her. She thinks it’s me.'],
        replies: [
          { you: 'I won’t tell', back: ['Okay. …Tell her a bit.'] },
          { you: 'You’re very brave', back: ['happy: I know. I’m two. …You can tell her a bit.'] }] },
      { with: 'big sister', todo: 'Tell Natsu. A bit.',
        say: ['surprise: He said WHAT?', 'surprise: He’s been looking after ME? He can’t even do his own shoes!'],
        replies: [
          { you: 'Every night', back: ['soft: …I thought he was squeezing because he was frightened. He was squeezing so I’D know.'] },
          { you: 'He said to tell you a bit', back: ['That’s his big secret voice. He used it for the acorn, too. …Don’t say I know.'] }],
        next: { say: ['I’m not going to stop holding on, though. It’s my job.', 'happy: Only now it’s both our jobs. That’s a LOT less.'] } }] },
  ],
}
