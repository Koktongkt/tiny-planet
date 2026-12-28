import {R,around,height,dir,ZONES} from '../world.js'
import {bankPoint} from '../world/paddyChores.js'
import {pt} from '../beefarm/layout.js'
import {millYard} from '../world/meadowLayout.js'
import {woodAt} from '../world/forestLayout.js'
import {grovePoint} from '../world/birchGrove.js'
import {KX} from '../world/dunes.js'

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
const tidal=new Set(['clam','seaweed','rare_shell','pearl','rare_glass','message'])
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
const row=(z,i,centres)=>{
 switch(z){
 case 'forest':return woodAt(...[[-1.8,.8],[2.5,-1.1],[-3,.4],[1.4,-2.1],[-2.4,1.2],[.2,1.35],[2.8,1.8]][i])
 case 'meadow':return millYard(...[[1.1,.24],[1.6,.54],[2.3,.23],[1.8,.14],[-1.3,.5],[.9,-1.8],[.25,-1.9],[-1.6,-.65],[-2.2,-.7],[2,-1.5],[.1,1.8],[-.5,1.7],[-2,2.3]][i]).n
 case 'grove':return grovePoint(...[[.62,.72],[.95,-.75],[-.15,.95],[.1,-.85],[-.75,1.65],[1.6,1.35],[-1.25,.62],[0,2.1],[1.3,.75]][i])
 case 'farm':return pt(...[[-.24,-1.87],[-1.12,-.81],[.78,-.89]][i])
 case 'terraces':return bankPoint(i%4,i<4?-.04:3.34,1.37)
 case 'lake':return around(centres.lake,ZONES.lake.r+.014,.34+i*.69)
 case 'coast':{const [lon,dx,y]=[[-1.62,-.45,.25],[-1.62,-1,.12],[-1.62,.55,1.25],[-1.62,2.75,.2],[.02,1,.1],[.02,1.75,.15],[2.72,.15,.85],[2.72,.9,.15]][i];return dir(-.804+y/R,lon+dx/KX)}
 case 'harbour':return dir(i%2?-.845:-.824,(i%2?2.156:1.027)+.04*(Math.floor(i/2)-2.5))
 default:return around(centres.cliff,ZONES.cliff.r+.04,i*2.05)
 }
}
export function extraSpots(centres){
 return Object.entries(plan).flatMap(([zone,items])=>items.split(' ').map((item,i)=>{
  const n=row(zone,i,centres),pos=n.clone().multiplyScalar(R+height(n))
  return {id:'plus-'+item+'-'+i,item,n,pos,stand:n,standPos:pos,spin:i*2.4+.51,s:1,zone,extra:true,days:rareDays[item]||(['wheat','apricot','strawberry','flax','lotus_root'].includes(item)?2:undefined)}
 }))
}
