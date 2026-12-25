import test from 'node:test'
import assert from 'node:assert/strict'
import {handSession,handStep,thumb,fishSwim,newSwim,WAYS,autoHands} from '../../src/systems/handline.js'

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
const hooked=(seed=1)=>Object.assign(handSession('minnow',seed,7),{state:'reel',tension:.4,prog:.6})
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
  for(const id of ['minnow','koi','catfish','lake_lord','tuna'])for(let seed=1;seed<9;seed++){
    const s=handSession(id,seed)
    for(let t=0;t<120&&!['caught','slipped'].includes(s.state);t+=1/60)handStep(s,1/60,autoHands(s,1/60))
    assert.equal(s.state,'caught',id+' '+seed+' '+s.t)
  }
})
test('a flick that starts and ends inside one slow frame still counts, once',()=>{
  const g=thumb();let t=0
  g.down(200,700,t);for(let i=0;i<8;i++)g.move(200,g.y-14,t+=16);g.up()
  assert.equal(g.flick(28,.35),true);assert.equal(g.flick(28,.35),false)
  // One that was already answered while held is not answered again on release.
  g.down(200,700,t);for(let i=0;i<8;i++)g.move(200,g.y-14,t+=16)
  assert.equal(g.flick(28,.35),true);g.up();assert.equal(g.flick(28,.35),false)
})
