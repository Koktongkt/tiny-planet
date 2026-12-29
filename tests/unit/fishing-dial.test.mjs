// node --test tests/unit/fishing-dial.test.mjs — the fishing dial changes shape without jumping, and follows the thumb
import test from 'node:test'
import assert from 'node:assert/strict'
import {dialMove,dialStep,newDial} from '../../src/ui/fish/dial.js'
import {handSession} from '../../src/systems/handline.js'

const run=(way,dx,dy,free=false)=>({way,dx,dy,free}),dt=1/60
const reel=o=>Object.assign(handSession('trout',5,35),{state:'reel',run:null,prog:.4},o)
const settle=(d,s,live=true,n=90)=>{for(let i=0;i<n;i++)dialStep(d,s,live,dt);return d}
const gap=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))

test('each stage asks for its own move',()=>{
  assert.equal(dialMove(reel()),'wind')
  assert.equal(dialMove(reel({run:run('right',1,0)})),'pull')
  assert.equal(dialMove(reel({run:run('leap',0,0,true)})),'free')
  assert.equal(dialMove(reel({state:'bite'})),'flick')
  assert.equal(dialMove(reel({state:'caught'})),'rest')
  assert.equal(dialMove(reel({auto:true})),'none')
})

test('nothing on the dial jumps when the move changes',()=>{
  const s=reel(),d=settle(newDial(),s),order=[run('right',1,0),run('leap',0,0,true),null,run('left',-1,0),run('out',0,-1),run('dive',0,1),null]
  for(const next of order)for(const live of [true,false]){
    s.run=next
    for(let i=0;i<45;i++){
      const was={...d};dialStep(d,s,live,dt)
      for(const [k,most] of [['size',4],['half',.62],['dots',.2],['bead',.2],['lift',.2],['ring',.2],['reach',4],['go',.32]])
        assert.ok(Math.abs(d[k]-was[k])<=most,`${k} ${was[k]} to ${d[k]} (${next?.way})`)
      assert.ok(gap(d.at,was.at)<.62&&gap(d.mid,was.mid)<.62,`angle (${next?.way})`)
      if(d.dir!==was.dir)assert.ok(was.go<.06,'the arrow only turns while tucked in')
    }
  }
})

test('the arrow and the arc point where she has to pull',()=>{
  for(const [r,x,y] of [[run('right',1,0),-1,0],[run('left',-1,0),1,0],[run('out',0,-1),0,1],[run('dive',0,1),0,-1]]){
    const s=reel({run:r}),d=settle(newDial(),s)
    assert.ok(Math.abs(Math.sin(d.dir)-x)<.01&&Math.abs(-Math.cos(d.dir)-y)<.01&&gap(d.mid,d.dir)<.05,r.way)
    const slack=d.half;s.lean=-r.dx;s.drag=-r.dy
    assert.ok(settle(d,s).half>slack+.4,'it fills as she pulls')
  }
})

test('winding, the bead sits at the thumb and the arc is how close the fish is',()=>{
  const s=reel({crank:7.3,prog:.6}),d=settle(newDial(),s)
  assert.ok(gap(d.at,s.crank+Math.PI/2)<.01);assert.ok(Math.abs(d.half-.6*Math.PI)<.01)
  settle(d,reel({state:'caught'}));assert.ok(d.half<.01&&d.ring<.01&&d.size<44)
})

test('with reduced motion it does not move by itself',()=>{
  const s=reel({run:run('right',1,0)}),d=newDial()
  for(let i=0;i<120;i++)dialStep(d,s,false,dt,true)
  const was={...d};for(let i=0;i<30;i++)dialStep(d,s,false,dt,true)
  for(const k of ['at','mid','half','reach','size','nudge'])assert.ok(Math.abs(d[k]-was[k])<.01,k)
})
