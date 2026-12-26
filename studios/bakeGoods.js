// Offline art bake for finished goods, framed like the finds.
import {product} from './madeGoods.js'
import {studio} from './frameArt.js'
import ids from '../src/ui/bag/goods.json' with {type:'json'}
const {sheet,draw}=studio(12,11)
for(const [index,id] of ids.entries())draw(product(id),index,[.64,index<30?1.65:.94,3])
window.baked={data:ids,sheet,webp:sheet.toDataURL('image/webp',.95)}
