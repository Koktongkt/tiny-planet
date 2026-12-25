// Offline art bake for the satchel. One transparent sheet, no WebGL in the bag.
import {fields,fieldAsset} from '../src/collections/fieldSet.js'
import {studies,makeFind} from '../src/collections/finds.js'
import {studio} from './frameArt.js'
const {sheet,draw}=studio(11,10),data={}
for(const [index,id] of [...Object.keys(studies),...Object.keys(fields)].entries()){
 const e=fields[id],g=e?fieldAsset(id):makeFind(id)
 const [zone,name,note]=e?[e.zone,e.name,e.note]:studies[id].slice(1)
 data[id]={name,zone,note}
 if(id==='shell')g.rotation.set(1.1,Math.PI,0)
 draw(g,index,[.84,.85,3])
}
window.baked={data,sheet,webp:sheet.toDataURL('image/webp',.95)}
