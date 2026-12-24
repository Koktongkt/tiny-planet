import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {aligned,arrival,easePace,headingGap,makePivot,TURN_RATE,turnToward} from '../../src/animation/pivot.js'

const n=new Vector3(0,1,0), at=a=>new Vector3(Math.sin(a),0,Math.cos(a))
const finish=(angle,hz,pace)=>{
  const s={facing:at(0)}
  let fastest=0,time=0,least=9
  for(let i=0;i<4*hz;i++){
    const step=turnToward(s,at(angle),n,1/hz,pace)
    fastest=Math.max(fastest,Math.abs(step)*hz)
    least=Math.min(least,step*Math.sign(angle))
    if(Math.abs(s.gap)>.05)time=(i+1)/hz
  }
  return {s,fastest,time,least}
}

test('turns never exceed the limit, reverse or pass the wanted facing',()=>{
  for(const hz of [20,30,60,120])for(const angle of [.2,1.57,-1.57,3.1,-2.4]){
    const {s,fastest,least}=finish(angle,hz)
    assert.ok(fastest<=TURN_RATE+1e-9)
    assert.ok(least>=-1e-9,`${hz} ${angle}`)
    assert.ok(Math.abs(headingGap(s.facing,at(angle),n))<.002)
    assert.ok(Math.abs(s.facing.length()-1)<1e-9)
  }
})
test('the time for a half turn barely depends on frame rate, and elders take longer',()=>{
  const slow=finish(3,30).time,fast=finish(3,120).time
  assert.ok(Math.abs(slow-fast)<.08)
  assert.ok(finish(3,60,1.48).time>finish(3,60,2.95).time)
})
test('an exact about turn picks one side and completes it',()=>{
  const s={facing:at(0)}
  for(let i=0;i<120;i++)turnToward(s,at(Math.PI+(i%2?.01:-.01)),n,1/60)
  assert.ok(headingGap(s.facing,at(Math.PI),n)**2<.001)
})
test('set off and stop over about a step, and wait for a large turn',()=>{
  for(const hz of [30,60,120]){
    const s={}
    let up=0,down=0
    while(easePace(s,1,1/hz)<1)up+=1/hz
    while(easePace(s,0,1/hz)>0)down+=1/hz
    assert.ok(up>.35&&up<.5&&down>.25&&down<.36)
  }
  assert.equal(aligned(.3),1);assert.equal(aligned(3),0)
  assert.ok(aligned(1.2)>.3&&aligned(-1.2)<.7)
  assert.equal(arrival(2,.14),1);assert.equal(arrival(0,.14),.25)
})
test('feet stay planted while the body turns over them, then come to rest',()=>{
  const p=makePivot(),s={facing:at(0)}
  let steps=0,was=0
  for(let i=0;i<150;i++){
    const before=p.feet.map(f=>[f.lift,f.yaw])
    const d=turnToward(s,at(2.6),n,1/60)
    p.step(1/60,d,s.gap,s.spin,true)
    const lifted=p.feet.filter(f=>f.lift>0).length
    assert.ok(lifted<2,'one foot always carries the weight')
    if(lifted&&!was)steps++
    was=lifted
    p.feet.forEach((f,j)=>{
      assert.ok(Math.abs(f.yaw)<=.75)
      if(!f.lift&&!before[j][0]&&Math.abs(f.yaw)<.75)assert.ok(Math.abs(before[j][1]-d-f.yaw)<1e-6)
    })
  }
  assert.ok(steps>=3&&steps<=9,String(steps))
  for(const f of p.feet)assert.ok(Math.abs(f.yaw)<.07&&!f.lift)
})
test('walking takes the feet back smoothly',()=>{
  const p=makePivot()
  for(let i=0;i<10;i++)p.step(1/60,.05,1,3,true)
  const w=p.weight
  p.step(1/60,0,0,0,false)
  assert.ok(p.weight<w&&p.weight>0)
  for(let i=0;i<20;i++)p.step(1/60,0,0,0,false)
  assert.equal(p.weight,0);assert.ok(p.feet.every(f=>!f.yaw&&!f.lift))
})
