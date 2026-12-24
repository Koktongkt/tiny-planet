// Items (ids, names, categories). Pure data (no three.js) so the UI can use it too. This file sits in the startup chunk
// (the save, toasts and pets use it), so recipes, spawns and the Stage B item labels live in lazy files: recipes.js, itemsB.js.
export const ITEMS = {
  moonleaf: { name: 'Moonleaf', cat: 'forest', desc: 'Soft silver leaves from Ume’s garden.' },
  lavender: { name: 'Lavender', cat: 'forest', desc: 'A fragrant purple spike.' },
  sunpetal: { name: 'Sunpetal', cat: 'forest', desc: 'White petals with a golden heart.' },
  wood: { name: 'Wood', cat: 'forest', desc: 'Fallen branches from the forest floor.' },
  pinecone: { name: 'Pinecone', cat: 'forest', desc: 'Smells of resin and rain.' },
  mushroom: { name: 'Mushroom', cat: 'forest', desc: 'A plump red-capped mushroom.' },
  acorn: { name: 'Acorn', cat: 'forest', desc: 'A tiny hat on a tiny nut.' },
  moss: { name: 'Moss', cat: 'forest', desc: 'Soft and springy, from shady stones.' },
  flower: { name: 'Wildflower', cat: 'meadow', desc: 'A sprig of meadow flowers.' },
  herbs: { name: 'Herbs', cat: 'meadow', desc: 'Fragrant leaves for tea.' },
  berries: { name: 'Berries', cat: 'meadow', desc: 'Sweet and a little sour.' },
  fluff: { name: 'Dandelion Fluff', cat: 'meadow', desc: 'Make a wish, then keep it.' },
  wool: { name: 'Wool', cat: 'meadow', desc: 'Freshly shorn, still warm.' },
  fish: { name: 'Fish', cat: 'water', desc: 'A silvery lake fish.' },
  shell: { name: 'Shell', cat: 'water', desc: 'Swirled like a tiny trumpet.' },
  reed: { name: 'Reed', cat: 'water', desc: 'Long, bendy and strong.' },
  clay: { name: 'Clay', cat: 'water', desc: 'Cool grey clay from the shore.' },
  driftwood: { name: 'Driftwood', cat: 'water', desc: 'Smoothed silver by the sea.' },
  rice: { name: 'Rice', cat: 'terraces', desc: 'A bundle of golden rice.' },
  bamboo: { name: 'Rice Straw', cat: 'terraces', desc: 'Sun-dried stalks tied for weaving.' },
  tea: { name: 'Tea Leaves', cat: 'terraces', desc: 'Young leaves from the tea bushes.' },
  stone: { name: 'Stone', cat: 'cliff', desc: 'A good flat stone.' },
  crystal: { name: 'Crystal', cat: 'cliff', desc: 'It hums faintly near the waterfall.' },
  water: { name: 'Spring Water', cat: 'cliff', desc: 'Clear, cold water from the falls or the village well.' },
  coin: { name: 'Old Coin', cat: 'ruins', desc: 'Worn smooth. Who dropped it?' },
  glowmoss: { name: 'Glowing Moss', cat: 'ruins', desc: 'Only glows after dark.' },
  shard: { name: 'Pottery Shard', cat: 'ruins', desc: 'A piece of a painted bowl.' },
  firefly: { name: 'Firefly', cat: 'night', desc: 'A little light in a jar.' },
  rod: { name: 'Fishing Rod', cat: 'tool', desc: 'Cast from a bank, pier or boat.' },
  can: { name: 'Watering Can', cat: 'tool', desc: 'Carries spring water.' },
  lantern: { name: 'Lantern', cat: 'tool', desc: 'Lights your way and reveals glowing moss.' },
  onigiri: { name: 'Onigiri', cat: 'food', desc: 'Rice ball with grilled fish.' },
  soup: { name: 'Mushroom Soup', cat: 'food', desc: 'Warm and earthy.' },
  jam: { name: 'Berry Jam', cat: 'food', desc: 'A jar of summer.' },
  teacup: { name: 'Herbal Tea', cat: 'food', desc: 'Steaming and calm.' },
  grilledfish: { name: 'Grilled Fish', cat: 'food', desc: 'Salted and crisp, straight off her stove.' },
  wreath: { name: 'Flower Wreath', cat: 'decor', desc: 'Hang it by your door.' },
  mosslamp: { name: 'Moss Lamp', cat: 'decor', desc: 'A soft green glow.' },
  basket: { name: 'Woven Basket', cat: 'decor', desc: 'For things worth keeping.' },
  chime: { name: 'Shell Wind Chime', cat: 'decor', desc: 'Sings when the wind passes.' },
  bridgekit: { name: 'Rope Bridge', cat: 'unlock', desc: 'Opens a path up the cliff.' },
  skyseed: { name: 'Sky Seed', cat: 'treasure', desc: 'Found at the cliff-top picnic spot.' },
}
export const TOOLS = ['rod', 'can', 'lantern']
export const DECOR = ['wreath', 'mosslamp', 'basket', 'chime']
// Only base inventory can be stored. Lazy item registrations are unavailable during save migration.
export const DRAWER_ITEMS = new Set(Object.keys(ITEMS).filter(id => !['tool', 'unlock', 'treasure'].includes(ITEMS[id].cat)))

import {furnishings} from '../systems/museumGoods.js'
export const decorName=id=>furnishings[id]?.name||ITEMS[id]?.name||id
