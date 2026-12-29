// Motion profiles: everything about HOW a chibi character behaves, as data. A new character = copy HER_MOTION with
// motionProfile(HER_MOTION, { ...only what differs }) and pass it to makeLife(rnd, profile). The life layer (life.js),
// the item gestures (acts.js) and the tools read these fields; nothing else needs editing for a different personality.
// What they LOOK like (size, shape, colours) lives in the character's cfg (body / outfit / hair); how they WALK is
// cfg.walk (stride, bounce, sway, rate...). Times are seconds; [a, b] means a random time between a and b.
export const HER_MOTION = {
  name: 'her',
  lively: 1, // scales every extra motion (fidgets, reactions, breathing, springs): 0.6 = calm elder, 1.2 = bouncy kid

  // idle fidgets she can do, and how long each takes (poses are in life.js; add a pose there to add a new name)
  fidgets: { look: 3.4, stretch: 2.6, rock: 2.8, satchel: 2.0, hum: 3.6, pebble: 2.6, hands: 2.8, tiptoe: 2.4, catch: 3.2, shiver: 1.6, yawn: 2.6, tummy: 2.8, growl: 1.8, peek: 2.6 },
  // which ones she picks from in each situation (repeat a name to make it more likely)
  sets: {
    day: ['look', 'stretch', 'rock', 'satchel', 'hum', 'pebble', 'hands', 'tiptoe'],
    rain: ['catch', 'shiver', 'catch', 'look', 'satchel', 'hands'],
    night: ['yawn', 'look', 'rock', 'yawn', 'hum'],
    seated: ['look', 'hum', 'look'],
    hungry: ['tummy', 'growl', 'peek', 'tummy', 'look'],
    indoor: ['look', 'stretch', 'rock', 'satchel', 'hum', 'hands', 'tiptoe'], // her house: no pebbles to kick, no rain to catch
    stove: ['hum', 'look', 'hum', 'rock', 'hands'], // by the warm stove she hums more
  },
  fidgetAfter: 2.5, // first fidget after standing still this long
  fidgetEvery: [5, 11],

  // long idle: sit down, then sometimes lie back and watch the sky, then get sleepy
  sitAfter: 18,
  lieChance: 0.35, // one roll per idle spell, once seated
  lieAfter: 32,
  sleepyAfter: 25,

  // reactions: switch any off for a character who would not do it
  can: { skip: true, skid: true, wave: true, dodge: true, sit: true, lie: true, rainHunch: true, glanceAtCamera: true },
  skipEvery: [9, 21], // on a long fine-weather walk
  skidAfterRun: 5, // skid only when stopping hard after running at least this long
  skidChance: 0.3, // ...and then only this often (each such stop rolls once; no cooldown)
  waveEvery: [40, 70], // cooldown between waves at villagers
  sighEvery: [6, 12], // when tired

  // energy (the game's 0-100): tired walk below tiredBelow (full at 5), hungry fidgets at or below hungryAt
  tiredBelow: 35,
  hungryAt: 25,

  // pose sizes
  yawnUp: 1.75, // how far the arms go up in a yawn (keep the hands beside the hair, not in it)
  lieLift: 0.012, // lift the body off the ground when lying back (bigger heads / bellies need more)

  // item -> gesture overrides on top of src/game/actItems.js (e.g. { wood: 'pluck' } for a strong grandpa)
  gestures: {},
}

/** a new profile from a base: shallow-merges the top level and the nested objects (fidgets, sets, can, gestures) */
export function motionProfile(base, over = {}) {
  const out = { ...base, ...over }
  for (const k of ['fidgets', 'sets', 'can', 'gestures']) out[k] = { ...base[k], ...(over[k] || {}) }
  return out
}
export const between = (rnd, [a, b]) => a + rnd() * (b - a)

