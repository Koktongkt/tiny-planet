// She never names the fish. This one's called Margaret. How a story is written: docs/characters/village-stories.md
const stall = { stage: 'fishCounter', period: 'day', place: 'at her stall' }
export default {
  keep: { what: 'A small bucket', end: 'It has carried a mackerel, a flounder and something with spikes. They were all Margaret.', say: 'laugh: I’ve never in my life sold so many fish that I haven’t sold.' },
  chapters: [
    { title: 'Before I’m sensible', thanks: ['fishwife', 'shell', 2], steps: [
      { with: 'fishwife', when: stall, todo: 'Oharu has something in the end tray.',
        say: ['Don’t look in the end tray. …You looked. Well, that’s Margaret, and now nobody can eat her.', 'She looked up at me while I was wrapping her. They’re not supposed to look UP.'],
        replies: [
          { you: 'I thought you didn’t name them', back: ['I don’t, dear. She told me it herself. It’s all in the chin.'] },
          { you: 'What happens to her now?', back: ['That’s the trouble with a chin. She’ll have to go home, won’t she?'] },
          { you: 'Not today', later: true, back: ['Then I’ll put a wet cloth over her. She’ll only want to talk.'] }],
        next: { say: ['Take the bucket down to the pier, would you? Quick, before I’m sensible.'] } },
      { deed: 'margaret pier', todo: 'Let her go at the end of the pier.', tell: 'She looks up at you once, and then there’s only water.' }] },
    { title: 'A difficult night', thanks: ['fishwife', 'seaweed', 2], steps: [
      { with: 'fishwife', when: stall, todo: 'Oharu has news about Margaret.',
        say: ['surprise: You’ll never guess. She’s come BACK.', '*Margaret is brown and completely flat today, and both her eyes are on the same side.', 'Don’t look at me like that. She’s had a difficult night.'],
        replies: [
          { you: 'That’s a flounder', back: ['She’s TIRED, dear. You’d be flat.'] },
          { act: 'Nod very slowly', back: ['happy: You’ve got lovely manners. I’ve always said so.'] }],
        next: { say: ['The pier’s too close, that’s what it is. Try the rocks by the lighthouse. She likes a view.'] } },
      { deed: 'margaret rocks', todo: 'Let her go by the lighthouse.', tell: 'She lies there for a bit and looks at the view, with both eyes. Then she goes.' }] },
    { title: 'The same one', thanks: ['fishwife', 'grilledfish', 1], steps: [
      { with: 'fishwife', when: stall, todo: 'See how Margaret is today.',
        say: ['And here she is again. She’s cross, and I don’t blame her.', '*Margaret is round today, and she has spikes.', 'It’ll have to be the boat this time. Right out, where the pier goes quiet. Off you go.'] },
      { deed: 'margaret sea', todo: 'Take the skiff past the second buoy.', tell: 'She lets all her air out, and she’s gone. It’s very quiet out here.' },
      { with: 'fishwife', when: { period: 'evening' }, todo: 'Tell Oharu, when she’s closing up.',
        say: ['curious: Well? Did she go?'],
        replies: [
          { you: 'It’s never the same fish, is it?', back: ['No, dear. I’ve been doing this for thirty years. I can tell a flounder.'] },
          { you: 'She said thank you', back: ['soft: …Did she? Well. You’re as bad as I am. Sit down.'] }],
        next: { say: ['There’s one every day. There always has been. One of them looks up, and that’s that.', 'soft: If it’s always Margaret, then I’ve got one soft spot. If it’s a new one every day, I’m a woman who can’t sell fish.'],
          replies: [
            { you: 'How many have there been?', back: ['I never was good at counting. …About eleven thousand.'] },
            { you: 'Then say so. Put up a sign', back: ['surprise: A SIGN? “Oharu’s gone soft”? I’d be shut by Friday!'] }],
          next: { say: ['curious: …What would it say?'] } } }] },
    { title: 'One goes home', hearts: 2, steps: [
      { with: 'fishwife', when: stall, todo: 'There’s something new at Oharu’s stall.',
        say: ['*There’s a small sign by the end tray, and it leans a bit, as if it would like to hide behind the scales.', '*It says ONE GOES HOME EVERY DAY.', 'I put it up at seven. I thought they’d laugh.', 'And Ishi bought a bream. He looked at it, and it looked at him, and he said, “Could it be this one?”', 'surprise: And then there was a QUEUE! Masaru’s paid for the same mackerel twice! It’s still in the tray!', 'laugh: I’ve never in my life sold so many fish that I haven’t sold.'],
        replies: [
          { you: 'Everybody’s got a soft spot', back: ['soft: They have, haven’t they? They only wanted somewhere to put it.'] },
          { act: 'Buy the one that looks up', back: ['Put your money… no. Give it here. That’s what it’s for. You carry her.'] }] },
      { with: 'fisherman', when: { at: 'pier', place: 'on the pier' }, todo: 'Tell Gonta about the sign.',
        say: ['soft: I always put that one on the top. The one that looks. Thought Oharu would like to meet her.'] }] },
  ],
}
