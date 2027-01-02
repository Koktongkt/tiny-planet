// Thirty years ago somebody sent his good boots up the hill. The mud gave one of them back. Part of the mystery of lost things.
// How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'A buckle from a good boot', end: 'It came off when the boots went on. It’s worn down on the outside, like the heel.', say: 'soft: Leave it. That’s how he wore it.' },
  chapters: [
    { title: 'It gave something back', steps: [
      { with: 'farmer', todo: 'Tetsuo has found something in the mud.',
        say: ['Top gate gave something back. A boot. Not mine.', 'curious: Thirty years, it’s never given anything back. I don’t know what it wants.'],
        replies: [
          { you: 'Maybe it’s sorry', back: ['Hm. It’s got my father’s hat to be sorry about. You’d think it’d start there.'] },
          { you: 'Whose boot is it?', back: ['Somebody with one boot.'] },
          { you: 'Not today', later: true, back: ['It’s a boot. It’ll keep.'] }],
        next: { say: ['Walk the gates for me. All four. Listen at each one. If the mud’s got more to say, I’d sooner know.'] } }] },
    { title: 'Four gates', thanks: ['farmer', 'rice', 3], steps: [
      { any: [
        { deed: 'spill top', todo: 'Listen at the top gate.', tell: 'Low and round.' },
        { deed: 'spill high', todo: 'Listen at the gate below it.', tell: 'High and thin. You turn it down a little, and it goes round.' },
        { deed: 'spill mid', todo: 'Listen at the one below that.', tell: 'Round, and in no hurry at all.' },
        { deed: 'spill low', todo: 'Listen at the last gate.', tell: ['As round as the others. But when you look up, there’s the scarecrow.', 'You’ve never seen him from this side. He’s standing on one boot and a stick.'] }], todo: 'Listen at the four water gates.' },
      { with: 'farmer', todo: 'Tell Tetsuo what the gates said.',
        say: ['Well? What did they say?'],
        replies: [
          { you: 'The scarecrow’s only got one boot', back: ['He’s always only had one. I thought that was how he was made.'] },
          { act: 'Point across the field', back: ['What? The scarecrow? What about him?', 'surprise: …Oh.'] }],
        next: { say: ['Thirty years I’ve mended that shoulder. Same shoulder. He never complains. That’s how you know to check.', 'soft: I never checked his feet.'] } }] },
    { title: 'Good boots', thanks: ['farmer', 'turnip', 2], steps: [
      { with: 'farmer', by: 'boot', when: { on: 'mend', place: 'by the scarecrow' }, todo: 'Take him the boot. He mends that day.',
        say: ['It fits. Same heel. Worn down on the outside.', 'soft: I know that heel. I used to walk behind it.'],
        replies: [
          { you: 'They’re your father’s', back: ['He was here when I took the farm on. The scarecrow. I thought he came with it.'] },
          { act: 'Say nothing', back: ['…Hm. You stay quiet very well. I could use you on the farm.'] }],
        next: { say: ['Nobody gives a scarecrow good boots. Not unless they can’t get up here in them any more.', 'soft: He couldn’t do the rows, that last year. So he sent the boots.', 'soft: I say a farm should look as if there’s one more person coming. I thought I’d made that up.'] } }] },
    { title: 'One more person', hearts: 2, steps: [
      { with: 'farmer', by: 'hat', when: { period: 'evening' }, todo: 'Meet Tetsuo by the scarecrow.',
        say: ['That hat on the hut wall. My father’s spare. It’s no use to anybody on a wall.', 'You put it on him. I’ll only fuss.'],
        replies: [
          { act: 'Put the hat on the scarecrow', back: ['Bit to the left.'] },
          { you: 'You should do it', back: ['Then hold the ladder. And talk about something else. Turnips. Anything.'] }],
        next: { say: ['soft: …No. Leave it. That’s how he wore it.'] } },
      { with: 'farm wife', todo: 'Ask Sachi what she saw.',
        say: ['surprise: I looked up from the washing and somebody was standing at the end of the field, so I waved. I never wave at the scarecrow!', 'happy: And Tetsuo waved back at me from right next to him. BOTH arms. I’ve been married fifteen years and I’ve never seen both.'] }] },
  ],
}