// Grandma Fuku: calmer, slower fidgets, no skip/skid/lie. restActs lets the bench sit/chat
// poses still run the seated fidgets (the game marks those as st.act, which would otherwise count as "busy").
export const FUKU_MOTION = motionProfile(HER_MOTION, {
  name: 'fuku',
  lively: 0.6,
  // (pass 40) gentle, wise, caring: a fond look, a contented hum with closed eyes, a knowing nod
  fidgets: { hum: 4.6, nod: 3.2, fond: 4.4 },
  humEyes: 0.85,
  sets: {
    day: ['fond', 'hum', 'nod', 'look', 'fond', 'rock'],
    rain: ['look', 'hum', 'nod'],
    night: ['yawn', 'hum', 'nod'],
    seated: ['fond', 'hum', 'nod', 'look'],
    hungry: ['look', 'hum', 'nod'],
    indoor: ['fond', 'hum', 'nod', 'look'],
    stove: ['hum', 'fond', 'hum', 'nod'],
  },
  fidgetAfter: 3.5,
  fidgetEvery: [8, 16],
  sitAfter: 8,
  lieChance: 0,
  can: { skip: false, skid: false, wave: true, dodge: false, sit: false, lie: false, rainHunch: true, glanceAtCamera: true },
  waveEvery: [20, 30],
  yawnUp: 1.2,
  restActs: ['sit', 'chat'],
})

// Professor Hoshino: pushes up his glasses, studies his hands, looks about. No book (golden sheet: empty hands). A little livelier than Fuku, still an elder.
export const HOSHINO_MOTION = motionProfile(HER_MOTION, {
  name: 'hoshino',
  lively: 0.75,
  // his own poses live in hoshinoActs.js (eureka, peer, chin, lecture, behind, greet; notebook adds the book)
  fidgets: { glasses: 2.0, eureka: 3.2, peer: 3.8, chin: 4.2, lecture: 4.4, behind: 5.0, notebook: 6.0, greet: 2.8 },
  sets: {
    day: ['behind', 'peer', 'chin', 'lecture', 'glasses', 'notebook', 'look', 'behind', 'peer', 'eureka'],
    rain: ['look', 'catch', 'chin', 'glasses'],
    night: ['yawn', 'look', 'behind', 'chin'],
    seated: ['look', 'chin', 'notebook', 'glasses'],
    hungry: ['look', 'chin'],
    indoor: ['behind', 'chin', 'notebook', 'lecture', 'glasses', 'eureka'],
    stove: ['look', 'behind', 'hum'],
  },
  fidgetAfter: 3.0,
  fidgetEvery: [4, 9], // busy-minded: something catches his interest often
  sitAfter: 22,
  lieChance: 0,
  can: { skip: false, skid: false, wave: true, dodge: false, sit: true, lie: false, rainHunch: true, glanceAtCamera: true },
  waveEvery: [30, 50],
  yawnUp: 1.35,
  restActs: ['look', 'sit'],
})

// Grandpa Ishi: slow, chill and loud. Leans on his cane, puffs his pipe, and now and then laughs out loud ("ho ho ho",
// leaning way back). His own idle actions (smoke, laugh) are posed in ChibiIshi.jsx on top of this life layer.
export const ISHI_MOTION = motionProfile(HER_MOTION, {
  name: 'ishi',
  lively: 0.6,
  fidgets: { smoke: 6.5, laugh: 3.0, nod: 2.2, ponder: 3.4, point: 2.6, thump: 2.2, chuckle: 2.6 },
  // dozing off (rolled once per idle spell after dozeAfter s still): standing at night, or sitting (more likely at night)
  dozeAfter: 10, doze: { standNight: 0.4, sitNight: 0.75, sitDay: 0.35 },
  sets: {
    day: ['smoke', 'look', 'laugh', 'ponder', 'smoke', 'look', 'laugh', 'nod'],
    rain: ['look', 'smoke', 'shiver'],
    night: ['smoke', 'look', 'smoke', 'ponder', 'laugh'],
    seated: ['smoke', 'look', 'laugh', 'nod', 'ponder'],
    hungry: ['look', 'smoke'],
    indoor: ['smoke', 'look', 'laugh'],
    stove: ['smoke', 'look'],
  },
  fidgetAfter: 3,
  fidgetEvery: [4, 9],
  sitAfter: 999,
  lieChance: 0,
  can: { skip: false, skid: false, wave: true, dodge: false, sit: false, lie: false, rainHunch: true, glanceAtCamera: true },
  waveEvery: [25, 45],
  yawnUp: 1.0,
  restActs: ['sit', 'chat'],
})

