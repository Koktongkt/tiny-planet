import {FISH_IDS} from '../../game/fishTable.js'
// The atlases are ordered independently of the save and recipe lists.
import finds from './fieldIds.json' with {type:'json'}
import goods from './goods.json' with {type:'json'}
import signs from './signs.json' with {type:'json'}
import {furnishings} from '../../systems/museumGoods.js'
const aliases={birch_board:'board',...Object.fromEntries(Object.entries(furnishings).map(([k,v])=>[k,v.art])),onigiri:'ball',grilledfish:'grill',acorn_cookie:'cookie',teacup:'cup',honey_persimmon:'hp',pine_tea:'pine',fluff_pillow:'pillow',wool_scarf:'scarf',crystal_lamp:'crylamp',shard_charm:'charm'}
const slots=new Map()
function fill(ids,columns,rows,sheet){
  ids.forEach((id,i)=>slots.set(id,{sheet,size:columns*100+'% '+rows*100+'%',position:(i%columns*100/(columns-1))+'% '+(Math.floor(i/columns)*100/(rows-1))+'%'}))
}
fill(finds,11,11,'finds')
fill(goods,12,13,'goods')
// Pictures that are not things she owns: the menu, prompts, settings and insects (studios/signArt.js).
fill(signs,6,6,'signs')
// Every fish picture comes from its own model (studios/fishArt.js), so the older studies in finds.webp are not used.
fill(FISH_IDS,6,5,'catches')
export function slot(id){
  const base=id?.replace?.(/_perfect$/,'')
  return slots.get(base==='packet'?'seedpack':base)||slots.get(aliases[base])
}
