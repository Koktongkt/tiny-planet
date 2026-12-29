import test from 'node:test'
import assert from 'node:assert/strict'
import {handSession,handStep,thumb,fishSwim,newSwim,WAYS,FIGHTS,LEAP,autoHands} from '../../src/systems/handline.js'
import {FISH_IDS} from '../../src/systems/fish.js'

const run=(s,seconds,i={})=>{for(let t=0;t<seconds;t+=1/60)handStep(s,1/60,{turn:0,lean:0,pull:0,...i})}

test('a thumb still held after the cast can strike with its next flick, but not with the cast itself',()=>{
  const g=thumb(390);let t=0
  const flick=()=>{for(let i=0;i<8;i++)g.move(200,g.y-14,t+=16)}
  g.down(200,700,t);flick()
  assert.equal(g.flick(34,.55),true)
  g.rest()
  assert.equal(g.flick(34,.55),false)
  flick()
  assert.equal(g.flick(28,.35),true)
})
test('striking at a nibble scares the fish, and the third time it leaves',()=>{
  const s=handSession('minnow',1,7);s.state='wait'
  for(const n of [1,2]){run(s,1.5);handStep(s,1/60,{strike:true,turn:0,lean:0,pull:0});assert.equal(s.spooks,n);assert.equal(s.state,'wait')}
  run(s,1.5);handStep(s,1/60,{strike:true,turn:0,lean:0,pull:0})
  assert.equal(s.state,'slipped')
})
const against=s=>s.run?{lean:-s.run.dx,drag:-s.run.dy}:{}
const hooked=(seed=1)=>Object.assign(handSession('crucian',seed,20),{state:'reel',tension:.4,prog:.6})
test('pulling against a run tires the fish, and ignoring it breaks the line',()=>{
  const good=hooked();run(good,1/60);assert.ok(good.run)
  for(let t=0;t<4&&good.run;t+=1/60)handStep(good,1/60,{turn:0,pull:0,lean:0,...against(good)})
  assert.equal(good.run,null);assert.equal(good.state,'reel')
  const bad=hooked();run(bad,6,{turn:.03});assert.equal(bad.state,'slipped')
})
test('a fish goes all four ways in no fixed order, and never the same way twice running',()=>{
  const orders=new Set()
  for(let seed=1;seed<40;seed++){
    const s=hooked(seed),seen=[];s.runs=[0,0,0,0]
    for(let t=0;t<40&&(s.runs.length||s.run);t+=1/60){
      s.prog=.6;handStep(s,1/60,{turn:0,pull:0,lean:0,...against(s)})
      const n=s.run&&s.runs.length+':'+s.run.n;if(n&&n!==seen.last){seen.last=n;seen.push(s.run.way)}
    }
    assert.equal(seen.length,8);assert.deepEqual(new Set(seen.slice(0,4)),new Set(Object.keys(WAYS)))
    for(let i=1;i<8;i++)assert.notEqual(seen[i],seen[i-1])
    orders.add(seen.slice(0,4).join())
  }
  assert.ok(orders.size>10)
})
test('a pull back has room to work low on the screen',()=>{
  const g=thumb(390,800);g.down(200,740,0);g.anchor();g.move(200,778,50)
  assert.ok(g.drag()>.9);g.move(200,676,90);assert.equal(g.drag(),-1)
})
test('the fish swims its own way on a run and turns back when she pulls',()=>{
  const face=(way,pull)=>{const s=Object.assign(handSession('koi',1,60),{state:'reel',t:1,run:{way,dx:WAYS[way][0],dy:WAYS[way][1],stamina:.6,against:pull}}),v=newSwim();for(let i=0;i<240;i++)fishSwim(v,s,1/60,.2);return v.a}
  assert.ok(face('right',0)<-1.8);assert.ok(face('right',1)>face('right',0)+.5)
  assert.ok(Math.cos(face('out',0))<-.9)
})
test('Auto-fish lands every fish with nothing touched',()=>{
  for(const id of FISH_IDS)for(let seed=1;seed<7;seed++){
    const s=handSession(id,seed)
    for(let t=0;t<120&&!['caught','slipped'].includes(s.state);t+=1/60)handStep(s,1/60,autoHands(s,1/60))
    assert.equal(s.state,'caught',id+' '+seed+' '+s.t)
  }
})
test('a heavy fish is slower to turn than a light one, and carries on past',()=>{
  const chase=size=>{const s=Object.assign(handSession('tuna',1,size),{state:'reel',tension:.4,prog:.5,runs:[]});let most=0
    s.run={way:'left',dx:-1,dy:0,stamina:9,t:0,turns:0,n:0};run(s,.25);const early=s.fx-.5
    run(s,2.5);s.run=null;run(s,.05);const v=Math.abs(s.vx);run(s,.3,{lean:0});most=Math.abs(s.fx-.5);return {early,most,v}}
  const light=chase(6),heavy=chase(120)
  assert.ok(light.early>heavy.early*1.5);assert.ok(heavy.most>light.most)
})
test('all of a turn of the reel arrives, a little later for a heavy fish',()=>{
  const wind=size=>{const s=Object.assign(handSession('tuna',1,size),{state:'reel',tension:.4,prog:.2,runs:[]});for(let k=0;k<30;k++)handStep(s,1/60,{turn:1/30,lean:0,pull:0});const now=(s.prog-.2)*s.turns;run(s,.65);return [now,(s.prog-.2)*s.turns]}
  const [light,all]=wind(6),[heavy,late]=wind(120)
  assert.ok(light>heavy);assert.ok(Math.abs(all-1)<.02);assert.ok(Math.abs(late-1)<.25)
})
test('the rod bends with the load and whips back past straight when the fish is gone',()=>{
  const s=Object.assign(handSession('tuna',1,120),{state:'reel',tension:.6,prog:.5,runs:[]});run(s,1,{turn:.01})
  const bent=s.flex.x;assert.ok(bent>.4);s.state='slipped';s.t=0;let least=9;for(let k=0;k<40;k++){handStep(s,1/60,{turn:0,lean:0,pull:0});least=Math.min(least,s.flex.x)}
  assert.ok(least<-.05);for(let k=0;k<120;k++)handStep(s,1/60,{turn:0,lean:0,pull:0});assert.ok(Math.abs(s.flex.x)<.02)
})
test('a flick that starts and ends inside one slow frame still counts, once',()=>{
  const g=thumb();let t=0
  g.down(200,700,t);for(let i=0;i<8;i++)g.move(200,g.y-14,t+=16);g.up()
  assert.equal(g.flick(28,.35),true);assert.equal(g.flick(28,.35),false)
  // One that was already answered while held is not answered again on release.
  g.down(200,700,t);for(let i=0;i<8;i++)g.move(200,g.y-14,t+=16)
  assert.equal(g.flick(28,.35),true);g.up();assert.equal(g.flick(28,.35),false)
})
// Brings on a run, then answers it with `hands` until it is over.
const fight=(id,size,hands,seed=1)=>{
  const s=Object.assign(handSession(id,seed,size),{state:'reel',tension:.4,prog:.5,runs:[0]}),ways=[];let t=0,peak=0,air=0
  do{handStep(s,1/60,{turn:0,pull:0,lean:0,drag:0,...hands(s)});if(s.run&&ways.at(-1)!==s.run.way)ways.push(s.run.way);peak=Math.max(peak,s.tension);air=Math.max(air,s.air);t+=1/60}while((s.run||s.sham)&&s.state==='reel'&&t<30)
  return {s,ways,t,peak,air}
}
const wind=()=>({turn:1.2/60})
test('each kind of fish fights its own way',()=>{
  assert.deepEqual(new Set(fight('minnow',7,against).ways),new Set(['left','right']))
  assert.deepEqual(fight('catfish',45,against).ways,['dive'])
  assert.deepEqual(fight('trout',35,against).ways.slice(1),['leap'])
  assert.deepEqual(fight('bonito',50,against).ways,['bolt'])
  assert.ok(fight('minnow',7,against).t<fight('catfish',45,against).t)
  for(const id of Object.keys(FIGHTS))assert.ok(FISH_IDS.includes(id),id)
})
test('letting go for a jump or a long run is easy on the line, and winding through it is not',()=>{
  const open=s=>s.run?.free?{}:against(s)
  for(const [id,size] of [['trout',35],['bonito',50]]){
    const good=fight(id,size,open),bad=fight(id,size,s=>s.run?.free?wind():against(s))
    assert.equal(good.s.state,'reel');assert.ok(bad.peak>good.peak+.2,id+' '+bad.peak+' '+good.peak)
  }
  assert.ok(fight('trout',35,open).air>.95);assert.equal(fight('koi',50,open).air,0)
  assert.ok(LEAP.rush>=.45) // time to see it coming
})
test('a diver sulks until the rod is lifted',()=>{
  assert.ok(fight('catfish',45,()=>({})).t>fight('catfish',45,against).t*3)
})
test('an old fish looks beaten, then goes again, and hard winding jerks the line',()=>{
  const slow=fight('lake_lord',120,s=>s.run?against(s):{turn:.6/60}),hard=fight('lake_lord',120,s=>s.run?against(s):{turn:2.4/60})
  assert.equal(slow.s.shams,1);assert.ok(slow.ways.length>3);assert.ok(hard.peak>slow.peak+.1)
})
test('a fish is only in the air during a jump, at any frame rate',()=>{
  for(const id of ['trout','mahi_mahi'])for(const dt of [1/60,.031,.05]){
    const s=Object.assign(handSession(id,3,60),{state:'reel',tension:.4,prog:.5,runs:[0]})
    for(let t=0;t<12&&s.state==='reel';t+=dt){handStep(s,dt,{turn:0,pull:0,...against({run:s.run?.free?null:s.run})});if(s.air)assert.equal(s.run?.way,'leap')}
  }
})