// Gonta the fisherman: patient and steady. A heavier, unhurried walk (cfg.walk); few, slow idle fidgets (scratching his
// stubble, a back stretch); a nod instead of a wave; never sits on the grass (he fishes from his folding chair instead).
// His own poses (the rod, fishing, nod, gift hum) live in ChibiGonta.jsx on top of the shared life layer.
export const GONTA_MOTION = motionProfile(HER_MOTION, {
  name: 'gonta',
  lively: 0.75,
  fidgets: { stubble: 3.2, backstretch: 3.4 },
  sets: {
    day: ['stubble', 'look', 'backstretch', 'look', 'stubble'],
    rain: ['stubble', 'look', 'look'],
    night: ['backstretch', 'look', 'stubble'],
    seated: ['look', 'stubble'],
    hungry: ['look', 'stubble'],
    indoor: ['stubble', 'look', 'backstretch'],
    stove: ['look', 'stubble'],
  },
  fidgetAfter: 3,
  fidgetEvery: [6, 12],
  sitAfter: 999,
  lieChance: 0,
  can: { skip: false, skid: false, wave: false, dodge: false, sit: false, lie: false, rainHunch: false, glanceAtCamera: true },
  nodEvery: [25, 45], // cooldown between greeting nods at villagers
  carryChance: 0.5, // rolled each time he sets off walking: the rod over his shoulder, or empty-handed
  sitChance: 0.5, // rolled each time he starts fishing: from his folding chair, or standing
  fishWait: [7, 14], // fishing: quiet waiting between reels
  catchChance: 0.4, // ...and how often a reel lands a fish
})

// Daikichi (draft): a fiery, passionate, loud noodle cook. His own moves are posed in daikichiActs.js (cook at his wok
// station, the loud welcome, the belly laugh). At the station (L.station) he cooks most of the time.
export const DAIKICHI_MOTION = motionProfile(HER_MOTION, {
  name: 'daikichi', lively: 1.1, fidgetAfter: 1.5, fidgetEvery: [2, 5],
  fidgets: { cook: 7.0, welcome: 2.8, laugh: 3.2, wave: 2.6 },
  sets: { day: ['look', 'laugh', 'look', 'hum', 'stretch'], indoor: ['look', 'laugh', 'hum'], rain: ['look', 'laugh'],
    night: ['yawn', 'look', 'laugh'], hungry: ['tummy', 'look'], stove: ['look', 'laugh'] },
  station: ['cook', 'cook', 'cook', 'laugh', 'cook', 'look'], // what he picks at his wok station
  tout: ['look', 'wave', 'welcome', 'look', 'laugh', 'wave', 'look'], // out front of his stall, looking round for customers
  restActs: ['cook', 'tout', 'wave', 'look'], // the game's stops still count as idle, so his moves play there
  can: { skip: false, skid: false, lie: false, sit: false }, waveEvery: [25, 45],
})

// Hana (draft): a cheerful, bubbly, energetic kid who loves flowers. Her own moves are posed in hanaActs.js (twirl, sniff, pick, bounce, butterfly, greet; the happy walk and the basket)
export const HANA_MOTION = motionProfile(HER_MOTION, {
  name: 'hana', lively: 1.12, fidgetAfter: 2.6, fidgetEvery: [4, 9], // bubbly: something new to do often
  fidgets: { twirl: 2.6, sniff: 3.8, pick: 4.4, bounce: 2.2, greet: 2.8, butterfly: 5.0 },
  sets: { day: ['sniff','pick','bounce','twirl','butterfly','look','sniff','pick','bounce','hum','butterfly'], indoor: ['bounce','hum','twirl','look','hands'],
    rain: ['look','catch','shiver','bounce'], night: ['look','yawn','hum'], hungry: ['tummy','look'], stove: ['hum','bounce','look'] },
  can: { skid: false, lie: false }, skipEvery: [10, 22], yawnUp: 1.35,
  restActs: ['look', 'sit'], // standing or sitting at a spot in her day plan (npc/villagers/hana.js) still counts as idle: her moves and the greeting play there
  sitAfter: 24, // on a long stay she sits down on the grass to rest
})


