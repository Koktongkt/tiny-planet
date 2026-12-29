// node --test tests/unit/fishing-every-fish.test.mjs — every fish gets every part of the fishing game, in every water it lives in
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {FISH,FISH_IDS,RARE,CHASERS,habitats,candidates,rollChaser} from '../../src/systems/fish.js'
import {FIGHTS,handSession,handStep,autoHands} from '../../src/systems/handline.js'
import {makeShoal,temperOf,newStalker,stalk} from '../../src/systems/shoal.js'
import {fishingCue} from '../../src/ui/fish/fishingCue.js'
import {dialMove} from '../../src/ui/fish/dial.js'
import {waterHere} from '../../src/game/castSites.js'

const dt=1/60,none={turn:0,lean:0,drag:0,pull:0}
const seasons=['spring','summer','autumn','winter'],times=['morning','day','evening','night']
const when=seasons.flatMap(season=>times.flatMap(period=>['clear','rain'].map(kind=>({season,period,kind,afterRain:kind==='rain',summerArchive:true}))))
// Which ways each kind of fight may go.
const GOES={steady:['left','right','out','dive'],sham:['left','right','out','dive'],dart:['left','right'],dive:['dive'],leap:['left','right','leap'],bolt:['left','right','bolt']}
const play=(s,seen=()=>{})=>{for(let t=0;t<260&&!['caught','slipped'].includes(s.state);t+=dt){handStep(s,dt,autoHands(s,dt));seen(s)}return s.state}

test('each of the 30 fish fights its own way, with a word, a sound caption and a move on the dial, and can be landed',()=>{
  assert.equal(FISH_IDS.length,30)
  for(const id of Object.keys(FIGHTS))assert.ok(FISH[id],id+' is not a fish')
  for(const id of FISH_IDS)for(const size of FISH[id].size){
    const ways=new Set(),s=Object.assign(handSession(id,7,size),{state:'reel',prog:.05})
    let up=0
    assert.equal(play(s,s=>{if(s.run){ways.add(s.run.way);assert.notEqual(dialMove(s),'none',id)}up=Math.max(up,s.air)}),'caught',id+' '+size)
    const fight=FIGHTS[id]||'steady';assert.equal(s.fight,fight)
    assert.ok(ways.size,id+' never ran')
    for(const way of ways){assert.ok(GOES[fight].includes(way),id+' went '+way);assert.ok(fishingCue({leap:'leap',bolt:'bolt',dive:'dive'}[way]||'run',s).caption)}
    for(const way of ['leap','bolt'])assert.equal(ways.has(way),fight===way,id);assert.equal(up>.9,fight==='leap',id);assert.equal(s.shams>0,fight==='sham',id)
  }
})
test('in every water a bigger fish can come, for every small fish that lives there, and it can be hooked and landed',()=>{
  assert.deepEqual(Object.keys(CHASERS).sort(),[...habitats].sort())
  for(const where of habitats){
    assert.ok(CHASERS[where]>.1,where)
    const small=FISH_IDS.filter(id=>FISH[id].spots.includes(where)&&RARE[FISH[id].rarity]<3)
    const biggest=Math.max(...small.map(id=>FISH[id].size[1]))
    for(const id of small){
      const size=FISH[id].size[0];if(Math.max(24,size*1.5)>biggest)continue
      const at=when.filter(c=>candidates(where,c).some(([k])=>k===id)),c=at.map(ctx=>rollChaser(where,{size},ctx,()=>.5,true)).find(Boolean)
      assert.ok(c,where+' '+id)
      const s=Object.assign(handSession(id,3,size),{state:'reel',prog:.4,runs:[],lurker:c})
      for(let t=0;t<4&&s.state==='reel';t+=dt)handStep(s,dt,none)
      assert.equal(s.state,'bite',where+' '+id);for(let k=0;k<30;k++)handStep(s,dt,none);handStep(s,dt,{...none,strike:true})
      assert.equal(s.fishId,c.fishId);assert.equal(s.fight,FIGHTS[c.fishId]||'steady');assert.equal(play(s),'caught',c.fishId)
    }
  }
})
test('a legend never brings a bigger fish, and is never one',()=>{
  for(const id of FISH_IDS.filter(id=>RARE[FISH[id].rarity]===3))for(const where of FISH[id].spots)for(const ctx of when)for(let r=0;r<1;r+=.1){
    assert.equal(rollChaser(where,{fishId:id,size:FISH[id].size[0]},ctx,()=>r,true),null,id)
    assert.notEqual(rollChaser(where,{size:5},ctx,()=>r,true)?.fishId,id)
  }
})
test('every fish follows the lesson of each water it lives in',()=>{
  const her=new Vector3(0,1,0)
  for(const id of FISH_IDS)for(const where of FISH[id].spots){
    let least=9,most=0
    for(let k=0;k<25;k++){const s=makeShoal({water:()=>true,roll:()=>({fishId:id,size:FISH[id].size[0],where})});for(let i=0;i<40;i++)s.update(dt,her);for(const f of s.fish){least=Math.min(least,f.bluffs);most=Math.max(most,f.bluffs)}}
    const kind=temperOf(id)
    if(where==='lake')assert.ok(kind==='bold'||least>=1,id)
    else assert.ok(most<=(kind==='sly'?1:0),id+' '+where)
  }
})
test('the big shadow stays in the water and in sight, in the narrow river and the small pool too',()=>{
  let seed=7;const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647,spots={}
  for(let i=0;i<300000;i++){const n=new Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize(),w=waterHere(n);if(w&&(spots[w.zone]??=[]).length<30)spots[w.zone].push(n)}
  for(const zone of ['lake','river','falls','harbour','rocks','coast']){
    let seen=0,all=0
    for(const c of spots[zone]){const b=Object.assign(newStalker(),{reach:1.4,angle:rnd()*6.28});for(let i=0;i<150;i++){stalk(b,c,i/150,true,1/30,n=>!!waterHere(n));assert.ok(Number.isFinite(b.n.x+b.dir.x));if(i>20){all++;seen+=b.show>.35}}}
    assert.ok(seen/all>.85,zone+' '+seen/all)
  }
})
