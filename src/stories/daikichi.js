// What has been missing from the noodle pot for fourteen years. How a story is written: docs/characters/village-stories.md
const bakery = { period: ['day', 'morning', 'evening'], stage: ['knead', 'sell'], place: 'at the bakery' }
export default {
  keep: { what: 'A little dish of sea salt', end: 'Daikichi was going to be a sailor. Now the sea comes to him, in the soup.', say: 'happy: I always thought I’d have to go out and fetch it. And it comes in by itself. Twice a day!' },
  chapters: [
    { title: 'Nine spoons', steps: [
      { with: 'cook', todo: 'Daikichi is frowning at his soup.',
        say: ['curious: I’ve fixed this soup every day for fourteen years, and it’s STILL not right.', 'sad: It’s good! It’s very good. And then it stops, just before the end. Like somebody going out of a room.'],
        replies: [
          { you: 'What’s missing?', back: ['laugh: If I knew that, I’d be famous. And thin, from all the bowing.'] },
          { act: 'Put your ear to the pot', back: ['curious: Anything? No. It goes quiet when you ask it. My mother would have had it talking.'] },
          { you: 'Not today', later: true, back: ['It’s waited fourteen years. It can wait till you’ve had your lunch.'] }],
        next: { say: ['happy: I’m too close to it, that’s my trouble. Bring me something. Anything. Whatever YOU would put in.'] } }] },
    { title: 'Whatever you would put in', thanks: ['cook', 'soup', 1], steps: [
      { with: 'cook', oneOf: ['herbs', 'ginger', 'berries'], todo: 'Bring Daikichi something for the pot.', hint: 'Berries and herbs grow all over',
        say: ['curious: What have you got? No, don’t say it. Hand it over. The spoon will tell me.'],
        replies: [
          { act: 'Give him herbs', give: 'herbs', back: ['happy: Oh, that’s fresh! That’s like opening a window. …It isn’t it.'] },
          { act: 'Give him ginger', give: 'ginger', back: ['laugh: Ha! That’s a slap from a friend. …It isn’t it.'] },
          { act: 'Give him berries', give: 'berries', back: ['surprise: Sweet! You’ve made it blush! …Don’t tell Kiko. And it isn’t it.'] }],
        next: { say: ['curious: You know what’s odd? I put the spoon down, and I thought, it’s nearly there. And then the feeling went.', 'It does that every day, at the same time. You could set a clock by it.'],
          replies: [
            { you: 'When, exactly?', back: ['When? …I’ve never looked. I’m always holding a spoon. Ask Kiko. She misses nothing.'] },
            { you: 'I’ll find out', back: ['happy: Would you? Ask Kiko. She’s been watching me go wrong since we were seven.'] }] } }] },
    { title: 'When the horn goes', thanks: ['fisherman', 'sardine', 2], steps: [
      { with: 'baker', when: bakery, todo: 'Ask Kiko when the feeling goes.',
        say: ['curious: Every day at the same time? Oh, that. That’s when the boat comes in. The horn goes, and he stops stirring.', 'surprise: He just stands there with the spoon up. Every day. I thought he knew!',
          'laugh: He was going to be a sailor. He was sick in a boat that was tied up. I laughed for a week.', 'soft: I wish it had only been a day.'] },
      { with: 'fisherman', todo: 'Ask Gonta about Daikichi and the sea.',
        say: ['Daikichi? Asks me what the sea’s like. Every bowl. Never asks about the fish.', 'I say wet.'],
        replies: [
          { you: 'He misses it', back: ['soft: Hm. He’s never been. …You can, though. Miss a thing you’ve never been to. Take him some salt.'] },
          { you: 'What could I take him?', back: ['Salt’s on the rocks. That’s the whole sea, with the wet taken out.'] }] }] },
    { title: 'Land where he can see it', hearts: 2, learn: 'harbourbowl', steps: [
      { with: 'cook', needs: { salt: 1 }, todo: 'Bring Daikichi some sea salt.', hint: 'On the rocks by the harbour', from: 'harbour',
        say: ['surprise: Salt? I’VE got salt! I put in salt before you were awake! I buy it by the…', '…', 'soft: Oh. There you are.'],
        replies: [
          { you: 'Is that it?', back: ['soft: That’s it. That’s the end of the soup. That’s who went out of the room.'] },
          { act: 'Wait quietly', back: ['sad: …Look at me. I’m a noodle man. It’s the steam. It’s always the steam.'] }],
        next: { say: ['The other stuff is only salt. This has BEEN somewhere.', 'happy: I always thought I’d have to go out and fetch it. And it comes in by itself. Twice a day!', 'laugh: Take the spinach out of that hat, would you? It’s got the wrong job.'] } }] },
  ],
}
