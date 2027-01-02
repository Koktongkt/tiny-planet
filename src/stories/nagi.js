// He has made every float on this water. Then one comes in that he doesn't know. Part of the mystery of lost things.
// How a story is written: docs/characters/village-stories.md
const hook = { period: ['evening', 'night'], out: true }
export default {
  keep: { what: 'The tag from the end hook', end: 'It says “loose”. There was never anything wrong with that hook.', say: 'soft: There. That’s everybody in.' },
  chapters: [
    { title: 'Four on the tide', steps: [
      { with: 'nagi', when: { stage: 'tackleShop', place: 'at the tackle stall' }, todo: 'Nagi has had four floats come home.',
        say: ['happy: Four in one tide. Floats! They come home sometimes. They get tired of the view.', 'I know three of them, I painted their faces. But this one… I’ve never seen this one in my life.', '*It’s plain brown cork, and it’s as smooth as a pebble.'],
        replies: [
          { you: 'It hasn’t got any paint on', back: ['Not a lick. No coats, and no wish. It’s been getting by on its own merits.'] },
          { act: 'Turn it over', back: ['curious: It’s got scratches on its feet. Rows of them. …Somebody’s been counting.'] },
          { you: 'Not today', later: true, back: ['It’s been at sea. It won’t mind a sit-down.'] }],
        next: { say: ['Take them round for me? See who they look at. They’ll know their own people.'] } }] },
    { title: 'Who they look at', thanks: ['nagi', 'reed', 3], steps: [
      { any: [
        { with: 'angler', todo: 'Show Jiro the floats.', say: ['That’s mine. I took it off in the spring. It would keep going under, and then I had to do something about it.', 'Not that brown one. I’ve never been that busy in my life.'] },
        { with: 'dock boy', todo: 'Show Kenta the floats.', say: ['surprise: THAT’S where it went! I threw it to see if it’d come back! It DID! It only took a MONTH!', 'curious: Not that one. That one’s OLD. Why’s it all worn on its face?'] },
        { deed: 'heron', todo: 'Show the heron at the lake.', tell: 'He looks at it for a long time. Then he puts one foot on it, and he won’t discuss it.' }], todo: 'Find out whose floats they are.' },
      { with: 'fisherman', todo: 'Show the plain one to Gonta.', say: ['Line’s worn the wrong side. See?', 'That’s been fished backwards. All its life.'] }] },
    { title: 'The end hook', thanks: ['nagi', 'driftwood', 2], steps: [
      { with: 'nagi', by: 'hook', when: hook, todo: 'Be at the tackle stall when it closes.',
        say: ['*Everything goes back on its own hook.', 'Three out of four. That’s a good day. What did Gonta say about the other one?'],
        replies: [
          { you: 'It’s been fished backwards', back: ['…Say that again.'] },
          { act: 'Hold it out, back to front', back: ['soft: Don’t. Oh, don’t. There’s only one man who ever held it like that.'] }],
        next: { say: ['My first customer. I said, “Every float’s got a front.” He said, “It’s round.” And he laughed, and he took it out.', 'That’s his hook. The one at the end. I tell people it’s loose.', 'soft: I said I’d leave the lamp on till he was in.'],
          replies: [
            { you: 'How long ago was that?', back: ['soft: Twenty years. …It’s a very good lamp.'] },
            { act: 'Look up at the lamp', back: ['soft: I know. Everybody thinks I’m open late.'] }],
          next: { say: ['soft: Some nights I think, he got tired of it. And other nights I think the other thing.', 'surprise: Look there. Down in the groove. That’s yellow. That’s MY yellow. Two coats, that had, and a wish.'] } } }] },
    { title: 'Everybody in', hearts: 2, steps: [
      { with: 'nagi', by: 'hook', when: hook, todo: 'Go back to Nagi’s stall when it closes.',
        say: ['I counted the scratches. Twice. It’s one for every fish. Two hundred and six.', 'surprise: Two hundred and SIX! And he was doing it BACKWARDS!', 'happy: And the last one’s as neat as the first. That’s not a man in trouble. That’s a man having a lovely time.'],
        replies: [
          { you: 'He never wanted to stop', back: ['soft: No. He just never wanted to stop. And I’ve been up worrying about him since I was a lad.'] },
          { you: 'Your wish came true', back: ['soft: It did. Two hundred and six times. …And I’d only wished for the once.'] }],
        next: { say: ['*He hangs it on the end hook. It fits as if it had only been gone since lunch.', '*Every hook in the shop is full, except the heron’s, and nobody worries about a heron.', 'soft: There. That’s everybody in.', '*He puts his hand up to the lamp, and he leaves it there.'],
          replies: [
            { act: 'Turn the lamp out for him', lamp: true, back: ['surprise: …It’s very dark, isn’t it? No. I don’t like that at all. Put it back, put it back.'] },
            { you: 'You can put it out now', back: ['I could. I could, couldn’t I? …Only you’re out there most evenings.'] }],
          next: { say: ['There’s one I painted the colour of your scarf. I said it wasn’t for sale. It isn’t.', 'happy: It’s got its own hook. It’s next to his. Take it out, and don’t you hurry back.'] } } }] },
  ],
}
