import test from 'node:test'
import assert from 'node:assert/strict'
import {RECIPES,renderFishing,fishingSounds,SR} from '../../src/audio/fishing.js'
import {fishingFlow} from '../../src/ui/fish/fishingCue.js'
import {handSession} from '../../src/systems/handline.js'
import {makeWaterView} from '../../src/art/fish/waterView.js'
import {Group} from 'three'

function mock(){
  const made=[],param=()=>({value:0,setTargetAtTime(v){this.value=v}})
  const node=x=>Object.assign({connect(){},disconnect(){this.off=true}},x)
  return {made,state:'running',currentTime:0,createGain:()=>node({gain:param()}),createStereoPanner:()=>node({pan:param()}),
    createBuffer:(c,n,sr)=>({duration:n/sr,getChannelData:()=>new Float32Array(n)}),
    createBufferSource(){const s=node({playbackRate:param(),start(){s.on=true},stop(){s.on=false}});made.push(s);return s}}
}
test('every take renders clean, and loops close without a click',()=>{
  for(const [name,[takes]] of Object.entries(RECIPES))for(let k=0;k<takes;k++){
    const x=renderFishing(name,k);let peak=0
    for(const v of x){assert.ok(Number.isFinite(v));peak=Math.max(peak,Math.abs(v))}
    assert.ok(peak>.4&&peak<=.86,name+' '+peak);assert.ok(x.length/SR<=1.6,name)
    if(['whirr','rush'].includes(name))assert.ok(Math.abs(x[0]-x.at(-1))<.25,name+' seam '+(x[0]-x.at(-1)))
  }
})
test('a bigger fish is louder and lower, voices are capped, and sound off means silent',()=>{
  let on=true;const ctx=mock(),f=fishingSounds(ctx,{},()=>on,id=>({buffer:id,offset:.1,duration:.5}))
  assert.ok(f.hit('plunge',.1));assert.ok(f.hit('plunge',1))
  assert.ok(ctx.made[0].playbackRate.value>ctx.made[1].playbackRate.value)
  assert.equal(ctx.made.length,2)
  assert.ok(ctx.made.every(s=>s.buffer==='splash'))
  for(let i=0;i<40;i++)f.hit('slap',.5)
  assert.equal(ctx.made.at(-1).buffer,'wet')
  for(let i=0;i<4;i++)f.hit('breach',1)
  assert.ok(f.voices<=7)
  on=false;assert.equal(f.hit('plunge',1),false)
  f.dispose();assert.equal(f.voices,0)
})
test('a cold fish splash cannot revive a synthesized impact',()=>{
  const ctx=mock(),f=fishingSounds(ctx,{},()=>true)
  for(const name of ['breach','plunge','slap'])assert.equal(f.hit(name),false)
  assert.equal(ctx.made.length,0)
})
test('the reel loops only while something turns, and lets go of its players',()=>{
  const ctx=mock(),f=fishingSounds(ctx,{},()=>true)
  f.drive(0,0,0);assert.equal(f.voices,0)
  f.drive(.8,0,0);assert.equal(f.voices,1)
  f.drive(0,1,.9);assert.equal(f.voices,3)
  ctx.currentTime=1;f.drive(0,0,0);assert.equal(f.voices,0)
  f.drive(1,1,1);f.stop();assert.equal(f.voices,0);assert.ok(ctx.made.every(s=>!s.on))
})
test('winding whirrs, a long run screams, a jump is quiet, and quiet fishing keeps the reel silent',()=>{
  const s=Object.assign(handSession('bonito',1,50),{state:'reel',rate:1.8,out:1})
  assert.ok(fishingFlow(s)[0]>.7);assert.equal(fishingFlow(s)[1],0)
  s.rate=0;s.run={way:'bolt',stamina:1,against:1};assert.ok(fishingFlow(s)[1]>.9)
  s.run={way:'left',stamina:1,against:1};assert.equal(fishingFlow(s)[1],0,'held, no line slips')
  s.air=.5;assert.deepEqual(fishingFlow(s),[0,0,0])
  s.air=0;s.quiet=true;s.run.way='bolt';assert.deepEqual(fishingFlow(s).slice(0,2),[0,0])
})
test('each splash is heard in the frame it is drawn',()=>{
  const heard=[],water=new Group(),bob=new Group(),view=makeWaterView('trout',35,(n,size,side)=>{heard.push(n);assert.ok(size>0&&size<=1&&Math.abs(side)<=.7)})
  water.add(bob)
  const s=Object.assign(handSession('trout',1,35),{state:'reel',tension:.4}),frame=()=>{heard.length=0;view.draw(bob,s,1/60,0,0);return [...heard]}
  s.t=1;frame()
  s.way='left';s.run={way:'leap',t:.6,at:0,n:1,stamina:.5,dx:0,dy:0,free:true,against:1}
  frame();s.air=.5;assert.ok(frame().includes('breach'))
  assert.ok(!frame().includes('breach'),'once')
  s.air=0;assert.ok(frame().includes('plunge'))
  view.dispose()
})
