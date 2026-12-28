// What kind of gesture she uses to gather each item (her action poses live in src/art/chibi/acts.js).
// Shared by the game (how long the pickup takes) and her pose chunk (how it looks). Unknown items use 'pluck'.
export const ITEM_GESTURE = {
  flower: 'sniff', herbs: 'sniff',
  moss: 'pluck', glowmoss: 'pluck', mushroom: 'pluck', acorn: 'pluck', pinecone: 'pluck', coin: 'pluck', skyseed: 'pluck',
  berries: 'bush', tea: 'bush', rice: 'bush',
  reed: 'pull', bamboo: 'bush',
  wood: 'heavy', driftwood: 'heavy', stone: 'heavy',
  shell: 'scoop', clay: 'scoop',
  crystal: 'chip', shard: 'chip',
  firefly: 'catch', fluff: 'catch',
  wool: 'wool',
  honey: 'bush', // both hands at the hive's lid
  birch: 'chop', // not an item: a birch in the grove (world/BirchChop.jsx, timing in world/birchWork.js)
  apple_tree: 'shake', // not an item: an apple tree in the orchard (world/OrchardPlay.jsx)
  hay: 'pull', // a bundle from a bale in the orchard
  bonnet: 'pluck', shelf_mushroom: 'pluck', ring_dust: 'scoop', // in the toadstool glade (world/GladePlay.jsx)
  heather: 'pluck', white_heather: 'pluck', cloudberry: 'pluck', // at the heather rocks (world/HeatherPlay.jsx)
  beach_grass: 'pull', sea_holly: 'pluck', sand_dollar: 'scoop', // on the dune beaches (world/BeachPlay.jsx)
  sandcastle: 'castle', // not an item: a heap of sand she builds up (world/BeachPlay.jsx, timing in world/beachWork.js)
  farm_tree: 'shake', // not an item: a persimmon tree on the bee farm (beefarm/TreeShake.jsx)
}
// seconds she is busy (movement locked); the item still lands in the bag at ~1 s
export const GESTURE_DUR = { pluck: 0.95, sniff: 1.3, bush: 1.0, pull: 1.15, heavy: 1.3, scoop: 1.15, chip: 1.3, catch: 1.2, wool: 1.15, shake: 1.9, chop: 3, castle: 3.9 }
export const gestureOf = (item, over) => (over && over[item]) || ITEM_GESTURE[item] || 'pluck' // over: a character's motion.gestures
