// A button that isn't off anything the family owns. It belongs to the mystery of lost things, and it had a sister (Koharu's).
// How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'A blue button with a star', end: 'Nobody knows how the buttons came down again. One was in the pocket it started from.', say: 'soft: And she’s been here all the time. She was only doing the washing.', 
    gives: { key: 'prize:festival', text: 'A blue festival jacket. It’s in your wardrobe at home.' } },
  chapters: [
    { title: 'Looking at coats', steps: [
      { with: 'mother', todo: 'Aiko is looking at people’s coats.',
        say: ['curious: I’ve still got this button. I’ve looked at every coat in the square. People do them up now when they see me.', 'It’s blue, it’s got a star on it, and it was in MY pocket. I don’t own stars. I own things with jam on.'],
        replies: [
          { you: 'I’ll ask round', back: ['happy: Would you? When I ask people things, they think somebody’s child has broken something.'] },
          { you: 'You could keep it', back: ['I nearly did. But it looks at me. It looks like somebody who’s sure we’ve met.'] },
          { you: 'Not today', later: true, back: ['Of course not. It can stay in with the sock.'] }] }] },
    { title: 'Sisters', thanks: ['mother', 'jam', 1], steps: [
      { any: [
        { with: 'masaru', todo: 'Show the button to Masaru.', say: ['Not one of ours. We don’t stock stars. I’d remember. There’d be a drawer.'] },
        { with: 'koharu', todo: 'Show the button to Koharu.', say: ['surprise: That’s the same as MINE! Mine’s the brave one! It lived in the MUD!', 'They’re SISTERS. You’ve got to take her. She’s got to go. …Tell her she can write to me.'] },
        { with: 'grandma', todo: 'Show the button to Fuku.',
          say: ['curious: Turn it over. There, in the back. That’s my knot. Nobody else ever bothers with the third loop.', 'Six of those, on a blue dress, for a girl who would NOT stand still to be pinned.'],
          replies: [
            { you: 'Who was it?', back: ['laugh: I shan’t say. Ask her what she was doing with her feet.'] },
            { act: 'Look at the star again', back: ['soft: I’ve a scrap of that blue in the bottom of my basket still. It never stays flat either.'] }] }], todo: 'Ask about the button.' }] },
    { title: 'Like being a lantern', thanks: ['mother', 'linen', 1], steps: [
      { with: 'mother', todo: 'Take both buttons to Aiko.',
        say: ['surprise: Fuku’s knot? But that would be… blue. With stars. Oh, no. Oh, don’t.', 'surprise: That’s MINE. That’s my dancing dress. I had it on every festival, until there was Sota.', 'I washed it to put away, and I hung it on the line, and the wind had it. I thought, well. That’s that, then.', 'laugh: That was nine years ago! What’s it doing in my POCKET?'],
        replies: [
          { you: 'It came home', back: ['laugh: By itself? In with the pegs? It might have SAID something.'] },
          { you: 'Do you miss it?', back: ['soft: The dress? No, it pinched. …I miss her a bit. The one who was in it.'] }],
        next: { say: ['Listen to me. I’ve got a stew on. Take them back to Fuku, would you? Before I put them somewhere safe.'] } }] },
    { title: 'Where the beat should have been', hearts: 2, steps: [
      { with: 'grandma', todo: 'Take the buttons back to Fuku.', say: ['Sent them back, has she? I thought she might. Leave them with me. It’s only an evening’s work.'] },
      { with: 'grandma', when: { period: 'evening' }, tomorrow: true, todo: 'Fetch the parcel from Fuku.', say: ['happy: Two buttons isn’t a dress. So I’ve put them where she’ll see them every day.', 'Take it to her door, would you? I’d only stand there and watch her open it.'] },
      { with: 'mother', by: 'parcel', when: { period: ['evening', 'night'] }, todo: 'Take the parcel to Aiko’s door.',
        say: ['surprise: That’s my apron. She’s put them on my APRON. …Oh, that wicked woman. I’m in it from the minute I get home.', 'curious: Is anybody looking? No? Then quick. One, and turn, and…'],
        replies: [
          { act: 'Clap where the beat should be', dance: true, back: ['laugh: HA! That’s exactly how badly Ishi played it! Don’t stop! Do it WORSE!'] },
          { you: 'Somebody’s looking', dance: true, back: ['surprise: Who? …Oh. Oh, he’s got his mouth open. Shut it, love, you’ll let the moths in.'] }],
        next: { say: ['@cap boy: surprise: Mum. MUM. You DIDN’T make it up.', 'soft: No. …No, I didn’t, did I?', 'soft: I thought I’d lost her. And she’s been here all the time. She was only doing the washing.'] } }] },
  ],
}
