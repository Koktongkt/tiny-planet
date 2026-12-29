import { emotions } from './villagerVoices.js'

// Direction for lines whose intent punctuation alone misses. Match the full
// line so edits and shuffled routines never inherit another line's reading.
// "soft" is a quieter ordinary reply, using the speaker's existing takes.
export const readings = {
  // Mitsuki
  "Koharu picked the flowers by the gate. I let her choose every colour.": 'happy',
  "Sometimes I come out here just to listen to the hives.": 'soft',
  // Koharu
  "Mum says the bees dance to tell their friends where the flowers are. I made up a dance too!": 'laugh',
  "Shh! There’s a butterfly somewhere in here. I saw its wings.": 'soft',
  "That one flew all the way round me and came back to the same flower!": 'surprise',
  // Masaru
  "Kiko brings the bread over warm. I always have to count it twice.": 'laugh',
  "My pencil? Oh. Behind my ear again.": 'surprise',
  "Mind the dust! I’m almost done with this patch.": 'soft',
  // Nagi
  "Mina taught me that knot. I told her I already knew it.": 'laugh',
  // Mio
  "Oharu gets first pick for the square. I keep the prawns for you.": 'happy',
  "When the boats come in, the gulls always tell me first.": 'laugh',
  // Gonta
  "Thirty years on this pier and the gulls still steal my lunch.": 'laugh',
  "Golden hour for the big ones. Or so I tell myself.": 'laugh',
  "Hold still — she's thinking about the bait.": 'soft',
  // Oharu
  "If Gonta says the fish are small, he caught them.": 'laugh',
  "The gulls know my schedule better than I do.": 'laugh',
  "Hauling baskets builds character. Or so I claim.": 'laugh',
  // Mina
  "I can tie eleven knots. Twelve, if nobody watches.": 'laugh',
  "Salt in my hair means I did something right.": 'happy',
  "If I stare long enough, maybe a ship appears.": 'curious',
  // Kenta
  "Cannonball! …into imaginary water.": 'laugh',
  "Bet I can hop those crates without falling. Twice.": 'laugh',
  "I found a shell shaped like a cat. Don't tell Mina.": 'curious',
  // Tetsuo
  "Rice teaches patience. Mostly to me.": 'laugh',
  "The scarecrow works harder than I do some days.": 'laugh',
  "Mud under the nails is a kind of medal.": 'happy',
  // Yui
  "Look close. That little leaf is standing all by itself.": 'curious',
  "I wave when Mama stops the cart. Kiko always waves back.": 'happy',
  // Sachi
  "Seedlings listen better than people sometimes.": 'laugh',
  "Tetsuo pretends he doesn't hum along.": 'laugh',
  "My knees are muddy and my heart is full.": 'happy',
  "Gently, gently — they're babies.": 'soft',
  // Grandma Fuku
  "In my day the windmills were taller. Or I was smaller.": 'laugh',
  "I'm knitting nothing useful. That's the point.": 'laugh',
  "Ishi will join me soon, if his stories finish.": 'laugh',
  "Little bites. Big gratitude.": 'happy',
  "Time for bed… after one more stitch.": 'soft',
  "Sit a while, child. The day can wait.": 'soft',
  // Grandpa Ishi
  "My pipe is decorative. Fuku's orders.": 'laugh',
  "One more tale, then I'll pretend to sleep.": 'laugh',
  "Fuku saves me a spot. She's soft that way.": 'soft',
  // Kiko
  "Kneading is how I think. Loudly.": 'laugh',
  "Evening bread is sweeter. Science, probably.": 'laugh',
  "Fresh! Or nearly. Don't be picky.": 'laugh',
  "Last trays. Then I get to taste-test.": 'happy',
  "Flour on my nose again? Oh, bother.": 'surprise',
  // Professor Hoshino
  "These stones were a library once. I'm nearly sure.": 'curious',
  "The ancients had better handwriting than I do.": 'laugh',
  "Staring is research. Officially.": 'laugh',
  "Desk posture follows you outdoors. Alas.": 'sad',
  // Genji
  "Suzu hears a change in the wind before I do.": 'laugh',
  // Suzu
  "I counted the sails going round. I lost count at a hundred.": 'laugh',
  "I oiled the latch. It thanked me, I think.": 'laugh',
  "Night wind is shy. Soft creaks only.": 'soft',
  // Natsu
  "I counted his hops. Lost track at forty.": 'laugh',
  "Stay where I can see you. That includes you.": 'laugh',
  "Dusk makes the trunk look like a face.": 'curious',
  "Momo's already gone. Of course.": 'surprise',
  "He's asleep. Finally. Me too, almost.": 'soft',
  // Momo
  "Tired… not tired.": 'laugh',
  "Run run run!": 'laugh',
  "Bug! Tiny bug!": 'surprise',
  "Big tree! Biiig!": 'surprise',
  "Snack? …Snack!": 'happy',
  "Yum yum.": 'happy',
  "Zzz… acorn…": 'soft',
  "Sleepy. Maybe.": 'soft',
  "Soft leaf. Soft.": 'soft',
  // Jiro
  "Moon fishing is poetry. And mosquitoes.": 'laugh',
  "Sometimes I don't even bait the hook. Don't tell anyone.": 'laugh',
  "Don't scare her. Or me.": 'laugh',
  "Almost… almost…": 'curious',
  "Clouds fish too, in their way.": 'curious',
  "Dawn glass. Perfect.": 'soft',
  "Line's whispering.": 'soft',
  // Aiko
  "Three children, one umbrella. Math is hard.": 'laugh',
  "If you find a lost sock, it's probably ours.": 'laugh',
  "Quiet minutes are mythical creatures.": 'laugh',
  "Shoes on, everyone! …Almost everyone.": 'surprise',
  "Errand number… I lost count.": 'sad',
  // Mr. Tanabe
  "Bag's lighter when the news is good.": 'happy',
  "Mid-route stretch. Knees approve.": 'laugh',
  "That cottage always has tea waiting. Tempting.": 'curious',
  // Shizuka
  "The fireflies come out by the village at night. Quite magical.": 'happy',
  "Night tea is for secrets and soft voices.": 'soft',
  "Fireflies make better lamps than we do.": 'laugh',
  // Daikichi
  "Lunch rush! Or lunch amble. Same energy.": 'laugh',
  "Mmm. Needs… more joy.": 'laugh',
  "Extra toppings for a smile.": 'happy',
  // Ren
  "That blue is wrong. Or the lake is wrong.": 'laugh',
  "I always say I'll wait. I never wait.": 'laugh',
  "Rain draws better lines than I do.": 'laugh',
  "The light on the lake… I can never get it right.": 'sad',
  "Oh — hi. I didn't see you there.": 'surprise',
  "Don't look yet! …All right. Just the corner.": 'soft',
  "It's so quiet I can hear the pencil.": 'soft',
  // Granny Ume
  "I'm not slow. The path is thoughtful.": 'laugh',
  "Gossip is a herb too — use sparingly.": 'laugh',
  "Cane and stars. Fine company.": 'soft',
  // Sota
  "Mom says no climbing the windmill. I'm not climbing. Yet.": 'laugh',
  "They're moving house. That one's carrying the sofa.": 'laugh',
  "I'm timing him. He's winning. There's only him.": 'laugh',
  "Can't stop! Well. I can stop a bit.": 'laugh',
  "Look underneath! He's got tiny boots.": 'surprise',
  "That one's got eyes on its wings! Fake ones!": 'surprise',
  "I caught a beetle THIS big. It got away though.": 'sad',
  // Hana
  "Basket almost full. Heart already is.": 'happy',
  "First pick of the day is the luckiest.": 'happy',
  "I name every blossom. This one's Pip.": 'laugh',
}

