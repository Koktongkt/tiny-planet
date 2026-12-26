// Offline art bake for the menu, prompt and settings pictures, framed like the finds and goods.
import {sign} from './signArt.js'
import {studio} from './frameArt.js'
import ids from '../src/ui/bag/signs.json' with {type:'json'}
const {sheet,draw}=studio(6,6)
for(const [index,id] of ids.entries())draw(sign(id),index,[.64,.94,3])
window.baked={data:ids,sheet,webp:sheet.toDataURL('image/webp',.95)}
