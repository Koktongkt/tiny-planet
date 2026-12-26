// The catalogue is an index of evidence. It never owns inventory or image bytes.
import {RELICS,FORAGE,canDig} from './collection.js'
import {ACTIVE_DIG_SITES} from '../world/regions.js'
import {FISH_IDS} from '../game/fishTable.js'

export const sightings={
 silver_monkey:['Silver monkey','silver_leaf','Look high in the camphor canopy.'],
 moon_rabbits:['Moonlit rabbits','clover','Watch the meadow after sunset.'],
 duck_family:['Duck family','feather','Follow the little wakes around the lake.']
}
export const galleries=[
 ['ruins','Archaeology', [...RELICS.filter(id=>id!=='crystal'),'ceramic','inscription'],'The potter’s hand','relic_bowl','Look for a thumbprint where the clay turns under the rim. Even a fragment can tell us how a bowl was held.'],
 ['stone','Minerals',['crystal','stone','mineral','moon_crystal','pebble','river_stone','clay'],'A river in stone','crystal','A sharp edge in the hills becomes a smooth pebble downstream. The river does the polishing.'],
 ['leaf','Botany',['flower','moss','camphor','silver_leaf','clover','lavender','lotus','blue_lotus','reed'],'The floating garden','lotus','Look below the flower. A lotus holds its leaves high while its roots stay buried in the mud.'],
 ['shore','Coast',['shell','spiral_shell','rare_shell','clam','seaweed','glass','rare_glass','pearl','driftwood'],'Letters from the tide','spiral_shell','The curl starts at the tiny tip. Trace it outwards to see the shell grow wider with every turn.'],
 ['water','Aquarium',FISH_IDS,'Below the lilies','koi','A fish you let go still belongs in this book. Its markings and length are part of the story of the lake.'],
 ['life','Wildlife',Object.keys(sightings),'Quiet company','feather','The smallest wake usually comes last. Count the ripples after the mother duck passes.'],
 ['year','Seasons',[...Object.values(FORAGE).flat(),'eggshell'],'The summer cabinet','sunflower','An empty cicada shell and a sunflower mark the warm days. Save both sketches for the first cold morning.']
].map(([id,title,items,reward,art,text])=>({id,title,items,reward,art,text}))
export const seasonFor=id=>id==='eggshell'?'spring':Object.keys(FORAGE).find(k=>FORAGE[k].includes(id))
const ids=new Set(galleries.flatMap(g=>g.items))
export function evidence(s,id){
 if(!ids.has(id))return null
 if(s.museum.donated[id]!=null)return 'On display'
 if(s.unlocked['exhibit:'+id])return 'Filed'
 if(sightings[id])return s.satchel.notes[sightings[id][0]]!=null?'Sighting':null
 if(FISH_IDS.includes(id))return s.fish[id]?.count>0?'Filed':null // a catch files itself, kept or released
 if(s.journal.relics[id]?.count||s.journal.forage[id]?.count||s.satchel.first[id]!=null||s.inv[id]>0||s.personal.drawer[id]>0||s.seen[id])return 'Discovered'
 return null
}
export const filed=(s,id)=>['On display','Filed'].includes(evidence(s,id))
export function exhibit(s,id,photo){
 if(!ids.has(id)||filed(s,id))return false
 if(photo!=null){
   if(!sightings[id]||!s.photos.list.some(p=>p.id===photo))return false
   s.unlocked['print:'+id+':'+photo]=true
 }else if(!sightings[id]||!evidence(s,id))return false
 s.unlocked['exhibit:'+id]=true
 return true
}
export const total=(s,g)=>g.items.filter(id=>filed(s,id)).length
export const awarded=(s,g)=>!!s.unlocked['plate:'+g.id]
const trails={peak:'Peak stone circle',ruins:'West lake bank',harbour:'Lighthouse trail',village:'Village bridge',museum:'Museum rise'}
export const digTrail=s=>ACTIVE_DIG_SITES.map(({i,region})=>({i,name:trails[region],open:canDig(s.dig,i,s.day)}))
