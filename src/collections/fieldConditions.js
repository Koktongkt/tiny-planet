// Shared with the Guide. The 3D bed layout only loads with the world.
// Sources that already have their own prompts and cooldowns. No duplicate ground drops.
export const sources={
 garden:['seedpack','turnip','carrot','skyseed','skyberry'],
 remedy:['moonleaf','sunpetal','lavender','medicinal_bloom'],
 flock:['wool','soft_fleece'], apiary:['honey','wax','wild_honey','gold_comb'],
 birch:['birch_bark','birch_log','birch_sap'], // chopping (world/birchWork.js)
 orchard:['apple','gold_apple','hay'], // shaking the apple trees and pulling hay (world/orchardWork.js)
 glade:['bonnet','shelf_mushroom','ring_dust'], // picked in the toadstool glade (world/gladeWork.js)
 heather:['heather','white_heather','cloudberry'], // picked at the heather rocks (world/heatherWork.js)
 beach:['sea_holly','beach_grass','sand_dollar'], // picked on the dune beaches (world/beachWork.js)
 dig:['relic_tile','relic_bell','relic_lens','relic_mask','relic_bowl','inscription','ceramic'],
 fishing:['minnow','crucian','koi','catfish','lake_lord','ayu','char','loach','mackerel','sea_bream','flounder','pufferfish']
}
export const plan={
 forest:'camphor camphor silver_leaf chanterelle moon_fungus ancient_seed monkey_cache',
 meadow:'wheat wheat wheat gold_wheat clover clover four_leaf flax flax blue_bloom strawberry strawberry feather',
 farm:'apricot prize_fruit nectar',
 terraces:'spring_tea fragrant_rice gold_shoot ginger onion ginger onion',
 lake:'lotus blue_lotus lotus_root water_nut lotus pebble pebble river_stone ancient_shell',
 harbour:'spiral_shell rare_shell clam clam seaweed glass rare_glass salt pearl message keepsake',
 cliff:'mineral mineral moon_crystal',
 grove:'mushroom moss wood clover chanterelle feather catkin eggshell catkin',
 coast:'shell clam pinecone driftwood glass shell pinecone clam' // on the open sand, two or three at each dune beach
}
export const rareDays={eggshell:5,silver_leaf:4,chanterelle:3,moon_fungus:4,ancient_seed:6,monkey_cache:7,gold_wheat:4,four_leaf:5,blue_bloom:3,prize_fruit:4,spring_tea:4,fragrant_rice:3,gold_shoot:4,blue_lotus:4,ancient_shell:5,rare_shell:4,rare_glass:5,pearl:6,message:5,keepsake:7,moon_crystal:5}
export const tidal=new Set(['clam','seaweed','rare_shell','pearl','rare_glass','message'])
export const spring=new Set(['spring_tea','gold_shoot','catkin','eggshell'])
export function inWindow(id,day,wet,night,season,phase){
 if(spring.has(id)&&season!=='spring')return false
 if(tidal.has(id)&&Math.abs(Math.cos(phase))>.52)return false
 if(id==='chanterelle'||id==='blue_lotus')return !!wet
 if(id==='moon_crystal'||id==='moon_fungus')return night
 if(id==='nectar'||id==='prize_fruit')return !wet&&!night
 return true
}
export function bonus(source,day,number){
 if(source==='apiary')return number===1?['wax',...(day%5===4?['gold_comb']:day%2?['wild_honey']:[])]:[]
 if(source==='flock'&&number===2&&day%3===0)return ['soft_fleece']
 if(source==='remedy'&&number===2)return ['medicinal_bloom']
 if(source==='dig'&&number===2)return [day%2?'ceramic':'inscription']
 if(source==='garden'&&number===2)return ['seedpack']
 return []
}
// Save the first visit under the same day-keyed map as the reward. A reload
// between two harvests must not turn the second one into another first.
export function harvestBonuses({day,taken},source){
 const first='plus-first-'+source
 const number=taken[first]===day?2:1
 taken[first]=day
 return bonus(source,day,number).filter(item=>{
  const key='plus-reward-'+item
  if(taken[key]===day)return false
  taken[key]=day
  return true
 })
}
export const extraDays = item => rareDays[item]||(['wheat','apricot','strawberry','flax','lotus_root'].includes(item)?2:undefined)