const giftReactions = {love:'happy', like:'happy', dislike:'sad', neutral:'chat'}
const emphatic = new Set(['laugh','happy','surprise','sad'])

function infer(text) {
  if (Object.hasOwn(readings,text)) return readings[text]
  if (/^shh+\b|\bsleep well\b|^get home safe\b/i.test(text)) return 'soft'
  if (/\b(ha ha|hehe|heh|giggl\w*|tickles|laugh\w*|funny)\b|fetches better than my nephew/i.test(text)) return 'laugh'
  if (/\b(oops|wow|goodness|whoa|surprise)\b|\boh!|!\?|\?!/i.test(text)) return 'surprise'
  if (/\b(sorry|sad|disappointed|miss you|too bad)\b/i.test(text)) return 'sad'
  if (/\b(clever hands|thank you|good find)\b/i.test(text)) return 'happy'
  if (text.includes('?')) return 'curious'
  if (text.includes('!')) return 'happy'
  return 'chat'
}

// Only inferred reactions ease off after a strong beat. Authored cues and
// gift outcomes are intentional, even when several of them are consecutive.
export function delivery(lines, page, previous) {
  if (Object.hasOwn(giftReactions, lines?.gift)) return {feeling:giftReactions[lines.gift], level:1}
  const hint = lines?.emotions?.[page]
  if (emotions.includes(hint)) return {feeling:hint, level:1}
  if (hint === 'soft') return {feeling:'chat', level:.86}
  if (page === (lines?.greetingPage ?? 0)) return {feeling:'hello', level:1}
  if (page === lines?.friendshipPage) return {feeling:'chat', level:.96}

  const feeling = infer(lines?.pages?.[page] || '')
  if (feeling === 'soft') return {feeling:'chat', level:.86}
  if (emphatic.has(feeling)) {
    if (emphatic.has(previous)) return {feeling:'chat', level:.94}
    // Sad takes are already quieter than ordinary speech.
    return {feeling, level:feeling === 'sad' ? 1 : .93}
  }
  return {feeling, level:1}
}
