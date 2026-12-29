// Fish she can see and tempt (docs/fishing.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeShoal,TEMPERS,temperOf,gap} from '../../src/systems/shoal.js'
import {FISH_IDS} from '../../src/systems/fish.js'

const her=new Vector3(0,1,0),float=new Vector3(0,1,.1).normalize()
const seeded=s=>()=>(s=s*16807%2147483647)/2147483647
const pond=(id,seed=7)=>makeShoal({water:n=>n.angleTo(her)<.3,roll:()=>({fishId:id,size:20}),rnd:seeded(seed)})
const run=(s,seconds,each)=>{for(let t=0;t<seconds;t+=1/60){s.update(1/60,her);if(each?.(t))return t}}
// A patient player: twitches only when a fish has stopped to look, or none has come.
const tempt=(s,seconds=60)=>run(s,seconds,()=>{
  const l=s.lure;if(l.bite)return true
  if((l.mood==='look'||l.mood==='none')&&l.twitched>1.1)s.twitch()
})

test('every kind of fish bites for a patient player, and shy ones take longer than bold ones',()=>{
  const time=id=>{let sum=0;for(let seed=1;seed<13;seed++){const s=pond(id,seed*97);run(s,4);s.land(float);const t=tempt(s);assert.ok(t!=null,id+' '+seed);sum+=t}return sum/12}
  for(const id of FISH_IDS)assert.ok(TEMPERS[temperOf(id)],id)
  const bold=time('minnow'),shy=time('trout')
  assert.ok(bold>1&&bold<9,'bold '+bold);assert.ok(shy>bold&&shy<22,'shy '+shy)
})
test('a float dropped on its head scares a fish; one beside it draws it in',()=>{
  const s=pond('crucian');run(s,4)
  const f=s.fish[0];s.land(f.n.clone());assert.equal(f.state,'flee')
  const q=pond('crucian');run(q,4);const g=q.fish[0]
  const beside=g.n.clone().addScaledVector(g.dir,.4/10.4).normalize();q.land(beside);assert.ok(g.interest>.3);assert.notEqual(g.state,'flee')
})
test('a float left alone still gets a bite, slower than one that is worked',()=>{
  for(const id of ['minnow','loach','trout','common_carp']){
    let still=0,worked=0
    for(let seed=1;seed<13;seed++){
      const a=pond(id,seed*131);run(a,4);a.land(float);const t=run(a,60,()=>a.lure.bite);assert.ok(t!=null,id+' '+seed);still+=t
      const b=pond(id,seed*131);run(b,4);b.land(float);worked+=tempt(b)
    }
    if(id!=='minnow')assert.ok(still>worked,id)
  }
})
test('twitching without a pause frightens them off',()=>{
  const s=pond('trout');run(s,4);s.land(float)
  let fled=0;run(s,8,t=>{if(Math.floor(t*4)!==Math.floor((t-1/60)*4))s.twitch();fled+=s.events.filter(e=>e.type==='flee').length})
  assert.ok(fled>0);assert.equal(s.lure.bite,null)
})
test('running along the bank scatters the fish near her, walking does not',()=>{
  const s=pond('minnow');run(s,4)
  for(let i=0;i<120;i++)s.update(1/60,her,.3)
  assert.equal(s.fish.filter(f=>f.state==='flee').length,0)
  const close=s.fish.filter(f=>gap(f.n,her)<1);let fled=0
  for(let i=0;i<180;i++)fled+=s.update(1/60,her,1).filter(e=>e.type==='flee').length
  assert.ok(fled>=close.length)
})
test('a sly fish bluffs first, and striking at a bluff frightens it',()=>{
  const s=pond('common_carp',21);run(s,4);s.land(float)
  let bluffs=0;run(s,60,()=>{bluffs+=s.events.filter(e=>e.type==='bluff').length;if(bluffs)return true;if((s.lure.mood==='look'||s.lure.mood==='none')&&s.lure.twitched>1.1)s.twitch()})
  assert.equal(bluffs,1);assert.equal(s.lure.bite,null);assert.equal(s.strike(),true);s.update(1/60,her);assert.equal(s.lure.mood,'scared')
})
test('fish stay in the water and the shoal stays small',()=>{
  const s=pond('dace',5);let out=0
  run(s,120,()=>{assert.ok(s.fish.length<=4);out=Math.max(out,...s.fish.map(f=>f.n.angleTo(her)*10.4))})
  assert.ok(out<.3*10.4+.1,'out '+out)
})
