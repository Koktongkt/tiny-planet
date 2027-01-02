// A flower from five places, for something round that isn't a crown. How a story is written: docs/characters/village-stories.md
export default {
  keep: { what: 'The secret crown', end: 'It never wilts. Hana changes the flowers when you aren’t looking.', say: 'laugh: You’re not allowed to eat it. Momo ate his. Pip ate his.', wear: ['head', 'hana'] },
  chapters: [
    { title: 'Not a crown', steps: [
      { with: 'basket girl', todo: 'Hana is hiding something behind her.',
        say: ['curious: I’m making something. It goes on a head, and it’s round, and it’s NOT a crown. That’s all I can say.'],
        replies: [
          { you: 'I wonder what it is', back: ['happy: Keep wondering! You’re ever so good at it.'] },
          { you: 'Whose head?', back: ['Nobody’s. …Can you bend down a minute? For no reason.'] },
          { you: 'Not today', later: true, back: ['That’s all right. The flowers haven’t stopped talking about it anyway.'] }],
        next: {
          say: ['It’s got to have a flower from five places. I’m not allowed that far. You’re allowed EVERYWHERE.', 'But you’ve got to know the rules first. Say please. Leave some for the bees. What’s three?'],
          replies: [
            { you: 'Don’t run with them', back: ['happy: They get dizzy! Yes! You’re a picker now. It’s a real job.'] },
            { you: 'No crying if they wilt', back: ['laugh: That was four. We stopped doing four. You can be a picker anyway.'] }] } }] },
    { title: 'Five places', thanks: ['basket girl', 'flower', 3], steps: [
      { any: [
        { deed: 'flower meadow', todo: 'Pick one flower in the meadow.' },
        { deed: 'flower forest', todo: 'Pick one flower in the forest.' },
        { deed: 'flower lake', todo: 'Pick one flower by the lake.' },
        { deed: 'flower rice', todo: 'Pick one flower at the rice farm.' },
        { deed: 'flower bees', todo: 'Pick one flower at the bee farm.' }], todo: 'Pick five flowers. Say please first.' },
      { with: 'basket girl', todo: 'Take the five flowers to Hana.',
        say: ['curious: Did you say please? To ALL of them?'],
        replies: [
          { you: 'Every one', back: ['happy: I can tell. They’ve got their polite faces on.'] },
          { you: 'I forgot one', back: ['Which? …Sorry, that one. There. It says it’s all right, it wanted to come.'] }],
        next: { say: ['surprise: This one’s from the lake! It’s never been in a village before. It’s being so brave.', 'I went there once, behind a butterfly. I was a bit lost. I can’t go again until I’m bigger.', 'soft: So you go, and I’ll have the flowers. Then it’s like half of me went.'] } }] },
    { title: 'The other favourite', thanks: ['grandma', 'sunflower', 1], steps: [
      { with: 'basket girl', todo: 'Hana has one yellow flower left over.',
        say: ['I’ve got one yellow one left over. That’s Grandma Fuku’s favourite. Her REAL one.'],
        replies: [
          { you: 'I thought it was pink', back: ['Everybody does! She said so with her face. But her face says it louder for yellow.'] },
          { you: 'How do you know?', back: ['She looks at the yellow ones first. And then she looks at me, and she picks the pink.'] }],
        next: { say: ['She says pink because I said pink. When I was little. And she’s never, ever changed it.', 'soft: So I give her pink. Because then I get to see her be nice to me.', 'Could you give her the yellow one? From you. Then she gets both.'] } },
      { with: 'grandma', todo: 'Take the yellow flower to Fuku.',
        say: ['surprise: Yellow. …Well. There’s only one person who watches me that closely, and she comes up to my elbow.', 'soft: Tell her thank you for the pink ones. All of them. She’ll know which ones I mean.'] }] },
    { title: 'Bend down', hearts: 2, steps: [
      { with: 'basket girl', todo: 'Tell Hana what Fuku said.',
        say: ['surprise: She said ALL of them? …She said that? I’ve got to sit down. I’m already sitting down.', 'happy: Close your eyes. Bend down. LOWER. You go up for ages.'],
        replies: [
          { act: 'Stand very still', back: ['happy: It fits! I measured your head with my eyes. I did it when you were talking.'] },
          { you: 'Is it a crown?', back: ['laugh: …YES! It was a crown the WHOLE time! Did you guess? Say you didn’t.'] }],
        next: { say: ['You’re not allowed to eat it. Momo ate his. Pip ate his. I’ve got to say it to everybody now.', 'soft: There’s a yellow one at the back. You can’t see it. It’s for Grandma Fuku, for when you walk away.'] } }] },
  ],
}
