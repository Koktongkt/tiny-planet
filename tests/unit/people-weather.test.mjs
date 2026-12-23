import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Vector3} from 'three'
import {calm,feelWind,inRain,makeWeather} from '../../src/animation/weather.js'
import {coastalWind,wind} from '../../src/world/wind.js'
import {MEADOW_C,WIND_DIR,WIND_SIDE} from '../../src/world/meadowLayout.js'
import {meadowGust} from '../../src/world/meadowBloom.js'
import {R} from '../../src/world.js'

const bones=()=>Object.fromEntries(['chest','head','upL','upR','foL','foR'].map(k=>[k,new Bone()]))
const n=MEADOW_C.clone().normalize(),into=WIND_DIR.clone().projectOnPlane(n).normalize().negate()
const right=new Vector3().crossVectors(n,into).normalize()
test('people feel the band that crosses the grass, from its direction',()=>{
  const force=coastalWind.value
  coastalWind.value=.8
  const out=calm();let peak=0,low=9
  for(let t=0;t<30;t+=.05){
    wind.time.value=t
    feelWind(out,n,into,right)
    assert.equal(out.gust,meadowGust(n.dot(WIND_DIR)*R,n.dot(WIND_SIDE)*R,t))
    assert.ok(out.along<=0,'a headwind pushes back')
    assert.ok(Math.abs(out.across)<1e-6&&out.force<=1)
    peak=Math.max(peak,out.force);low=Math.min(low,out.force)
  }
  assert.ok(peak>low*2)
  const back=feelWind(calm(),n,into.clone().negate(),right.clone().negate()).along
  assert.ok(back>0)
  coastalWind.value=force;wind.time.value=0
})
test('the wind stays finite and bounded all over the planet',()=>{
  for(let i=0;i<400;i++){
    const p=new Vector3(Math.sin(i*2.1),Math.cos(i*1.3),Math.sin(i*.7+1)).normalize()
    const f=new Vector3(Math.cos(i),.3,Math.sin(i)).projectOnPlane(p).normalize()
    const o=feelWind(calm(),p,f,new Vector3().crossVectors(p,f))
    for(const v of Object.values(o))assert.ok(Number.isFinite(v)&&Math.abs(v)<=1.6)
  }
})
test('rain: a look up at the first drops, then a hunch that dries off',()=>{
  const w=makeWeather('Ren',false,()=>.5),st={move:1,act:null},air=calm()
  let looks=0
  const run=(rain,s)=>{for(let i=0;i<s*60;i++){w.step(st,1/60,air,rain);if(w.glance>.98&&!looks)looks++}}
  run(0,1);assert.equal(w.hunch,0)
  run(.6,8);assert.ok(w.hunch>.7);assert.equal(looks,1)
  const B=bones();w.pose(B)
  assert.ok(B.chest.rotation.x>.05&&B.foL.rotation.x<-.2)
  const held=bones();w.pose(held,false);assert.equal(held.foL.rotation.x,0)
  run(0,6);assert.ok(w.hunch<.01)
})
test('a parasol, a roof or a counter keeps people dry',()=>{
  assert.ok(inRain('Ren',{act:null}))
  assert.ok(!inRain('Mina',{act:null}))
  for(const act of ['sell','cook','teaIdle'])assert.ok(!inRain('Ren',{act}))
  assert.ok(!inRain('Momo',{act:'look'},'shelter'))
})
test('lean goes into the wind, more while walking, less with reduced motion',()=>{
  const lean=(move,reduced)=>{
    const w=makeWeather('Ren',reduced),B=bones()
    for(let i=0;i<120;i++)w.step({move,act:null},1/60,{gust:1,force:1,along:-1,across:0},0)
    w.pose(B);return B.chest.rotation.x
  }
  assert.ok(lean(1)>.1&&lean(1)<.2)
  assert.ok(lean(0)<lean(1)*.5&&lean(1,true)<lean(1)*.4)
})
