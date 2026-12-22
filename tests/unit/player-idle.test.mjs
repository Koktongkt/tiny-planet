import test from 'node:test'
import assert from 'node:assert/strict'
import {clips,playerIdles,chooseContext} from '../../src/animation/playerIdle.js'
import {HER_MOTION} from '../../src/characters/motion.js'

test('37 distinct player idles and no removed clips in any player pool',()=>{
 const ids=new Set(clips.map(([id])=>id))
 assert.equal(ids.size,37)
 for(const key of ['rock','tiptoe','breath']){
   assert(!ids.has(key))
   assert(!playerIdles.fidgets[key])
 }
 for(const id of Object.values(playerIdles.sets).flat())assert(ids.has(id))
 assert(HER_MOTION.sets.day.includes('rock'))
})
const st={idleSite:()=> 'grass',safePlay:()=>true}
const life={idle:12,rnd:()=>.8}
test('meadow rest requires dry ground, time and clearance',()=>{
 assert.equal(chooseContext(st,life,{},false),'cloudRest')
 for(const patch of [{act:'fish'},{intent:.3},{bridge:true},{safePlay:()=>false},{talking:true},{idleSite:()=> 'blocked'}])
   assert.equal(chooseContext({...st,...patch},life,{},false),null)
 assert.equal(chooseContext(st,life,{wet:.8},false),null)
 assert.equal(chooseContext(st,{...life,idle:2},{},false),null)
})
test('location cues and weather work independently',()=>{
 for(const [id] of clips.slice(22,30)){
   if(id!=='cosy')assert.equal(chooseContext({...st,idleSite:()=>id},life,{},false),id)
 }
 const l={...life,rnd:()=>.2}
 assert.equal(chooseContext(st,l,{rain:1},true),'cosy')
 for(const [env,id] of [[{rain:.2},'drizzle'],[{rain:.9},'storm'],[{night:.8},'motes'],[{dusk:.8,phase:1.5},'amber'],[{},'stalks']])
  assert.equal(chooseContext(st,l,env,false),id)
 assert.equal(chooseContext({...st,gust:true},l,{},false),'windy')
 assert.equal(chooseContext({...st,idleSite:()=>null},l,{day:1,phase:.45},false),'glare')
})