// Momo: the tiny explorer. Bouncy and curious, wide-eyed; no lying back, but he skips and skids like a kid.
export const MOMO_MOTION = motionProfile(HER_MOTION, {
  name: 'momo', lively: 1.18, fidgetAfter: 2.2, fidgetEvery: [4, 9],
  // his own moves are posed in momoActs.js (curious: bug, inspect, poke; playful: toss, airplane, hops; greet = the player)
  fidgets: { bug: 6.0, inspect: 5.2, poke: 4.2, toss: 3.6, airplane: 4.8, hops: 3.8, greet: 3.0 },
  sets: {
    day: ['bug', 'inspect', 'poke', 'toss', 'toss', 'airplane', 'hops', 'look', 'tiptoe', 'pebble', 'inspect', 'poke'],
    rain: ['catch', 'shiver', 'catch', 'look', 'inspect', 'hands'],
    night: ['yawn', 'look', 'inspect', 'yawn', 'rock'],
    hungry: ['tummy', 'growl', 'tummy', 'look', 'inspect'],
    indoor: ['look', 'tiptoe', 'rock', 'hands', 'inspect', 'toss'],
    stove: ['look', 'rock', 'hands', 'inspect'],
  },
  can: { lie: false }, skipEvery: [6, 13], yawnUp: 1.35, sitAfter: 26,
  restActs: ['play'], // the toddler routine marks his play spells as st.act 'play': let his fidgets run then
})

// Natsu (draft): Momo's big sister. Cheerful and steady, keeps an eye on him; the shared fidgets only (no satchel).
export const NATSU_MOTION = motionProfile(HER_MOTION, {
  name: 'natsu', lively: 1.05, fidgetAfter: 3, fidgetEvery: [5, 11],
  sets: {
    day: ['look', 'stretch', 'rock', 'hum', 'pebble', 'hands', 'tiptoe', 'look'],
    rain: ['catch', 'shiver', 'catch', 'look', 'hands'],
    hungry: ['tummy', 'growl', 'tummy', 'look'],
    indoor: ['look', 'stretch', 'rock', 'hum', 'hands', 'tiptoe'],
  },
  can: { lie: false }, skipEvery: [12, 24], sitAfter: 30,
  restActs: ['look'], // pacing by the giant tree, her 'look' stops still count as idle
})

// Kiko: cheerful baker, short grounded steps and hands-first idle gestures.
export const KIKO_MOTION = motionProfile(HER_MOTION, {
  name: 'kiko', lively: 0.87,
  fidgets: { call: 3.2, wave2: 2.6 }, // her own: call customers over, a happy two-handed wave (posed in kikoActs.js)
  sets: { day: ['look', 'call', 'hum', 'wave2', 'look', 'hands'], rain: ['look', 'hands'], night: ['yawn', 'hum', 'look'],
    seated: ['look', 'hum'], hungry: ['tummy', 'look'], indoor: ['hum', 'hands', 'look', 'wave2'], stove: ['hum', 'hands', 'look'] },
  can: { skip: false, skid: false, sit: false, lie: false }, lieChance: 0,
  waveEvery: [25, 45],
})

// Mr. Tanabe, the postman: hard-working, punctual, reliable, someone you can ask for help (KT). Brisk and upright on the
// road; when he stops he checks his pocket watch, sorts the post from his satchel, looks about for whoever the next letter
// is for. He touches his cap and bows to greet (all three posed in tanabeActs.js). Now and then he takes a short break on
// the square's second bench (App.jsx Walker), where the seated set plays. No skipping, no lying in the grass.
export const TANABE_MOTION = motionProfile(HER_MOTION, {
  name: 'tanabe', lively: 0.8, // steady, not fidgety
  // his own poses live in tanabeActs.js: watch (pocket watch), post (sorts the letters in his satchel), bow (greeting)
  fidgets: { watch: 3.8, post: 5.4, bow: 2.6 },
  sets: { day: ['watch', 'look', 'post', 'satchel', 'watch', 'hands', 'post', 'look'], indoor: ['look', 'watch', 'post', 'hum'],
    rain: ['look', 'watch', 'satchel'], night: ['watch', 'yawn', 'look'], seated: ['look', 'watch', 'post', 'hum', 'look'], hungry: ['tummy', 'look', 'watch'], stove: ['hum', 'look', 'watch'] },
  fidgetAfter: 2.5, fidgetEvery: [5, 10],
  can: { skip: false, skid: false, lie: false, wave: false /* greets with a cap-touch bow instead (tanabeActs 'bow') */ }, lieChance: 0, sitAfter: 60, // upright: rarely sits on his own (his break is on the square's bench)
  restActs: ['look', 'sit', 'stretch'], // his path pauses and the bench break still count as idle, so his own moves play there
})
