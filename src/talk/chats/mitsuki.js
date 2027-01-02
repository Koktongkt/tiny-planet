// Mitsuki: beekeeper. Unhurried, dry, kind. She talks about the bees the way other people talk about the neighbours.
export default [
  { id: 'slow', say: ['You walk like somebody who’s learned about bees. Slowly, and a bit sideways.'], replies: [
    { you: 'I’m being polite', back: ['happy: They noticed. They notice hats, too. Never wave one.'] },
    { you: 'I’m being scared', back: ['soft: That’s allowed. They’re a bit scared of your boots.'] }] },
  { id: 'boots', after: ['slow', 1], say: ['I told the bees about you. I said, “The one with the boots is all right.”', 'It took them a day to pass it on. There are a lot of them.'] },
  { id: 'meeting', say: ['They hold a meeting every morning on the front step. Lots of bumping into each other. Then they all fly off the same way.', 'I’ve been to meetings in the square that did less.'] },
  { id: 'names', say: ['Koharu has named every bee. All of them.'], replies: [
    { you: 'How does she tell them apart?', back: ['laugh: They’re all called Bee. She says it saves time.'], replies: [
      { you: 'That’s quite clever', back: ['Isn’t it? I spent a week on the hives’ names, and she did a thousand bees before breakfast.'] },
      { you: 'What are the hives called?', back: ['Pink, Yellow and Blue. …I never said it was a good week.'] }] },
    { you: 'All of them?', back: ['She started at the pink hive, and she’d finished by lunch. I didn’t check her work.'] }] },
  { id: 'sting', say: ['People always ask how often I get stung.'], replies: [
    { you: 'How often?', back: ['Less than I stub my toe on that bench. Nobody ever asks about the bench.'] },
    { you: 'I wasn’t going to ask', back: ['happy: Then you’re the first, and you may have the good chair. There isn’t one. It’s the bench.'] }] },
  { id: 'one-spoon', say: ['One bee, working her whole life, makes about a twelfth of a teaspoon.', 'I think about that whenever somebody licks the lid and says, “Oh, it’s only a bit.”'] },
  { id: 'argue', say: ['Settle something for me. Honey on the toast first, or butter first?'], replies: [
    { you: 'Butter first', back: ['happy: Thank you. Sense at last. The butter holds the door open, and the honey walks in.'] },
    { you: 'Honey first', back: ['surprise: Goodness. And you seem so steady.'] }],
    next: { say: ['Koharu’s answer was “no toast”. What do I do with that?'], replies: [
      { you: 'She has a point', back: ['laugh: She has a spoon. That’s different.'] },
      { act: 'Look very serious', back: ['Yes. That’s the face I made. It didn’t work for me either.'] }] } },
  { id: 'no-toast', after: 'argue', say: ['We tried it her way. Breakfast with no toast. Just the spoon, and the sun coming in.', 'happy: Don’t tell her, but it was a very good breakfast.'] },
  { id: 'lost-hat', say: ['The hat isn’t for the bees. It’s for me. I like to have my own shade with me.'], replies: [
    { you: 'Has it ever blown off?', back: ['Once. It got as far as the mill. Genji wore it for a week and nobody told him.'] },
    { you: 'It’s a lovely hat', back: ['soft: It was my mother’s. She was taller. On her it looked less like a roof.'] }] },
  { id: 'gate', say: ['I planted the flowers by the gate in a neat row. The bees never went near them.', 'Then Koharu dropped the seed packet and planted the rest where it fell. You can hear that patch from the house.'] },
  { id: 'hive-lean', stage: 'hive', say: ['Put your ear near the side. Not on it. Near. What does it sound like to you?'], replies: [
    { you: 'Like the sea', back: ['soft: I thought so too, my first summer. Now it sounds like people I know.'], replies: [
      { you: 'What are they saying?', back: ['Mostly “excuse me”. It’s very full in there.'] },
      { act: 'Listen a bit longer', back: ['happy: There. You’ve gone quiet. It does that to everybody.'] }] },
    { you: 'Like a kettle', back: ['laugh: Then I’m glad I didn’t ask you to make the tea.'] }] },
  { id: 'jar-light', stage: 'honey', say: ['This one’s from the week the cosmos opened. You can taste the pink, if you’re silly about it.', 'I’m quite silly about it.'] },
  { id: 'seedheads', stage: 'flowers', say: ['These look finished, don’t they? Everybody wants me to cut them.'], replies: [
    { you: 'Aren’t they finished?', back: ['They’re packing. All of next year is in there, folded very small.'] },
    { you: 'Leave them be', back: ['happy: Good. That’s two of us, and about nine thousand bees.'] }] },
  { id: 'fence', stage: 'market', say: ['I only came to bring the honey, and I’ve been here ages. You put a basket down, and you’re in a conversation.'], replies: [
    { you: 'Shall I let you go?', back: ['laugh: No, no. I’ve put the basket down now.'] },
    { you: 'Is it for Masaru?', back: ['Yes. He counts the jars, writes it down, then counts them again. I’ve learned to bring a snack.'] }] },
  { id: 'their-rain', weather: ['drizzle', 'rain'], say: ['They can tell an hour before I can. One minute the air’s full, and the next it’s only air.', 'If the bees go in and your washing’s out, run.'] },
  { id: 'last-in', until: 'late-bee', period: ['evening', 'night'], say: ['There’s always one who comes home late, all yellow, walking the last bit.', 'soft: I wait up for her. She doesn’t know that.'] },
  { id: 'koharu-far', until: ['late-bee', 3], hearts: 2, say: ['Koharu asked me how far a bee can go and still find her way home.'], replies: [
    { you: 'How far can it?', back: ['Miles. As long as she’s had a good look at the house first.'], replies: [
      { you: 'And Koharu?', back: ['soft: She looks at our house every single morning. She thinks I haven’t noticed.'] },
      { you: 'That’s a comfort', back: ['It is, rather. I say it to myself when she’s up a tree.'] }] },
    { you: 'What did you tell her?', back: ['I said, “Further than you’d think, and always back for supper.” She wrote down the supper part.'] }] },
  { id: 'two-houses', since: ['late-bee', 4], period: ['evening', 'night'], say: ['She’s late again. Your late one. I used to wait up for her.', 'soft: Now I think, “She’s only at the neighbours’,” and I go and put the kettle on.'] },
  { id: 'on-my-toast', since: ['late-bee', 4], say: ['curious: How’s your garden? I only ask because breakfast was a bit serious this morning.'], replies: [
    { you: 'I watered it', back: ['happy: I thought so. I said to Koharu, “Somebody’s been good.” It was very clear at the edges.'] },
    { you: 'There are a few weeds', back: ['laugh: So that’s what it was. Don’t pull them all up. They’re the interesting bit in the middle.'] },
    { act: 'Look a little guilty', back: ['soft: Never mind. I put it on twice. It grows on you.'] }] },
  { id: 'how-far', since: ['late-bee', 4], hearts: 2, say: ['Koharu’s drawn a map for the bees, in case one gets lost. It’s got two houses on it.'], replies: [
    { you: 'Is one of them mine?', back: ['soft: Yes. Yours is the bigger one. I asked about that, and she said, “It’s closer to the jam.”'] },
    { you: 'Can bees read a map?', back: ['laugh: I asked. She looked at me for a long time. “They don’t read it,” she said. “They walk on it.”'] }] },
  // while a moment plays
  { id: 'smoker', doing: 'smoker', say: ['It’s only a little cool smoke. It makes them think of home, and they all go in to check on it.'], replies: [
    { you: 'Does it hurt them?', back: ['Not a bit. It’s like somebody knocking. You go and see, and you forget what you were cross about.'], replies: [
      { you: 'Does it work on people?', back: ['laugh: I tried it on Koharu at bedtime. She asked what was for supper.'] },
      { you: 'I like that', back: ['happy: So do they, I hope. Nobody’s complained to my face.'] }] },
    { act: 'Hold your breath', back: ['You can breathe. It’s dry grass and pine needles. It smells like the end of a holiday.'] }] },
  { id: 'honeydrop', doing: 'honeydrop', say: ['I have to test every batch. It’s a very serious part of the work.'], replies: [
    { you: 'How serious?', back: ['Some days I have to test it four times.'] },
    { you: 'What’s the result?', back: ['happy: Sunny. A bit of clover. A small argument at the end.'] }] },
  { id: 'nosebee', doing: 'nosebee', say: ['soft: Don’t. Move.', 'soft: She thinks I’m a flower. I’d like her to go on thinking it for as long as she needs.'] },
  { id: 'beeheart', doing: 'beeheart', say: ['surprise: You can see that too? It isn’t just me?', 'soft: I’ve kept them for eleven years. I didn’t know they could do that. I didn’t know they’d want to.'], replies: [
    { you: 'They’re saying thank you', back: ['happy: Oh, now look. My eyes have gone. Say something ordinary, quickly.'], replies: [
      { you: 'Nice weather', back: ['laugh: It is. It is nice weather. Thank you.'] },
      { act: 'Give her a hug', back: ['soft: Slowly. Sideways. …There. You remembered.'] }] },
    { act: 'Just look up', back: ['soft: Yes. Let’s not say anything. Let’s just have it.'] }] },
]
