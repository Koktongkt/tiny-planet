// The bee farm's items (lazy, like itemsB.js): honey from the hives and the dessert it makes. Importing merges them into ITEMS.
import { ITEMS, DRAWER_ITEMS } from './items.js'
ITEMS.honey = { name: 'Honey', cat: 'meadow', desc: 'A whole meadow, kept in a jar.' }
ITEMS.honey_persimmon = { name: 'Honey Persimmon', cat: 'food', desc: 'Soft persimmon, slow-warmed in honey. Best shared.' }
// The lantern recipe needs it, so it is named with the recipes and not only once the field finds load.
ITEMS.wax = { name: 'Beeswax cakes', cat: 'meadow', desc: 'Warm gold cakes from the hive. Good for lanterns.' }
DRAWER_ITEMS.add('wax')
