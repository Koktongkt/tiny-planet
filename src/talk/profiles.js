import { line } from './chats/pick.js'

// The villagers by their internal name: who they are, and their passing remarks. A remark starts with the voice it is said
// in when the words alone don't show it ('laugh: …'), the same way their talks do (docs/characters/village-talk.md).
// `any` fits any time; morning, evening, night and the name of a stop fit only then.
export const PROFILES = {
  mitsuki: {
    name: 'Mitsuki', role: 'beekeeper', fav: 'a packet of flower seeds',
    lines: {
      any: ['happy: Koharu picked the flowers by the gate. I let her choose every colour.', 'The first jar of the season goes on our breakfast table. We eat it with warm bread.', 'soft: Sometimes I come out here just to listen to the hives.'],
      hive: ['See the little yellow bundles on their legs? That’s pollen for the hive.'],
      flowers: ['I leave some of these to go to seed. Next spring the bees will have a whole new patch.'],
      honey: ['Hold a jar up to the light. This batch is almost the colour of apricots.'],
      delivery: ['I promised Masaru a basket of honey. He saves the empty jars for me.'],
      bench: ['Sit a while. You can see the whole garden from here.'],
      market: ['I like to see what’s flowering at Fuku’s stall before I head home.'],
    },
  },
  koharu: {
    name: 'Koharu', role: 'garden explorer', fav: 'a warm acorn cookie',
    lines: {
      any: ['laugh: Mum says the bees dance to tell their friends where the flowers are. I made up a dance too!', 'There’s a pocket in my bee bag just for tiny things.', 'I picked this daisy for my hair. Do you think the bees will notice?'],
      flowers: ['soft: Shh! There’s a butterfly somewhere in here. I saw its wings.'],
      bee: ['surprise: That one flew all the way round me and came back to the same flower!'],
      bench: ['My feet don’t touch the ground yet. Watch how far I can swing them!'],
      market: ['Have you seen Momo? I saved a shiny acorn for him.'],
      pip: ['Pip’s nose tickles! He can smell the cookie crumbs on my fingers.'],
    },
  },
  masaru: {
    name: 'Masaru', role: 'general store keeper', fav: 'a freshly sharpened pencil',
    lines: {
      any: ['Take your time. I put the good things where little hands can reach them.', 'laugh: Kiko brings the bread over warm. I always have to count it twice.', 'surprise: My pencil? Oh. Behind my ear again.'],
      counter: ['See the little leaf on this jar? Fuku drew that for me.'],
      ledger: ['Let me mark my place. There. Now you have my full attention.'],
      wrap: ['A little extra string makes it easier to carry home.'],
      sweep: ['soft: Mind the dust! I’m almost done with this patch.'],
      stock: ['The red lids go on the left. Otherwise I spend all morning looking for them.'],
      break: ['Come sit a while. You can hear the whole square from here.'],
      stroll: ['I was just stretching my legs. How’s your day going?'],
      closing: ['One last sum and I can put the books away.'],
    },
  },
  nagi: {
    name: 'Nagi', role: 'tackle maker', fav: 'a neatly coiled line',
    lines: {
      any: ['Kenta brought me this little float. See the tooth marks?', 'I can tell which net is Gonta’s with my eyes closed.'],
      tackleShop: ['Give the spool a turn. Hear how quietly it runs?', 'laugh: Mina taught me that knot. I told her I already knew it.'],
    },
  },
  mio: {
    name: 'Mio', role: 'fishmonger', fav: 'prawns grilled over charcoal',
    lines: {
      any: ['happy: Oharu gets first pick for the square. I keep the prawns for you.', 'laugh: When the boats come in, the gulls always tell me first.'],
      fishShop: ['These silver ones came in just after sunrise.', 'I’ll wrap that in a leaf for the walk home.'],
    },
  },
  fisherman: {
    name: 'Gonta', role: 'fisherman', fav: 'the first catch of the morning',
    lines: {
      any: ['Nets don’t mend themselves. I’ve waited.', 'laugh: Thirty years on this pier, and the gulls still get my lunch.', 'Mind the wet planks. They’ve had better boots than yours.', 'That’s my words for the day. …That as well.', 'Sea’s talking. You go on, I’ll listen.', 'happy: Tide’s where it should be. So am I.'],
      morning: ['First light, first cast.', 'soft: Flat as a plate out there. Don’t wake it.'],
      evening: ['Tide’s turning. Feel it in the boards?', 'In a minute, tell Oharu. She’ll know.'],
      night: ['Lamps are lit. That’s late enough.'],
      fish: ['soft: Shh. Something’s thinking about the bait.', 'Nothing yet. That’s all right. Nothing’s good company.'],
      eat: ['Salted rice, and yesterday’s catch. Can’t fault it.', 'laugh: Don’t tell Oharu I ate standing up.'],
      mend: ['This hole’s been mended before. By me, and badly.', 'Needle, twine, and no hurry.'],
      rest: ['Hmph. Sitting. I’m allowed.', 'Good boards, these. They’ve learned the shape of me.'],
    },
  },
  fishwife: {
    name: 'Oharu', role: 'fishmonger', fav: 'grilled mackerel with a little salt',
    lines: {
      any: ['Back so soon? I’ve only just finished missing you, dear.', 'laugh: If Gonta says the fish are small, it’s because he caught them.', 'A pinch of salt and a patient fire. That’s all a fish wants.', 'Mind your sleeves, dear. That counter’s been fishy since dawn.', 'laugh: The gulls know my hours better than I do.', 'happy: Off you go, and bring me back some gossip.'],
      morning: ['Gonta was out before the gulls. This is all his.', 'Cold hands! Don’t shake them, dear, you’ll only squeak.'],
      evening: ['I’m nearly packed up. I’ve only the nosy ones left to sell to.', 'soft: First lamp’s lit. He’ll be looking up about now.'],
      night: ['Board’s scrubbed. Tomorrow can wait for tomorrow.'],
      fishCounter: ['There you are, dear. That one’s the size of your pan, I can tell.', 'Take your time. They’re not going anywhere, bless them.'],
      catchExchange: ['I’ve got the handle, Gonta. Give your hands a rest.'],
    },
  },
  'sailor girl': {
    name: 'Mina', role: 'sailor’s apprentice', fav: 'the lighthouse at dusk',
    lines: {
      any: ['Do you think clouds have harbours too?', 'laugh: Still here! I’ve been about to leave all day.', 'happy: There’s salt in my hair. That means I did something right.', 'The pier’s creaking in threes. I’m trying to creak back.', 'If you see a ship, shout. If it’s a log, shout anyway.', 'I’ve just tied myself to the railing. On purpose. Mostly.'],
      morning: ['I’ve polished the railing. Look, there’s two of us.', 'A boat went out before I was up. I’ll get the next one.'],
      evening: ['One long, one short. There it goes.', 'soft: The whole bay’s gone copper. Don’t say anything for a second.'],
      night: ['soft: You can steer by that one. And that one’s just pretty.'],
      look: ['That cloud’s a schooner. It is. Look at it from here.', 'I’m looking. It’s going really well.'],
    },
  },
  'dock boy': {
    name: 'Kenta', role: 'dock runner', fav: 'skipping stones',
    lines: {
      any: ['Can’t stop! …I’ve stopped. What?', 'happy: I found a shell shaped like a cat! It’s from the side!', 'Why does everybody WALK?', 'laugh: If you run fast enough, the gulls can’t get your snack. I dropped it, though.', 'I’m on an errand. I’ll remember which in a minute.', 'surprise: You’re still here! So am I!'],
      morning: ['I’ve done two errands already! They were the same one!'],
      evening: ['Last one to the lamp’s a haddock!', 'The pier lights are really good for hiding behind. I’m not hiding.'],
      night: ['Mum says bed. I’m going. This is me going.'],
      train: ['Don’t blink, or you’ll miss the best bit!', 'If you wave, he waves. It’s the law.'],
      skip: ['Five skips! Six, if you count the plop.'],
    },
  },
  farmer: {
    name: 'Tetsuo', role: 'rice farmer', fav: 'the smell of wet paddies',
    lines: {
      any: ['Hm. You again. Good.', 'laugh: Mud’s in a good mood. You can tell by how it lets go.', 'Mind the edge there. It’s older than both of us.', 'Good hat weather.', 'Can’t stop long. Water’s going somewhere, and I ought to see where.', 'soft: Hear that? No. Nor me. Good.'],
      morning: ['Dew’s still on. Leave it be a minute.', 'Back’s up. Rest of me’s coming.'],
      evening: ['That’s the day. I’ll put the gates to bed.', 'Long shadows. I’m nearly as tall as the hut.'],
      night: ['Frogs have got it from here.'],
      harvest: ['See how the heavy ones bow? They’re first.', 'Come along the bank. The footing’s better.'],
      repairScarecrow: ['Loose again? Hold still, then. …He’s very good at that.', 'There. That’ll see you through the next wind.'],
      survey: ['Looking’s half of farming. This is the half I like.', 'All four of them. Look at that.'],
      rest: ['Knees say thank you.', 'Small hut. Good step, though.'],
    },
  },
  yui: {
    name: 'Yui', role: 'paddy helper', fav: 'circles on the water',
    lines: {
      any: ['Shh. I’m watching something, and it’s nearly started.', 'I can tie the first loop. Papa does the second.', 'curious: That puddle wasn’t there before. I’ve said hello.', 'happy: There’s a beetle on your shoe. It’s all right. He’s getting off at the next stop.', 'laugh: I’ve been here so long that a snail went round me.'],
      yuiRipple: ['See the little ring? Wait. It makes a bigger one.'],
      sit: ['happy: You can sit here too. I scooted over.'],
      evening: ['The cart’ll come soon. I can hear it before it’s there.'],
    },
  },
  'farm wife': {
    name: 'Sachi', role: 'seedling planter', fav: 'planting songs',
    lines: {
      any: ['happy: I’m up to the third verse. You came in just right.', 'My knees are muddy and I’ve no regrets.', 'laugh: Tetsuo says I talk to the seedlings too much. They’ve never said so.', 'Mind that row, they’re only babies.', 'If you hear humming, it’s not Tetsuo. You ask him.', 'curious: Did that one wave? It did. It waved.'],
      morning: ['laugh: That’s the gate coming out of my voice. Give it a minute.', 'Cool mud and warm hands. There’s my morning.'],
      evening: ['One foot washed. Don’t rush me.', 'soft: I do the quiet songs now. They’re half asleep.'],
      night: ['soft: All those frogs, and not one of them in tune. Lovely.'],
      harvest: ['A little tap lines up the stems. They go in the basket so much better that way.'],
      browse: ['I brought a little rice down from the ridge. I’m only looking now. With my purse open.'],
      rest: ['Come sit with us. There’s room, and you can hear the water from here.'],
    },
  },
  grandma: {
    name: 'Grandma Fuku', role: 'retired seamstress', fav: 'warm tea on the bench',
    lines: {
      any: ['There you are. Mind the yarn, it’s all round your foot.', 'laugh: I’m knitting nothing at all. It’s coming along nicely.', 'There’s always a spare needle in my sleeve. Don’t hug me too quickly.', 'curious: Is that hem holding? Turn round. …It’ll do.', 'soft: You get on, dear. I’ll be here.', 'In my day the windmill was taller. Or I was shorter.'],
      morning: ['I beat the sparrows to the bench. They’re still sulking.', 'soft: The square’s not awake yet. Don’t tread on it.'],
      evening: ['Lamplight flatters everybody. Look at the two of us.', 'Ishi’ll be along. He’s only got one more story to tell on the way.'],
      night: ['One more stitch, and then bed. I said that four stitches ago.'],
      rest: ['soft: Eyes shut, ears open. I’m not missing a thing.', 'This bench and I have an understanding.'],
      chat: ['You’re just in time. We were about to agree on something.'],
    },
  },
  grandpa: {
    name: 'Grandpa Ishi', role: 'village storyteller', fav: 'his old pipe (unlit, Fuku insists)',
    lines: {
      any: ['Did I tell you about the spirit in the camphor? I did? Did I tell it well?', 'laugh: The pipe’s only for show. Fuku’s orders. I’ve never been so elegant.', 'Hmph. You young people and your hurrying.', 'I’ve a new story. It’s old. I’ve only just remembered it.', 'curious: Where was I? …I was hoping you’d know.', 'happy: Ah, my audience! Both of you! You and your shadow.'],
      morning: ['laugh: That wasn’t the mill. That was my knee.', 'The stories are still stiff. They’ll loosen up by lunch.'],
      evening: ['This is when the good ones come out. Stories, I mean. And moths.', 'soft: Fuku’s kept me a place. She always says she hasn’t.'],
      night: ['One more tale, and then I’ll pretend to be asleep.'],
      stretch: ['Cre-e-eak. Did you hear that? That’s quality.', 'laugh: Arms up! …That’s up. That’s as up as they go.'],
      chat: ['Once upon a… no. You’ve got somewhere to be. I’ll hold my place.'],
      sit: ['Sitting’s a skill. I’ve had sixty years’ practice.'],
    },
  },
  baker: {
    name: 'Kiko', role: 'baker', fav: 'melon bread straight from the oven',
    lines: {
      any: ['Is there flour on my nose? Don’t tell me. I like to wonder.', 'laugh: The burnt ones aren’t burnt. They’re finished early.', 'Hold your hands near the oven a minute. Everybody does.', 'The birds get the crusts. They’ve started queueing.', 'happy: Smell that? That’s tomorrow.', 'I’m counting buns. …I was counting buns.'],
      morning: ['I’ve been up so long that it’s nearly my lunch.', 'soft: The dough’s still asleep. So’s half of me.'],
      evening: ['Last trays. And then I get to eat the ugly one.', 'The evening bread’s always a bit sweeter. I think it’s relieved.'],
      night: ['The oven’s ticking. That’s it saying good night.'],
      knead: ['Push, fold, turn. Don’t mind me, I’m arguing with it.', 'It’s nearly stopped being a puddle.'],
      sell: ['happy: Melon bread! It’s still warm! Quick, before I eat it!', 'laugh: Fresh! …This side’s fresh.'],
      eat: ['Baker’s rule: the broken ones don’t count.', 'Tea and a crust. Don’t tell anyone it’s my third.'],
    },
  },
  scholar: {
    name: 'Professor Hoshino', role: 'ruins scholar', fav: 'old pottery shards',
    lines: {
      any: ['surprise: Careful! You’re standing on… no. That one’s from last week. Carry on.', 'curious: These stones were a library once. I’m nearly sure.', 'laugh: Four hundred years ago they’d better handwriting than I have now.', 'I’ve lost my pencil. It’ll turn up. Everything does, if you dig.', 'Somebody sat exactly there, once. I don’t know why I find that so cheering.', 'happy: I’m labelling the labels. It’s going splendidly.'],
      morning: ['The low sun’s the best brush there is. Look at the edges!', 'I packed four notebooks and one sandwich. I may have got that the wrong way round.'],
      evening: ['I’ll stop when I can’t see the page. I can nearly see it.', 'The shadows are doing half my drawing for me.'],
      night: ['soft: An owl’s been watching me work. I do hope it’s taking notes.'],
    },
  },
  genji: {
    name: 'Genji', role: 'miller', fav: 'fresh bread',
    lines: {
      any: ['laugh: Suzu hears the wind change before I do. She tells me. Then I hear it.', 'Is it on my nose again? It is, isn’t it?', 'happy: That’s this morning’s grain in there! It’ll be toast by Thursday!', 'I’d shake your hand, but you’d take half the mill home.', 'curious: How many sacks was that? Don’t tell Suzu I asked.', 'soft: Listen to that rumble. I could sleep standing up.'],
    },
  },
  'miller girl': {
    name: 'Suzu', role: 'miller’s daughter', fav: 'the windmill’s creak',
    lines: {
      any: ['Shh, I’m on ninety-one. …Ninety-two. All right, you can talk.', 'laugh: Flour looks just like snow if you don’t taste it.', 'The mill’s in a good mood. It’s doing the low creak.', 'surprise: Oh! You made me lose count. It’s all right. I’ll say “about”.', 'I’ve put you in the book today. Twice, now.', 'Don’t stand under the sails. That’s rule one. There’s only the one.'],
      morning: ['The first puff’s always from the lake. I’ve got a page about it.', 'I oiled the latch. It didn’t even say thank you.'],
      evening: ['Look through the sails! Pink, not pink, pink, not pink!'],
      night: ['soft: Night wind’s shy. You have to let it come to you.'],
      carry: ['Heavy! …I’m stronger than I was on Monday, though. I measured.'],
      count: ['…fourteen, fifteen. I can hear you. Sixteen.'],
    },
  },
  'big sister': {
    name: 'Natsu', role: 'big sister', fav: 'acorn hunting',
    lines: {
      any: ['curious: Can you see him from there? …Good. So can I.', 'Don’t let Momo eat that. Whatever it is.', 'laugh: Stay where I can see you. Not you. Well. You too.', 'If you see a soot sprite, you didn’t hear it from me.', 'I’ve got a biscuit, a hanky and some string. What do you need?', 'happy: He said “please” today. To a tree. But still.'],
      morning: ['surprise: He was RIGHT here. …Oh. He’s behind you.', 'We’ve had breakfast. He’s wearing some of it.'],
      evening: ['One more acorn, and then home. He’s been on one more acorn for ages.', 'The tree’s got its evening face on.'],
      night: ['soft: He’s asleep. Don’t creak.'],
      flowers: ['I’m only getting the ones that were leaning anyway.'],
      carving: ['Don’t look yet. It’s a fox. Or it will be, once it’s got ears.'],
    },
  },
  toddler: {
    name: 'Momo', role: 'tiny explorer', fav: 'acorns, all the acorns',
    lines: {
      any: ['surprise: Big tree! Biiig!', 'Up! …Up! …Down.', 'happy: I got a stick.', 'curious: That’s your foot.', 'Hi. …Hi. …Hi.', 'soft: Shh. Leaf.'],
      morning: ['happy: Sun! I did it!', 'laugh: Run run run!'],
      evening: ['I’m not tired. …You’re tired.', 'The sky’s pink. I didn’t do it.'],
      night: ['soft: Night-night, tree. Night-night, you.'],
      play: ['laugh: Again! Again! …Again!', 'happy: I jumped! Did you see my feet?'],
      nap: ['soft: Zzz… acorn…', 'soft: …five more acorns…'],
    },
  },
  angler: {
    name: 'Jiro', role: 'lake angler', fav: 'a still lake at dawn',
    lines: {
      any: ['soft: Mind the third board. It’s a talker.', 'laugh: There’s still no bait on it. I did check.', 'The lake’s having a good think. Best not to lean on it.', 'happy: Ah. You. Good. Stand anywhere you like.', 'A heron came by. We both pretended to be working.', 'curious: Is it late? No, don’t tell me. I was enjoying not knowing.'],
      morning: ['soft: Not a mark on it yet. Look.', 'The mist’s just leaving. It always takes its time over goodbye.'],
      evening: ['This is his hour. I’m not going to look.', 'happy: Gold, all the way across. And nobody’s charging for it.'],
      night: ['laugh: Very peaceful, a lake at night. Apart from the mosquitoes, and me slapping.'],
      fish: ['soft: Look near it. Not at it.', 'laugh: Don’t frighten him. Or me.'],
      look: ['I’m watching the water. It’s my turn.', 'There’s a cloud in there. It’ll swim off in a minute.'],
    },
  },
  mother: {
    name: 'Aiko', role: 'mother of three', fav: 'a quiet minute',
    lines: {
      any: ['Have you seen a boy in a cap? He’ll be the one going the other way.', 'laugh: One umbrella and three children. You do the sum.', 'sad: I came out for one thing. I’ve got four, and none of them’s it.', 'If you find a sock, it’s ours. Don’t even ask.', 'I had a whole minute to myself this morning. I spent it looking for my keys.', 'soft: It’s gone quiet. I don’t like it.'],
      morning: ['surprise: Shoes! Who’s got ONE shoe?', 'Follow the crumbs. That’s where everybody is.'],
      evening: ['Supper’s on. So’s somebody’s sleeve, probably.', 'Nearly home. I’ve been nearly home since three.'],
      night: ['soft: They’re all in bed. Talk very, very quietly.'],
    },
  },
  postman: {
    name: 'Mr. Tanabe', role: 'postman', fav: 'a well-stamped letter',
    lines: {
      any: ['Nothing for you today. I did look twice.', 'I’ve walked this path ten thousand times. That stone’s new.', 'Mind the bag. It’s mostly seed catalogues.', 'happy: The bag’s lighter going home. So are the knees.', 'laugh: The goat up the hill signed for its own parcel. I let it.', 'curious: Did that clock just strike? Then I’m early. How odd.'],
      morning: ['The envelopes are still cold. They warm up by the mill.', 'First round. Everybody’s curtains look like eyes.'],
      evening: ['I leave the furthest house till last. They’ve the best sunset.', 'Two left. One of them’s heavy, so I’m hoping it’s good.'],
      night: ['soft: I’ve only the lantern’s round left. That’s from here to my bed.'],
      walk: ['Left, right, letterbox. It’s a good life.', 'I can’t stop, but I can walk slowly in your direction.'],
    },
  },
  'yukata lady': {
    name: 'Shizuka', role: 'tea house owner', fav: 'cherry blossom tea',
    lines: {
      any: ['You’ve caught me between cups. It’s a lovely place to be caught.', 'The kettle’s on. It usually is. I think it prefers it.', 'laugh: I’ve been carrying this umbrella all day, and the sky’s lost its nerve.', 'soft: Listen. Not a single spoon.', 'happy: I chose your cup this morning. It’s the one with the small chip. It’s friendly.', 'curious: Do I smell plum, or is that just a good day?'],
      morning: ['The first pot’s always for the house. It’s rude not to.', 'soft: The steam’s writing something. It never finishes.'],
      evening: ['I light the lanterns, and then I pour. It tastes different the other way round.'],
      night: ['laugh: The fireflies are doing the lamps’ job for nothing. I ought to speak to them.', 'soft: There’s one cup left in the pot. It can wait for you.'],
    },
  },
  cook: {
    name: 'Daikichi', role: 'noodle cook', fav: 'a bubbling pot of broth',
    lines: {
      any: ['happy: You’ve got that look! That’s a second-bowl look!', 'This broth’s been on since last night. It’s older than some of the customers.', 'laugh: I can’t tell you what’s in it. I wasn’t paying attention.', 'Found any mushrooms? I can smell a mushroom at forty paces.', 'The pot says hello. That was it. That bubble.', 'surprise: Is that the time? I’ve only had three lunches!'],
      morning: ['It’s just me and the pot, this early. It does most of the talking.', 'I’ve swept the step. Now the soup’s got somewhere to arrive.'],
      evening: ['happy: The evening pot’s the good one. It’s had all day to think.', 'Two bowls left, and I know who they’re for.'],
      night: ['soft: The pot’s gone to bed. I’ve put the lid on it.'],
      eat: ['laugh: I’m only tasting it. This is the fourth taste.', 'Mm. Needs… no. No, it doesn’t. Good heavens.'],
    },
  },
  'tall teen': {
    name: 'Ren', role: 'aspiring painter', fav: 'the sky right before sunset',
    lines: {
      any: ['I’m trying to paint the clouds. They keep moving.', 'surprise: Oh! Hello. I’d forgotten I was visible.', 'sad: I had the light just right, and then I blinked.', 'laugh: Don’t look at it yet. It’s embarrassed.', 'I’ve got blue on this hand, and I don’t know whose blue it is.', 'soft: Nobody’s ever in a hurry, in a drawing. That’s what I like about it.'],
      morning: ['soft: Morning light’s so polite. It lets you start again.', 'I’ve sharpened all my pencils. Now I’ve got nothing left to hide behind.'],
      evening: ['This is it. This is the light. Sorry, I can’t talk, I’m looking.', 'If I could put that in a jar, I’d never need to buy orange.'],
      night: ['soft: There’s more colour in the dark than you’d think. It’s just shy.'],
      walk: ['I’m looking for a spot. I’ll know it when I see it.', 'I’ve forgotten my eraser. I’ll just have to be brave.'],
      browse: ['The end loaf’s the best one. Don’t tell Kiko I said so.', 'Two rolls, please. One for the walk home.', 'laugh: I came for bread, and I’ve ended up drawing the steam.'],
      bread: ['It’s still warm. Here, hold your hands near it.', 'If I don’t get home soon, there won’t be any left.', 'laugh: I always say I’ll wait. I never wait.'],
      paint: ['I’ve painted this view nine times. It’s never been the same view.', 'laugh: That blue’s wrong. Or the lake’s wrong.', 'Mind the wet corner. It’s already had my sleeve.', 'The clouds moved. So now I’ve got to move the clouds.'],
      sketch: ['soft: Don’t look yet! …All right. Just the corner.', 'Everyone holds still differently. Have you noticed?', 'I’m only drawing hands today. Hands are hard.', 'If I look up too often, they start to pose.'],
      stars: ['I use the dark paper for this. You draw the light instead.', 'That one’s blinking at me. I keep having to start over.', 'soft: It’s so quiet that I can hear the pencil.'],
      eaves: ['laugh: The rain draws better lines than I do.', 'The page got a drop on it. I turned it into a pond.', 'happy: Come under. There’s room.'],
    },
  },
  'old lady': {
    name: 'Granny Ume', role: 'herbalist', fav: 'wild herbs and good gossip',
    lines: {
      any: ['Leave the roots, dear, and it’ll be there next year.', 'laugh: I’m not slow. The path’s interesting.', 'Mind your knees. You only get the two, and they gossip.', 'I did hear something about somebody. I shan’t say. Ask me again.', 'My cane knows every root in this wood. It’s kicked most of them.', 'curious: You’ve been in the nettles. No? You will be. Look down.'],
      morning: ['The dew’s still on the mint. That’s when it’s got its manners.', 'I’ve been up since the owl went to bed. We passed on the step.'],
      evening: ['soft: The old tree’s creaking. Everybody’s coming in.', 'There’s tea from today’s walk. I know what most of it is.'],
      night: ['soft: It’s only me and the stars, and one of us is humming.'],
    },
  },
  'cap boy': {
    name: 'Sota', role: 'bug catcher', fav: 'beetles',
    lines: {
      any: ['surprise: Don’t tread there! …It’s all right. He’s moved.', 'sad: I had one THIS big. You’ve just missed him.', 'laugh: Mum says no climbing the windmill. I’m not climbing. I’m leaning on it upwards.', 'Bugs have got feelings. And legs. They’ve got more legs than feelings.', 'happy: I’ve got something in my hat. It’s all right. It likes it there.', 'This isn’t a net. It’s a scientific instrument with a hole in it.'],
      morning: ['The grass is still wet! That’s when they slip!'],
      evening: ['The good ones are just waking up.'],
      night: ['soft: Shh. Moth. …Two moths. They’re together.'],
      walk: ['laugh: Can’t stop! Well. I can stop a bit.', 'I know a really good spot. It’s secret. It’s that way.'],
      hunt: ['soft: It’s right there. Don’t breathe.', 'It went left. They always go left.', 'I nearly had it! Did you see? Nearly!', 'You have to be slower than slow. Watch.'],
      ball: ['Momo says it doesn’t count if you use your knee. It counts.', 'Do you want to see me do it with my eyes shut? …Forget I said that.', 'Kenta can do twenty. I can do twenty tomorrow.'],
      ants: ['laugh: They’re moving house. That one’s carrying the sofa.', 'Get down here, you can’t see it from up there!', 'I gave them a crumb. Now I’m their king.'],
      jar: ['surprise: Look underneath! He’s got tiny boots.', 'You can hold it. Two hands. No shaking.', 'I put in a leaf, so he feels at home.'],
      moths: ['If you stand still, they land on your hat.', 'Mum said ten minutes. It’s only been nine. I think.', 'surprise: That one’s got eyes on its wings! Fake ones!'],
      fiveMore: ['Five more minutes! I’ve only just got started!', 'Mum hasn’t called twice yet. Twice is when it counts.', 'It’s not dark. It’s only a bit blue.'],
      snail: ['Snails LOVE this. He’s doing a lap.', 'laugh: I’m timing him. He’s winning. There’s only him.', 'If I go inside, I’ll have to wash my knees.'],
    },
  },
  'basket girl': {
    name: 'Hana', role: 'flower picker', fav: 'pink wildflowers',
    lines: {
      any: ['These are for Grandma Fuku. She likes the pink ones.', 'happy: I’ve said good afternoon to nine flowers. Ten, with you.', 'curious: Did this one look at you? It looked at me.', 'If you pick one, you’ve got to tell it where it’s going.', 'laugh: I’ve got more basket than flowers. That’s the best part of the day.', 'soft: This one’s only just opened. Don’t talk too loud.'],
      morning: ['They’ve all got a drop of water in. Don’t spill them.', 'The first one of the day gets to choose the others.'],
      evening: ['soft: The daisies have shut. I say good night through the door.', 'I’ve got one left over. That means it’s for somebody.'],
      night: ['soft: I left some by the lamp, so they won’t mind the dark.'],
      browse: ['I’m only looking. My hands are behind my back. Look.'],
    },
  },
}

const pick = (a) => a[Math.floor(Math.random() * a.length)]
// never the same line twice running for the same person at the same task
const said = new Map()
const fresh = (id, a) => { const line = pick(a.length > 1 ? a.filter(x => x !== said.get(id)) : a); said.set(id, line); return line }
export function periodOf(T) { if (T.night > 0.6) return 'night'; if (T.dusk > 0.45) return T.sunUp ? 'morning' : 'evening'; return 'day' }
function linesOf(p) {
  const L = p.lines
  if (Array.isArray(L)) return { any: L }
  return L || { any: ['Nice weather.'] }
}
function pool(L, ...keys) {
  const out = []
  for (const k of keys) if (L[k]?.length) out.push(...L[k])
  return out.length ? out : (L.any || ['…'])
}
// They have already had a proper talk or two with her today (or their talks are still on their way): one passing remark
// about what they are doing.
export function passingLine(key, ctx) {
  const p = PROFILES[key] || { name: 'Villager', role: 'villager' }, L = linesOf(p), own = !ctx.doing && L[ctx.stage] || pool(L, ctx.period, 'any')
  const { text, feel } = line(fresh(key, own))
  return { name: p.name, role: p.role, pages: [text], emotions: [feel], greetingPage: -1 }
}
