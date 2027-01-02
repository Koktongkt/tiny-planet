// She has most of a tune in her head, and it falls off at the same place every time. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'A smug little herring', end: 'It’s made of tin. Jiro says the tune is about the herring, strictly.', say: 'soft: …Who’s next, then?' },
  chapters: [
    { title: 'A step that isn’t there', steps: [
      { with: 'mio', when: { stage: 'fishShop', place: 'at the fish counter' }, todo: 'Mio has a tune that won’t stop.',
        say: ['surprise: It’s BACK. That tune. Since dawn! Dum, dum, da-DUM, and then a bit more, and then it falls off!', 'Every time, in the same place. It’s like a step that isn’t there. I’ve dropped two herrings.'],
        replies: [
          { act: 'Hum it back to her', hum: 1, back: ['laugh: Nearly! You’ve put a hat on it. But nearly!'] },
          { you: 'Where did you hear it?', back: ['I didn’t! It’s just in here, with the prices!'] },
          { you: 'Not today', later: true, back: ['Fine! Leave me with it! It’s only me and the haddock!'] }],
        next: { say: ['It’s got to be somebody’s. Would you carry it round for me? Somebody musical. Jiro’s got that flute.'],
          replies: [
            { you: 'Why don’t you go?', back: ['surprise: Me? Go up to a person, and HUM? …I’ve got fish to do. Look at all this fish.'] },
            { you: 'I’ll carry it', back: ['Keep it level! And don’t go past Sachi, or it’ll come back with soup in it!'] }] } }] },
    { title: 'Feet were cold', thanks: ['angler', 'lotus', 1], steps: [
      { with: 'angler', when: { at: 'dock', place: 'at the lake' }, todo: 'Carry the tune to Jiro, at the lake.',
        say: ['surprise: Go on, then. …Dum, dum, da… but that’s how mine STARTS, dear friend.', '*He plays it. It goes on from where Mio’s stops, and it turns round twice, and it climbs up to something.', '*Then it isn’t there any more.', 'And that’s all there is. Eleven years I’ve had it. I’ve never found out how it ends.'],
        replies: [
          { you: 'Where did you get it?', back: ['soft: From the reeds, I always say. It’s nicer. But no. I was standing up. And my feet were cold.'] },
          { act: 'Look at the place where it stops', back: ['soft: Yes. That’s just where I look, too. There’s never anybody there.'] }],
        next: { say: ['Take her my middle. It’s no good to me without an end on it.'] } }] },
    { title: 'In the queue', thanks: ['mio', 'clam', 3], steps: [
      { with: 'mio', by: 'counter', when: { stage: 'fishShop', place: 'at the fish counter' }, todo: 'Hum Jiro’s middle to Mio.',
        say: ['*You hum the middle. Mio joins in, and the two of you go up and up, and then you both fall off.', 'surprise: It’s the SAME STEP! His stops there too! How can there be a hole in two people?', '@nagi: Is that Jiro’s? He does that one in your queue. Every time he’s down. Two herrings, and hums the lot.', 'surprise: He HUMS? In MY queue?', '@nagi: He never gets to the end, poor man. You always shout.'],
        replies: [
          { act: 'Shout it, the way she does', back: ['surprise: …“Who’s NEXT, then?” Oh. Oh! Da-da DUM dum! It FITS! It goes ON there!'] },
          { you: 'What do you shout?', back: ['I don’t shout! I only say, “Who’s NEXT, th…” …Oh, no. Oh, it GOES there.'] }],
        next: { say: ['laugh: I’m the END! I’ve been the end of it all this time, and I’ve been yelling it at people!'] } }] },
    { title: 'Who’s next, then', hearts: 2, steps: [
      { with: 'mio', by: 'counter', when: { on: 'herring', place: 'expecting Jiro' }, todo: 'Be there when Jiro comes for herring.',
        say: ['*He’s in the queue, humming, and he’s looking at the ceiling. The tune turns round twice, and it climbs.', '*Mio doesn’t shout. She puts the scales down.', 'soft: …Who’s next, then?', '@angler: …', '@angler: surprise: Well, I’m blowed. It’s an actual question.'],
        replies: [
          { you: 'You buy your fish here?', back: ['@angler: There’s no bait on my hook, dear friend. A man’s got to eat.'] },
          { act: 'Hum it from the top', hum: 3, back: ['@angler: happy: Yes. YES. And now you, Mio. And… oh, that’s got a roof on it now. You could live in that.'] }],
        next: { say: ['@angler: My first week by the lake, I’d nobody to talk to. I came in here and asked a girl what she thought of a herring.', '@angler: laugh: She said it looked smug. I’d not laughed in a year. I hummed all the way home.', 'surprise: That’s when I came out from behind the SCALES! And you went home and made it up about ME?', '@angler: About the herring, strictly.'] } }] },
  ],
}
